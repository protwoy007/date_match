import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toISODateLocal, parseLocalDate, getUpcomingSuggestions } from '../storage.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPicker({ selectedDate, onSelect, hideQuickPicks = false }) {
  const initial = useMemo(() => {
    const parsed = parseLocalDate(selectedDate);
    if (parsed) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, []);

  const [viewMonth, setViewMonth] = useState(initial);
  const [direction, setDirection] = useState(1);

  const todayStr = useMemo(() => toISODateLocal(new Date()), []);
  const quickPicks = useMemo(() => getUpcomingSuggestions(), []);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const monthLabel = viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const monthKey = `${year}-${month}`;

  const shiftMonth = (delta) => {
    setDirection(delta);
    setViewMonth(new Date(year, month + delta, 1));
  };

  const handleQuickPick = (dateStr) => {
    const parsed = parseLocalDate(dateStr);
    if (parsed) {
      const targetMonth = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      if (targetMonth.getTime() !== viewMonth.getTime()) {
        setDirection(targetMonth > viewMonth ? 1 : -1);
        setViewMonth(targetMonth);
      }
    }
    onSelect(dateStr);
  };

  return (
    <div className="space-y-4">
      {/* Quick weekend suggestions */}
      {!hideQuickPicks && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {quickPicks.map(pick => {
            const active = selectedDate === pick.date;
            return (
              <button
                key={pick.date}
                type="button"
                onClick={() => handleQuickPick(pick.date)}
                className={`min-h-[48px] rounded-xl border px-4 py-3 text-left transition-all duration-200 ${
                  active
                    ? 'border-[#C99D6B]/70 bg-[#C99D6B]/14 text-[#F4ECE4]'
                    : 'border-[#F4ECE4]/10 bg-[#161115] text-[#F4ECE4] hover:border-[#C99D6B]/35 hover:bg-[#1E171C]'
                }`}
              >
                <span className="block text-sm font-medium">{pick.label}</span>
                <span className="mt-0.5 block text-xs text-[#B9A9A0] tabular-nums">{pick.display}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Editorial monthly calendar */}
      <div className="overflow-hidden rounded-2xl border border-[#F4ECE4]/10 bg-[#161115]/90 p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#F4ECE4] transition-colors hover:border-[#C99D6B]/40 hover:text-[#DFBD92]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <AnimatePresence mode="wait" initial={false}>
            <motion.h3
              key={monthKey}
              initial={{ opacity: 0, y: direction * 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction * -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-2xl text-[#F4ECE4] tracking-tight"
            >
              {monthLabel}
            </motion.h3>
          </AnimatePresence>

          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#F4ECE4] transition-colors hover:border-[#C99D6B]/40 hover:text-[#DFBD92]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7 text-center">
          {WEEKDAYS.map(day => (
            <div key={day} className="py-2 text-xs text-[#8E7E76]">
              {day}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: direction * 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -18 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-7 gap-1.5 sm:gap-2"
          >
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div key={`blank-${idx}`} className="aspect-square" />
            ))}

            {Array.from({ length: totalDays }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateObj = new Date(year, month, dayNum);
              const dateStr = toISODateLocal(dateObj);
              const isSelected = selectedDate === dateStr;
              const isToday = todayStr === dateStr;
              const isPast = dateStr < todayStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isPast}
                  onClick={() => onSelect(dateStr)}
                  aria-label={dateObj.toDateString()}
                  aria-pressed={isSelected}
                  className={`relative flex aspect-square min-h-[40px] items-center justify-center rounded-xl text-sm tabular-nums transition-all duration-200 ${
                    isSelected
                      ? 'bg-[#C99D6B] font-semibold text-[#120D0B] shadow-[0_8px_24px_rgba(201,157,107,0.3)]'
                      : isPast
                        ? 'cursor-not-allowed text-[#8E7E76]/35'
                        : isToday
                          ? 'border border-[#C99D6B]/45 bg-[#1E171C] text-[#DFBD92] hover:bg-[#C99D6B]/18'
                          : 'text-[#F4ECE4]/88 hover:bg-[#F4ECE4]/8 hover:text-[#F4ECE4]'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
