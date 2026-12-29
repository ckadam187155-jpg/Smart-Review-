/* ═══════════════════════════════════════════════════════════════
   Smart Review — app.js
   Static web app: no backend, GitHub Pages compatible.
   Config encoded in URL query param ?c=<base64>
   Admin at #myadmin
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── Admin Access Password (change this to update your #myadmin PIN/password) ──
  const ADMIN_PASS = "2026";
  const ADMIN_PASS_OVERRIDE_KEY = 'revstiq_admin_pass_v1';
  const ADMIN_SESSION_KEY = 'sr_admin_unlocked';

  function getActiveAdminPass() {
    try {
      return localStorage.getItem(ADMIN_PASS_OVERRIDE_KEY) || ADMIN_PASS;
    } catch (e) {
      return ADMIN_PASS;
    }
  }

  // ── ImgBB API Key (do NOT hardcode live API keys in public frontend repositories) ──
  const IMGBB_API_KEY = '';

  // ── Default Demo Config ──
  const DEFAULT_CONFIG = {
    cat: 'restaurant',
    n: 'The Urban Table',
    a: 'Surat, Gujarat',
    g: '',
    w: '',
    l: './assets/revstiq-logo.jpg',
    ci: './assets/urban-table-interior.jpg',
    isDemo: true,
    t: { p: '#123C33', s: '#C8A24E', b: '#FAF6EE', bt: '#123C33' },
    th: 4,
    pt: [
      { l: 'Food quality & taste', i: 'restaurant' },
      { l: 'Quick & polite service', i: 'bolt' },
      { l: 'Clean & welcoming ambience', i: 'deck' },
      { l: 'Great value for money', i: 'payments' }
    ],
    nt: [
      { l: 'Slow service / wait time', i: 'schedule' },
      { l: 'Food quality or hygiene issue', i: 'report' }
    ]
  };

  // ── Preset Library ──
  const PRESETS = {
    restaurant: DEFAULT_CONFIG,
    cafe: {
      cat: 'cafe',
      n: 'Marrow & Bean', a: '619 Hawthorne Blvd · Portland',
      g: '', w: '', l: '', ci: '',
      t: { p: '#123C33', s: '#C8A24E', b: '#FAF6EE', bt: '#123C33' },
      th: 4,
      pt: [
        { l: 'Great coffee & snacks', i: 'local_cafe' },
        { l: 'Cozy vibe & seating', i: 'deck' },
        { l: 'Friendly staff', i: 'person' },
        { l: 'Fresh & tasty menu', i: 'bakery_dining' }
      ],
      nt: [
        { l: 'Order delay', i: 'schedule' },
        { l: 'Taste or temperature issue', i: 'local_cafe' }
      ]
    },
    gym: {
      cat: 'gym',
      n: 'Ironwood Athletic Club', a: '880 Cedar St · Seattle',
      g: '', w: '', l: '', ci: '',
      t: { p: '#1B3B36', s: '#C8A24E', b: '#FAF6EE', bt: '#1B3B36' },
      th: 4,
      pt: [
        { l: 'Well-maintained equipment', i: 'fitness_center' },
        { l: 'Clean & hygienic floor', i: 'cleaning_services' },
        { l: 'Supportive trainers', i: 'person' },
        { l: 'Great workout atmosphere', i: 'groups' }
      ],
      nt: [
        { l: 'Equipment maintenance / crowd', i: 'build' },
        { l: 'Cleanliness or AC issue', i: 'thermostat' }
      ]
    },
    salon: {
      cat: 'salon',
      n: 'Atelier Solis', a: '104 NW 11th Ave · Portland',
      g: '', w: '', l: '', ci: '',
      t: { p: '#223A36', s: '#C8A24E', b: '#FAF6EE', bt: '#223A36' },
      th: 4,
      pt: [
        { l: 'Skilled & polite staff', i: 'person' },
        { l: 'Great haircut / styling results', i: 'content_cut' },
        { l: 'Clean & relaxing ambience', i: 'spa' },
        { l: 'Worth the price', i: 'payments' }
      ],
      nt: [
        { l: 'Long waiting time', i: 'hourglass_empty' },
        { l: "Service didn't match expectations", i: 'content_cut' }
      ]
    }
  };

  function getBusinessInitials(name) {
    const words = (name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return 'SR';
  }

  const RATING_LABELS = { 1: 'Poor', 2: 'Below Average', 3: 'Average', 4: 'Great', 5: 'Excellent' };

  // ── Utility ──
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function encodeConfig(cfg) {
    try {
      const json = JSON.stringify(cfg);
      return btoa(unescape(encodeURIComponent(json)));
    } catch (e) { return ''; }
  }

  function decodeConfig(str) {
    try {
      // Restore '+' if URLSearchParams converted '+' to space, and handle URL-safe base64
      const normalized = str.trim().replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(escape(atob(normalized)));
      return JSON.parse(json);
    } catch (e) { return null; }
  }

  function normalizeWhatsApp(num) {
    if (!num) return '';
    let clean = num.replace(/[^0-9]/g, '');
    clean = clean.replace(/^00+/, '');
    if (clean.length === 11 && clean.startsWith('0')) {
      clean = clean.slice(1);
    }
    if (clean.length === 14 && clean.startsWith('9191')) {
      clean = clean.slice(2);
    }
    if (clean.length === 13 && clean.startsWith('910')) {
      clean = '91' + clean.slice(3);
    }
    if (clean.length === 10) clean = '91' + clean;
    return clean;
  }

  let toastTimer = null;
  function showToast(message, isError) {
    let toast = $('#toast-notification');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast-notification';
      toast.className = 'toast-notification';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.toggle('is-error', !!isError);
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2800);
  }

  function getGoogleReviewUrl(cfg) {
    const url = (cfg.g || '').trim();
    if (url && url.startsWith('http')) return url;
    return 'https://www.google.com/search?q=' + encodeURIComponent(cfg.n + ' ' + cfg.a + ' reviews');
  }

  // Allow both direct uploaded data:image/ URLs and valid http image links
  function looksLikeImageUrl(url) {
    if (!url) return false;
    if (url.startsWith('data:image/')) return true;
    if (url.startsWith('./assets/') || url.startsWith('assets/')) return true;
    const lower = url.toLowerCase();
    if (lower.startsWith('data:image/')) return true;
    if (lower.includes('maps.app.goo.gl') || lower.includes('goo.gl/maps') || lower.includes('google.com/maps')) return false;
    if (/\.(jpe?g|png|gif|webp|svg|avif|bmp)(\?|$)/i.test(url)) return true;
    if (lower.includes('unsplash.com') || lower.includes('images.') || lower.includes('img.') || lower.includes('cdn.') || lower.includes('lh3.googleusercontent.com')) return true;
    if (url.startsWith('http')) return true;
    return false;
  }

  // Compress uploaded image so it works in Live Preview, URL (?c=), and QR code
  function compressImageFile(file, maxWidth, maxChars) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width > maxWidth ? maxWidth : img.width;
          let height = Math.round(img.height * (width / img.width));
          let quality = 0.95;
          let dataUrl = '';

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Step down quality/size gently so photos stay sharp
          for (let attempt = 0; attempt < 5; attempt++) {
            canvas.width = width;
            canvas.height = height;
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            dataUrl = canvas.toDataURL('image/jpeg', quality);
            if (!maxChars || dataUrl.length <= maxChars) break;
            quality = Math.max(0.6, quality - 0.08);
            width = Math.max(Math.min(maxWidth, 240), Math.round(width * 0.85));
            height = Math.round(img.height * (width / img.width));
          }
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('Could not read image.'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('File upload failed.'));
      reader.readAsDataURL(file);
    });
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) { /* fallback below */ }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch (e) {
      document.body.removeChild(ta);
      return false;
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ROUTING
  // ══════════════════════════════════════════════════════════════
  function getView() {
    return location.hash === '#myadmin' ? 'admin' : 'customer';
  }

  let adminInitialized = false;
  let customerInitialized = false;
  let adminLoginBound = false;

  function isAdminUnlocked() {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function seedDemoSampleFeedbackIfEmpty() {
    const existing = loadStoredArray(FEEDBACK_STORAGE_KEY);
    if (existing.length > 0) return;
    const now = Date.now();
    const samples = [
      {
        id: 'DEMO-01',
        biz: 'The Urban Table',
        cat: 'restaurant',
        rating: 5,
        positives: ['Loved the atmosphere.'],
        negatives: [],
        comment: 'Illustrative sample: Warm ambience and attentive service.',
        src: 'qr',
        loc: 'table-1',
        channel: 'google',
        status: 'Illustrative Sample',
        ts: new Date(now - 3600000 * 5).toISOString()
      },
      {
        id: 'DEMO-02',
        biz: 'The Urban Table',
        cat: 'restaurant',
        rating: 4,
        positives: ['Great experience!'],
        negatives: [],
        comment: 'Illustrative sample: Quick service during lunch.',
        src: 'nfc',
        loc: 'counter',
        channel: 'google',
        status: 'Illustrative Sample',
        ts: new Date(now - 3600000 * 28).toISOString()
      },
      {
        id: 'DEMO-03',
        biz: 'The Urban Table',
        cat: 'restaurant',
        rating: 3,
        positives: [],
        negatives: ['Had to wait longer than expected.'],
        comment: 'Illustrative sample: Weekend rush wait time.',
        src: 'qr',
        loc: 'reception',
        channel: 'whatsapp',
        status: 'Illustrative Sample',
        ts: new Date(now - 3600000 * 52).toISOString()
      }
    ];
    saveStoredArray(FEEDBACK_STORAGE_KEY, samples, 500);
  }

  function showUnlockedAdmin() {
    const gate = $('#admin-login-gate');
    const panel = $('#admin-panel-content');
    if (gate) {
      gate.classList.add('hidden');
      gate.style.display = 'none';
    }
    if (panel) {
      panel.classList.remove('hidden');
      panel.style.display = '';
    }
    if (!adminInitialized) {
      seedDemoSampleFeedbackIfEmpty();
      initAdmin();
      adminInitialized = true;
    }
    if (window.REVSTIQ_DASHBOARD && typeof window.REVSTIQ_DASHBOARD.onShow === 'function') {
      window.REVSTIQ_DASHBOARD.onShow();
    }
    document.title = 'REVSTIQ Admin Dashboard';
  }

  function bindAdminLogin() {
    if (adminLoginBound) return;
    adminLoginBound = true;
    const form = $('#admin-login-form');
    const input = $('#admin-password-input');
    const errEl = $('#admin-login-error');
    if (!form || !input) return;

    const attemptUnlock = (e) => {
      if (e) e.preventDefault();
      if (input.value.trim() === getActiveAdminPass()) {
        try { sessionStorage.setItem(ADMIN_SESSION_KEY, '1'); } catch (err) { /* ignore */ }
        if (errEl) errEl.classList.add('hidden');
        input.value = '';
        showUnlockedAdmin();
      } else {
        if (errEl) errEl.classList.remove('hidden');
        input.focus();
        input.select();
      }
    };

    form.addEventListener('submit', attemptUnlock);
    input.addEventListener('input', () => {
      if (errEl) errEl.classList.add('hidden');
    });
  }

  function route() {
    const view = getView();
    const customerView = $('#customer-view');
    const adminView = $('#admin-view');
    if (view === 'admin') {
      customerView.classList.add('hidden');
      adminView.classList.remove('hidden');
      if (isAdminUnlocked()) {
        showUnlockedAdmin();
      } else {
        const gate = $('#admin-login-gate');
        const panel = $('#admin-panel-content');
        if (gate) gate.classList.remove('hidden');
        if (panel) panel.classList.add('hidden');
        bindAdminLogin();
        document.title = 'Admin Access — Smart Review';
        setTimeout(() => {
          if ($('#admin-password-input')) $('#admin-password-input').focus();
        }, 50);
      }
    } else {
      adminView.classList.add('hidden');
      customerView.classList.remove('hidden');
      if (!customerInitialized) {
        initCustomer();
        customerInitialized = true;
      }
      document.title = customerConfig ? `Share Your Experience — ${customerConfig.n}` : 'Smart Review';
    }
  }

  window.addEventListener('hashchange', route);


  // ══════════════════════════════════════════════════════════════
  // CUSTOMER VIEW
  // ══════════════════════════════════════════════════════════════
  let customerConfig = null;
  let selectedRating = 0;
  let selectedPositiveTags = new Set();
  let selectedNegativeTags = new Set();
  let sessionPositiveOptions = [];
  let sessionNegativeOptions = [];

  const LAST_COMBO_STORAGE_KEY = 'revstiq_last_feedback_combo_v1';
  const EVENTS_STORAGE_KEY = 'revstiq_events_v1';
  const FEEDBACK_STORAGE_KEY = 'revstiq_feedback_v1';
  const VISITS_STORAGE_KEY = 'revstiq_visits_v1';
  const ANON_SESSION_KEY = 'revstiq_anon_sid_v1';
  const BACKEND_OVERRIDE_KEY = 'revstiq_backend_override_v1';
  let currentSessionSource = 'direct';
  let currentSessionLocation = '';
  let currentSessionFeedbackId = null;

  function getBackendConfig() {
    const base = window.REVSTIQ_BACKEND_CONFIG || { supabaseUrl: '', supabaseAnonKey: '', tableName: 'revstiq_visits' };
    try {
      const raw = localStorage.getItem(BACKEND_OVERRIDE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, base, parsed);
      }
    } catch (e) { /* ignore */ }
    return base;
  }

  function getBusinessId(cfg) {
    const name = (cfg && cfg.n ? cfg.n : 'revstiq-demo').trim().toLowerCase();
    return name.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'revstiq-demo';
  }

  function getAnonSessionId() {
    try {
      let sid = localStorage.getItem(ANON_SESSION_KEY);
      if (!sid) {
        sid = 'anon_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(ANON_SESSION_KEY, sid);
      }
      return sid;
    } catch (e) {
      return 'anon_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getDeviceCategory() {
    const ua = navigator.userAgent || '';
    if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'Tablet';
    if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return 'Mobile';
    return 'Desktop';
  }

  function getBrowserCategory() {
    const ua = navigator.userAgent || '';
    if (/edg\//i.test(ua)) return 'Edge';
    if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
    if (/chrome|crios/i.test(ua)) return 'Chrome';
    if (/firefox|fxios/i.test(ua)) return 'Firefox';
    if (/safari/i.test(ua)) return 'Safari';
    return 'Other';
  }

  function recordVisit(cfg) {
    const bizId = getBusinessId(cfg);
    const dedupKey = `revstiq_vdedup_${bizId}_${currentSessionSource}_${currentSessionLocation || 'main'}`;
    try {
      const lastTs = parseInt(sessionStorage.getItem(dedupKey) || '0', 10);
      // Prevent accidental duplicate visit recording on rapid page refreshes (15 min cooldown)
      if (lastTs && (Date.now() - lastTs) < 15 * 60 * 1000) {
        return;
      }
      sessionStorage.setItem(dedupKey, String(Date.now()));
    } catch (e) { /* ignore sessionStorage unavailable */ }

    const visit = {
      visit_id: 'VIS-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString(36).slice(-4).toUpperCase(),
      business_id: bizId,
      business_name: (cfg && cfg.n) || 'REVSTIQ Demo',
      visited_at: new Date().toISOString(),
      source: currentSessionSource,
      location_tag: currentSessionLocation || '',
      page_visited: 'Feedback Page',
      device_category: getDeviceCategory(),
      browser_category: getBrowserCategory(),
      anon_session_id: getAnonSessionId()
    };

    // Always store locally as offline cache
    const localVisits = loadStoredArray(VISITS_STORAGE_KEY);
    localVisits.unshift(visit);
    saveStoredArray(VISITS_STORAGE_KEY, localVisits, 1000);

    // Persist to Supabase backend database if configured (never breaks customer flow)
    const backend = getBackendConfig();
    if (backend && backend.supabaseUrl && backend.supabaseAnonKey) {
      const endpoint = backend.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/' + (backend.tableName || 'revstiq_visits');
      try {
        fetch(endpoint, {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            'apikey': backend.supabaseAnonKey,
            'Authorization': 'Bearer ' + backend.supabaseAnonKey,
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify(visit)
        }).catch(() => { /* swallow network errors so customer page never breaks */ });
      } catch (e) { /* ignore */ }
    }
  }

  function loadStoredArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveStoredArray(key, arr, maxLen) {
    try {
      localStorage.setItem(key, JSON.stringify(arr.slice(0, maxLen || 500)));
    } catch (e) { /* ignore quota */ }
  }

  function trackEvent(type, extra) {
    const events = loadStoredArray(EVENTS_STORAGE_KEY);
    events.unshift(Object.assign({
      type: type,
      src: currentSessionSource,
      loc: currentSessionLocation,
      biz: customerConfig ? customerConfig.n : '',
      ts: new Date().toISOString()
    }, extra || {}));
    saveStoredArray(EVENTS_STORAGE_KEY, events, 1000);
  }

  function recordFeedbackSubmission(channel) {
    const list = loadStoredArray(FEEDBACK_STORAGE_KEY);
    const id = currentSessionFeedbackId || ('FB-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString().slice(-3));
    currentSessionFeedbackId = id;
    const entry = {
      id: id,
      biz: customerConfig ? customerConfig.n : '',
      cat: customerConfig ? (customerConfig.cat || 'restaurant') : 'restaurant',
      rating: selectedRating,
      positives: [...selectedPositiveTags],
      negatives: [...selectedNegativeTags],
      comment: ($('#review-note') ? $('#review-note').value : '').trim(),
      src: currentSessionSource,
      loc: currentSessionLocation,
      channel: channel || 'google',
      status: channel === 'whatsapp' ? 'Sent to Manager' : 'Google Clicked',
      ts: new Date().toISOString()
    };
    const filtered = list.filter(item => item.id !== id);
    filtered.unshift(entry);
    saveStoredArray(FEEDBACK_STORAGE_KEY, filtered, 500);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickSessionFeedbackOptions() {
    const bank = window.REVSTIQ_FEEDBACK_BANK || { positive: [], negative: [] };
    const posPool = Array.isArray(bank.positive) ? bank.positive : [];
    const negPool = Array.isArray(bank.negative) ? bank.negative : [];

    let lastSignature = '';
    try {
      lastSignature = localStorage.getItem(LAST_COMBO_STORAGE_KEY) || '';
    } catch (e) { /* ignore storage unavailable */ }

    let pickedPos = [];
    let pickedNeg = [];
    let signature = '';

    // Pick 4 positive + 2 negative without duplicates, avoiding repeating the previous session's combo
    for (let attempt = 0; attempt < 6; attempt++) {
      pickedPos = shuffleArray(posPool).slice(0, 4);
      pickedNeg = shuffleArray(negPool).slice(0, 2);
      signature = pickedPos.join('|') + '||' + pickedNeg.join('|');
      if (signature !== lastSignature) break;
    }

    sessionPositiveOptions = pickedPos;
    sessionNegativeOptions = pickedNeg;

    try {
      localStorage.setItem(LAST_COMBO_STORAGE_KEY, signature);
    } catch (e) { /* ignore storage unavailable */ }
  }

  const CATEGORY_CODES = { restaurant: 'h', cafe: 'c', gym: 'g', salon: 's' };
  const CODE_TO_CATEGORY = { h: 'restaurant', c: 'cafe', g: 'gym', s: 'salon' };

  function loadConfig() {
    const params = new URLSearchParams(location.search);

    // 1. Short query parameter format (?cat=restaurant&n=...&a=...&g=...&w=...)
    if (params.has('n') || params.has('cat') || params.has('k') || params.has('g') || params.has('m') || params.has('w')) {
      const rawCat = params.get('cat') || CODE_TO_CATEGORY[params.get('k')] || 'restaurant';
      const catKey = PRESETS[rawCat] ? rawCat : 'restaurant';
      const basePreset = PRESETS[catKey] || DEFAULT_CONFIG;
      const cfg = JSON.parse(JSON.stringify(basePreset));

      cfg.cat = rawCat === 'custom' || params.has('pt') || params.has('nt') || params.has('p') || params.has('ng')
        ? (rawCat === 'custom' ? 'custom' : catKey)
        : catKey;
      if (params.has('n')) cfg.n = params.get('n');
      cfg.a = params.get('a') || '';
      cfg.g = params.get('g') || params.get('m') || '';
      cfg.w = params.get('w') || '';

      const coverParam = params.get('ci') || params.get('i') || '';
      cfg.ci = /^https?:\/\//i.test(coverParam) ? coverParam : '';
      const logoParam = params.get('l') || '';
      cfg.l = /^https?:\/\//i.test(logoParam) ? logoParam : '';

      if (params.has('th')) cfg.th = parseInt(params.get('th'), 10) || 4;
      if (params.has('tp')) cfg.t.p = params.get('tp');
      if (params.has('ts')) cfg.t.s = params.get('ts');
      if (params.has('tb')) cfg.t.b = params.get('tb');
      if (params.has('tbt')) cfg.t.bt = params.get('tbt');

      const posRaw = params.get('pt') || params.get('p');
      if (posRaw) {
        const customPos = posRaw.split('|').filter(Boolean);
        if (customPos.length > 0) cfg.pt = customPos.map(l => ({ l, i: 'star' }));
      }
      const negRaw = params.get('nt') || params.get('ng');
      if (negRaw) {
        const customNeg = negRaw.split('|').filter(Boolean);
        if (customNeg.length > 0) cfg.nt = customNeg.map(l => ({ l, i: 'report' }));
      }
      return cfg;
    }

    // 2. Legacy ?c=<base64> format (backward compatible)
    const encoded = params.get('c');
    if (encoded) {
      const decoded = decodeConfig(encoded);
      if (decoded) return decoded;
    }

    // 3. Default demo
    const demo = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    demo.isDemo = true;
    return demo;
  }

  function applyTheme(theme) {
    const r = document.documentElement.style;
    r.setProperty('--theme-primary', theme.p || '#123C33');
    r.setProperty('--theme-secondary', theme.s || '#C8A24E');
    r.setProperty('--theme-background', theme.b || '#FAF6EE');
    r.setProperty('--theme-button', theme.bt || '#123C33');
    document.body.style.backgroundColor = theme.b || '#FAF6EE';
  }

  function initCustomer() {
    customerConfig = loadConfig();
    const cfg = customerConfig;
    applyTheme(cfg.t);

    $('#business-name').textContent = cfg.n || 'Smart Review';
    const demoBadge = $('#demo-business-badge');
    if (demoBadge) {
      demoBadge.classList.toggle('hidden', !cfg.isDemo);
    }
    const addressRow = $('#business-address-row');
    const addressEl = $('#business-address');
    const addr = (cfg.a || '').trim();
    if (addr) {
      addressEl.textContent = addr;
      if (addressRow) addressRow.classList.remove('hidden');
      addressEl.classList.remove('hidden');
    } else {
      addressEl.textContent = '';
      if (addressRow) addressRow.classList.add('hidden');
      addressEl.classList.add('hidden');
    }
    document.title = `Share Your Experience — ${cfg.n || 'Smart Review'}`;

    // Cover image with skeleton state & clean initials fallback
    const coverWrap = $('#cover-wrapper');
    const coverImg = $('#business-cover-img');
    const coverFallback = $('#cover-fallback');
    const coverInitials = $('#cover-initials-badge');
    const initials = getBusinessInitials(cfg.n);
    if (coverInitials) coverInitials.textContent = initials;

    const showCoverFallback = () => {
      if (coverWrap) coverWrap.classList.remove('is-loading');
      coverImg.classList.add('hidden');
      coverImg.classList.remove('is-loaded');
      coverFallback.classList.remove('hidden');
    };

    if (cfg.ci && looksLikeImageUrl(cfg.ci)) {
      if (coverWrap) coverWrap.classList.add('is-loading');
      coverFallback.classList.add('hidden');
      coverImg.classList.remove('hidden');
      coverImg.classList.remove('is-loaded');
      coverImg.onload = () => {
        if (coverWrap) coverWrap.classList.remove('is-loading');
        coverImg.classList.add('is-loaded');
        coverFallback.classList.add('hidden');
      };
      coverImg.onerror = showCoverFallback;
      coverImg.src = cfg.ci;
      if (coverImg.complete && coverImg.naturalWidth > 0) {
        if (coverWrap) coverWrap.classList.remove('is-loading');
        coverImg.classList.add('is-loaded');
      }
    } else {
      showCoverFallback();
    }

    // Logo
    const logoImg = $('#business-logo-img');
    const logoFallback = $('#business-logo-fallback');
    const logoWrap = $('#business-logo-wrap');
    if (cfg.l && looksLikeImageUrl(cfg.l)) {
      logoImg.onerror = () => {
        logoImg.classList.add('hidden');
        logoFallback.classList.remove('hidden');
      };
      logoImg.src = cfg.l;
      logoImg.classList.remove('hidden');
      logoFallback.classList.add('hidden');
    } else {
      logoImg.classList.add('hidden');
      logoFallback.classList.remove('hidden');
    }
    logoWrap.style.backgroundColor = cfg.l && cfg.l.includes('revstiq-logo') ? '#080909' : cfg.t.p;
    logoWrap.style.borderColor = cfg.t.s;
    logoWrap.style.color = cfg.t.s;

    const urlParams = new URLSearchParams(location.search);
    const rawSrc = (urlParams.get('src') || '').toLowerCase();
    currentSessionSource = (rawSrc === 'qr' || rawSrc === 'nfc') ? rawSrc : 'direct';
    currentSessionLocation = (urlParams.get('loc') || '').trim();
    currentSessionFeedbackId = null;

    selectedRating = 0;
    selectedPositiveTags.clear();
    selectedNegativeTags.clear();
    pickSessionFeedbackOptions();
    trackEvent('page_visit');
    recordVisit(cfg);

    renderStars();
    renderHighlights();
    updateCTA();
    showStep('idle');

    $$('.star-btn').forEach(btn => {
      btn.onclick = () => {
        selectedRating = parseInt(btn.dataset.star, 10);
        trackEvent('rating_selected', { rating: selectedRating });
        renderStars();
        updateCTA();
        showStep('step-1');
        triggerCelebration(selectedRating);
        setTimeout(() => {
          const step1El = $('#step-1-view');
          if (step1El) {
            step1El.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 130);
      };
    });

    const toggleBtn = $('#toggle-note-btn');
    const noteContainer = $('#note-container');
    toggleBtn.onclick = () => {
      const isHidden = noteContainer.classList.contains('hidden');
      noteContainer.classList.toggle('hidden', !isHidden);
      noteContainer.style.display = isHidden ? 'flex' : 'none';
      toggleBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
    };

    $('#continue-btn').onclick = handleCTA;

    const waBtn = $('#whatsapp-feedback-btn');
    if (waBtn) {
      waBtn.onclick = handleWhatsAppFeedback;
    }

    $('#done-reset-btn').onclick = () => {
      selectedRating = 0;
      selectedPositiveTags.clear();
      selectedNegativeTags.clear();
      pickSessionFeedbackOptions();
      renderStars();
      renderHighlights();
      updateCTA();
      showStep('idle');
      const nc = $('#note-container');
      nc.classList.add('hidden');
      nc.style.display = 'none';
      $('#review-note').value = '';
    };
  }

  let celebrationTimer = null;

  function dismissCelebration() {
    clearTimeout(celebrationTimer);
    const overlay = $('#celebration-overlay');
    if (!overlay || overlay.classList.contains('hidden')) return;
    overlay.classList.remove('is-visible');
    setTimeout(() => {
      overlay.classList.add('hidden');
      const burst = $('#celebration-burst');
      if (burst) burst.innerHTML = '';
    }, 220);
  }

  function triggerCelebration(rating) {
    if (rating < 1 || rating > 5) return;
    const overlay = $('#celebration-overlay');
    const emojiEl = $('#celebration-emoji');
    const starsEl = overlay ? overlay.querySelector('.celebration-stars') : null;
    const titleEl = $('#celebration-title');
    const burst = $('#celebration-burst');
    if (!overlay || !titleEl) return;

    clearTimeout(celebrationTimer);

    const copyMap = {
      5: { emoji: '🤩', title: 'You made our day!', confetti: true },
      4: { emoji: '😊', title: 'So glad you enjoyed it!', confetti: true },
      3: { emoji: '🙂', title: 'Thanks for rating us!', confetti: false },
      2: { emoji: '😕', title: 'Thanks for your honesty', confetti: false },
      1: { emoji: '😔', title: "We're sorry to hear that", confetti: false }
    };
    const info = copyMap[rating] || copyMap[5];

    if (emojiEl) {
      emojiEl.textContent = info.emoji;
      emojiEl.style.animation = 'none';
      void emojiEl.offsetWidth;
      emojiEl.style.animation = '';
    }
    if (starsEl) starsEl.classList.remove('hidden');
    titleEl.textContent = info.title;

    // Pure CSS GPU-accelerated warm gold/cream/teal confetti burst for 4-5 stars
    if (burst) {
      if (info.confetti) {
        const colors = ['#C8A24E', '#E5C573', '#123C33', '#F7EED7', '#D4AF37'];
        const pieces = [];
        for (let i = 0; i < 18; i++) {
          const angle = (Math.PI * 2 * i) / 18 + (Math.random() * 0.25 - 0.125);
          const dist = 95 + Math.random() * 110;
          const tx = Math.round(Math.cos(angle) * dist) + 'px';
          const ty = Math.round(Math.sin(angle) * dist) + 'px';
          const rot = Math.round(Math.random() * 360 - 180) + 'deg';
          const color = colors[i % colors.length];
          pieces.push(`<span class="confetti-piece" style="--tx:${tx};--ty:${ty};--rot:${rot};background:${color};"></span>`);
        }
        burst.innerHTML = pieces.join('');
      } else {
        burst.innerHTML = '';
      }
    }

    overlay.classList.remove('hidden');
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    overlay.onclick = dismissCelebration;

    celebrationTimer = setTimeout(() => {
      dismissCelebration();
    }, 1250);
  }

  const STAR_REACTIONS = {
    1: { emoji: '😔', text: "We're sorry — tell us what happened" },
    2: { emoji: '😕', text: 'We value your honest feedback' },
    3: { emoji: '🙂', text: 'Thanks for sharing your thoughts' },
    4: { emoji: '😊', text: 'Glad you had a great visit!' },
    5: { emoji: '🤩', text: 'Awesome! Thank you so much!' }
  };

  function renderStars() {
    $$('.star-btn').forEach(btn => {
      const val = parseInt(btn.dataset.star, 10);
      btn.classList.toggle('is-active', val <= selectedRating);
      btn.setAttribute('aria-checked', val === selectedRating ? 'true' : 'false');
    });
    const reactionWrap = $('#star-emoji-reaction');
    const emojiIcon = $('#star-emoji-icon');
    const emojiText = $('#star-emoji-text');
    if (reactionWrap && emojiIcon && emojiText) {
      const reaction = STAR_REACTIONS[selectedRating];
      if (reaction) {
        emojiIcon.textContent = reaction.emoji;
        emojiText.textContent = reaction.text;
        reactionWrap.classList.remove('hidden');
      } else {
        reactionWrap.classList.add('hidden');
      }
    }
  }

  function renderHighlights() {
    const posGrid = $('#positive-highlights-grid');
    const negGrid = $('#negative-highlights-grid');

    posGrid.innerHTML = sessionPositiveOptions.map(label => `
      <button type="button" class="option-card option-card-positive${selectedPositiveTags.has(label) ? ' is-selected' : ''}" data-tag="${escapeAttr(label)}">
        <span class="card-label">${escapeHtml(label)}</span>
        <span class="material-symbols-outlined option-check-icon" aria-hidden="true">check_circle</span>
      </button>
    `).join('');

    negGrid.innerHTML = sessionNegativeOptions.map(label => `
      <button type="button" class="option-card option-card-negative${selectedNegativeTags.has(label) ? ' is-selected' : ''}" data-tag="${escapeAttr(label)}">
        <span class="card-label">${escapeHtml(label)}</span>
        <span class="material-symbols-outlined option-check-icon" aria-hidden="true">check_circle</span>
      </button>
    `).join('');

    posGrid.querySelectorAll('.option-card-positive').forEach(btn => {
      btn.onclick = () => {
        const tag = btn.dataset.tag;
        const alreadySelected = selectedPositiveTags.has(tag);
        // Ensure only the single selected option has the rotating border animation
        selectedPositiveTags.clear();
        selectedNegativeTags.clear();
        if (!alreadySelected) {
          selectedPositiveTags.add(tag);
        }
        syncOptionSelectionUI();
      };
    });

    negGrid.querySelectorAll('.option-card-negative').forEach(btn => {
      btn.onclick = () => {
        const tag = btn.dataset.tag;
        const alreadySelected = selectedNegativeTags.has(tag);
        // Stay on page until "Review Us" is clicked; only selected option gets rotating border
        selectedPositiveTags.clear();
        selectedNegativeTags.clear();
        if (!alreadySelected) {
          selectedNegativeTags.add(tag);
        }
        syncOptionSelectionUI();
      };
    });
  }

  function syncOptionSelectionUI() {
    $$('#positive-highlights-grid .option-card-positive').forEach(b => {
      b.classList.toggle('is-selected', selectedPositiveTags.has(b.dataset.tag));
    });
    $$('#negative-highlights-grid .option-card-negative').forEach(b => {
      b.classList.toggle('is-selected', selectedNegativeTags.has(b.dataset.tag));
    });
    updateCTA();
  }

  function updateCTA() {
    const btnLabel = $('#continue-btn-label');
    const btnIcon = $('#continue-btn-icon');
    const btn = $('#continue-btn');
    const toggleWrapper = $('#toggle-note-wrapper');
    const hasSelection = (selectedPositiveTags.size + selectedNegativeTags.size) > 0;

    // Google Review is always equally accessible regardless of star rating or selected options
    if (btnLabel) btnLabel.textContent = 'Review Us';
    if (btnIcon) btnIcon.textContent = 'arrow_forward';
    if (btn) {
      btn.classList.add('btn-primary');
      btn.classList.toggle('is-highlighted', hasSelection);
    }
    if (toggleWrapper) toggleWrapper.classList.remove('hidden');
  }

  function buildReviewText() {
    const posTags = [...selectedPositiveTags];
    const negTags = [...selectedNegativeTags];
    const comment = ($('#review-note').value || '').trim();
    const parts = [];

    if (posTags.length > 0) parts.push(posTags.join(' '));
    if (negTags.length > 0) parts.push(negTags.join(' '));
    if (comment) parts.push(comment);

    return parts.join(' ').trim();
  }

  function buildFeedbackMessage() {
    const cfg = customerConfig;
    const negTags = [...selectedNegativeTags];
    const posTags = [...selectedPositiveTags];
    const comment = ($('#review-note') ? $('#review-note').value : '').trim();

    const lines = [];
    lines.push(`*Customer Feedback — ${cfg.n}*`);
    if (cfg.a) lines.push(`Location: ${cfg.a}`);
    if (selectedRating > 0) lines.push(`Rating: ${selectedRating} / 5 Stars`);
    if (negTags.length > 0) lines.push(`Issue Reported: ${negTags.join(', ')}`);
    if (posTags.length > 0) lines.push(`Positives Noted: ${posTags.join(', ')}`);
    if (comment) lines.push(`Customer Comment: ${comment}`);
    lines.push('Submitted via Smart Review');

    return lines.join('\n');
  }

  function handleWhatsAppFeedback() {
    const wa = normalizeWhatsApp(customerConfig.w);
    if (!wa) {
      showToast('Owner WhatsApp number is not configured.', true);
      return;
    }
    recordFeedbackSubmission('whatsapp');
    trackEvent('feedback_submitted', { channel: 'whatsapp', rating: selectedRating });
    const message = buildFeedbackMessage();
    const waUrl = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
    showToast('Opening WhatsApp...');
    window.location.href = waUrl;
  }

  let isSubmittingReview = false;
  let copyPopupTimer = null;

  function showCopySuccessPopup(onDone) {
    const popup = $('#copy-success-popup');
    if (!popup) {
      if (onDone) onDone();
      return;
    }
    clearTimeout(copyPopupTimer);
    popup.classList.remove('hidden');
    void popup.offsetWidth;
    popup.classList.add('is-visible');

    copyPopupTimer = setTimeout(() => {
      popup.classList.remove('is-visible');
      setTimeout(() => {
        popup.classList.add('hidden');
        isSubmittingReview = false;
        if (onDone) onDone();
      }, 250);
    }, 3000);
  }

  async function handleCTA() {
    if (isSubmittingReview) return;

    // If a negative option is selected, route to WhatsApp when "Review Us" is clicked
    if (selectedNegativeTags.size > 0) {
      handleWhatsAppFeedback();
      return;
    }

    isSubmittingReview = true;

    const generated = buildReviewText();
    const fallbackText = selectedRating > 0
      ? `Rated ${selectedRating}/5 stars at ${customerConfig.n}.`
      : `Visited ${customerConfig.n}.`;
    const textToCopy = generated || fallbackText;
    const googleUrl = getGoogleReviewUrl(customerConfig);

    const copied = await copyToClipboard(textToCopy);
    if (!copied) {
      isSubmittingReview = false;
      showToast('Could not copy review to clipboard. Please try again.', true);
      return;
    }

    recordFeedbackSubmission('google');
    trackEvent('feedback_submitted', { channel: 'google', rating: selectedRating });
    trackEvent('google_click', { rating: selectedRating });

    showCopySuccessPopup(() => {
      const win = window.open(googleUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        window.location.href = googleUrl;
        return;
      }
      showStep('success');
      $('#success-subcopy').textContent = `Your review has been copied. Paste it on Google to help future visitors of ${customerConfig.n}.`;
    });
  }
  function showStep(step) {
    const customerView = $('#customer-view');
    const step1 = $('#step-1-view');
    const success = $('#success-screen-view');

    if (step === 'idle') {
      if (customerView) customerView.classList.add('is-idle');
      step1.classList.add('hidden');
      step1.style.display = 'none';
      success.classList.add('hidden');
      success.style.display = 'none';
    } else if (step === 'step-1') {
      if (customerView) customerView.classList.remove('is-idle');
      step1.classList.remove('hidden');
      step1.style.display = 'flex';
      success.classList.add('hidden');
      success.style.display = 'none';
    } else if (step === 'success') {
      if (customerView) customerView.classList.remove('is-idle');
      step1.classList.add('hidden');
      step1.style.display = 'none';
      success.classList.remove('hidden');
      success.style.display = 'flex';
    }
  }


  // ══════════════════════════════════════════════════════════════
  // ADMIN VIEW
  // ══════════════════════════════════════════════════════════════
  const RECENT_STORAGE_KEY = 'smart_review_recent_businesses_v1';
  const MAX_RECENT_BUSINESSES = 12;
  let adminState = null;

  function loadRecentBusinesses() {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecentBusinesses(list) {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      // If storage quota is tight (e.g. embedded data URLs), trim oldest entries and retry
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(list.slice(0, 5)));
      } catch (err) { /* ignore storage unavailable */ }
    }
  }

  function addToRecentBusinesses(cfg) {
    const name = (cfg && cfg.n ? cfg.n : '').trim();
    if (!name) return;
    const entry = JSON.parse(JSON.stringify(cfg));
    entry.n = name;
    const key = name.toLowerCase();
    const list = loadRecentBusinesses().filter(item => (item.n || '').trim().toLowerCase() !== key);
    list.unshift(entry);
    saveRecentBusinesses(list.slice(0, MAX_RECENT_BUSINESSES));
  }

  function removeRecentBusiness(index) {
    const list = loadRecentBusinesses();
    if (index >= 0 && index < list.length) {
      list.splice(index, 1);
      saveRecentBusinesses(list);
    }
  }

  function hideRecentDropdown() {
    const dropdown = $('#recent-businesses-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
  }

  function renderRecentDropdown(filterText) {
    const dropdown = $('#recent-businesses-dropdown');
    if (!dropdown) return;

    const all = loadRecentBusinesses();
    if (all.length === 0) {
      dropdown.classList.add('hidden');
      return;
    }

    const query = (filterText || '').trim().toLowerCase();
    const matches = all
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (!query) return true;
        const nameMatch = (item.n || '').toLowerCase().includes(query);
        const addrMatch = (item.a || '').toLowerCase().includes(query);
        return nameMatch || addrMatch;
      });

    if (matches.length === 0) {
      dropdown.classList.add('hidden');
      return;
    }

    dropdown.innerHTML =
      `<div class="recent-dropdown-header">Recent Businesses</div>` +
      matches.map(({ item, idx }) => `
        <div class="recent-item" role="option" data-recent-idx="${idx}">
          <button type="button" class="recent-item-main" data-recent-idx="${idx}">
            <span class="recent-item-name">${escapeHtml(item.n || '')}</span>
            ${item.a ? `<span class="recent-item-meta">${escapeHtml(item.a)}</span>` : ''}
          </button>
          <button type="button" class="recent-item-delete" data-delete-idx="${idx}" aria-label="Remove ${escapeAttr(item.n || 'business')}" title="Remove">&times;</button>
        </div>
      `).join('');

    dropdown.querySelectorAll('.recent-item-main').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.recentIdx, 10);
        const saved = loadRecentBusinesses()[idx];
        if (!saved) return;

        const base = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        adminState = Object.assign(base, JSON.parse(JSON.stringify(saved)));
        adminState.t = Object.assign({}, DEFAULT_CONFIG.t, saved.t || {});

        $$('.preset-btn').forEach(b => b.classList.remove('is-active'));
        populateAdminForm();
        if (adminState.l && adminState.l.startsWith('data:') && $('#logo-upload-status')) {
          $('#logo-upload-status').textContent = '✓ Saved logo loaded';
        }
        if (adminState.ci && adminState.ci.startsWith('data:') && $('#cover-upload-status')) {
          $('#cover-upload-status').textContent = '✓ Saved cover photo loaded';
        }
        renderAdminTags();
        updateAdminPreview();
        hideRecentDropdown();
        showToast(`Loaded "${adminState.n}"`);
      });
    });

    dropdown.querySelectorAll('.recent-item-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.deleteIdx, 10);
        removeRecentBusiness(idx);
        renderRecentDropdown(filterText);
      });
    });

    dropdown.classList.remove('hidden');
  }

  function initAdmin() {
    const params = new URLSearchParams(location.search);
    const hasParams = params.has('n') || params.has('cat') || params.has('k') || params.has('g') || params.has('m') || params.has('w') || params.has('c');
    adminState = hasParams ? loadConfig() : JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    document.title = 'Business Theme & Settings — Admin';

    renderPresetButtons();
    populateAdminForm();
    renderAdminTags();
    updateAdminPreview();
    bindAdminEvents();
  }

  function renderPresetButtons() {
    const labels = {
      restaurant: 'Restaurant & Cafe',
      cafe: 'Cafe / Bakery',
      gym: 'Gym / Fitness',
      salon: 'Salon / Spa'
    };
    const container = $('#preset-buttons');
    container.innerHTML = Object.keys(PRESETS).map(key =>
      `<button type="button" class="preset-btn${key === (adminState.cat || 'restaurant') ? ' is-active' : ''}" data-preset="${key}">${labels[key] || key}</button>`
    ).join('');

    container.querySelectorAll('.preset-btn').forEach(btn => {
      btn.onclick = () => {
        container.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        adminState = JSON.parse(JSON.stringify(PRESETS[btn.dataset.preset]));
        populateAdminForm();
        renderAdminTags();
        updateAdminPreview();
      };
    });
  }

  function applyCategoryTags(category) {
    adminState.cat = category;
    if (category !== 'custom' && PRESETS[category]) {
      adminState.pt = JSON.parse(JSON.stringify(PRESETS[category].pt));
      adminState.nt = JSON.parse(JSON.stringify(PRESETS[category].nt));
      renderAdminTags();
      updateAdminPreview();
    }
    $$('.preset-btn').forEach(b => {
      b.classList.toggle('is-active', b.dataset.preset === category);
    });
  }

  function populateAdminForm() {
    const s = adminState;
    if ($('#admin-category')) $('#admin-category').value = s.cat || 'restaurant';
    $('#admin-name').value = s.n;
    $('#admin-address').value = s.a;
    $('#admin-google-url').value = s.g;
    $('#admin-whatsapp').value = s.w || '';
    $('#admin-logo-url').value = s.l && !s.l.startsWith('data:') && !s.l.startsWith('./assets/') ? s.l : '';
    $('#admin-cover-url').value = s.ci && !s.ci.startsWith('data:') && !s.ci.startsWith('./assets/') ? s.ci : '';
    if ($('#logo-upload-status')) $('#logo-upload-status').textContent = '';
    if ($('#cover-upload-status')) $('#cover-upload-status').textContent = '';
    $('#admin-color-primary').value = s.t.p;
    $('#admin-color-secondary').value = s.t.s;
    $('#admin-color-background').value = s.t.b;
    $('#admin-color-button').value = s.t.bt;
    $('#admin-hex-primary').textContent = s.t.p;
    $('#admin-hex-secondary').textContent = s.t.s;
    $('#admin-hex-background').textContent = s.t.b;
    $('#admin-hex-button').textContent = s.t.bt;
    if ($('#admin-threshold')) $('#admin-threshold').value = String(s.th);
    updateWhatsAppStatusHint();
  }

  function updateWhatsAppStatusHint() {
    const hintEl = $('#admin-wa-status');
    if (!hintEl) return;
    const raw = ($('#admin-whatsapp') ? $('#admin-whatsapp').value : '').trim();
    const clean = normalizeWhatsApp(raw);
    if (clean && clean.length >= 10) {
      hintEl.textContent = `✓ Negative feedback routes to: https://wa.me/${clean}`;
      hintEl.classList.add('is-valid');
      hintEl.classList.remove('is-warn');
    } else if (raw) {
      hintEl.textContent = '⚠ Enter at least 10 digits (10-digit Indian numbers auto-prepend 91).';
      hintEl.classList.remove('is-valid');
      hintEl.classList.add('is-warn');
    } else {
      hintEl.textContent = 'Enter a 10-digit or country-code number for direct negative feedback routing.';
      hintEl.classList.remove('is-valid', 'is-warn');
    }
  }

  function renderAdminTags() {
    const posContainer = $('#admin-positive-tags');
    const negContainer = $('#admin-negative-tags');
    if (!posContainer || !negContainer) return;

    posContainer.innerHTML = (adminState.pt || []).map((tag, i) =>
      `<button type="button" class="tag-chip tag-chip-positive" data-idx="${i}">
        <span class="material-symbols-outlined" aria-hidden="true">${tag.i}</span>
        ${escapeHtml(tag.l)}
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>`
    ).join('');

    negContainer.innerHTML = (adminState.nt || []).map((tag, i) =>
      `<button type="button" class="tag-chip tag-chip-negative" data-idx="${i}">
        <span class="material-symbols-outlined" aria-hidden="true">${tag.i}</span>
        ${escapeHtml(tag.l)}
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>`
    ).join('');

    posContainer.querySelectorAll('.tag-chip').forEach(btn => {
      btn.onclick = () => {
        adminState.pt.splice(parseInt(btn.dataset.idx, 10), 1);
        adminState.cat = 'custom';
        if ($('#admin-category')) $('#admin-category').value = 'custom';
        renderAdminTags();
        updateAdminPreview();
      };
    });
    negContainer.querySelectorAll('.tag-chip').forEach(btn => {
      btn.onclick = () => {
        adminState.nt.splice(parseInt(btn.dataset.idx, 10), 1);
        adminState.cat = 'custom';
        if ($('#admin-category')) $('#admin-category').value = 'custom';
        renderAdminTags();
        updateAdminPreview();
      };
    });
  }

  function updateAdminPreview() {
    const s = adminState;

    $('#preview-name').textContent = s.n;
    $('#preview-address').textContent = s.a;
    $('#preview-logo-fallback').textContent = (s.n || 'B').charAt(0).toUpperCase();

    const shell = $('#preview-shell');
    shell.style.backgroundColor = s.t.b;
    $('#preview-cover-fallback').style.backgroundColor = s.t.p;
    const logoWrap = $('#preview-logo-wrap');
    logoWrap.style.backgroundColor = s.t.p;
    logoWrap.style.borderColor = s.t.s;
    logoWrap.style.color = s.t.s;
    $('#preview-cta-btn').style.backgroundColor = s.t.bt;

    // Cover image
    const coverImg = $('#preview-cover-img');
    const coverFb = $('#preview-cover-fallback');
    if (s.ci && looksLikeImageUrl(s.ci)) {
      coverImg.onerror = () => {
        coverImg.classList.add('hidden');
        coverFb.style.display = '';
      };
      coverImg.src = s.ci;
      coverImg.classList.remove('hidden');
      coverFb.style.display = 'none';
    } else {
      coverImg.classList.add('hidden');
      coverFb.style.display = '';
    }

    // Logo image
    const logoImg = $('#preview-logo-img');
    const logoFb = $('#preview-logo-fallback');
    if (s.l && looksLikeImageUrl(s.l)) {
      logoImg.onerror = () => {
        logoImg.classList.add('hidden');
        logoFb.classList.remove('hidden');
      };
      logoImg.src = s.l;
      logoImg.classList.remove('hidden');
      logoFb.classList.add('hidden');
    } else {
      logoImg.classList.add('hidden');
      logoFb.classList.remove('hidden');
    }

    const previewHighlights = $('#preview-highlights');
    if (previewHighlights) {
      const posSample = (s.pt || []).slice(0, 2);
      const negSample = (s.nt || []).slice(0, 2);
      previewHighlights.innerHTML =
        posSample.map(tag => `<div class="preview-tag preview-tag-positive">${escapeHtml(tag.l)}</div>`).join('') +
        negSample.map(tag => `<div class="preview-tag preview-tag-negative">${escapeHtml(tag.l)}</div>`).join('');
    }
  }

  function bindAdminEvents() {
    const textFields = [
      { el: '#admin-name', key: 'n' },
      { el: '#admin-address', key: 'a' },
      { el: '#admin-google-url', key: 'g' },
      { el: '#admin-whatsapp', key: 'w' },
      { el: '#admin-logo-url', key: 'l' },
      { el: '#admin-cover-url', key: 'ci' }
    ];
    textFields.forEach(({ el, key }) => {
      $(el).addEventListener('input', () => {
        adminState[key] = $(el).value.trim();
        if (key === 'l' && $('#logo-upload-status')) $('#logo-upload-status').textContent = '';
        if (key === 'ci' && $('#cover-upload-status')) $('#cover-upload-status').textContent = '';
        if (key === 'n') renderRecentDropdown($(el).value);
        if (key === 'w') updateWhatsAppStatusHint();
        updateAdminPreview();
      });
    });

    // Lock Admin button
    const lockBtn = $('#lock-admin-btn');
    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (e) { /* ignore */ }
        route();
        showToast('Admin panel locked.');
      });
    }

    // Recent Businesses dropdown triggers
    const adminNameEl = $('#admin-name');
    const recentWrap = $('#recent-autocomplete-wrap');
    if (adminNameEl) {
      adminNameEl.addEventListener('focus', () => renderRecentDropdown(''));
      adminNameEl.addEventListener('click', () => renderRecentDropdown(''));
      adminNameEl.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') hideRecentDropdown();
      });
    }
    document.addEventListener('click', (e) => {
      if (recentWrap && !recentWrap.contains(e.target)) {
        hideRecentDropdown();
      }
    });

    let activeUploads = 0;

    async function uploadPhotoToImgBB(file, maxWidth, statusEl, urlInputEl, stateKey) {
      const genBtn = $('#generate-link-btn');
      activeUploads++;
      if (genBtn) genBtn.disabled = true;
      if (statusEl) {
        statusEl.classList.add('upload-status-loading');
        statusEl.innerHTML = '<span class="upload-spinner" aria-hidden="true"></span> Uploading photo...';
      }

      try {
        const dataUrl = await compressImageFile(file, maxWidth, 0);
        // Update live preview immediately while/before uploading
        adminState[stateKey] = dataUrl;
        updateAdminPreview();

        if (!IMGBB_API_KEY || IMGBB_API_KEY === 'YOUR_IMGBB_API_KEY_HERE') {
          if (statusEl) statusEl.textContent = 'Preview only — add your ImgBB API key in app.js to host for QR';
          showToast('Add your ImgBB API key in app.js', true);
          return;
        }

        const rawBase64 = dataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        const formData = new FormData();
        formData.append('image', rawBase64);

        const resp = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`, {
          method: 'POST',
          body: formData
        });
        if (!resp.ok) throw new Error('Upload failed');
        const result = await resp.json();
        if (!result || !result.success || !result.data || !result.data.url) {
          throw new Error('Invalid upload response');
        }

        const hostedUrl = result.data.url;
        adminState[stateKey] = hostedUrl;
        if (urlInputEl) urlInputEl.value = hostedUrl;
        if (statusEl) statusEl.textContent = '✓ Hosted & ready for QR';
        updateAdminPreview();
        showToast('Photo uploaded!');
      } catch (err) {
        console.error('ImgBB upload error:', err);
        if (statusEl) statusEl.textContent = 'Upload failed — try again or paste an image URL';
        showToast('Upload failed, try again or paste an image URL', true);
      } finally {
        if (statusEl) statusEl.classList.remove('upload-status-loading');
        activeUploads = Math.max(0, activeUploads - 1);
        if (genBtn && activeUploads === 0) genBtn.disabled = false;
      }
    }

    // Direct Logo Photo Upload (auto-hosted via ImgBB)
    const logoFileEl = $('#admin-logo-file');
    if (logoFileEl) {
      logoFileEl.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        uploadPhotoToImgBB(file, 500, $('#logo-upload-status'), $('#admin-logo-url'), 'l');
      });
    }

    // Direct Cover Photo Upload (auto-hosted via ImgBB)
    const coverFileEl = $('#admin-cover-file');
    if (coverFileEl) {
      coverFileEl.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        uploadPhotoToImgBB(file, 2048, $('#cover-upload-status'), $('#admin-cover-url'), 'ci');
      });
    }

    // Colors
    ['primary', 'secondary', 'background', 'button'].forEach(name => {
      const shortKey = { primary: 'p', secondary: 's', background: 'b', button: 'bt' }[name];
      const colorEl = $(`#admin-color-${name}`);
      const hexEl = $(`#admin-hex-${name}`);
      colorEl.addEventListener('input', () => {
        adminState.t[shortKey] = colorEl.value;
        hexEl.textContent = colorEl.value;
        updateAdminPreview();
      });
    });

    // Category dropdown
    const categoryEl = $('#admin-category');
    if (categoryEl) {
      categoryEl.addEventListener('change', () => {
        applyCategoryTags(categoryEl.value);
      });
    }

    // Threshold
    if ($('#admin-threshold')) {
      $('#admin-threshold').addEventListener('change', () => {
        adminState.th = parseInt($('#admin-threshold').value, 10);
      });
    }

    // Add positive tag
    if ($('#add-positive-form')) {
      $('#add-positive-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#new-positive-input');
        const val = input.value.trim();
        if (!val) return;
        adminState.pt.push({ l: val, i: 'star' });
        adminState.cat = 'custom';
        if (categoryEl) categoryEl.value = 'custom';
        input.value = '';
        renderAdminTags();
        updateAdminPreview();
      });
    }

    // Add negative tag
    if ($('#add-negative-form')) {
      $('#add-negative-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#new-negative-input');
        const val = input.value.trim();
        if (!val) return;
        adminState.nt.push({ l: val, i: 'report' });
        adminState.cat = 'custom';
        if (categoryEl) categoryEl.value = 'custom';
        input.value = '';
        renderAdminTags();
        updateAdminPreview();
      });
    }

    // Generate Link & QR
    $('#generate-link-btn').addEventListener('click', generateLink);

    // Live Preview in new tab (synchronous inside click handler to avoid popup blockers)
    const livePreviewBtn = $('#live-preview-btn');
    if (livePreviewBtn) {
      livePreviewBtn.addEventListener('click', () => {
        const name = (adminState.n || '').trim();
        if (!name) {
          console.warn('Live Preview: Business Name is missing.');
          showToast('Please enter a Business Name first.', true);
          if ($('#admin-name')) $('#admin-name').focus();
          return;
        }
        if (!(adminState.g || '').trim()) {
          console.warn('Live Preview: Google Review / Maps URL is empty; positive flow will use Google Search fallback.');
        }
        if (!(adminState.w || '').trim()) {
          console.warn('Live Preview: WhatsApp number is empty; negative flow will not redirect to WhatsApp.');
        }
        const previewUrl = buildShareableUrl(adminState);
        window.open(previewUrl, '_blank', 'noopener,noreferrer');
      });
    }

    // Copy URL
    $('#copy-url-btn').addEventListener('click', async () => {
      const url = $('#generated-url').value;
      const copied = await copyToClipboard(url);
      const btn = $('#copy-url-btn');
      if (copied) {
        showToast('Shareable link copied!');
        btn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">check</span> Copied!';
        setTimeout(() => {
          btn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy';
        }, 2000);
      }
    });

    // Download QR (High-Res 1024x1024 PNG)
    $('#download-qr-btn').addEventListener('click', async () => {
      const canvas = $('#qr-canvas');
      const fallbackImg = $('#qr-fallback-img');
      const filename = `${(adminState.n || 'REVSTIQ').replace(/[^a-zA-Z0-9]/g, '_')}_QR.png`;

      const triggerDownload = (href, revoke) => {
        const link = document.createElement('a');
        link.download = filename;
        link.href = href;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (revoke) setTimeout(() => URL.revokeObjectURL(href), 1500);
        showToast('High-res QR code downloaded as PNG!');
      };

      // Case 1: Rendered via API fallback <img>
      if (fallbackImg && !fallbackImg.classList.contains('hidden') && fallbackImg.src) {
        try {
          const resp = await fetch(fallbackImg.src);
          if (!resp.ok) throw new Error('Fetch failed');
          const blob = await resp.blob();
          triggerDownload(URL.createObjectURL(blob), true);
        } catch (err) {
          window.open(fallbackImg.src, '_blank', 'noopener,noreferrer');
          showToast('Opened QR image in a new tab.');
        }
        return;
      }

      // Case 2: Generate crisp 1024x1024 high-res PNG directly
      const urlToEncode = ($('#generated-url') && $('#generated-url').value) || buildShareableUrl(adminState);
      const exportCanvas = document.createElement('canvas');
      const rendered = await renderPremiumQR(exportCanvas, urlToEncode, {
        size: 1024,
        colorDark: (adminState.t && adminState.t.p) || '#123C33'
      });
      const sourceCanvas = rendered ? exportCanvas : canvas;

      if (!sourceCanvas || sourceCanvas.width === 0) {
        showToast('Generate a QR code first.', true);
        return;
      }

      try {
        if (sourceCanvas.toBlob) {
          sourceCanvas.toBlob((blob) => {
            if (blob) {
              triggerDownload(URL.createObjectURL(blob), true);
            } else {
              triggerDownload(sourceCanvas.toDataURL('image/png'), false);
            }
          }, 'image/png');
        } else {
          triggerDownload(sourceCanvas.toDataURL('image/png'), false);
        }
      } catch (err) {
        console.error('QR download error:', err);
        showToast('Could not download QR code.', true);
      }
    });
  }

  let cachedRevstiqLogo = null;
  let cachedRevstiqLogoDataUrl = null;

  function loadRevstiqLogo() {
    if (cachedRevstiqLogo && cachedRevstiqLogo.complete && cachedRevstiqLogo.naturalWidth > 0) {
      return Promise.resolve(cachedRevstiqLogo);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        cachedRevstiqLogo = img;
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          cachedRevstiqLogoDataUrl = c.toDataURL('image/jpeg', 0.94);
        } catch (e) { /* ignore */ }
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = './assets/revstiq-logo.jpg';
    });
  }

  function createQrMatrix(url) {
    if (typeof QRCode === 'undefined' || typeof QRCode.toCanvas === 'function') return null;
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
    document.body.appendChild(host);
    try {
      const qr = new QRCode(host, {
        text: url,
        width: 256,
        height: 256,
        colorDark: '#123C33',
        colorLight: '#FFFFFF',
        correctLevel: (QRCode.CorrectLevel && QRCode.CorrectLevel.H) || 2
      });
      if (qr && qr._oQRCode && typeof qr._oQRCode.getModuleCount === 'function') {
        return qr._oQRCode;
      }
      return null;
    } catch (e) {
      console.error('QR matrix error:', e);
      return null;
    } finally {
      if (host.parentNode) host.parentNode.removeChild(host);
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  async function renderPremiumQR(canvas, url, opts) {
    if (!canvas || !url) return false;
    const options = opts || {};
    const size = options.size || 512;
    const colorDark = options.colorDark || '#123C33';
    const quietModules = 4; // Standard 4-module quiet zone for fast scanning

    const matrix = createQrMatrix(url);
    if (!matrix) return false;

    const count = matrix.getModuleCount();
    const totalModules = count + quietModules * 2;
    const modPx = Math.floor(size / totalModules);
    const actualSize = modPx * totalModules;

    canvas.width = actualSize;
    canvas.height = actualSize;
    if (options.displaySize) {
      canvas.style.width = options.displaySize + 'px';
      canvas.style.height = options.displaySize + 'px';
    }

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, actualSize, actualSize);

    // Center white badge occupies <= 20% of QR width (safe inside Level H 30% recovery)
    const qrPixelSpan = count * modPx;
    const origin = quietModules * modPx;
    const badgeW = Math.round(qrPixelSpan * 0.21);
    const badgeH = Math.round(badgeW * 0.68);
    const badgeX = Math.round((actualSize - badgeW) / 2);
    const badgeY = Math.round((actualSize - badgeH) / 2);

    ctx.fillStyle = colorDark;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!matrix.isDark(r, c)) continue;
        const x = origin + c * modPx;
        const y = origin + r * modPx;
        // Skip modules covered by the center white quiet-zone badge
        if (
          x + modPx > badgeX &&
          x < badgeX + badgeW &&
          y + modPx > badgeY &&
          y < badgeY + badgeH
        ) {
          continue;
        }
        ctx.fillRect(x, y, modPx, modPx);
      }
    }

    // Crisp pure white padding around centered REVSTIQ logo
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, Math.round(badgeH * 0.16));
    ctx.fill();

    const logoImg = await loadRevstiqLogo();
    if (logoImg) {
      const pad = Math.max(4, Math.round(badgeW * 0.08));
      const innerW = badgeW - pad * 2;
      const innerH = badgeH - pad * 2;
      const innerX = badgeX + pad;
      const innerY = badgeY + pad;

      // Dark container frame matching uploaded REVSTIQ logo without distortion
      ctx.fillStyle = '#080909';
      drawRoundedRect(ctx, innerX, innerY, innerW, innerH, Math.round(innerH * 0.14));
      ctx.fill();

      ctx.save();
      drawRoundedRect(ctx, innerX, innerY, innerW, innerH, Math.round(innerH * 0.14));
      ctx.clip();

      const imgAspect = logoImg.naturalWidth / logoImg.naturalHeight;
      const boxAspect = innerW / innerH;
      let drawW = innerW;
      let drawH = innerH;
      if (imgAspect > boxAspect) {
        drawH = innerW / imgAspect;
      } else {
        drawW = innerH * imgAspect;
      }
      const drawX = innerX + (innerW - drawW) / 2;
      const drawY = innerY + (innerH - drawH) / 2;
      ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }
    return true;
  }

  async function buildQrSvg(url, opts) {
    const options = opts || {};
    const size = 1024;
    const colorDark = options.colorDark || '#123C33';
    const quietModules = 4;

    const matrix = createQrMatrix(url);
    if (!matrix) return null;

    await loadRevstiqLogo();
    const count = matrix.getModuleCount();
    const totalModules = count + quietModules * 2;
    const modPx = Math.floor(size / totalModules);
    const actualSize = modPx * totalModules;
    const qrPixelSpan = count * modPx;
    const origin = quietModules * modPx;

    const badgeW = Math.round(qrPixelSpan * 0.21);
    const badgeH = Math.round(badgeW * 0.68);
    const badgeX = Math.round((actualSize - badgeW) / 2);
    const badgeY = Math.round((actualSize - badgeH) / 2);
    const badgeR = Math.round(badgeH * 0.16);

    const pad = Math.max(4, Math.round(badgeW * 0.08));
    const innerW = badgeW - pad * 2;
    const innerH = badgeH - pad * 2;
    const innerX = badgeX + pad;
    const innerY = badgeY + pad;
    const innerR = Math.round(innerH * 0.14);

    const rects = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!matrix.isDark(r, c)) continue;
        const x = origin + c * modPx;
        const y = origin + r * modPx;
        if (x + modPx > badgeX && x < badgeX + badgeW && y + modPx > badgeY && y < badgeY + badgeH) {
          continue;
        }
        rects.push(`<rect x="${x}" y="${y}" width="${modPx}" height="${modPx}"/>`);
      }
    }

    const logoLayer = cachedRevstiqLogoDataUrl
      ? `<rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="${innerR}" fill="#080909"/>
         <image href="${cachedRevstiqLogoDataUrl}" x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" preserveAspectRatio="xMidYMid meet"/>`
      : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${actualSize}" height="${actualSize}" viewBox="0 0 ${actualSize} ${actualSize}" shape-rendering="crispEdges">
  <rect width="${actualSize}" height="${actualSize}" fill="#FFFFFF"/>
  <g fill="${colorDark}">
    ${rects.join('')}
  </g>
  <rect x="${badgeX}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="${badgeR}" fill="#FFFFFF"/>
  ${logoLayer}
</svg>`;
  }

  function renderQrApiFallback(cleanUrl, canvas, fallbackImg) {
    const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&ecc=H&margin=4&data=${encodeURIComponent(cleanUrl)}`;
    canvas.classList.add('hidden');
    fallbackImg.onload = () => {
      fallbackImg.classList.remove('hidden');
      showToast('Client link & QR code generated!');
    };
    fallbackImg.onerror = () => {
      fallbackImg.classList.add('hidden');
      canvas.classList.remove('hidden');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#F7F2E7';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#BA1A1A';
      ctx.font = '13px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Unable to render QR.', 128, 120);
      ctx.fillText('Copy the URL above.', 128, 142);
      showToast('Link generated! QR service unavailable.', true);
    };
    fallbackImg.src = apiUrl;
  }

  function tagsMatchPreset(cfg, presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) return false;
    const posA = (cfg.pt || []).map(t => t.l).join('|');
    const posB = (preset.pt || []).map(t => t.l).join('|');
    const negA = (cfg.nt || []).map(t => t.l).join('|');
    const negB = (preset.nt || []).map(t => t.l).join('|');
    return posA === posB && negA === negB;
  }

  function buildShareableUrl(cfg) {
    const base = location.href.split('#')[0].split('?')[0];
    const params = new URLSearchParams();

    const cat = cfg.cat || 'restaurant';
    params.set('cat', cat);

    const name = (cfg.n || '').trim();
    const addr = (cfg.a || '').trim();
    const maps = (cfg.g || '').trim();
    const waDigits = (cfg.w || '').replace(/[^0-9]/g, '');

    if (name) params.set('n', name);
    if (addr) params.set('a', addr);
    if (maps) params.set('g', maps);
    if (waDigits) params.set('w', waDigits);

    // Never put Base64 data:image/... into the URL; only include short external https:// URLs
    const logo = (cfg.l || '').trim();
    if (logo && /^https?:\/\//i.test(logo) && !logo.startsWith('data:') && looksLikeImageUrl(logo)) {
      params.set('l', logo);
    }
    const cover = (cfg.ci || '').trim();
    if (cover && /^https?:\/\//i.test(cover) && !cover.startsWith('data:') && looksLikeImageUrl(cover)) {
      params.set('ci', cover);
    }

    // Do NOT put default preset tags or default theme colors unless manually modified
    const refPreset = PRESETS[cat] || DEFAULT_CONFIG;
    if (cat === 'custom' || !PRESETS[cat] || !tagsMatchPreset(cfg, cat)) {
      const posList = (cfg.pt || []).map(t => t.l.trim()).filter(Boolean);
      const negList = (cfg.nt || []).map(t => t.l.trim()).filter(Boolean);
      if (posList.length > 0) params.set('pt', posList.join('|'));
      if (negList.length > 0) params.set('nt', negList.join('|'));
    }

    if (cfg.th && cfg.th !== 4) params.set('th', String(cfg.th));
    if (cfg.t) {
      if (cfg.t.p && cfg.t.p !== refPreset.t.p) params.set('tp', cfg.t.p);
      if (cfg.t.s && cfg.t.s !== refPreset.t.s) params.set('ts', cfg.t.s);
      if (cfg.t.b && cfg.t.b !== refPreset.t.b) params.set('tb', cfg.t.b);
      if (cfg.t.bt && cfg.t.bt !== refPreset.t.bt) params.set('tbt', cfg.t.bt);
    }

    return base + '?' + params.toString();
  }

  function generateLink() {
    addToRecentBusinesses(adminState);
    const cleanUrl = buildShareableUrl(adminState);

    $('#generated-url').value = cleanUrl;
    $('#generated-output').classList.remove('hidden');
    if ($('#link-meta-badge')) {
      $('#link-meta-badge').textContent = `✓ Compact URL (${cleanUrl.length} chars) · Ready to scan`;
    }

    const canvas = $('#qr-canvas');
    const fallbackImg = $('#qr-fallback-img');

    renderPremiumQR(canvas, cleanUrl, {
      size: 512,
      displaySize: 256,
      colorDark: (adminState.t && adminState.t.p) || '#123C33'
    }).then((ok) => {
      if (ok) {
        fallbackImg.classList.add('hidden');
        canvas.classList.remove('hidden');
        showToast('Client link & high-speed QR generated!');
      } else {
        renderQrApiFallback(cleanUrl, canvas, fallbackImg);
      }
    });
  }


  // ══════════════════════════════════════════════════════════════
  // HTML HELPERS
  // ══════════════════════════════════════════════════════════════
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  function escapeAttr(str) {
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }


  // ══════════════════════════════════════════════════════════════
  // ADMIN DASHBOARD BRIDGE API
  // ══════════════════════════════════════════════════════════════
  window.REVSTIQ_ADMIN_API = {
    getState: () => adminState,
    buildShareableUrl: (cfg, extraParams) => {
      const baseUrl = buildShareableUrl(cfg || adminState);
      if (!extraParams) return baseUrl;
      const u = new URL(baseUrl);
      Object.keys(extraParams).forEach(k => {
        if (extraParams[k]) u.searchParams.set(k, extraParams[k]);
      });
      return u.toString();
    },
    generateLink: () => generateLink(),
    copyToClipboard: (txt) => copyToClipboard(txt),
    showToast: (msg, err) => showToast(msg, err),
    getGoogleReviewUrl: (cfg) => getGoogleReviewUrl(cfg || adminState),
    normalizeWhatsApp: (num) => normalizeWhatsApp(num),
    getBusinessInitials: (name) => getBusinessInitials(name),
    getEvents: () => loadStoredArray(EVENTS_STORAGE_KEY),
    getFeedback: () => loadStoredArray(FEEDBACK_STORAGE_KEY),
    getVisits: (bizId) => {
      const all = loadStoredArray(VISITS_STORAGE_KEY);
      if (!bizId) return all;
      return all.filter(v => v.business_id === bizId);
    },
    getBusinessId: (cfg) => getBusinessId(cfg || adminState),
    getBackendConfig: () => getBackendConfig(),
    saveBackendConfig: (next) => {
      try {
        localStorage.setItem(BACKEND_OVERRIDE_KEY, JSON.stringify({
          supabaseUrl: (next.supabaseUrl || '').trim(),
          supabaseAnonKey: (next.supabaseAnonKey || '').trim(),
          tableName: (next.tableName || 'revstiq_visits').trim() || 'revstiq_visits'
        }));
        return true;
      } catch (e) { return false; }
    },
    fetchVisitsFromBackend: async (bizId) => {
      const backend = getBackendConfig();
      const localRows = loadStoredArray(VISITS_STORAGE_KEY).filter(v => !bizId || v.business_id === bizId);
      if (!backend || !backend.supabaseUrl || !backend.supabaseAnonKey) {
        return { ok: true, mode: 'local', rows: localRows };
      }
      const base = backend.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/' + (backend.tableName || 'revstiq_visits');
      const filter = bizId ? `&business_id=eq.${encodeURIComponent(bizId)}` : '';
      const url = `${base}?select=*&order=visited_at.desc&limit=500${filter}`;
      try {
        const resp = await fetch(url, {
          headers: {
            'apikey': backend.supabaseAnonKey,
            'Authorization': 'Bearer ' + backend.supabaseAnonKey
          }
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const remoteRows = await resp.json();
        return { ok: true, mode: 'supabase', rows: Array.isArray(remoteRows) ? remoteRows : [] };
      } catch (err) {
        return { ok: false, mode: 'local', rows: localRows, error: err.message || 'Database fetch failed' };
      }
    },
    renderPremiumQR: (canvas, url, opts) => renderPremiumQR(canvas, url, opts),
    buildQrSvg: (url, opts) => buildQrSvg(url, opts),
    clearLocalData: () => {
      try {
        localStorage.removeItem(EVENTS_STORAGE_KEY);
        localStorage.removeItem(FEEDBACK_STORAGE_KEY);
        localStorage.removeItem(VISITS_STORAGE_KEY);
      } catch (e) { /* ignore */ }
    },
    lockAdmin: () => {
      try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch (e) { /* ignore */ }
      route();
    },
    changePassword: (currentPass, newPass) => {
      if (currentPass !== getActiveAdminPass()) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (!newPass || newPass.length < 4) {
        return { ok: false, error: 'New password must be at least 4 characters.' };
      }
      try {
        localStorage.setItem(ADMIN_PASS_OVERRIDE_KEY, newPass);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: 'Unable to save password in browser storage.' };
      }
    }
  };

  // ══════════════════════════════════════════════════════════════
  // BOOT
  // ══════════════════════════════════════════════════════════════
  document.addEventListener('DOMContentLoaded', route);

})();