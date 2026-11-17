import type { FC } from 'react';
import { useTheme } from '../context/useTheme';

interface BackHomeButtonProps {
  onClick: () => void;
  color?: 'pink' | 'orange' | 'violet' | 'blue' | 'teal';
}

export const BackHomeButton: FC<BackHomeButtonProps> = ({ onClick, color = 'pink' }) => {
  const { tema } = useTheme();
  const colorClasses = {
    pink: 'border-pink-500 bg-pink-500 text-white hover:bg-pink-600 focus-visible:ring-pink-400',
    orange: 'border-orange-500 bg-orange-500 text-white hover:bg-orange-600 focus-visible:ring-orange-400',
    violet: 'border-violet-500 bg-violet-500 text-white hover:bg-violet-600 focus-visible:ring-violet-400',
    blue: 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500',
    teal: 'border-teal-500 bg-teal-500 text-white hover:bg-teal-600 focus-visible:ring-teal-400',
  }[color];
  const ringOffset = tema === 'light' ? 'focus-visible:ring-offset-white' : 'focus-visible:ring-offset-zinc-900';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Volver al inicio"
      title="Volver al inicio"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${colorClasses} ${ringOffset}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="m14.5 5-7 7 7 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
};
