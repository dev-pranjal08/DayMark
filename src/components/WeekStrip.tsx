import { useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, fromDateKey, getDayNameShort } from '../utils/dates';

interface WeekStripProps {
  selectedDate: string;
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
  getDayScore?: (dateKey: string) => number;
}

/**
 * Smooth horizontally scrollable 21-day carousel with invisible scrollbar
 * (no visible scrollbar on any browser, auto-centers selected date smoothly).
 */
export function WeekStrip({ selectedDate, todayKey, onSelectDate, getDayScore }: WeekStripProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);

  // Build 21-day rolling window centered around today or selected date
  const dates = useMemo(() => {
    const start = addDays(todayKey, -10);
    const list: string[] = [];
    for (let i = 0; i < 21; i++) {
      list.push(addDays(start, i));
    }
    if (!list.includes(selectedDate)) {
      // Shift window around selectedDate if user jumps far
      return Array.from({ length: 21 }, (_, i) => addDays(selectedDate, i - 10));
    }
    return list;
  }, [todayKey, selectedDate]);

  useEffect(() => {
    const el = activeBtnRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedDate]);

  function scrollByWeek(direction: -1 | 1) {
    if (scrollerRef.current) {
      scrollerRef.current.scrollBy({ left: direction * 280, behavior: 'smooth' });
    }
    onSelectDate(addDays(selectedDate, direction * 7));
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={() => scrollByWeek(-1)}
        aria-label="Previous week"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)] active:scale-95"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div
        ref={scrollerRef}
        role="tablist"
        aria-label="Scrollable daily date picker"
        className="no-scrollbar flex flex-1 snap-x snap-mandatory items-center gap-1.5 overflow-x-auto scroll-smooth px-1 py-1 sm:gap-2"
      >
        {dates.map((dk) => {
          const d = fromDateKey(dk);
          const isSelected = dk === selectedDate;
          const isToday = dk === todayKey;
          const score = getDayScore ? getDayScore(dk) : 0;

          return (
            <button
              key={dk}
              ref={isSelected ? activeBtnRef : null}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={`${getDayNameShort(d.getDay())} ${d.getDate()}${isToday ? ', today' : ''}`}
              onClick={() => onSelectDate(dk)}
              className={`snap-center flex min-h-[60px] min-w-[52px] flex-1 shrink-0 flex-col items-center justify-center rounded-2xl px-2 py-2 transition-all duration-200 active:scale-95 sm:min-w-[60px] ${
                isSelected
                  ? 'text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]'
              }`}
              style={
                isSelected
                  ? {
                      backgroundColor: 'var(--accent)',
                    }
                  : undefined
              }
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'opacity-90' : 'text-[var(--text-tertiary)]'
                }`}
              >
                {getDayNameShort(d.getDay())}
              </span>
              <span
                className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                  isSelected
                    ? ''
                    : isToday
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-primary)]'
                }`}
              >
                {d.getDate()}
              </span>
              <span
                aria-hidden="true"
                className="mt-1 h-1 w-1 rounded-full transition-opacity"
                style={{
                  backgroundColor: isSelected
                    ? 'currentColor'
                    : score >= 75
                      ? 'var(--status-success)'
                      : score >= 40
                        ? 'var(--accent)'
                        : score > 0
                          ? 'var(--text-tertiary)'
                          : 'transparent',
                  opacity: isSelected ? 0.9 : 0.85,
                }}
              />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollByWeek(1)}
        aria-label="Next week"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)] active:scale-95"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {selectedDate !== todayKey && (
        <button
          type="button"
          onClick={() => onSelectDate(todayKey)}
          className="dm-subtle-btn hidden h-8 shrink-0 items-center rounded-full px-3 text-xs font-medium whitespace-nowrap sm:flex"
        >
          Today
        </button>
      )}
    </div>
  );
}
