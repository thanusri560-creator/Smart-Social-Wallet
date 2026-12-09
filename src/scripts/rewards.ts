import type { LeaderboardEntry, Quest, QuizDomain, QuizQuestion } from '../types/wallet';
import { escapeHtml, readJsonStorage, readUserStorage, showToast, writeJsonStorage, writeUserStorage } from './utils';

const QUESTION_BANK: Record<QuizDomain, readonly QuizQuestion[]> = {
  general: [
    { question: 'What is the recommended percentage of income to save?', options: ['10%', '20%', '30%', '5%'], correct: 1 },
    { question: 'What does ETF stand for?', options: ['Exchange Traded Fund', 'Electronic Trading Fund', 'Equity Transfer Fund', 'Expense Tracking Fund'], correct: 0 },
    { question: 'What is an emergency fund?', options: ['Money for vacations', '3-6 months of expenses saved', 'Investment portfolio', 'Credit card limit'], correct: 1 },
    { question: 'Which of the following is a liability?', options: ['Savings', 'Salary', 'Credit Card Debt', 'Equity'], correct: 2 },
    { question: 'APR refers to?', options: ['Annual Percentage Rate', 'Average Pay Rate', 'Annual Profit Ratio', 'Applied Payment Rate'], correct: 0 },
  ],
  budgeting: [
    { question: '50/30/20 rule allocates 20% to?', options: ['Wants', 'Needs', 'Savings/Debt payoff', 'Entertainment'], correct: 2 },
    { question: 'Zero-based budgeting means?', options: ['Spending all money', 'Every rupee is assigned a job', 'No savings', 'No expenses'], correct: 1 },
    { question: 'Which tool helps track categories best?', options: ['Random notes', 'Category envelopes', 'Guessing', 'None'], correct: 1 },
    { question: 'Best day to set budget?', options: ['Payday', 'End of month', 'Random', 'Never'], correct: 0 },
    { question: 'A sinking fund is for?', options: ['Daily coffee', 'Known future expense', 'Emergency only', 'Investing'], correct: 1 },
  ],
  investing: [
    { question: 'Diversification helps by?', options: ['Increasing risk', 'Eliminating taxes', 'Reducing risk', 'Doubling returns'], correct: 2 },
    { question: 'DCA stands for?', options: ['Dollar-Cost Averaging', 'Direct Cash Allocation', 'Debt Coverage Amount', 'Daily Capital Avg'], correct: 0 },
    { question: 'Index fund tracks?', options: ['A market index', 'Random picks', 'Crypto only', 'Gold only'], correct: 0 },
    { question: 'Time in market beats?', options: ['Luck', 'Timing the market', 'Leverage', 'Dividends'], correct: 1 },
    { question: 'Before investing you should have?', options: ['Car loan', 'New phone', 'Emergency fund', 'Travel plan'], correct: 2 },
  ],
  credit: [
    { question: 'Good credit utilization is under?', options: ['10%', '30%', '60%', '90%'], correct: 1 },
    { question: 'Paying only minimum leads to?', options: ['No interest', 'Faster payoff', 'More interest', 'Rewards blocked'], correct: 2 },
    { question: 'Hard inquiry can?', options: ['Boost score', 'Lower score temporarily', 'No effect', 'Freeze account'], correct: 1 },
    { question: 'Longest factor in credit score?', options: ['Payment history', 'New credit', 'Credit mix', 'Length of history'], correct: 3 },
    { question: 'Best time to pay bill?', options: ['After due date', 'On due date', 'Before statement close', 'When reminder comes'], correct: 2 },
  ],
  crypto: [
    { question: 'Blockchain is a?', options: ['Central database', 'Distributed ledger', 'Bank', 'Spreadsheet'], correct: 1 },
    { question: 'Private key should be?', options: ['Shared', 'Written on wall', 'Kept secret', 'Emailed'], correct: 2 },
    { question: 'Bitcoin supply is?', options: ['Unlimited', '21 million', 'Variable', 'Unknown'], correct: 1 },
    { question: 'Stablecoin aims to track?', options: ['Gold', 'Stocks', 'A fiat currency', 'Random index'], correct: 2 },
    { question: 'DYOR means?', options: ['Do Your Own Research', 'Don’t Yield On Risk', 'Dynamic Yield On Return', 'Daily Yearly Offset Rate'], correct: 0 },
  ],
};

const QUESTS_KEY = 'finance_quests_v1';
const DEFAULT_QUESTS: readonly Quest[] = [
  { id: 'q_survive_10k', title: 'Survive the Month on ₹10,000', desc: 'Track every spend and stay under ₹10k this month.', xp: 300, done: false },
  { id: 'q_escape_debt', title: 'Escape Debt Trap', desc: 'Add 3 “bills” payments this month and keep total down from last month.', xp: 400, done: false },
  { id: 'q_invest_7d', title: 'Invest Smart in 7 Days', desc: 'Complete 7 quizzes in Investing domain this week.', xp: 350, done: false },
];

const BADGE_INFO: Record<string, string> = {
  'smart-saver': "Smart Saver - You've mastered saving!",
  'budget-hero': "Budget Hero - You're great at budgeting!",
  'stock-explorer': 'Stock Explorer - You know your investments!',
  'investment-guru': 'Investment Guru - Expert level investor!',
  'spending-master': 'Spending Master - You track everything!',
  'quiz-champion': 'Quiz Champion - Top quiz performer!',
};

function isQuizDomain(value: string): value is QuizDomain {
  return value in QUESTION_BANK;
}

document.addEventListener('DOMContentLoaded', () => {
  let currentQuizQuestion = 0;
  let quizScore = 0;
  let userXP = 1250;
  let activeQuiz: QuizQuestion[] = [];

  const startQuizBtn = document.getElementById('startQuizBtn');
  const badgeCards = document.querySelectorAll<HTMLElement>('.badge-card');
  const domainSelect = document.getElementById('quizDomain') as HTMLSelectElement | null;
  const lengthSelect = document.getElementById('quizLength') as HTMLSelectElement | null;

  function triggerConfetti(): void {
    const fire = window.confetti;
    if (!fire) return;
    fire({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    window.setTimeout(() => {
      fire({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0 } });
      fire({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1 } });
    }, 250);
  }

  function updateXPProgress(): void {
    const xpPerLevel = 250;
    const currentLevelXP = userXP % xpPerLevel;
    const progressPercentage = (currentLevelXP / xpPerLevel) * 100;
    const nextLevelXP = xpPerLevel - currentLevelXP;

    const xpEl = document.getElementById('userXP');
    const levelEl = document.getElementById('userLevel');
    const nextEl = document.getElementById('nextLevelXP');
    const progressBar = document.getElementById('xpProgress');

    if (xpEl) xpEl.textContent = userXP.toLocaleString();
    writeUserStorage('userXP', String(userXP));
    if (levelEl) levelEl.textContent = String(Math.floor(userXP / xpPerLevel) + 1);
    if (nextEl) nextEl.textContent = String(nextLevelXP);

    if (progressBar) {
      progressBar.style.width = `${progressPercentage}%`;
      const pctSpan = progressBar.querySelector('span');
      if (pctSpan) pctSpan.textContent = `${Math.round(progressPercentage)}%`;
    }
  }

  function unlockBadge(badgeName: string): void {
    const badgeCard = document.querySelector<HTMLElement>(`[data-badge="${badgeName}"]`);
    if (!badgeCard || !badgeCard.classList.contains('bg-white/5')) return;

    badgeCard.classList.remove('bg-white/5', 'border-white/10');
    badgeCard.classList.add('bg-gradient-to-br', 'from-purple-600/30', 'to-blue-600/30', 'border-purple-500/50');

    const icon = badgeCard.querySelector('.text-5xl');
    const statusText = badgeCard.querySelector('.text-xs');
    icon?.classList.remove('opacity-50');
    if (statusText) {
      statusText.classList.remove('text-purple-200/50');
      statusText.classList.add('text-purple-200');
      statusText.textContent = 'Unlocked!';
    }

    triggerConfetti();
    showToast(`🎉 Badge Unlocked: ${badgeName.replace('-', ' ').toUpperCase()}! 🎉`, 'success');
  }

  function checkBadgeUnlock(): void {
    if (userXP >= 2000) unlockBadge('investment-guru');
    if (quizScore >= 3) unlockBadge('quiz-champion');
  }

  function buildQuiz(domain: QuizDomain, length: number): QuizQuestion[] {
    const bank = QUESTION_BANK[domain];
    const recentKey = `quiz_recent_${domain}`;
    let recent: string[] = [];
    try {
      recent = JSON.parse(sessionStorage.getItem(recentKey) ?? '[]') as string[];
    } catch {
      recent = [];
    }

    const shuffled = [...bank].sort(() => Math.random() - 0.5);
    const filtered = shuffled.filter((q) => !recent.includes(q.question));
    const needed = Math.max(1, Math.min(length, bank.length));
    let pick = filtered.slice(0, needed);

    if (pick.length < needed) {
      const rest = shuffled.filter((q) => !pick.includes(q)).slice(0, needed - pick.length);
      pick = pick.concat(rest);
    }

    const newRecent = pick.map((q) => q.question).concat(recent).slice(0, needed * 2);
    try {
      sessionStorage.setItem(recentKey, JSON.stringify(newRecent));
    } catch {
      // Ignore sessionStorage errors
    }

    return pick;
  }

  function showQuizFeedback(message: string, isCorrect: boolean): void {
    const quizResult = document.getElementById('quizResult');
    const resultText = document.getElementById('resultText');
    if (!quizResult || !resultText) return;

    resultText.textContent = message;
    quizResult.className = isCorrect
      ? 'mt-4 p-4 bg-green-500/20 border border-green-500/50 rounded-lg'
      : 'mt-4 p-4 bg-yellow-500/20 border border-yellow-500/50 rounded-lg';
    quizResult.classList.remove('hidden');

    window.setTimeout(() => quizResult.classList.add('hidden'), 2000);
  }

  function endQuiz(): void {
    const startBtn = document.getElementById('startQuizBtn');
    const questionText = document.getElementById('questionText');
    const quizOptions = document.getElementById('quizOptions');
    const quizResult = document.getElementById('quizResult');
    const resultText = document.getElementById('resultText');

    if (questionText) questionText.textContent = 'Quiz Completed!';
    if (quizOptions) quizOptions.innerHTML = '';

    const percentage = Math.round((quizScore / Math.max(1, activeQuiz.length)) * 100);
    const xpEarned = quizScore * 50;

    userXP += xpEarned;
    updateXPProgress();

    let message = '';
    if (percentage === 100) {
      message = `🎉 Perfect score! You earned ${xpEarned} XP! 🎉`;
      triggerConfetti();
      checkBadgeUnlock();
    } else if (percentage >= 75) {
      message = `Great job! You scored ${quizScore}/${activeQuiz.length} (${percentage}%). You earned ${xpEarned} XP! ✨`;
      triggerConfetti();
    } else {
      message = `You scored ${quizScore}/${activeQuiz.length} (${percentage}%). You earned ${xpEarned} XP! Keep learning! 💪`;
    }

    if (resultText) resultText.textContent = message;
    quizResult?.classList.remove('hidden');
    if (startBtn) {
      startBtn.textContent = 'Take Quiz Again 🔄';
      startBtn.classList.remove('hidden');
    }
  }

  function handleAnswer(selectedOption: number): void {
    const question = activeQuiz[currentQuizQuestion];
    if (!question) return;

    const options = document.querySelectorAll<HTMLButtonElement>('.quiz-option');
    options.forEach((btn) => {
      btn.disabled = true;
      btn.style.cursor = 'not-allowed';
    });

    if (selectedOption === question.correct) {
      options[selectedOption]?.classList.add('bg-green-500/50', 'border-green-500');
      quizScore += 1;
      showQuizFeedback('Correct! ✓', true);
    } else {
      options[selectedOption]?.classList.add('bg-red-500/50', 'border-red-500');
      options[question.correct]?.classList.add('bg-green-500/50', 'border-green-500');
      showQuizFeedback('Incorrect. The correct answer is highlighted.', false);
    }

    window.setTimeout(() => {
      currentQuizQuestion += 1;
      displayQuestion();
    }, 2000);
  }

  function displayQuestion(): void {
    if (currentQuizQuestion >= activeQuiz.length) {
      endQuiz();
      return;
    }

    const question = activeQuiz[currentQuizQuestion];
    const questionText = document.getElementById('questionText');
    const quizOptions = document.getElementById('quizOptions');
    if (!question || !questionText || !quizOptions) return;

    questionText.textContent = `Question ${currentQuizQuestion + 1}/${activeQuiz.length}: ${question.question}`;
    quizOptions.innerHTML = question.options
      .map(
        (option, index) => `
          <button type="button" class="quiz-option w-full text-left bg-white/20 hover:bg-white/30 text-white p-4 rounded-lg transition duration-300 border border-white/30 hover:border-purple-500" data-option="${index}">
            ${escapeHtml(option)}
          </button>
        `
      )
      .join('');

    quizOptions.querySelectorAll<HTMLButtonElement>('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const selectedOption = Number.parseInt(btn.dataset.option ?? '-1', 10);
        if (selectedOption >= 0) handleAnswer(selectedOption);
      });
    });
  }

  function startQuiz(domain: QuizDomain, length: number): void {
    currentQuizQuestion = 0;
    quizScore = 0;
    activeQuiz = buildQuiz(domain, length);

    document.getElementById('startQuizBtn')?.classList.add('hidden');
    document.getElementById('quizResult')?.classList.add('hidden');
    displayQuestion();
  }

  function initSimulators(): void {
    document.getElementById('simStockBtn')?.addEventListener('click', () => {
      const amt = Number.parseFloat((document.getElementById('simStockAmt') as HTMLInputElement | null)?.value ?? '0') || 0;
      const pct = Number.parseFloat((document.getElementById('simStockPct') as HTMLInputElement | null)?.value ?? '0') || 0;
      const out = document.getElementById('simStockOut');
      const res = amt * (1 + pct / 100);
      if (out) out.textContent = `Result: ₹${res.toFixed(2)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
    });

    document.getElementById('simCreditBtn')?.addEventListener('click', () => {
      const limit = Number.parseFloat((document.getElementById('simLimit') as HTMLInputElement | null)?.value ?? '1') || 1;
      const bal = Number.parseFloat((document.getElementById('simBalance') as HTMLInputElement | null)?.value ?? '0') || 0;
      const out = document.getElementById('simCreditOut');
      const util = Math.min(100, Math.max(0, (bal / Math.max(1, limit)) * 100));
      let msg = `Utilization: ${util.toFixed(1)}%`;
      if (util <= 30) msg += ' ✅ Ideal';
      else if (util <= 50) msg += ' ⚠️ Bring below 30%';
      else msg += ' ❌ Too high';
      if (out) out.textContent = msg;
    });

    document.getElementById('simLoanBtn')?.addEventListener('click', () => {
      const principal = Number.parseFloat((document.getElementById('simLoanP') as HTMLInputElement | null)?.value ?? '0') || 0;
      const rate = (Number.parseFloat((document.getElementById('simLoanR') as HTMLInputElement | null)?.value ?? '0') || 0) / 1200;
      const months = Number.parseInt((document.getElementById('simLoanN') as HTMLInputElement | null)?.value ?? '1', 10) || 1;
      const out = document.getElementById('simLoanOut');
      if (!out) return;
      if (rate === 0) {
        out.textContent = `EMI: ₹${(principal / months).toFixed(2)}`;
        return;
      }
      const emi = (principal * rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
      out.textContent = `EMI: ₹${emi.toFixed(2)}`;
    });
  }

  function initCommunityBattles(): void {
    const submit = document.getElementById('cbSubmit');
    const board = document.getElementById('cbBoard');
    const msg = document.getElementById('cbMsg');
    const key = 'community_battles_v1';

    function loadBoard(): LeaderboardEntry[] {
      try {
        return JSON.parse(localStorage.getItem(key) ?? '[]') as LeaderboardEntry[];
      } catch {
        return [];
      }
    }

    function saveBoard(entries: LeaderboardEntry[]): void {
      try {
        localStorage.setItem(key, JSON.stringify(entries));
      } catch {
        // Ignore storage errors
      }
    }

    function showBoardMsg(text: string, ok: boolean): void {
      if (!msg) return;
      msg.className = `p-2 rounded border mb-3 ${ok ? 'bg-green-500/20 border-green-500/50' : 'bg-yellow-500/20 border-yellow-500/50'}`;
      msg.textContent = text;
      msg.classList.remove('hidden');
      window.setTimeout(() => msg.classList.add('hidden'), 2000);
    }

    function renderBoard(): void {
      if (!board) return;
      const list = loadBoard()
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .slice(0, 20);
      board.innerHTML =
        list
          .map(
            (entry, idx) =>
              `<div class="p-3 rounded bg-white/10 border border-white/10 flex items-center justify-between"><div class="text-white">#${idx + 1} ${escapeHtml(entry.name)}</div><div class="text-green-300 font-semibold">${entry.score}</div></div>`
          )
          .join('') || '<p class="text-purple-200">No entries yet.</p>';
    }

    submit?.addEventListener('click', () => {
      const nameInput = document.getElementById('cbName') as HTMLInputElement | null;
      const scoreInput = document.getElementById('cbScore') as HTMLInputElement | null;
      const name = nameInput?.value.trim() ?? '';
      const score = Number.parseInt(scoreInput?.value ?? '0', 10) || 0;
      if (!name || score <= 0) {
        showBoardMsg('Enter name and positive score', false);
        return;
      }
      const list = loadBoard();
      list.push({ name, score, ts: Date.now() });
      saveBoard(list);
      if (nameInput) nameInput.value = '';
      if (scoreInput) scoreInput.value = '';
      renderBoard();
      showBoardMsg('Submitted ✅', true);
    });

    renderBoard();
  }

  function loadQuests(): Quest[] {
    return readJsonStorage<Quest[]>(QUESTS_KEY, DEFAULT_QUESTS.map((q) => ({ ...q })));
  }

  function renderQuests(): void {
    const holder = document.getElementById('questsList');
    if (!holder) return;
    const quests = loadQuests();
    holder.innerHTML = quests
      .map(
        (quest) => `
          <div class="p-4 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between">
            <div>
              <div class="text-white font-semibold">${escapeHtml(quest.title)}</div>
              <div class="text-purple-200 text-sm">${escapeHtml(quest.desc)}</div>
            </div>
            <div class="flex items-center space-x-3">
              <span class="text-yellow-300 text-sm">${quest.xp} XP</span>
              ${
                quest.done
                  ? '<span class="text-green-400 font-semibold">Completed</span>'
                  : `<button type="button" class="mark-quest px-3 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white" data-id="${escapeHtml(quest.id)}">Mark Done</button>`
              }
            </div>
          </div>
        `
      )
      .join('');

    holder.querySelectorAll<HTMLButtonElement>('.mark-quest').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (!id) return;
        const current = loadQuests();
        const found = current.find((q) => q.id === id);
        if (!found || found.done) return;
        found.done = true;
        userXP += found.xp;
        updateXPProgress();
        writeJsonStorage(QUESTS_KEY, current);
        renderQuests();
        triggerConfetti();
        showToast(`Quest completed: ${found.title} (+${found.xp} XP)`, 'success');
      });
    });
  }

  startQuizBtn?.addEventListener('click', () => {
    const rawDomain = domainSelect?.value ?? 'general';
    const domain: QuizDomain = isQuizDomain(rawDomain) ? rawDomain : 'general';
    const length = Number.parseInt(lengthSelect?.value ?? '10', 10) || 10;
    startQuiz(domain, length);
  });

  badgeCards.forEach((card) => {
    card.addEventListener('click', () => {
      const badge = card.dataset.badge ?? '';
      if (card.classList.contains('bg-white/5')) {
        showToast('This badge is locked. Complete more activities to unlock it!', 'info');
      } else {
        showToast(BADGE_INFO[badge] ?? 'Badge information', 'info');
      }
    });
  });

  const savedXP = readUserStorage('userXP');
  if (savedXP) {
    const parsedXP = Number.parseInt(savedXP, 10);
    if (!Number.isNaN(parsedXP)) userXP = parsedXP;
  }

  updateXPProgress();
  renderQuests();
  initSimulators();
  initCommunityBattles();
});
