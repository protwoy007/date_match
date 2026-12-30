import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Inbox,
  SlidersHorizontal,
  Share2,
  Lock,
  LogOut,
  RefreshCw,
  Check,
  Copy,
  Download,
  Trash2,
  Archive,
  MailOpen,
  Plus,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import KeepsakeTicket, { downloadTicketAsPng } from './KeepsakeTicket.jsx';
import PortalIcon, { ICON_CHOICES } from '../icons.jsx';
import { formatShortDate, formatTime12h, formatPlainText } from '../storage.js';

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
}

export default function AdminPortal({ config, onConfigSaved, onBackToGuest }) {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState(null);
  const [adminUser, setAdminUser] = useState('');
  const [authStatus, setAuthStatus] = useState({ loading: true, needsSetup: false, managedByEnv: false });

  // Login / setup form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin workspace state
  const [tab, setTab] = useState('replies'); // 'replies' | 'edit' | 'share'
  const [responses, setResponses] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [replyFilter, setReplyFilter] = useState('inbox');
  const [copiedKey, setCopiedKey] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Config editor draft
  const [draftConfig, setDraftConfig] = useState(() => structuredClone(config));
  const [savingConfig, setSavingConfig] = useState(false);
  const [saveToast, setSaveToast] = useState('');

  useEffect(() => {
    setDraftConfig(structuredClone(config));
  }, [config]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then(r => r.json())
      .then(data => {
        if (!active) return;
        setAuthStatus({
          loading: false,
          needsSetup: Boolean(data.needsSetup),
          managedByEnv: Boolean(data.managedByEnv)
        });
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus({ loading: false, needsSetup: false, managedByEnv: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchResponses = useCallback(async (activeToken) => {
    if (!activeToken) return;
    setLoadingReplies(true);
    try {
      const res = await fetch('/api/admin/responses', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data.responses) ? data.responses : [];
      setResponses(list);
      setSelectedId(prev => prev || list[0]?.id || null);
    } catch {
      // Keep current list on transient error
    } finally {
      setLoadingReplies(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchResponses(token);
    }
  }, [token, fetchResponses]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    const endpoint = authStatus.needsSetup ? '/api/admin/setup' : '/api/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not sign in.');
        setAuthBusy(false);
        return;
      }
      setToken(data.token);
      setAdminUser(data.username || username.trim());
      setPassword('');
      setAuthStatus(prev => ({ ...prev, needsSetup: false }));
    } catch {
      setAuthError('Connection issue. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {
        // Ignore network error on logout
      }
    }
    setToken(null);
    setAdminUser('');
    setResponses([]);
  };

  const updateResponseStatus = async (id, status) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/responses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ status })
      });
      if (!res.ok) return;
      setResponses(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
    } catch {
      // Ignore error
    }
  };

  const deleteResponse = async (id) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/responses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      setResponses(prev => prev.filter(item => item.id !== id));
    } catch {
      // Ignore error
    }
  };

  const clearAllResponses = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/responses', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      setResponses([]);
      setSelectedId(null);
    } catch {
      // Ignore error
    }
  };

  const saveConfig = async () => {
    if (!token) return;
    setSavingConfig(true);
    setSaveToast('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({ config: draftConfig })
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveToast(data.error || 'Could not save.');
        return;
      }
      onConfigSaved(data.config);
      setSaveToast('Saved live!');
      window.setTimeout(() => setSaveToast(''), 2500);
    } catch {
      setSaveToast('Network error.');
    } finally {
      setSavingConfig(false);
    }
  };

  const resetConfig = async () => {
    if (!token) return;
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/config/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.config) {
        setDraftConfig(structuredClone(data.config));
        onConfigSaved(data.config);
        setSaveToast('Reset to default');
        window.setTimeout(() => setSaveToast(''), 2500);
      }
    } catch {
      // Ignore
    } finally {
      setSavingConfig(false);
    }
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      setCopiedKey('');
    }
  };

  const filteredResponses = useMemo(() => {
    return responses.filter(item => {
      if (replyFilter === 'archived') return item.status === 'archived';
      if (replyFilter === 'unread') return item.status === 'unread';
      return item.status !== 'archived';
    });
  }, [responses, replyFilter]);

  const activeReply = useMemo(() => {
    return filteredResponses.find(r => r.id === selectedId) || filteredResponses[0] || null;
  }, [filteredResponses, selectedId]);

  const unreadCount = useMemo(
    () => responses.filter(r => r.status === 'unread').length,
    [responses]
  );

  // Loading state
  if (authStatus.loading) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#C99D6B]/30 border-t-[#C99D6B]" />
      </div>
    );
  }

  // Login / First-time setup screen
  if (!token) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12"
      >
        <div className="rounded-2xl border border-[#C99D6B]/25 bg-[#161115]/95 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-7">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C99D6B]/35 bg-[#C99D6B]/10 text-[#DFBD92]">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display mt-4 text-3xl text-[#F4ECE4]">
              {authStatus.needsSetup ? 'Set Admin Login' : 'Admin Portal'}
            </h1>
            <p className="mt-1.5 text-xs text-[#B9A9A0]">
              {authStatus.needsSetup
                ? 'Choose your private username and password once.'
                : 'Sign in to view replies and edit the portal.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-user" className="mb-1.5 block text-xs text-[#C99D6B]">
                Username
              </label>
              <input
                id="admin-user"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                className="min-h-[48px] w-full rounded-xl border border-[#F4ECE4]/14 bg-[#0D0A0C] px-4 text-sm text-[#F4ECE4] placeholder:text-[#8E7E76] focus:border-[#C99D6B] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-xs text-[#C99D6B]">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete={authStatus.needsSetup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="min-h-[48px] w-full rounded-xl border border-[#F4ECE4]/14 bg-[#0D0A0C] pl-4 pr-12 text-sm text-[#F4ECE4] placeholder:text-[#8E7E76] focus:border-[#C99D6B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(prev => !prev)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#8E7E76] hover:text-[#F4ECE4]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="flex items-center gap-2 rounded-lg bg-[#C88289]/12 px-3 py-2.5 text-xs text-[#E4A7AD]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#C99D6B] text-sm font-medium text-[#120D0B] transition-colors hover:bg-[#DFBD92] disabled:opacity-60"
            >
              {authBusy ? 'Please wait...' : authStatus.needsSetup ? 'Save & Open Admin' : 'Sign In'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToGuest}
            className="mt-5 w-full text-center text-xs text-[#8E7E76] transition-colors hover:text-[#DFBD92]"
          >
            Back to invitation
          </button>
        </div>
      </motion.div>
    );
  }

  // Helper updaters for editor
  const updateListItem = (key, idx, patch) => {
    setDraftConfig(prev => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === idx ? { ...item, ...patch } : item))
    }));
  };

  const removeListItem = (key, idx) => {
    setDraftConfig(prev => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== idx)
    }));
  };

  const addListItem = (key, newItem) => {
    setDraftConfig(prev => ({
      ...prev,
      [key]: [...prev[key], newItem]
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-8"
    >
      {/* Clean top bar inside admin */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#F4ECE4] sm:text-4xl">Admin</h1>
          <p className="text-xs text-[#8E7E76]">Signed in as {adminUser}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#F4ECE4]/12 bg-[#161115] px-4 text-xs font-medium text-[#B9A9A0] hover:border-[#C88289]/40 hover:text-[#F4ECE4]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>

      {/* 3 big mobile-friendly icon tabs */}
      <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-1.5">
        {[
          { id: 'replies', label: 'Replies', icon: Inbox, badge: unreadCount },
          { id: 'edit', label: 'Edit Portal', icon: SlidersHorizontal },
          { id: 'share', label: 'Share', icon: Share2 }
        ].map(item => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex min-h-[46px] items-center justify-center gap-2 rounded-xl text-xs font-medium transition-colors sm:text-sm ${
                active ? 'text-[#120D0B]' : 'text-[#B9A9A0] hover:text-[#F4ECE4]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="adminMainTab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#C99D6B]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" />
              <span className="relative z-10 whitespace-nowrap">
                {item.label}
                {item.badge > 0 ? ` (${item.badge})` : ''}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'replies' && (
          <motion.div
            key="tab-replies"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* Sub-filter + refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#F4ECE4]/10 bg-[#161115] p-1">
                {[
                  { id: 'inbox', label: 'Inbox' },
                  { id: 'unread', label: 'New' },
                  { id: 'archived', label: 'Saved' }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReplyFilter(f.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      replyFilter === f.id
                        ? 'bg-[#C99D6B] text-[#120D0B]'
                        : 'text-[#B9A9A0] hover:text-[#F4ECE4]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchResponses(token)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#F4ECE4]/12 bg-[#161115] px-3 text-xs text-[#F4ECE4] hover:border-[#C99D6B]/40"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingReplies ? 'animate-spin' : ''}`} />
                  Refresh
                </button>

                {responses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmClear) {
                        setConfirmClear(true);
                        window.setTimeout(() => setConfirmClear(false), 3000);
                      } else {
                        clearAllResponses();
                        setConfirmClear(false);
                      }
                    }}
                    className="min-h-[38px] rounded-lg border border-[#F4ECE4]/12 px-3 text-xs text-[#B9A9A0] hover:border-[#C88289]/50 hover:text-[#C88289]"
                  >
                    {confirmClear ? 'Tap to Clear' : 'Clear All'}
                  </button>
                )}
              </div>
            </div>

            {filteredResponses.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F4ECE4]/10 bg-[#161115]/70 px-6 py-16 text-center">
                <Inbox className="h-8 w-8 text-[#C99D6B]/70" />
                <p className="font-display mt-3 text-2xl text-[#F4ECE4]">No replies yet</p>
                <p className="mt-1 text-xs text-[#8E7E76]">Send her the link from the Share tab.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  {filteredResponses.map(item => {
                    const active = activeReply?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          if (item.status === 'unread') updateResponseStatus(item.id, 'read');
                        }}
                        className={`w-full rounded-xl border p-4 text-left transition-all ${
                          active
                            ? 'border-[#C99D6B]/60 bg-[#1E171C]'
                            : 'border-[#F4ECE4]/10 bg-[#161115] hover:border-[#F4ECE4]/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-display truncate text-2xl text-[#F4ECE4]">
                            {item.guestName || 'Special Person'}
                          </p>
                          <span className="text-xs text-[#C99D6B] shrink-0">
                            {item.status === 'unread' ? 'New' : item.status === 'archived' ? 'Saved' : 'Read'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#B9A9A0] tabular-nums">
                          {formatShortDate(item.date)} · {formatTime12h(item.time)}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-7">
                  {activeReply && (
                    <div className="space-y-3">
                      <KeepsakeTicket entry={activeReply} />
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                        <button
                          type="button"
                          onClick={() => copyText(formatPlainText(activeReply), activeReply.id)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C99D6B] px-4 text-xs font-medium text-[#120D0B] hover:bg-[#DFBD92]"
                        >
                          {copiedKey === activeReply.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedKey === activeReply.id ? 'Copied' : 'Copy Text'}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadTicketAsPng(activeReply)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4ECE4]/14 bg-[#161115] px-4 text-xs font-medium text-[#F4ECE4] hover:border-[#C99D6B]/40"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Save PNG
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateResponseStatus(
                              activeReply.id,
                              activeReply.status === 'archived' ? 'read' : 'archived'
                            )
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4ECE4]/14 bg-[#161115] px-4 text-xs font-medium text-[#B9A9A0] hover:text-[#F4ECE4]"
                        >
                          {activeReply.status === 'archived' ? <MailOpen className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                          {activeReply.status === 'archived' ? 'Restore' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirmDeleteId !== activeReply.id) {
                              setConfirmDeleteId(activeReply.id);
                              window.setTimeout(() => setConfirmDeleteId(null), 3000);
                            } else {
                              deleteResponse(activeReply.id);
                              setConfirmDeleteId(null);
                            }
                          }}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4ECE4]/14 bg-[#161115] px-4 text-xs font-medium text-[#B9A9A0] hover:border-[#C88289]/50 hover:text-[#C88289]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {confirmDeleteId === activeReply.id ? 'Confirm' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {tab === 'edit' && (
          <motion.div
            key="tab-edit"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {/* Sticky quick save bar */}
            <div className="sticky top-[70px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C99D6B]/30 bg-[#161115]/95 p-3.5 backdrop-blur-md">
              <span className="text-xs text-[#DFBD92]">
                {saveToast || 'Edit anything shown to her'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetConfig}
                  disabled={savingConfig}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F4ECE4]/12 px-3 text-xs text-[#B9A9A0] hover:text-[#F4ECE4]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={saveConfig}
                  disabled={savingConfig}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#C99D6B] px-4 text-xs font-medium text-[#120D0B] hover:bg-[#DFBD92] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingConfig ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>

            {/* 1. Greeting Texts */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-4">
              <h2 className="font-display text-2xl text-[#F4ECE4]">Greeting &amp; Texts</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { key: 'brandName', label: 'Portal Name' },
                  { key: 'heroButton', label: 'Start Button' },
                  { key: 'heroTitle', label: 'Welcome Title' },
                  { key: 'heroSubtitle', label: 'Short Line' },
                  { key: 'finalTitle', label: 'Final Title' },
                  { key: 'finalSubtitle', label: 'Final Line' }
                ].map(field => (
                  <div key={field.key}>
                    <label className="mb-1 block text-xs text-[#8E7E76]">{field.label}</label>
                    <input
                      type="text"
                      value={draftConfig[field.key] || ''}
                      onChange={e => setDraftConfig(prev => ({ ...prev, [field.key]: e.target.value }))}
                      className="min-h-[44px] w-full rounded-xl border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3.5 text-sm text-[#F4ECE4] focus:border-[#C99D6B] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Step Toggles */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <h2 className="font-display text-2xl text-[#F4ECE4]">Steps &amp; Options</h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { key: 'autoAdvance', label: 'Auto-next on tap' },
                  { key: 'showDressStep', label: 'Show Outfit step' },
                  { key: 'showExtrasStep', label: 'Show Extras step' },
                  { key: 'showBackupDate', label: 'Show Backup date' },
                  { key: 'showSongField', label: 'Show Song input' },
                  { key: 'showNoteField', label: 'Show Note input' }
                ].map(tog => {
                  const on = Boolean(draftConfig[tog.key]);
                  return (
                    <button
                      key={tog.key}
                      type="button"
                      onClick={() => setDraftConfig(prev => ({ ...prev, [tog.key]: !prev[tog.key] }))}
                      className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 text-xs font-medium transition-colors ${
                        on
                          ? 'border-[#C99D6B]/60 bg-[#C99D6B]/12 text-[#F4ECE4]'
                          : 'border-[#F4ECE4]/10 bg-[#0D0A0C] text-[#8E7E76]'
                      }`}
                    >
                      <span>{tog.label}</span>
                      <span>{on ? 'On' : 'Off'}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Times */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#F4ECE4]">Times</h2>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('times', { id: `t_${Date.now()}`, label: 'New Time', time: '19:30', icon: 'clock' })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C99D6B]/35 px-3 text-xs text-[#DFBD92]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <div className="space-y-2.5">
                {draftConfig.times.map((t, idx) => (
                  <div key={t.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="text"
                      value={t.label}
                      onChange={e => updateListItem('times', idx, { label: e.target.value })}
                      className="min-h-[42px] flex-1 rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3 text-sm text-[#F4ECE4]"
                    />
                    <input
                      type="time"
                      value={t.time}
                      onChange={e => updateListItem('times', idx, { time: e.target.value })}
                      className="min-h-[42px] w-32 rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3 text-sm text-[#F4ECE4] [color-scheme:dark]"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('times', idx)}
                      aria-label="Remove time"
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#8E7E76] hover:text-[#C88289]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Vibe Cards */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <h2 className="font-display text-2xl text-[#F4ECE4]">Mood Cards</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {draftConfig.vibes.map((v, idx) => (
                  <div key={v.id} className="rounded-xl border border-[#F4ECE4]/10 bg-[#0D0A0C] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={v.title}
                        onChange={e => updateListItem('vibes', idx, { title: e.target.value })}
                        className="min-h-[38px] flex-1 rounded-lg border border-[#F4ECE4]/10 bg-[#161115] px-3 text-sm text-[#F4ECE4]"
                      />
                      <button
                        type="button"
                        onClick={() => updateListItem('vibes', idx, { enabled: v.enabled === false })}
                        className={`min-h-[38px] rounded-lg px-3 text-xs font-medium ${
                          v.enabled !== false ? 'bg-[#C99D6B]/20 text-[#DFBD92]' : 'bg-[#161115] text-[#8E7E76]'
                        }`}
                      >
                        {v.enabled !== false ? 'Shown' : 'Hidden'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={v.subtitle}
                      onChange={e => updateListItem('vibes', idx, { subtitle: e.target.value })}
                      placeholder="Short caption"
                      className="min-h-[36px] w-full rounded-lg border border-[#F4ECE4]/10 bg-[#161115] px-3 text-xs text-[#B9A9A0]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Outfits */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#F4ECE4]">Outfits</h2>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('outfits', { id: `o_${Date.now()}`, label: 'New Style', icon: 'sparkles' })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C99D6B]/35 px-3 text-xs text-[#DFBD92]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {draftConfig.outfits.map((o, idx) => (
                  <div key={o.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={o.label}
                      onChange={e => updateListItem('outfits', idx, { label: e.target.value })}
                      className="min-h-[42px] flex-1 rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3 text-sm text-[#F4ECE4]"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('outfits', idx)}
                      aria-label="Remove outfit"
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#8E7E76] hover:text-[#C88289]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 6. Foods */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#F4ECE4]">Food Choices</h2>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('foods', { id: `f_${Date.now()}`, name: 'New Dish', icon: 'utensils' })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C99D6B]/35 px-3 text-xs text-[#DFBD92]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {draftConfig.foods.map((f, idx) => (
                  <div key={f.id} className="flex items-center gap-2">
                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 bg-[#0D0A0C] text-[#DFBD92]">
                      <PortalIcon name={f.icon} className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={f.name}
                      onChange={e => updateListItem('foods', idx, { name: e.target.value })}
                      className="min-h-[42px] flex-1 rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3 text-sm text-[#F4ECE4]"
                    />
                    <select
                      aria-label="Food icon"
                      value={f.icon}
                      onChange={e => updateListItem('foods', idx, { icon: e.target.value })}
                      className="min-h-[42px] rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-2 text-xs text-[#B9A9A0]"
                    >
                      {ICON_CHOICES.map(ic => (
                        <option key={ic.id} value={ic.id}>{ic.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeListItem('foods', idx)}
                      aria-label="Remove food"
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#8E7E76] hover:text-[#C88289]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 7. Extras */}
            <section className="rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#F4ECE4]">Little Extras</h2>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('extras', { id: `e_${Date.now()}`, label: 'New Extra', icon: 'gift' })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C99D6B]/35 px-3 text-xs text-[#DFBD92]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {draftConfig.extras.map((ex, idx) => (
                  <div key={ex.id} className="flex items-center gap-2">
                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 bg-[#0D0A0C] text-[#DFBD92]">
                      <PortalIcon name={ex.icon} className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={ex.label}
                      onChange={e => updateListItem('extras', idx, { label: e.target.value })}
                      className="min-h-[42px] flex-1 rounded-lg border border-[#F4ECE4]/12 bg-[#0D0A0C] px-3 text-sm text-[#F4ECE4]"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('extras', idx)}
                      aria-label="Remove extra"
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#F4ECE4]/10 text-[#8E7E76] hover:text-[#C88289]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}

        {tab === 'share' && (
          <motion.div
            key="tab-share"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mx-auto max-w-md space-y-4 rounded-2xl border border-[#F4ECE4]/10 bg-[#161115] p-6 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C99D6B]/35 bg-[#C99D6B]/10 text-[#DFBD92]">
              <Share2 className="h-5 w-5" />
            </div>
            <h2 className="font-display text-3xl text-[#F4ECE4]">Send it to her</h2>
            <p className="text-xs leading-relaxed text-[#B9A9A0]">
              When she picks her night, her answer arrives straight in your Replies tab.
            </p>
            <button
              type="button"
              onClick={() => copyText(`${window.location.origin}/`, 'share-home')}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#C99D6B] text-sm font-medium text-[#120D0B] hover:bg-[#DFBD92]"
            >
              {copiedKey === 'share-home' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedKey === 'share-home' ? 'Link Copied!' : 'Copy Portal Link'}
            </button>
            <button
              type="button"
              onClick={onBackToGuest}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#F4ECE4]/12 bg-[#0D0A0C] text-xs font-medium text-[#F4ECE4] hover:border-[#C99D6B]/40"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Preview Her View
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
