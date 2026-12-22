/* MathAssist — Shared profile / auth / progress utilities
 * Loaded on every page. Provides:
 *   MA.user            — current user record (or null)
 *   MA.profile         — XP / streak / progress helpers
 *   MA.auth            — sign in / sign up / sign out / redirect helpers
 *   MA.toast           — global toast helper
 *   MA.format          — small formatters (time, dates)
 *   MA.confetti        — fun celebration burst
 *   MA.tour            — basic guided tour helper
 * Storage is local-only (localStorage). No real backend; this is for demo usage.
 */
(function () {
  'use strict';

  const NS = window.MA = window.MA || {};
  const KEY_USERS = 'mathassist:users:v1';
  const KEY_ACTIVE = 'mathassist:active-user:v1';
  const KEY_LEGACY = 'mathassist-sessions';

  // ── Storage helpers ─────────────────────────────────────────
  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); }
    catch (e) { /* quota / private mode — ignore */ }
  }

  // ── User store ──────────────────────────────────────────────
  function loadUsers() { return readJSON(KEY_USERS, {}); }
  function saveUsers(map) { writeJSON(KEY_USERS, map); }
  function activeName() { return localStorage.getItem(KEY_ACTIVE); }

  function blankProfile(displayName) {
    return {
      displayName: displayName || 'Learner',
      avatar: pickAvatarColor(displayName || 'Learner'),
      createdAt: new Date().toISOString(),
      level: 1,
      xp: 0,
      onboarded: false,
      placement: null,
      streak: 0,
      bestStreak: 0,
      lastActiveDay: null,
      activityDays: {},          // 'YYYY-MM-DD' -> minutes practiced
      problemsSolved: 0,
      problemsCorrect: 0,
      sessionsCount: 0,
      hintsUsed: 0,
      timeSpent: 0,              // seconds
      goals: { daily: 15, weeklyAccuracy: 80 },
      achievements: [],
      topicMastery: {},          // topic -> { solved, correct, lastPractice }
      learn: {},                 // 'course:unit' -> { stars, bestScore, completed, completedAt, plays }
      flashcards: [],            // (legacy) user-saved flashcards
      flashStats: { reviewed: 0, due: 0 },
      challengeHistory: {},      // 'YYYY-MM-DD' -> { solved, time }
      preferences: {
        theme: 'midnight',
        accent: '#2dd4bf',
        accent2: '#f59e0b',
        accent3: '#8b5cf6',
        fontScale: 1,
        soundOn: true,
        reduceMotion: false,
        autoGrade: true,
        showFloatingTour: true,
        showCalcButton: true
      },
      toursSeen: {}
    };
  }

  function pickAvatarColor(name) {
    const colors = ['#2dd4bf', '#f59e0b', '#8b5cf6', '#34d399', '#f87171', '#fbbf24', '#60a5fa', '#fb7185'];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return colors[h % colors.length];
  }

  // Lightweight non-cryptographic hash. This is intentionally NOT secure —
  // it just keeps the password out of the localStorage in plaintext for demo use.
  function hashPwd(pwd) {
    let h1 = 0xdeadbeef ^ 0;
    let h2 = 0x41c6ce57 ^ 0;
    for (let i = 0; i < pwd.length; i++) {
      const ch = pwd.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  // ── Auth ────────────────────────────────────────────────────
  function isValidEmail(s) {
    return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
  }

  const auth = {
    isAuthenticated() { return !!getUser(); },
    // signUp accepts EITHER (email, password, opts) OR (username, password, opts).
    // When the identifier looks like an email it's treated as a primary key.
    signUp(identifier, password, opts = {}) {
      const trimmed = String(identifier || '').trim();
      if (trimmed.length < 2) throw new Error('Username or email must be at least 2 characters.');
      if (!password || password.length < 4) throw new Error('Password must be at least 4 characters.');
      const users = loadUsers();
      const id = trimmed.toLowerCase();
      const usingEmail = isValidEmail(trimmed);
      // Reject if email already in use (until that account is deleted)
      if (usingEmail) {
        const existing = Object.values(users).find(u => u.email && u.email.toLowerCase() === id);
        if (existing) throw new Error('An account with that email already exists. Sign in instead.');
      }
      if (users[id]) throw new Error('That account already exists — sign in instead.');
      const profile = blankProfile(opts.displayName || trimmed);
      delete opts.displayName;
      Object.assign(profile, opts);
      users[id] = { id, email: usingEmail ? trimmed : null, password: hashPwd(password), profile };
      saveUsers(users);
      localStorage.setItem(KEY_ACTIVE, id);
      NS.user = users[id];
      return users[id];
    },
    signIn(identifier, password) {
      const id = String(identifier || '').trim().toLowerCase();
      const users = loadUsers();
      // Look up by id OR by stored email
      let u = users[id];
      if (!u) {
        u = Object.values(users).find(x => x.email && x.email.toLowerCase() === id);
      }
      if (!u) throw new Error('No account with that email or username.');
      if (u.password !== hashPwd(password)) throw new Error('Wrong password.');
      localStorage.setItem(KEY_ACTIVE, u.id);
      NS.user = u;
      return u;
    },
    signOut() {
      localStorage.removeItem(KEY_ACTIVE);
      NS.user = null;
    },
    requireAuth(redirect = 'login.html') {
      if (!getUser()) {
        location.href = redirect;
        return false;
      }
      return true;
    },
    deleteAccount() {
      const u = getUser(); if (!u) return;
      const users = loadUsers();
      delete users[u.id]; // frees the email for re-use
      saveUsers(users);
      auth.signOut();
    },
    emailExists(email) {
      if (!isValidEmail(email)) return false;
      const users = loadUsers();
      const e = email.trim().toLowerCase();
      return Object.values(users).some(u => u.email && u.email.toLowerCase() === e);
    }
  };

  function getUser() {
    const id = activeName();
    if (!id) { NS.user = null; return null; }
    const users = loadUsers();
    NS.user = users[id] || null;
    return NS.user;
  }

  function persistUser() {
    if (!NS.user) return;
    const users = loadUsers();
    users[NS.user.id] = NS.user;
    saveUsers(users);
  }

  // ── Profile / progress ──────────────────────────────────────
  function todayStr(d) {
    d = d || new Date();
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function dayDelta(a, b) {
    const da = new Date(a + 'T00:00:00');
    const db = new Date(b + 'T00:00:00');
    return Math.round((db - da) / 86400000);
  }

  const profile = {
    get() { const u = getUser(); return u ? u.profile : null; },

    addXP(amount, reason) {
      const p = profile.get(); if (!p) return null;
      p.xp = (p.xp || 0) + (amount | 0);
      const nextLvl = Math.floor(0.5 + Math.sqrt(p.xp / 30));
      const leveledUp = nextLvl > p.level;
      p.level = Math.max(1, nextLvl);
      persistUser();
      if (leveledUp) {
        NS.toast(`Level Up! You're now Level ${p.level}. ${reason ? '(' + reason + ')' : ''}`, 'success', 3500);
        NS.confetti && NS.confetti();
      }
      return { xp: p.xp, level: p.level, leveledUp };
    },

    xpToNextLevel(p) {
      p = p || profile.get(); if (!p) return 0;
      const nextLevel = (p.level || 1) + 1;
      const needed = Math.ceil(30 * Math.pow(nextLevel, 2));
      return Math.max(0, needed - p.xp);
    },

    levelProgressPct(p) {
      p = p || profile.get(); if (!p) return 0;
      const lvl = p.level || 1;
      const cur = Math.ceil(30 * Math.pow(lvl, 2));
      const next = Math.ceil(30 * Math.pow(lvl + 1, 2));
      return Math.max(0, Math.min(100, ((p.xp - cur) / (next - cur)) * 100));
    },

    pingActive(seconds) {
      const p = profile.get(); if (!p) return;
      const today = todayStr();
      const last = p.lastActiveDay;
      if (last) {
        const delta = dayDelta(last, today);
        if (delta === 1) p.streak = (p.streak || 0) + 1;
        else if (delta > 1) p.streak = 1;
      } else {
        p.streak = 1;
      }
      p.lastActiveDay = today;
      p.bestStreak = Math.max(p.bestStreak || 0, p.streak);
      p.activityDays = p.activityDays || {};
      p.activityDays[today] = (p.activityDays[today] || 0) + Math.max(0, Math.floor((seconds || 0) / 60));
      p.timeSpent = (p.timeSpent || 0) + Math.max(0, seconds || 0);
      persistUser();
    },

    recordProblem(topic, correct) {
      const p = profile.get(); if (!p) return;
      p.problemsSolved = (p.problemsSolved || 0) + 1;
      if (correct) p.problemsCorrect = (p.problemsCorrect || 0) + 1;
      p.topicMastery = p.topicMastery || {};
      const t = topic || 'general';
      const m = p.topicMastery[t] = p.topicMastery[t] || { solved: 0, correct: 0, lastPractice: null };
      m.solved += 1;
      if (correct) m.correct += 1;
      m.lastPractice = new Date().toISOString();
      persistUser();
    },

    recordHint() {
      const p = profile.get(); if (!p) return;
      p.hintsUsed = (p.hintsUsed || 0) + 1;
      persistUser();
    },

    addAchievement(key, label, desc, icon) {
      const p = profile.get(); if (!p) return null;
      p.achievements = p.achievements || [];
      if (p.achievements.find(a => a.key === key)) return null;
      const ach = { key, label, desc, icon: icon || '🏅', earnedAt: new Date().toISOString() };
      p.achievements.push(ach);
      persistUser();
      NS.toast(`Achievement unlocked: ${label}`, 'success', 3200);
      NS.confetti && NS.confetti();
      return ach;
    },

    setPreference(key, val) {
      const p = profile.get(); if (!p) return;
      p.preferences = p.preferences || {};
      p.preferences[key] = val;
      persistUser();
    },

    update(patch) {
      const p = profile.get(); if (!p) return;
      Object.assign(p, patch);
      persistUser();
    },

    // streak heatmap helpers
    last90Days() {
      const p = profile.get(); if (!p) return [];
      const out = [];
      const today = new Date();
      for (let i = 89; i >= 0; i--) {
        const d = new Date(today); d.setDate(today.getDate() - i);
        const k = todayStr(d);
        out.push({ date: k, minutes: (p.activityDays && p.activityDays[k]) || 0 });
      }
      return out;
    },

    accuracy(p) {
      p = p || profile.get(); if (!p) return 0;
      return p.problemsSolved > 0 ? Math.round((p.problemsCorrect / p.problemsSolved) * 100) : 0;
    },

    // ── Learn (gamified lessons) progress ─────────────────────
    learnKey(course, unit) { return course + ':' + unit; },

    getUnit(course, unit) {
      const p = profile.get(); if (!p) return { stars: 0, bestScore: 0, completed: false, plays: 0 };
      p.learn = p.learn || {};
      return p.learn[profile.learnKey(course, unit)] || { stars: 0, bestScore: 0, completed: false, plays: 0 };
    },

    starsFor(score) { return score >= 90 ? 3 : score >= 75 ? 2 : score >= 50 ? 1 : 0; },

    // Record a finished lesson. Returns { stars, xpGained, firstTime }.
    recordLesson(course, unit, scorePct) {
      const p = profile.get();
      if (!p) return { stars: profile.starsFor(scorePct), xpGained: 0, firstTime: false };
      p.learn = p.learn || {};
      const key = profile.learnKey(course, unit);
      const prev = p.learn[key] || { stars: 0, bestScore: 0, completed: false, plays: 0 };
      const stars = profile.starsFor(scorePct);
      const firstTime = !prev.completed && stars >= 1;
      const improved = stars > (prev.stars || 0) || scorePct > (prev.bestScore || 0);
      p.learn[key] = {
        stars: Math.max(prev.stars || 0, stars),
        bestScore: Math.max(prev.bestScore || 0, Math.round(scorePct)),
        completed: prev.completed || stars >= 1,
        completedAt: prev.completedAt || (stars >= 1 ? new Date().toISOString() : null),
        plays: (prev.plays || 0) + 1
      };
      persistUser();
      // XP: generous the first time, smaller for replays/improvements.
      let xp = 0;
      if (firstTime) xp = 20 + Math.round(scorePct / 5);          // 20–40 XP
      else if (improved) xp = 8;
      else xp = 4;
      if (xp) profile.addXP(xp, 'Lesson complete');
      return { stars, xpGained: xp, firstTime };
    },

    // Record a placement-test result: mark the first `level` units of a course
    // as "tested out" (completed, full stars) without the per-lesson XP flood,
    // and remember the placement level. `unitIds` is the ordered list of unit
    // ids that were tested out.
    placeOut(course, unitIds) {
      const p = profile.get();
      if (!p) return;
      p.learn = p.learn || {};
      (unitIds || []).forEach(uid => {
        const key = profile.learnKey(course, uid);
        const prev = p.learn[key] || { stars: 0, bestScore: 0, completed: false, plays: 0 };
        p.learn[key] = {
          stars: Math.max(prev.stars || 0, 3),
          bestScore: Math.max(prev.bestScore || 0, 100),
          completed: true,
          completedAt: prev.completedAt || new Date().toISOString(),
          plays: prev.plays || 0,
          placed: true
        };
      });
      p.placement = (p.placement && typeof p.placement === 'object') ? p.placement : {};
      p.placement[course] = { level: (unitIds || []).length, at: new Date().toISOString() };
      persistUser();
    },

    // Aggregate progress for a course given its total unit count.
    courseProgress(course, totalUnits) {
      const p = profile.get();
      const learn = (p && p.learn) || {};
      let done = 0, stars = 0;
      Object.keys(learn).forEach(k => {
        if (k.indexOf(course + ':') === 0 && learn[k].completed) { done++; stars += learn[k].stars || 0; }
      });
      return { done, total: totalUnits, stars, pct: totalUnits ? Math.round((done / totalUnits) * 100) : 0 };
    }
  };

  // ── Format ──────────────────────────────────────────────────
  const format = {
    time(s) {
      s = Math.max(0, Math.floor(s || 0));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
      return `${m}:${String(r).padStart(2, '0')}`;
    },
    relative(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      const diff = Math.floor((Date.now() - d) / 1000);
      if (diff < 60) return 'just now';
      if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
      return Math.floor(diff / 86400) + 'd ago';
    },
    pct(num, denom) {
      return denom > 0 ? Math.round((num / denom) * 100) + '%' : '—';
    },
    name() {
      const p = profile.get(); return p ? p.displayName : '';
    }
  };

  // ── Toasts (used app-wide) ──────────────────────────────────
  function ensureToastWrap() {
    let wrap = document.getElementById('ma-toast-wrap');
    if (wrap) return wrap;
    wrap = document.createElement('div');
    wrap.id = 'ma-toast-wrap';
    wrap.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:10px;pointer-events:none;';
    document.body.appendChild(wrap);
    return wrap;
  }
  function toast(msg, kind = 'info', ms = 2400) {
    const wrap = ensureToastWrap();
    const t = document.createElement('div');
    const color = ({
      success: '#34d399', error: '#f87171', warn: '#fbbf24', info: '#2dd4bf'
    })[kind] || '#2dd4bf';
    t.style.cssText = `pointer-events:auto;padding:13px 18px;border-radius:14px;font-family:'Plus Jakarta Sans',sans-serif;
      background:linear-gradient(135deg,rgba(17,26,50,.96),rgba(11,18,35,.96));color:#e2e8f0;border:1px solid ${color}55;
      box-shadow:0 20px 60px rgba(0,0,0,.45);max-width:360px;font-size:.9rem;font-weight:600;display:flex;gap:10px;align-items:center;
      transform:translateX(120%);opacity:0;transition:transform .32s cubic-bezier(.16,1,.3,1),opacity .32s ease;`;
    t.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${color};box-shadow:0 0 10px ${color};"></span><span>${msg}</span>`;
    wrap.appendChild(t);
    requestAnimationFrame(() => { t.style.transform = 'translateX(0)'; t.style.opacity = '1'; });
    setTimeout(() => {
      t.style.transform = 'translateX(120%)'; t.style.opacity = '0';
      setTimeout(() => t.remove(), 320);
    }, ms);
  }

  // ── Confetti (canvas-free, DOM particles) ───────────────────
  function confetti(opts = {}) {
    const p = profile.get();
    if (p && p.preferences && p.preferences.reduceMotion) return;
    const root = document.body;
    const colors = ['#2dd4bf', '#f59e0b', '#8b5cf6', '#34d399', '#fbbf24', '#60a5fa'];
    const n = opts.count || 80;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span');
      el.style.cssText = `position:fixed;left:50%;top:30%;width:8px;height:14px;border-radius:2px;z-index:99999;
        background:${colors[i % colors.length]};pointer-events:none;will-change:transform,opacity;
        transform:translate(-50%,-50%);`;
      root.appendChild(el);
      const angle = Math.random() * Math.PI * 2;
      const speed = 240 + Math.random() * 320;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - 200;
      const dur = 900 + Math.random() * 900;
      el.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${vx}px), calc(-50% + ${vy + 600}px)) rotate(${720 * (Math.random() > 0.5 ? 1 : -1)}deg)`, opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }).onfinish = () => el.remove();
    }
  }

  // ── Tour ─────────────────────────────────────────────────────
  function tour(steps, onComplete) {
    if (!steps || !steps.length) return;
    let idx = 0;
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:fixed;inset:0;background:rgba(2,6,23,.78);backdrop-filter:blur(4px);z-index:9998;
      display:flex;align-items:flex-end;justify-content:center;padding:24px;font-family:'Plus Jakarta Sans',sans-serif;`;
    const card = document.createElement('div');
    card.style.cssText = `background:linear-gradient(155deg,#111a32,#0b1223);border:1px solid rgba(255,255,255,.14);
      border-radius:22px;padding:24px;max-width:460px;width:100%;color:#e2e8f0;box-shadow:0 20px 60px rgba(0,0,0,.45);
      animation:tourIn .32s cubic-bezier(.16,1,.3,1);`;
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    function showStep() {
      const s = steps[idx];
      card.innerHTML = `
        <div style="font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:1.2rem;margin-bottom:8px;">${s.title}</div>
        <p style="color:#94a3b8;line-height:1.6;font-size:.94rem;">${s.body}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;">
          <div style="display:flex;gap:6px;">
            ${steps.map((_, i) => `<span style="width:7px;height:7px;border-radius:50%;background:${i === idx ? '#2dd4bf' : 'rgba(255,255,255,.12)'};"></span>`).join('')}
          </div>
          <div style="display:flex;gap:8px;">
            <button id="tour-skip" style="background:none;border:1px solid rgba(255,255,255,.12);color:#94a3b8;padding:8px 14px;border-radius:10px;font-weight:600;cursor:pointer;font-size:.85rem;">Skip</button>
            <button id="tour-next" style="background:linear-gradient(135deg,#2dd4bf,#14b8a6);color:#020617;border:none;padding:8px 16px;border-radius:10px;font-weight:700;cursor:pointer;font-size:.85rem;">${idx === steps.length - 1 ? 'Got it' : 'Next →'}</button>
          </div>
        </div>`;
      card.querySelector('#tour-next').onclick = () => { idx += 1; if (idx >= steps.length) close(true); else showStep(); };
      card.querySelector('#tour-skip').onclick = () => close(false);
    }
    function close(complete) {
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity .25s ease';
      setTimeout(() => overlay.remove(), 250);
      if (complete && typeof onComplete === 'function') onComplete();
    }
    showStep();
  }

  // ── Header injection helpers ────────────────────────────────
  function navUserBadgeHTML() {
    const u = getUser();
    if (!u) return `<a href="login.html" style="padding:10px 14px;border:1px solid rgba(45,212,191,.35);border-radius:14px;background:rgba(45,212,191,.08);color:#2dd4bf;text-decoration:none;font-weight:700;font-size:.85rem;">Sign In</a>`;
    const p = u.profile;
    return `<a href="dashboard.html" title="Open dashboard" style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#e2e8f0;text-decoration:none;font-weight:600;font-size:.82rem;">
      <span style="width:28px;height:28px;border-radius:50%;background:${p.avatar};display:inline-flex;align-items:center;justify-content:center;color:#020617;font-weight:800;font-size:.85rem;">${(p.displayName || '?').charAt(0).toUpperCase()}</span>
      <span style="display:flex;flex-direction:column;line-height:1.05;"><span>${p.displayName}</span><span style="font-size:.65rem;color:#94a3b8;font-weight:600;">Lv ${p.level} · ${p.streak||0}🔥</span></span>
    </a>`;
  }
  function injectUserBadge(navSelector) {
    const nav = document.querySelector(navSelector || 'header nav');
    if (!nav) return;
    const slot = document.createElement('span');
    slot.id = 'ma-user-badge';
    slot.innerHTML = navUserBadgeHTML();
    nav.appendChild(slot);
  }

  // ── Equivalence checker (used as grading fallback) ──────────
  function normalize(str) {
    if (str == null) return '';
    let s = String(str).toLowerCase().trim();
    s = s.replace(/\$+/g, '').replace(/\\\\/g, '\\');
    s = s.replace(/^\([a-h]\)\s*[:.\-]?\s*/i, '');
    s = s.replace(/^[a-h]\s*[:.\-]\s*/i, '');
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
    s = s.replace(/\\cdot/g, '*').replace(/\\times/g, '*');
    s = s.replace(/\\pi/g, 'pi').replace(/π/g, 'pi');
    s = s.replace(/\^/g, '**');
    s = s.replace(/\s+/g, '');
    s = s.replace(/^x=/, '').replace(/^y=/, '');
    return s;
  }
  function asNumber(s) {
    const n = parseFloat(s);
    if (Number.isFinite(n) && /^-?[\d.eE+\-]+$/.test(String(s).replace(/\s/g, ''))) return n;
    if (/^-?\d+\/-?\d+$/.test(s)) {
      const [a, b] = s.split('/').map(Number);
      if (b !== 0) return a / b;
    }
    return null;
  }
  function equivalent(a, b) {
    if (a == null || b == null) return false;
    const A = normalize(a), B = normalize(b);
    if (!A && !B) return false;
    if (A === B) return true;
    const numA = asNumber(A), numB = asNumber(B);
    if (numA != null && numB != null) return Math.abs(numA - numB) < 1e-6;
    // tolerate trailing zeros / signs in expressions
    return A.replace(/^\+/, '') === B.replace(/^\+/, '');
  }

  function localGrade(problems, studentAnswers) {
    return problems.map((p, i) => {
      const ok = equivalent(p.answer, studentAnswers[i]);
      return {
        index: i,
        status: ok ? 'ok' : 'no',
        feedback: ok
          ? 'Matches the expected answer.'
          : `Expected ${p.answer}. Try checking your steps or use a hint.`
      };
    });
  }

  // ── Theme / preferences application ─────────────────────────
  const THEMES = {
    midnight: { bg: '#0f172a', bg2: '#0b1223', card: '#111a32', text: '#e2e8f0', muted: '#94a3b8' },
    slate:    { bg: '#1e293b', bg2: '#0f172a', card: '#1f2a44', text: '#f1f5f9', muted: '#94a3b8' },
    forest:   { bg: '#0e1f1a', bg2: '#08130f', card: '#10271f', text: '#dcfce7', muted: '#86efac' },
    sunrise:  { bg: '#1f0f0a', bg2: '#160a05', card: '#2a140c', text: '#fed7aa', muted: '#fdba74' },
    rose:     { bg: '#1f0a18', bg2: '#160712', card: '#2b0d20', text: '#fbcfe8', muted: '#f9a8d4' },
    paper:    { bg: '#f8fafc', bg2: '#e2e8f0', card: '#ffffff', text: '#0f172a', muted: '#475569' }
  };

  function applyPreferences(prefsOverride) {
    // Use an explicit override when given (lets the Settings page preview live,
    // even for signed-out guests); otherwise fall back to the stored profile,
    // then to any locally-saved guest preferences.
    const prof = profile.get();
    const prefs = prefsOverride
      || (prof && prof.preferences)
      || readJSON('mathassist:guest-prefs', null);
    if (!prefs) return;
    const root = document.documentElement;
    const theme = THEMES[prefs.theme] || THEMES.midnight;
    Object.entries(theme).forEach(([k, v]) => {
      const cssVar = k === 'bg2' ? '--bg-2' : '--' + k;
      root.style.setProperty(cssVar, v);
    });
    if (prefs.accent) root.style.setProperty('--accent', prefs.accent);
    if (prefs.accent2) root.style.setProperty('--accent-2', prefs.accent2);
    if (prefs.accent3) root.style.setProperty('--accent-3', prefs.accent3);
    if (prefs.fontScale) root.style.setProperty('font-size', (prefs.fontScale * 16) + 'px');
    if (prefs.reduceMotion) root.style.setProperty('--ma-animation-scale', '0');
    else root.style.removeProperty('--ma-animation-scale');
  }

  // Apply on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyPreferences);
  } else {
    applyPreferences();
  }

  // ── Public surface ──────────────────────────────────────────
  NS.auth = auth;
  NS.THEMES = THEMES;
  NS.applyPreferences = applyPreferences;
  NS.profile = profile;
  NS.format = format;
  NS.toast = toast;
  NS.confetti = confetti;
  NS.tour = tour;
  NS.persistUser = persistUser;
  NS.injectUserBadge = injectUserBadge;
  NS.localGrade = localGrade;
  NS.equivalent = equivalent;
  NS.normalize = normalize;
  NS.todayStr = todayStr;
  NS.dayDelta = dayDelta;
  NS.legacyKey = KEY_LEGACY;

  // initialise on load
  getUser();

  // small global keyframes injected once
  if (!document.getElementById('ma-globals')) {
    const css = document.createElement('style');
    css.id = 'ma-globals';
    css.textContent = `@keyframes tourIn{from{opacity:0;transform:translateY(20px) scale(.96);}to{opacity:1;transform:none;}}
    @keyframes maPop{0%{transform:scale(.94);opacity:0;}100%{transform:scale(1);opacity:1;}}
    @keyframes maShake{0%,100%{transform:translateX(0);}20%{transform:translateX(-6px);}40%{transform:translateX(6px);}60%{transform:translateX(-4px);}80%{transform:translateX(4px);}}
    `;
    document.head.appendChild(css);
  }
})();
