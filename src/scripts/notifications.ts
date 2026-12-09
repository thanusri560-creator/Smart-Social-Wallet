import type { Expense, Quest, SavingsPot } from '../types/wallet';
import { escapeHtml, readJsonStorage, readUserStorage } from './utils';

type NotificationLevel = 'info' | 'warn' | 'danger';

function buildCard(text: string, type: NotificationLevel): string {
  const color =
    type === 'warn'
      ? 'bg-yellow-500/20 border-yellow-500/50'
      : type === 'danger'
        ? 'bg-red-500/20 border-red-500/50'
        : 'bg-blue-500/20 border-blue-500/50';
  return `<div class="${color} rounded-lg p-3 border text-white">${escapeHtml(text)}</div>`;
}

document.addEventListener('DOMContentLoaded', () => {
  const hub = document.getElementById('notifHub');
  if (!hub) return;

  const items: string[] = [];

  const expenses = readJsonStorage<Expense[]>('expenses', []);
  const budget = Number.parseFloat(readUserStorage('monthlyBudget') ?? '10000') || 10000;
  const total = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const pct = Math.round((total / Math.max(1, budget)) * 100);

  if (pct >= 80) {
    items.push(
      buildCard(
        `You’ve hit ${pct}% of your monthly budget — want to balance categories?`,
        pct >= 100 ? 'danger' : 'warn'
      )
    );
  }

  const ecoSum = expenses
    .filter((exp) => exp.eco)
    .reduce((sum, exp) => sum + (exp.amount || 0), 0);
  if (ecoSum > 0) {
    items.push(buildCard(`₹${ecoSum.toFixed(0)} eco-spend so far — keep stacking Green Coins! 🌱`, 'info'));
  }

  const pots = readJsonStorage<SavingsPot[]>('smart_pots_v1', []);
  const activePot = pots.find((pot) => pot.active);
  if (activePot) {
    items.push(
      buildCard(
        `Active goal “${activePot.name}”: ₹${activePot.saved.toFixed(0)}/${activePot.target.toFixed(0)} • Streak ${activePot.streak || 0}d`,
        'info'
      )
    );
  }

  const quests = readJsonStorage<Quest[]>('finance_quests_v1', []);
  const openQuests = quests.filter((quest) => !quest.done);
  if (openQuests.length > 0) {
    items.push(
      buildCard(`${openQuests.length} quest(s) open — knock one out today for XP!`, 'info')
    );
  }

  const tipDate = readUserStorage('finai_daily_tip_date');
  const today = new Date().toISOString().slice(0, 10);
  if (tipDate !== today) {
    items.push(buildCard('New daily tip waiting in FinAI.', 'info'));
  }

  hub.innerHTML = items.join('') || buildCard('No alerts right now. You’re vibing. ✅', 'info');
});
