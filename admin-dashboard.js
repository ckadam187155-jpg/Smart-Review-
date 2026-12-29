/* ═══════════════════════════════════════════════════════════════
   REVSTIQ — Admin Dashboard Module (admin-dashboard.js)
   Powers Overview, Feedback, Analytics, QR & NFC, and Settings.
   Preserves existing Business Studio inside the Customization tab.
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const SETTINGS_KEY = 'revstiq_admin_settings_v1';
  const QR_LOCATIONS_KEY = 'revstiq_qr_locations_v1';
  let activeTab = 'overview';
  let overviewRangeDays = 7;
  let feedbackFilters = { range: 'all', rating: 'all', sentiment: 'all', source: 'all', query: '' };
  let trafficFilters = { range: 'all', from: '', to: '', source: 'all', trendDays: 7 };
  let activeQrLocation = 'default';

  function api() {
    return window.REVSTIQ_ADMIN_API;
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function loadSettings() {
    const defaults = {
      email: '',
      phone: '',
      notifyNew: true,
      notifyDaily: false,
      notifyWeekly: true
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? Object.assign(defaults, JSON.parse(raw)) : defaults;
    } catch (e) {
      return defaults;
    }
  }

  function saveSettings(next) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) { /* ignore */ }
  }

  function loadQrLocations() {
    const defaults = [
      { id: 'default', label: 'Main Storefront', slug: '' },
      { id: 'reception', label: 'Reception Desk', slug: 'reception' },
      { id: 'counter', label: 'Billing Counter', slug: 'counter' },
      { id: 'table-1', label: 'Table 1', slug: 'table-1' }
    ];
    try {
      const raw = localStorage.getItem(QR_LOCATIONS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaults;
    } catch (e) {
      return defaults;
    }
  }

  function saveQrLocations(list) {
    try {
      localStorage.setItem(QR_LOCATIONS_KEY, JSON.stringify(list));
    } catch (e) { /* ignore */ }
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return iso || '';
    }
  }

  function formatDateTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso || '';
    }
  }

  function withinDays(iso, days) {
    if (!days || days === 'all') return true;
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return false;
    return (Date.now() - t) <= Number(days) * 86400000;
  }

  function inPreviousPeriod(iso, days) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return false;
    const now = Date.now();
    const ms = Number(days) * 86400000;
    return (now - t) > ms && (now - t) <= ms * 2;
  }

  function pctTrend(curr, prev) {
    if (curr === 0 && prev === 0) return { label: 'No prior data', dir: 'flat' };
    if (prev === 0) return { label: `+${curr} new`, dir: 'up' };
    const diff = Math.round(((curr - prev) / prev) * 100);
    if (diff > 0) return { label: `+${diff}% vs prev`, dir: 'up' };
    if (diff < 0) return { label: `${diff}% vs prev`, dir: 'down' };
    return { label: '0% vs prev', dir: 'flat' };
  }

  function downloadBlobFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function switchTab(tab) {
    activeTab = tab;
    $$('.dash-nav-btn').forEach(btn => {
      const isMatch = btn.dataset.tab === tab;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    $$('.dash-tab-panel').forEach(panel => {
      panel.classList.toggle('hidden', panel.id !== `tab-${tab}`);
    });

    if (tab === 'overview') renderOverview();
    else if (tab === 'feedback') renderFeedback();
    else if (tab === 'analytics') renderAnalytics();
    else if (tab === 'qr-nfc') renderQrNfc();
    else if (tab === 'settings') renderSettings();
  }

  function renderStorageNotice() {
    return `
      <div class="dash-info-banner">
        <span class="material-symbols-outlined" aria-hidden="true">info</span>
        <span>Showing actual tracked activity stored in this browser (<code>localStorage</code>). Connect a cloud backend to aggregate scans and submissions across customer devices.</span>
      </div>
    `;
  }

  // ══════════════════════════════════════════════════════════════
  // TAB 1: OVERVIEW
  // ══════════════════════════════════════════════════════════════
  function renderOverview() {
    const root = $('#tab-overview');
    if (!root || !api()) return;
    const state = api().getState() || {};
    const events = api().getEvents();
    const feedback = api().getFeedback();

    const todayStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const initials = api().getBusinessInitials(state.n || 'REVSTIQ');
    const logoHtml = state.l
      ? `<img src="${escapeHtml(state.l)}" alt="" class="dash-welcome-logo-img">`
      : `<span>${escapeHtml(initials)}</span>`;

    const currEvents = events.filter(e => withinDays(e.ts, overviewRangeDays));
    const prevEvents = events.filter(e => inPreviousPeriod(e.ts, overviewRangeDays));
    const currFb = feedback.filter(f => withinDays(f.ts, overviewRangeDays));
    const prevFb = feedback.filter(f => inPreviousPeriod(f.ts, overviewRangeDays));

    const qrScans = currEvents.filter(e => e.type === 'page_visit' && e.src === 'qr').length;
    const prevQr = prevEvents.filter(e => e.type === 'page_visit' && e.src === 'qr').length;

    const nfcScans = currEvents.filter(e => e.type === 'page_visit' && e.src === 'nfc').length;
    const prevNfc = prevEvents.filter(e => e.type === 'page_visit' && e.src === 'nfc').length;

    const fbCount = currFb.length;
    const prevFbCount = prevFb.length;

    const googleClicks = currEvents.filter(e => e.type === 'google_click').length;
    const prevGoogle = prevEvents.filter(e => e.type === 'google_click').length;

    const ratedFb = currFb.filter(f => f.rating > 0);
    const avgRating = ratedFb.length ? (ratedFb.reduce((s, f) => s + f.rating, 0) / ratedFb.length).toFixed(1) : '—';
    const prevRated = prevFb.filter(f => f.rating > 0);
    const prevAvg = prevRated.length ? (prevRated.reduce((s, f) => s + f.rating, 0) / prevRated.length).toFixed(1) : null;

    const totalInteractions = currEvents.length;
    const prevInteractions = prevEvents.length;

    const kpis = [
      { label: 'Total QR Scans', val: qrScans, trend: pctTrend(qrScans, prevQr), icon: 'qr_code_scanner' },
      { label: 'Total NFC Scans', val: nfcScans, trend: pctTrend(nfcScans, prevNfc), icon: 'contactless' },
      { label: 'Total Feedback Received', val: fbCount, trend: pctTrend(fbCount, prevFbCount), icon: 'forum' },
      { label: 'Google Review Clicks', val: googleClicks, trend: pctTrend(googleClicks, prevGoogle), icon: 'open_in_new' },
      { label: 'Average Star Rating', val: avgRating === '—' ? '—' : `${avgRating} ★`, trend: prevAvg ? { label: `Prev ${prevAvg} ★`, dir: 'flat' } : { label: `${ratedFb.length} rated`, dir: 'flat' }, icon: 'star' },
      { label: 'Total Customer Interactions', val: totalInteractions, trend: pctTrend(totalInteractions, prevInteractions), icon: 'touch_app' }
    ];

    const latest5 = feedback.slice(0, 5);
    const activityChart = buildActivitySvg(events, overviewRangeDays);

    // Business summary from actual data
    let summaryText = 'No customer interactions recorded in this browser yet. Share your QR/NFC link or open Live Preview to test tracking.';
    if (totalInteractions > 0 || feedback.length > 0) {
      const topSource = qrScans >= nfcScans ? 'QR Code' : 'NFC Tag';
      summaryText = `Recorded ${totalInteractions} customer interaction(s) and ${fbCount} feedback submission(s) in the last ${overviewRangeDays} days.` +
        (ratedFb.length > 0 ? ` Average rating is ${avgRating}/5 across ${ratedFb.length} rated visit(s).` : '') +
        (qrScans + nfcScans > 0 ? ` Top scan source: ${topSource}.` : '');
    }

    root.innerHTML = `
      <div class="dash-page-header">
        <div class="dash-welcome-left">
          <div class="dash-welcome-logo">${logoHtml}</div>
          <div>
            <h1 class="dash-title">Welcome back, ${escapeHtml(state.n || 'Business Owner')}</h1>
            <p class="dash-subtitle">${escapeHtml(todayStr)}</p>
          </div>
        </div>
        <div class="dash-status-pill">
          <span class="dash-status-dot"></span>
          <span>Active · Local Session</span>
        </div>
      </div>

      ${renderStorageNotice()}

      <div class="dash-kpi-grid">
        ${kpis.map(k => `
          <div class="dash-card dash-kpi-card">
            <div class="dash-kpi-top">
              <span class="dash-kpi-label">${escapeHtml(k.label)}</span>
              <span class="material-symbols-outlined dash-kpi-icon" aria-hidden="true">${k.icon}</span>
            </div>
            <div class="dash-kpi-value">${escapeHtml(k.val)}</div>
            <div class="dash-kpi-trend is-${k.trend.dir}">${escapeHtml(k.trend.label)}</div>
          </div>
        `).join('')}
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <div class="dash-card-head">
            <div>
              <h2 class="dash-card-title">Activity Overview</h2>
              <p class="dash-card-desc">Customer interactions over the selected window</p>
            </div>
            <div class="dash-range-pills">
              ${[7, 30, 90].map(d => `
                <button type="button" class="dash-pill-btn${overviewRangeDays === d ? ' is-active' : ''}" data-ov-range="${d}">${d}d</button>
              `).join('')}
            </div>
          </div>
          <div class="dash-chart-wrap">${activityChart}</div>
        </div>

        <div class="dash-card">
          <div class="dash-card-head">
            <h2 class="dash-card-title">Quick Actions</h2>
          </div>
          <div class="dash-quick-actions">
            <button type="button" class="btn-primary dash-action-btn" data-qa="generate-qr">
              <span class="material-symbols-outlined" aria-hidden="true">qr_code_2</span> Generate QR
            </button>
            <button type="button" class="btn-outline dash-action-btn" data-qa="copy-link">
              <span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy Client Link
            </button>
            <button type="button" class="btn-outline dash-action-btn" data-qa="live-preview">
              <span class="material-symbols-outlined" aria-hidden="true">open_in_new</span> Open Live Preview
            </button>
            <button type="button" class="btn-outline dash-action-btn" data-qa="view-feedback">
              <span class="material-symbols-outlined" aria-hidden="true">reviews</span> View Feedback
            </button>
            <button type="button" class="btn-outline dash-action-btn" data-qa="open-studio">
              <span class="material-symbols-outlined" aria-hidden="true">tune</span> Open Business Studio
            </button>
          </div>
          <div class="dash-summary-box">
            <div class="dash-summary-label">Business Summary</div>
            <p class="dash-summary-text">${escapeHtml(summaryText)}</p>
          </div>
        </div>
      </div>

      <div class="dash-card">
        <div class="dash-card-head">
          <div>
            <h2 class="dash-card-title">Recent Feedback</h2>
            <p class="dash-card-desc">Latest 5 submissions</p>
          </div>
          <button type="button" class="btn-outline dash-sm-btn" data-qa="view-feedback">View All</button>
        </div>
        ${latest5.length === 0
          ? `<div class="dash-empty-state">No feedback recorded yet. When customers submit feedback, the latest 5 entries will appear here.</div>`
          : `<div class="dash-table-wrap">
              <table class="dash-table">
                <thead>
                  <tr>
                    <th>Rating</th>
                    <th>Selected Options</th>
                    <th>Date</th>
                    <th>Source</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${latest5.map(f => {
                    const opts = [...(f.positives || []), ...(f.negatives || [])];
                    return `
                      <tr class="dash-clickable-row" data-fb-id="${escapeHtml(f.id)}">
                        <td><strong>${f.rating ? `${f.rating} ★` : '—'}</strong></td>
                        <td>${opts.length ? escapeHtml(opts.join(', ')) : '<span class="dash-muted">No tags selected</span>'}</td>
                        <td>${escapeHtml(formatDateTime(f.ts))}</td>
                        <td><span class="dash-tag">${escapeHtml((f.src || 'direct').toUpperCase())}</span></td>
                        <td><span class="dash-status-chip">${escapeHtml(f.status || 'Recorded')}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    root.querySelectorAll('[data-ov-range]').forEach(btn => {
      btn.addEventListener('click', () => {
        overviewRangeDays = parseInt(btn.dataset.ovRange, 10);
        renderOverview();
      });
    });

    root.querySelectorAll('[data-qa]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qa = btn.dataset.qa;
        if (qa === 'generate-qr') {
          switchTab('qr-nfc');
        } else if (qa === 'copy-link') {
          const url = api().buildShareableUrl(api().getState());
          api().copyToClipboard(url).then(ok => {
            if (ok) api().showToast('Client link copied!');
          });
        } else if (qa === 'live-preview') {
          const url = api().buildShareableUrl(api().getState());
          window.open(url, '_blank', 'noopener,noreferrer');
        } else if (qa === 'view-feedback') {
          switchTab('feedback');
        } else if (qa === 'open-studio') {
          switchTab('customization');
        }
      });
    });

    root.querySelectorAll('[data-fb-id]').forEach(row => {
      row.addEventListener('click', () => openFeedbackModal(row.dataset.fbId));
    });
  }

  function buildActivitySvg(events, days) {
    const bucketCount = days === 7 ? 7 : (days === 30 ? 10 : 12);
    const stepDays = Math.ceil(days / bucketCount);
    const buckets = new Array(bucketCount).fill(0);
    const now = Date.now();

    events.forEach(ev => {
      const ageDays = Math.floor((now - new Date(ev.ts).getTime()) / 86400000);
      if (ageDays >= 0 && ageDays < days) {
        const idx = Math.min(bucketCount - 1, Math.floor((days - 1 - ageDays) / stepDays));
        buckets[idx]++;
      }
    });

    const maxVal = Math.max(1, ...buckets);
    const w = 520;
    const h = 160;
    const barW = Math.floor((w - 40) / bucketCount) - 8;

    const bars = buckets.map((val, i) => {
      const bh = Math.round((val / maxVal) * 110);
      const x = 24 + i * (barW + 8);
      const y = 130 - bh;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(3, bh)}" rx="5" fill="${val > 0 ? '#123C33' : '#E4DCCB'}"></rect>
          <text x="${x + barW / 2}" y="148" text-anchor="middle" font-size="10" fill="#66726C">${val}</text>
        </g>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" class="dash-svg-chart" role="img" aria-label="Activity chart for last ${days} days">
        <line x1="20" y1="130" x2="${w - 16}" y2="130" stroke="#E4DCCB" stroke-width="1"></line>
        ${bars}
      </svg>
    `;
  }

  // ══════════════════════════════════════════════════════════════
  // TAB 2: FEEDBACK
  // ══════════════════════════════════════════════════════════════
  function renderFeedback() {
    const root = $('#tab-feedback');
    if (!root || !api()) return;
    const allFeedback = api().getFeedback();
    const state = api().getState() || {};
    const catLabels = { restaurant: 'Hotel / Restaurant', cafe: 'Cafe / Bakery', gym: 'Gym / Fitness', salon: 'Salon / Spa', custom: 'Custom' };

    const counts = { total: allFeedback.length, 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    allFeedback.forEach(f => {
      if (counts[f.rating] !== undefined) counts[f.rating]++;
    });

    const filtered = allFeedback.filter(f => {
      if (!withinDays(f.ts, feedbackFilters.range)) return false;
      if (feedbackFilters.rating !== 'all' && String(f.rating) !== feedbackFilters.rating) return false;
      if (feedbackFilters.source !== 'all' && (f.src || 'direct') !== feedbackFilters.source) return false;
      if (feedbackFilters.sentiment === 'positive' && !(f.positives && f.positives.length)) return false;
      if (feedbackFilters.sentiment === 'negative' && !(f.negatives && f.negatives.length)) return false;
      if (feedbackFilters.query) {
        const q = feedbackFilters.query.toLowerCase();
        const hay = [f.id, f.comment, ...(f.positives || []), ...(f.negatives || []), f.biz].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="dash-page-header">
        <div>
          <h1 class="dash-title">Feedback Management</h1>
          <p class="dash-subtitle">Category Configuration: <strong>${escapeHtml(catLabels[state.cat] || 'Custom')}</strong> · Private feedback and public Google Reviews remain separate and unbiased.</p>
        </div>
        <button type="button" id="export-feedback-csv-btn" class="btn-primary dash-sm-btn">
          <span class="material-symbols-outlined" aria-hidden="true">download</span> Export CSV
        </button>
      </div>

      ${renderStorageNotice()}

      <div class="dash-kpi-grid dash-kpi-grid-6">
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">Total Feedback</div><div class="dash-kpi-value">${counts.total}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">5 ★ Ratings</div><div class="dash-kpi-value">${counts[5]}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">4 ★ Ratings</div><div class="dash-kpi-value">${counts[4]}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">3 ★ Ratings</div><div class="dash-kpi-value">${counts[3]}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">2 ★ Ratings</div><div class="dash-kpi-value">${counts[2]}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">1 ★ Ratings</div><div class="dash-kpi-value">${counts[1]}</div></div>
      </div>

      <div class="dash-card">
        <div class="dash-filters-row">
          <input type="search" id="fb-search-input" class="form-input" placeholder="Search keywords or Feedback ID (e.g. FB-...)" value="${escapeHtml(feedbackFilters.query)}">
          <select id="fb-filter-range" class="form-input">
            <option value="all"${feedbackFilters.range === 'all' ? ' selected' : ''}>All Dates</option>
            <option value="7"${feedbackFilters.range === '7' ? ' selected' : ''}>Last 7 Days</option>
            <option value="30"${feedbackFilters.range === '30' ? ' selected' : ''}>Last 30 Days</option>
            <option value="90"${feedbackFilters.range === '90' ? ' selected' : ''}>Last 90 Days</option>
          </select>
          <select id="fb-filter-rating" class="form-input">
            <option value="all"${feedbackFilters.rating === 'all' ? ' selected' : ''}>All Ratings</option>
            <option value="5"${feedbackFilters.rating === '5' ? ' selected' : ''}>5 Stars</option>
            <option value="4"${feedbackFilters.rating === '4' ? ' selected' : ''}>4 Stars</option>
            <option value="3"${feedbackFilters.rating === '3' ? ' selected' : ''}>3 Stars</option>
            <option value="2"${feedbackFilters.rating === '2' ? ' selected' : ''}>2 Stars</option>
            <option value="1"${feedbackFilters.rating === '1' ? ' selected' : ''}>1 Star</option>
          </select>
          <select id="fb-filter-sentiment" class="form-input">
            <option value="all"${feedbackFilters.sentiment === 'all' ? ' selected' : ''}>All Feedback Types</option>
            <option value="positive"${feedbackFilters.sentiment === 'positive' ? ' selected' : ''}>Positive Options</option>
            <option value="negative"${feedbackFilters.sentiment === 'negative' ? ' selected' : ''}>Negative Options</option>
          </select>
          <select id="fb-filter-source" class="form-input">
            <option value="all"${feedbackFilters.source === 'all' ? ' selected' : ''}>All Sources</option>
            <option value="qr"${feedbackFilters.source === 'qr' ? ' selected' : ''}>QR Scan</option>
            <option value="nfc"${feedbackFilters.source === 'nfc' ? ' selected' : ''}>NFC Tap</option>
            <option value="direct"${feedbackFilters.source === 'direct' ? ' selected' : ''}>Direct Link</option>
          </select>
        </div>

        ${filtered.length === 0
          ? `<div class="dash-empty-state">No feedback records match the current filters.</div>`
          : `<div class="dash-table-wrap">
              <table class="dash-table">
                <thead>
                  <tr>
                    <th>Feedback ID</th>
                    <th>Rating</th>
                    <th>Selected Options</th>
                    <th>Written Comment</th>
                    <th>Date</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(f => {
                    const opts = [...(f.positives || []), ...(f.negatives || [])];
                    return `
                      <tr class="dash-clickable-row" data-fb-id="${escapeHtml(f.id)}">
                        <td><code>${escapeHtml(f.id)}</code></td>
                        <td><strong>${f.rating ? `${f.rating} ★` : '—'}</strong></td>
                        <td>${opts.length ? escapeHtml(opts.join(', ')) : '<span class="dash-muted">—</span>'}</td>
                        <td>${f.comment ? escapeHtml(f.comment) : '<span class="dash-muted">—</span>'}</td>
                        <td>${escapeHtml(formatDate(f.ts))}</td>
                        <td><span class="dash-tag">${escapeHtml((f.src || 'direct').toUpperCase())}${f.loc ? ` · ${escapeHtml(f.loc)}` : ''}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    $('#fb-search-input').addEventListener('input', (e) => {
      feedbackFilters.query = e.target.value;
      renderFeedback();
    });
    $('#fb-filter-range').addEventListener('change', (e) => { feedbackFilters.range = e.target.value; renderFeedback(); });
    $('#fb-filter-rating').addEventListener('change', (e) => { feedbackFilters.rating = e.target.value; renderFeedback(); });
    $('#fb-filter-sentiment').addEventListener('change', (e) => { feedbackFilters.sentiment = e.target.value; renderFeedback(); });
    $('#fb-filter-source').addEventListener('change', (e) => { feedbackFilters.source = e.target.value; renderFeedback(); });

    $('#export-feedback-csv-btn').addEventListener('click', () => {
      if (filtered.length === 0) {
        api().showToast('No feedback records to export.', true);
        return;
      }
      const header = ['Feedback ID', 'Business', 'Rating', 'Positive Options', 'Negative Options', 'Comment', 'Date', 'Source', 'Location', 'Channel'];
      const rows = filtered.map(f => [
        f.id, f.biz, f.rating, (f.positives || []).join('; '), (f.negatives || []).join('; '),
        f.comment || '', f.ts, f.src || 'direct', f.loc || '', f.channel || ''
      ].map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(','));
      downloadBlobFile('revstiq_feedback_export.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
      api().showToast('Feedback CSV exported!');
    });

    root.querySelectorAll('[data-fb-id]').forEach(row => {
      row.addEventListener('click', () => openFeedbackModal(row.dataset.fbId));
    });
  }

  function openFeedbackModal(fbId) {
    const modal = $('#feedback-detail-modal');
    const body = $('#fb-modal-body');
    if (!modal || !body || !api()) return;
    const item = api().getFeedback().find(f => f.id === fbId);
    if (!item) return;

    body.innerHTML = `
      <div class="dash-detail-grid">
        <div><span class="dash-detail-label">Feedback ID</span><div><code>${escapeHtml(item.id)}</code></div></div>
        <div><span class="dash-detail-label">Submitted</span><div>${escapeHtml(formatDateTime(item.ts))}</div></div>
        <div><span class="dash-detail-label">Star Rating</span><div><strong>${item.rating ? `${item.rating} / 5 ★` : 'Not rated'}</strong></div></div>
        <div><span class="dash-detail-label">Source</span><div>${escapeHtml((item.src || 'direct').toUpperCase())}${item.loc ? ` (${escapeHtml(item.loc)})` : ''}</div></div>
        <div><span class="dash-detail-label">Channel</span><div>${escapeHtml(item.status || item.channel || 'Recorded')}</div></div>
        <div><span class="dash-detail-label">Business</span><div>${escapeHtml(item.biz || '—')}</div></div>
      </div>
      <div class="dash-detail-block">
        <span class="dash-detail-label">Positive Options Selected</span>
        <p>${(item.positives && item.positives.length) ? escapeHtml(item.positives.join(', ')) : 'None'}</p>
      </div>
      <div class="dash-detail-block">
        <span class="dash-detail-label">Negative Options Selected</span>
        <p>${(item.negatives && item.negatives.length) ? escapeHtml(item.negatives.join(', ')) : 'None'}</p>
      </div>
      <div class="dash-detail-block">
        <span class="dash-detail-label">Written Comment</span>
        <p>${item.comment ? escapeHtml(item.comment) : 'No written comment provided.'}</p>
      </div>
    `;
    modal.classList.remove('hidden');
  }

  // ══════════════════════════════════════════════════════════════
  // TAB 3: ANALYTICS
  // ══════════════════════════════════════════════════════════════
  function renderAnalytics() {
    const root = $('#tab-analytics');
    if (!root || !api()) return;
    const events = api().getEvents();
    const feedback = api().getFeedback();

    const visits = events.filter(e => e.type === 'page_visit');
    const qrVisits = visits.filter(e => e.src === 'qr').length;
    const nfcVisits = visits.filter(e => e.src === 'nfc').length;
    const totalVisits = visits.length;
    const ratingEvents = events.filter(e => e.type === 'rating_selected').length;
    const submittedEvents = events.filter(e => e.type === 'feedback_submitted').length;
    const googleClicks = events.filter(e => e.type === 'google_click').length;

    const scans = qrVisits + nfcVisits;
    const pct = (num, den) => den > 0 ? `${Math.round((num / den) * 100)}%` : '0%';

    const rated = feedback.filter(f => f.rating > 0);
    const avgRating = rated.length ? (rated.reduce((s, f) => s + f.rating, 0) / rated.length).toFixed(2) : '—';
    const dist = [5, 4, 3, 2, 1].map(star => ({
      star,
      count: rated.filter(f => f.rating === star).length
    }));

    // Most selected positive & negative options
    const posCounts = {};
    const negCounts = {};
    feedback.forEach(f => {
      (f.positives || []).forEach(p => { posCounts[p] = (posCounts[p] || 0) + 1; });
      (f.negatives || []).forEach(n => { negCounts[n] = (negCounts[n] || 0) + 1; });
    });
    const topPos = Object.entries(posCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topNeg = Object.entries(negCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const qrFb = feedback.filter(f => f.src === 'qr').length;
    const nfcFb = feedback.filter(f => f.src === 'nfc').length;

    root.innerHTML = `
      <div class="dash-page-header">
        <div>
          <h1 class="dash-title">Analytics &amp; Conversion Funnel</h1>
          <p class="dash-subtitle">Real tracked metrics only. Google Review button clicks measure outbound clicks, not confirmed Google posts.</p>
        </div>
        <button type="button" id="export-analytics-btn" class="btn-primary dash-sm-btn">
          <span class="material-symbols-outlined" aria-hidden="true">download</span> Export Report
        </button>
      </div>

      ${renderStorageNotice()}

      <div class="dash-kpi-grid">
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">QR Scans</div><div class="dash-kpi-value">${qrVisits}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">NFC Scans</div><div class="dash-kpi-value">${nfcVisits}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">Total Page Visits</div><div class="dash-kpi-value">${totalVisits}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">Feedback Submissions</div><div class="dash-kpi-value">${submittedEvents}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">Google Review Clicks</div><div class="dash-kpi-value">${googleClicks}</div></div>
        <div class="dash-card dash-kpi-card"><div class="dash-kpi-label">Average Rating</div><div class="dash-kpi-value">${avgRating === '—' ? '—' : `${avgRating} ★`}</div></div>
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <h2 class="dash-card-title">Conversion Funnel</h2>
          <div class="dash-funnel">
            <div class="dash-funnel-step"><span>QR / NFC Scans</span><strong>${scans}</strong></div>
            <div class="dash-funnel-arrow">↓</div>
            <div class="dash-funnel-step"><span>Customer Page Opened</span><strong>${totalVisits} (${pct(totalVisits, Math.max(scans, totalVisits))})</strong></div>
            <div class="dash-funnel-arrow">↓</div>
            <div class="dash-funnel-step"><span>Rating Selected</span><strong>${ratingEvents} (${pct(ratingEvents, totalVisits)})</strong></div>
            <div class="dash-funnel-arrow">↓</div>
            <div class="dash-funnel-step"><span>Feedback Submitted</span><strong>${submittedEvents} (${pct(submittedEvents, totalVisits)})</strong></div>
            <div class="dash-funnel-arrow">↓</div>
            <div class="dash-funnel-step"><span>Google Review Button Clicked</span><strong>${googleClicks} (${pct(googleClicks, totalVisits)})</strong></div>
          </div>
        </div>

        <div class="dash-card">
          <h2 class="dash-card-title">Rating Distribution</h2>
          <div class="dash-dist-list">
            ${dist.map(d => {
              const width = rated.length ? Math.round((d.count / rated.length) * 100) : 0;
              return `
                <div class="dash-dist-row">
                  <span class="dash-dist-star">${d.star} ★</span>
                  <div class="dash-dist-bar-bg"><div class="dash-dist-bar-fill" style="width:${width}%"></div></div>
                  <span class="dash-dist-count">${d.count}</span>
                </div>
              `;
            }).join('')}
          </div>

          <h3 class="dash-sub-title" style="margin-top:16px;">Source Comparison (QR vs NFC)</h3>
          <div class="dash-source-grid">
            <div class="dash-source-box">
              <div class="dash-kpi-label">QR Performance</div>
              <div><strong>${qrVisits}</strong> visits · <strong>${qrFb}</strong> submissions</div>
            </div>
            <div class="dash-source-box">
              <div class="dash-kpi-label">NFC Performance</div>
              <div><strong>${nfcVisits}</strong> visits · <strong>${nfcFb}</strong> submissions</div>
            </div>
          </div>
        </div>
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <h2 class="dash-card-title">Most Selected Positive Options</h2>
          ${topPos.length === 0
            ? `<div class="dash-empty-state">No positive option selections recorded yet.</div>`
            : `<ul class="dash-rank-list">${topPos.map(([k, v]) => `<li><span>${escapeHtml(k)}</span><strong>${v}</strong></li>`).join('')}</ul>`
          }
        </div>
        <div class="dash-card">
          <h2 class="dash-card-title">Frequently Reported Issues</h2>
          ${topNeg.length === 0
            ? `<div class="dash-empty-state">No negative issue selections recorded yet.</div>`
            : `<ul class="dash-rank-list">${topNeg.map(([k, v]) => `<li><span>${escapeHtml(k)}</span><strong>${v}</strong></li>`).join('')}</ul>`
          }
        </div>
      </div>

      <div id="traffic-visits-section" class="dash-card" style="margin-top: 18px;">
        <div class="dash-loading-state">Loading Traffic &amp; Visits analytics...</div>
      </div>
    `;

    $('#export-analytics-btn').addEventListener('click', () => {
      const report = [
        'Metric,Value',
        `QR Scans,${qrVisits}`,
        `NFC Scans,${nfcVisits}`,
        `Total Page Visits,${totalVisits}`,
        `Rating Selected,${ratingEvents}`,
        `Feedback Submitted,${submittedEvents}`,
        `Google Review Clicks,${googleClicks}`,
        `Average Rating,${avgRating}`
      ].join('\n');
      downloadBlobFile('revstiq_analytics_report.csv', report, 'text/csv;charset=utf-8');
      api().showToast('Analytics report exported!');
    });

    loadAndRenderTrafficSection();
  }

  function buildTrafficTrendSvg(visits, days) {
    const now = new Date();
    const buckets = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      buckets.push({ key, label, count: 0 });
    }
    const map = new Map(buckets.map(b => [b.key, b]));
    visits.forEach(v => {
      const dt = new Date(v.visited_at);
      if (isNaN(dt.getTime())) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      if (map.has(key)) map.get(key).count++;
    });

    const max = Math.max(1, ...buckets.map(b => b.count));
    const w = 560;
    const h = 150;
    const padX = 16;
    const padY = 18;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    const barW = Math.max(4, Math.floor((innerW / buckets.length) * 0.62));
    const step = innerW / buckets.length;

    const bars = buckets.map((b, idx) => {
      const bh = Math.round((b.count / max) * innerH);
      const x = Math.round(padX + idx * step + (step - barW) / 2);
      const y = padY + innerH - bh;
      return `<g>
        <title>${escapeHtml(b.label)}: ${b.count} visit${b.count === 1 ? '' : 's'}</title>
        <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, bh)}" rx="3" fill="${b.count > 0 ? '#123C33' : '#E5E0D5'}"></rect>
      </g>`;
    }).join('');

    const firstLabel = buckets[0] ? buckets[0].label : '';
    const lastLabel = buckets[buckets.length - 1] ? buckets[buckets.length - 1].label : '';

    return `
      <svg viewBox="0 0 ${w} ${h}" class="dash-svg-chart" role="img" aria-label="Traffic visit trend">
        <line x1="${padX}" y1="${padY + innerH}" x2="${w - padX}" y2="${padY + innerH}" stroke="#E5E0D5" stroke-width="1"></line>
        ${bars}
      </svg>
      <div class="dash-chart-axis">
        <span>${escapeHtml(firstLabel)}</span>
        <span>Peak: ${max} visit${max === 1 ? '' : 's'}/day</span>
        <span>${escapeHtml(lastLabel)}</span>
      </div>
    `;
  }

  async function loadAndRenderTrafficSection() {
    const box = $('#traffic-visits-section');
    if (!box || !api()) return;

    box.innerHTML = `<div class="dash-loading-state">Loading Traffic &amp; Visits analytics...</div>`;
    const bizId = api().getBusinessId(api().getState() || {});
    const res = await api().fetchVisitsFromBackend(bizId);

    const liveBox = $('#traffic-visits-section');
    if (!liveBox) return;

    const rows = Array.isArray(res && res.rows) ? res.rows : [];
    const modeLabel = res && res.mode === 'supabase' ? 'Cloud Database (Supabase)' : 'Local Browser Fallback';

    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayTs = startOfToday.getTime();
    const weekAgoTs = now - 7 * 86400000;
    const monthAgoTs = now - 30 * 86400000;

    const totalVisits = rows.length;
    const qrCount = rows.filter(r => r.source === 'qr').length;
    const nfcCount = rows.filter(r => r.source === 'nfc').length;
    const directCount = rows.filter(r => r.source !== 'qr' && r.source !== 'nfc').length;

    const uniqueSessions = new Set(rows.map(r => r.anon_session_id).filter(Boolean));
    const uniqueVisitors = uniqueSessions.size;
    const repeatVisits = Math.max(0, totalVisits - uniqueVisitors);

    let todayVisits = 0;
    let weeklyVisits = 0;
    let monthlyVisits = 0;
    rows.forEach(r => {
      const t = new Date(r.visited_at).getTime();
      if (isNaN(t)) return;
      if (t >= todayTs) todayVisits++;
      if (t >= weekAgoTs) weeklyVisits++;
      if (t >= monthAgoTs) monthlyVisits++;
    });

    const pct = (num, den) => den > 0 ? `${Math.round((num / den) * 100)}%` : '0%';
    const srcLabel = (s) => s === 'qr' ? 'QR' : (s === 'nfc' ? 'NFC' : 'Direct Link');

    const filteredRows = rows.filter(r => {
      if (trafficFilters.source !== 'all' && (r.source || 'direct') !== trafficFilters.source) return false;
      const t = new Date(r.visited_at).getTime();
      if (trafficFilters.range === 'today' && (isNaN(t) || t < todayTs)) return false;
      if (trafficFilters.range === '7d' && (isNaN(t) || t < weekAgoTs)) return false;
      if (trafficFilters.range === '30d' && (isNaN(t) || t < monthAgoTs)) return false;
      if (trafficFilters.range === 'custom') {
        if (trafficFilters.from) {
          const fromTs = new Date(`${trafficFilters.from}T00:00:00`).getTime();
          if (!isNaN(fromTs) && (isNaN(t) || t < fromTs)) return false;
        }
        if (trafficFilters.to) {
          const toTs = new Date(`${trafficFilters.to}T23:59:59`).getTime();
          if (!isNaN(toTs) && (isNaN(t) || t > toTs)) return false;
        }
      }
      return true;
    });

    const renderContent = () => {
      const errorHtml = res && !res.ok && res.error
        ? `<div class="dash-error-banner">Backend sync warning: ${escapeHtml(res.error)} Showing locally cached visits if available.</div>`
        : '';

      const trendSvg = buildTrafficTrendSvg(rows, trafficFilters.trendDays || 7);

      liveBox.innerHTML = `
        <div class="dash-card-head">
          <div>
            <h2 class="dash-card-title" style="margin:0;">Traffic &amp; Visits</h2>
            <p class="dash-subtitle" style="margin:4px 0 0;">Anonymous visit tracking across QR, NFC, and Direct Link &middot; <strong>${escapeHtml(modeLabel)}</strong></p>
          </div>
          <div class="dash-range-pills" role="group" aria-label="Trend window">
            <button type="button" class="dash-pill ${trafficFilters.trendDays === 7 ? 'is-active' : ''}" data-traffic-trend="7">Weekly (7d)</button>
            <button type="button" class="dash-pill ${trafficFilters.trendDays === 30 ? 'is-active' : ''}" data-traffic-trend="30">Monthly (30d)</button>
          </div>
        </div>

        ${errorHtml}

        <div class="dash-kpi-grid" style="margin-top:14px;">
          <div class="dash-kpi-card"><div class="dash-kpi-label">Total Visits</div><div class="dash-kpi-value">${totalVisits}</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">QR Visits</div><div class="dash-kpi-value">${qrCount}</div><div class="dash-kpi-sub">${pct(qrCount, totalVisits)} of traffic</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">NFC Visits</div><div class="dash-kpi-value">${nfcCount}</div><div class="dash-kpi-sub">${pct(nfcCount, totalVisits)} of traffic</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Direct Link Visits</div><div class="dash-kpi-value">${directCount}</div><div class="dash-kpi-sub">${pct(directCount, totalVisits)} of traffic</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Unique Visitors</div><div class="dash-kpi-value">${uniqueVisitors}</div><div class="dash-kpi-sub">Anonymous sessions</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Repeat Visits</div><div class="dash-kpi-value">${repeatVisits}</div><div class="dash-kpi-sub">Returning sessions</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Today's Visits</div><div class="dash-kpi-value">${todayVisits}</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Last 7 Days</div><div class="dash-kpi-value">${weeklyVisits}</div></div>
          <div class="dash-kpi-card"><div class="dash-kpi-label">Last 30 Days</div><div class="dash-kpi-value">${monthlyVisits}</div></div>
        </div>

        <div class="dash-two-col" style="margin-top:16px;">
          <div class="dash-card" style="box-shadow:none;">
            <h3 class="dash-card-title">${trafficFilters.trendDays === 30 ? 'Monthly' : 'Weekly'} Visit Trend</h3>
            ${trendSvg}
          </div>
          <div class="dash-card" style="box-shadow:none;">
            <h3 class="dash-card-title">QR vs NFC vs Direct Link</h3>
            <div class="dash-source-bars">
              <div class="dash-progress-row">
                <span>QR Code (${qrCount})</span>
                <div class="dash-progress-track"><div class="dash-progress-fill" style="width:${pct(qrCount, totalVisits)}"></div></div>
                <strong>${pct(qrCount, totalVisits)}</strong>
              </div>
              <div class="dash-progress-row">
                <span>NFC Tag (${nfcCount})</span>
                <div class="dash-progress-track"><div class="dash-progress-fill dash-fill-gold" style="width:${pct(nfcCount, totalVisits)}"></div></div>
                <strong>${pct(nfcCount, totalVisits)}</strong>
              </div>
              <div class="dash-progress-row">
                <span>Direct Link (${directCount})</span>
                <div class="dash-progress-track"><div class="dash-progress-fill" style="width:${pct(directCount, totalVisits)};opacity:0.6;"></div></div>
                <strong>${pct(directCount, totalVisits)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div style="margin-top:18px;">
          <div class="dash-card-head" style="margin-bottom:10px;">
            <h3 class="dash-card-title" style="margin:0;">Recent Activity Table</h3>
            <span class="dash-subtitle" style="margin:0;">Showing ${filteredRows.length} of ${totalVisits} visits</span>
          </div>

          <div class="dash-traffic-filters">
            <select id="tr-filter-range" aria-label="Filter visits by date range">
              <option value="all" ${trafficFilters.range === 'all' ? 'selected' : ''}>All Time</option>
              <option value="today" ${trafficFilters.range === 'today' ? 'selected' : ''}>Today</option>
              <option value="7d" ${trafficFilters.range === '7d' ? 'selected' : ''}>Last 7 days</option>
              <option value="30d" ${trafficFilters.range === '30d' ? 'selected' : ''}>Last 30 days</option>
              <option value="custom" ${trafficFilters.range === 'custom' ? 'selected' : ''}>Custom date range</option>
            </select>
            ${trafficFilters.range === 'custom' ? `
              <input type="date" id="tr-filter-from" value="${escapeHtml(trafficFilters.from)}" aria-label="From date">
              <input type="date" id="tr-filter-to" value="${escapeHtml(trafficFilters.to)}" aria-label="To date">
            ` : ''}
            <select id="tr-filter-source" aria-label="Filter visits by source">
              <option value="all" ${trafficFilters.source === 'all' ? 'selected' : ''}>All Sources</option>
              <option value="qr" ${trafficFilters.source === 'qr' ? 'selected' : ''}>QR</option>
              <option value="nfc" ${trafficFilters.source === 'nfc' ? 'selected' : ''}>NFC</option>
              <option value="direct" ${trafficFilters.source === 'direct' ? 'selected' : ''}>Direct Link</option>
            </select>
            <button type="button" id="tr-refresh-btn" class="btn-outline" style="padding:8px 12px;font-size:0.82rem;">Refresh</button>
          </div>

          ${filteredRows.length === 0
            ? `<div class="dash-empty-state">No visits recorded for the selected filters yet. Open your QR, NFC, or Direct link to record a visit.</div>`
            : `<div class="dash-table-wrap">
                <table class="dash-table">
                  <thead>
                    <tr>
                      <th>Visit ID</th>
                      <th>Date &amp; Time</th>
                      <th>Source</th>
                      <th>Device</th>
                      <th>Page</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredRows.slice(0, 50).map(r => {
                      const dtStr = r.visited_at ? new Date(r.visited_at).toLocaleString() : '—';
                      return `
                        <tr>
                          <td><code>${escapeHtml(r.visit_id || '—')}</code></td>
                          <td>${escapeHtml(dtStr)}</td>
                          <td><span class="dash-badge dash-badge-src">${escapeHtml(srcLabel(r.source))}</span></td>
                          <td>${escapeHtml(r.device_category || 'Desktop')}${r.browser_category ? ` · ${escapeHtml(r.browser_category)}` : ''}</td>
                          <td>${escapeHtml(r.page_visited || 'Feedback Page')}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;

      $$('[data-traffic-trend]', liveBox).forEach(btn => {
        btn.addEventListener('click', () => {
          trafficFilters.trendDays = Number(btn.dataset.trafficTrend) || 7;
          loadAndRenderTrafficSection();
        });
      });

      const rangeEl = $('#tr-filter-range', liveBox);
      if (rangeEl) rangeEl.addEventListener('change', () => {
        trafficFilters.range = rangeEl.value;
        loadAndRenderTrafficSection();
      });

      const fromEl = $('#tr-filter-from', liveBox);
      if (fromEl) fromEl.addEventListener('change', () => {
        trafficFilters.from = fromEl.value;
        loadAndRenderTrafficSection();
      });

      const toEl = $('#tr-filter-to', liveBox);
      if (toEl) toEl.addEventListener('change', () => {
        trafficFilters.to = toEl.value;
        loadAndRenderTrafficSection();
      });

      const srcEl = $('#tr-filter-source', liveBox);
      if (srcEl) srcEl.addEventListener('change', () => {
        trafficFilters.source = srcEl.value;
        loadAndRenderTrafficSection();
      });

      const refEl = $('#tr-refresh-btn', liveBox);
      if (refEl) refEl.addEventListener('click', () => loadAndRenderTrafficSection());
    };

    renderContent();
  }

  // ══════════════════════════════════════════════════════════════
  // TAB 4: QR & NFC
  // ══════════════════════════════════════════════════════════════
  function renderQrNfc() {
    const root = $('#tab-qr-nfc');
    if (!root || !api()) return;
    const state = api().getState() || {};
    const events = api().getEvents();
    const locations = loadQrLocations();
    const selectedLoc = locations.find(l => l.id === activeQrLocation) || locations[0];

    const qrUrl = api().buildShareableUrl(state, selectedLoc.slug ? { src: 'qr', loc: selectedLoc.slug } : { src: 'qr' });
    const nfcUrl = api().buildShareableUrl(state, { src: 'nfc' });
    const baseClientUrl = api().buildShareableUrl(state);

    const qrCount = events.filter(e => e.type === 'page_visit' && e.src === 'qr').length;
    const nfcCount = events.filter(e => e.type === 'page_visit' && e.src === 'nfc').length;

    root.innerHTML = `
      <div class="dash-page-header">
        <div>
          <h1 class="dash-title">QR &amp; NFC Management</h1>
          <p class="dash-subtitle">Manage your active QR codes, NFC destination link, and location-specific tags without altering existing client links.</p>
        </div>
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <div class="dash-card-head">
            <div>
              <h2 class="dash-card-title">QR Code Management</h2>
              <p class="dash-card-desc">Tracked QR scans (this browser): <strong>${qrCount}</strong></p>
            </div>
          </div>

          <label class="form-label">
            <span class="form-label-text">Select Location / Placement</span>
            <select id="qr-location-select" class="form-input">
              ${locations.map(l => `<option value="${escapeHtml(l.id)}"${l.id === selectedLoc.id ? ' selected' : ''}>${escapeHtml(l.label)}</option>`).join('')}
            </select>
          </label>

          <form id="add-qr-location-form" class="tag-add-form" style="margin-top:4px;">
            <input id="new-qr-location-input" type="text" class="form-input" placeholder="Add location (e.g. Table 4, Branch 2)">
            <button type="submit" class="btn-outline dash-sm-btn">Add QR</button>
          </form>

          <div class="qr-wrapper" style="margin-top:8px;">
            <canvas id="dash-qr-canvas" width="240" height="240"></canvas>
            <img id="dash-qr-fallback" class="hidden" width="240" height="240" alt="QR Code">
            <div class="dash-qr-btn-row">
              <button type="button" id="dash-dl-png" class="btn-outline dash-sm-btn">
                <span class="material-symbols-outlined" aria-hidden="true">download</span> Download PNG
              </button>
              <button type="button" id="dash-dl-svg" class="btn-outline dash-sm-btn">
                <span class="material-symbols-outlined" aria-hidden="true">code</span> Download SVG
              </button>
            </div>
          </div>

          <div class="generated-url-row" style="margin-top:8px;">
            <input type="text" readonly class="form-input generated-url-input" id="dash-qr-url-input" value="${escapeHtml(qrUrl)}">
            <button type="button" id="dash-copy-qr-url" class="btn-copy-url">Copy</button>
          </div>
          <button type="button" id="dash-open-qr-url" class="btn-outline" style="width:100%;">
            <span class="material-symbols-outlined" aria-hidden="true">open_in_new</span> Open Client Page
          </button>
        </div>

        <div class="dash-card">
          <h2 class="dash-card-title">NFC &amp; Client Link Management</h2>
          <p class="dash-card-desc">Tracked NFC taps (this browser): <strong>${nfcCount}</strong></p>

          <div class="dash-sub-block">
            <span class="form-label-text">NFC Destination URL</span>
            <div class="generated-url-row">
              <input type="text" readonly class="form-input generated-url-input" value="${escapeHtml(nfcUrl)}">
              <button type="button" id="dash-copy-nfc-url" class="btn-copy-url">Copy</button>
            </div>
            <button type="button" id="dash-test-nfc-url" class="btn-outline" style="margin-top:6px;">
              <span class="material-symbols-outlined" aria-hidden="true">sensors</span> Test NFC Destination
            </button>
          </div>

          <div class="dash-sub-block" style="margin-top:12px;">
            <span class="form-label-text">Active Base Client URL (Unmodified Format)</span>
            <div class="generated-url-row">
              <input type="text" readonly class="form-input generated-url-input" value="${escapeHtml(baseClientUrl)}">
              <button type="button" id="dash-copy-base-url" class="btn-copy-url">Copy</button>
            </div>
            <div class="link-meta-badge" style="margin-top:6px;">✓ Active · ${baseClientUrl.length} characters</div>
            <button type="button" id="dash-open-base-url" class="btn-outline" style="margin-top:6px;">
              <span class="material-symbols-outlined" aria-hidden="true">open_in_new</span> Open Active Client Link
            </button>
          </div>
        </div>
      </div>
    `;

    renderDashQrCanvas(qrUrl);

    $('#qr-location-select').addEventListener('change', (e) => {
      activeQrLocation = e.target.value;
      renderQrNfc();
    });

    $('#add-qr-location-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#new-qr-location-input');
      const label = input.value.trim();
      if (!label) return;
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'loc';
      const list = loadQrLocations();
      const id = `${slug}-${Date.now().toString().slice(-3)}`;
      list.push({ id, label, slug });
      saveQrLocations(list);
      activeQrLocation = id;
      renderQrNfc();
      api().showToast(`Added QR preset "${label}"`);
    });

    $('#dash-copy-qr-url').addEventListener('click', () => {
      api().copyToClipboard(qrUrl).then(ok => { if (ok) api().showToast('QR link copied!'); });
    });
    $('#dash-open-qr-url').addEventListener('click', () => window.open(qrUrl, '_blank', 'noopener,noreferrer'));

    $('#dash-copy-nfc-url').addEventListener('click', () => {
      api().copyToClipboard(nfcUrl).then(ok => { if (ok) api().showToast('NFC URL copied!'); });
    });
    $('#dash-test-nfc-url').addEventListener('click', () => window.open(nfcUrl, '_blank', 'noopener,noreferrer'));

    $('#dash-copy-base-url').addEventListener('click', () => {
      api().copyToClipboard(baseClientUrl).then(ok => { if (ok) api().showToast('Client link copied!'); });
    });
    $('#dash-open-base-url').addEventListener('click', () => window.open(baseClientUrl, '_blank', 'noopener,noreferrer'));

    $('#dash-dl-png').addEventListener('click', async () => {
      const state = api().getState() || {};
      const slug = selectedLoc.slug || 'main';
      const exportCanvas = document.createElement('canvas');
      const ok = await api().renderPremiumQR(exportCanvas, qrUrl, {
        size: 1024,
        colorDark: (state.t && state.t.p) || '#123C33'
      });
      const sourceCanvas = ok ? exportCanvas : $('#dash-qr-canvas');
      if (!sourceCanvas || sourceCanvas.classList.contains('hidden')) {
        api().showToast('QR canvas unavailable for PNG export.', true);
        return;
      }
      if (sourceCanvas.toBlob) {
        sourceCanvas.toBlob(blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${(state.n || 'REVSTIQ').replace(/[^a-zA-Z0-9]/g, '_')}_${slug}_QR.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          api().showToast('High-res QR PNG downloaded!');
        }, 'image/png');
      }
    });

    $('#dash-dl-svg').addEventListener('click', async () => {
      const state = api().getState() || {};
      const svgContent = await api().buildQrSvg(qrUrl, {
        colorDark: (state.t && state.t.p) || '#123C33'
      });
      if (!svgContent) {
        api().showToast('QR SVG unavailable.', true);
        return;
      }
      const slug = selectedLoc.slug || 'main';
      downloadBlobFile(`${(state.n || 'REVSTIQ').replace(/[^a-zA-Z0-9]/g, '_')}_${slug}_QR.svg`, svgContent, 'image/svg+xml;charset=utf-8');
      api().showToast('Vector QR SVG downloaded!');
    });
  }

  function renderDashQrCanvas(url) {
    const canvas = $('#dash-qr-canvas');
    const fb = $('#dash-qr-fallback');
    const state = api().getState() || {};
    if (!canvas) return;
    api().renderPremiumQR(canvas, url, {
      size: 512,
      displaySize: 240,
      colorDark: (state.t && state.t.p) || '#123C33'
    }).then(ok => {
      if (ok) {
        canvas.classList.remove('hidden');
        if (fb) fb.classList.add('hidden');
      } else if (fb) {
        fb.src = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&ecc=H&margin=4&data=${encodeURIComponent(url)}`;
        fb.classList.remove('hidden');
        canvas.classList.add('hidden');
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // TAB 6: SETTINGS
  // ══════════════════════════════════════════════════════════════
  function renderSettings() {
    const root = $('#tab-settings');
    if (!root || !api()) return;
    const state = api().getState() || {};
    const settings = loadSettings();
    const googleUrl = (state.g || '').trim();

    root.innerHTML = `
      <div class="dash-page-header">
        <div>
          <h1 class="dash-title">Account &amp; System Settings</h1>
          <p class="dash-subtitle">Manage security, preferences, Google link verification, local data, and support.</p>
        </div>
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <h2 class="dash-card-title">Business Account</h2>
          <p class="dash-card-desc">Business name is synced from Business Studio. Account contact details are stored locally in this browser.</p>
          <label class="form-label">
            <span class="form-label-text">Business Name (from Business Studio)</span>
            <input type="text" readonly class="form-input" value="${escapeHtml(state.n || '')}">
          </label>
          <label class="form-label">
            <span class="form-label-text">Account Email</span>
            <input id="set-email" type="email" class="form-input" placeholder="owner@business.com" value="${escapeHtml(settings.email)}">
          </label>
          <label class="form-label">
            <span class="form-label-text">Contact Phone</span>
            <input id="set-phone" type="tel" class="form-input" placeholder="+91 98765 43210" value="${escapeHtml(settings.phone)}">
          </label>
          <button type="button" id="save-account-btn" class="btn-primary dash-sm-btn">Save Account Info</button>
        </div>

        <div class="dash-card">
          <h2 class="dash-card-title">Security &amp; Session</h2>
          <form id="change-pass-form" class="dash-stack-form">
            <label class="form-label">
              <span class="form-label-text">Current Password</span>
              <input id="sec-curr-pass" type="password" class="form-input" required>
            </label>
            <label class="form-label">
              <span class="form-label-text">New Password (min 4 characters)</span>
              <input id="sec-new-pass" type="password" class="form-input" minlength="4" required>
            </label>
            <button type="submit" class="btn-primary dash-sm-btn">Change Password</button>
          </form>
          <hr class="dash-hr">
          <button type="button" id="settings-logout-btn" class="btn-outline" style="width:100%;">
            <span class="material-symbols-outlined" aria-hidden="true">logout</span> Lock &amp; Logout Admin Session
          </button>
        </div>
      </div>

      <div class="dash-two-col">
        <div class="dash-card">
          <h2 class="dash-card-title">Google Settings</h2>
          <p class="dash-card-desc">Read directly from Business Studio (single source of truth).</p>
          <label class="form-label">
            <span class="form-label-text">Configured Google Review URL</span>
            <input type="text" readonly class="form-input" value="${escapeHtml(googleUrl || 'Not configured (using Google Search fallback)')}">
          </label>
          <div class="dash-qr-btn-row">
            <button type="button" id="set-test-google" class="btn-outline dash-sm-btn">Test Google Review URL</button>
            <button type="button" id="set-edit-studio" class="btn-outline dash-sm-btn">Edit in Business Studio</button>
          </div>

          <h3 class="dash-sub-title" style="margin-top:16px;">Notification Preferences (Local)</h3>
          <label class="dash-check-row"><input type="checkbox" id="set-notify-new"${settings.notifyNew ? ' checked' : ''}><span>New feedback alerts (when backend connected)</span></label>
          <label class="dash-check-row"><input type="checkbox" id="set-notify-daily"${settings.notifyDaily ? ' checked' : ''}><span>Daily summary digest</span></label>
          <label class="dash-check-row"><input type="checkbox" id="set-notify-weekly"${settings.notifyWeekly ? ' checked' : ''}><span>Weekly performance report</span></label>
        </div>

        <div class="dash-card">
          <h2 class="dash-card-title">Backend Database (Supabase)</h2>
          <p class="dash-subtitle" style="margin:0 0 12px;">Connect Supabase to store QR, NFC, and Direct Link visits persistently across all customer devices. Leave blank to use local browser fallback.</p>
          <div class="field-group">
            <label for="set-sb-url">Supabase Project URL</label>
            <input type="url" id="set-sb-url" value="${escapeHtml((api().getBackendConfig() || {}).supabaseUrl || '')}" placeholder="https://your-project.supabase.co">
          </div>
          <div class="field-group">
            <label for="set-sb-key">Supabase Anon Public Key</label>
            <input type="password" id="set-sb-key" value="${escapeHtml((api().getBackendConfig() || {}).supabaseAnonKey || '')}" placeholder="eyJhbGciOi...">
          </div>
          <div class="field-group">
            <label for="set-sb-table">Visits Table Name</label>
            <input type="text" id="set-sb-table" value="${escapeHtml((api().getBackendConfig() || {}).tableName || 'revstiq_visits')}" placeholder="revstiq_visits">
          </div>
          <div class="dash-quick-actions">
            <button type="button" id="set-sb-save" class="btn-primary dash-action-btn">Save Backend Config</button>
            <button type="button" id="set-sb-test" class="btn-outline dash-action-btn">Test Connection</button>
          </div>
          <div id="set-sb-status" class="dash-subtitle" style="margin-top:10px;">
            ${(api().getBackendConfig() || {}).supabaseUrl && (api().getBackendConfig() || {}).supabaseAnonKey
              ? 'Status: <strong>Configured (Cloud Supabase)</strong>'
              : 'Status: <strong>Not configured (Using local browser fallback)</strong>'}
          </div>
        </div>

        <div class="dash-card">
          <h2 class="dash-card-title">Data Management &amp; Support</h2>
          <div class="dash-quick-actions">
            <button type="button" id="set-dl-feedback" class="btn-outline dash-action-btn">Download Feedback Data (CSV)</button>
            <button type="button" id="set-dl-report" class="btn-outline dash-action-btn">Export Analytics Report (CSV)</button>
            <button type="button" id="set-clear-data" class="btn-outline dash-action-btn dash-danger-btn">Clear Local Analytics &amp; Feedback</button>
          </div>
          <hr class="dash-hr">
          <div class="dash-support-info">
            <div><strong>REVSTIQ Version:</strong> 2.4 (Static GitHub Pages Edition)</div>
            <div><strong>Support:</strong> Contact your REVSTIQ administrator for backend/account deletion requests.</div>
          </div>
        </div>
      </div>
    `;

    $('#save-account-btn').addEventListener('click', () => {
      const next = loadSettings();
      next.email = $('#set-email').value.trim();
      next.phone = $('#set-phone').value.trim();
      saveSettings(next);
      api().showToast('Account info saved!');
    });

    $('#change-pass-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = api().changePassword($('#sec-curr-pass').value, $('#sec-new-pass').value);
      if (res.ok) {
        $('#sec-curr-pass').value = '';
        $('#sec-new-pass').value = '';
        api().showToast('Admin password updated!');
      } else {
        api().showToast(res.error || 'Could not update password.', true);
      }
    });

    $('#settings-logout-btn').addEventListener('click', () => {
      api().lockAdmin();
      api().showToast('Logged out of Admin.');
    });

    $('#set-test-google').addEventListener('click', () => {
      window.open(api().getGoogleReviewUrl(api().getState()), '_blank', 'noopener,noreferrer');
    });
    $('#set-edit-studio').addEventListener('click', () => switchTab('customization'));

    ['#set-notify-new', '#set-notify-daily', '#set-notify-weekly'].forEach(sel => {
      $(sel).addEventListener('change', () => {
        const next = loadSettings();
        next.notifyNew = $('#set-notify-new').checked;
        next.notifyDaily = $('#set-notify-daily').checked;
        next.notifyWeekly = $('#set-notify-weekly').checked;
        saveSettings(next);
        api().showToast('Notification preference saved.');
      });
    });

    $('#set-dl-feedback').addEventListener('click', () => {
      switchTab('feedback');
      setTimeout(() => { if ($('#export-feedback-csv-btn')) $('#export-feedback-csv-btn').click(); }, 50);
    });
    $('#set-dl-report').addEventListener('click', () => {
      switchTab('analytics');
      setTimeout(() => { if ($('#export-analytics-btn')) $('#export-analytics-btn').click(); }, 50);
    });
    $('#set-clear-data').addEventListener('click', () => {
      if (confirm('Clear all locally tracked analytics and feedback entries in this browser?')) {
        api().clearLocalData();
        api().showToast('Local analytics and feedback cleared.');
      }
    });

    const saveSbBtn = $('#set-sb-save');
    if (saveSbBtn) {
      saveSbBtn.addEventListener('click', () => {
        const supabaseUrl = ($('#set-sb-url').value || '').trim().replace(/\/+$/, '');
        const supabaseAnonKey = ($('#set-sb-key').value || '').trim();
        const tableName = ($('#set-sb-table').value || '').trim() || 'revstiq_visits';
        api().saveBackendConfig({ supabaseUrl, supabaseAnonKey, tableName });
        const st = $('#set-sb-status');
        if (st) {
          st.innerHTML = supabaseUrl && supabaseAnonKey
            ? 'Status: <strong>Configured (Cloud Supabase)</strong>'
            : 'Status: <strong>Not configured (Using local browser fallback)</strong>';
        }
        api().showToast('Backend database configuration saved.');
      });
    }

    const testSbBtn = $('#set-sb-test');
    if (testSbBtn) {
      testSbBtn.addEventListener('click', async () => {
        const st = $('#set-sb-status');
        if (st) st.textContent = 'Testing connection...';
        const bizId = api().getBusinessId(api().getState() || {});
        const res = await api().fetchVisitsFromBackend(bizId);
        if (res && res.ok && res.mode === 'supabase') {
          if (st) st.innerHTML = `Status: <strong>Connected! (${res.rows.length} visit records found)</strong>`;
          api().showToast('Supabase connection successful!');
        } else if (res && res.mode === 'local') {
          if (st) st.innerHTML = 'Status: <strong>Using local fallback (enter Supabase URL &amp; Key first)</strong>';
          api().showToast('Save Supabase URL and Anon Key to test cloud DB.', true);
        } else {
          if (st) st.innerHTML = `Status: <strong>Error — ${escapeHtml((res && res.error) || 'Connection failed')}</strong>`;
          api().showToast('Supabase connection failed.', true);
        }
      });
    }
  }

  // ══════════════════════════════════════════════════════════════
  // BOOTSTRAP
  // ══════════════════════════════════════════════════════════════
  let bound = false;
  function bindShell() {
    if (bound) return;
    bound = true;

    $$('.dash-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    $$('[data-switch-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.switchTab));
    });

    const sbLock = $('#sidebar-lock-btn');
    if (sbLock && api()) {
      sbLock.addEventListener('click', () => {
        api().lockAdmin();
        api().showToast('Admin panel locked.');
      });
    }

    const modal = $('#feedback-detail-modal');
    const modalClose = $('#fb-modal-close');
    if (modal && modalClose) {
      modalClose.addEventListener('click', () => modal.classList.add('hidden'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    }
  }

  window.REVSTIQ_DASHBOARD = {
    onShow: () => {
      bindShell();
      switchTab(activeTab || 'overview');
    },
    switchTab
  };
})();
