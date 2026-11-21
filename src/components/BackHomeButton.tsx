import type { FC } from 'react';
import { useTheme } from '../context/useTheme';

interface BackHomeButtonProps {
  onClick: () => void;
  color?: 'pink' | 'orange' | 'violet' | 'blue' | 'teal' | 'rose' | 'amber' | 'lime';
  label?: string;
  title?: string;
  ariaLabel?: string;
}

export const BackButton: FC<BackHomeButtonProps> = ({
  onClick,
  color = 'pink',
  label,
  title,
  ariaLabel,
}) => {
  const { tema } = useTheme();
  const colorClasses = {
    pink: 'border-pink-500 bg-pink-500 text-white hover:bg-pink-600 focus-visible:ring-pink-400',
    orange: 'border-orange-500 bg-orange-500 text-white hover:bg-orange-600 focus-visible:ring-orange-400',
    violet: 'border-violet-500 bg-violet-500 text-white hover:bg-violet-600 focus-visible:ring-violet-400',
    blue: 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500',
    teal: 'border-teal-500 bg-teal-500 text-white hover:bg-teal-600 focus-visible:ring-teal-400',
    rose: 'border-rose-500 bg-rose-500 text-white hover:bg-rose-600 focus-visible:ring-rose-400',
    amber: 'border-amber-500 bg-amber-500 text-zinc-950 hover:bg-amber-400 focus-visible:ring-amber-400',
    lime: 'border-lime-500 bg-lime-500 text-zinc-950 hover:bg-lime-400 focus-visible:ring-lime-400',
  }[color];
  const ringOffset = tema === 'light' ? 'focus-visible:ring-offset-white' : 'focus-visible:ring-offset-zinc-900';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label ?? 'Volver'}
      title={title ?? label ?? 'Volver'}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border px-0 text-xs font-black shadow-sm transition hover:-translate-y-px hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${colorClasses} ${ringOffset}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
        <path d="m14.5 5-7 7 7 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
};

export const BackHomeButton: FC<Omit<BackHomeButtonProps, 'label'>> = (props) => (
  <BackButton
    {...props}
    ariaLabel="Volver al inicio"
    title="Volver al inicio"
  />
);
