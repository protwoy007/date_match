import React from 'react';
import { motion } from 'framer-motion';
import { formatTime12h } from '../storage.js';

export default function TimeDial({ time, moodLabel }) {
  const [hStr, mStr] = (time || '20:30').split(':');
  const hours = Number(hStr) || 0;
  const minutes = Number(mStr) || 0;

  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6;

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
        <svg viewBox="0 0 220 220" className="h-full w-full" aria-label={`Clock showing ${formatTime12h(time)}`}>
          {/* Outer hairline ring */}
          <circle cx="110" cy="110" r="98" fill="rgba(22,17,21,0.72)" stroke="rgba(201,157,107,0.28)" strokeWidth="1" />
          <circle cx="110" cy="110" r="88" fill="none" stroke="rgba(244,236,228,0.08)" strokeWidth="0.75" />

          {/* Hour tick marks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            const isCardinal = i % 3 === 0;
            const innerR = isCardinal ? 76 : 82;
            const outerR = 88;
            return (
              <line
                key={i}
                x1={110 + innerR * Math.cos(rad)}
                y1={110 + innerR * Math.sin(rad)}
                x2={110 + outerR * Math.cos(rad)}
                y2={110 + outerR * Math.sin(rad)}
                stroke={isCardinal ? 'rgba(223,189,146,0.8)' : 'rgba(244,236,228,0.24)'}
                strokeWidth={isCardinal ? 1.5 : 1}
              />
            );
          })}

          {/* Cardinal numerals */}
          {[
            { label: '12', x: 110, y: 40 },
            { label: '3', x: 180, y: 114 },
            { label: '6', x: 110, y: 188 },
            { label: '9', x: 40, y: 114 }
          ].map(n => (
            <text
              key={n.label}
              x={n.x}
              y={n.y}
              textAnchor="middle"
              fill="rgba(244,236,228,0.58)"
              fontSize="12"
              style={{ fontFamily: '"Cormorant Garamond", serif' }}
            >
              {n.label}
            </text>
          ))}

          {/* Hour hand */}
          <motion.g
            animate={{ rotate: hourAngle }}
            transition={{ type: 'spring', stiffness: 75, damping: 16 }}
            style={{ transformOrigin: '110px 110px' }}
          >
            <line
              x1="110"
              y1="110"
              x2="110"
              y2="62"
              stroke="#C99D6B"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Minute hand */}
          <motion.g
            animate={{ rotate: minuteAngle }}
            transition={{ type: 'spring', stiffness: 85, damping: 18 }}
            style={{ transformOrigin: '110px 110px' }}
          >
            <line
              x1="110"
              y1="110"
              x2="110"
              y2="46"
              stroke="#F4ECE4"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Center pin */}
          <circle cx="110" cy="110" r="4.5" fill="#C99D6B" />
          <circle cx="110" cy="110" r="1.8" fill="#0D0A0C" />
        </svg>
      </div>

      <div className="mt-4 text-center">
        <p className="font-display text-3xl text-[#F4ECE4] tabular-nums tracking-tight">
          {formatTime12h(time)}
        </p>
        <p className="mt-1 text-xs text-[#B9A9A0]">{moodLabel}</p>
      </div>
    </div>
  );
}
