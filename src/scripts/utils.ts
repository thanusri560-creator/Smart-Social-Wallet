export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function readUserStorage(key: string): string | null {
  try {
    if (window.Auth?.userStorage) {
      return window.Auth.userStorage.getItem(key);
    }
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeUserStorage(key: string, value: string): void {
  try {
    if (window.Auth?.userStorage) {
      window.Auth.userStorage.setItem(key, value);
      return;
    }
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  const raw = readUserStorage(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage<T>(key: string, value: T): void {
  writeUserStorage(key, JSON.stringify(value));
}

export type ToastVariant = 'info' | 'success' | 'warn' | 'error';

export function showToast(message: string, variant: ToastVariant = 'info'): void {
  const colorClasses: Record<ToastVariant, string> = {
    info: 'from-purple-600 to-blue-600 border-purple-300/40',
    success: 'from-emerald-600 to-green-600 border-emerald-300/40',
    warn: 'from-amber-600 to-orange-600 border-amber-300/40',
    error: 'from-red-600 to-rose-600 border-red-300/40',
  };

  const toast = document.createElement('div');
  toast.role = 'status';
  toast.className = `fixed top-20 left-1/2 -translate-x-1/2 bg-gradient-to-r ${colorClasses[variant]} border text-white px-6 py-3 rounded-full z-50 shadow-xl transition-all duration-300 text-sm font-medium`;
  toast.textContent = message;
  document.body.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translate(-50%, -16px)';
    window.setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}
