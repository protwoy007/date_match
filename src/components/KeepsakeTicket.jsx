import React from 'react';
import { formatDisplayDate, formatShortDate, formatTime12h } from '../storage.js';

export function downloadTicketAsPng(entry) {
  const width = 960;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep midnight obsidian background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#171115');
  bg.addColorStop(0.5, '#0F0B0E');
  bg.addColorStop(1, '#1A1318');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft warm amber vignette
  const glow = ctx.createRadialGradient(width * 0.5, 160, 20, width * 0.5, 160, 520);
  glow.addColorStop(0, 'rgba(201,157,107,0.22)');
  glow.addColorStop(1, 'rgba(13,10,12,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer brass hairline border
  ctx.strokeStyle = 'rgba(201,157,107,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.strokeStyle = 'rgba(244,236,228,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C99D6B';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Date Match  ·  Private Invitation', width / 2, 134);

  ctx.fillStyle = '#F4ECE4';
  ctx.font = 'italic 68px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('An Evening Confirmed', width / 2, 224);

  ctx.fillStyle = '#B9A9A0';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`For ${entry.guestName || 'My Special Person'}`, width / 2, 272);

  // Divider
  ctx.strokeStyle = 'rgba(201,157,107,0.3)';
  ctx.beginPath();
  ctx.moveTo(140, 320);
  ctx.lineTo(width - 140, 320);
  ctx.stroke();

  const allFoods = [...(entry.foods || [])];
  if (entry.customFood) allFoods.push(entry.customFood);

  const rows = [
    ['When', `${formatDisplayDate(entry.date)}`],
    ['Hour', `${formatTime12h(entry.time)}${entry.backupDate ? `  ·  Backup ${formatShortDate(entry.backupDate)}` : ''}`],
    ['Mood', entry.vibeTitle || 'Evening Out'],
    ['Attire', entry.dressLabel || 'Match My Lead'],
    ['Table', allFoods.length ? allFoods.join(', ') : 'Chef’s surprise']
  ];

  if (entry.extras && entry.extras.length > 0) {
    rows.push(['Little Touches', entry.extras.join(', ')]);
  }
  if (entry.song) {
    rows.push(['Song', entry.song]);
  }

  let y = 392;
  ctx.textAlign = 'left';
  for (const [label, value] of rows) {
    ctx.fillStyle = '#C99D6B';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 120, y);

    ctx.fillStyle = '#F4ECE4';
    ctx.font = '400 32px "Cormorant Garamond", Georgia, serif';

    const maxW = width - 240;
    const words = String(value).split(' ');
    let line = '';
    let lineY = y + 40;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, 120, lineY);
        line = word;
        lineY += 38;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 120, lineY);

    y = lineY + 46;
  }

  if (entry.note && y < height - 180) {
    ctx.strokeStyle = 'rgba(244,236,228,0.12)';
    ctx.beginPath();
    ctx.moveTo(120, y - 16);
    ctx.lineTo(width - 120, y - 16);
    ctx.stroke();

    ctx.fillStyle = '#B9A9A0';
    ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
    const snippet = entry.note.length > 140 ? `${entry.note.slice(0, 140)}…` : entry.note;
    const words = `"${snippet}"`.split(' ');
    let line = '';
    let ny = y + 28;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > width - 240 && line) {
        ctx.fillText(line, 120, ny);
        line = word;
        ny += 34;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 120, ny);
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8E7E76';
  ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Save this card for the night we meet.', width / 2, height - 92);

  const link = document.createElement('a');
  link.download = `date-match-${entry.date || 'invitation'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function KeepsakeTicket({ entry, compact = false }) {
  const allFoods = [...(entry.foods || [])];
  if (entry.customFood) allFoods.push(entry.customFood);

  return (
    <div
      className={`foil-sweep relative overflow-hidden rounded-2xl border border-[#C99D6B]/30 bg-gradient-to-b from-[#1B151A] via-[#151014] to-[#120E11] shadow-[0_28px_70px_rgba(0,0,0,0.48)] ${
        compact ? 'p-6' : 'p-6 sm:p-9'
      }`}
    >
      {/* Top ornamental hairline */}
      <div className="mb-6 flex items-center justify-between border-b border-[#F4ECE4]/10 pb-5">
        <div>
          <p className="text-xs text-[#C99D6B]">
            Date Match <span aria-hidden="true">·</span> Evening Keepsake
          </p>
          <h3 className="font-display mt-1 text-3xl text-[#F4ECE4] sm:text-4xl tracking-tight">
            {entry.guestName || 'My Special Person'}
          </h3>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C99D6B]/40 bg-[#C99D6B]/10">
          <span className="font-display text-xl italic text-[#DFBD92]">D</span>
        </div>
      </div>

      {/* Key details grid */}
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-[#8E7E76]">When</dt>
          <dd className="font-display mt-1 text-xl text-[#F4ECE4] tabular-nums">
            {entry.date ? formatDisplayDate(entry.date) : 'Not chosen yet'}
          </dd>
          {entry.backupDate && (
            <dd className="mt-0.5 text-xs text-[#B9A9A0] tabular-nums">
              Backup: {formatShortDate(entry.backupDate)}
            </dd>
          )}
        </div>

        <div>
          <dt className="text-xs text-[#8E7E76]">The Hour</dt>
          <dd className="font-display mt-1 text-xl text-[#DFBD92] tabular-nums">
            {entry.time ? formatTime12h(entry.time) : 'Not chosen yet'}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-[#8E7E76]">Atmosphere</dt>
          <dd className="mt-1 text-sm font-medium text-[#F4ECE4]">
            {entry.vibeTitle || 'Still deciding'}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-[#8E7E76]">Dress Note</dt>
          <dd className="mt-1 text-sm font-medium text-[#F4ECE4]">
            {entry.dressLabel || 'Match my lead'}
          </dd>
        </div>

        <div className="sm:col-span-2">
          <dt className="text-xs text-[#8E7E76]">At the Table</dt>
          <dd className="mt-1 text-sm text-[#F4ECE4] leading-relaxed">
            {allFoods.length > 0 ? allFoods.join(' · ') : 'Open to a surprise'}
          </dd>
        </div>

        {entry.extras && entry.extras.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-[#8E7E76]">Little Touches</dt>
            <dd className="mt-1 text-sm text-[#F4ECE4] leading-relaxed">
              {entry.extras.join(' · ')}
            </dd>
          </div>
        )}

        {entry.song && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-[#8E7E76]">Song for the Drive</dt>
            <dd className="font-display mt-1 text-lg italic text-[#DFBD92]">{entry.song}</dd>
          </div>
        )}
      </dl>

      {/* Personal note */}
      {entry.note && (
        <div className="mt-6 border-t border-[#F4ECE4]/10 pt-5">
          <p className="text-xs text-[#8E7E76]">Personal Note</p>
          <p className="font-display mt-2 text-xl italic leading-relaxed text-[#F4ECE4]/95">
            &ldquo;{entry.note}&rdquo;
          </p>
        </div>
      )}

      {/* Perforated edge detail */}
      <div className="relative my-6 border-t border-dashed border-[#C99D6B]/25">
        <span
          aria-hidden="true"
          className={`absolute -top-2.5 h-5 w-5 rounded-full border border-[#C99D6B]/30 bg-[#0D0A0C] ${
            compact ? '-left-[34px]' : '-left-[34px] sm:-left-[46px]'
          }`}
        />
        <span
          aria-hidden="true"
          className={`absolute -top-2.5 h-5 w-5 rounded-full border border-[#C99D6B]/30 bg-[#0D0A0C] ${
            compact ? '-right-[34px]' : '-right-[34px] sm:-right-[46px]'
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E7E76]">
        <span>Private Keepsake Card</span>
        <span className="tabular-nums">
          {entry.createdAt
            ? new Date(entry.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })
            : 'Ready to seal'}
        </span>
      </div>
    </div>
  );
}
