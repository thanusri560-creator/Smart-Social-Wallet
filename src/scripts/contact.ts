import type { Mentor, MentorRequest } from '../types/wallet';
import { escapeHtml, readJsonStorage, writeJsonStorage } from './utils';

const MENTORS_KEY = 'peer_mentors_v1';
const REQUESTS_KEY = 'peer_requests_v1';

document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contactForm') as HTMLFormElement | null;
  const formSuccess = document.getElementById('formSuccess');

  if (contactForm && formSuccess) {
    contactForm.addEventListener('submit', (event: SubmitEvent) => {
      event.preventDefault();
      formSuccess.classList.remove('hidden');
      contactForm.reset();
      window.setTimeout(() => {
        formSuccess.classList.add('hidden');
      }, 5000);
    });
  }

  const addMentorBtn = document.getElementById('addMentorBtn');
  const addRequestBtn = document.getElementById('addRequestBtn');
  const mentorsList = document.getElementById('mentorsList');
  const requestsList = document.getElementById('requestsList');
  const peerMsg = document.getElementById('peerMsg');

  function showPeerMsg(text: string, type: 'ok' | 'warn'): void {
    if (!peerMsg) return;
    const style =
      type === 'ok'
        ? 'bg-green-500/20 border-green-500/50'
        : 'bg-yellow-500/20 border-yellow-500/50';
    peerMsg.className = `p-2 rounded-lg border mt-4 ${style}`;
    peerMsg.textContent = text;
    peerMsg.classList.remove('hidden');
    window.setTimeout(() => peerMsg.classList.add('hidden'), 2000);
  }

  function render(): void {
    const mentors = readJsonStorage<Mentor[]>(MENTORS_KEY, []);
    const requests = readJsonStorage<MentorRequest[]>(REQUESTS_KEY, []);

    if (mentorsList) {
      mentorsList.innerHTML =
        mentors
          .map(
            (mentor) => `
              <div class="p-3 rounded-lg bg-white/10 border border-white/10 flex items-center justify-between">
                <div>
                  <div class="text-white font-semibold">${escapeHtml(mentor.name)}</div>
                  <div class="text-purple-200 text-sm">${escapeHtml(mentor.areas)}</div>
                </div>
                <button type="button" class="text-xs bg-gradient-to-r from-purple-600 to-blue-600 text-white px-3 py-1 rounded" data-assign="${mentor.id}">Assign</button>
              </div>
            `
          )
          .join('') || '<p class="text-purple-200">No mentors yet.</p>';

      mentorsList.querySelectorAll<HTMLButtonElement>('[data-assign]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const currentRequests = readJsonStorage<MentorRequest[]>(REQUESTS_KEY, []);
          const openRequest = currentRequests.find((req) => (req.status ?? 'Open') === 'Open');
          if (!openRequest) {
            showPeerMsg('No open requests to assign', 'warn');
            return;
          }
          openRequest.status = 'Assigned';
          writeJsonStorage(REQUESTS_KEY, currentRequests);
          render();
          showPeerMsg('Assigned mentor to request ✅', 'ok');
        });
      });
    }

    if (requestsList) {
      requestsList.innerHTML =
        requests
          .map(
            (req) => `
              <div class="p-3 rounded-lg bg-white/10 border border-white/10">
                <div class="flex items-center justify-between">
                  <div class="text-white font-semibold">${escapeHtml(req.topic)}</div>
                  <div class="text-purple-200 text-xs">${escapeHtml(req.status ?? 'Open')}</div>
                </div>
                <div class="text-purple-200 text-sm">${escapeHtml(req.details)}</div>
              </div>
            `
          )
          .join('') || '<p class="text-purple-200">No requests yet.</p>';
    }
  }

  addMentorBtn?.addEventListener('click', () => {
    const nameInput = document.getElementById('mentorName') as HTMLInputElement | null;
    const areasInput = document.getElementById('mentorAreas') as HTMLInputElement | null;
    const name = nameInput?.value.trim() ?? '';
    const areas = areasInput?.value.trim() ?? '';
    if (!name || !areas) {
      showPeerMsg('Enter name and expertise', 'warn');
      return;
    }
    const mentors = readJsonStorage<Mentor[]>(MENTORS_KEY, []);
    mentors.push({ id: Date.now(), name, areas });
    writeJsonStorage(MENTORS_KEY, mentors);
    if (nameInput) nameInput.value = '';
    if (areasInput) areasInput.value = '';
    render();
    showPeerMsg('Mentor listed ✅', 'ok');
  });

  addRequestBtn?.addEventListener('click', () => {
    const topicInput = document.getElementById('reqTopic') as HTMLInputElement | null;
    const detailsInput = document.getElementById('reqDetails') as HTMLInputElement | null;
    const topic = topicInput?.value.trim() ?? '';
    const details = detailsInput?.value.trim() ?? '';
    if (!topic || !details) {
      showPeerMsg('Enter topic and details', 'warn');
      return;
    }
    const requests = readJsonStorage<MentorRequest[]>(REQUESTS_KEY, []);
    requests.push({ id: Date.now(), topic, details, status: 'Open' });
    writeJsonStorage(REQUESTS_KEY, requests);
    if (topicInput) topicInput.value = '';
    if (detailsInput) detailsInput.value = '';
    render();
    showPeerMsg('Request posted ✅', 'ok');
  });

  render();
});
