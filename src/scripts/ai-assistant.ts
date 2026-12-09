import type { Expense, ExpenseCategory } from '../types/wallet';
import { escapeHtml, readJsonStorage, readUserStorage, writeUserStorage } from './utils';

interface ExpenseSummary {
  total: number;
  byCat: Partial<Record<ExpenseCategory, number>>;
  topCategory: ExpenseCategory;
  topAmount: number;
}

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: '🍕 Food',
  transport: '🚗 Transport',
  shopping: '🛍️ Shopping',
  entertainment: '🎬 Entertainment',
  bills: '⚡ Bills',
  savings: '💾 Savings',
  other: '📦 Other',
};

document.addEventListener('DOMContentLoaded', () => {
  const sendBtn = document.getElementById('sendBtn');
  const userInput = document.getElementById('userInput') as HTMLInputElement | null;
  const chatMessages = document.getElementById('chatMessages');
  const quickTipButtons = document.querySelectorAll<HTMLButtonElement>('.quick-tip-btn');
  const dailyTipBar = document.getElementById('dailyTipBar');

  if (!userInput || !chatMessages) return;

  function scrollToBottom(): void {
    if (chatMessages) {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  }

  function addMessage(text: string, sender: 'user' | 'ai'): void {
    if (!chatMessages) return;
    const messageDiv = document.createElement('div');
    messageDiv.className = `flex items-start space-x-3 ${sender === 'user' ? 'justify-end' : ''}`;

    if (sender === 'user') {
      messageDiv.innerHTML = `
        <div class="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl rounded-tr-none p-4 max-w-md chat-bubble-user">
          <p class="text-white">${escapeHtml(text)}</p>
        </div>
        <div class="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
          <i class="fas fa-user text-white"></i>
        </div>
      `;
    } else {
      messageDiv.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
          <span class="text-xl">🤖</span>
        </div>
        <div class="bg-white/20 backdrop-blur-sm rounded-2xl rounded-tl-none p-4 max-w-md chat-bubble-ai">
          <p class="text-white whitespace-pre-line">${escapeHtml(text)}</p>
        </div>
      `;
    }

    chatMessages.appendChild(messageDiv);
    scrollToBottom();
  }

  function addTypingIndicator(): HTMLDivElement {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex items-start space-x-3 typing-indicator';
    messageDiv.innerHTML = `
      <div class="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
        <span class="text-xl">🤖</span>
      </div>
      <div class="bg-white/20 backdrop-blur-sm rounded-2xl rounded-tl-none p-4">
        <div class="flex space-x-2">
          <div class="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <div class="w-2 h-2 bg-white rounded-full animate-pulse" style="animation-delay: 0.2s"></div>
          <div class="w-2 h-2 bg-white rounded-full animate-pulse" style="animation-delay: 0.4s"></div>
        </div>
      </div>
    `;
    chatMessages?.appendChild(messageDiv);
    scrollToBottom();
    return messageDiv;
  }

  function summarizeExpenses(expenses: Expense[]): ExpenseSummary {
    const total = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const byCat: Partial<Record<ExpenseCategory, number>> = {};

    expenses.forEach((exp) => {
      byCat[exp.category] = (byCat[exp.category] ?? 0) + exp.amount;
    });

    const sorted = (Object.entries(byCat) as [ExpenseCategory, number][]).sort(
      (a, b) => b[1] - a[1]
    );
    const [topCategory, topAmount] = sorted[0] ?? ['other', 0];

    return { total, byCat, topCategory, topAmount };
  }

  function formatCurrency(amount: number): string {
    return `₹${amount.toFixed(2)}`;
  }

  function pickRandom(items: readonly string[]): string {
    return items[Math.floor(Math.random() * items.length)] ?? items[0];
  }

  function generateDailyTip(userName: string): string {
    const tips = [
      'Daily tip: Move “fun money” to a separate wallet to avoid impulse spends.',
      'Daily tip: Auto-transfer 10% on payday. Pay future-you first.',
      'Daily tip: Unsubscribe from one unused service today. Tiny win, big energy.',
      'Daily tip: Buy non-perishables in bulk and compare unit prices.',
    ] as const;
    return `${userName ? `${userName}, ` : ''}${pickRandom(tips)}`;
  }

  function generateExpenseResponse(userName: string): string {
    const data = readJsonStorage<Expense[]>('expenses', []);
    if (data.length > 0) {
      const { total, topCategory, topAmount } = summarizeExpenses(data);
      const label = CATEGORY_LABELS[topCategory] ?? topCategory;
      return pickRandom([
        `Low-key flex, ${userName || 'fam'} — you've spent ${formatCurrency(total)} this month. Biggest drip: ${label} at ${formatCurrency(topAmount)}. Want a cap on that category? 🔒`,
        `Heads up ${userName || 'bestie'}: total spend sits at ${formatCurrency(total)}. ${label} is eating most of the pie (${formatCurrency(topAmount)}). Wanna set a soft limit? 🍰`,
        `Spending update: ${formatCurrency(total)} so far. Top category = ${label}. We can cut unnecessary buys there if you want. 👻`,
      ]);
    }
    return pickRandom([
      "Looks a little empty right now. Add a few expenses and I'll share tailored insights. 🔥",
      'No expense data yet. Log some spends in the Tracker and I’ll crunch the numbers. 📊',
      'Let’s start tracking — add one expense and I’ll analyze your spending patterns. ⚡',
    ]);
  }

  function generateSavingResponse(userName: string): string {
    const data = readJsonStorage<Expense[]>('expenses', []);
    const { topCategory, topAmount } = summarizeExpenses(data);
    const nudgeCat = topAmount > 0 ? CATEGORY_LABELS[topCategory] : '🍕 Food';
    return pickRandom([
      `Pro tip ${userName || 'legend'}: try the 50/30/20 split. Trimming ${nudgeCat} a bit could save you 10-15% easily. 💾`,
      `Set an auto-transfer on payday (pay yourself first). Also, ${nudgeCat} has room to chill. 🧊`,
      `Try digital envelope caps per category. Start with ${nudgeCat}. Your future self says thanks. 🙏`,
    ]);
  }

  function generateStockResponse(userName: string): string {
    return pickRandom([
      `Starter pack for ${userName || 'you'}: broad-market index funds/ETFs. Low noise, steady growth. 📈`,
      'Secure the bag first: build a 3–6 month emergency fund before investing. 🛡️',
      'DCA hits different: invest the same amount at regular intervals to smooth volatility. 💼',
      'Only invest money you won’t need for 3–5 years. Short-term swings can be wild. ⚠️',
    ]);
  }

  function explainConcept(topic: string, userName: string): string {
    if (topic.includes('budget')) {
      return 'Budgeting 101: 50% needs, 30% wants, 20% savings. Track, cap, review weekly. 💸';
    }
    if (topic.includes('credit')) {
      return 'Credit basics: pay on time, keep utilization under 30%, avoid unnecessary hard pulls. 💳';
    }
    if (topic.includes('loan')) {
      return 'Loans: check APR, term, and total interest. Pay extra toward principal when you can. 🏠';
    }
    if (topic.includes('crypto')) {
      return 'Crypto basics: DYOR, only risk what you can afford to lose, diversify, and protect keys. 🔐';
    }
    return `Ask “explain budgeting/credit/loans/crypto” for a quick lowdown${userName ? `, ${userName}` : ''}.`;
  }

  function generateFinanceMirror(userName: string): string {
    const data = readJsonStorage<Expense[]>('expenses', []);
    if (data.length === 0) {
      return 'Mirror check: add a few expenses and I’ll spot patterns. 🪞';
    }
    const eveningSpend = data
      .filter((exp) => new Date(exp.date).getHours() >= 18)
      .reduce((sum, exp) => sum + exp.amount, 0);
    const morningSpend = data
      .filter((exp) => new Date(exp.date).getHours() < 12)
      .reduce((sum, exp) => sum + exp.amount, 0);
    const { topCategory, topAmount } = summarizeExpenses(data);

    let msg = `Mirror says${userName ? ` ${userName}` : ''}: `;
    if (eveningSpend > morningSpend * 1.2) {
      msg += 'you spend more in the evenings. Consider an 8pm spending guard. ';
    }
    if (topAmount > 0) {
      msg += `Top category is ${CATEGORY_LABELS[topCategory]} — want a soft cap + nudge?`;
    }
    return msg.trim() || 'Mirror clean. No strong patterns yet. 🧼';
  }

  function generateAIResponse(userMessage: string): string {
    const lower = userMessage.toLowerCase();
    const userName = window.Auth?.getStoredUserName() ?? '';

    if (lower.startsWith('explain ')) {
      return explainConcept(lower.replace('explain ', '').trim(), userName);
    }
    if (lower.includes('daily tip')) return generateDailyTip(userName);
    if (lower.includes('mirror') || lower.includes('emotion')) {
      return generateFinanceMirror(userName);
    }
    if (lower.includes('expense') || lower.includes('spending') || lower.includes('spent')) {
      return generateExpenseResponse(userName);
    }
    if (lower.includes('save') || lower.includes('saving') || lower.includes('budget')) {
      return generateSavingResponse(userName);
    }
    if (lower.includes('stock') || lower.includes('invest')) {
      return generateStockResponse(userName);
    }
    if (lower.includes('help') || lower.includes('how')) {
      return `I got you${userName ? `, ${userName}` : ''}!\n\n• 📊 Read your expense vibes\n• 💰 Saving game plan\n• 📈 Investing starter kit\n• 🎯 Budget setup with caps\n\nSay the word and we roll. 🚀`;
    }
    if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
      return `Hey${userName ? ` ${userName}` : ''}! 👋 Ask me about expenses, savings, budgets, or investments. Let’s level up your money game. 💸`;
    }
    if (lower.includes('thank')) {
      return 'Anytime! 🙌 If you need more tips, just ask.';
    }
    return pickRandom([
      `Let’s lock in a plan${userName ? `, ${userName}` : ''}. Wanna track spends, set a budget, or explore investing? ✨`,
      'Tell me your goal: save more, spend smarter, or invest steadily? 🤝',
      'We can set caps per category and send nudges when you’re close. Want that? 🔔',
    ]);
  }

  function sendMessage(): void {
    const message = userInput?.value.trim() ?? '';
    if (!message || !userInput) return;

    addMessage(message, 'user');
    userInput.value = '';

    const typingIndicator = addTypingIndicator();
    window.setTimeout(() => {
      typingIndicator.remove();
      addMessage(generateAIResponse(message), 'ai');
    }, 900 + Math.random() * 800);
  }

  function showDailyTipOnce(): void {
    if (!dailyTipBar) return;
    const key = 'finai_daily_tip_date';
    const today = new Date().toISOString().slice(0, 10);
    if (readUserStorage(key) !== today) {
      dailyTipBar.textContent = generateDailyTip(window.Auth?.getStoredUserName() ?? '');
      dailyTipBar.classList.remove('hidden');
      writeUserStorage(key, today);
      window.setTimeout(() => dailyTipBar.classList.add('hidden'), 8000);
    }
  }

  const quickTipPrompts: Record<string, string> = {
    expenses: 'Show me my expenses',
    saving: 'Give me saving advice',
    stocks: 'Tell me about stocks and investments',
    budget: 'Help me with budgeting',
  };

  sendBtn?.addEventListener('click', sendMessage);
  userInput.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  quickTipButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tipKey = btn.dataset.tip ?? '';
      const prompt = quickTipPrompts[tipKey];
      if (prompt) {
        userInput.value = prompt;
        sendMessage();
      }
    });
  });

  showDailyTipOnce();
});
