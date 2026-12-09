import type { ChartInstance, Expense, ExpenseCategory, SavingsPot } from '../types/wallet';
import { escapeHtml, readJsonStorage, readUserStorage, showToast, writeJsonStorage, writeUserStorage } from './utils';

const TOTAL_LEAVES = 100;
const POTS_KEY = 'smart_pots_v1';

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: '🍕 Food',
  transport: '🚗 Transport',
  shopping: '🛍️ Shopping',
  entertainment: '🎬 Entertainment',
  bills: '⚡ Bills',
  savings: '💾 Savings',
  other: '📦 Other',
};

interface AlertItem {
  type: 'warning' | 'info' | 'success' | 'danger';
  message: string;
}

function isExpenseCategory(value: string): value is ExpenseCategory {
  return value in CATEGORY_LABELS;
}

function isSameMonthYear(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  return el;
}

function animateIn(el: SVGElement): void {
  el.style.transition = 'all 600ms ease';
  el.style.transformOrigin = 'center';
  el.style.transform = 'scale(0.8) translateY(10px)';
  el.setAttribute('opacity', '0');
  requestAnimationFrame(() => {
    el.setAttribute('opacity', '1');
    el.style.transform = 'scale(1) translateY(0)';
  });
}

function randomLeafColor(): string {
  const greens = ['#22c55e', '#16a34a', '#10b981', '#4ade80'];
  return greens[Math.floor(Math.random() * greens.length)] ?? '#22c55e';
}

document.addEventListener('DOMContentLoaded', () => {
  let expenses: Expense[] = readJsonStorage<Expense[]>('expenses', []);
  let expenseChart: ChartInstance | null = null;
  let monthlyBudget = 10000;

  const addExpenseBtn = document.getElementById('addExpenseBtn');
  const budgetInput = document.getElementById('budgetInput') as HTMLInputElement | null;
  const saveBudgetBtn = document.getElementById('saveBudgetBtn');
  const expenseAmountInput = document.getElementById('expenseAmount') as HTMLInputElement | null;

  function loadBudget(): void {
    const raw = readUserStorage('monthlyBudget');
    const parsed = raw ? Number.parseFloat(raw) : Number.NaN;
    if (!Number.isNaN(parsed) && parsed > 0) {
      monthlyBudget = parsed;
    }
    if (budgetInput) {
      budgetInput.value = String(monthlyBudget);
    }
  }

  function saveExpenses(): void {
    writeJsonStorage('expenses', expenses);
  }

  function addEt2Leaf(canvas: HTMLElement, instant: boolean): void {
    const cx = 260 + Math.random() * 80 + (Math.random() > 0.5 ? 80 : -80) * Math.random();
    const cy = 160 + Math.random() * 120;
    const leaf = svgEl('ellipse', {
      cx,
      cy,
      rx: 10,
      ry: 16,
      fill: randomLeafColor(),
      opacity: instant ? '1' : '0',
    });
    leaf.classList.add('et2-leaf');
    leaf.style.filter = 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))';
    canvas.appendChild(leaf);
    if (!instant) animateIn(leaf);
  }

  function removeEt2Leaf(canvas: HTMLElement, instant: boolean): void {
    const leaf = canvas.querySelector<SVGElement>('.et2-leaf');
    if (!leaf) return;
    if (instant) {
      leaf.remove();
      return;
    }
    leaf.style.transition = 'all 700ms ease';
    leaf.style.transform = 'translateY(40px) rotate(15deg)';
    leaf.setAttribute('opacity', '0');
    window.setTimeout(() => leaf.remove(), 700);
  }

  function drawEt2Branches(canvas: HTMLElement): void {
    const x = 300;
    const configs = [
      { sy: 240, dir: 1, len: 110 },
      { sy: 260, dir: -1, len: 120 },
      { sy: 220, dir: 1, len: 90 },
      { sy: 200, dir: -1, len: 100 },
    ];
    configs.forEach((cfg) => {
      const endX = x + cfg.dir * cfg.len;
      const endY = cfg.sy - 30;
      const path = svgEl('path', {
        d: `M ${x} ${cfg.sy} Q ${x + cfg.dir * 50} ${cfg.sy - 40}, ${endX} ${endY}`,
        stroke: '#5f3b15',
        'stroke-width': '6',
        fill: 'none',
        'stroke-linecap': 'round',
        opacity: '0',
      });
      path.classList.add('et2-branch');
      canvas.appendChild(path);
      animateIn(path);
    });
  }

  function initSavingsTreeSession(): void {
    const canvas = document.getElementById('et2Canvas');
    if (!canvas) return;

    try {
      if (localStorage.getItem('resetSavingsTree') === '1') {
        canvas.innerHTML = '';
        localStorage.removeItem('resetSavingsTree');
      }
    } catch {
      // Ignore storage errors
    }

    if (!canvas.querySelector('#et2-ground')) {
      canvas.appendChild(
        svgEl('rect', {
          id: 'et2-ground',
          x: 0,
          y: 360,
          width: 600,
          height: 40,
          fill: 'rgba(16,185,129,0.5)',
        })
      );
    }

    if (!canvas.querySelector('#et2-trunk')) {
      const trunk = svgEl('rect', {
        id: 'et2-trunk',
        x: 290,
        y: 200,
        width: 20,
        height: 160,
        rx: 8,
        fill: '#7c4a1f',
        opacity: '0',
      });
      canvas.appendChild(trunk);
      animateIn(trunk);
    }

    if (!canvas.querySelector('.et2-branch')) {
      drawEt2Branches(canvas);
    }

    if (!readUserStorage('treeSinceLogin')) {
      writeUserStorage('treeSinceLogin', new Date().toISOString());
    }

    const existingLeaves = canvas.querySelectorAll('.et2-leaf').length;
    for (let i = 0; i < TOTAL_LEAVES - existingLeaves; i += 1) {
      addEt2Leaf(canvas, true);
    }
  }

  function updateSavingsTreeSession(): void {
    const canvas = document.getElementById('et2Canvas');
    if (!canvas) return;

    if (!canvas.querySelector('#et2-trunk')) {
      initSavingsTreeSession();
    }

    const monthlyBase = monthlyBudget || 10000;
    const now = new Date();
    const monthSpent = expenses
      .filter((exp) => exp.category !== 'savings' && isSameMonthYear(new Date(exp.date), now))
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);

    const ratio = Math.max(0, Math.min(1, (monthlyBase - monthSpent) / monthlyBase));
    const targetLeaves = Math.floor(TOTAL_LEAVES * ratio);

    const existingLeaves = canvas.querySelectorAll('.et2-leaf').length;
    if (existingLeaves < targetLeaves) {
      for (let i = 0; i < targetLeaves - existingLeaves; i += 1) addEt2Leaf(canvas, false);
    } else if (existingLeaves > targetLeaves) {
      for (let i = 0; i < existingLeaves - targetLeaves; i += 1) removeEt2Leaf(canvas, false);
    }

    const spentEl = document.getElementById('et2Spent');
    if (spentEl) spentEl.textContent = `₹${monthSpent.toFixed(2)}`;
  }

  function updateStats(): void {
    const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = monthlyBudget - totalSpending;

    const totalEl = document.getElementById('totalSpending');
    const remainingEl = document.getElementById('remainingBudget');
    if (totalEl) totalEl.textContent = `₹${totalSpending.toFixed(2)}`;
    if (!remainingEl) return;

    remainingEl.textContent = `₹${remaining.toFixed(2)}`;
    remainingEl.classList.remove('text-white', 'text-yellow-400', 'text-red-400');

    if (remaining < 0) {
      remainingEl.classList.add('text-red-400');
    } else if (remaining < monthlyBudget * 0.2) {
      remainingEl.classList.add('text-yellow-400');
    } else {
      remainingEl.classList.add('text-white');
    }
  }

  function updateChart(): void {
    if (!expenseChart) return;
    const categoryTotals: Partial<Record<ExpenseCategory, number>> = {};

    expenses.forEach((expense) => {
      categoryTotals[expense.category] = (categoryTotals[expense.category] ?? 0) + expense.amount;
    });

    const entries = Object.entries(categoryTotals) as [ExpenseCategory, number][];
    expenseChart.data.labels = entries.map(([cat]) => CATEGORY_LABELS[cat] ?? cat);
    expenseChart.data.datasets[0].data = entries.map(([, amount]) => amount);
    expenseChart.update();
  }

  function initChart(): void {
    const ctx = document.getElementById('expenseChart') as HTMLCanvasElement | null;
    const ChartCtor = window.Chart;
    if (!ctx || !ChartCtor) return;

    expenseChart = new ChartCtor(ctx, {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Expenses by Category',
            data: [],
            backgroundColor: [
              'rgba(147, 51, 234, 0.8)',
              'rgba(59, 130, 246, 0.8)',
              'rgba(16, 185, 129, 0.8)',
              'rgba(251, 191, 36, 0.8)',
              'rgba(239, 68, 68, 0.8)',
              'rgba(168, 85, 247, 0.8)',
            ],
            borderWidth: 2,
            borderColor: 'rgba(255, 255, 255, 0.3)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: 'white',
              padding: 15,
              font: { size: 12 },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: 'white',
            bodyColor: 'white',
            borderColor: 'rgba(147, 51, 234, 0.5)',
            borderWidth: 1,
          },
        },
      },
    });

    updateChart();
  }

  function updateNotifications(): void {
    const notificationsList = document.getElementById('notificationsList');
    if (!notificationsList) return;

    const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = monthlyBudget - totalSpending;
    const percentageUsed = (totalSpending / Math.max(1, monthlyBudget)) * 100;

    const notifications: AlertItem[] = [];

    if (percentageUsed > 90) {
      notifications.push({ type: 'warning', message: "⚠️ You're close to your monthly limit!" });
    } else if (percentageUsed > 75) {
      notifications.push({
        type: 'info',
        message: `💡 You've used ${Math.round(percentageUsed)}% of your budget this month.`,
      });
    }

    if (remaining > 0 && remaining < 1000) {
      notifications.push({
        type: 'warning',
        message: `💰 Only ₹${remaining.toFixed(0)} left in your budget!`,
      });
    } else if (remaining < 0) {
      notifications.push({
        type: 'danger',
        message: `❌ You've exceeded your budget by ₹${Math.abs(remaining).toFixed(0)}!`,
      });
    }

    notifications.push({ type: 'success', message: '💡 Save ₹500 this week to hit your goal!' });

    const bgColors: Record<AlertItem['type'], string> = {
      warning: 'bg-yellow-500/20 border-yellow-500/50',
      info: 'bg-blue-500/20 border-blue-500/50',
      success: 'bg-green-500/20 border-green-500/50',
      danger: 'bg-red-500/20 border-red-500/50',
    };

    notificationsList.innerHTML = notifications
      .map(
        (notif) => `
          <div class="${bgColors[notif.type]} rounded-lg p-3 notification-enter">
            <p class="text-white text-sm">${escapeHtml(notif.message)}</p>
          </div>
        `
      )
      .join('');
  }

  function updateEcoTracker(): void {
    const coinsEl = document.getElementById('greenCoins');
    const prog = document.getElementById('greenProgress');
    if (!coinsEl || !prog) return;

    const now = new Date();
    const ecoSum = expenses
      .filter((exp) => exp.eco && isSameMonthYear(new Date(exp.date), now))
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);

    coinsEl.textContent = String(Math.floor(ecoSum / 100));
    const pct = Math.min(100, Math.round((ecoSum / Math.max(1, monthlyBudget)) * 100));
    prog.style.width = `${pct}%`;
  }

  function updateHealthScore(): void {
    const scoreEl = document.getElementById('healthScore');
    const emojiEl = document.getElementById('healthEmoji');
    const breakdownEl = document.getElementById('healthBreakdown');
    if (!scoreEl || !emojiEl || !breakdownEl) return;

    const totalSpending = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const percentageUsed = Math.max(0, Math.min(100, (totalSpending / Math.max(1, monthlyBudget)) * 100));
    const budgetScore = 100 - percentageUsed;

    const now = new Date();
    const ecoSum = expenses
      .filter((exp) => exp.eco && isSameMonthYear(new Date(exp.date), now))
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const ecoScore = Math.min(100, (ecoSum / Math.max(1, monthlyBudget)) * 100);

    const pots = readJsonStorage<SavingsPot[]>(POTS_KEY, []);
    const maxStreak = pots.reduce((max, pot) => Math.max(max, pot.streak || 0), 0);
    const streakScore = Math.min(100, maxStreak * 10);

    const score = Math.round(0.5 * budgetScore + 0.3 * ecoScore + 0.2 * streakScore);
    scoreEl.textContent = String(score);
    emojiEl.textContent = score >= 85 ? '🟢' : score >= 70 ? '🟡' : score >= 50 ? '🟠' : '🔴';
    breakdownEl.textContent = `Budget: ${budgetScore.toFixed(0)} • Eco: ${ecoScore.toFixed(0)} • Streak: ${streakScore.toFixed(0)}`;
  }

  function deleteExpense(id: number): void {
    const expToDelete = expenses.find((exp) => exp.id === id);
    expenses = expenses.filter((exp) => exp.id !== id);
    saveExpenses();
    updateStats();
    updateChart();
    renderExpenses();
    updateNotifications();

    const canvas = document.getElementById('et2Canvas');
    if (canvas && expToDelete) {
      const leafUnit = (monthlyBudget || 10000) / TOTAL_LEAVES;
      const units = Math.max(0, Math.floor((expToDelete.amount || 0) / Math.max(1, leafUnit)));
      for (let i = 0; i < units; i += 1) {
        if (expToDelete.category === 'savings') removeEt2Leaf(canvas, false);
        else addEt2Leaf(canvas, false);
      }
    }

    updateSavingsTreeSession();
    updateEcoTracker();
    updateHealthScore();
  }

  function renderExpenses(): void {
    const expensesList = document.getElementById('expensesList');
    if (!expensesList) return;

    if (expenses.length === 0) {
      expensesList.innerHTML =
        '<p class="text-white/50 text-center py-8">No expenses added yet. Add your first expense above!</p>';
      return;
    }

    const sortedExpenses = [...expenses].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    expensesList.innerHTML = sortedExpenses
      .map((expense) => {
        const label = CATEGORY_LABELS[expense.category] ?? '📦 Other';
        const formattedDate = new Date(expense.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });

        return `
          <div class="bg-white/10 rounded-lg p-4 flex justify-between items-center hover:bg-white/15 transition">
            <div class="flex items-center space-x-4">
              <div class="text-3xl">${escapeHtml(label.split(' ')[0] ?? '📦')}</div>
              <div>
                <div class="text-white font-semibold">${escapeHtml(label)}</div>
                <div class="text-purple-200 text-sm">${escapeHtml(formattedDate)}</div>
              </div>
            </div>
            <div class="flex items-center space-x-4">
              <div class="text-white font-bold text-lg">₹${expense.amount.toFixed(2)}</div>
              <button type="button" data-delete-expense="${expense.id}" class="text-red-400 hover:text-red-300 transition" aria-label="Delete expense">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    expensesList.querySelectorAll<HTMLButtonElement>('[data-delete-expense]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number.parseInt(btn.dataset.deleteExpense ?? '0', 10);
        if (id > 0) deleteExpense(id);
      });
    });
  }

  function addExpense(): void {
    const categoryEl = document.getElementById('expenseCategory') as HTMLSelectElement | null;
    const dateEl = document.getElementById('expenseDate') as HTMLInputElement | null;
    const ecoEl = document.getElementById('expenseEco') as HTMLInputElement | null;

    const rawCategory = categoryEl?.value ?? 'other';
    const category: ExpenseCategory = isExpenseCategory(rawCategory) ? rawCategory : 'other';
    const amount = Number.parseFloat(expenseAmountInput?.value ?? '0');
    const date = dateEl?.value ?? '';
    const eco = Boolean(ecoEl?.checked);

    if (!amount || amount <= 0 || !date) {
      showToast('Please fill in all fields with valid values.', 'warn');
      return;
    }

    expenses.push({ id: Date.now(), category, amount, date, eco });
    saveExpenses();
    updateStats();
    updateChart();
    updateNotifications();
    renderExpenses();

    const canvas = document.getElementById('et2Canvas');
    if (canvas) {
      const leafUnit = (monthlyBudget || 10000) / TOTAL_LEAVES;
      const units = Math.max(0, Math.floor(amount / Math.max(1, leafUnit)));
      for (let i = 0; i < units; i += 1) {
        if (category === 'savings') addEt2Leaf(canvas, false);
        else removeEt2Leaf(canvas, false);
      }
    }

    updateSavingsTreeSession();
    updateEcoTracker();
    updateHealthScore();

    if (expenseAmountInput) expenseAmountInput.value = '';
    if (dateEl) dateEl.value = new Date().toISOString().split('T')[0];
  }

  function msgPot(text: string, type: 'ok' | 'warn'): void {
    const el = document.getElementById('potMsg');
    if (!el) return;
    const style =
      type === 'ok'
        ? 'bg-green-500/20 border-green-500/50'
        : 'bg-yellow-500/20 border-yellow-500/50';
    el.className = `p-2 rounded-lg border mt-2 ${style}`;
    el.textContent = text;
    el.classList.remove('hidden');
    window.setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function renderPots(): void {
    const holder = document.getElementById('potsList');
    if (!holder) return;

    const pots = readJsonStorage<SavingsPot[]>(POTS_KEY, []);
    holder.innerHTML = pots
      .map((pot) => {
        const pct = Math.min(100, Math.round((pot.saved / Math.max(1, pot.target)) * 100));
        return `
          <div class="p-3 rounded-lg bg-white/10 border border-white/10">
            <div class="flex items-center justify-between">
              <div class="text-white font-semibold">${escapeHtml(pot.name)}</div>
              <div class="text-purple-200 text-xs">${escapeHtml(pot.deadline)}</div>
            </div>
            <div class="text-purple-200 text-sm">₹${pot.saved.toFixed(0)} / ₹${pot.target.toFixed(0)} • Streak: ${pot.streak}d</div>
            <div class="w-full bg-white/20 rounded-full h-2 mt-1">
              <div class="bg-gradient-to-r from-emerald-500 to-green-600 h-2 rounded-full" style="width:${pct}%"></div>
            </div>
            <div class="mt-2 flex items-center justify-between">
              <label class="text-xs text-white/80 flex items-center space-x-1">
                <input type="radio" name="activePot" ${pot.active ? 'checked' : ''} data-id="${pot.id}"> <span>Active</span>
              </label>
              <button type="button" class="text-red-300 text-xs" data-del="${pot.id}">Remove</button>
            </div>
          </div>
        `;
      })
      .join('');

    holder.querySelectorAll<HTMLInputElement>('input[name="activePot"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const id = Number.parseInt(radio.dataset.id ?? '0', 10);
        const current = readJsonStorage<SavingsPot[]>(POTS_KEY, []);
        current.forEach((p) => {
          p.active = p.id === id;
        });
        writeJsonStorage(POTS_KEY, current);
        renderPots();
      });
    });

    holder.querySelectorAll<HTMLButtonElement>('button[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number.parseInt(btn.dataset.del ?? '0', 10);
        const remaining = readJsonStorage<SavingsPot[]>(POTS_KEY, []).filter((p) => p.id !== id);
        if (remaining.length > 0 && !remaining.some((p) => p.active)) {
          remaining[0].active = true;
        }
        writeJsonStorage(POTS_KEY, remaining);
        renderPots();
        updateHealthScore();
      });
    });
  }

  function initPots(): void {
    const createBtn = document.getElementById('createPotBtn');
    const addBtn = document.getElementById('addToPotBtn');
    renderPots();

    createBtn?.addEventListener('click', () => {
      const nameInput = document.getElementById('potName') as HTMLInputElement | null;
      const targetInput = document.getElementById('potTarget') as HTMLInputElement | null;
      const deadlineInput = document.getElementById('potDeadline') as HTMLInputElement | null;

      const name = nameInput?.value.trim() ?? '';
      const target = Number.parseFloat(targetInput?.value ?? '0') || 0;
      const deadline = deadlineInput?.value ?? '';

      if (!name || target <= 0) {
        msgPot('Enter name and valid target', 'warn');
        return;
      }

      const pots = readJsonStorage<SavingsPot[]>(POTS_KEY, []);
      pots.push({
        id: Date.now(),
        name,
        target,
        saved: 0,
        deadline,
        active: pots.length === 0,
        streak: 0,
        lastDay: '',
      });
      writeJsonStorage(POTS_KEY, pots);
      if (nameInput) nameInput.value = '';
      if (targetInput) targetInput.value = '';
      renderPots();
      msgPot('Pot created ✅', 'ok');
    });

    addBtn?.addEventListener('click', () => {
      const contributionInput = document.getElementById('potContribution') as HTMLInputElement | null;
      const amt = Number.parseFloat(contributionInput?.value ?? '0') || 0;
      if (amt <= 0) {
        msgPot('Enter a valid amount', 'warn');
        return;
      }

      const pots = readJsonStorage<SavingsPot[]>(POTS_KEY, []);
      const active = pots.find((pot) => pot.active);
      if (!active) {
        msgPot('Create and select an active pot first', 'warn');
        return;
      }

      active.saved += amt;
      const today = new Date().toISOString().slice(0, 10);
      if (active.lastDay) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (active.lastDay === yesterday.toISOString().slice(0, 10)) {
          active.streak += 1;
        } else if (active.lastDay !== today) {
          active.streak = 1;
        }
      } else {
        active.streak = 1;
      }
      active.lastDay = today;

      writeJsonStorage(POTS_KEY, pots);
      if (contributionInput) contributionInput.value = '';
      renderPots();
      updateHealthScore();
      msgPot('Added to pot ✅', 'ok');
    });
  }

  loadBudget();
  initChart();
  initSavingsTreeSession();

  addExpenseBtn?.addEventListener('click', addExpense);

  if (saveBudgetBtn && budgetInput) {
    saveBudgetBtn.addEventListener('click', () => {
      const val = Number.parseFloat(budgetInput.value);
      if (!val || val < 100) {
        showToast('Please enter a valid monthly budget (minimum ₹100).', 'warn');
        return;
      }
      monthlyBudget = val;
      writeUserStorage('monthlyBudget', String(monthlyBudget));
      updateStats();
      updateChart();
      updateSavingsTreeSession();
      updateEcoTracker();
      updateHealthScore();
      showToast('Monthly budget saved.', 'success');
    });
  }

  expenseAmountInput?.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Enter') addExpense();
  });

  updateNotifications();
  updateStats();
  renderExpenses();
  updateSavingsTreeSession();
  updateEcoTracker();
  updateHealthScore();
  initPots();
});
