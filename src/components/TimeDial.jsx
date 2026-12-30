import React, { useRef, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, RotateCw } from 'lucide-react';
import { formatTime12h } from '../storage.js';

function getPhasePalette(hours) {
  if (hours >= 5 && hours < 12) {
    return {
      label: 'Morning',
      arcStart: '#E8B87D',
      arcEnd: '#F2D6B3',
      glow: 'rgba(232, 184, 125, 0.28)',
      handAccent: '#F0CFA0'
    };
  }
  if (hours >= 12 && hours < 17) {
    return {
      label: 'Afternoon',
      arcStart: '#DFA46C',
      arcEnd: '#F4ECE4',
      glow: 'rgba(223, 164, 108, 0.26)',
      handAccent: '#EBC08E'
    };
  }
  if (hours >= 17 && hours < 19) {
    return {
      label: 'Sunset',
      arcStart: '#E08C6A',
      arcEnd: '#D9A970',
      glow: 'rgba(224, 140, 106, 0.34)',
      handAccent: '#E9AE7D'
    };
  }
  if (hours >= 19 && hours < 21) {
    return {
      label: 'Candlelight',
      arcStart: '#C99D6B',
      arcEnd: '#C88289',
      glow: 'rgba(201, 157, 107, 0.32)',
      handAccent: '#DFBD92'
    };
  }
  return {
    label: 'Late Night',
    arcStart: '#8FA2C7',
    arcEnd: '#C99D6B',
    glow: 'rgba(143, 162, 199, 0.24)',
    handAccent: '#DFBD92'
  };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export default function TimeDial({ time, onChange, moodLabel }) {
  const svgRef = useRef(null);
  const draggingModeRef = useRef(null); // 'minute' | 'hour' | null
  const lastAngleRef = useRef(null);
  const [draggingMode, setDraggingMode] = useState(null);
  const [hasDragged, setHasDragged] = useState(false);

  const [hStr, mStr] = (time || '20:30').split(':');
  const hours = Number.isNaN(Number(hStr)) ? 20 : Number(hStr);
  const minutes = Number.isNaN(Number(mStr)) ? 30 : Number(mStr);
  const isPM = hours >= 12;
  const timeRef = useRef({ hours, minutes });
  timeRef.current = { hours, minutes };

  const palette = useMemo(() => getPhasePalette(hours), [hours]);

  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6;

  const commitTime = useCallback((nextH, nextM) => {
    if (!onChange) return;
    const h = ((nextH % 24) + 24) % 24;
    const m = ((nextM % 60) + 60) % 60;
    timeRef.current = { hours: h, minutes: m };
    onChange(`${pad2(h)}:${pad2(m)}`);
  }, [onChange]);

  const getPointerAngleDeg = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - cy, clientX - cx);
    let deg = (rad * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  };

  const getPointerDistRatio = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return 1;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = Math.min(rect.width, rect.height) / 2;
    return Math.hypot(clientX - cx, clientY - cy) / Math.max(radius, 1);
  };

  const applyAngle = useCallback((mode, angleDeg, prevAngleDeg, baseHours, baseMinutes) => {
    if (mode === 'hour') {
      let h12 = Math.round(angleDeg / 30) % 12;
      const nextH = isPM ? (h12 === 12 ? 12 : h12 + 12) : h12;
      commitTime(nextH, baseMinutes);
      return;
    }

    // Minute mode: smooth 5-min snap with seamless 12 o'clock rollover
    const rawMin = Math.round(angleDeg / 6 / 5) * 5;
    const snappedMin = rawMin === 60 ? 0 : rawMin;

    let nextH = baseHours;
    if (prevAngleDeg !== null) {
      const delta = angleDeg - prevAngleDeg;
      if (delta < -180) {
        nextH = (baseHours + 1) % 24;
      } else if (delta > 180) {
        nextH = (baseHours + 23) % 24;
      }
    }
    commitTime(nextH, snappedMin);
  }, [commitTime, isPM]);

  const handlePointerDown = (e) => {
    if (!onChange) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const angle = getPointerAngleDeg(e.clientX, e.clientY);
    const dist = getPointerDistRatio(e.clientX, e.clientY);
    const mode = dist < 0.56 ? 'hour' : 'minute';

    draggingModeRef.current = mode;
    lastAngleRef.current = angle;
    setDraggingMode(mode);
    setHasDragged(true);
    applyAngle(mode, angle, null, timeRef.current.hours, timeRef.current.minutes);
  };

  const handlePointerMove = (e) => {
    const mode = draggingModeRef.current;
    if (!mode) return;
    const angle = getPointerAngleDeg(e.clientX, e.clientY);
    applyAngle(mode, angle, lastAngleRef.current, timeRef.current.hours, timeRef.current.minutes);
    lastAngleRef.current = angle;
  };

  const handlePointerUp = (e) => {
    if (!draggingModeRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    draggingModeRef.current = null;
    lastAngleRef.current = null;
    setDraggingMode(null);
  };

  const togglePeriod = (targetPM) => {
    if (targetPM === isPM) return;
    const nextH = targetPM ? (hours % 12) + 12 : hours % 12;
    commitTime(nextH, minutes);
  };

  return (
    <div className="flex flex-col items-center justify-center">
      {/* Watch face with ambient mood halo */}
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-full blur-2xl transition-all duration-700"
          style={{ background: palette.glow }}
        />

        <svg
          ref={svgRef}
          viewBox="0 0 260 260"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative h-60 w-60 touch-none select-none cursor-grab active:cursor-grabbing sm:h-64 sm:w-64"
          aria-label={`Interactive clock set to ${formatTime12h(time)}. Drag the hands to change time.`}
          role="slider"
          aria-valuemin={0}
          aria-valuemax={1439}
          aria-valuenow={hours * 60 + minutes}
          aria-valuetext={formatTime12h(time)}
        >
          <defs>
            {/* Outer brushed champagne-gold bezel */}
            <linearGradient id="watchBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EBD2AE" />
              <stop offset="28%" stopColor="#B88B59" />
              <stop offset="55%" stopColor="#4A3429" />
              <stop offset="82%" stopColor="#C99D6B" />
              <stop offset="100%" stopColor="#F0DAC0" />
            </linearGradient>

            {/* Inner velvet dial gradient */}
            <radialGradient id="watchDial" cx="50%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#261D23" />
              <stop offset="55%" stopColor="#151014" />
              <stop offset="100%" stopColor="#090709" />
            </radialGradient>

            {/* Dynamic phase arc */}
            <linearGradient id="phaseArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.arcStart} />
              <stop offset="100%" stopColor={palette.arcEnd} />
            </linearGradient>

            {/* Subtle glass dome sheen */}
            <linearGradient id="glassSheen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,248,240,0.12)" />
              <stop offset="42%" stopColor="rgba(255,248,240,0.02)" />
              <stop offset="43%" stopColor="rgba(255,248,240,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
            </linearGradient>

            {/* Soft drop shadow for hands */}
            <filter id="handShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.65" />
            </filter>
          </defs>

          {/* Outer crown notch */}
          <rect x="247" y="121" width="7" height="18" rx="2.5" fill="url(#watchBezel)" opacity="0.9" />

          {/* Brushed metallic bezel */}
          <circle cx="130" cy="130" r="118" fill="url(#watchBezel)" />
          <circle cx="130" cy="130" r="113" fill="#0E0A0C" />

          {/* Main deep dial */}
          <circle cx="130" cy="130" r="109" fill="url(#watchDial)" />

          {/* Concentric guilloché rings */}
          <circle cx="130" cy="130" r="102" fill="none" stroke="url(#phaseArc)" strokeWidth="2" opacity="0.52" />
          <circle cx="130" cy="130" r="76" fill="none" stroke="rgba(244,236,228,0.07)" strokeWidth="0.8" />
          <circle cx="130" cy="130" r="56" fill="none" stroke="rgba(201,157,107,0.12)" strokeWidth="0.7" strokeDasharray="2 4" />

          {/* 60 fine minute ticks */}
          {Array.from({ length: 60 }).map((_, i) => {
            const rad = ((i * 6 - 90) * Math.PI) / 180;
            const isHour = i % 5 === 0;
            const isCardinal = i % 15 === 0;
            const innerR = isCardinal ? 88 : isHour ? 92 : 97;
            const outerR = 100.5;
            return (
              <line
                key={i}
                x1={130 + innerR * Math.cos(rad)}
                y1={130 + innerR * Math.sin(rad)}
                x2={130 + outerR * Math.cos(rad)}
                y2={130 + outerR * Math.sin(rad)}
                stroke={
                  isCardinal
                    ? palette.handAccent
                    : isHour
                      ? 'rgba(244,236,228,0.68)'
                      : 'rgba(244,236,228,0.18)'
                }
                strokeWidth={isCardinal ? 2 : isHour ? 1.4 : 0.7}
                strokeLinecap="round"
              />
            );
          })}

          {/* All 12 elegant numerals */}
          {Array.from({ length: 12 }).map((_, i) => {
            const num = i === 0 ? 12 : i;
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            const isCardinal = i % 3 === 0;
            const x = 130 + 75 * Math.cos(rad);
            const y = 130 + 75 * Math.sin(rad) + (isCardinal ? 5 : 4);
            const isCurrentHour = (hours % 12) === i;
            return (
              <text
                key={num}
                x={x}
                y={y}
                textAnchor="middle"
                fill={isCurrentHour ? '#DFBD92' : isCardinal ? 'rgba(244,236,228,0.92)' : 'rgba(244,236,228,0.46)'}
                fontSize={isCardinal ? '16' : '11.5'}
                fontWeight={isCurrentHour ? '600' : '400'}
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                {num}
              </text>
            );
          })}

          {/* Subtle engraved brand mark */}
          <text
            x="130"
            y="168"
            textAnchor="middle"
            fill="rgba(201,157,107,0.45)"
            fontSize="8.5"
            letterSpacing="2.2"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {palette.label.toUpperCase()}
          </text>

          {/* Hour hand */}
          <motion.g
            filter="url(#handShadow)"
            animate={{ rotate: hourAngle }}
            transition={
              draggingMode
                ? { duration: 0.04 }
                : { type: 'spring', stiffness: 120, damping: 20 }
            }
            style={{ transformOrigin: '130px 130px' }}
          >
            {/* Counterweight tail */}
            <line
              x1="130"
              y1="143"
              x2="130"
              y2="130"
              stroke={palette.handAccent}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Sculpted dauphine-style hour blade */}
            <path
              d="M130 72 L134 128 L130 133 L126 128 Z"
              fill={palette.handAccent}
              stroke="#3B291C"
              strokeWidth="0.6"
            />
            {/* Drag affordance dot on hour hand */}
            <circle
              cx="130"
              cy="86"
              r={draggingMode === 'hour' ? '3.5' : '2.2'}
              fill="#0D0A0C"
              opacity="0.7"
            />
          </motion.g>

          {/* Minute hand with draggable glowing bead */}
          <motion.g
            filter="url(#handShadow)"
            animate={{ rotate: minuteAngle }}
            transition={
              draggingMode
                ? { duration: 0.04 }
                : { type: 'spring', stiffness: 135, damping: 22 }
            }
            style={{ transformOrigin: '130px 130px' }}
          >
            <line
              x1="130"
              y1="146"
              x2="130"
              y2="130"
              stroke="#F4ECE4"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M130 43 L132.8 128 L130 132 L127.2 128 Z"
              fill="#F4ECE4"
            />
            {/* Glowing interactive handle knob */}
            <circle
              cx="130"
              cy="44"
              r={draggingMode === 'minute' ? '9' : '6.8'}
              fill="rgba(201,157,107,0.28)"
              stroke="#DFBD92"
              strokeWidth="1.2"
            />
            <circle cx="130" cy="44" r="3.2" fill="#F4ECE4" />
          </motion.g>

          {/* Center rose-gold jeweled cap */}
          <circle cx="130" cy="130" r="7.5" fill="url(#watchBezel)" />
          <circle cx="130" cy="130" r="3.2" fill="#171115" />
          <circle cx="128.8" cy="128.8" r="1.2" fill="#F4ECE4" opacity="0.7" />

          {/* Glass dome sheen */}
          <circle cx="130" cy="130" r="109" fill="url(#glassSheen)" pointerEvents="none" />
        </svg>
      </div>

      {/* Live readout + AM / PM switcher */}
      <div className="mt-4 flex items-center gap-3">
        <span className="font-display text-3xl text-[#F4ECE4] tabular-nums tracking-tight sm:text-4xl">
          {formatTime12h(time).replace(/\s?(AM|PM)$/i, '')}
        </span>

        <div className="inline-flex items-center gap-0.5 rounded-xl border border-[#F4ECE4]/12 bg-[#0D0A0C] p-1">
          <button
            type="button"
            onClick={() => togglePeriod(false)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors ${
              !isPM ? 'bg-[#C99D6B] text-[#120D0B]' : 'text-[#8E7E76] hover:text-[#F4ECE4]'
            }`}
          >
            <Sun className="h-3 w-3" />
            AM
          </button>
          <button
            type="button"
            onClick={() => togglePeriod(true)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors ${
              isPM ? 'bg-[#C99D6B] text-[#120D0B]' : 'text-[#8E7E76] hover:text-[#F4ECE4]'
            }`}
          >
            <Moon className="h-3 w-3" />
            PM
          </button>
        </div>
      </div>

      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#B9A9A0]">
        {!hasDragged ? (
          <>
            <RotateCw className="h-3 w-3 text-[#C99D6B]" />
            <span>Drag the hands to set time</span>
          </>
        ) : (
          <span>{moodLabel || palette.label}</span>
        )}
      </p>
    </div>
  );
}
