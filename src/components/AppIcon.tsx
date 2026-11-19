import type { CSSProperties } from 'react';

interface AppIconProps {
  icon: string;
  className?: string;
  color?: string;
}

const iconMap: Record<string, { name: string; color: string }> = {
  '🌷': { name: 'fa-spa', color: '#ec4899' },
  '🌸': { name: 'fa-spa', color: '#f472b6' },
  '🌺': { name: 'fa-spa', color: '#f43f5e' },
  '🌼': { name: 'fa-spa', color: '#eab308' },
  '🌿': { name: 'fa-leaf', color: '#22c55e' },
  '🌱': { name: 'fa-seedling', color: '#22c55e' },
  '🍃': { name: 'fa-leaf', color: '#22c55e' },
  '🌳': { name: 'fa-tree', color: '#16a34a' },
  '🌛': { name: 'fa-moon', color: '#818cf8' },
  '🌅': { name: 'fa-sun', color: '#f59e0b' },
  '🌄': { name: 'fa-mountain-sun', color: '#f59e0b' },
  '🌆': { name: 'fa-cloud-sun', color: '#fb923c' },
  '☀': { name: 'fa-sun', color: '#f59e0b' },
  '⛅': { name: 'fa-cloud-sun', color: '#f59e0b' },
  '☁': { name: 'fa-cloud', color: '#94a3b8' },
  '⭐': { name: 'fa-star', color: '#fbbf24' },
  '🌟': { name: 'fa-star', color: '#fbbf24' },
  '✨': { name: 'fa-wand-magic-sparkles', color: '#c084fc' },
  '💫': { name: 'fa-sparkles', color: '#c084fc' },
  '🎯': { name: 'fa-bullseye', color: '#f43f5e' },
  '🏆': { name: 'fa-trophy', color: '#f59e0b' },
  '🚀': { name: 'fa-rocket', color: '#818cf8' },
  '💻': { name: 'fa-laptop', color: '#60a5fa' },
  '📱': { name: 'fa-mobile-screen-button', color: '#60a5fa' },
  '📚': { name: 'fa-book-open', color: '#a78bfa' },
  '📖': { name: 'fa-book-open', color: '#a78bfa' },
  '📋': { name: 'fa-clipboard-list', color: '#60a5fa' },
  '📌': { name: 'fa-thumbtack', color: '#f43f5e' },
  '📅': { name: 'fa-calendar-days', color: '#60a5fa' },
  '📊': { name: 'fa-chart-column', color: '#34d399' },
  '📈': { name: 'fa-chart-line', color: '#34d399' },
  '💰': { name: 'fa-sack-dollar', color: '#fbbf24' },
  '💳': { name: 'fa-credit-card', color: '#5b6b9a' },
  '🏦': { name: 'fa-building-columns', color: '#5b6b9a' },
  '🐷': { name: 'fa-piggy-bank', color: '#16a34a' },
  '📒': { name: 'fa-book', color: '#9a6b45' },
  '💵': { name: 'fa-money-bill-wave', color: '#22c55e' },
  '💸': { name: 'fa-money-bill-transfer', color: '#fb7185' },
  '💎': { name: 'fa-gem', color: '#38bdf8' },
  '🎓': { name: 'fa-graduation-cap', color: '#a78bfa' },
  '💼': { name: 'fa-briefcase', color: '#60a5fa' },
  '🧠': { name: 'fa-brain', color: '#c084fc' },
  '❤️': { name: 'fa-heart', color: '#fb7185' },
  '❤': { name: 'fa-heart', color: '#fb7185' },
  '💖': { name: 'fa-heart', color: '#d94668' },
  '💗': { name: 'fa-heart', color: '#fb7185' },
  '💪': { name: 'fa-dumbbell', color: '#fb923c' },
  '🏋♀': { name: 'fa-dumbbell', color: '#fb923c' },
  '🏋': { name: 'fa-dumbbell', color: '#ec4899' },
  '🍑': { name: 'fa-dumbbell', color: '#fb7185' },
  '🧘': { name: 'fa-person-praying', color: '#a78bfa' },
  '🧍': { name: 'fa-person', color: '#60a5fa' },
  '🚶': { name: 'fa-person-walking', color: '#60a5fa' },
  '🏃': { name: 'fa-person-running', color: '#fb923c' },
  '🧴': { name: 'fa-pump-soap', color: '#f472b6' },
  '🚿': { name: 'fa-shower', color: '#38bdf8' },
  '💧': { name: 'fa-droplet', color: '#38bdf8' },
  '🥑': { name: 'fa-leaf', color: '#22c55e' },
  '🛍': { name: 'fa-bag-shopping', color: '#f59e0b' },
  '🎁': { name: 'fa-gift', color: '#c084fc' },
  '🚌': { name: 'fa-bus', color: '#60a5fa' },
  '🏍': { name: 'fa-motorcycle', color: '#fb923c' },
  '🇬🇧': { name: 'fa-flag', color: '#60a5fa' },
  '🎨': { name: 'fa-palette', color: '#f472b6' },
  '🎵': { name: 'fa-music', color: '#c084fc' },
  '☕': { name: 'fa-mug-hot', color: '#a16207' },
  '🔔': { name: 'fa-bell', color: '#fbbf24' },
  '⏰': { name: 'fa-clock', color: '#0babf5' },
  '⏱': { name: 'fa-stopwatch', color: '#38bdf8' },
  '🔒': { name: 'fa-lock', color: '#94a3b8' },
  '🔍': { name: 'fa-magnifying-glass', color: '#94a3b8' },
  '🔄': { name: 'fa-rotate', color: '#38bdf8' },
  '✅': { name: 'fa-circle-check', color: '#22c55e' },
  '❌': { name: 'fa-circle-xmark', color: '#f43f5e' },
  '⚠': { name: 'fa-triangle-exclamation', color: '#f59e0b' },
  'ℹ': { name: 'fa-circle-info', color: '#38bdf8' },
  '🔥': { name: 'fa-fire', color: '#fb923c' },
  '🩺': { name: 'fa-stethoscope', color: '#38bdf8' },
  '🧪': { name: 'fa-flask', color: '#a78bfa' },
  '📷': { name: 'fa-camera', color: '#94a3b8' },
  '💇♀': { name: 'fa-scissors', color: '#c084fc' },
  '🏠': { name: 'fa-house', color: '#d94684' },
  '👤': { name: 'fa-user', color: '#d94684' },
  '🙈': { name: 'fa-eye-slash', color: '#e11d48' },
  '👁': { name: 'fa-eye', color: '#e11d48' },
  '🧭': { name: 'fa-compass', color: '#38bdf8' },
  '🍎': { name: 'fa-apple-whole', color: '#fb7185' },
  '📝': { name: 'fa-note-sticky', color: '#c084fc' },
  '😊': { name: 'fa-face-smile', color: '#d94684' },
  '😄': { name: 'fa-face-smile', color: '#d94684' },
  '😞': { name: 'fa-face-frown', color: '#c084fc' },
  '😕': { name: 'fa-face-meh', color: '#c084fc' },
  '😐': { name: 'fa-face-meh', color: '#c084fc' },
  '🙂': { name: 'fa-face-smile', color: '#d94684' },
  '😴': { name: 'fa-face-sad-tear', color: '#c084fc' },
  '🌧': { name: 'fa-cloud-rain', color: '#1686a3' },
  '🌋': { name: 'fa-volcano', color: '#d94668' },
  '💭': { name: 'fa-comment-dots', color: '#c084fc' },
  '⚡': { name: 'fa-bolt', color: '#668a25' },
  '🔕': { name: 'fa-bell-slash', color: '#c084fc' },
  '🗑': { name: 'fa-trash-can', color: '#d94668' },
  '✏': { name: 'fa-pen', color: '#c084fc' },
  '💬': { name: 'fa-comment-dots', color: '#1686a3' },
  '🔇': { name: 'fa-volume-xmark', color: '#c084fc' },
  '🔊': { name: 'fa-volume-high', color: '#1686a3' },
  '⏮': { name: 'fa-backward-step', color: '#1686a3' },
  '⏭': { name: 'fa-forward-step', color: '#1686a3' },
  '🌬': { name: 'fa-wind', color: '#1686a3' },
  '▶': { name: 'fa-play', color: '#d94684' },
  '⏸': { name: 'fa-pause', color: '#c084fc' },
  '✓': { name: 'fa-check', color: '#668a25' },
  '✕': { name: 'fa-xmark', color: '#d94668' },
  '🔴': { name: 'fa-circle', color: '#d94668' },
  '⚙': { name: 'fa-gear', color: '#94a3b8' },
  '⚙️': { name: 'fa-gear', color: '#94a3b8' },
  '🧩': { name: 'fa-puzzle-piece', color: '#38bdf8' },
  '📔': { name: 'fa-book-bookmark', color: '#a78bfa' },
  '🙏': { name: 'fa-hands-praying', color: '#f59e0b' },
};

function normalizeEmoji(icon: string): string {
  return icon
    .replace(/[\uFE0E\uFE0F\u200D]/g, '')
    .replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
}

export function AppIcon({ icon, className = '', color }: AppIconProps) {
  const mapped = iconMap[normalizeEmoji(icon)] ?? { name: 'fa-star', color: '#c084fc' };
  const style: CSSProperties = { color: color ?? mapped.color };

  return (
    <i
      className={`fa-solid ${mapped.name} inline-flex items-center justify-center shrink-0 transition-transform duration-200 ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}
