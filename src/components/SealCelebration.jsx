import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function SealCelebration({ onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      if (onComplete) onComplete();
    }, prefersReduced ? 650 : 2100);

    if (prefersReduced) {
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return () => window.clearTimeout(timer);
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => window.clearTimeout(timer);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w / 2;
    const cy = h / 2;
    const colors = ['#DFBD92', '#C99D6B', '#F4ECE4', '#C88289', '#E6CFAF'];

    const pieces = Array.from({ length: 72 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 72 + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 6.8;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 3 + Math.random() * 5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.14,
        color: colors[i % colors.length],
        alpha: 1,
        shape: i % 3 === 0 ? 'circle' : 'petal'
      };
    });

    let rafId = null;
    const start = performance.now();

    const draw = (now) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);

      if (elapsed > 260) {
        for (const p of pieces) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy += 0.095;
          p.rotation += p.rotSpeed;
          p.alpha = Math.max(0, 1 - (elapsed - 260) / 1700);

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;

          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (elapsed < 2050) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0D0A0C]/85 backdrop-blur-md"
      role="status"
      aria-live="polite"
    >
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0" />

      <div className="relative flex flex-col items-center text-center px-6">
        {/* Expanding golden halo ring */}
        <motion.div
          initial={{ scale: 0.4, opacity: 0.7 }}
          animate={{ scale: 2.3, opacity: 0 }}
          transition={{ duration: 1.4, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="absolute h-28 w-28 rounded-full border border-[#C99D6B]/60"
        />

        {/* Pressed wax monogram seal */}
        <motion.div
          initial={{ scale: 1.45, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#DFBD92]/40 bg-gradient-to-br from-[#8B4C52] via-[#6D383D] to-[#462125] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
        >
          <div className="flex h-[74px] w-[74px] items-center justify-center rounded-full border border-[#DFBD92]/30">
            <span className="font-display text-3xl italic text-[#F4ECE4]">D</span>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="font-display mt-7 text-3xl md:text-4xl text-[#F4ECE4] tracking-tight"
        >
          Sealed for our evening.
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.58, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2 text-sm text-[#B9A9A0]"
        >
          Preparing your keepsake card
        </motion.p>
      </div>
    </motion.div>
  );
}
