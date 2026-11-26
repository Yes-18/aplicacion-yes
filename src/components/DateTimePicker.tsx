import { createPortal } from 'react-dom';
import { useEffect, useId, useRef, useState, type ChangeEvent, type CSSProperties, type FC } from 'react';

type PickerType = 'date' | 'time' | 'month';

interface DateTimePickerProps {
  type: PickerType;
  value: string;
  onChange: (value: string) => void;
  className: string;
  required?: boolean;
  min?: string;
  max?: string;
  'aria-label'?: string;
}

const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat('es-MX', { month: 'long' }).format(new Date(2024, month, 1)),
);

function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText), 12);
  return date.getFullYear() === Number(yearText)
    && date.getMonth() === Number(monthText) - 1
    && date.getDate() === Number(dayText)
    ? date
    : null;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatValue(type: PickerType, value: string): string {
  if (type === 'date') {
    const date = parseDate(value);
    return date
      ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
      : '';
  }
  if (type === 'month') {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    return match ? `${match[2]}/${match[1]}` : '';
  }
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) ? value : '';
}

function parseDisplayValue(type: PickerType, value: string): string | null {
  if (type === 'date') {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match) return null;
    const date = parseDate(`${match[3]}-${match[2]}-${match[1]}`);
    return date ? toIsoDate(date) : null;
  }
  if (type === 'month') {
    const match = /^(0[1-9]|1[0-2])\/(\d{4})$/.exec(value);
    return match ? `${match[2]}-${match[1]}` : null;
  }
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) ? value : null;
}

function initialCalendarDate(type: PickerType, value: string): Date {
  if (type === 'date') return parseDate(value) ?? new Date();
  if (type === 'month') {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, 1, 12);
  }
  return new Date();
}

const DateTimePicker: FC<DateTimePickerProps> = ({
  type,
  value,
  onChange,
  className,
  required = false,
  min,
  max,
  'aria-label': ariaLabel,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverId = useId();
  const [draft, setDraft] = useState(() => formatValue(type, value));
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => initialCalendarDate(type, value));
  const [timeStep, setTimeStep] = useState<'hour' | 'minute'>('hour');
  const [selectedHour, setSelectedHour] = useState(value ? Number(value.slice(0, 2)) : new Date().getHours());
  const [selectedMinute, setSelectedMinute] = useState(Number(value.slice(3, 5)) || 0);
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties>({});

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node
        && !rootRef.current?.contains(event.target)
        && !popoverRef.current?.contains(event.target)
      ) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const openPicker = () => {
    setViewDate(initialCalendarDate(type, value));
    setSelectedHour(value ? Number(value.slice(0, 2)) : new Date().getHours());
    setSelectedMinute(Number(value.slice(3, 5)) || 0);
    setTimeStep('hour');
    setOpen(true);
  };

  const togglePicker = () => {
    if (open) setOpen(false);
    else openPicker();
  };

  useEffect(() => {
    if (!open) return;
    const updatePopoverPosition = () => {
      const bounds = rootRef.current?.getBoundingClientRect();
      if (!bounds) return;
      const width = Math.min(320, window.innerWidth - 24);
      const height = type === 'month' ? 270 : 370;
      const left = Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12));
      const top = bounds.bottom + height + 12 <= window.innerHeight
        ? bounds.bottom + 8
        : Math.max(12, bounds.top - height - 8);
      const moduleRoot = rootRef.current?.closest<HTMLElement>(
        '.health-view, .style-view, .career-view, .mind-view, .finance-view, .availability-view, .plan-view',
      );
      const moduleStyle = getComputedStyle(moduleRoot ?? document.documentElement);
      const accent = moduleStyle.getPropertyValue('--module-accent').trim()
        || moduleStyle.getPropertyValue('--accent-pink').trim()
        || '#f472b6';
      const pickerText = moduleStyle.getPropertyValue('--module-picker-text').trim() || '#ffffff';
      setPopoverStyle({
        position: 'fixed',
        left,
        top,
        width,
        maxHeight: 'min(60vh, 30rem)',
        zIndex: 70,
        visibility: 'visible',
        '--module-accent': accent,
        '--module-picker-text': pickerText,
      } as CSSProperties);
    };
    const frame = requestAnimationFrame(updatePopoverPosition);
    window.addEventListener('resize', updatePopoverPosition);
    window.addEventListener('scroll', updatePopoverPosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [open, type]);

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value;
    setDraft(text);
    if (!text) {
      event.target.setCustomValidity('');
      onChange('');
      return;
    }
    const parsed = parseDisplayValue(type, text);
    const withinBounds = Boolean(parsed && (!min || parsed >= min) && (!max || parsed <= max));
    event.target.setCustomValidity(
      !parsed
        ? 'Usa el formato indicado o selecciona un valor del calendario.'
        : withinBounds
          ? ''
          : 'La fecha u hora debe estar dentro del rango permitido.',
    );
    if (parsed && withinBounds) onChange(parsed);
  };

  const commitValue = (selectedValue: string) => {
    setDraft(formatValue(type, selectedValue));
    inputRef.current?.setCustomValidity('');
    onChange(selectedValue);
    setOpen(false);
  };

  const chooseDate = (date: Date) => {
    const isoDate = toIsoDate(date);
    if ((min && isoDate < min) || (max && isoDate > max)) return;
    commitValue(isoDate);
  };

  const chooseMonth = (month: number) => {
    const selected = `${viewDate.getFullYear()}-${String(month + 1).padStart(2, '0')}`;
    if ((min && selected < min) || (max && selected > max)) return;
    commitValue(selected);
  };

  const chooseTime = (minute: number) => {
    const time = `${String(selectedHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    if ((min && time < min) || (max && time > max)) return;
    commitValue(time);
  };

  const monthStart = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1, 12);
  const firstDayOffset = (monthStart.getDay() + 6) % 7;
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const calendarCells = Array.from({ length: Math.ceil((firstDayOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstDayOffset + 1;
    return day > 0 && day <= daysInMonth ? new Date(viewDate.getFullYear(), viewDate.getMonth(), day, 12) : null;
  });
  const monthLabel = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(viewDate);
  const inputPattern = type === 'date'
    ? '(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])/[0-9]{4}'
    : type === 'month'
      ? '(0[1-9]|1[0-2])/[0-9]{4}'
      : '([01][0-9]|2[0-3]):[0-5][0-9]';

  return (
    <div ref={rootRef} className="date-time-picker relative min-w-0 flex-1">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          inputMode={type === 'time' ? 'numeric' : 'text'}
          autoComplete="off"
          spellCheck={false}
          aria-label={ariaLabel ?? (type === 'time' ? 'Seleccionar hora' : 'Seleccionar fecha')}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={popoverId}
          pattern={inputPattern}
          title={type === 'time' ? 'Formato HH:MM de 00:00 a 23:59' : type === 'month' ? 'Formato MM/AAAA' : 'Formato DD/MM/AAAA'}
          required={required}
          value={draft}
          onChange={handleTextChange}
          onClick={() => { if (!open) openPicker(); }}
          className={`${className} date-time-picker__input w-full min-w-0 pr-10`}
        />
        <button
          type="button"
          onClick={togglePicker}
          aria-label={type === 'time' ? 'Abrir selector de hora' : 'Abrir calendario'}
          aria-expanded={open}
          aria-controls={popoverId}
          className="date-time-picker__trigger absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg"
        >
          {type === 'time' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <rect x="3.5" y="5" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M7.5 3.5v3M16.5 3.5v3M4 9h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M8 12.5h2v2H8zM13 12.5h2v2h-2zM8 16.5h2v2H8z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>

      {open && (
        createPortal(<div
          ref={popoverRef}
          id={popoverId}
          role="dialog"
          aria-label={type === 'time' ? 'Selector de hora' : type === 'month' ? 'Selector de mes' : 'Calendario'}
          className="date-time-picker__popover rounded-2xl border bg-white p-3 text-zinc-900 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          style={{ ...popoverStyle, visibility: popoverStyle.left === undefined ? 'hidden' : 'visible' }}
        >
          {type === 'time' ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Selecciona la hora</p>
                  <p className="mt-0.5 text-lg font-black">{String(selectedHour).padStart(2, '0')}:{String(selectedMinute).padStart(2, '0')}</p>
                </div>
                <div className="flex items-center gap-1">
                  {timeStep === 'minute' && (
                    <button type="button" onClick={() => setTimeStep('hour')} className="date-time-picker__back rounded-lg px-2.5 py-1.5 text-xs font-bold">
                      Cambiar hora
                    </button>
                  )}
                  <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar selector de hora" className="date-time-picker__back grid h-8 w-8 place-items-center rounded-lg font-bold">
                    ×
                  </button>
                </div>
              </div>
              <div className="date-time-picker__options grid max-h-60 grid-cols-6 gap-1 overflow-y-auto">
                {(timeStep === 'hour' ? Array.from({ length: 24 }, (_, hour) => hour) : Array.from({ length: 60 }, (_, minute) => minute)).map(item => {
                  const hour = timeStep === 'hour' ? item : selectedHour;
                  const minute = timeStep === 'minute' ? item : selectedMinute;
                  const selected = timeStep === 'hour' ? item === selectedHour : item === selectedMinute;
                  const candidate = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
                  const disabled = Boolean((min && candidate < min) || (max && candidate > max));
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={disabled}
                      aria-pressed={selected}
                      onClick={() => {
                        if (timeStep === 'hour') {
                          setSelectedHour(item);
                          setTimeStep('minute');
                        } else {
                          setSelectedMinute(item);
                          chooseTime(item);
                        }
                      }}
                      className="date-time-picker__option grid h-9 place-items-center rounded-lg text-xs font-bold disabled:cursor-not-allowed disabled:opacity-30"
                      data-selected={selected}
                    >
                      {String(item).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-center text-[10px] text-zinc-500">{timeStep === 'hour' ? 'Elige una hora para continuar' : 'Elige los minutos para guardar'}</p>
            </>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label={type === 'month' ? 'Año anterior' : 'Mes anterior'}
                  onClick={() => setViewDate(new Date(viewDate.getFullYear() - (type === 'month' ? 1 : viewDate.getMonth() === 0 ? 1 : 0), type === 'month' ? viewDate.getMonth() : (viewDate.getMonth() + 11) % 12, 1, 12))}
                  className="date-time-picker__back grid h-8 w-8 place-items-center rounded-lg text-lg font-bold"
                >
                  ‹
                </button>
                <p className="text-sm font-black capitalize">{monthLabel}</p>
                <button
                  type="button"
                  aria-label={type === 'month' ? 'Año siguiente' : 'Mes siguiente'}
                  onClick={() => setViewDate(new Date(viewDate.getFullYear() + (type === 'month' ? 1 : viewDate.getMonth() === 11 ? 1 : 0), type === 'month' ? viewDate.getMonth() : (viewDate.getMonth() + 1) % 12, 1, 12))}
                  className="date-time-picker__back grid h-8 w-8 place-items-center rounded-lg text-lg font-bold"
                >
                  ›
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar calendario" className="date-time-picker__back grid h-8 w-8 place-items-center rounded-lg font-bold">
                  ×
                </button>
              </div>
              {type === 'month' ? (
                <div className="date-time-picker__options grid grid-cols-3 gap-1.5">
                  {monthNames.map((name, month) => {
                    const selected = value === `${viewDate.getFullYear()}-${String(month + 1).padStart(2, '0')}`;
                    const candidate = `${viewDate.getFullYear()}-${String(month + 1).padStart(2, '0')}`;
                    const disabled = Boolean((min && candidate < min) || (max && candidate > max));
                    return (
                      <button
                        key={name}
                        type="button"
                        disabled={disabled}
                        aria-pressed={selected}
                        onClick={() => chooseMonth(month)}
                        className="date-time-picker__option rounded-lg px-2 py-2 text-xs font-bold capitalize disabled:cursor-not-allowed disabled:opacity-30"
                        data-selected={selected}
                      >
                        {name.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className="mb-1 grid grid-cols-7 text-center">
                    {weekDays.map(day => <span key={day} className="py-1 text-[10px] font-bold text-zinc-500">{day}</span>)}
                  </div>
                  <div className="date-time-picker__options grid grid-cols-7 gap-1">
                    {calendarCells.map((date, index) => {
                      if (!date) return <span key={`empty-${index}`} />;
                      const isoDate = toIsoDate(date);
                      const selected = value === isoDate;
                      const today = toIsoDate(new Date()) === isoDate;
                      const disabled = Boolean((min && isoDate < min) || (max && isoDate > max));
                      return (
                        <button
                          key={isoDate}
                          type="button"
                          disabled={disabled}
                          aria-pressed={selected}
                          aria-label={new Intl.DateTimeFormat('es-MX', { dateStyle: 'full' }).format(date)}
                          onClick={() => chooseDate(date)}
                          className={`date-time-picker__option grid aspect-square place-items-center rounded-lg text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-30 ${today && !selected ? 'ring-1 ring-current' : ''}`}
                          data-selected={selected}
                        >
                          {date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 dark:border-zinc-700">
                    {!required && (
                      <button type="button" onClick={() => commitValue('')} className="date-time-picker__back rounded-lg px-2 py-1 text-xs font-bold">
                        Borrar
                      </button>
                    )}
                    <button type="button" onClick={() => chooseDate(new Date())} className="date-time-picker__back ml-auto rounded-lg px-2 py-1 text-xs font-bold">
                      Hoy
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>, document.body)
      )}
    </div>
  );
};

export default DateTimePicker;
