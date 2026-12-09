import '../types/wallet';

document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
      const icon = mobileMenuBtn.querySelector('i');
      if (icon) {
        const isHidden = mobileMenu.classList.contains('hidden');
        icon.classList.toggle('fa-times', !isHidden);
        icon.classList.toggle('fa-bars', isHidden);
      }
    });

    const mobileLinks = mobileMenu.querySelectorAll('a');
    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        const icon = mobileMenuBtn.querySelector('i');
        if (icon) {
          icon.classList.remove('fa-times');
          icon.classList.add('fa-bars');
        }
      });
    });
  }

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event: MouseEvent) => {
      const targetSelector = anchor.getAttribute('href');
      if (!targetSelector || targetSelector === '#') return;
      const target = document.querySelector(targetSelector);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const navbar = document.querySelector('nav');
  window.addEventListener('scroll', () => {
    if (!navbar) return;
    navbar.classList.toggle('shadow-lg', window.scrollY > 100);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.target instanceof HTMLElement) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
  );

  document.querySelectorAll<HTMLElement>('.feature-card, section > div').forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });

  const today = new Date().toISOString().split('T')[0];
  document.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((input) => {
    if (!input.value) {
      input.value = today;
    }
  });

  const heroWelcome = document.getElementById('heroWelcome');
  const storedName = window.Auth?.getStoredUserName() ?? '';
  if (heroWelcome && storedName) {
    heroWelcome.textContent = `Welcome back, ${storedName}. Let’s secure that bag. 💼✨`;
    heroWelcome.classList.remove('hidden');
  }
});
