/**
 * JustPlay App - Page Loader & Core Functions
 * Dynamically loads modular page content
 */

// ===== PAGE LOADING SYSTEM =====
const VALID_PAGES = ['home', 'matches', 'stadiums', 'tourneys', 'profile', 'teams'];
const PAGE_PATH = 'pages/';
let currentPage = 'home';
let pageHistory = [];
let _handlingPopState = false;
let _lastVisitedPage = null;

function _buildPageUrl(page) {
  return `${window.location.pathname}${window.location.search}#${encodeURIComponent(page)}`;
}

function loadPage(page, pushHistory = true) {
  if (!VALID_PAGES.includes(page)) {
    console.warn(`Invalid page: ${page}`);
    return;
  }

  if (pushHistory && currentPage !== page) {
    const lastHistoryPage = pageHistory[pageHistory.length - 1];
    if (lastHistoryPage !== currentPage) {
      pageHistory.push(currentPage);
    }
    if (!_handlingPopState && window.history && typeof window.history.pushState === 'function') {
      window.history.pushState({ page }, '', _buildPageUrl(page));
    }
  }

  if (currentPage !== page) {
    _lastVisitedPage = currentPage;
  }

  currentPage = page;

  const contentDiv = document.getElementById('content');
  if (!contentDiv) {
    console.error('Content container #content not found');
    return;
  }

  fetch(`${PAGE_PATH}${page}.html`)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .then(html => {
      contentDiv.innerHTML = html;
      updateNavActive(page);
      initPageFunctions(page);
      window.scrollTo(0, 0);
    })
    .catch(error => {
      console.error(`Page load error: ${page}`, error);
      contentDiv.innerHTML = `<div style="padding:40px 20px; text-align:center;"><p style="color:var(--text-muted);">Failed to load page</p></div>`;
    });
}

function updateNavActive(page) {
  document.querySelectorAll('.bottom-nav .nav-tab').forEach(tab => {
    tab.classList.remove('active');
    if (tab.getAttribute('data-page') === page) {
      tab.classList.add('active');
    }
  });
}

function initPageFunctions(page) {
  // Attach event listeners for page-specific functionality
  
  // Match filters
  if (page === 'matches') {
    const filterBtns = document.querySelectorAll('[id^="mf-"]');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        filterMatches(this.id.replace('mf-', ''));
      });
    });
  }

  // Stadium search
  if (page === 'stadiums') {
    const search = document.getElementById('stadium-search');
    if (search) {
      search.addEventListener('input', function() {
        const query = this.value.toLowerCase();
        document.querySelectorAll('[data-stadium-id]').forEach(s => {
          s.style.display = s.textContent.toLowerCase().includes(query) ? 'block' : 'none';
        });
      });
    }
  }

  // Tournament filters
  if (page === 'tourneys') {
    const treeBtns = document.querySelectorAll('[id^="tourney-filter-"]');
    treeBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        filterTournaments(this.id.replace('tourney-filter-', ''));
      });
    });
  }

  // Teams search
  if (page === 'teams') {
    const search = document.getElementById('teams-search');
    if (search) {
      search.addEventListener('input', function() {
        const query = this.value.toLowerCase();
        document.querySelectorAll('[data-team-id]').forEach(t => {
          t.style.display = t.textContent.toLowerCase().includes(query) ? 'block' : 'none';
        });
      });
    }
  }

  // FAB buttons
  document.querySelectorAll('[data-fab-action]').forEach(btn => {
    btn.addEventListener('click', function() {
      handleFabAction(this.getAttribute('data-fab-action'));
    });
  });

  setupModalHandlers();
}

function setupModalHandlers() {
  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', function(e) {
      if (e.target === this) this.classList.remove('open');
    });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    }
  });
}

// ===== FILTER FUNCTIONS =====
function filterMatches(type) {
  document.querySelectorAll('[id^="mf-"]').forEach(b => {
    b.style.background = 'transparent';
    b.style.color = 'var(--text-muted)';
    b.style.fontWeight = '500';
  });
  const active = document.getElementById(`mf-${type}`);
  if (active) {
    active.style.background = '#2dd4bf';
    active.style.color = '#0a1f1c';
    active.style.fontWeight = '700';
  }

  const matchList = document.getElementById('matches-list');
  if (matchList) {
    matchList.querySelectorAll('[data-match-type]').forEach(m => {
      m.style.display = (type === 'all' || m.getAttribute('data-match-type') === type) ? 'block' : 'none';
    });
  }
}

function filterTournaments(status) {
  document.querySelectorAll('[id^="tourney-filter-"]').forEach(b => {
    b.style.background = 'transparent';
    b.style.color = 'var(--text-muted)';
    b.style.fontWeight = '500';
  });
  const active = document.getElementById(`tourney-filter-${status}`);
  if (active) {
    active.style.background = '#2dd4bf';
    active.style.color = '#0a1f1c';
    active.style.fontWeight = '700';
  }

  const tourneyList = document.getElementById('tourneys-list');
  if (tourneyList) {
    tourneyList.querySelectorAll('[data-tourney-status]').forEach(t => {
      t.style.display = (status === 'all' || t.getAttribute('data-tourney-status') === status) ? 'block' : 'none';
    });
  }
}

// ===== NAVIGATION =====
function navigateTo(page, pushHistory = true) {
  const pageMap = {
    'home': 'home', 'map': 'stadiums', 'matches': 'matches',
    'teams': 'teams', 'tourneys': 'tourneys', 'profile': 'profile'
  };
  loadPage(pageMap[page] || page, pushHistory);
}

if (typeof window.goBack !== 'function') {
  window.goBack = function goBack() {
    let prev = null;

    // Skip invalid/duplicate entries to get the real previous app page.
    while (pageHistory.length > 0) {
      const candidate = pageHistory.pop();
      if (candidate && candidate !== currentPage) {
        prev = candidate;
        break;
      }
    }

    if (prev) {
      navigateTo(prev, false);
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({ page: prev }, '', _buildPageUrl(prev));
      }
      return;
    }

    if (_lastVisitedPage && _lastVisitedPage !== currentPage) {
      navigateTo(_lastVisitedPage, false);
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({ page: _lastVisitedPage }, '', _buildPageUrl(_lastVisitedPage));
      }
      return;
    }

    navigateTo('home', false);
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState({ page: 'home' }, '', _buildPageUrl('home'));
    }
  };
}

// ===== MODALS =====
function openCreateMatchModal() {
  const m = document.getElementById('create-match-modal');
  if (m) m.classList.add('open');
}

function closeCreateMatchModal() {
  const m = document.getElementById('create-match-modal');
  if (m) m.classList.remove('open');
}

function openAddStadiumModal() {
  const m = document.getElementById('add-stadium-modal');
  if (m) m.classList.add('open');
}

function closeAddStadiumModal() {
  const m = document.getElementById('add-stadium-modal');
  if (m) m.classList.remove('open');
}

function closeBookingConfirm() {
  const m = document.getElementById('booking-confirm-modal');
  if (m) m.classList.remove('open');
}

function showBookingConfirm(stadiumName, date, time, price, code) {
  document.getElementById('confirm-stadium-name').textContent = stadiumName;
  document.getElementById('confirm-date').textContent = date;
  document.getElementById('confirm-slot').textContent = time;
  document.getElementById('confirm-price').textContent = `$${price}`;
  document.getElementById('confirm-code').textContent = code;
  const m = document.getElementById('booking-confirm-modal');
  if (m) m.classList.add('open');
}

// ===== FAB HANDLERS =====
function handleFabAction(action) {
  switch(action) {
    case 'create-match': openCreateMatchModal(); break;
    case 'create-tournament': openCreateTourneyModal(); break;
    case 'create-team': openCreateTeamPage(); break;
  }
}

function openCreateTourneyModal() {
  const m = document.getElementById('create-tourney-modal');
  if (m) m.classList.add('open');
  else navigateTo('create-tournament');
}

function openCreateTeamPage() {
  const p = document.getElementById('page-create-team');
  if (p) {
    p.style.display = 'block';
    p.scrollIntoView({ behavior: 'smooth' });
  }
}

function closeCreateTeamPage() {
  const p = document.getElementById('page-create-team');
  if (p) p.style.display = 'none';
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, icon = '✅', duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-message').textContent = message;
  toast.style.display = 'flex';
  setTimeout(() => { toast.style.display = 'none'; }, duration);
}

// ===== FORM HANDLERS =====
function createMatch() {
  const title = document.getElementById('new-match-title').value;
  const stadium = document.getElementById('new-match-stadium').value;
  const date = document.getElementById('new-match-date').value;
  const time = document.getElementById('new-match-time').value;

  if (!title || !stadium || !date || !time) {
    showToast('Fill all required fields', '⚠️');
    return;
  }

  fetch('api/create_match.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, stadium, date, time })
  })
  .then(r => r.json())
  .then(d => {
    if (d.success) {
      showToast('Match created!', '✅');
      closeCreateMatchModal();
      document.getElementById('new-match-title').value = '';
      loadPage('matches');
    } else {
      showToast(d.message || 'Failed', '❌');
    }
  })
  .catch(e => showToast('Error: ' + e.message, '❌'));
}

function addStadium() {
  const name = document.getElementById('new-stadium-name').value;
  const address = document.getElementById('new-stadium-address').value;
  const price = document.getElementById('new-stadium-price').value;
  const surface = document.getElementById('new-stadium-surface').value;

  if (!name || !address || !price || !surface) {
    showToast('Fill all required fields', '⚠️');
    return;
  }

  fetch('api/create_stadium.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, address, price, surface })
  })
  .then(r => r.json())
  .then(d => {
    if (d.success) {
      showToast('Stadium added!', '✅');
      closeAddStadiumModal();
      document.getElementById('new-stadium-name').value = '';
    } else {
      showToast(d.message || 'Failed', '❌');
    }
  })
  .catch(e => showToast('Error: ' + e.message, '❌'));
}

// ===== THEME TOGGLE =====
function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('justplay-theme', isDark ? 'dark' : 'light');
  const icon = document.getElementById('theme-toggle-app');
  if (icon) icon.textContent = isDark ? '☀️' : '🌙';
}

function initTheme() {
  if (localStorage.getItem('justplay-theme') === 'dark') {
    document.body.classList.add('dark-mode');
    const icon = document.getElementById('theme-toggle-app');
    if (icon) icon.textContent = '☀️';
  }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
  initTheme();
  setupModalHandlers();

  const startHash = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
  const startPage = VALID_PAGES.includes(startHash) ? startHash : 'home';

  if (window.history && typeof window.history.replaceState === 'function') {
    window.history.replaceState({ page: startPage }, '', _buildPageUrl(startPage));
  }

  window.addEventListener('popstate', function(event) {
    const statePage = event.state && event.state.page;
    const hashPage = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
    const targetPage = VALID_PAGES.includes(statePage) ? statePage : (VALID_PAGES.includes(hashPage) ? hashPage : 'home');

    if (targetPage === currentPage) return;

    if (pageHistory.length > 0) pageHistory.pop();

    _handlingPopState = true;
    loadPage(targetPage, false);
    _handlingPopState = false;
  });

  loadPage(startPage, false);

  // Hide loading screen
  setTimeout(() => {
    const screen = document.getElementById('loading-screen');
    if (screen) screen.classList.add('hidden');
  }, 2000);
});
