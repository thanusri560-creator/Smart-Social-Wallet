import type { PodcastItem, ShortMediaItem } from '../types/wallet';
import { escapeHtml, readJsonStorage, sanitizeUrl, showToast, writeJsonStorage } from './utils';

const SHORTS_KEY = 'media_shorts_v1';
const PODS_KEY = 'media_pods_v1';

document.addEventListener('DOMContentLoaded', () => {
  const addShortBtn = document.getElementById('addShortBtn');
  const addPodBtn = document.getElementById('addPodBtn');
  const shortsList = document.getElementById('shortsList');
  const podsList = document.getElementById('podsList');

  function render(): void {
    const shorts = readJsonStorage<ShortMediaItem[]>(SHORTS_KEY, []);
    const pods = readJsonStorage<PodcastItem[]>(PODS_KEY, []);

    if (shortsList) {
      shortsList.innerHTML =
        shorts
          .map((item) => {
            const safeUrl = sanitizeUrl(item.url);
            if (!safeUrl) return '';
            return `
              <div class="rounded-xl bg-white/10 border border-white/10 p-3">
                <div class="text-white font-semibold">${escapeHtml(item.title)}</div>
                <div class="text-purple-200 text-sm">${escapeHtml(item.desc)}</div>
                <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="text-blue-300 text-sm">Watch →</a>
              </div>
            `;
          })
          .join('') || '<p class="text-purple-200">No shorts yet.</p>';
    }

    if (podsList) {
      podsList.innerHTML =
        pods
          .map((item) => {
            const safeUrl = sanitizeUrl(item.url);
            if (!safeUrl) return '';
            return `
              <div class="rounded-xl bg-white/10 border border-white/10 p-3 flex items-center justify-between gap-3">
                <div>
                  <div class="text-white font-semibold">${escapeHtml(item.title)}</div>
                  <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="text-blue-300 text-sm">Listen →</a>
                </div>
                <audio controls src="${escapeHtml(safeUrl)}" class="h-8"></audio>
              </div>
            `;
          })
          .join('') || '<p class="text-purple-200">No podcasts yet.</p>';
    }
  }

  addShortBtn?.addEventListener('click', () => {
    const titleEl = document.getElementById('shortTitle') as HTMLInputElement | null;
    const descEl = document.getElementById('shortDesc') as HTMLInputElement | null;
    const urlEl = document.getElementById('shortUrl') as HTMLInputElement | null;
    const title = titleEl?.value.trim() ?? '';
    const desc = descEl?.value.trim() ?? '';
    const safeUrl = sanitizeUrl(urlEl?.value.trim() ?? '');

    if (!title || !safeUrl) {
      showToast('Enter a title and valid http(s) URL.', 'warn');
      return;
    }

    const shorts = readJsonStorage<ShortMediaItem[]>(SHORTS_KEY, []);
    shorts.push({ id: Date.now(), title, desc, url: safeUrl });
    writeJsonStorage(SHORTS_KEY, shorts);
    if (titleEl) titleEl.value = '';
    if (descEl) descEl.value = '';
    if (urlEl) urlEl.value = '';
    render();
  });

  addPodBtn?.addEventListener('click', () => {
    const titleEl = document.getElementById('podTitle') as HTMLInputElement | null;
    const urlEl = document.getElementById('podUrl') as HTMLInputElement | null;
    const title = titleEl?.value.trim() ?? '';
    const safeUrl = sanitizeUrl(urlEl?.value.trim() ?? '');

    if (!title || !safeUrl) {
      showToast('Enter a title and valid http(s) audio URL.', 'warn');
      return;
    }

    const pods = readJsonStorage<PodcastItem[]>(PODS_KEY, []);
    pods.push({ id: Date.now(), title, url: safeUrl });
    writeJsonStorage(PODS_KEY, pods);
    if (titleEl) titleEl.value = '';
    if (urlEl) urlEl.value = '';
    render();
  });

  render();
});
