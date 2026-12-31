import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function getPhaseInfo(hours) {
  if (hours >= 5 && hours < 12) {
    return { label: 'Morning', glow: 'rgba(235, 196, 138, 0.22)', accent: '#E8C28E' };
  }
  if (hours >= 12 && hours < 17) {
    return { label: 'Afternoon', glow: 'rgba(226, 178, 122, 0.22)', accent: '#E2B27A' };
  }
  if (hours >= 17 && hours < 19) {
    return { label: 'Sunset', glow: 'rgba(224, 146, 106, 0.28)', accent: '#E5A378' };
  }
  if (hours >= 19 && hours < 22) {
    return { label: 'Candlelight', glow: 'rgba(201, 157, 107, 0.26)', accent: '#DFBD92' };
  }
  return { label: 'Late Night', glow: 'rgba(148, 168, 212, 0.22)', accent: '#B8C7E8' };
}

const CX = 140;
const CY = 140;
const NUM_RADIUS = 96;
const HOUR_NUMBERS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTE_LABELS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export default function TimeDial({ time, onChange }) {
  const dialRef = useRef(null);
  const draggingRef = useRef(false);
  const switchTimerRef = useRef(null);
  const [mode, setMode] = useState('hour'); // 'hour' | 'minute'
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => () => {
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
  }, []);

  const [hStr, mStr] = (time || '20:30').split(':');
  const rawH = Number(hStr);
  const rawM = Number(mStr);
  const hours = Number.isNaN(rawH) ? 20 : ((rawH % 24) + 24) % 24;
  const minutes = Number.isNaN(rawM) ? 30 : ((rawM % 60) + 60) % 60;
  const isPM = hours >= 12;
  const displayHour12 = hours % 12 === 0 ? 12 : hours % 12;

  const phase = useMemo(() => getPhaseInfo(hours), [hours]);

  // Exact geometric angles in degrees (0 = 12 o'clock, clockwise)
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6;
  const activeAngle = mode === 'hour' ? (hours % 12) * 30 : minutes * 6;

  // Selector knob coordinates for active mode
  const knobRad = ((activeAngle - 90) * Math.PI) / 180;
  const knobX = CX + NUM_RADIUS * Math.cos(knobRad);
  const knobY = CY + NUM_RADIUS * Math.sin(knobRad);

  const commit = useCallback((nextH, nextM) => {
    if (!onChange) return;
    const h = ((nextH % 24) + 24) % 24;
    const m = ((nextM % 60) + 60) % 60;
    onChange(`${pad2(h)}:${pad2(m)}`);
  }, [onChange]);

  const computeAngleFromPointer = (clientX, clientY) => {
    const el = dialRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const x = clientX - (rect.left + rect.width / 2);
    const y = clientY - (rect.top + rect.height / 2);
    let deg = (Math.atan2(y, x) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  };

  const applyPointerAngle = useCallback((clientX, clientY) => {
    const deg = computeAngleFromPointer(clientX, clientY);
    if (mode === 'hour') {
      const h12 = Math.round(deg / 30) % 12; // 0 = 12, 1..11
      const nextH = isPM ? h12 + 12 : h12;
      commit(nextH, minutes);
    } else {
      // Snap to 1-minute steps near exact dragging, or smooth feel
      const snapped = Math.round(deg / 6) % 60;
      commit(hours, snapped);
    }
  }, [mode, isPM, hours, minutes, commit]);

  const handlePointerDown = (e) => {
    if (!onChange) return;
    draggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    applyPointerAngle(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    applyPointerAngle(e.clientX, e.clientY);
  };

  const handlePointerUp = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    // Effortless Material-style flow: picking hour smoothly opens minute dial
    if (mode === 'hour') {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = window.setTimeout(() => {
        switchTimerRef.current = null;
        setMode('minute');
      }, 180);
    }
  };

  const setPeriod = (wantPM) => {
    if (wantPM === isPM) return;
    commit(wantPM ? (hours % 12) + 12 : hours % 12, minutes);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Tappable big digital readout + AM / PM switcher */}
      <div className="mb-5 flex items-center justify-center gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('hour')}
            aria-label="Select hour"
            className={`min-h-[54px] min-w-[60px] rounded-2xl border px-3 font-display text-4xl leading-none tabular-nums transition-all ${
              mode === 'hour'
                ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4] shadow-[0_0_24px_rgba(201,157,107,0.18)]'
                : 'border-[#F4ECE4]/12 bg-[#0D0A0C]/80 text-[#B9A9A0] hover:border-[#F4ECE4]/25 hover:text-[#F4ECE4]'
            }`}
          >
            {pad2(displayHour12)}
          </button>

          <span className="font-display text-3xl text-[#C99D6B] select-none">:</span>

          <button
            type="button"
            onClick={() => setMode('minute')}
            aria-label="Select minute"
            className={`min-h-[54px] min-w-[60px] rounded-2xl border px-3 font-display text-4xl leading-none tabular-nums transition-all ${
              mode === 'minute'
                ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4] shadow-[0_0_24px_rgba(201,157,107,0.18)]'
                : 'border-[#F4ECE4]/12 bg-[#0D0A0C]/80 text-[#B9A9A0] hover:border-[#F4ECE4]/25 hover:text-[#F4ECE4]'
            }`}
          >
            {pad2(minutes)}
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setPeriod(false)}
            className={`inline-flex min-h-[25px] items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-all ${
              !isPM
                ? 'border-[#C99D6B] bg-[#C99D6B] text-[#120D0B]'
                : 'border-[#F4ECE4]/12 bg-[#0D0A0C]/70 text-[#8E7E76] hover:text-[#F4ECE4]'
            }`}
          >
            <Sun className="h-3 w-3" />
            AM
          </button>
          <button
            type="button"
            onClick={() => setPeriod(true)}
            className={`inline-flex min-h-[25px] items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-all ${
              isPM
                ? 'border-[#C99D6B] bg-[#C99D6B] text-[#120D0B]'
                : 'border-[#F4ECE4]/12 bg-[#0D0A0C]/70 text-[#8E7E76] hover:text-[#F4ECE4]'
            }`}
          >
            <Moon className="h-3 w-3" />
            PM
          </button>
        </div>
      </div>

      {/* Crisp interactive analog watch dial */}
      <div className="relative flex items-center justify-center">
        {/* Soft mood-colored backlit halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full blur-2xl transition-all duration-500"
          style={{ background: phase.glow }}
        />

        <svg
          ref={dialRef}
          viewBox="0 0 280 280"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative h-[256px] w-[256px] touch-none select-none cursor-pointer sm:h-[272px] sm:w-[272px]"
          role="slider"
          aria-label={mode === 'hour' ? 'Drag to pick hour' : 'Drag to pick minute'}
          aria-valuemin={mode === 'hour' ? 1 : 0}
          aria-valuemax={mode === 'hour' ? 12 : 59}
          aria-valuenow={mode === 'hour' ? displayHour12 : minutes}
        >
          <defs>
            <radialGradient id="luxDialSurface" cx="50%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#1E171D" />
              <stop offset="70%" stopColor="#110D10" />
              <stop offset="100%" stopColor="#0A0709" />
            </radialGradient>
            <linearGradient id="luxRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F0D8B4" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#C99D6B" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#F0D8B4" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {/* Clean single-line luxury watch ring */}
          <circle cx={CX} cy={CY} r="130" fill="url(#luxDialSurface)" stroke="url(#luxRing)" strokeWidth="1.5" />
          <circle cx={CX} cy={CY} r="122" fill="none" stroke="rgba(244,236,228,0.06)" strokeWidth="1" />

          {/* Subtle minute tick ring */}
          {Array.from({ length: 60 }).map((_, i) => {
            const rad = ((i * 6 - 90) * Math.PI) / 180;
            const isMajor = i % 5 === 0;
            const r1 = isMajor ? 114 : 117.5;
            const r2 = 121.5;
            return (
              <line
                key={i}
                x1={CX + r1 * Math.cos(rad)}
                y1={CY + r1 * Math.sin(rad)}
                x2={CX + r2 * Math.cos(rad)}
                y2={CY + r2 * Math.sin(rad)}
                stroke={isMajor ? 'rgba(223,189,146,0.65)' : 'rgba(244,236,228,0.16)'}
                strokeWidth={isMajor ? 1.6 : 0.8}
                strokeLinecap="round"
              />
            );
          })}

          {/* Subtle background reference hand (the inactive watch hand) */}
          {mode === 'hour' ? (
            <line
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY - 82}
              transform={`rotate(${minuteAngle} ${CX} ${CY})`}
              stroke="rgba(244,236,228,0.18)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <line
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY - 58}
              transform={`rotate(${hourAngle} ${CX} ${CY})`}
              stroke="rgba(201,157,107,0.28)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* Active luminous selector arm + circle (always strictly centered on CX, CY!) */}
          <line
            x1={CX}
            y1={CY}
            x2={knobX}
            y2={knobY}
            stroke={phase.accent}
            strokeWidth="2.4"
            strokeLinecap="round"
            style={{ transition: isDragging ? 'none' : 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          <circle
            cx={knobX}
            cy={knobY}
            r="21"
            fill={phase.accent}
            opacity="0.96"
            style={{ transition: isDragging ? 'none' : 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          <circle
            cx={knobX}
            cy={knobY}
            r="25"
            fill="none"
            stroke={phase.accent}
            strokeOpacity="0.28"
            strokeWidth="1.5"
            style={{ transition: isDragging ? 'none' : 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          {/* Small inner dot when selecting an exact non-5 minute */}
          {mode === 'minute' && minutes % 5 !== 0 && (
            <circle cx={knobX} cy={knobY} r="3.5" fill="#120D0B" />
          )}

          {/* Numerals (Hour 1..12 OR Minute 00..55) */}
          {mode === 'hour'
            ? HOUR_NUMBERS.map((num, idx) => {
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                const x = CX + NUM_RADIUS * Math.cos(rad);
                const y = CY + NUM_RADIUS * Math.sin(rad);
                const selected = displayHour12 === num;
                return (
                  <text
                    key={num}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={selected ? '#120D0B' : 'rgba(244,236,228,0.88)'}
                    fontSize={selected ? '19' : '16'}
                    fontWeight={selected ? '600' : '400'}
                    style={{
                      fontFamily: '"Cormorant Garamond", Georgia, serif',
                      pointerEvents: 'none'
                    }}
                  >
                    {num}
                  </text>
                );
              })
            : MINUTE_LABELS.map((min, idx) => {
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                const x = CX + NUM_RADIUS * Math.cos(rad);
                const y = CY + NUM_RADIUS * Math.sin(rad);
                const selected = minutes === min;
                return (
                  <text
                    key={min}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={selected ? '#120D0B' : 'rgba(244,236,228,0.82)'}
                    fontSize={selected ? '15' : '13'}
                    fontWeight={selected ? '600' : '400'}
                    style={{
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                      fontVariantNumeric: 'tabular-nums',
                      pointerEvents: 'none'
                    }}
                  >
                    {pad2(min)}
                  </text>
                );
              })}

          {/* Crisp center pin */}
          <circle cx={CX} cy={CY} r="5.5" fill={phase.accent} />
          <circle cx={CX} cy={CY} r="2.2" fill="#120D0B" />
        </svg>
      </div>

      {/* Tiny clean helper label */}
      <p className="mt-3 text-xs text-[#B9A9A0]">
        {mode === 'hour' ? 'Tap or rotate for hour' : 'Tap or rotate for minute'} · {phase.label}
      </p>
    </div>
  );
}
