import type { BillItem, BlockchainContract, GroupChallenge, SplitScenario } from '../types/wallet';
import { escapeHtml, readJsonStorage, showToast, writeJsonStorage } from './utils';

const SCENARIO_ITEMS: Record<SplitScenario, readonly string[]> = {
  food: ['Pizza', 'Burger', 'Fries', 'Sushi', 'Pasta', 'Coke'],
  rent: ['Monthly Rent', 'Maintenance', 'Utilities'],
  shopping: ['T-shirt', 'Sneakers', 'Accessories', 'Hoodie'],
  party: ['DJ', 'Snacks', 'Drinks', 'Decor'],
  travel: ['Flight', 'Hotel', 'Cab', 'Fuel', 'Tickets'],
};

const CHALLENGE_KEY = 'group_challenge_v1';
const BC_KEY = 'blockchain_contract_v1';

function isSplitScenario(value: string): value is SplitScenario {
  return value in SCENARIO_ITEMS;
}

document.addEventListener('DOMContentLoaded', () => {
  let currentStep = 1;
  let selectedScenario: SplitScenario | '' = '';
  let friends: string[] = [];
  const items: BillItem[] = [];
  let friendListenersSetup = false;

  const scenarioButtons = document.querySelectorAll<HTMLButtonElement>('.scenario-btn');
  const nextBtn = document.getElementById('nextBtn');
  const prevBtn = document.getElementById('prevBtn');
  const generateFriendFieldsBtn = document.getElementById('generateFriendFields');
  const addItemBtn = document.getElementById('addItemBtn');
  const simulateOCRBtn = document.getElementById('simulateOCR');
  const receiptUpload = document.getElementById('receiptUpload') as HTMLInputElement | null;
  const sendNotificationsBtn = document.getElementById('sendNotifications') as HTMLButtonElement | null;

  const startChallengeBtn = document.getElementById('startChallengeBtn');
  const addParticipantBtn = document.getElementById('addParticipantBtn');
  const challengeMsg = document.getElementById('challengeMsg');
  const challengeBoard = document.getElementById('challengeBoard');

  const bcEnable = document.getElementById('bcEnable') as HTMLInputElement | null;
  const bcDeploy = document.getElementById('bcDeploy');
  const bcName = document.getElementById('bcName') as HTMLInputElement | null;
  const bcAddress = document.getElementById('bcAddress');
  const bcLedger = document.getElementById('bcLedger');
  const bcMsg = document.getElementById('bcMsg');

  function updateItemUsersCheckboxes(): void {
    const itemUsersContainer = document.getElementById('itemUsers');
    if (!itemUsersContainer) return;

    const validFriends = friends.map((f) => f.trim()).filter(Boolean);
    if (validFriends.length === 0) {
      itemUsersContainer.innerHTML =
        '<p class="text-purple-200 text-sm">Add friends first to see sharing options</p>';
      return;
    }

    itemUsersContainer.innerHTML = validFriends
      .map(
        (friend) => `
          <label class="flex items-center space-x-2 cursor-pointer hover:bg-white/10 p-2 rounded transition">
            <input type="checkbox" value="${escapeHtml(friend)}" class="w-5 h-5 rounded border-white/30 bg-white/20 text-purple-600 focus:ring-purple-500 focus:ring-2">
            <span class="text-white">${escapeHtml(friend)}</span>
          </label>
        `
      )
      .join('');
  }

  function updateBuyerDropdown(): void {
    const buyerSelect = document.getElementById('itemBuyer') as HTMLSelectElement | null;
    if (!buyerSelect) return;

    buyerSelect.innerHTML =
      '<option value="" style="color: #1f2937; background: white;">Select Buyer</option>';

    const validFriends = friends.map((f) => f.trim()).filter(Boolean);
    validFriends.forEach((friend) => {
      const option = document.createElement('option');
      option.value = friend;
      option.textContent = friend;
      option.style.color = '#1f2937';
      option.style.background = 'white';
      buyerSelect.appendChild(option);
    });

    updateItemUsersCheckboxes();
  }

  function setupFriendNameListeners(): void {
    const friendFieldsContainer = document.getElementById('friendFields');
    if (!friendFieldsContainer) return;

    if (!friendListenersSetup) {
      const syncFriendInput = (event: Event): void => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement) || !target.classList.contains('friend-name')) {
          return;
        }
        const index = Number.parseInt(target.dataset.index ?? '-1', 10);
        if (index >= 0) {
          friends[index] = target.value.trim();
          updateBuyerDropdown();
        }
      };

      friendFieldsContainer.addEventListener('input', syncFriendInput);
      friendFieldsContainer.addEventListener('blur', syncFriendInput, true);
      friendListenersSetup = true;
    }

    updateBuyerDropdown();
  }

  function updateItemsList(): void {
    const itemsList = document.getElementById('itemsList');
    if (!itemsList) return;

    itemsList.innerHTML = '';
    items.forEach((item, index) => {
      const itemDiv = document.createElement('div');
      itemDiv.className = 'bg-white/10 rounded-lg p-4 flex justify-between items-center';
      const sharedBy = item.users.length > 0 ? item.users.join(', ') : 'No one';

      itemDiv.innerHTML = `
        <div class="flex-1">
          <div class="flex items-center space-x-2 mb-1">
            <span class="text-white font-semibold">${escapeHtml(item.name)}</span>
            <span class="text-purple-300">- ₹${item.amount.toFixed(2)}</span>
          </div>
          <div class="text-sm text-blue-300">Paid by: ${escapeHtml(item.buyer || 'Unknown')}</div>
          <div class="text-sm text-green-300">Shared by: ${escapeHtml(sharedBy)}</div>
        </div>
        <button type="button" class="remove-item text-red-400 hover:text-red-300 transition ml-4" data-index="${index}" aria-label="Remove item">
          <i class="fas fa-times"></i>
        </button>
      `;

      itemDiv.querySelector<HTMLButtonElement>('.remove-item')?.addEventListener('click', () => {
        items.splice(index, 1);
        updateItemsList();
      });

      itemsList.appendChild(itemDiv);
    });
  }

  scenarioButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = btn.dataset.scenario ?? '';
      if (!isSplitScenario(raw)) return;

      selectedScenario = raw;
      const scenarioLabel = document.getElementById('selectedScenario');
      if (scenarioLabel) {
        scenarioLabel.textContent = raw.charAt(0).toUpperCase() + raw.slice(1);
      }

      scenarioButtons.forEach((other) => other.classList.remove('ring-4', 'ring-purple-400'));
      btn.classList.add('ring-4', 'ring-purple-400');

      const itemNameEl = document.getElementById('itemName') as HTMLInputElement | null;
      const suggestionsEl = document.getElementById('itemSuggestions');
      const list = SCENARIO_ITEMS[raw];

      if (itemNameEl) {
        const pretty = raw.charAt(0).toUpperCase() + raw.slice(1);
        itemNameEl.placeholder = `${pretty} item (e.g., ${list[0] ?? 'Item'})`;
      }

      if (suggestionsEl) {
        suggestionsEl.innerHTML = list
          .map(
            (name) =>
              `<button type="button" class="text-xs bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-full border border-white/20 suggestion-chip" data-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`
          )
          .join('');
        suggestionsEl.querySelectorAll<HTMLButtonElement>('.suggestion-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            if (itemNameEl && chip.dataset.name) {
              itemNameEl.value = chip.dataset.name;
            }
          });
        });
      }
    });
  });

  generateFriendFieldsBtn?.addEventListener('click', () => {
    const friendCountInput = document.getElementById('friendCount') as HTMLInputElement | null;
    const friendFieldsContainer = document.getElementById('friendFields');
    if (!friendFieldsContainer) return;

    const friendCount = Math.max(1, Number.parseInt(friendCountInput?.value ?? '2', 10) || 2);
    friendFieldsContainer.innerHTML = '';
    friends = Array.from({ length: friendCount }, () => '');

    for (let i = 0; i < friendCount; i += 1) {
      const friendDiv = document.createElement('div');
      friendDiv.className = 'bg-white/10 rounded-lg p-4';
      friendDiv.innerHTML = `
        <label class="text-white mb-2 block">Friend ${i + 1} Name</label>
        <input type="text" class="friend-name w-full p-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-white/50" placeholder="Enter name" data-index="${i}">
      `;
      friendFieldsContainer.appendChild(friendDiv);
    }

    setupFriendNameListeners();
  });

  addItemBtn?.addEventListener('click', () => {
    const itemNameInput = document.getElementById('itemName') as HTMLInputElement | null;
    const itemAmountInput = document.getElementById('itemAmount') as HTMLInputElement | null;
    const itemBuyerSelect = document.getElementById('itemBuyer') as HTMLSelectElement | null;

    const itemName = itemNameInput?.value.trim() ?? '';
    const itemAmount = Number.parseFloat(itemAmountInput?.value ?? '0');
    const itemBuyer = itemBuyerSelect?.value ?? '';

    const selectedUsers: string[] = [];
    document
      .querySelectorAll<HTMLInputElement>('#itemUsers input[type="checkbox"]:checked')
      .forEach((checkbox) => selectedUsers.push(checkbox.value));

    if (!itemName || !itemAmount || itemAmount <= 0 || !itemBuyer) {
      showToast('Please fill in item name, amount, and select who paid.', 'warn');
      return;
    }

    if (selectedUsers.length === 0) {
      showToast('Please select at least one person sharing this item.', 'warn');
      return;
    }

    items.push({ name: itemName, amount: itemAmount, buyer: itemBuyer, users: selectedUsers });
    updateItemsList();

    if (itemNameInput) itemNameInput.value = '';
    if (itemAmountInput) itemAmountInput.value = '';
    if (itemBuyerSelect) itemBuyerSelect.value = '';
    document
      .querySelectorAll<HTMLInputElement>('#itemUsers input[type="checkbox"]')
      .forEach((checkbox) => {
        checkbox.checked = false;
      });
  });

  simulateOCRBtn?.addEventListener('click', () => {
    const validFriends = friends.map((f) => f.trim()).filter(Boolean);
    if (validFriends.length === 0) {
      showToast('Please add friends first before using OCR simulation.', 'warn');
      return;
    }

    if (items.length === 0) {
      const base = selectedScenario ? SCENARIO_ITEMS[selectedScenario] : ['Item A', 'Item B', 'Item C'];
      base.slice(0, 3).forEach((name, idx) => {
        items.push({
          name,
          amount: 200 + idx * 150,
          buyer: validFriends[Math.min(idx, validFriends.length - 1)] ?? validFriends[0],
          users: validFriends.slice(0, Math.max(1, Math.min(validFriends.length, 2 + (idx % 2)))),
        });
      });

      updateItemsList();
      const ocrResult = document.getElementById('ocrResult');
      ocrResult?.classList.remove('hidden');
      window.setTimeout(() => ocrResult?.classList.add('hidden'), 3000);
    }
  });

  receiptUpload?.addEventListener('change', () => {
    const file = receiptUpload.files?.[0];
    const previewWrap = document.getElementById('receiptPreview');
    const imgEl = document.getElementById('receiptImg') as HTMLImageElement | null;
    const nameEl = document.getElementById('receiptName');
    if (file && imgEl && nameEl && previewWrap) {
      imgEl.src = URL.createObjectURL(file);
      nameEl.textContent = `Selected: ${file.name}`;
      previewWrap.classList.remove('hidden');
    }
  });

  function validateCurrentStep(): boolean {
    if (currentStep === 1) {
      if (!selectedScenario) {
        showToast('Please select a scenario first.', 'warn');
        return false;
      }
      return true;
    }

    if (currentStep === 2) {
      const friendCountInput = document.getElementById('friendCount') as HTMLInputElement | null;
      const friendCount = Number.parseInt(friendCountInput?.value ?? '0', 10) || 0;
      if (friendCount < 1) {
        showToast('Please enter at least 1 friend.', 'warn');
        return false;
      }

      const friendInputs = document.querySelectorAll<HTMLInputElement>('.friend-name');
      if (friendInputs.length === 0) {
        showToast('Please click "Generate Fields" to create friend name inputs.', 'warn');
        return false;
      }

      friendInputs.forEach((input, index) => {
        friends[index] = input.value.trim();
      });

      const validFriends = friends.filter(Boolean);
      if (validFriends.length === 0) {
        showToast('Please enter at least one friend name.', 'warn');
        return false;
      }
      return true;
    }

    if (currentStep === 3 && items.length === 0) {
      showToast('Please add at least one item.', 'warn');
      return false;
    }

    return true;
  }

  function calculateSummary(): void {
    const summaryBody = document.getElementById('summaryBody');
    const grandTotalEl = document.getElementById('grandTotal');
    if (!summaryBody) return;

    summaryBody.innerHTML = '';
    const validFriends = friends.map((f) => f.trim()).filter(Boolean);
    const paidAmount: Record<string, number> = {};
    const owesAmount: Record<string, number> = {};

    validFriends.forEach((friend) => {
      paidAmount[friend] = 0;
      owesAmount[friend] = 0;
    });

    let grandTotal = 0;
    items.forEach((item) => {
      grandTotal += item.amount;
      if (item.buyer in paidAmount) {
        paidAmount[item.buyer] += item.amount;
      }
      if (item.users.length > 0) {
        const share = item.amount / item.users.length;
        item.users.forEach((user) => {
          if (user in owesAmount) {
            owesAmount[user] += share;
          }
        });
      }
    });

    validFriends.forEach((friend) => {
      const paid = paidAmount[friend] ?? 0;
      const owes = owesAmount[friend] ?? 0;
      const net = paid - owes;

      const row = document.createElement('tr');
      row.className = 'border-b border-white/10';

      const statusHtml =
        net > 0
          ? `<div class="text-green-300 font-semibold">Gets ₹${net.toFixed(2)}</div>`
          : net < 0
            ? `<div class="text-red-300 font-semibold">Owes ₹${Math.abs(net).toFixed(2)}</div>`
            : '<div class="text-green-300 font-semibold">Settled ✓</div>';

      row.innerHTML = `
        <td class="p-4 text-white font-semibold">${escapeHtml(friend)}</td>
        <td class="p-4 text-right">
          ${statusHtml}
          <div class="text-xs text-white/60 mt-1">Paid: ₹${paid.toFixed(2)} | Owed: ₹${owes.toFixed(2)}</div>
        </td>
      `;
      summaryBody.appendChild(row);
    });

    if (grandTotalEl) {
      grandTotalEl.textContent = `₹${grandTotal.toFixed(2)}`;
    }
  }

  function updateStep(): void {
    document.querySelectorAll('.step-content').forEach((step) => step.classList.add('hidden'));
    document.getElementById(`step${currentStep}`)?.classList.remove('hidden');

    document.querySelectorAll('.step-indicator').forEach((indicator, index) => {
      const stepNum = index + 1;
      indicator.classList.remove('active', 'completed');
      if (stepNum < currentStep) indicator.classList.add('completed');
      else if (stepNum === currentStep) indicator.classList.add('active');
    });

    prevBtn?.classList.toggle('hidden', currentStep === 1);
    nextBtn?.classList.toggle('hidden', currentStep === 5);
  }

  nextBtn?.addEventListener('click', () => {
    if (!validateCurrentStep() || currentStep >= 5) return;
    currentStep += 1;
    updateStep();
    if (currentStep === 5) calculateSummary();
  });

  prevBtn?.addEventListener('click', () => {
    if (currentStep <= 1) return;
    currentStep -= 1;
    updateStep();
  });

  sendNotificationsBtn?.addEventListener('click', () => {
    document.getElementById('notificationAlert')?.classList.remove('hidden');
    sendNotificationsBtn.disabled = true;
    sendNotificationsBtn.textContent = '✅ Notifications Sent!';
    window.setTimeout(() => {
      sendNotificationsBtn.disabled = false;
      sendNotificationsBtn.textContent = '📤 Send Notifications to Friends';
    }, 3000);
  });

  function msgChallenge(text: string, type: 'ok' | 'warn'): void {
    if (!challengeMsg) return;
    const style =
      type === 'ok'
        ? 'bg-green-500/20 border-green-500/50'
        : 'bg-yellow-500/20 border-yellow-500/50';
    challengeMsg.className = `p-3 rounded-lg border mb-4 ${style}`;
    challengeMsg.textContent = text;
    challengeMsg.classList.remove('hidden');
    window.setTimeout(() => challengeMsg.classList.add('hidden'), 2000);
  }

  function renderChallenge(): void {
    if (!challengeBoard) return;
    const challenge = readJsonStorage<GroupChallenge>(CHALLENGE_KEY, {});
    if (!challenge.name) {
      challengeBoard.innerHTML =
        '<p class="text-purple-200">No active challenge. Create one above.</p>';
      return;
    }

    const entries = Object.entries(challenge.scores ?? {}).sort((a, b) => b[1] - a[1]);
    challengeBoard.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <div class="text-white font-semibold">${escapeHtml(challenge.name)}</div>
        <div class="text-purple-200 text-sm">Target: ${challenge.target ? `₹${challenge.target}` : '—'}</div>
      </div>
      ${entries
        .map(
          ([name, amt], idx) => `
            <div class="p-3 rounded-lg bg-white/10 border border-white/10 flex items-center justify-between">
              <div class="text-white">#${idx + 1} ${escapeHtml(name)}</div>
              <div class="text-green-300 font-semibold">₹${amt.toFixed(0)}</div>
            </div>
          `
        )
        .join('')}
    `;
  }

  startChallengeBtn?.addEventListener('click', () => {
    const nameInput = document.getElementById('challengeName') as HTMLInputElement | null;
    const targetInput = document.getElementById('challengeTarget') as HTMLInputElement | null;
    const name = nameInput?.value.trim() ?? '';
    const target = Number.parseFloat(targetInput?.value ?? '0') || 0;
    if (!name) {
      msgChallenge('Enter a challenge name', 'warn');
      return;
    }
    writeJsonStorage<GroupChallenge>(CHALLENGE_KEY, {
      name,
      target: target > 0 ? target : null,
      scores: {},
    });
    renderChallenge();
    msgChallenge('Challenge started ✅', 'ok');
  });

  addParticipantBtn?.addEventListener('click', () => {
    const pnameInput = document.getElementById('participantName') as HTMLInputElement | null;
    const pamtInput = document.getElementById('participantAmount') as HTMLInputElement | null;
    const pname = pnameInput?.value.trim() ?? '';
    const pamt = Number.parseFloat(pamtInput?.value ?? '-1');
    if (!pname || Number.isNaN(pamt) || pamt < 0) {
      msgChallenge('Enter name and amount', 'warn');
      return;
    }
    const challenge = readJsonStorage<GroupChallenge>(CHALLENGE_KEY, {});
    if (!challenge.name) {
      msgChallenge('Start a challenge first', 'warn');
      return;
    }
    challenge.scores = challenge.scores ?? {};
    challenge.scores[pname] = (challenge.scores[pname] ?? 0) + pamt;
    writeJsonStorage(CHALLENGE_KEY, challenge);
    renderChallenge();
    msgChallenge('Updated ✅', 'ok');
  });

  renderChallenge();

  function msgBC(text: string, type: 'ok' | 'warn'): void {
    if (!bcMsg) return;
    const style =
      type === 'ok'
        ? 'bg-green-500/20 border-green-500/50'
        : 'bg-yellow-500/20 border-yellow-500/50';
    bcMsg.className = `p-3 rounded-lg border mb-4 ${style}`;
    bcMsg.textContent = text;
    bcMsg.classList.remove('hidden');
    window.setTimeout(() => bcMsg.classList.add('hidden'), 2000);
  }

  function randomAddr(): string {
    return `0x${Math.random().toString(16).slice(2, 10)}${Math.random().toString(16).slice(2, 10)}`;
  }

  function renderBC(): void {
    const contract = readJsonStorage<BlockchainContract>(BC_KEY, {});
    if (bcAddress) {
      bcAddress.textContent = contract.address ? `Address: ${contract.address}` : '—';
    }
    if (bcLedger) {
      const logs = (contract.ledger ?? []).slice().reverse();
      bcLedger.innerHTML =
        logs
          .map(
            (log) =>
              `<div class="p-2 rounded bg-white/10 border border-white/10 text-white text-sm">${escapeHtml(log)}</div>`
          )
          .join('') || '<p class="text-purple-200">No logs yet.</p>';
    }
    if (bcEnable) bcEnable.checked = Boolean(contract.enabled);
  }

  function appendLog(entry: string): void {
    const contract = readJsonStorage<BlockchainContract>(BC_KEY, {});
    contract.ledger = contract.ledger ?? [];
    contract.ledger.push(`${new Date().toLocaleString()} • ${entry}`);
    writeJsonStorage(BC_KEY, contract);
    renderBC();
  }

  bcEnable?.addEventListener('change', () => {
    const contract = readJsonStorage<BlockchainContract>(BC_KEY, {});
    contract.enabled = bcEnable.checked;
    writeJsonStorage(BC_KEY, contract);
    msgBC(contract.enabled ? 'Blockchain mode enabled' : 'Blockchain mode disabled', 'ok');
  });

  bcDeploy?.addEventListener('click', () => {
    const name = (bcName?.value ?? 'Split Contract').trim();
    if (!name) {
      msgBC('Enter contract name', 'warn');
      return;
    }
    writeJsonStorage<BlockchainContract>(BC_KEY, {
      enabled: Boolean(bcEnable?.checked),
      address: randomAddr(),
      name,
      ledger: [],
    });
    renderBC();
    appendLog(`Deployed ${name}`);
    msgBC('Contract deployed ✅', 'ok');
  });

  renderBC();
});
