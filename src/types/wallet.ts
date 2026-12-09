export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'bills'
  | 'savings'
  | 'other';

export interface Expense {
  id: number;
  category: ExpenseCategory;
  amount: number;
  date: string;
  eco: boolean;
}

export interface SavingsPot {
  id: number;
  name: string;
  target: number;
  saved: number;
  deadline: string;
  active: boolean;
  streak: number;
  lastDay: string;
}

export interface BillItem {
  name: string;
  amount: number;
  buyer: string;
  users: string[];
}

export type SplitScenario = 'food' | 'rent' | 'shopping' | 'party' | 'travel';

export interface GroupChallenge {
  name?: string;
  target?: number | null;
  scores?: Record<string, number>;
}

export interface BlockchainContract {
  enabled?: boolean;
  address?: string;
  name?: string;
  ledger?: string[];
}

export type QuizDomain = 'general' | 'budgeting' | 'investing' | 'credit' | 'crypto';

export interface QuizQuestion {
  question: string;
  options: readonly string[];
  correct: number;
}

export interface Quest {
  id: string;
  title: string;
  desc: string;
  xp: number;
  done: boolean;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  ts: number;
}

export interface Mentor {
  id: number;
  name: string;
  areas: string;
}

export interface MentorRequest {
  id: number;
  topic: string;
  details: string;
  status: 'Open' | 'Assigned';
}

export interface ShortMediaItem {
  id: number;
  title: string;
  desc: string;
  url: string;
}

export interface PodcastItem {
  id: number;
  title: string;
  url: string;
}

export interface UserStorageApi {
  getItem: (key: string) => string | null;
  setItem: (key: string, val: string) => void;
  removeItem: (key: string) => void;
  ns: (key: string) => string;
}

export interface AuthApi {
  getStoredUserName: () => string;
  setStoredUserName: (name: string) => void;
  clearStoredUserName: () => void;
  userStorage: UserStorageApi;
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor: string[];
  borderWidth: number;
  borderColor: string;
}

export interface ChartInstance {
  data: {
    labels: string[];
    datasets: ChartDataset[];
  };
  update: () => void;
}

export interface ChartConfig {
  type: 'doughnut';
  data: {
    labels: string[];
    datasets: ChartDataset[];
  };
  options: {
    responsive: boolean;
    maintainAspectRatio: boolean;
    plugins: {
      legend: {
        position: string;
        labels: {
          color: string;
          padding: number;
          font: { size: number };
        };
      };
      tooltip: {
        backgroundColor: string;
        titleColor: string;
        bodyColor: string;
        borderColor: string;
        borderWidth: number;
      };
    };
  };
}

export interface ConfettiOptions {
  particleCount?: number;
  spread?: number;
  angle?: number;
  origin?: { x?: number; y?: number };
}

declare global {
  interface Window {
    Auth?: AuthApi;
    Chart?: new (ctx: HTMLCanvasElement, config: ChartConfig) => ChartInstance;
    confetti?: (options?: ConfettiOptions) => void;
  }
}
