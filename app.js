/* ═══════════════════════════════════════════════════════════════
   Smart Review — app.js
   Static web app: no backend, GitHub Pages compatible.
   Config encoded in URL query param ?c=<base64>
   Admin at #myadmin
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── Default Demo Config ──
  const DEFAULT_CONFIG = {
    n: 'Bistro Meridian',
    a: '412 Oakridge Ave · Portland',
    g: '',
    w: '',
    l: '',
    ci: '',
    t: { p: '#123C33', s: '#C8A24E', b: '#FAF6EE', bt: '#123C33' },
    th: 4,
    pt: [
      { l: 'Delicious Food', i: 'restaurant' },
      { l: 'Friendly Staff', i: 'person' },
      { l: 'Great Ambience', i: 'deck' },
      { l: 'Quick Service', i: 'bolt' },
      { l: 'Clean Space', i: 'cleaning_services' },
      { l: 'Good Value', i: 'payments' }
    ],
    nt: [
      { l: 'Slow Service', i: 'schedule' },
      { l: 'Food Quality', i: 'restaurant' },
      { l: 'Staff Behaviour', i: 'person_off' },
      { l: 'Cleanliness', i: 'cleaning_services' },
      { l: 'Long Wait', i: 'hourglass_empty' },
      { l: 'Pricing', i: 'sell' }
    ]
  };

  // ── Preset Library ──
  const PRESETS = {
    restaurant: DEFAULT_CONFIG,
    gym: {
      n: 'Ironwood Athletic Club', a: '880 Cedar St · Seattle',
      g: '', w: '', l: '', ci: '',
      t: { p: '#1B3B36', s: '#C8A24E', b: '#FAF6EE', bt: '#1B3B36' },
      th: 4,
      pt: [
        { l: 'Modern Equipment', i: 'fitness_center' },
        { l: 'Helpful Coaches', i: 'person' },
        { l: 'Clean Locker Rooms', i: 'cleaning_services' },
        { l: 'Great Classes', i: 'groups' },
        { l: 'Open Floor Space', i: 'space_dashboard' },
        { l: 'Good Value', i: 'payments' }
      ],
      nt: [
        { l: 'Too Crowded', i: 'group' },
        { l: 'Equipment Issue', i: 'build' },
        { l: 'Cleanliness', i: 'cleaning_services' },
        { l: 'Staff Behaviour', i: 'person_off' },
        { l: 'Room Temperature', i: 'thermostat' },
        { l: 'Pricing', i: 'sell' }
      ]
    },
    hotel: {
      n: 'The Alder House', a: '215 Harbor Way · Astoria',
      g: '', w: '', l: '', ci: '',
      t: { p: '#123C33', s: '#C8A24E', b: '#FAF6EE', bt: '#123C33' },
      th: 4,
      pt: [
        { l: 'Comfortable Room', i: 'bed' },
        { l: 'Warm Hospitality', i: 'concierge' },
        { l: 'Quiet & Restful', i: 'nights_stay' },
        { l: 'Smooth Check-In', i: 'key' }
      ],
      nt: [
        { l: 'Room Condition', i: 'bed' },
        { l: 'Noise Level', i: 'volume_up' },
        { l: 'Cleanliness', i: 'cleaning_services' },
        { l: 'Check-In Delay', i: 'schedule' }
      ]
    },
    salon: {
      n: 'Atelier Solis', a: '104 NW 11th Ave · Portland',
      g: '', w: '', l: '', ci: '',
      t: { p: '#223A36', s: '#C8A24E', b: '#FAF6EE', bt: '#223A36' },
      th: 4,
      pt: [
        { l: 'Skilled Stylist', i: 'content_cut' },
        { l: 'Great Consultation', i: 'forum' },
        { l: 'Relaxing Space', i: 'spa' },
        { l: 'Right On Time', i: 'schedule' }
      ],
      nt: [
        { l: 'Long Wait', i: 'hourglass_empty' },
        { l: 'Service Result', i: 'content_cut' },
        { l: 'Communication', i: 'chat_bubble_outline' },
        { l: 'Pricing', i: 'sell' }
      ]
    },
    cafe: {
      n: 'Marrow & Bean', a: '619 Hawthorne Blvd · Portland',
      g: '', w: '', l: '', ci: '',
      t: { p: '#123C33', s: '#C8A24E', b: '#FAF6EE', bt: '#123C33' },
      th: 4,
      pt: [
        { l: 'Great Coffee', i: 'local_cafe' },
        { l: 'Fresh Pastries', i: 'bakery_dining' },
        { l: 'Friendly Baristas', i: 'person' },
        { l: 'Cozy Atmosphere', i: 'deck' }
      ],
      nt: [
        { l: 'Slow Service', i: 'schedule' },
        { l: 'Drink Quality', i: 'local_cafe' },
        { l: 'Staff Behaviour', i: 'person_off' },
        { l: 'Cleanliness', i: 'cleaning_services' }
      ]
    }
  };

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
          let quality = 0.85;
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

  function route() {
    const view = getView();
    const customerView = $('#customer-view');
    const adminView = $('#admin-view');
    if (view === 'admin') {
      customerView.classList.add('hidden');
      adminView.classList.remove('hidden');
      if (!adminInitialized) {
        initAdmin();
        adminInitialized = true;
      }
      document.title = 'Business Theme & Settings — Admin';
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
  let highlightPage = 0;

  function loadConfig() {
    const params = new URLSearchParams(location.search);
    const encoded = params.get('c');
    if (encoded) {
      const decoded = decodeConfig(encoded);
      if (decoded) return decoded;
    }
    const demo = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    demo.ci = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80';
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
    const addressEl = $('#business-address');
    const addr = (cfg.a || '').trim();
    if (addr) {
      addressEl.textContent = addr;
      addressEl.classList.remove('hidden');
    } else {
      addressEl.textContent = '';
      addressEl.classList.add('hidden');
    }
    document.title = `Share Your Experience — ${cfg.n || 'Smart Review'}`;

    // Cover image
    const coverImg = $('#business-cover-img');
    const coverFallback = $('#cover-fallback');
    if (cfg.ci && looksLikeImageUrl(cfg.ci)) {
      coverImg.onerror = () => {
        coverImg.classList.add('hidden');
        coverFallback.classList.remove('hidden');
      };
      coverImg.src = cfg.ci;
      coverImg.classList.remove('hidden');
      coverFallback.classList.add('hidden');
    } else {
      coverImg.classList.add('hidden');
      coverFallback.classList.remove('hidden');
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
    logoWrap.style.backgroundColor = cfg.t.p;
    logoWrap.style.borderColor = cfg.t.s;
    logoWrap.style.color = cfg.t.s;

    selectedRating = 0;
    selectedPositiveTags.clear();
    selectedNegativeTags.clear();
    highlightPage = 0;

    renderStars();
    renderHighlights();
    updateCTA();
    showStep('step-1');

    $$('.star-btn').forEach(btn => {
      btn.onclick = () => {
        selectedRating = parseInt(btn.dataset.star, 10);
        renderStars();
        renderHighlights();
        updateCTA();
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

    $('#more-options-btn').onclick = () => {
      highlightPage++;
      renderHighlights();
    };

    $('#continue-btn').onclick = handleCTA;

    $('#done-reset-btn').onclick = () => {
      selectedRating = 0;
      selectedPositiveTags.clear();
      selectedNegativeTags.clear();
      highlightPage = 0;
      renderStars();
      renderHighlights();
      updateCTA();
      showStep('step-1');
      const nc = $('#note-container');
      nc.classList.add('hidden');
      nc.style.display = 'none';
      $('#review-note').value = '';
    };
  }

  function renderStars() {
    $$('.star-btn').forEach(btn => {
      const val = parseInt(btn.dataset.star, 10);
      btn.classList.toggle('is-active', val <= selectedRating);
      btn.setAttribute('aria-checked', val === selectedRating ? 'true' : 'false');
    });
    const label = $('#rating-label');
    if (selectedRating > 0) {
      label.textContent = `${selectedRating}.0 · ${RATING_LABELS[selectedRating]}`;
    } else {
      label.textContent = 'Tap a star';
    }
  }

  function renderHighlights() {
    const cfg = customerConfig;
    const posGrid = $('#positive-highlights-grid');
    const negGrid = $('#negative-highlights-grid');

    const allPos = cfg.pt || [];
    const pageSize = 4;
    const totalPages = Math.ceil(allPos.length / pageSize);
    const page = highlightPage % (totalPages || 1);
    const visiblePos = allPos.slice(page * pageSize, page * pageSize + pageSize);

    posGrid.innerHTML = visiblePos.map(tag => `
      <button type="button" class="option-card option-card-positive${selectedPositiveTags.has(tag.l) ? ' is-selected' : ''}" data-tag="${escapeAttr(tag.l)}">
        <span class="material-symbols-outlined card-icon" aria-hidden="true">${tag.i}</span>
        <span class="card-label">${escapeHtml(tag.l)}</span>
        <span class="sparkle-badge"><span class="material-symbols-outlined">auto_awesome</span></span>
      </button>
    `).join('');

    const allNeg = cfg.nt || [];
    const visibleNeg = allNeg.slice(0, 2);
    negGrid.innerHTML = visibleNeg.map(tag => `
      <button type="button" class="option-card option-card-negative${selectedNegativeTags.has(tag.l) ? ' is-selected' : ''}" data-tag="${escapeAttr(tag.l)}">
        <span class="material-symbols-outlined card-icon" aria-hidden="true">${tag.i}</span>
        <span class="card-label">${escapeHtml(tag.l)}</span>
      </button>
    `).join('');

    posGrid.querySelectorAll('.option-card-positive').forEach(btn => {
      btn.onclick = () => {
        const tag = btn.dataset.tag;
        if (selectedPositiveTags.has(tag)) selectedPositiveTags.delete(tag);
        else selectedPositiveTags.add(tag);
        btn.classList.toggle('is-selected', selectedPositiveTags.has(tag));
        updateCTA();
      };
    });

    negGrid.querySelectorAll('.option-card-negative').forEach(btn => {
      btn.onclick = () => {
        const tag = btn.dataset.tag;
        if (selectedNegativeTags.has(tag)) selectedNegativeTags.delete(tag);
        else selectedNegativeTags.add(tag);
        btn.classList.toggle('is-selected', selectedNegativeTags.has(tag));
        updateCTA();
      };
    });
  }

  function shouldRouteToWhatsApp() {
    const threshold = customerConfig.th || 4;
    if (selectedNegativeTags.size > 0) return true;
    if (selectedRating > 0 && selectedRating < threshold) return true;
    return false;
  }

  function updateCTA() {
    const btnLabel = $('#continue-btn-label');
    const btnIcon = $('#continue-btn-icon');
    const btn = $('#continue-btn');
    const helperText = $('#cta-helper-text');
    const flowStrip = $('#flow-micro-strip');
    const toggleWrapper = $('#toggle-note-wrapper');
    const noteContainer = $('#note-container');

    if (!shouldRouteToWhatsApp()) {
      btnLabel.textContent = 'Copy & Open Google Review';
      btnIcon.textContent = 'arrow_forward';
      btn.className = 'btn-primary btn-shimmer';
      helperText.textContent = 'Your review is written & copied automatically — just tap Paste on Google.';
      helperText.classList.remove('hidden');
      flowStrip.classList.remove('hidden');
      toggleWrapper.classList.remove('hidden');
    } else {
      btnLabel.textContent = 'Send Feedback to Management';
      btnIcon.textContent = 'send';
      btn.className = 'btn-primary btn-constructive';
      helperText.textContent = 'Your feedback will be sent directly to the business owner via WhatsApp.';
      helperText.classList.remove('hidden');
      flowStrip.classList.add('hidden');
      toggleWrapper.classList.add('hidden');
      noteContainer.classList.remove('hidden');
      noteContainer.style.display = 'flex';
    }
  }

  function buildReviewText() {
    const tags = [...selectedPositiveTags];
    const comment = ($('#review-note').value || '').trim();
    let parts = [];

    if (tags.length > 0) {
      parts.push('I really enjoyed the ' + tags.map(t => t.toLowerCase()).join(', ') + '.');
    }
    if (comment) parts.push(comment);
    if (parts.length === 0) parts.push('Great experience overall!');

    const starText = selectedRating > 0 ? ' ' + '⭐'.repeat(selectedRating) : '';
    return parts.join(' ') + starText;
  }

  function buildFeedbackMessage() {
    const cfg = customerConfig;
    const negTags = [...selectedNegativeTags];
    const posTags = [...selectedPositiveTags];
    const comment = ($('#review-note').value || '').trim();

    let lines = [];
    lines.push(`📋 Feedback for ${cfg.n}`);
    if (selectedRating > 0) lines.push(`⭐ Rating: ${selectedRating}/5`);
    if (negTags.length > 0) lines.push(`⚠️ Issues: ${negTags.join(', ')}`);
    if (posTags.length > 0) lines.push(`✅ Positives: ${posTags.join(', ')}`);
    if (comment) lines.push(`💬 Comment: ${comment}`);

    return lines.join('\n');
  }

  async function handleCTA() {
    const comment = ($('#review-note').value || '').trim();
    const hasAnyInput = selectedRating > 0 || selectedPositiveTags.size > 0 || selectedNegativeTags.size > 0 || comment.length > 0;
    if (!hasAnyInput) {
      $('#rating-label').textContent = 'Pick a tag or write a review!';
      $('#rating-label').style.color = '#BA1A1A';
      setTimeout(() => {
        $('#rating-label').style.color = '';
        renderStars();
      }, 2000);
      return;
    }

    if (!shouldRouteToWhatsApp()) {
      const reviewText = buildReviewText();
      const googleUrl = getGoogleReviewUrl(customerConfig);

      copyToClipboard(reviewText).then((copied) => {
        if (copied) {
          showToast('Review copied to clipboard!');
        }
      });

      $('#continue-btn-label').textContent = '✓ Copied! Opening Google...';
      const win = window.open(googleUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        window.location.href = googleUrl;
        return;
      }

      showStep('success');
      $('#success-subcopy').textContent = `Your review has been copied. Paste it on Google to help future visitors of ${customerConfig.n}.`;
    } else {
      const wa = normalizeWhatsApp(customerConfig.w);
      if (!wa) {
        showToast('Owner WhatsApp number is not configured.', true);
        showStep('success');
        $('#success-subcopy').textContent = `Your feedback has been noted. Thank you for helping ${customerConfig.n} improve.`;
        return;
      }
      const message = buildFeedbackMessage();
      const waUrl = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
      window.location.href = waUrl;
    }
  }
  function showStep(step) {
    const step1 = $('#step-1-view');
    const success = $('#success-screen-view');

    if (step === 'step-1') {
      step1.classList.remove('hidden');
      step1.style.display = 'flex';
      success.classList.add('hidden');
      success.style.display = 'none';
    } else if (step === 'success') {
      step1.classList.add('hidden');
      step1.style.display = 'none';
      success.classList.remove('hidden');
      success.style.display = 'flex';
    }
  }


  // ══════════════════════════════════════════════════════════════
  // ADMIN VIEW
  // ══════════════════════════════════════════════════════════════
  let adminState = null;

  function initAdmin() {
    const params = new URLSearchParams(location.search);
    const encoded = params.get('c');
    const decoded = encoded ? decodeConfig(encoded) : null;
    adminState = decoded ? decoded : JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    document.title = 'Business Theme & Settings — Admin';

    renderPresetButtons();
    populateAdminForm();
    renderAdminTags();
    updateAdminPreview();
    bindAdminEvents();
  }

  function renderPresetButtons() {
    const container = $('#preset-buttons');
    container.innerHTML = Object.keys(PRESETS).map(key =>
      `<button type="button" class="preset-btn${key === 'restaurant' ? ' is-active' : ''}" data-preset="${key}">${key.charAt(0).toUpperCase() + key.slice(1)}</button>`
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

  function populateAdminForm() {
    const s = adminState;
    $('#admin-name').value = s.n;
    $('#admin-address').value = s.a;
    $('#admin-google-url').value = s.g;
    $('#admin-whatsapp').value = s.w || '';
    $('#admin-logo-url').value = s.l && !s.l.startsWith('data:') ? s.l : '';
    $('#admin-cover-url').value = s.ci && !s.ci.startsWith('data:') ? s.ci : '';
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
    $('#admin-threshold').value = String(s.th);
  }

  function renderAdminTags() {
    const posContainer = $('#admin-positive-tags');
    const negContainer = $('#admin-negative-tags');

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
        renderAdminTags();
        updateAdminPreview();
      };
    });
    negContainer.querySelectorAll('.tag-chip').forEach(btn => {
      btn.onclick = () => {
        adminState.nt.splice(parseInt(btn.dataset.idx, 10), 1);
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
    const tags = (s.pt || []).slice(0, 4);
    previewHighlights.innerHTML = tags.map(tag =>
      `<div class="preview-tag preview-tag-positive">${escapeHtml(tag.l)}</div>`
    ).join('');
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
        updateAdminPreview();
      });
    });

    // Direct Logo Photo Upload
    const logoFileEl = $('#admin-logo-file');
    if (logoFileEl) {
      logoFileEl.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageFile(file, 200, 1400);
          adminState.l = dataUrl;
          $('#admin-logo-url').value = '';
          if ($('#logo-upload-status')) $('#logo-upload-status').textContent = '✓ Logo uploaded';
          showToast('Logo uploaded!');
          updateAdminPreview();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    // Direct Cover Photo Upload
    const coverFileEl = $('#admin-cover-file');
    if (coverFileEl) {
      coverFileEl.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageFile(file, 640, 2200);
          adminState.ci = dataUrl;
          $('#admin-cover-url').value = '';
          if ($('#cover-upload-status')) $('#cover-upload-status').textContent = '✓ Cover photo uploaded';
          showToast('Cover photo uploaded!');
          updateAdminPreview();
        } catch (err) {
          showToast(err.message, true);
        }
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

    // Threshold
    $('#admin-threshold').addEventListener('change', () => {
      adminState.th = parseInt($('#admin-threshold').value, 10);
    });

    // Add positive tag
    $('#add-positive-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#new-positive-input');
      const val = input.value.trim();
      if (!val) return;
      adminState.pt.push({ l: val, i: 'star' });
      input.value = '';
      renderAdminTags();
      updateAdminPreview();
    });

    // Add negative tag
    $('#add-negative-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#new-negative-input');
      const val = input.value.trim();
      if (!val) return;
      adminState.nt.push({ l: val, i: 'report' });
      input.value = '';
      renderAdminTags();
      updateAdminPreview();
    });

    // Generate Link & QR
    $('#generate-link-btn').addEventListener('click', generateLink);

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

    // Download QR
    $('#download-qr-btn').addEventListener('click', () => {
      const canvas = $('#qr-canvas');
      if (!canvas || canvas.width === 0) {
        showToast('Generate a QR code first.', true);
        return;
      }
      const filename = `${(adminState.n || 'SmartReview').replace(/[^a-zA-Z0-9]/g, '_')}_QR.png`;
      const triggerDownload = (href, revoke) => {
        const link = document.createElement('a');
        link.download = filename;
        link.href = href;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (revoke) setTimeout(() => URL.revokeObjectURL(href), 1500);
        showToast('QR code downloaded as PNG!');
      };

      try {
        if (canvas.toBlob) {
          canvas.toBlob((blob) => {
            if (blob) {
              triggerDownload(URL.createObjectURL(blob), true);
            } else {
              triggerDownload(canvas.toDataURL('image/png'), false);
            }
          }, 'image/png');
        } else {
          triggerDownload(canvas.toDataURL('image/png'), false);
        }
      } catch (err) {
        console.error('QR download error:', err);
        showToast('Could not download QR code.', true);
      }
    });
  }

  function generateLink() {
    const encoded = encodeConfig(adminState);
    // Works cleanly on file://, localhost, and GitHub Pages without trailing slash bugs
    const base = location.href.split('#')[0].split('?')[0];
    const cleanUrl = base + '?c=' + encodeURIComponent(encoded);

    $('#generated-url').value = cleanUrl;
    $('#generated-output').classList.remove('hidden');

    const canvas = $('#qr-canvas');
    if (typeof QRCode !== 'undefined') {
      QRCode.toCanvas(canvas, cleanUrl, {
        width: 256,
        margin: 2,
        errorCorrectionLevel: 'L',
        color: {
          dark: adminState.t.p || '#123C33',
          light: '#FFFFFF'
        }
      }, function (error) {
        if (error) {
          console.error('QR generation error:', error);
          canvas.width = 256;
          canvas.height = 256;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#F7F2E7';
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#BA1A1A';
          ctx.font = '13px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Link too long for QR.', 128, 115);
          ctx.fillText('Copy URL directly or use', 128, 136);
          ctx.fillText('an image URL for QR.', 128, 155);
          showToast('Link generated! Use an image URL for a smaller QR.', true);
        } else {
          showToast('Client link & QR code generated!');
        }
      });
    } else {
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#F7F2E7';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#1B1D1A';
      ctx.font = '14px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QR library loading...', 128, 128);
    }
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
  // BOOT
  // ══════════════════════════════════════════════════════════════
  document.addEventListener('DOMContentLoaded', route);

})();