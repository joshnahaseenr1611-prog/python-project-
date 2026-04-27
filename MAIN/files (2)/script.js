/* ============================================================
   SMART CART ANALYZER — script.js
   Handles: search, API call, UI rendering, voice, dark mode,
            navigation, search history, about page
   ============================================================ */

const API_URL = 'http://127.0.0.1:5000/compare';

// ---- DOM REFS ----
const searchInput    = document.getElementById('searchInput');
const compareBtn     = document.getElementById('compareBtn');
const scanBtn        = document.getElementById('scanBtn');
const darkToggle     = document.getElementById('darkToggle');
const loadingOverlay = document.getElementById('loadingOverlay');
const resultsSection = document.getElementById('resultsSection');
const howSection     = document.getElementById('howSection');
const historySection = document.getElementById('historySection');
const aboutSection   = document.getElementById('aboutSection');
const summaryProduct = document.getElementById('summaryProduct');
const summaryBadges  = document.getElementById('summaryBadges');
const cardsGrid      = document.getElementById('cardsGrid');
const chartWrapper   = document.getElementById('chartWrapper');
const toast          = document.getElementById('toast');
const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const step3 = document.getElementById('step3');

// ---- PLATFORM CONFIG ----
const PLATFORMS = {
  Amazon:   { color: '#FF9900', class: 'card-amazon',   cta: 'cta-amazon',   dot: 'dot-amazon',   fillClass: 'fill-amazon',   emoji: '🛒' },
  Flipkart: { color: '#2874f0', class: 'card-flipkart', cta: 'cta-flipkart', dot: 'dot-flipkart', fillClass: 'fill-flipkart', emoji: '🏪' },
  Myntra:   { color: '#FF3F6C', class: 'card-myntra',   cta: 'cta-myntra',   dot: 'dot-myntra',   fillClass: 'fill-myntra',   emoji: '👗' },
};

// ---- DARK MODE ----
let isDark = true;
darkToggle.addEventListener('click', () => {
  isDark = !isDark;
  document.body.classList.toggle('light', !isDark);
  darkToggle.textContent = isDark ? '🌙' : '☀️';
});

// ---- TRENDING CHIPS ----
function setSearch(term) {
  showHome();
  searchInput.value = term;
  searchInput.focus();
}

// ---- ENTER KEY ----
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') triggerCompare();
});
compareBtn.addEventListener('click', triggerCompare);

// ============================================================
// NAVIGATION
// ============================================================
const ALL_SECTIONS = ['hero', 'resultsSection', 'howSection', 'historySection', 'aboutSection'];

function hideAllSections() {
  document.querySelector('.hero').style.display      = 'none';
  resultsSection.style.display  = 'none';
  howSection.style.display      = 'none';
  historySection.style.display  = 'none';
  aboutSection.style.display    = 'none';
  document.querySelector('.site-footer').style.display = 'none';
}

function setActiveNav(id) {
  document.querySelectorAll('.header-nav a').forEach(a => a.classList.remove('nav-active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('nav-active');
}

function showHome() {
  document.querySelector('.hero').style.display      = 'flex';
  resultsSection.style.display  = 'none';
  howSection.style.display      = 'block';
  historySection.style.display  = 'none';
  aboutSection.style.display    = 'none';
  document.querySelector('.site-footer').style.display = 'block';
  setActiveNav('navHome');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showHistory() {
  hideAllSections();
  historySection.style.display = 'block';
  document.querySelector('.site-footer').style.display = 'block';
  setActiveNav('navHistory');
  renderHistoryPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAbout() {
  hideAllSections();
  aboutSection.style.display = 'block';
  document.querySelector('.site-footer').style.display = 'block';
  setActiveNav('navAbout');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// SEARCH HISTORY (localStorage)
// ============================================================
const HISTORY_KEY = 'smartcart_history';
const MAX_HISTORY  = 20;

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch { return []; }
}

function saveToHistory(data) {
  let history = loadHistory();
  // Remove duplicate product (case-insensitive)
  history = history.filter(h => h.product.toLowerCase() !== data.product.toLowerCase());
  // Add new entry at top
  history.unshift({
    product:  data.product,
    cheapest: data.cheapest,
    fastest:  data.fastest,
    best:     data.best,
    results:  data.results,
    time:     Date.now(),
  });
  // Trim to max
  history = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function deleteHistoryItem(index) {
  let history = loadHistory();
  history.splice(index, 1);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistoryPage();
}

function clearHistory() {
  if (confirm('Clear all search history?')) {
    localStorage.removeItem(HISTORY_KEY);
    renderHistoryPage();
  }
}

function renderHistoryPage() {
  const history    = loadHistory();
  const listEl     = document.getElementById('historyList');
  const emptyEl    = document.getElementById('historyEmpty');
  const clearBtn   = document.getElementById('clearHistoryBtn');

  listEl.innerHTML = '';

  if (history.length === 0) {
    listEl.style.display   = 'none';
    emptyEl.style.display  = 'block';
    if (clearBtn) clearBtn.style.display = 'none';
    return;
  }

  listEl.style.display  = 'flex';
  emptyEl.style.display = 'none';
  if (clearBtn) clearBtn.style.display = 'inline-block';

  history.forEach((entry, i) => {
    const cheapestPrice = entry.results[entry.cheapest]?.price;
    const timeStr       = formatTimeAgo(entry.time);
    const platforms     = Object.keys(entry.results).join(', ');

    const item = document.createElement('div');
    item.className = 'history-item';
    item.style.animationDelay = `${i * 0.05}s`;
    item.innerHTML = `
      <div class="history-left">
        <div class="history-num">${i + 1}</div>
        <div>
          <div class="history-product">${escapeHtml(entry.product)}</div>
          <div class="history-meta">
            <span>🕐 ${timeStr}</span>
            <span>🏆 Best: ${entry.best}</span>
            <span>💚 Cheapest: ${entry.cheapest}</span>
            <span>⚡ Fastest: ${entry.fastest}</span>
          </div>
        </div>
      </div>
      <div class="history-right">
        ${cheapestPrice ? `<div class="history-price">from ₹${formatPrice(cheapestPrice)}</div>` : ''}
        <button class="history-replay-btn" onclick="replaySearch(${i})">↻ Compare Again</button>
        <button class="history-delete-btn" onclick="deleteHistoryItem(${i})" title="Remove">✕</button>
      </div>
    `;
    listEl.appendChild(item);
  });
}

function replaySearch(index) {
  const history = loadHistory();
  const entry   = history[index];
  if (!entry) return;
  showHome();
  searchInput.value = entry.product;
  // Re-render with cached data instantly
  renderResults(entry);
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  resultsSection.style.display = 'block';
  howSection.style.display     = 'none';
}

function formatTimeAgo(timestamp) {
  const diff = Date.now() - timestamp;
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

// ---- VOICE SEARCH ----
scanBtn.addEventListener('click', () => {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    showToast('Voice search not supported in this browser');
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;

  scanBtn.classList.add('listening');
  recognition.start();

  recognition.onresult = e => {
    searchInput.value = e.results[0][0].transcript;
    scanBtn.classList.remove('listening');
  };
  recognition.onerror = () => {
    scanBtn.classList.remove('listening');
    showToast('Voice search failed. Try again.');
  };
  recognition.onend = () => scanBtn.classList.remove('listening');
});

// ---- MAIN FLOW ----
async function triggerCompare() {
  const product = searchInput.value.trim();
  if (!product) {
    showToast('⚠️ Please enter a product name!');
    searchInput.focus();
    return;
  }
  showLoading();
  try {
    const data = await fetchComparison(product);
    hideLoading();
    saveToHistory(data);
    renderResults(data);
  } catch (err) {
    hideLoading();
    showToast('❌ ' + (err.message || 'Could not fetch results. Is the backend running?'));
  }
}

// ---- API CALL ----
async function fetchComparison(product) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }
  return res.json();
}

// ---- LOADING ANIMATION ----
let loadingTimer = null;
function showLoading() {
  loadingOverlay.style.display = 'flex';
  step1.className = 'step';
  step2.className = 'step';
  step3.className = 'step';
  step1.classList.add('active');
  loadingTimer = setTimeout(() => {
    step1.className = 'step done';
    step2.classList.add('active');
  }, 600);
  loadingTimer = setTimeout(() => {
    step2.className = 'step done';
    step3.classList.add('active');
  }, 1200);
}
function hideLoading() {
  clearTimeout(loadingTimer);
  loadingOverlay.style.display = 'none';
}

// ---- RENDER RESULTS ----
function renderResults(data) {
  resultsSection.style.display = 'block';
  howSection.style.display     = 'none';
  historySection.style.display = 'none';
  aboutSection.style.display   = 'none';
  document.querySelector('.hero').style.display = 'none';
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setActiveNav('navHome');

  summaryProduct.innerHTML = `
    ${escapeHtml(data.product)}
    <span>Comparing across ${Object.keys(data.results).length} platforms</span>
  `;
  summaryBadges.innerHTML = `
    <div class="badge badge-green">💚 Cheapest: ${data.cheapest}</div>
    <div class="badge badge-blue">⚡ Fastest: ${data.fastest}</div>
    <div class="badge badge-gold">🏆 Best: ${data.best}</div>
  `;

  cardsGrid.innerHTML = '';
  const platforms = Object.entries(data.results);

  platforms.forEach(([name, info], i) => {
    const cfg = PLATFORMS[name] || {};
    const isCheapest = data.cheapest === name;
    const isFastest  = data.fastest  === name;
    const isBest     = data.best     === name;

    const cardClasses = [
      'platform-card', cfg.class || '',
      isBest     ? 'best-deal' : '',
      isCheapest ? 'cheapest'  : '',
      isFastest  ? 'fastest'   : '',
    ].filter(Boolean).join(' ');

    const miniBadges = [
      isCheapest ? '<span class="mini-badge mini-green">💚 Cheapest</span>' : '',
      isFastest  ? '<span class="mini-badge mini-blue">⚡ Fastest</span>'   : '',
      isBest     ? '<span class="mini-badge mini-gold">🏆 Best</span>'      : '',
    ].join('');

    const starsHtml     = renderStars(info.rating);
    const deliveryLabel = info.delivery <= 2 ? 'delivery-fast' : 'delivery-slow';
    const deliveryText  = info.delivery === 1 ? '1 day' : `${info.delivery} days`;

    const card = document.createElement('div');
    card.className = cardClasses;
    card.style.animationDelay = `${i * 0.1}s`;
    card.innerHTML = `
      <div class="card-header">
        <div class="platform-logo">
          <span class="platform-dot ${cfg.dot}"></span>
          ${cfg.emoji || ''} ${name}
        </div>
        <div class="card-badges">${miniBadges}</div>
      </div>
      <div class="card-price">₹${formatPrice(info.price)}</div>
      <div class="card-price-note">Inclusive of all taxes</div>
      <div class="card-stats">
        <div class="stat-row">
          <span class="stat-label">🚚 Delivery</span>
          <span class="stat-value"><span class="delivery-chip ${deliveryLabel}">${deliveryText}</span></span>
        </div>
        <div class="stat-row">
          <span class="stat-label">⭐ Rating</span>
          <span class="stat-value">
            <span class="stars">${starsHtml}</span>
            <span class="rating-num">${info.rating}/5</span>
          </span>
        </div>
        <div class="stat-row">
          <span class="stat-label">📦 Stock</span>
          <span class="stat-value" style="color:var(--green)">In Stock</span>
        </div>
      </div>
      <button class="card-cta ${cfg.cta}" onclick="openPlatform('${name}', '${escapeHtml(data.product)}')">
        View on ${name} →
      </button>
    `;
    cardsGrid.appendChild(card);
  });

  renderChart(data.results);
}

// ---- BAR CHART ----
function renderChart(results) {
  chartWrapper.innerHTML = '';
  const entries  = Object.entries(results);
  const maxPrice = Math.max(...entries.map(([, v]) => v.price));

  entries.forEach(([name, info]) => {
    const cfg = PLATFORMS[name] || {};
    const pct = Math.round((info.price / maxPrice) * 100);
    const row = document.createElement('div');
    row.className = 'chart-bar-row';
    row.innerHTML = `
      <div class="chart-bar-label">${name}</div>
      <div class="chart-bar-track">
        <div class="chart-bar-fill ${cfg.fillClass}" data-pct="${pct}">
          ₹${formatPrice(info.price)}
        </div>
      </div>
    `;
    chartWrapper.appendChild(row);
  });

  requestAnimationFrame(() => {
    document.querySelectorAll('.chart-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.pct + '%';
    });
  });
}

// ---- HELPERS ----
function renderStars(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star ${i <= Math.round(rating) ? 'filled' : 'empty'}">★</span>`;
  }
  return html;
}

function formatPrice(n) {
  return Number(n).toLocaleString('en-IN');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPlatform(platform, product) {
  const q = encodeURIComponent(product);
  const urls = {
    Amazon:   `https://www.amazon.in/s?k=${q}`,
    Flipkart: `https://www.flipkart.com/search?q=${q}`,
    Myntra:   `https://www.myntra.com/${q}`,
  };
  window.open(urls[platform] || '#', '_blank', 'noopener');
}

function resetSearch() {
  showHome();
}

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

