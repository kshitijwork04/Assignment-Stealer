export type IconName =
  | 'arrow-left'
  | 'arrow-right'
  | 'plus'
  | 'camera'
  | 'rotate'
  | 'trash'
  | 'download'
  | 'share'
  | 'restart'
  | 'lock'
  | 'check'
  | 'image'
  | 'pdf'
  | 'swap'
  | 'fit'
  | 'sparkle';

const paths: Record<IconName, string> = {
  'arrow-left': '<path d="M15 18l-6-6 6-6" />',
  'arrow-right': '<path d="M9 6l6 6-6 6" />',
  plus: '<path d="M12 5v14M5 12h14" />',
  camera:
    '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1-1.7A1 1 0 0 1 9.6 4h4.8a1 1 0 0 1 .9.3l1 1.7h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" /><circle cx="12" cy="12.5" r="3.2" />',
  rotate:
    '<path d="M20 11a8 8 0 1 0-2.3 6.4" /><path d="M20 4v7h-7" />',
  trash:
    '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6" />',
  download:
    '<path d="M12 3v12M7 10l5 5 5-5M4 21h16" />',
  share:
    '<path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />',
  restart:
    '<path d="M4 11a8 8 0 1 1 2.3 6.4" /><path d="M4 4v7h7" />',
  lock:
    '<rect x="4.5" y="10" width="15" height="10" rx="2.5" /><path d="M8 10V7.5a4 4 0 0 1 8 0V10" />',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" />',
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" />',
  pdf:
    '<path d="M6 3h7l5 5v13H6z" /><path d="M13 3v5h5" /><path d="M9 14h6M9 17.5h4" />',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3" />',
  fit: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />',
  sparkle:
    '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z" />',
};

export function icon(name: IconName, size = 20, className = ''): string {
  return `<svg class="icon${className ? ` ${className}` : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
}

export function brandMark(size = 30): string {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect x=".75" y=".75" width="30.5" height="30.5" rx="4" fill="#1C1B19" />
    <rect x="9" y="6.5" width="14" height="19" rx="1.5" fill="#FFFDF7" />
    <rect x="11.5" y="10" width="9" height="3" fill="#FFE14D" />
    <rect x="11.5" y="15.2" width="8" height="1.2" rx=".6" fill="#6B675E" />
    <rect x="11.5" y="18" width="5.5" height="1.2" rx=".6" fill="#6B675E" />
    <path d="M11.5 22.5l2.2 2.2 4.8-5" fill="none" stroke="#D9432F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`;
}
