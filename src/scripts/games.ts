import '../types/wallet';

type BannerType = 'success' | 'info' | 'warn';

interface NeedsVsWantsItem {
  icon: string;
  name: string;
  type: 'need' | 'want';
}

document.addEventListener('DOMContentLoaded', () => {
  const needs = document.getElementById('bbNeeds') as HTMLInputElement | null;
  const wants = document.getElementById('bbWants') as HTMLInputElement | null;
  const savings = document.getElementById('bbSavings') as HTMLInputElement | null;
  const checkBtn = document.getElementById('bbCheck');
  const result = document.getElementById('bbResult');

  const ssAmount = document.getElementById('ssAmount') as HTMLInputElement | null;
  const ssLog = document.getElementById('ssLog');
  const ssInfo = document.getElementById('ssInfo');
  const ssStreak = document.getElementById('ssStreak');

  const utilLimit = document.getElementById('utilLimit') as HTMLInputElement | null;
  const utilBalance = document.getElementById('utilBalance') as HTMLInputElement | null;
  const utilLimitVal = document.getElementById('utilLimitVal');
  const utilBalanceVal = document.getElementById('utilBalanceVal');
  const utilPct = document.getElementById('utilPct');
  const utilCheck = document.getElementById('utilCheck');

  const nvwIcon = document.getElementById('nvwIcon');
  const nvwItem = document.getElementById('nvwItem');
  const nvwNeed = document.getElementById('nvwNeed');
  const nvwWant = document.getElementById('nvwWant');
  const nvwMsg = document.getElementById('nvwMsg');

  function bannerStyle(type: BannerType): string {
    if (type === 'success') return 'bg-green-500/20 border-green-500/50';
    if (type === 'info') return 'bg-blue-500/20 border-blue-500/50';
    return 'bg-yellow-500/20 border-yellow-500/50';
  }

  function showResult(msg: string, type: BannerType): void {
    if (!result) return;
    result.className = `mt-4 p-4 rounded-lg border ${bannerStyle(type)}`;
    result.textContent = msg;
    result.classList.remove('hidden');
  }

  function awardXP(xp: number): void {
    try {
      const curr = Number.parseInt(localStorage.getItem('gameXP') ?? '0', 10) || 0;
      localStorage.setItem('gameXP', String(curr + xp));
    } catch {
      // Ignore storage errors
    }
  }

  if (checkBtn && needs && wants && savings) {
    checkBtn.addEventListener('click', () => {
      const n = Number.parseFloat(needs.value) || 0;
      const w = Number.parseFloat(wants.value) || 0;
      const s = Number.parseFloat(savings.value) || 0;
      const total = n + w + s;
      const target = 10000;

      if (total !== target) {
        showResult(`Total must equal ₹${target}. You entered ₹${total}.`, 'warn');
        return;
      }

      const nOk = Math.abs(n / target - 0.5) <= 0.05;
      const wOk = Math.abs(w / target - 0.3) <= 0.05;
      const sOk = Math.abs(s / target - 0.2) <= 0.05;
      const score = Number(nOk) + Number(wOk) + Number(sOk);

      if (score === 3) {
        awardXP(150);
        showResult('W move! Perfect ranges. +150 XP 🎉', 'success');
      } else if (score === 2) {
        awardXP(75);
        showResult('Close! 2/3 ranges on point. +75 XP ✨', 'info');
      } else {
        showResult('Not quite. Try matching the 50/30/20 vibe. 💡', 'warn');
      }
    });
  }

  function isSameDay(a: Date, b: Date): boolean {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function isYesterday(today: Date, candidate: Date): boolean {
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    return isSameDay(yesterday, candidate);
  }

  function showStreak(msg: string, type: BannerType): void {
    if (!ssInfo) return;
    ssInfo.className = `mt-4 p-4 rounded-lg border ${bannerStyle(type)}`;
    ssInfo.textContent = msg;
    ssInfo.classList.remove('hidden');
  }

  function updateStreakUI(): void {
    const count = Number.parseInt(localStorage.getItem('savingsStreakCount') ?? '0', 10) || 0;
    if (ssStreak) {
      ssStreak.textContent = `${count} day${count === 1 ? '' : 's'}`;
    }
  }

  updateStreakUI();
  if (ssLog && ssAmount) {
    ssLog.addEventListener('click', () => {
      const amt = Math.max(10, Number.parseFloat(ssAmount.value) || 0);
      const today = new Date();
      const keyLast = 'savingsStreakLast';
      const keyCount = 'savingsStreakCount';
      const lastStr = localStorage.getItem(keyLast);
      const last = lastStr ? new Date(lastStr) : null;

      if (last && isSameDay(today, last)) {
        showStreak('Already logged today. Come back tomorrow for the streak heat. 🔥', 'info');
        return;
      }

      let count = Number.parseInt(localStorage.getItem(keyCount) ?? '0', 10) || 0;
      count = last && isYesterday(today, last) ? count + 1 : 1;

      localStorage.setItem(keyCount, String(count));
      localStorage.setItem(keyLast, today.toISOString());
      const xp = Math.round(20 + Math.min(amt, 200) / 10 + Math.min(count * 5, 50));
      awardXP(xp);
      showStreak(`Saved ₹${amt.toFixed(0)}. Streak: ${count} day(s). +${xp} XP ✅`, 'success');
      updateStreakUI();
    });
  }

  function calcUtil(): { limit: number; bal: number; pct: number } {
    const limit = Number.parseInt(utilLimit?.value ?? '1', 10) || 1;
    const bal = Number.parseInt(utilBalance?.value ?? '0', 10) || 0;
    const pct = Math.min(100, Math.max(0, (bal / Math.max(1, limit)) * 100));
    return { limit, bal, pct };
  }

  function updateUtilUI(): void {
    const { limit, bal, pct } = calcUtil();
    if (utilLimitVal) utilLimitVal.textContent = `₹${limit.toLocaleString()}`;
    if (utilBalanceVal) utilBalanceVal.textContent = `₹${bal.toLocaleString()}`;
    if (utilPct) utilPct.textContent = `${pct.toFixed(1)}%`;
  }

  function showUtil(msg: string, type: BannerType): void {
    const box = document.getElementById('utilInfo');
    if (!box) return;
    box.className = `mt-4 p-4 rounded-lg border ${bannerStyle(type)}`;
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  if (utilLimit && utilBalance && utilPct) {
    utilLimit.value = '50000';
    utilBalance.value = '10000';
    updateUtilUI();
    utilLimit.addEventListener('input', updateUtilUI);
    utilBalance.addEventListener('input', updateUtilUI);
    utilCheck?.addEventListener('click', () => {
      const { pct } = calcUtil();
      if (pct <= 30) {
        awardXP(100);
        showUtil(`Clamped at ${pct.toFixed(1)}%. Chef’s kiss utilization. +100 XP 🎯`, 'success');
      } else if (pct <= 50) {
        awardXP(40);
        showUtil(`Decent at ${pct.toFixed(1)}%. Push under 30% for max XP. +40 XP ⚡`, 'info');
      } else {
        showUtil(`At ${pct.toFixed(1)}%. Bring it down for better score and credit vibes. 📉`, 'warn');
      }
    });
  }

  if (nvwItem && nvwNeed && nvwWant) {
    const items: readonly NeedsVsWantsItem[] = [
      { icon: '🍚', name: 'Rice (home cooking)', type: 'need' },
      { icon: '💊', name: 'Medicine', type: 'need' },
      { icon: '🚌', name: 'Bus pass', type: 'need' },
      { icon: '📱', name: 'New flagship phone', type: 'want' },
      { icon: '🍕', name: 'Pizza takeout', type: 'want' },
      { icon: '👟', name: 'Sneaker upgrade', type: 'want' },
      { icon: '⚡', name: 'Electricity bill', type: 'need' },
      { icon: '🎮', name: 'Gaming subscription', type: 'want' },
      { icon: '🥦', name: 'Groceries', type: 'need' },
      { icon: '☕', name: 'Designer coffee', type: 'want' },
    ];
    let idx = -1;

    const nextCard = (): void => {
      idx = (idx + 1) % items.length;
      const item = items[idx];
      if (nvwIcon) nvwIcon.textContent = item.icon;
      nvwItem.textContent = item.name;
      nvwMsg?.classList.add('hidden');
    };

    const judge = (answer: 'need' | 'want'): void => {
      const item = items[idx];
      if (!item) return;
      const correct = answer === item.type;
      const style = correct
        ? 'bg-green-500/20 border-green-500/50'
        : 'bg-red-500/20 border-red-500/50';
      if (nvwMsg) {
        nvwMsg.className = `p-3 rounded-lg border ${style}`;
        nvwMsg.textContent = correct
          ? 'Nice! +30 XP'
          : `Hmm, that’s more of a ${item.type}. No XP this time.`;
        nvwMsg.classList.remove('hidden');
      }
      if (correct) awardXP(30);
      window.setTimeout(nextCard, 1000);
    };

    nextCard();
    nvwNeed.addEventListener('click', () => judge('need'));
    nvwWant.addEventListener('click', () => judge('want'));
  }
});
