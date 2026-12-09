import type { AuthApi } from '../types/wallet';

function getStoredUserName(): string {
  try {
    return localStorage.getItem('userName') ?? '';
  } catch {
    return '';
  }
}

function setStoredUserName(name: string): void {
  try {
    localStorage.setItem('userName', name);
  } catch {
    // Ignore storage errors
  }
}

function clearStoredUserName(): void {
  try {
    localStorage.removeItem('userName');
  } catch {
    // Ignore storage errors
  }
}

function namespaceKey(key: string): string {
  const user = getStoredUserName();
  return user ? `u:${user}:${key}` : key;
}

function userGetItem(key: string): string | null {
  try {
    return localStorage.getItem(namespaceKey(key));
  } catch {
    return null;
  }
}

function userSetItem(key: string, val: string): void {
  try {
    localStorage.setItem(namespaceKey(key), val);
  } catch {
    // Ignore storage errors
  }
}

function userRemoveItem(key: string): void {
  try {
    localStorage.removeItem(namespaceKey(key));
  } catch {
    // Ignore storage errors
  }
}

function applyNavGreeting(): void {
  const name = getStoredUserName();
  const greetingEl = document.getElementById('navUserGreeting');
  const authCtaEl = document.getElementById('navAuthCta');

  if (greetingEl) {
    greetingEl.textContent = name ? `Hey, ${name} ✨` : '';
    greetingEl.classList.toggle('hidden', !name);
  }

  if (!authCtaEl) return;

  authCtaEl.textContent = '';

  if (name) {
    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'logoutBtn';
    logoutBtn.type = 'button';
    logoutBtn.className = 'text-white/80 hover:text-purple-300 transition';
    logoutBtn.textContent = 'Logout';
    logoutBtn.addEventListener('click', () => {
      clearStoredUserName();
      applyNavGreeting();
      if (window.location.pathname.toLowerCase().endsWith('index.html') || window.location.pathname === '/') {
        return;
      }
      window.location.href = 'login.html';
    });
    authCtaEl.appendChild(logoutBtn);
  } else {
    const loginLink = document.createElement('a');
    loginLink.href = 'login.html';
    loginLink.className = 'text-white/80 hover:text-purple-300 transition';
    loginLink.textContent = 'Login';
    authCtaEl.appendChild(loginLink);
  }
}

const authApi: AuthApi = {
  getStoredUserName,
  setStoredUserName,
  clearStoredUserName,
  userStorage: {
    getItem: userGetItem,
    setItem: userSetItem,
    removeItem: userRemoveItem,
    ns: namespaceKey,
  },
};

window.Auth = authApi;

document.addEventListener('DOMContentLoaded', () => {
  applyNavGreeting();
});
