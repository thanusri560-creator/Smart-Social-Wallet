import '../types/wallet';

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('loginName') as HTMLInputElement | null;
  const btn = document.getElementById('loginBtn') as HTMLButtonElement | null;
  const err = document.getElementById('loginError');

  if (!input || !btn || !err) return;

  btn.addEventListener('click', () => {
    const name = input.value.trim();
    if (name.length < 2) {
      err.classList.remove('hidden');
      return;
    }

    err.classList.add('hidden');
    window.Auth?.setStoredUserName(name);

    try {
      localStorage.setItem('resetSavingsTree', '1');
      localStorage.setItem('treeSinceLogin', new Date().toISOString());
    } catch {
      // Ignore storage errors
    }

    window.location.href = 'index.html';
  });

  input.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      btn.click();
    }
  });
});
