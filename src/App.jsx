import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Sparkles,
  Shirt,
  UtensilsCrossed,
  Gift,
  Heart,
  MessageCircle,
  Check,
  Download,
  RotateCcw,
  Lock
} from 'lucide-react';
import { HERO_IMAGE, VIBE_IMAGES } from './assetsMap.js';
import { DEFAULT_PORTAL_CONFIG, getAmbientMoodForTime } from './defaultConfig.js';
import { formatShortDate, formatTime12h, getUpcomingSuggestions } from './storage.js';
import PortalIcon from './icons.jsx';
import AmbientCanvas from './components/AmbientCanvas.jsx';
import CalendarPicker from './components/CalendarPicker.jsx';
import TimeDial from './components/TimeDial.jsx';
import KeepsakeTicket, { downloadTicketAsPng } from './components/KeepsakeTicket.jsx';
import SealCelebration from './components/SealCelebration.jsx';
import AdminPortal from './components/AdminPortal.jsx';

function getInitialRoute() {
  const path = window.location.pathname || '/';
  const hash = window.location.hash || '';
  if (path === '/admin' || path.startsWith('/admin/') || hash.startsWith('#/admin')) {
    return 'admin';
  }
  return 'portal';
}

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [config, setConfig] = useState(DEFAULT_PORTAL_CONFIG);

  // Guest flow state: 'welcome' | 'step' | 'done'
  const [stage, setStage] = useState('welcome');
  const [stepIdx, setStepIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showSeal, setShowSeal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedEntry, setSubmittedEntry] = useState(null);
  const autoAdvanceRef = useRef(null);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceRef.current) {
      window.clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
  }, []);

  useEffect(() => () => clearAutoAdvance(), [clearAutoAdvance]);

  const [draft, setDraft] = useState({
    guestName: '',
    date: '',
    backupDate: '',
    time: '20:30',
    vibeId: '',
    outfitId: '',
    foodIds: [],
    customFood: '',
    extraIds: [],
    song: '',
    note: ''
  });

  // Load live portal config controlled by Admin
  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(data => {
        if (data?.config) {
          setConfig(data.config);
        }
      })
      .catch(() => {
        // Keep default config seamlessly if offline
      });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((target) => {
    setRoute(target);
    const nextPath = target === 'admin' ? '/admin' : '/';
    try {
      window.history.pushState({}, '', nextPath);
    } catch {
      window.location.hash = target === 'admin' ? '#/admin' : '#/';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const visibleVibes = useMemo(
    () => (config.vibes || []).filter(v => v.enabled !== false),
    [config.vibes]
  );

  // Dynamically build the step sequence based on Admin toggles
  const steps = useMemo(() => {
    const list = [
      { id: 'day', label: 'Day', icon: CalendarDays },
      { id: 'time', label: 'Time', icon: Clock }
    ];
    if (visibleVibes.length > 0) {
      list.push({ id: 'vibe', label: 'Vibe', icon: Sparkles });
    }
    if (config.showDressStep && (config.outfits || []).length > 0) {
      list.push({ id: 'outfit', label: 'Outfit', icon: Shirt });
    }
    if ((config.foods || []).length > 0) {
      list.push({ id: 'food', label: 'Food', icon: UtensilsCrossed });
    }
    if (config.showExtrasStep && (config.extras || []).length > 0) {
      list.push({ id: 'extras', label: 'Extras', icon: Gift });
    }
    list.push({ id: 'finish', label: 'Send', icon: Heart });
    return list;
  }, [config, visibleVibes.length]);

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)] || steps[0];
  const quickDays = useMemo(() => getUpcomingSuggestions(), []);
  const ambientMood = useMemo(() => getAmbientMoodForTime(draft.time), [draft.time]);

  const advance = useCallback((customNextIdx) => {
    clearAutoAdvance();
    setErrorMsg('');
    const target = typeof customNextIdx === 'number' ? customNextIdx : stepIdx + 1;
    if (target < steps.length) {
      setDirection(target >= stepIdx ? 1 : -1);
      setStepIdx(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stepIdx, steps.length, clearAutoAdvance]);

  const goBack = () => {
    clearAutoAdvance();
    setErrorMsg('');
    if (stepIdx > 0) {
      setDirection(-1);
      setStepIdx(stepIdx - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setStage('welcome');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Gentle auto-advance on single-tap steps so she sees her pick glow before the card swaps away
  const quickTapAdvance = () => {
    if (config.autoAdvance) {
      clearAutoAdvance();
      autoAdvanceRef.current = window.setTimeout(() => {
        autoAdvanceRef.current = null;
        setDirection(1);
        setStepIdx(prev => Math.min(prev + 1, steps.length - 1));
      }, 320);
    }
  };

  const handleSubmit = async () => {
    if (!draft.date) {
      setErrorMsg('Please pick a day first.');
      const dayIdx = steps.findIndex(s => s.id === 'day');
      if (dayIdx >= 0) setStepIdx(dayIdx);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const chosenVibe = visibleVibes.find(v => v.id === draft.vibeId) || visibleVibes[0];
    const chosenOutfit = (config.outfits || []).find(o => o.id === draft.outfitId);
    const chosenFoods = (config.foods || [])
      .filter(f => draft.foodIds.includes(f.id))
      .map(f => f.name);
    const chosenExtras = (config.extras || [])
      .filter(e => draft.extraIds.includes(e.id))
      .map(e => e.label);

    const payload = {
      guestName: 'Our Evening',
      date: draft.date,
      backupDate: draft.backupDate,
      time: draft.time || '20:30',
      vibeTitle: chosenVibe?.title || 'Evening Out',
      dressLabel: chosenOutfit?.label || 'Surprise Me',
      foods: chosenFoods,
      customFood: draft.customFood.trim(),
      extras: chosenExtras,
      song: '',
      note: draft.note.trim()
    };

    try {
      const res = await fetch('/api/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send right now. Try again.');
        setSubmitting(false);
        return;
      }
      setSubmittedEntry(data.entry);
      setShowSeal(true);
    } catch {
      setErrorMsg('Connection lost. Please tap Send again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSealComplete = useCallback(() => {
    setShowSeal(false);
    setStage('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const resetFlow = () => {
    setDraft({
      guestName: draft.guestName,
      date: '',
      backupDate: '',
      time: config.times?.[2]?.time || '20:30',
      vibeId: '',
      outfitId: '',
      foodIds: [],
      customFood: '',
      extraIds: [],
      song: '',
      note: ''
    });
    setShowCalendar(false);
    setStepIdx(0);
    setSubmittedEntry(null);
    setErrorMsg('');
    setStage('step');
  };

  const toggleInArray = (key, value) => {
    setDraft(prev => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter(item => item !== value)
        : [...prev[key], value]
    }));
  };

  // Unmistakable horizontal card-swap transition ("one sweeps out, next glides in")
  const cardVariants = {
    initial: (dir) => ({
      opacity: 0,
      x: dir >= 0 ? '42%' : '-42%',
      rotate: dir >= 0 ? 3 : -3,
      scale: 0.92,
      filter: 'blur(6px)'
    }),
    animate: {
      opacity: 1,
      x: '0%',
      rotate: 0,
      scale: 1,
      filter: 'blur(0px)',
      transition: {
        duration: 0.48,
        ease: [0.22, 1, 0.36, 1]
      }
    },
    exit: (dir) => ({
      opacity: 0,
      x: dir >= 0 ? '-42%' : '42%',
      rotate: dir >= 0 ? -3 : 3,
      scale: 0.92,
      filter: 'blur(6px)',
      transition: {
        duration: 0.32,
        ease: [0.4, 0, 1, 1]
      }
    })
  };

  const pageSwapVariants = {
    initial: { opacity: 0, y: 28, scale: 0.95, filter: 'blur(6px)' },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
    },
    exit: {
      opacity: 0,
      y: -24,
      scale: 1.03,
      filter: 'blur(6px)',
      transition: { duration: 0.3, ease: [0.4, 0, 1, 1] }
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-[#0D0A0C] text-[#F4ECE4]">
      <AmbientCanvas mood={ambientMood} />

      {/* Ultra-clean mobile-first top bar */}
      <header className="sticky top-0 z-30 border-b border-[#F4ECE4]/8 bg-[#0D0A0C]/75 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => {
              navigate('portal');
              if (stage === 'done') setStage('welcome');
            }}
            className="font-display text-2xl font-medium text-[#F4ECE4] whitespace-nowrap shrink-0"
          >
            {config.brandName || 'Date Match'}
          </button>

          {/* Visual step dots while inside the card flow */}
          {route === 'portal' && stage === 'step' && (
            <div className="flex items-center gap-1.5" aria-label={`Step ${stepIdx + 1} of ${steps.length}`}>
              {steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (idx <= stepIdx || draft.date) {
                      setDirection(idx >= stepIdx ? 1 : -1);
                      setStepIdx(idx);
                    }
                  }}
                  aria-label={s.label}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === stepIdx
                      ? 'w-6 bg-[#C99D6B]'
                      : idx < stepIdx
                        ? 'w-2 bg-[#C99D6B]/55'
                        : 'w-2 bg-[#F4ECE4]/18'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Right slot: minimal icon button only */}
          {route === 'admin' ? (
            <button
              type="button"
              onClick={() => navigate('portal')}
              className="rounded-lg border border-[#C99D6B]/35 bg-[#C99D6B]/10 px-3 py-1.5 text-xs font-medium text-[#DFBD92] whitespace-nowrap shrink-0"
            >
              Portal
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('admin')}
              aria-label="Admin Portal"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8E7E76] transition-colors hover:bg-[#161115] hover:text-[#DFBD92]"
            >
              <Lock className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col">
        <AnimatePresence mode="wait">
          {route === 'admin' ? (
            <AdminPortal
              key="route-admin"
              config={config}
              onConfigSaved={next => setConfig(next)}
              onBackToGuest={() => navigate('portal')}
            />
          ) : stage === 'welcome' ? (
            /* WELCOME — simple, emotional, mobile-perfect card */
            <motion.section
              key="stage-welcome"
              variants={pageSwapVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-6 sm:max-w-4xl sm:px-6 sm:py-10"
            >
              <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#C99D6B]/22 bg-[#161115]/90 shadow-[0_28px_80px_rgba(0,0,0,0.5)] sm:grid-cols-2">
                {/* Photo */}
                <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-auto sm:min-h-[440px]">
                  <img
                    src={HERO_IMAGE}
                    alt="Candlelit table for two"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#161115] via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#161115]/40" />
                </div>

                {/* Short warm invite */}
                <div className="flex flex-col items-center justify-center px-6 pb-8 pt-4 text-center sm:items-start sm:p-10 sm:text-left">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#C99D6B]/35 bg-[#C99D6B]/12 text-[#DFBD92]">
                    <Heart className="h-5 w-5" />
                  </div>

                  <h1
                    className="font-display text-4xl leading-[1.06] text-[#F4ECE4] sm:text-5xl"
                    style={{ textWrap: 'balance' }}
                  >
                    {config.heroTitle}
                  </h1>

                  <p className="mt-3 max-w-xs text-sm text-[#B9A9A0]">
                    {config.heroSubtitle}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setDirection(1);
                      setStepIdx(0);
                      setStage('step');
                    }}
                    className="foil-sweep relative mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-[#C99D6B] px-8 text-base font-medium text-[#120D0B] shadow-[0_14px_34px_rgba(201,157,107,0.28)] transition-transform active:scale-[0.97] hover:bg-[#DFBD92] sm:w-auto"
                  >
                    <span>{config.heroButton || 'Start'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.section>
          ) : stage === 'step' ? (
            /* ONE-CARD-AT-A-TIME MOBILE-FIRST FLOW */
            <motion.section
              key="stage-step"
              variants={pageSwapVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center overflow-x-clip px-4 py-6 sm:px-6"
            >
              {/* Smooth top progress bar */}
              <div className="mb-4 h-1 w-full overflow-hidden rounded-full bg-[#F4ECE4]/10">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#C99D6B] via-[#DFBD92] to-[#C88289]"
                  initial={false}
                  animate={{ scaleX: (stepIdx + 1) / steps.length }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>

              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.div
                  key={currentStep.id}
                  custom={direction}
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  style={{ willChange: 'transform, opacity' }}
                  className="rounded-3xl border border-[#F4ECE4]/10 bg-[#161115]/92 p-5 shadow-[0_24px_65px_rgba(0,0,0,0.45)] sm:p-7"
                >
                  {/* Step icon & short title */}
                  <div className="mb-6 flex flex-col items-center text-center">
                    <motion.div
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.08, type: 'spring', stiffness: 360, damping: 20 }}
                      className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C99D6B]/30 bg-[#C99D6B]/10 text-[#DFBD92]"
                    >
                      {React.createElement(currentStep.icon, { className: 'h-5 w-5' })}
                    </motion.div>
                    <motion.h2
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12, duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="font-display mt-3 text-3xl text-[#F4ECE4] sm:text-4xl"
                    >
                      {currentStep.id === 'day' && 'Pick a day'}
                      {currentStep.id === 'time' && 'Pick a time'}
                      {currentStep.id === 'vibe' && 'Pick the vibe'}
                      {currentStep.id === 'outfit' && 'What to wear?'}
                      {currentStep.id === 'food' && 'What to eat?'}
                      {currentStep.id === 'extras' && 'Add a little extra'}
                      {currentStep.id === 'finish' && 'One little note'}
                    </motion.h2>
                  </div>

                  {/* STEP: DAY */}
                  {currentStep.id === 'day' && (
                    <div className="space-y-3">
                      {quickDays.map(pick => {
                        const active = draft.date === pick.date;
                        return (
                          <button
                            key={pick.date}
                            type="button"
                            onClick={() => {
                              setDraft(prev => ({ ...prev, date: pick.date }));
                              setErrorMsg('');
                              quickTapAdvance();
                            }}
                            className={`flex min-h-[60px] w-full items-center justify-between rounded-2xl border px-5 transition-all active:scale-[0.98] ${
                              active
                                ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4]'
                                : 'border-[#F4ECE4]/10 bg-[#0D0A0C]/70 text-[#F4ECE4] hover:border-[#C99D6B]/40'
                            }`}
                          >
                            <span className="text-base font-medium">{pick.label}</span>
                            <span className="text-xs text-[#DFBD92] tabular-nums">{pick.display}</span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setShowCalendar(prev => !prev)}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#F4ECE4]/18 text-xs font-medium text-[#B9A9A0] hover:border-[#C99D6B]/45 hover:text-[#DFBD92]"
                      >
                        <CalendarDays className="h-4 w-4" />
                        {showCalendar ? 'Hide calendar' : 'Choose another date'}
                      </button>

                      <AnimatePresence>
                        {showCalendar && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden pt-2"
                          >
                            <CalendarPicker
                              hideQuickPicks
                              selectedDate={draft.date}
                              onSelect={dateStr => {
                                setDraft(prev => ({ ...prev, date: dateStr }));
                                setErrorMsg('');
                                quickTapAdvance();
                              }}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {config.showBackupDate && (
                        <div className="pt-2">
                          <label htmlFor="backup-date-m" className="mb-1 block text-xs text-[#8E7E76]">
                            Backup day (optional)
                          </label>
                          <input
                            id="backup-date-m"
                            type="date"
                            value={draft.backupDate}
                            onChange={e => setDraft(prev => ({ ...prev, backupDate: e.target.value }))}
                            className="min-h-[46px] w-full rounded-xl border border-[#F4ECE4]/12 bg-[#0D0A0C] px-4 text-sm text-[#F4ECE4] [color-scheme:dark]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* STEP: TIME */}
                  {currentStep.id === 'time' && (
                    <div className="space-y-4">
                      <div className="hidden sm:block">
                        <TimeDial time={draft.time} moodLabel={ambientMood.label} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {config.times.map(t => {
                          const active = draft.time === t.time;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setDraft(prev => ({ ...prev, time: t.time }));
                                quickTapAdvance();
                              }}
                              className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition-all active:scale-[0.97] ${
                                active
                                  ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4]'
                                  : 'border-[#F4ECE4]/10 bg-[#0D0A0C]/70 text-[#F4ECE4] hover:border-[#C99D6B]/40'
                              }`}
                            >
                              <PortalIcon name={t.icon} className="h-5 w-5 text-[#DFBD92]" />
                              <span className="text-sm font-medium">{t.label}</span>
                              <span className="text-xs text-[#B9A9A0] tabular-nums">{formatTime12h(t.time)}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-[#F4ECE4]/10 bg-[#0D0A0C]/60 px-4 py-2.5">
                        <span className="text-xs text-[#B9A9A0]">Other time</span>
                        <input
                          type="time"
                          value={draft.time}
                          onChange={e => setDraft(prev => ({ ...prev, time: e.target.value }))}
                          aria-label="Custom time"
                          className="rounded-lg bg-transparent text-sm text-[#DFBD92] focus:outline-none [color-scheme:dark]"
                        />
                      </div>
                    </div>
                  )}

                  {/* STEP: VIBE */}
                  {currentStep.id === 'vibe' && (
                    <div className="grid grid-cols-2 gap-3">
                      {visibleVibes.map(v => {
                        const active = draft.vibeId === v.id;
                        const imgSrc = VIBE_IMAGES[v.imageKey] || VIBE_IMAGES.bistro;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setDraft(prev => ({ ...prev, vibeId: v.id }));
                              quickTapAdvance();
                            }}
                            className={`group relative overflow-hidden rounded-2xl border text-left transition-all active:scale-[0.97] ${
                              active ? 'border-[#C99D6B] ring-1 ring-[#C99D6B]' : 'border-[#F4ECE4]/12'
                            }`}
                          >
                            <div className="relative aspect-[4/4.2] w-full overflow-hidden">
                              <img
                                src={imgSrc}
                                alt={v.title}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C]/92 via-[#0D0A0C]/25 to-transparent" />
                              {active && (
                                <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#C99D6B] text-[#120D0B]">
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              )}
                              <div className="absolute inset-x-0 bottom-0 p-3.5">
                                <p className="font-display text-xl leading-tight text-[#F4ECE4]">{v.title}</p>
                                {v.subtitle && (
                                  <p className="mt-0.5 text-[11px] text-[#DFBD92]/90">{v.subtitle}</p>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: OUTFIT */}
                  {currentStep.id === 'outfit' && (
                    <div className="grid grid-cols-2 gap-3">
                      {config.outfits.map(o => {
                        const active = draft.outfitId === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => {
                              setDraft(prev => ({ ...prev, outfitId: o.id }));
                              quickTapAdvance();
                            }}
                            className={`flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-all active:scale-[0.97] ${
                              active
                                ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4]'
                                : 'border-[#F4ECE4]/10 bg-[#0D0A0C]/70 text-[#F4ECE4] hover:border-[#C99D6B]/40'
                            }`}
                          >
                            <PortalIcon name={o.icon} className="h-6 w-6 text-[#DFBD92]" />
                            <span className="text-sm font-medium">{o.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: FOOD */}
                  {currentStep.id === 'food' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {config.foods.map(f => {
                          const selected = draft.foodIds.includes(f.id);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => toggleInArray('foodIds', f.id)}
                              className={`flex min-h-[60px] items-center gap-2.5 rounded-2xl border px-3.5 text-left transition-all active:scale-[0.97] ${
                                selected
                                  ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4]'
                                  : 'border-[#F4ECE4]/10 bg-[#0D0A0C]/70 text-[#F4ECE4] hover:border-[#C99D6B]/35'
                              }`}
                            >
                              <PortalIcon
                                name={f.icon}
                                className={`h-4 w-4 shrink-0 ${selected ? 'text-[#DFBD92]' : 'text-[#B9A9A0]'}`}
                              />
                              <span className="truncate text-sm font-medium">{f.name}</span>
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={draft.customFood}
                        onChange={e => setDraft(prev => ({ ...prev, customFood: e.target.value }))}
                        placeholder="Something else?"
                        className="min-h-[48px] w-full rounded-xl border border-[#F4ECE4]/12 bg-[#0D0A0C] px-4 text-sm text-[#F4ECE4] placeholder:text-[#8E7E76] focus:border-[#C99D6B] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* STEP: EXTRAS */}
                  {currentStep.id === 'extras' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      {config.extras.map(ex => {
                        const selected = draft.extraIds.includes(ex.id);
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => toggleInArray('extraIds', ex.id)}
                            className={`flex min-h-[60px] items-center gap-2.5 rounded-2xl border px-4 text-left transition-all active:scale-[0.97] ${
                              selected
                                ? 'border-[#C99D6B] bg-[#C99D6B]/18 text-[#F4ECE4]'
                                : 'border-[#F4ECE4]/10 bg-[#0D0A0C]/70 text-[#F4ECE4] hover:border-[#C99D6B]/35'
                            }`}
                          >
                            <PortalIcon
                              name={ex.icon}
                              className={`h-4 w-4 shrink-0 ${selected ? 'text-[#DFBD92]' : 'text-[#B9A9A0]'}`}
                            />
                            <span className="truncate text-sm font-medium">{ex.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: FINISH (Only Little Note) */}
                  {currentStep.id === 'finish' && (
                    <div className="space-y-4">
                      {draft.date && (
                        <div className="rounded-xl border border-[#C99D6B]/25 bg-[#C99D6B]/10 px-4 py-3 text-center text-xs text-[#DFBD92] tabular-nums">
                          {formatShortDate(draft.date)} · {formatTime12h(draft.time)}
                          {draft.vibeId && visibleVibes.find(v => v.id === draft.vibeId)
                            ? ` · ${visibleVibes.find(v => v.id === draft.vibeId).title}`
                            : ''}
                        </div>
                      )}

                      {config.showNoteField !== false ? (
                        <div className="relative">
                          <MessageCircle className="pointer-events-none absolute left-4 top-4 h-4 w-4 text-[#C99D6B]" />
                          <textarea
                            rows={4}
                            value={draft.note}
                            onChange={e => setDraft(prev => ({ ...prev, note: e.target.value }))}
                            placeholder="Write a little note (optional)..."
                            className="w-full resize-none rounded-2xl border border-[#F4ECE4]/14 bg-[#0D0A0C] pl-11 pr-4 py-3.5 text-sm leading-relaxed text-[#F4ECE4] placeholder:text-[#8E7E76] focus:border-[#C99D6B] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <p className="py-3 text-center text-sm text-[#B9A9A0]">
                          Tap below whenever you are ready.
                        </p>
                      )}
                    </div>
                  )}

                  {errorMsg && (
                    <p className="mt-4 text-center text-xs text-[#DFBD92]">{errorMsg}</p>
                  )}

                  {/* Bottom big thumb buttons */}
                  <div className="mt-7 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={goBack}
                      aria-label="Back"
                      className="flex min-h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border border-[#F4ECE4]/12 bg-[#0D0A0C] text-[#F4ECE4] transition-colors hover:border-[#C99D6B]/40 active:scale-95"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>

                    {currentStep.id === 'finish' ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSubmit}
                        className="foil-sweep relative flex min-h-[52px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#C99D6B] text-base font-medium text-[#120D0B] shadow-[0_12px_32px_rgba(201,157,107,0.28)] transition-all hover:bg-[#DFBD92] active:scale-[0.98] disabled:opacity-60"
                      >
                        <Heart className="h-4 w-4" />
                        <span>{submitting ? 'Sending...' : 'Send to Me'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (currentStep.id === 'day' && !draft.date) {
                            setErrorMsg('Tap a day above first');
                            return;
                          }
                          advance();
                        }}
                        className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#C99D6B] text-base font-medium text-[#120D0B] transition-all hover:bg-[#DFBD92] active:scale-[0.98]"
                      >
                        <span>Next</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.section>
          ) : (
            /* DONE / KEEPSAKE */
            <motion.section
              key="stage-done"
              variants={pageSwapVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-8 sm:px-6"
            >
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#C99D6B] text-[#120D0B]">
                  <Check className="h-6 w-6" />
                </div>
                <h1 className="font-display text-4xl text-[#F4ECE4] sm:text-5xl">
                  {config.finalTitle}
                </h1>
                <p className="mt-2 text-sm text-[#B9A9A0]">{config.finalSubtitle}</p>
              </div>

              {submittedEntry && (
                <div className="space-y-4">
                  <KeepsakeTicket entry={submittedEntry} compact />

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => downloadTicketAsPng(submittedEntry)}
                      className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#C99D6B] text-sm font-medium text-[#120D0B] hover:bg-[#DFBD92]"
                    >
                      <Download className="h-4 w-4" />
                      Save Card
                    </button>
                    <button
                      type="button"
                      onClick={resetFlow}
                      className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-[#F4ECE4]/14 bg-[#161115] text-sm font-medium text-[#F4ECE4] hover:border-[#C99D6B]/40"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Change
                    </button>
                  </div>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {showSeal && <SealCelebration onComplete={handleSealComplete} />}
      </AnimatePresence>
    </div>
  );
}
