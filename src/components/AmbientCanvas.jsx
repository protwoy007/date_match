import React, { useEffect, useRef } from 'react';

export default function AmbientCanvas({ mood }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.35, targetX: 0.5, targetY: 0.35 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particleCount = width < 640 ? 22 : 42;
    const motes = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.08 - Math.random() * 0.16,
      alpha: 0.12 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      isWarm: i % 3 !== 0
    }));

    const handlePointerMove = (e) => {
      pointerRef.current.targetX = e.clientX / Math.max(width, 1);
      pointerRef.current.targetY = e.clientY / Math.max(height, 1);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const renderFrame = (time) => {
      ctx.clearRect(0, 0, width, height);

      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * 0.03;
      p.y += (p.targetY - p.y) * 0.03;

      // Soft cursor-reactive warm candlelight aura
      const auraX = width * p.x;
      const auraY = height * p.y;
      const auraRadius = Math.min(width, height) * 0.45;
      const aura = ctx.createRadialGradient(auraX, auraY, 0, auraX, auraY, auraRadius);
      aura.addColorStop(0, mood?.ambientGlow || 'rgba(201, 157, 107, 0.18)');
      aura.addColorStop(1, 'rgba(13, 10, 12, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Gentle drifting golden dust motes
      for (const m of motes) {
        if (!prefersReduced) {
          m.x += m.vx + Math.sin(time * 0.00035 + m.phase) * 0.06;
          m.y += m.vy;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
          if (m.x < -12) m.x = width + 12;
          if (m.x > width + 12) m.x = -12;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0012 + m.phase);
        const alpha = m.alpha * twinkle;

        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.4);
        if (m.isWarm) {
          g.addColorStop(0, `rgba(235, 200, 150, ${alpha.toFixed(3)})`);
          g.addColorStop(0.5, `rgba(201, 157, 107, ${(alpha * 0.35).toFixed(3)})`);
          g.addColorStop(1, 'rgba(201, 157, 107, 0)');
        } else {
          g.addColorStop(0, `rgba(244, 236, 228, ${(alpha * 0.8).toFixed(3)})`);
          g.addColorStop(1, 'rgba(244, 236, 228, 0)');
        }

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(0);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [mood?.ambientGlow]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Dynamic mood washes */}
      <div
        className="absolute -top-[18%] left-[12%] h-[62vh] w-[62vw] rounded-full blur-[120px] transition-all duration-[1200ms]"
        style={{ background: mood?.ambientGlow || 'rgba(201, 157, 107, 0.2)' }}
      />
      <div
        className="absolute bottom-[-12%] right-[6%] h-[54vh] w-[54vw] rounded-full blur-[130px] transition-all duration-[1200ms]"
        style={{ background: mood?.ambientSecondary || 'rgba(200, 130, 137, 0.14)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="film-grain absolute inset-0 opacity-60" />
    </div>
  );
}
