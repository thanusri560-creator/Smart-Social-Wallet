# Smart Social Wallet

Smart Social Wallet is a multi-page personal finance web app built for students and young adults to split group bills, track monthly spending, practice budgeting through mini-games, and build saving habits.

**Live Demo:** https://ais-pre-uxyq7ybhh24ddnenapfbv5-554095704087.asia-southeast1.run.app

## What It Does

- **Bill Splitter (`split-bill.html`):** Five-step flow to pick an expense scenario, add friends, assign who paid and who shared each item, preview a receipt image, and calculate exact net settlements. Includes a group savings challenge board and a local mock smart-contract ledger.
- **Expense Tracker (`expense-tracker.html`):** Log daily expenses by category, set a monthly budget, view a live Chart.js breakdown, track eco-friendly spending, manage savings pots with daily streaks, and watch an animated SVG savings tree respond to spending.
- **FinAI Assistant (`ai-assistant.html`):** Rule-based interactive finance chat that reads your saved expenses from `localStorage` to surface top spending categories, daily tips, and quick concept explainers (budgeting, credit, loans, crypto).
- **Rewards & Quests (`rewards.html`):** Topic-based financial literacy quizzes, XP/level progress, unlockable badges, stock/credit/EMI calculators, quests, and a leaderboard.
- **Mini-Games (`games.html`):** 50/30/20 Budget Builder, daily Savings Streak tracker, Credit Utilization tuner, and Needs vs. Wants card sorter.
- **Media, Alerts & Peer Mentorship (`media.html`, `notifications.html`, `contact.html`):** Save finance shorts/podcasts, view budget and quest alerts in one hub, and post or claim peer mentorship requests.

## Tech Stack

- **Language:** TypeScript (`"strict": true`)
- **Server:** Node.js + Express (`server.ts`)
- **Frontend:** HTML5, Tailwind CSS (CDN), custom CSS (`src/styles/style.css`), Chart.js, canvas-confetti
- **Build & Tooling:** `tsc` for type-checking, `esbuild` for bundling client TypeScript into `dist/js/`, `tsx` for development
- **Persistence:** Browser `localStorage` (namespaced per signed-in display name via `src/scripts/auth.ts`)

## Project Structure

```text
├── server.ts              # Express server serving pages, styles, and compiled scripts
├── tsconfig.json          # Strict TypeScript configuration
├── package.json
├── .env.example
└── src/
    ├── pages/             # Multi-page HTML views
    ├── styles/            # Custom CSS animations and utilities
    ├── types/             # Shared TypeScript interfaces (wallet.ts)
    └── scripts/           # Strict TypeScript client modules (bundled to dist/js/)
```

## Run Locally

### Prerequisites

- Node.js 22+ and npm

### Setup

```bash
git clone https://github.com/thanusri560-creator/genzrepo.git
cd genzrepo
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

- `npm run dev` — Type-checks, bundles client scripts, and starts the Express server on port 3000.
- `npm run build` — Runs `tsc --noEmit` and compiles `src/scripts/*.ts` into `dist/js/`.
- `npm run lint` — Runs strict TypeScript type-checking (`tsc --noEmit`).
- `npm start` — Starts `server.ts` directly with Node.js (run `npm run build` first).

## License

MIT — see [LICENSE](./LICENSE).
