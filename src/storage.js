const STORAGE_KEY = 'date_match_responses_v1';

// Safe local YYYY-MM-DD formatting (avoids UTC off-by-one shift)
export function toISODateLocal(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatDisplayDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return 'Date to be chosen';
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatShortDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '—';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
}

export function getUpcomingSuggestions() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const findNextWeekday = (targetDay, minOffset = 1) => {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + minOffset);
    while (candidate.getDay() !== targetDay) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  };

  const nextFri = findNextWeekday(5, 1);
  const nextSat = findNextWeekday(6, 1);
  const nextSun = findNextWeekday(0, 1);

  return [
    { label: 'This Friday', date: toISODateLocal(nextFri), display: formatShortDate(toISODateLocal(nextFri)) },
    { label: 'This Saturday', date: toISODateLocal(nextSat), display: formatShortDate(toISODateLocal(nextSat)) },
    { label: 'This Sunday', date: toISODateLocal(nextSun), display: formatShortDate(toISODateLocal(nextSun)) }
  ];
}

export function loadResponses() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveResponses(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function addResponse(entry) {
  const existing = loadResponses();
  const deduped = existing.filter(item => item.id !== entry.id);
  const updated = [entry, ...deduped];
  saveResponses(updated);
  return updated;
}

// URL-safe UTF-8 base64 encoding for zero-database response sharing
export function encodeResponse(entry) {
  try {
    const compact = {
      i: entry.id,
      g: entry.guestName || '',
      d: entry.date,
      bd: entry.backupDate || '',
      t: entry.time,
      v: entry.vibeTitle || '',
      dr: entry.dressLabel || '',
      f: Array.isArray(entry.foods) ? entry.foods : [],
      cf: entry.customFood || '',
      e: Array.isArray(entry.extras) ? entry.extras : [],
      s: entry.song || '',
      n: entry.note || '',
      ts: entry.createdAt
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeResponse(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const c = JSON.parse(json);
    if (!c || !c.d || !c.t) return null;
    return {
      id: String(c.i || `shared-${Date.now()}`),
      guestName: String(c.g || 'Your Special Person'),
      date: String(c.d),
      backupDate: c.bd ? String(c.bd) : '',
      time: String(c.t),
      vibeTitle: String(c.v || 'Evening Out'),
      dressLabel: String(c.dr || 'Match My Lead'),
      foods: Array.isArray(c.f) ? c.f.map(String) : [],
      customFood: c.cf ? String(c.cf) : '',
      extras: Array.isArray(c.e) ? c.e.map(String) : [],
      song: c.s ? String(c.s) : '',
      note: c.n ? String(c.n) : '',
      createdAt: c.ts || new Date().toISOString(),
      status: 'unread',
      source: 'shared-link'
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(entry) {
  const token = encodeResponse(entry);
  if (!token) return window.location.origin;
  return `${window.location.origin}/admin?r=${token}`;
}

export function buildGuestPortalUrl() {
  return `${window.location.origin}/`;
}

export function formatPlainText(entry) {
  const lines = [
    `Date Match — Evening Response`,
    `From: ${entry.guestName || 'Your Special Person'}`,
    `Date: ${formatDisplayDate(entry.date)}${entry.backupDate ? ` (Backup: ${formatShortDate(entry.backupDate)})` : ''}`,
    `Time: ${formatTime12h(entry.time)}`,
    `Mood: ${entry.vibeTitle || '—'}`,
    `Dress: ${entry.dressLabel || '—'}`
  ];

  const allFoods = [...(entry.foods || [])];
  if (entry.customFood) allFoods.push(entry.customFood);
  lines.push(`Table: ${allFoods.length ? allFoods.join(', ') : 'Surprise me'}`);

  if (entry.extras && entry.extras.length > 0) {
    lines.push(`Little touches: ${entry.extras.join(', ')}`);
  }
  if (entry.song) {
    lines.push(`Song for the drive: ${entry.song}`);
  }
  if (entry.note) {
    lines.push('');
    lines.push(`Note: "${entry.note}"`);
  }
  return lines.join('\n');
}
