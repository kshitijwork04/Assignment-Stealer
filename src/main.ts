import './styles/app.css';
import { boot } from './app';

boot();

// Dropping a file anywhere outside a drop zone must never navigate away.
window.addEventListener('dragover', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});
window.addEventListener('drop', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});

function showTopBanner(text: string, actionLabel?: string, onAction?: () => void): void {
  const banner = document.createElement('div');
  banner.className = 'app-banner';
  banner.setAttribute('role', 'status');
  const msg = document.createElement('span');
  msg.textContent = text;
  banner.appendChild(msg);
  if (actionLabel && onAction) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-banner-btn';
    btn.textContent = actionLabel;
    btn.addEventListener('click', onAction);
    banner.appendChild(btn);
  }
  document.body.prepend(banner);
}

if (/WhatsApp|Instagram/i.test(navigator.userAgent)) {
  showTopBanner('Open in Chrome or Safari for downloads');
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void import('virtual:pwa-register')
    .then(({ registerSW }) => {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          showTopBanner('Update available', 'Refresh', () => {
            void updateSW(true);
          });
        },
      });
    })
    .catch(() => {
      /* offline support is a bonus; the app still works */
    });
}
