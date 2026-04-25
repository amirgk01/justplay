// ===================================================================
//  JUSTPLAY – Football Match Organizer
//  app.js – Core application logic with MongoDB API integration
// ===================================================================

// Auto-detect base path (works in subdirectory like /justplay/ or at root /)
const _basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'));
// PHP backend via WAMP — api.php handles all routes
const API_BASE = window.location.origin + _basePath + '/api.php';

// ==================== DATA (loaded from API) ====================

let stadiums = [];
let matches = [];
let currentUser = null;
let users = [];
let selectedAvatarDataUrl = null;
let loginAvatarDataUrl = null;

const LOCAL_MATCHES_KEY = 'justplay_local_matches';

// Safe localStorage wrapper — handles Tracking Prevention errors
const safeStorage = {
  getItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      console.warn('localStorage.getItem blocked:', key);
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      console.warn('localStorage.setItem blocked:', key);
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn('localStorage.removeItem blocked:', key);
    }
  }
};

const FALLBACK_STADIUMS = [
  {
    _id: 'dz-5juillet',
    name: 'Stade du 5 Juillet 1962',
    city: 'Algiers',
    capacity: 80000,
    latitude: 36.7372,
    longitude: 3.0536,
    address: 'Algiers',
    price: 1500,
    rating: 4.8,
    surface: 'Grass',
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop',
    images: ['https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop'],
    amenities: ['💡 Floodlights', '🅿️ Parking'],
    slots: ['08:00', '10:00', '14:00', '16:00', '18:00', '20:00'],
    unavailableSlots: []
  },
  {
    _id: 'dz-omar-hamadi',
    name: 'Stade Omar Hamadi',
    city: 'Algiers',
    capacity: 10000,
    latitude: 36.775,
    longitude: 3.0583,
    address: 'Algiers',
    price: 900,
    rating: 4.4,
    surface: 'Grass',
    image: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop',
    images: ['https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop'],
    amenities: ['💡 Floodlights'],
    slots: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'],
    unavailableSlots: []
  },
  {
    _id: 'dz-miloud-hadefi',
    name: 'Stade Miloud Hadefi',
    city: 'Oran',
    capacity: 20000,
    latitude: 35.6987,
    longitude: -0.6349,
    address: 'Oran',
    price: 1200,
    rating: 4.7,
    surface: 'Grass',
    image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop',
    images: ['https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop'],
    amenities: ['💡 Floodlights', '🅿️ Parking'],
    slots: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'],
    unavailableSlots: []
  },
  {
    _id: 'stade-20-aout-1955',
    name: "Stade 20 Août 1955",
    address: "Route de Sétif, 100 Boulevard Houari Boumédiène, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.0667,
    longitude: 4.7667,
    price: 800,
    rating: 4.8,
    surface: "Grass",
    image: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop"
    ],
    amenities: ["💡 Floodlights", "🚿 Showers", "🅿️ Parking", "🏪 Snack Bar", "👕 Changing Rooms", "📹 CCTV"],
    slots: ["08:00", "10:00", "14:00", "16:00", "18:00", "20:00", "22:00"],
    unavailableSlots: ["10:00", "18:00"],
    description: "Historic stadium in the heart of BBA. Natural grass and great atmosphere."
  },
  {
    _id: 'complexe-sportif-el-mokrani',
    name: "Complexe Sportif El Mokrani",
    address: "El Mokrani Sports Complex, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.0732,
    longitude: 4.7611,
    price: 800,
    rating: 4.5,
    surface: "Turf",
    image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop"
    ],
    amenities: ["💡 Floodlights", "🅿️ Parking", "🏪 Canteen", "📶 Free WiFi"],
    slots: ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"],
    unavailableSlots: ["13:00"],
    description: "Modern artificial turf field near the university."
  },
  {
    _id: 'stade-bouzidi',
    name: "Stade Bouzidi (Stade Bouzidi Messaoud)",
    address: "Tribunal administratif, El Anasser, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.06953,
    longitude: 4.76017,
    price: 900,
    rating: 4.9,
    surface: "Grass",
    image: "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop"
    ],
    amenities: ["💡 Floodlights", "🚿 Showers", "🅿️ Parking", "🏪 Restaurant", "👕 Lockers", "📹 CCTV", "🎵 Sound System", "📶 Free WiFi"],
    slots: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
    unavailableSlots: ["08:00", "14:00"],
    description: "Top-tier facility with professional amenities."
  },
  {
    _id: 'arena-5-juillet',
    name: "Arena 5 Juillet (Sports Hall 5 Juillet)",
    address: "Centre Ville, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.0732,
    longitude: 4.7611,
    price: 900,
    rating: 4.6,
    surface: "Turf",
    image: "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop"
    ],
    amenities: ["💡 Floodlights", "🚿 Showers", "🅿️ Parking", "👕 Changing Rooms"],
    slots: ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
    unavailableSlots: ["16:00", "20:00"],
    description: "Popular spot for evening matches."
  },
  {
    _id: 'salle-omnisports-bba',
    name: "Salle Omnisports BBA (Multi-purpose Sports Hall)",
    address: "Salle Omnisports, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.07501,
    longitude: 4.76136,
    price: 800,
    rating: 4.9,
    surface: "Indoor",
    image: "https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600&h=400&fit=crop"
    ],
    amenities: ["❄️ Air Conditioned", "🚿 Showers", "🅿️ Parking", "🏪 Café", "👕 Lockers", "📹 CCTV", "📶 Free WiFi", "🎵 Music"],
    slots: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"],
    unavailableSlots: ["12:00"],
    description: "Premium indoor facility. Play futsal in comfort."
  },
  {
    _id: 'terrain-el-anasser',
    name: "Terrain El Anasser (El Anasser Ground)",
    address: "El Anasser, Bordj Bou Arreridj",
    city: 'Bordj Bou Arreridj',
    latitude: 36.0397,
    longitude: 4.8183,
    price: 700,
    rating: 4.3,
    surface: "Grass",
    image: "https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=600&h=400&fit=crop",
    images: [
        "https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop"
    ],
    amenities: ["💡 Floodlights", "🅿️ Parking", "🏖️ Beach View"],
    slots: ["09:00", "11:00", "15:00", "17:00", "19:00"],
    unavailableSlots: [],
    description: "Affordable pitch with a great view of the mountains."
  }
];

// ==================== LOCAL STORAGE HELPERS ====================

function getSavedUser() {
  const saved = safeStorage.getItem('justplay_currentUser') || safeStorage.getItem('justplay_user');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      return null;
    }
  }
  return null;
}

function saveCurrentUser(user) {
  if (user) {
    safeStorage.setItem('justplay_currentUser', JSON.stringify(user));
    safeStorage.setItem('justplay_user', JSON.stringify(user));
  } else {
    safeStorage.removeItem('justplay_currentUser');
    safeStorage.removeItem('justplay_user');
  }
}

function clearCurrentUser() {
  safeStorage.removeItem('justplay_currentUser');
  safeStorage.removeItem('justplay_user');
}

function getLocalMatches() {
  try {
    const raw = safeStorage.getItem(LOCAL_MATCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function logout() {
  if (confirm('Are you sure you want to log out?')) {
    clearCurrentUser();
    // Redirect to the landing page (marketing page)
    window.location.href = 'index.html';
  }
}

const playerNames = [
  "Ahmed K.", "Youssef A.", "Omar B.", "Khalid M.", "Ali R.",
  "Hassan S.", "Samir L.", "Nabil F.", "Karim D.", "Mehdi T.",
  "Rami H.", "Amine Z.", "Bilal J.", "Walid N.", "Fares G.",
  "Rachid Q.", "Sofiane P.", "Mourad E.", "Tarek W.", "Ziad V."
];

// ==================== API HELPERS ====================

// Backend available when served through WAMP/Apache (port 80/8080/3000), not Live Server
const _backendAvailable = !['5500', '5501', '5502'].includes(window.location.port);

async function apiGet(endpoint) {
  if (!_backendAvailable) return null;
  try {
    const token = safeStorage.getItem('justplay_token') || safeStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`${API_BASE}${endpoint}`, { headers });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`GET ${endpoint} failed:`, err.message);
    return null;
  }
}

async function apiPost(endpoint, data) {
  if (!_backendAvailable) return { error: 'offline' };
  try {
    const token = safeStorage.getItem('justplay_token') || safeStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      let errText = `API error: ${res.status}`;
      try {
        const errData = await res.json();
        errText = errData.error || errData.message || errText;
      } catch (e) {
        // ignore JSON parse errors
      }
      throw new Error(errText);
    }
    return await res.json();
  } catch (err) {
    console.warn(`POST ${endpoint} failed:`, err.message);
    return { error: err.message };
  }
}

async function apiPut(endpoint, data) {
  if (!_backendAvailable) return { error: 'offline' };
  try {
    const token = safeStorage.getItem('justplay_token') || safeStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      let errText = `API error: ${res.status}`;
      try {
        const errData = await res.json();
        errText = errData.error || errData.message || errText;
      } catch (e) {}
      throw new Error(errText);
    }
    return await res.json();
  } catch (err) {
    console.warn(`PUT ${endpoint} failed:`, err.message);
    return { error: err.message };
  }
}

async function apiDelete(endpoint) {
  if (!_backendAvailable) return null;
  try {
    const token = safeStorage.getItem('justplay_token') || safeStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`DELETE ${endpoint} failed:`, err.message);
    return null;
  }
}

// ==================== DATA LOADING ====================

async function loadStadiums() {
  const data = await apiGet('/stadiums');
  if (Array.isArray(data) && data.length > 0) {
    stadiums = data;
  } else {
    stadiums = [...FALLBACK_STADIUMS];
  }
  return stadiums;
}

async function loadMatches() {
  const data = await apiGet('/matches');
  let loadedMatches = [];
  
  if (Array.isArray(data) && data.length > 0) {
    loadedMatches = data;
  } else {
    loadedMatches = getLocalMatches();
  }

  // Frontend auto-delete matches where the time has ended
  const now = new Date();
  const validMatches = loadedMatches.filter(m => {
    if (!m.date) return true;
    const matchTime = m.time || '00:00';
    const matchDateStr = (m.date && m.date.includes('T')) ? m.date.split('T')[0] : m.date;
    // Replace hyphens with slashes if necessary to avoid timezone shifts, but ISO format usually works.
    const matchDateTime = new Date(`${matchDateStr}T${matchTime.length === 5 ? matchTime + ':00' : matchTime}`);
    return isNaN(matchDateTime.getTime()) || matchDateTime >= now;
  });

  matches = validMatches;
  allMatchesData = matches;

  // Sync back to local storage if offline filtering occurred
  if (!Array.isArray(data) || data.length === 0) {
    if (validMatches.length !== loadedMatches.length) {
      safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(validMatches));
    }
  }

  if (typeof renderMatchesList === 'function') {
    renderMatchesList();
  }
  return matches;
}

// Load users from backend
async function loadUsers() {
  const data = await apiGet('/users');
  if (data && Array.isArray(data)) {
    users = data;
    // Try to restore saved user from server list
    const savedUser = getSavedUser();
    if (savedUser && savedUser._id) {
      currentUser = users.find(u => u._id === savedUser._id) || savedUser;
    } else {
      currentUser = null;
    }
  } else {
    // Offline fallback: restore from localStorage
    const savedUser = getSavedUser();
    if (savedUser) currentUser = savedUser;
  }
  return users;
}

function getStadiumById(id) {
  const target = String(id);
  return stadiums.find(s => String(s._id || s.id) === target);
}

function getMatchById(id) {
  const target = String(id);
  return matches.find(m => String(m._id || m.id) === target);
}

// ==================== STATE ====================

let currentPage = 'home';
let pageHistory = [];
let currentStadium = null;
let currentMatch = null;
let map = null;
let miniMaps = {};
let mapMarkers = [];
let routingControl = null;
let userLocationMarker = null;
let currentMatchTab = 'all';
var allMatchesData = [];
let _isHandlingBrowserBack = false;
let _browserHistoryInitialized = false;
let _lastVisitedPage = null;

function _buildPageUrl(page) {
  return `${window.location.pathname}${window.location.search}#${encodeURIComponent(page)}`;
}

function _setupBrowserHistoryNavigation() {
  if (_browserHistoryInitialized) return;
  if (!window.history || typeof window.history.pushState !== 'function') return;

  const hashPage = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
  if (hashPage && document.getElementById(`page-${hashPage}`)) {
    currentPage = hashPage;
    navigateTo(hashPage, false);
  }

  window.history.replaceState({ page: currentPage }, '', _buildPageUrl(currentPage));

  window.addEventListener('popstate', (event) => {
    const statePage = event.state && event.state.page;
    const fromHash = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
    const targetPage = (statePage && document.getElementById(`page-${statePage}`))
      ? statePage
      : (fromHash && document.getElementById(`page-${fromHash}`) ? fromHash : 'home');

    if (targetPage === currentPage) return;

    if (pageHistory.length > 0) {
      pageHistory.pop();
    }

    _isHandlingBrowserBack = true;
    navigateTo(targetPage, false);
    _isHandlingBrowserBack = false;
  });

  _browserHistoryInitialized = true;
}

// ==================== NAVIGATION ====================

function navigateTo(page, pushHistory = true) {
  const previousPage = currentPage;

  if (pushHistory && previousPage !== page) {
    const lastHistoryPage = pageHistory[pageHistory.length - 1];
    if (lastHistoryPage !== previousPage) {
      pageHistory.push(previousPage);
    }
  }

  if (previousPage !== page) {
    _lastVisitedPage = previousPage;
  }

  currentPage = page;

  // Stop match chat polling when leaving match detail
  if (previousPage === 'match-detail' && page !== 'match-detail') {
    if (typeof stopMatchChatPolling === 'function') stopMatchChatPolling();
  }

  if (pushHistory && previousPage !== page && !_isHandlingBrowserBack && window.history && typeof window.history.pushState === 'function') {
    window.history.pushState({ page }, '', _buildPageUrl(page));
  }

  // Hide all pages — reset inline display since pages use inline display:none
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
    p.scrollTop = 0;  // Reset scroll position for the page container
  });

  // Show target page
  const targetPage = document.getElementById(`page-${page}`);
  if (targetPage) {
    targetPage.classList.add('active');
    // Chat room needs flex; all others need block
    targetPage.style.display = (page === 'chat-room') ? 'flex' : 'block';
    targetPage.scrollTop = 0;  // Ensure page scrolls to top
  }
  
  // Also scroll window to top
  window.scrollTo(0, 0);

  // Update nav
  document.querySelectorAll('.nav-item, .nav-tab').forEach(item =>
    item.classList.toggle('active', item.dataset.page === page)
  );

  // Show/hide bottom nav for detail pages
  // Always show bottom nav
  const bottomNav = document.getElementById('bottom-nav');
  if (bottomNav) bottomNav.style.display = 'flex';

  // Initialize map if we're going to the map page
  if (page === 'map') {
    setTimeout(initMap, 100);
    renderStadiumList();
  }

  // Refresh home team card and matches when navigating to home page
  if (page === 'home') {
    setTimeout(async () => {
      await loadMatches();
      renderHomeTeamCard();
      renderHomeMatches();
    }, 50);
  }

  // Update user name on page headers
  if (page === 'matches' || page === 'teams') {
    var _u = null;
    try { _u = JSON.parse(safeStorage.getItem('justplay_currentUser') || safeStorage.getItem('justplay_user') || 'null'); } catch(e) {}
    var _name = _u ? (_u.name || _u.username || 'Player') : 'Player';
    var _initial = _name[0].toUpperCase();
    var _avatar = _u ? (_u.avatar || '') : '';
    if (page === 'matches') {
      var _mn = document.getElementById('matches-user-name');
      var _ma = document.getElementById('matches-user-avatar');
      if (_mn) _mn.textContent = _name;
      if (_ma) {
        if (_avatar) {
          _ma.style.backgroundImage = 'url(' + _avatar + ')';
          _ma.style.backgroundSize = 'cover';
          _ma.style.backgroundPosition = 'center';
          _ma.textContent = '';
        } else {
          _ma.style.backgroundImage = '';
          _ma.textContent = _initial;
        }
      }
    }
    if (page === 'teams') {
      var _tn = document.getElementById('teams-user-name');
      var _ta = document.getElementById('teams-user-avatar');
      if (_tn) _tn.textContent = _name;
      if (_ta) {
        if (_avatar) {
          _ta.style.backgroundImage = 'url(' + _avatar + ')';
          _ta.style.backgroundSize = 'cover';
          _ta.style.backgroundPosition = 'center';
          _ta.textContent = '';
        } else {
          _ta.style.backgroundImage = '';
          _ta.textContent = _initial;
        }
      }
    }
  }

  // Re-render matches list when navigating to matches page
  if (page === 'matches') {
    renderMatchesList();
    loadMatches();
    var fab = document.getElementById('fab-create-match');
    if(fab) fab.style.display = 'flex';
  } else {
    var fab = document.getElementById('fab-create-match');
    if(fab) fab.style.display = 'none';
  }

  // Populate create-match page form when navigating there
  if (page === 'create-match') {
    if (typeof renderCreateMatchForm === 'function') renderCreateMatchForm();
    // Reset match type
    selectedMatchType = 'public';
    currentMatchCode = '';
    selectMatchType('public');
    var cmCodeDisp = document.getElementById('cm-code-display');
    if (cmCodeDisp) cmCodeDisp.textContent = '------';
    // Populate stadium dropdown
    var cmStadSel = document.getElementById('cm-stadium');
    if (cmStadSel) {
      cmStadSel.innerHTML = '<option value="">Select a stadium...</option>' +
        stadiums.map(function(s) {
          return '<option value="' + (s._id || s.id) + '">' + s.name + ' — ' + s.price + ' DA/hr</option>';
        }).join('');
    }
    // Set default date
    var cmDate = document.getElementById('cm-date');
    if (cmDate) {
      var tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      cmDate.value = tomorrow.toISOString().split('T')[0];
    }
    var cmTime = document.getElementById('cm-time');
    if (cmTime) cmTime.value = '18:00';
  }

  // Load profile stats when navigating to profile
  if (page === 'profile') {
    updateProfileHeader();
    if (typeof loadProfileStats === 'function') setTimeout(loadProfileStats, 50);
  }

  // Populate edit-profile form when navigating there
  if (page === 'edit-profile') {
    setTimeout(() => renderEditProfile(), 50);
  }

  // Render teams list when navigating to teams page
  if (page === 'teams') {
    setTimeout(() => renderTeamsList(), 50);
  }

  // Load tournaments when navigating to tourneys page
  if (page === 'tourneys') {
    if (typeof loadTourneys === 'function') setTimeout(loadTourneys, 50);
    // Update role banner
    var roleEl = document.getElementById('tourneys-role-text');
    if (roleEl && currentUser) {
      var r = currentUser.role || 'player';
      roleEl.textContent = r.charAt(0).toUpperCase() + r.slice(1);
    }
  }

  // Populate stadium dropdown on create-tournament page
  if (page === 'create-tournament') {
    if (typeof populateTournamentStadiums === 'function') setTimeout(populateTournamentStadiums, 50);
  }

  // Load owner dashboard data dynamically
  if (page === 'owner-dashboard') {
    if (typeof loadOwnerDashboard === 'function') setTimeout(loadOwnerDashboard, 50);
  }

  // Load notifications dynamically
  if (page === 'notifications') {
    if (typeof loadNotifications === 'function') setTimeout(loadNotifications, 50);
  }

  // Scroll to top
  window.scrollTo(0, 0);
}

function goBack() {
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
  } else {
    navigateTo('home', false);
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState({ page: 'home' }, '', _buildPageUrl('home'));
    }
  }
}

function showSection(section) {
  navigateTo(section);
}

function goToCreateMatchPage() {
  openCreateMatchModal();
}

// ==================== MAP ====================

function getStadiumCoordinates(stadium) {
  const lat = stadium?.latitude ?? stadium?.lat;
  const lng = stadium?.longitude ?? stadium?.lng;
  return [Number(lat), Number(lng)];
}

function clearMapRoute() {
  if (routingControl && map) {
    map.removeControl(routingControl);
    routingControl = null;
  }
}

function drawRouteToStadium(stadiumId) {
  const stadium = getStadiumById(stadiumId);
  if (!stadium) {
    showToast('⚠️', 'Stadium not found for routing.');
    return;
  }

  if (!navigator.geolocation) {
    showToast('⚠️', 'Geolocation is not supported in this browser.');
    return;
  }

  if (!(window.L && L.Routing)) {
    showToast('⚠️', 'Routing library failed to load.');
    return;
  }

  const [stadiumLat, stadiumLng] = getStadiumCoordinates(stadium);
  if (!Number.isFinite(stadiumLat) || !Number.isFinite(stadiumLng)) {
    showToast('⚠️', 'Selected stadium has invalid coordinates.');
    return;
  }

  showToast('📍', 'Getting your location for route...');
  navigator.geolocation.getCurrentPosition((position) => {
    const userLat = position.coords.latitude;
    const userLng = position.coords.longitude;

    if (userLocationMarker) {
      map.removeLayer(userLocationMarker);
      userLocationMarker = null;
    }

    userLocationMarker = L.marker([userLat, userLng]).addTo(map).bindPopup('📌 Your current location');

    clearMapRoute();
    routingControl = L.Routing.control({
      waypoints: [
        L.latLng(userLat, userLng),
        L.latLng(stadiumLat, stadiumLng)
      ],
      routeWhileDragging: false,
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      showAlternatives: false,
      lineOptions: {
        styles: [{ color: '#34d399', weight: 6, opacity: 0.9 }]
      },
      createMarker: () => null
    }).addTo(map);

    showToast('🧭', `Route ready to ${stadium.name}`);
  }, (error) => {
    let message = 'Unable to get your location.';
    if (error && error.code === 1) message = 'Location permission denied.';
    if (error && error.code === 2) message = 'Location unavailable.';
    if (error && error.code === 3) message = 'Location request timed out.';
    showToast('❌', message);
  }, {
    enableHighAccuracy: true,
    timeout: 10000
  });
}

function initMap() {
  if (map) {
    map.invalidateSize();
    return;
  }

  map = L.map('map', {
    zoomControl: false,
    attributionControl: false
  }).setView([36.4, 3.2], 6);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19
  }).addTo(map);

  L.control.zoom({ position: 'topright' }).addTo(map);

  // Custom green marker icon
  const greenIcon = L.divIcon({
    className: '',
    html: `<div style="
      width: 36px; height: 36px;
      background: linear-gradient(135deg, #059669, #10b981);
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.29);
      border: 2px solid white;
    "><span style="transform: rotate(45deg); font-size: 16px;">⚽</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });

  stadiums.forEach(stadium => {
    const [lat, lng] = getStadiumCoordinates(stadium);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const city = stadium.city || stadium.address || 'Unknown city';
    const capacity = stadium.capacity ? stadium.capacity.toLocaleString() : 'N/A';

    const marker = L.marker([lat, lng], { icon: greenIcon })
      .addTo(map)
      .bindPopup(`
        <div style="min-width: 180px;">
          <div class="popup-title">${stadium.name}</div>
          <div class="popup-info">🏙️ ${city}</div>
          <div class="popup-info">👥 Capacity: ${capacity}</div>
          <div class="popup-price">${stadium.price} DA/hr</div>
          <div class="popup-btn" onclick="drawRouteToStadium('${stadium._id}')">🧭 Route from My Location</div>
          <div class="popup-btn" onclick="openStadiumDetail('${stadium._id}')">View Details</div>
        </div>
      `);

    mapMarkers.push({ marker, stadium });
  });

  if (mapMarkers.length > 0) {
    const bounds = L.latLngBounds(mapMarkers.map(({ stadium }) => getStadiumCoordinates(stadium)));
    map.fitBounds(bounds.pad(0.2));
  }
}

function initMiniMap(containerId, lat, lng, name) {
  if (miniMaps[containerId]) {
    miniMaps[containerId].remove();
    delete miniMaps[containerId];
  }

  const miniMap = L.map(containerId, {
    zoomControl: false,
    attributionControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false
  }).setView([lat, lng], 15);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19
  }).addTo(miniMap);

  const icon = L.divIcon({
    className: '',
    html: `<div style="
      width: 28px; height: 28px;
      background: linear-gradient(135deg, #059669, #10b981);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 12px rgba(16,185,129,0.3);
      border: 2px solid white;
    "><span style="font-size: 12px;">⚽</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  L.marker([lat, lng], { icon }).addTo(miniMap);
  miniMaps[containerId] = miniMap;
}

function filterStadiums(query) {
  const q = query.toLowerCase();
  const filtered = stadiums.filter(s =>
    (s.name || '').toLowerCase().includes(q) ||
    (s.address || '').toLowerCase().includes(q) ||
    (s.city || '').toLowerCase().includes(q)
  );
  renderStadiumList(filtered);
}

// ==================== RENDERERS ====================

function renderFeaturedStadiums() {
  const container = document.getElementById('featured-stadiums');
  if (!container) return;
  container.innerHTML = stadiums.slice(0, 4).map(s => `
    <div class="stadium-card" onclick="openStadiumDetail('${s._id}')">
      <img class="stadium-card-img" src="${s.image}" alt="${s.name}" loading="lazy">
      <div class="stadium-card-body">
        <div class="stadium-card-name">${s.name}</div>
        <div class="stadium-card-location">📍 ${s.city || s.address || 'Unknown city'} · 👥 ${s.capacity ? s.capacity.toLocaleString() : 'N/A'}</div>
        <div class="stadium-card-footer">
          <div class="stadium-price">${s.price} DA<span>/hr</span></div>
          <div class="stadium-rating">⭐ ${s.rating}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function renderHomeMatches() {
  const container = document.getElementById('home-next-match');
  if (!container) return;
  const upcomingMatches = matches.filter(m => m.status !== 'past').slice(0, 3);
  container.innerHTML = upcomingMatches.map(m => renderMatchCard(m)).join('');
}

function renderMatchCard(m) {
  // Defensive checks for missing properties
  if (!m || typeof m !== 'object') return '';
  if (!m.players) m.players = [];
  if (!m.maxPlayers) m.maxPlayers = 10;
  if (!m.date) m.date = new Date().toISOString().split('T')[0];
  if (!m.time) m.time = '00:00';
  if (!m.status) m.status = 'open';
  if (!m.type) m.type = 'public';
  if (m.fee === undefined) m.fee = 0;

  const stadium = getStadiumById(m.stadiumId) || m._stadium;
  const dateStr = formatDate(m.date);
  const spotsLeft = m.maxPlayers - m.players.length;
  
  // Fallback title: use provided title or generate from stadium + date
  const title = m.title || (stadium ? `Match at ${stadium.name}` : `Match on ${dateStr}`);

  const avatars = m.players.slice(0, 3).map((name) => {
    const initials = name.split(' ').map(n => n[0]).join('');
    return `<div class="player-avatar">${initials}</div>`;
  }).join('');

  const moreCount = m.players.length > 3 ? m.players.length - 3 : 0;
  const matchId = m._id || m.id;

  return `
    <div class="match-card" onclick="openMatchDetail('${matchId}')">
      <div class="match-card-header">
        <div class="match-card-title">${title}</div>
        <div style="display:flex;align-items:center;gap:6px;">
          ${m.type === 'private'
            ? '<span style="background:#fff8e6;color:#7a5a00;font-size:10px;font-weight:700;padding:3px 8px;border-radius:8px;">🔒 Private</span>'
            : '<span style="background:#e6faf8;color:#0f8a7e;font-size:10px;font-weight:700;padding:3px 8px;border-radius:8px;">🌍 Public</span>'
          }
          <span class="match-status ${m.status}">${m.status === 'open' ? `${spotsLeft} spots` : m.status === 'full' ? 'Full' : 'Soon'}</span>
        </div>
      </div>
      <div class="match-card-info">
        <div class="match-info-item">
          <span class="match-info-icon">🏟️</span>
          ${stadium ? stadium.name : 'Unknown'}
        </div>
        <div class="match-info-item">
          <span class="match-info-icon">📅</span>
          ${dateStr}
        </div>
        <div class="match-info-item">
          <span class="match-info-icon">⏰</span>
          ${m.time}
        </div>
        ${m.fee > 0 ? `<div class="match-info-item"><span class="match-info-icon">💰</span> ${m.fee} DA</div>` : ''}
      </div>
      <div class="match-card-footer">
        <div class="match-players">
          <div class="player-avatars">
            ${avatars}
            ${moreCount > 0 ? `<div class="player-avatar more">+${moreCount}</div>` : ''}
          </div>
          <span class="player-count">${m.players.length}/${m.maxPlayers}</span>
        </div>
        ${m.status === 'open' ? (m.type === 'private'
          ? `<div style="display:flex; gap:6px; width:100%;">
               <button type="button" class="btn btn-primary" style="padding: 10px 14px; flex:1; font-size: 0.85rem;" onclick="event.stopPropagation(); joinPrivateMatch('${matchId}', false)">🔒 Join</button>
               <button type="button" class="btn btn-secondary" style="padding: 10px 14px; flex:1; background:rgba(45, 212, 191, 0.1); border:1px solid #2dd4bf; color:#2dd4bf; font-size: 0.85rem;" onclick="event.stopPropagation(); joinPrivateMatch('${matchId}', true)">👥 Team</button>
             </div>`
          : `<div style="display:flex; gap:6px; width:100%;">
               <button type="button" class="btn btn-primary" style="padding: 10px 14px; flex:1; font-size: 0.85rem;" onclick="event.stopPropagation(); joinMatchById('${matchId}', false)">Join</button>
               <button type="button" class="btn btn-secondary" style="padding: 10px 14px; flex:1; background:rgba(45, 212, 191, 0.1); border:1px solid #2dd4bf; color:#2dd4bf; font-size: 0.85rem;" onclick="event.stopPropagation(); joinMatchById('${matchId}', true)">👥 Team</button>
             </div>`
        ) : ''}
      </div>
    </div>
  `;
}

function renderCompactMatchCard(m) {
  var stadium = getStadiumById(m.stadiumId) || m._stadium;
  var dateStr = formatDate(m.date);
  var spotsLeft = m.maxPlayers - m.players.length;
  var isFull = spotsLeft <= 0;
  var matchId = m._id || m.id;
  var isPrivate = m.type === 'private';

  var badge = isPrivate
    ? '<span style="font-size:9px;font-weight:700;padding:2px 8px;border-radius:8px;background:#fff8e6;color:#7a5a00;">🔒 Private</span>'
    : '<span style="font-size:9px;font-weight:700;padding:2px 8px;border-radius:8px;background:#e6faf8;color:#0f8a7e;">🌍 Public</span>';

  var joinBtn;
  if (isFull) {
    joinBtn = '<button disabled style="background:#888;color:#fff;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:not-allowed;width:100%;">FULL</button>';
  } else if (isPrivate) {
    joinBtn = '<button type="button" onclick="event.stopPropagation(); joinPrivateMatch(\'' + matchId + '\', false)" style="background:#2dd4bf;color:#0f2420;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:pointer;width:100%;">JOIN</button>';
  } else {
    joinBtn = '<button type="button" onclick="event.stopPropagation(); joinMatchById(\'' + matchId + '\', false)" style="background:#2dd4bf;color:#0f2420;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:pointer;width:100%;">JOIN</button>';
  }

  var teamBtn;
  if (isPrivate) {
    teamBtn = '<button type="button" onclick="event.stopPropagation(); joinPrivateMatch(\'' + matchId + '\', true)" style="background:transparent;color:var(--text,#1a2e1a);border:0.5px solid var(--border,#e8f5e9);border-radius:10px;padding:9px 4px;font-size:11px;font-weight:600;cursor:pointer;width:100%;">👥 TEAM</button>';
  } else {
    teamBtn = '<button type="button" onclick="event.stopPropagation(); joinMatchById(\'' + matchId + '\', true)" style="background:transparent;color:var(--text,#1a2e1a);border:0.5px solid var(--border,#e8f5e9);border-radius:10px;padding:9px 4px;font-size:11px;font-weight:600;cursor:pointer;width:100%;">👥 TEAM</button>';
  }

  return '<div style="' +
    'background:var(--card,#fff);' +
    'border-radius:16px;' +
    'border:0.5px solid var(--border,#e8f5e9);' +
    'overflow:hidden;' +
    'display:flex;flex-direction:column;cursor:pointer;" ' +
    'onclick="openMatchDetail(\'' + matchId + '\')">' +
    '<div style="padding:10px 12px;border-bottom:0.5px solid var(--border,#e8f5e9);display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
    '<span style="font-size:14px;font-weight:700;color:var(--text,#1a2e1a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%;">' +
    (m.title || 'Match') + '</span>' + badge + '</div>' +
    '<div style="padding:10px 12px;flex:1;">' +
    '<div style="font-size:11px;margin-bottom:4px;color:var(--text-muted,#7a9a7a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🏟️ ' + (stadium ? stadium.name : 'Unknown') + '</div>' +
    '<div style="font-size:11px;margin-bottom:4px;color:var(--text-muted,#7a9a7a);">📅 ' + dateStr + '</div>' +
    '<div style="font-size:11px;margin-bottom:10px;color:var(--text-muted,#7a9a7a);">⏰ ' + m.time + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;">' +
    '<span style="font-size:14px;font-weight:700;color:' + (isFull ? '#e74c3c' : '#2dd4bf') + ';">' + (isFull ? 'Full' : spotsLeft + ' spots') + '</span>' +
    '<span style="font-size:11px;color:var(--text-muted,#7a9a7a);">' + m.players.length + '/' + m.maxPlayers + '</span>' +
    '</div></div>' +
    '<div style="padding:0 10px 10px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
    joinBtn + teamBtn + '</div></div>';
}

function renderMatchesList() {
  var container = document.getElementById('matches-list');
  if (!container) return;

  var data = allMatchesData && allMatchesData.length > 0
    ? allMatchesData : matches;

  var filtered = data.slice();

  if (currentMatchTab === 'open') {
    filtered = filtered.filter(function(m) {
      return m.status === 'open';
    });
  } else if (currentMatchTab === 'my' || currentMatchTab === 'mine') {
    var currentUserName = currentUser ? currentUser.name : null;
    filtered = currentUserName
      ? filtered.filter(function(m) {
          var players = m.players || [];
          return players.indexOf(currentUserName) !== -1;
        })
      : [];
  } else if (currentMatchTab === 'past') {
    filtered = filtered.filter(function(m) {
      return new Date(m.date || m.date_time) < new Date();
    });
  }

  container.style.display = 'grid';
  container.style.gridTemplateColumns = '1fr 1fr';
  container.style.gap = '12px';

  if (filtered.length === 0) {
    container.style.display = 'block';
    container.innerHTML =
      '<div style="text-align:center;padding:40px 20px;">' +
      '<div style="font-size:48px;">⚽</div>' +
      '<div style="font-size:16px;font-weight:700;color:var(--text,#1a2e1a);margin-top:12px;">No matches found</div>' +
      '<div style="font-size:13px;color:var(--text-muted,#7a9a7a);margin-top:6px;">Create or join a match!</div>' +
      '<button onclick="openCreateMatchModal()" style="margin-top:16px;background:#2dd4bf;color:#0f2420;border:none;border-radius:20px;padding:10px 24px;font-size:14px;font-weight:700;cursor:pointer;">+ Create Match</button></div>';
    return;
  }

  container.innerHTML = filtered.map(function(m) {
    if (m.players && typeof m.players[0] === 'string' && m.maxPlayers) {
      return renderCompactMatchCard(m);
    }
    return buildMatchCard(m);
  }).join('');
}

function buildMatchCard(match) {
  var joined = 0;
  var needed = 10;
  var title = match.title || 'Match';
  var stadiumName = 'Unknown';
  var dateStr = 'TBD';
  var timeStr = '00:00';

  if (match.players && match.maxPlayers) {
    joined = match.players.length;
    needed = match.maxPlayers;
    var stadium = getStadiumById(match.stadiumId) || match._stadium;
    stadiumName = stadium ? stadium.name : 'Unknown';
    dateStr = formatDate(match.date || match.date_time);
    timeStr = match.time || '00:00';
  } else {
    joined = parseInt(match.players_joined || 0);
    needed = parseInt(match.players_needed || 10);
    stadiumName = match.stadium_name || 'Unknown';
    if (match.date_time) {
      var d = new Date(match.date_time);
      dateStr = d.toLocaleDateString('en-GB', {
        weekday: 'short', month: 'short', day: 'numeric'
      });
      timeStr = d.toLocaleTimeString('en-GB', {
        hour: '2-digit', minute: '2-digit'
      });
    }
  }

  var spots = needed - joined;
  var isFull = spots <= 0;
  var isPrivate = match.type === 'private';
  var matchId = match._id || match.id || 0;

  var badge = isPrivate
    ? '<span style="font-size:9px;font-weight:700;padding:2px 8px;border-radius:8px;background:#fff8e6;color:#7a5a00;">🔒 Private</span>'
    : '<span style="font-size:9px;font-weight:700;padding:2px 8px;border-radius:8px;background:#e6faf8;color:#0f8a7e;">🌍 Public</span>';

  var joinBtn = isFull
    ? '<button disabled style="background:#888;color:#fff;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:not-allowed;width:100%;">FULL</button>'
    : isPrivate
      ? '<button onclick="event.stopPropagation();joinPrivateMatch(\'' + matchId + '\',false)" style="background:#2dd4bf;color:#0f2420;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:pointer;width:100%;">JOIN</button>'
      : '<button onclick="event.stopPropagation();joinMatchById(\'' + matchId + '\',false)" style="background:#2dd4bf;color:#0f2420;border:none;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;cursor:pointer;width:100%;">JOIN</button>';

  var teamBtn = isPrivate
    ? '<button onclick="event.stopPropagation();joinPrivateMatch(\'' + matchId + '\',true)" style="background:transparent;color:var(--text,#1a2e1a);border:0.5px solid var(--border,#e6faf8);border-radius:10px;padding:9px 4px;font-size:11px;font-weight:600;cursor:pointer;width:100%;">👥 TEAM</button>'
    : '<button onclick="event.stopPropagation();joinMatchById(\'' + matchId + '\',true)" style="background:transparent;color:var(--text,#1a2e1a);border:0.5px solid var(--border,#e6faf8);border-radius:10px;padding:9px 4px;font-size:11px;font-weight:600;cursor:pointer;width:100%;">👥 TEAM</button>';

  return '<div style="background:var(--card,#fff);border-radius:16px;border:0.5px solid var(--border,#e6faf8);overflow:hidden;display:flex;flex-direction:column;cursor:pointer;" ' +
    'onclick="openMatchDetail(\'' + matchId + '\')">' +

    '<div style="padding:10px 12px;border-bottom:0.5px solid var(--border,#e6faf8);display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
    '<span style="font-size:14px;font-weight:700;color:var(--text,#1a2e1a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%;">' +
    title + '</span>' + badge + '</div>' +

    '<div style="padding:10px 12px;flex:1;">' +
    '<div style="font-size:11px;margin-bottom:3px;color:var(--text-muted,#7a9a7a);">🏟️ ' + stadiumName + '</div>' +
    '<div style="font-size:11px;margin-bottom:3px;color:var(--text-muted,#7a9a7a);">📅 ' + dateStr + '</div>' +
    '<div style="font-size:11px;margin-bottom:8px;color:var(--text-muted,#7a9a7a);">⏰ ' + timeStr + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;">' +
    '<span style="font-size:14px;font-weight:700;color:' + (isFull ? '#e74c3c' : '#2dd4bf') + ';">' +
    (isFull ? 'Full' : spots + ' spots') + '</span>' +
    '<span style="font-size:11px;color:var(--text-muted,#7a9a7a);">' + joined + '/' + needed + '</span></div></div>' +

    '<div style="padding:0 10px 10px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
    joinBtn + teamBtn + '</div></div>';
}

function renderStadiumList(list) {
  list = list || stadiums;
  const container = document.getElementById('stadium-list');
  if (!container) return;
  container.innerHTML = list.map(s => `
    <div class="stadium-list-item" onclick="openStadiumDetail('${s._id}')">
      <img class="stadium-list-img" src="${s.image}" alt="${s.name}" loading="lazy">
      <div class="stadium-list-info">
        <div class="stadium-list-name">${s.name}</div>
        <div class="stadium-list-address">📍 ${s.city || s.address || 'Unknown city'}</div>
        <div class="stadium-list-price">👥 ${s.capacity ? s.capacity.toLocaleString() : 'N/A'} · ${s.price} DA/hr · ⭐ ${s.rating}</div>
      </div>
    </div>
  `).join('');
}

function renderOwnerStadiums() {
  const container = document.getElementById('owner-stadiums');
  if (!container) return;

  const owned = stadiums.filter(s => currentUser && s.ownerId && s.ownerId === currentUser._id);

  if (owned.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏟️</div>
        <div class="empty-state-title">No Stadiums Yet</div>
        <div class="empty-state-desc">You haven't added any stadiums. Click the "+ Add New" button to get started.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = owned.map(s => `
    <div class="owner-stadium-card">
      <img class="owner-stadium-img" src="${s.image}" alt="${s.name}" loading="lazy">
      <div class="owner-stadium-body">
        <div class="owner-stadium-name">${s.name}</div>
        <div class="owner-stadium-status">✅ Active · ${s.price} DA/hr</div>
        <div class="owner-actions">
          <button type="button" class="btn btn-secondary" onclick="showToast('✏️', 'Edit mode coming soon!')">✏️ Edit</button>
          <button type="button" class="btn btn-secondary" onclick="showToast('📅', 'Slot manager coming soon!')">📅 Slots</button>
          <button type="button" class="btn btn-secondary" onclick="openStadiumDetail('${s._id}')">👁️ View</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ==================== STADIUM DETAIL ====================

function openStadiumDetail(id) {
  currentStadium = getStadiumById(id);
  if (!currentStadium) return;

  document.getElementById('stadium-detail-img').src = currentStadium.image;
  document.getElementById('stadium-detail-img').alt = currentStadium.name || 'Stadium image';
  document.getElementById('stadium-detail-name').textContent = currentStadium.name;
  document.getElementById('stadium-address-text').textContent = currentStadium.city || currentStadium.address || 'Unknown city';
  document.getElementById('stadium-detail-price').textContent = `${currentStadium.price} DA`;
  document.getElementById('stadium-detail-rating').textContent = `⭐ ${currentStadium.rating}`;
  document.getElementById('stadium-detail-surface').textContent = currentStadium.surface;

  // Render time slots
  const slotsContainer = document.getElementById('stadium-time-slots');
  slotsContainer.innerHTML = currentStadium.slots.map(slot => {
    const isUnavailable = currentStadium.unavailableSlots.includes(slot);
    return `<div class="time-slot ${isUnavailable ? 'unavailable' : ''}" onclick="${isUnavailable ? '' : 'selectTimeSlot(this)'}">${slot}</div>`;
  }).join('');

  // Render amenities
  const amenitiesContainer = document.getElementById('stadium-amenities');
  amenitiesContainer.innerHTML = currentStadium.amenities.map(a =>
    `<div class="amenity-item"><span class="amenity-icon">${a.split(' ')[0]}</span>${a.split(' ').slice(1).join(' ')}</div>`
  ).join('');

  navigateTo('stadium-detail');

  // Init mini map
  setTimeout(() => {
    const [lat, lng] = getStadiumCoordinates(currentStadium);
    initMiniMap('stadium-mini-map', lat, lng, currentStadium.name);
  }, 300);
}

function selectTimeSlot(el) {
  document.querySelectorAll('#stadium-time-slots .time-slot').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
}

async function bookStadium() {
  const selectedSlot = document.querySelector('#stadium-time-slots .time-slot.selected');
  if (!selectedSlot) {
    showToast('⚠️', 'Please select a time slot first!');
    return;
  }

  const time = selectedSlot.textContent;
  const stadiumId = currentStadium._id || currentStadium.id;

  // If stadium comes from local fallback data (non-numeric id), do local booking directly.
  if (!Number.isFinite(Number(stadiumId))) {
    const unavailable = Array.isArray(currentStadium.unavailableSlots) ? [...currentStadium.unavailableSlots] : [];
    if (!unavailable.includes(time)) unavailable.push(time);
    currentStadium.unavailableSlots = unavailable;

    const idx = stadiums.findIndex(s => String(s._id || s.id) === String(stadiumId));
    if (idx >= 0) stadiums[idx] = { ...stadiums[idx], unavailableSlots: unavailable };

    showToast('✅', `Booked ${currentStadium.name} at ${time} (offline mode)!`);
    openStadiumDetail(stadiumId);
    return;
  }

  const result = await apiPost(`/stadiums/${stadiumId}/book`, { time });

  if (result && !result.error) {
    showToast('✅', `Booked ${currentStadium.name} at ${time}!`);
    // Update local data with the updated stadium from server
    currentStadium = result.stadium;
    const idx = stadiums.findIndex(s => String(s._id || s.id) === String(stadiumId));
    if (idx >= 0) stadiums[idx] = { ...stadiums[idx], ...result.stadium };
    // Refresh the UI to show the slot as unavailable (red)
    openStadiumDetail(currentStadium._id || currentStadium.id);
  } else {
    // API failed: keep app usable by booking locally.
    const unavailable = Array.isArray(currentStadium.unavailableSlots) ? [...currentStadium.unavailableSlots] : [];
    if (!unavailable.includes(time)) unavailable.push(time);
    currentStadium.unavailableSlots = unavailable;

    const idx = stadiums.findIndex(s => String(s._id || s.id) === String(stadiumId));
    if (idx >= 0) stadiums[idx] = { ...stadiums[idx], unavailableSlots: unavailable };

    showToast('✅', `Booked ${currentStadium.name} at ${time} (offline mode)!`);
    openStadiumDetail(stadiumId);
  }
}

function openStadiumFromMatch() {
  if (currentMatch) {
    const stadium = getStadiumById(currentMatch.stadiumId);
    if (stadium) openStadiumDetail(stadium._id);
  }
}

// ==================== PROFILE HELPERS ====================

function renderEditProfile() {
  // Show login message if no user is logged in
  if (!currentUser) {
    const editForm = document.querySelector('[id^="page-edit-profile"]');
    if (editForm) {
      const body = editForm.querySelector('.dash-panel-body');
      if (body) {
        body.innerHTML = `
          <div style="text-align:center; padding:40px; color:var(--text-muted,#7a9a7a);">
            <div style="font-size:48px; margin-bottom:16px;">🔐</div>
            <h2 style="margin-bottom:8px; color:var(--text,#0f2420);">Login Required</h2>
            <p style="margin-bottom:24px;">You need to be logged in to edit your profile.</p>
            <button class="btn btn-primary" onclick="navigateTo('login')">🔓 Log In</button>
            <button class="btn btn-secondary" style="margin-top:8px;" onclick="navigateTo('register')">📝 Sign Up</button>
          </div>
        `;
      }
    }
    return;
  }
  
  // Normal profile editing for logged-in users
  document.getElementById('edit-name').value = currentUser.name || '';
  document.getElementById('edit-email').value = currentUser.email || '';
  document.getElementById('edit-phone').value = currentUser.phone || '';
  // select position if present
  const pos = currentUser.position || '';
  const select = document.getElementById('edit-position');
  if (select) {
    Array.from(select.options).forEach(opt => opt.selected = (opt.text === pos));
  }
  document.getElementById('edit-bio').value = currentUser.bio || '';
  // avatar preview
  const editAvatarEl = document.getElementById('edit-profile-avatar');
  if (editAvatarEl) {
    if (selectedAvatarDataUrl) {
      editAvatarEl.style.backgroundImage = `url(${selectedAvatarDataUrl})`;
      editAvatarEl.textContent = '';
      editAvatarEl.style.backgroundSize = 'cover';
      editAvatarEl.style.backgroundPosition = 'center';
      editAvatarEl.style.backgroundRepeat = 'no-repeat';
      editAvatarEl.style.backgroundColor = 'transparent';
    } else if (currentUser.avatar) {
      editAvatarEl.style.backgroundImage = `url(${currentUser.avatar})`;
      editAvatarEl.textContent = '';
      editAvatarEl.style.backgroundSize = 'cover';
      editAvatarEl.style.backgroundPosition = 'center';
      editAvatarEl.style.backgroundRepeat = 'no-repeat';
    } else {
      editAvatarEl.style.backgroundImage = '';
      editAvatarEl.textContent = (currentUser.name || '').split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
      editAvatarEl.style.backgroundColor = '';
    }
  }
}

async function saveProfile() {
  const name = document.getElementById('edit-name').value.trim();
  const email = document.getElementById('edit-email').value.trim();
  const phone = document.getElementById('edit-phone').value.trim();
  const position = document.getElementById('edit-position').value;
  const bio = document.getElementById('edit-bio').value.trim();

  const payload = { name, email, phone, position, bio };
  // include avatar if changed
  if (selectedAvatarDataUrl) payload.avatar = selectedAvatarDataUrl;
  else if (currentUser && currentUser.avatar) payload.avatar = currentUser.avatar;

  // If currentUser has an _id, update existing user, otherwise create
  if (currentUser && currentUser._id) {
    const res = await apiPut(`/users/${currentUser._id}`, payload);
    if (res && !res.error) {
      currentUser = res;
      selectedAvatarDataUrl = null;
      showToast('✅', 'Profile updated');
      // reflect in UI (profile header)
      updateProfileHeader();
      // refresh users from API to ensure latest state
      await loadUsers();
      renderEditProfile();
    } else if (res && (res.error === 'offline' || res.error.includes('404') || res.error.includes('405'))) {
      currentUser = { ...currentUser, ...payload };
      saveCurrentUser(currentUser);
      selectedAvatarDataUrl = null;
      showToast('⚠️', 'Offline mode: Profile updated locally');
      updateProfileHeader();
      renderEditProfile();
    } else {
      const msg = (res && res.error) ? res.error : 'Failed to update profile';
      showToast('❌', msg);
    }
  } else {
    const res = await apiPost('/users', payload);
    if (res && !res.error) {
      currentUser = res;
      showToast('✅', 'Profile created');
      await loadUsers();
      renderEditProfile();
    } else if (res && (res.error === 'offline' || res.error.includes('404') || res.error.includes('405'))) {
      currentUser = { ...payload, _id: 'local_' + Date.now() };
      saveCurrentUser(currentUser);
      users.push(currentUser);
      showToast('⚠️', 'Offline mode: Profile created locally');
      updateProfileHeader();
      renderEditProfile();
    } else {
      const msg = (res && res.error) ? res.error : 'Failed to create profile';
      showToast('❌', msg);
    }
  }
}

// ==================== POSITION LIMITS ====================

function getPositionLimits(maxPlayers) {
  if (maxPlayers <= 10) return { goalkeeper: 2, defender: 4, midfielder: 2, striker: 2 };
  if (maxPlayers <= 14) return { goalkeeper: 2, defender: 6, midfielder: 4, striker: 2 };
  return { goalkeeper: 2, defender: 8, midfielder: 6, striker: 6 };
}

function getPositionCounts(match) {
  const counts = { goalkeeper: 0, defender: 0, midfielder: 0, striker: 0 };
  (match.playerDetails || []).forEach(d => {
    const pos = (d.user_position || '').toLowerCase().trim();
    if (pos in counts) counts[pos]++;
  });
  return counts;
}

function renderPositionAvailability() {
  const container = document.getElementById('formation-availability');
  if (!container || !currentMatch) return;
  const limits = getPositionLimits(currentMatch.maxPlayers);
  const counts = getPositionCounts(currentMatch);
  const icons = { goalkeeper: '🧤', defender: '🛡️', midfielder: '🎯', striker: '⚡' };
  container.innerHTML = Object.keys(limits).map(pos => {
    const c = counts[pos] || 0, l = limits[pos], full = c >= l;
    return `<div class="position-pill${full ? ' full' : ''}">
      <span>${icons[pos]}</span>
      <span>${pos}</span>
      <span>${c}/${l}</span>
      ${full ? '<span>FULL</span>' : ''}
    </div>`;
  }).join('');
}

// ==================== MATCH DETAIL ====================

function openMatchDetail(id) {
  currentMatch = getMatchById(id);
  if (!currentMatch) return;

  const stadium = getStadiumById(currentMatch.stadiumId) || currentMatch._stadium;

  document.getElementById('match-detail-title').textContent = currentMatch.title;
  
  const descEl = document.getElementById('match-detail-description');
  if (descEl) {
    if (currentMatch.description) {
      descEl.textContent = currentMatch.description;
      descEl.style.display = 'block';
    } else {
      descEl.style.display = 'none';
    }
  }

  // Status badge
  const statusBadge = document.getElementById('match-detail-status-badge');
  if (statusBadge) {
    const status = (currentMatch.status || 'open').toLowerCase();
    const statusMap = {
      open: { text: 'OPEN', bg: 'rgba(45,212,191,0.12)', color: '#2dd4bf', border: 'rgba(45,212,191,0.3)' },
      full: { text: 'FULL', bg: 'rgba(231,76,60,0.1)', color: '#e74c3c', border: 'rgba(231,76,60,0.25)' },
      completed: { text: 'COMPLETED', bg: 'rgba(100,116,139,0.1)', color: '#64748b', border: 'rgba(100,116,139,0.25)' },
      cancelled: { text: 'CANCELLED', bg: 'rgba(100,116,139,0.1)', color: '#94a3b8', border: 'rgba(100,116,139,0.2)' }
    };
    const s = statusMap[status] || statusMap.open;
    statusBadge.textContent = s.text;
    statusBadge.style.cssText = `padding:5px 14px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:0.05em;background:${s.bg};color:${s.color};border:1px solid ${s.border};`;
  }

  // Meta
  const metaContainer = document.getElementById('match-detail-meta');
  metaContainer.innerHTML = `
    <div class="meta-item"><span>📅</span> ${formatDate(currentMatch.date)}</div>
    <div class="meta-item"><span>⏰</span> ${currentMatch.time}</div>
    <div class="meta-item"><span>👥</span> ${currentMatch.players.length}/${currentMatch.maxPlayers}</div>
    ${currentMatch.fee > 0 ? `<div class="meta-item"><span>💰</span> ${currentMatch.fee} DA</div>` : '<div class="meta-item"><span>🆓</span> Free</div>'}
    ${currentMatch.type === 'private' ? '<div class="meta-item"><span>🔒</span> Private</div>' : '<div class="meta-item"><span>🌐</span> Public</div>'}
  `;

  // Stadium info
  if (stadium) {
    document.getElementById('match-stadium-info').innerHTML = `
      <img class="stadium-list-img" src="${stadium.image}" alt="${stadium.name}" style="border-radius:12px;height:120px;object-fit:cover;width:100%;">
      <div style="margin-top:10px;">
        <div style="font-size:15px;font-weight:700;color:var(--text-light,#1a2e1a);margin-bottom:4px;">${stadium.name}</div>
        <div style="font-size:12px;color:var(--text-dim,#7a9a7a);margin-bottom:3px;">📍 ${stadium.address}</div>
        <div style="font-size:12px;font-weight:600;color:#2dd4bf;">${stadium.price} DA/hr · ⭐ ${stadium.rating}</div>
      </div>
    `;
  }

  // Rules
  const rulesContainer = document.getElementById('match-rules');
  rulesContainer.innerHTML = currentMatch.rules.map(r =>
    `<div class="rule-item"><span class="rule-icon">✅</span><span>${r}</span></div>`
  ).join('');

  // Players count
  const playerCount = document.getElementById('match-player-count');
  playerCount.textContent = `${currentMatch.players.length}/${currentMatch.maxPlayers}`;

  // Render the formation pitch view
  renderFormationView();

  // Show position availability
  renderPositionAvailability();
  toggleFormationListView();

  // Check if current user's position is full
  const userPosition = (currentUser?.position || '').toLowerCase().trim();
  let myPositionFull = false;
  if (userPosition) {
    const limits = getPositionLimits(currentMatch.maxPlayers);
    const counts = getPositionCounts(currentMatch);
    if (limits[userPosition] && (counts[userPosition] || 0) >= limits[userPosition]) {
      myPositionFull = true;
    }
  }

  // Join button state
  const joinBtn = document.getElementById('join-match-btn');
  const teamBtn = document.getElementById('join-team-btn');
  const currentUserName = currentUser?.name;
  const isJoined = currentUserName ? currentMatch.players.includes(currentUserName) : false;
  if (isJoined) {
    joinBtn.textContent = '✅ JOINED';
    joinBtn.className = 'md-btn-primary';
    joinBtn.style.opacity = '0.7';
    joinBtn.style.pointerEvents = 'none';
    joinBtn.style.background = 'rgba(45,212,191,0.15)';
    joinBtn.style.color = '#2dd4bf';
    joinBtn.style.boxShadow = 'none';
    if (teamBtn) teamBtn.style.display = 'none';
  } else if (!currentUserName) {
    joinBtn.textContent = '🔐 Login to Join';
    joinBtn.className = 'md-btn-primary';
    joinBtn.style.opacity = '0.8';
    joinBtn.style.pointerEvents = 'auto';
    joinBtn.style.background = '';
    joinBtn.style.color = '';
    joinBtn.style.boxShadow = '';
    if (teamBtn) teamBtn.style.display = 'none';
  } else if (currentMatch.status === 'full') {
    joinBtn.textContent = '🚫 Match is Full';
    joinBtn.className = 'md-btn-primary';
    joinBtn.style.opacity = '0.5';
    joinBtn.style.pointerEvents = 'none';
    joinBtn.style.background = 'rgba(100,116,139,0.1)';
    joinBtn.style.color = '#94a3b8';
    joinBtn.style.boxShadow = 'none';
    if (teamBtn) teamBtn.style.display = 'none';
  } else if (myPositionFull) {
    const posLabel = userPosition.charAt(0).toUpperCase() + userPosition.slice(1);
    joinBtn.textContent = `🚫 No ${posLabel} Spots`;
    joinBtn.className = 'md-btn-primary';
    joinBtn.style.opacity = '0.5';
    joinBtn.style.pointerEvents = 'none';
    joinBtn.style.background = 'rgba(231,76,60,0.1)';
    joinBtn.style.color = '#e74c3c';
    joinBtn.style.boxShadow = 'none';
    if (teamBtn) teamBtn.style.display = 'none';
  } else {
    joinBtn.textContent = '👤 Join Match';
    joinBtn.className = 'md-btn-primary';
    joinBtn.style.opacity = '1';
    joinBtn.style.pointerEvents = 'auto';
    joinBtn.style.background = '';
    joinBtn.style.color = '';
    joinBtn.style.boxShadow = '';
    if (teamBtn) {
      teamBtn.style.display = 'block';
      teamBtn.style.opacity = '1';
      teamBtn.style.pointerEvents = 'auto';
    }
  }

  // Leave match button (visible to joined players who are not the creator)
  const leaveBtn = document.getElementById('leave-match-btn');
  const isCreator = currentUserName && 
    (String(currentMatch.creator_id) === String(currentUser?._id || currentUser?.id) || currentMatch.players[0] === currentUserName);
  if (leaveBtn) {
    leaveBtn.style.display = (isJoined && !isCreator) ? 'block' : 'none';
  }

  // Cancel match button (only visible to creator)
  const cancelBtn = document.getElementById('cancel-match-btn');
  if (cancelBtn) {
    cancelBtn.style.display = isCreator ? 'block' : 'none';
  }

  // Match chat — visible to joined players
  const chatCard = document.getElementById('match-chat-card');
  if (chatCard) {
    if (isJoined) {
      chatCard.style.display = 'block';
      loadMatchChat();
      startMatchChatPolling();
    } else {
      chatCard.style.display = 'none';
      stopMatchChatPolling();
    }
  }

  navigateTo('match-detail');

  // Mini map
  if (stadium) {
    setTimeout(() => {
      const [lat, lng] = getStadiumCoordinates(stadium);
      initMiniMap('match-mini-map', lat, lng, stadium.name);
    }, 300);
  }
}

// ═══════════════════════════════════════════════════
// FORMATION / PITCH VIEW SYSTEM
// ═══════════════════════════════════════════════════

const FORMATIONS = {
  // 5v5 formations (4 outfield + 1 GK per team)
  '2-1-1': {
    total: 5,
    positions: [
      { role: 'GK', x: 50, y: 88 },
      { role: 'LB', x: 25, y: 70 },
      { role: 'RB', x: 75, y: 70 },
      { role: 'CM', x: 50, y: 52 },
      { role: 'ST', x: 50, y: 35 }
    ]
  },
  // 7v7 formations
  '3-2-1': {
    total: 7,
    positions: [
      { role: 'GK', x: 50, y: 88 },
      { role: 'LB', x: 20, y: 72 },
      { role: 'CB', x: 50, y: 74 },
      { role: 'RB', x: 80, y: 72 },
      { role: 'LM', x: 30, y: 52 },
      { role: 'RM', x: 70, y: 52 },
      { role: 'ST', x: 50, y: 33 }
    ]
  },
  // 11v11 formations
  '4-3-3': {
    total: 11,
    positions: [
      { role: 'GK', x: 50, y: 90 },
      { role: 'LB', x: 15, y: 75 },
      { role: 'CB', x: 38, y: 77 },
      { role: 'CB', x: 62, y: 77 },
      { role: 'RB', x: 85, y: 75 },
      { role: 'LM', x: 25, y: 55 },
      { role: 'CM', x: 50, y: 58 },
      { role: 'RM', x: 75, y: 55 },
      { role: 'LW', x: 20, y: 35 },
      { role: 'ST', x: 50, y: 30 },
      { role: 'RW', x: 80, y: 35 }
    ]
  },
  '4-4-2': {
    total: 11,
    positions: [
      { role: 'GK', x: 50, y: 90 },
      { role: 'LB', x: 15, y: 75 },
      { role: 'CB', x: 38, y: 77 },
      { role: 'CB', x: 62, y: 77 },
      { role: 'RB', x: 85, y: 75 },
      { role: 'LM', x: 15, y: 55 },
      { role: 'CM', x: 38, y: 57 },
      { role: 'CM', x: 62, y: 57 },
      { role: 'RM', x: 85, y: 55 },
      { role: 'ST', x: 38, y: 32 },
      { role: 'ST', x: 62, y: 32 }
    ]
  },
  '3-5-2': {
    total: 11,
    positions: [
      { role: 'GK', x: 50, y: 90 },
      { role: 'CB', x: 25, y: 76 },
      { role: 'CB', x: 50, y: 78 },
      { role: 'CB', x: 75, y: 76 },
      { role: 'LWB', x: 12, y: 55 },
      { role: 'CM', x: 35, y: 58 },
      { role: 'CM', x: 50, y: 52 },
      { role: 'CM', x: 65, y: 58 },
      { role: 'RWB', x: 88, y: 55 },
      { role: 'ST', x: 38, y: 32 },
      { role: 'ST', x: 62, y: 32 }
    ]
  }
};

function getAutoFormation(playerCount) {
  if (playerCount <= 5) return '2-1-1';
  if (playerCount <= 7) return '3-2-1';
  return '4-3-3';
}

// Map user-facing position names to formation role codes
const POSITION_ROLE_MAP = {
  'goalkeeper':  ['GK'],
  'defender':    ['CB', 'LB', 'RB', 'LWB', 'RWB'],
  'midfielder':  ['CM', 'LM', 'RM', 'CDM', 'CAM'],
  'attacker':    ['ST', 'LW', 'RW', 'CF'],
  'striker':     ['ST', 'CF', 'LW', 'RW'],
  'forward':     ['ST', 'CF', 'LW', 'RW']
};

function _getPlayerDetails() {
  // Build a map of player_name → { position, avatar, team } from playerDetails
  const details = currentMatch.playerDetails || [];
  const map = {};
  details.forEach(d => {
    map[d.player_name] = {
      position: (d.user_position || '').toLowerCase().trim(),
      avatar: d.user_avatar || '',
      team: d.team_name || ''
    };
  });
  return map;
}

function _roleMatchesPosition(role, userPosition) {
  if (!userPosition) return true; // no preferred position = matches anything
  const validRoles = POSITION_ROLE_MAP[userPosition];
  if (!validRoles) return true;
  return validRoles.includes(role);
}

function _assignPlayersToPositions(players, positions, detailsMap) {
  // Smart assignment: place players in their preferred position first
  const slots = positions.map((pos, i) => ({ ...pos, index: i, player: null }));
  const unassigned = [];

  // Pass 1: assign players whose preferred position matches a slot
  const remaining = [...players];
  for (let i = remaining.length - 1; i >= 0; i--) {
    const pName = remaining[i];
    const detail = detailsMap[pName];
    if (!detail || !detail.position) continue;
    
    const validRoles = POSITION_ROLE_MAP[detail.position] || [];
    if (validRoles.length === 0) continue;
    
    // Find a slot that matches their position and is empty
    const slotIdx = slots.findIndex(s => !s.player && validRoles.includes(s.role));
    if (slotIdx !== -1) {
      slots[slotIdx].player = pName;
      slots[slotIdx].matched = true;
      remaining.splice(i, 1);
    }
  }

  // Pass 2: fill remaining players into empty slots (mismatched)
  let emptyIdx = 0;
  for (const pName of remaining) {
    while (emptyIdx < slots.length && slots[emptyIdx].player) emptyIdx++;
    if (emptyIdx < slots.length) {
      slots[emptyIdx].player = pName;
      slots[emptyIdx].matched = false;
      emptyIdx++;
    }
  }

  return slots;
}

function renderFormationView() {
  if (!currentMatch) return;
  const pitchEl = document.getElementById('match-pitch-view');
  if (!pitchEl) return;

  const selectEl = document.getElementById('formation-select');
  let formationKey = selectEl ? selectEl.value : 'auto';
  
  const maxPlayers = currentMatch.maxPlayers || 10;
  const halfMax = Math.ceil(maxPlayers / 2);
  
  if (formationKey === 'auto') {
    formationKey = getAutoFormation(halfMax);
  }

  const formation = FORMATIONS[formationKey];
  if (!formation) return;

  const summaryEl = document.getElementById('formation-summary-text');
  if (summaryEl) {
    summaryEl.textContent = `${formationKey.toUpperCase()} · ${currentMatch.players.length}/${currentMatch.maxPlayers} players`;
  }

  const detailsMap = _getPlayerDetails();

  // Split players into two teams
  const allPlayers = [...(currentMatch.players || [])];
  const teamANames = allPlayers.slice(0, halfMax);
  const teamBNames = allPlayers.slice(halfMax);

  // Smart position assignment
  const teamASlots = _assignPlayersToPositions(teamANames, formation.positions, detailsMap);
  const teamBSlots = _assignPlayersToPositions(teamBNames, formation.positions, detailsMap);

  // Build pitch HTML
  let html = '';
  
  // Field lines
  html += '<div class="pitch-lines"></div>';
  html += '<div class="pitch-center-line"></div>';
  html += '<div class="pitch-center-circle"></div>';
  html += '<div class="pitch-center-dot"></div>';
  html += '<div class="pitch-box-top"></div>';
  html += '<div class="pitch-box-bottom"></div>';
  html += '<div class="pitch-goal-top"></div>';
  html += '<div class="pitch-goal-bottom"></div>';

  // Team labels
  html += `<div class="pitch-team-label" style="top:14%;"><div class="pitch-team-dot" style="background:#f59e0b;"></div> Team B</div>`;
  html += `<div class="pitch-team-label" style="bottom:14%;"><div class="pitch-team-dot" style="background:#2dd4bf;"></div> Team A</div>`;

  // Helper to render a single pitch player
  function renderPitchPlayer(slot, x, y, teamClass, isMirrored) {
    const player = slot.player;
    const isEmpty = !player;
    const detail = player ? (detailsMap[player] || {}) : {};
    const initials = player ? player.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';
    const name = player || 'Open';
    const displayName = name.length > 8 ? name.slice(0, 7) + '…' : name;
    const hasAvatar = !isEmpty && detail.avatar;
    const isMismatched = !isEmpty && slot.matched === false && detail.position;
    
    // Position label: show user's actual position if mismatched
    let posLabel = slot.role;
    let mismatchHtml = '';
    if (isMismatched) {
      const userPos = detail.position.charAt(0).toUpperCase() + detail.position.slice(1);
      mismatchHtml = `<div class="pitch-player-mismatch" title="${userPos} playing as ${slot.role}">⚠️ ${userPos}</div>`;
    }

    const classes = [
      'pitch-player',
      teamClass,
      isEmpty ? 'empty' : '',
      isMismatched ? 'mismatched' : ''
    ].filter(Boolean).join(' ');

    const avatarStyle = hasAvatar 
      ? `background-image:url(${detail.avatar});background-size:cover;background-position:center;` 
      : '';
    const avatarContent = hasAvatar ? '' : initials;

    return `<div class="${classes}" style="left:${x}%;top:${y}%;">
      <div class="pitch-player-dot" style="${avatarStyle}">${avatarContent}</div>
      <div class="pitch-player-label">${displayName}</div>
      <div class="pitch-player-pos">${posLabel}</div>
      ${mismatchHtml}
    </div>`;
  }

  // Render Team A (bottom half)
  for (const slot of teamASlots) {
    html += renderPitchPlayer(slot, slot.x, slot.y, '', false);
  }

  // Render Team B (top half) — mirror y
  for (const slot of teamBSlots) {
    const mirrorY = 100 - slot.y;
    html += renderPitchPlayer(slot, slot.x, mirrorY, 'team-b', true);
  }

  pitchEl.innerHTML = html;

  const listChecked = document.getElementById('formation-list-view')?.checked;
  if (listChecked) renderFormationListView();
}

function renderFormationListView() {
  const listEl = document.getElementById('match-players-grid');
  if (!listEl || !currentMatch) return;
  const detailsMap = _getPlayerDetails();
  const players = (currentMatch.players || []).map(name => {
    const detail = detailsMap[name] || {};
    return {
      name,
      position: detail.position ? detail.position.toUpperCase() : 'OPEN',
      avatar: detail.avatar,
      team: detail.team || 'Individual'
    };
  });

  if (players.length === 0) {
    listEl.innerHTML = '<div style="color:var(--text-dim,#7a9a7a);font-size:13px;">No players joined yet.</div>';
    return;
  }

  listEl.innerHTML = players.map(p => {
    const initials = p.name.split(' ').map(t => t[0]).join('').toUpperCase().slice(0, 2) || '?';
    const avatarHtml = p.avatar ? `<img src="${p.avatar}" alt="${p.name}">` : initials;
    return `<div class="player-list-item">
      <div class="player-list-item-avatar">${avatarHtml}</div>
      <div class="player-list-item-info">
        <p class="player-list-item-name">${p.name}</p>
        <p class="player-list-item-meta">${p.team} · ${p.position}</p>
      </div>
      <span class="player-list-badge">${p.position}</span>
    </div>`;
  }).join('');
}

function toggleFormationListView() {
  const listMode = document.getElementById('formation-list-view')?.checked;
  const pitch = document.getElementById('match-pitch-view');
  const listEl = document.getElementById('match-players-grid');
  if (!pitch || !listEl) return;

  pitch.style.display = listMode ? 'none' : 'block';
  listEl.style.display = listMode ? 'grid' : 'none';
  if (listMode) renderFormationListView();
}

async function joinMatch(isTeam = false) {
  if (!currentMatch) return;
  if (!currentUser?.name) {
    showToast('🔐', 'Please log in to join a match.');
    navigateTo('login');
    return;
  }
  
  const matchId = currentMatch._id || currentMatch.id;
  const spotsLeft = currentMatch.maxPlayers - currentMatch.players.length;

  if (!isTeam) {
    const pName = currentUser.name;
    const uId = currentUser._id || currentUser.id;
    if (currentMatch.players.includes(pName)) { showToast('⚠️', 'Already joined.'); return; }
    const result = await apiPost(`/matches/${matchId}/join`, { playerName: pName, user_id: uId });
    if (result && !result.error) {
      showToast('🎉', `You joined "${currentMatch.title}"!`);
      await loadMatches(); renderHomeMatches(); openMatchDetail(matchId);
    } else if (result && result.error === 'offline') {
      if (!currentMatch.players.includes(pName)) currentMatch.players.push(pName);
      _saveOfflineJoin(matchId, pName);
      showToast('⚠️', 'Offline mode: Local join.');
      openMatchDetail(matchId);
    } else {
      showToast('⚠️', (result && result.error) || 'Could not join.');
    }
    return;
  }

  // ── Team join: pick from saved teams ──
  await loadMyTeams();
  if (myTeams.length === 0) {
    showToast('🛡️', 'You have no teams yet. Go to Teams to create one first!');
    navigateTo('teams');
    return;
  }

  const teamList = myTeams.map((t, i) => `${i + 1}. ${t.name} (${(t.members||[]).length} players)`).join('\n');
  const choice = prompt(`Pick a team:\n${teamList}\n\nEnter team number:`);
  if (choice === null) return;
  const idx = parseInt(choice);
  if (isNaN(idx) || idx < 1 || idx > myTeams.length) {
    showToast('⚠️', 'Invalid choice.');
    return;
  }
  const team = myTeams[idx - 1];

  if ((team.members || []).length > spotsLeft) {
    showToast('⚠️', `Not enough spots! Only ${spotsLeft} available but team has ${team.members.length} players.`);
    return;
  }

  let successCount = 0;
  let offlineTriggered = false;
  const teamId = team._id || team.id || null;

  for (const pName of (team.members || [])) {
    if (currentMatch.players.includes(pName)) { successCount++; continue; }
    const result = await apiPost(`/matches/${matchId}/join`, { playerName: pName, team_id: teamId });
    if (result && !result.error) {
      successCount++;
    } else if (result && result.error === 'offline') {
      offlineTriggered = true; successCount++;
      if (!currentMatch.players.includes(pName)) currentMatch.players.push(pName);
      _saveOfflineJoin(matchId, pName);
    } else {
      showToast('⚠️', (result && result.error) || 'Could not add ' + pName);
    }
  }

  if (successCount > 0) {
    const text = `Team "${team.name}" (${successCount} players) joined "${currentMatch.title}"!`;
    showToast(offlineTriggered ? '⚠️' : '🎉', offlineTriggered ? 'Offline: ' + text : text);
    await loadMatches(); renderHomeMatches(); openMatchDetail(matchId);
  }
}

function _saveOfflineJoin(matchId, pName) {
  const localMatches = getLocalMatches();
  const lMatch = localMatches.find(m => String(m._id || m.id) === String(matchId));
  if (lMatch && !lMatch.players.includes(pName)) {
    lMatch.players.push(pName);
    safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(localMatches));
  }
}

async function joinMatchById(id, isTeam = false, code = '') {
  if (!currentUser?.name) {
    showToast('🔐', 'Please log in to join a match.');
    navigateTo('login');
    return;
  }

  let match = matches.find(m => String(m._id || m.id) === String(id));
  if (!match) return;

  if (match.type === 'private' && code) {
    if (match.code && code.toUpperCase() !== match.code.toUpperCase()) {
      showToast('❌', 'Wrong code!');
      return;
    }
  }

  const spotsLeft = match.maxPlayers - match.players.length;

  if (!isTeam) {
    const pName = currentUser.name;
    const result = await apiPost(`/matches/${id}/join`, { playerName: pName, code });
    if (result && !result.error) {
      showToast('🎉', `You joined "${match.title}"!`);
    } else if (result && result.error === 'offline') {
      if (!match.players.includes(pName)) match.players.push(pName);
      _saveOfflineJoin(id, pName);
      showToast('⚠️', 'Offline mode: Local join.');
    } else {
      showToast('⚠️', (result && result.error) || 'Could not join.');
    }
    await loadMatches(); renderMatchesList(); renderHomeMatches();
    return;
  }

  // ── Team join: pick from saved teams ──
  await loadMyTeams();
  if (myTeams.length === 0) {
    showToast('🛡️', 'You have no teams yet. Go to Teams to create one first!');
    navigateTo('teams');
    return;
  }

  const teamList = myTeams.map((t, i) => `${i + 1}. ${t.name} (${(t.members||[]).length} players)`).join('\n');
  const choice = prompt(`Pick a team:\n${teamList}\n\nEnter team number:`);
  if (choice === null) return;
  const idx = parseInt(choice);
  if (isNaN(idx) || idx < 1 || idx > myTeams.length) {
    showToast('⚠️', 'Invalid choice.'); return;
  }
  const team = myTeams[idx - 1];

  if ((team.members || []).length > spotsLeft) {
    showToast('⚠️', `Not enough spots! Only ${spotsLeft} available but team has ${team.members.length} players.`);
    return;
  }

  let successCount = 0;
  let offlineTriggered = false;
  const teamId = team._id || team.id || null;

  for (const pName of (team.members || [])) {
    if (match.players.includes(pName)) { successCount++; continue; }
    const result = await apiPost(`/matches/${id}/join`, { playerName: pName, code, team_id: teamId });
    if (result && !result.error) {
      successCount++;
    } else if (result && result.error === 'offline') {
      offlineTriggered = true; successCount++;
      if (!match.players.includes(pName)) match.players.push(pName);
      _saveOfflineJoin(id, pName);
    } else {
      showToast('⚠️', (result && result.error) || 'Could not add ' + pName);
    }
  }

  if (successCount > 0) {
    const text = `Team "${team.name}" (${successCount} players) joined "${match.title}"!`;
    showToast(offlineTriggered ? '⚠️' : '🎉', offlineTriggered ? 'Offline: ' + text : text);
    await loadMatches(); renderMatchesList(); renderHomeMatches();
  }
}

async function joinPrivateMatch(id, isTeam = false) {
  const code = prompt("Enter private match code:");
  if (code) {
    await joinMatchById(id, isTeam, code);
  }
}

async function cancelMatch() {
  if (!currentMatch) return;
  if (!confirm('Are you sure you want to cancel this match?')) return;
  
  const matchId = currentMatch._id || currentMatch.id;
  
  let result;
  try {
    const res = await fetch(`${API_BASE}/matches/${matchId}`, {
      method: 'DELETE'
    });
    result = await res.json();
  } catch (err) {
    result = { error: 'offline' };
  }
  
  if (result && !result.error) {
    showToast('🗑️', 'Match cancelled successfully.');
  } else {
    // Offline fallback
    matches = matches.filter(m => String(m._id || m.id) !== String(matchId));
    let localMatches = getLocalMatches();
    localMatches = localMatches.filter(m => String(m._id || m.id) !== String(matchId));
    safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(localMatches));
    showToast('🗑️', 'Offline mode: Match deleted locally.');
  }
  
  await loadMatches();
  renderMatchesList();
  renderHomeMatches();
  goBack();
}

async function leaveMatch() {
  if (!currentMatch || !currentUser) return;
  if (!confirm('Are you sure you want to leave this match?')) return;

  const matchId = currentMatch._id || currentMatch.id;
  const pName = currentUser.name;
  const uId = currentUser._id || currentUser.id;

  const result = await apiPost(`/matches/${matchId}/leave`, { playerName: pName, user_id: uId });

  if (result && !result.error) {
    showToast('🚪', `You left "${currentMatch.title}".`);
    await loadMatches();
    renderHomeMatches();
    openMatchDetail(matchId);
  } else if (result && result.error === 'offline') {
    // Offline fallback: remove locally
    currentMatch.players = currentMatch.players.filter(p => p !== pName);
    const localMatches = getLocalMatches();
    const lMatch = localMatches.find(m => String(m._id || m.id) === String(matchId));
    if (lMatch) {
      lMatch.players = lMatch.players.filter(p => p !== pName);
      safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(localMatches));
    }
    showToast('🚪', 'Offline mode: Left match locally.');
    openMatchDetail(matchId);
  } else {
    showToast('⚠️', (result && result.error) || 'Could not leave match.');
  }
}

// ==================== MATCH CHAT ====================

let matchChatMessages = [];
let matchEmojiBarOpen = false;
let _matchChatPollTimer = null;

async function loadMatchChat() {
  if (!currentMatch) return;
  const matchId = currentMatch._id || currentMatch.id;
  const data = await apiGet(`/matches/${matchId}/chat`);
  if (data && Array.isArray(data)) {
    matchChatMessages = data;
  } else {
    matchChatMessages = [];
  }
  renderMatchChatMessages();
}

function renderMatchChatMessages() {
  const area = document.getElementById('match-chat-messages');
  if (!area) return;

  const myName = currentUser?.name || '';

  let html = '<div style="text-align:center;"><span style="background:rgba(45,212,191,0.08);color:#2dd4bf;font-size:11px;font-weight:600;padding:4px 14px;border-radius:20px;">⚽ Match chat — players only</span></div>';

  matchChatMessages.forEach(msg => {
    const isMe = msg.sender_name === myName;
    const initials = msg.sender_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const time = msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    const hasAvatar = msg.sender_avatar;

    const avatarStyle = hasAvatar
      ? `background-image:url(${msg.sender_avatar});background-size:cover;background-position:center;`
      : 'background:rgba(45,212,191,0.12);';

    html += `<div style="display:flex;flex-direction:column;align-items:${isMe ? 'flex-end' : 'flex-start'};gap:2px;">`;

    if (!isMe) {
      html += `<div style="font-size:10px;color:var(--text-dim,#7a9a7a);margin-left:36px;font-weight:600;">${msg.sender_name}</div>`;
    }

    html += `<div style="display:flex;align-items:flex-end;gap:6px;flex-direction:${isMe ? 'row-reverse' : 'row'};">`;

    if (!isMe) {
      html += `<div style="width:28px;height:28px;border-radius:50%;${avatarStyle}display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#2dd4bf;flex-shrink:0;overflow:hidden;">${hasAvatar ? '' : initials}</div>`;
    }

    html += `<div style="max-width:72%;padding:9px 13px;border-radius:${isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px'};background:${isMe ? 'linear-gradient(135deg,#2dd4bf,#1aaa96)' : 'var(--surface,#fff)'};color:${isMe ? '#fff' : 'var(--text-light,#0f2420)'};font-size:13px;line-height:1.45;border:${isMe ? 'none' : '1px solid var(--border,#e6faf8)'};word-break:break-word;">${_escapeHtml(msg.message)}</div>`;

    html += '</div>';
    html += `<div style="font-size:9px;color:var(--text-dim,#aaa);margin:${isMe ? '0 4px 0 0' : '0 0 0 36px'};">${time}${isMe ? ' ✓✓' : ''}</div>`;
    html += '</div>';
  });

  area.innerHTML = html;
  area.scrollTop = area.scrollHeight;

  // Update count
  const countEl = document.getElementById('match-chat-count');
  if (countEl) countEl.textContent = matchChatMessages.length > 0 ? matchChatMessages.length + ' msgs' : '';
}

function _escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function sendMatchChat() {
  const input = document.getElementById('match-chat-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text || !currentMatch || !currentUser) return;

  const matchId = currentMatch._id || currentMatch.id;
  const payload = {
    message: text,
    user_id: currentUser._id || currentUser.id,
    sender_name: currentUser.name
  };

  input.value = '';

  // Optimistic: add immediately
  const optimistic = {
    sender_name: currentUser.name,
    message: text,
    created_at: new Date().toISOString(),
    sender_avatar: currentUser.avatar || '',
    user_id: currentUser._id || currentUser.id
  };
  matchChatMessages.push(optimistic);
  renderMatchChatMessages();

  const result = await apiPost(`/matches/${matchId}/chat`, payload);
  if (result && !result.error) {
    // Replace optimistic with real
    matchChatMessages[matchChatMessages.length - 1] = result;
    renderMatchChatMessages();
  }

  if (matchEmojiBarOpen) toggleMatchEmojiBar();
}

function addMatchEmoji(emoji) {
  const input = document.getElementById('match-chat-input');
  if (input) { input.value += emoji; input.focus(); }
}

function toggleMatchEmojiBar() {
  matchEmojiBarOpen = !matchEmojiBarOpen;
  const bar = document.getElementById('match-emoji-bar');
  if (bar) bar.style.display = matchEmojiBarOpen ? 'flex' : 'none';
}

function startMatchChatPolling() {
  stopMatchChatPolling();
  _matchChatPollTimer = setInterval(async () => {
    if (!currentMatch || currentPage !== 'match-detail') {
      stopMatchChatPolling();
      return;
    }
    const matchId = currentMatch._id || currentMatch.id;
    const data = await apiGet(`/matches/${matchId}/chat`);
    if (data && Array.isArray(data) && data.length !== matchChatMessages.length) {
      matchChatMessages = data;
      renderMatchChatMessages();
    }
  }, 8000); // Poll every 8 seconds
}

function stopMatchChatPolling() {
  if (_matchChatPollTimer) {
    clearInterval(_matchChatPollTimer);
    _matchChatPollTimer = null;
  }
}

// ==================== TEAMS ====================

const LOCAL_TEAMS_KEY = 'justplay_my_teams';
let myTeams = [];
let currentTeamDetail = null;
let selectedTeamEmoji = '🛡️';
let selectedTeamColor = '#0f2420';

function getLocalTeams() {
  try { return JSON.parse(safeStorage.getItem(LOCAL_TEAMS_KEY)) || []; } catch { return []; }
}
function saveLocalTeams(teams) {
  localStorage.setItem(LOCAL_TEAMS_KEY, JSON.stringify(teams));
}

async function loadMyTeams() {
  const userId = currentUser?._id || currentUser?.id;
  if (_backendAvailable && userId) {
    const result = await apiGet(`/teams?captain_id=${userId}`);
    if (result && Array.isArray(result)) {
      myTeams = result;
      saveLocalTeams(myTeams);
      return;
    }
  }
  myTeams = getLocalTeams();
}

function renderTeamsList() {
  loadMyTeams().then(() => {
    const container = document.getElementById('teams-list');
    if (!container) return;

    if (myTeams.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:40px 20px;color:var(--text-muted,#5a8a87);">
          <div style="font-size:48px;margin-bottom:12px;">🛡️</div>
          <div style="font-size:16px;font-weight:600;margin-bottom:6px;color:var(--text,#0f2420);">No teams yet</div>
          <div style="font-size:13px;margin-bottom:18px;">Create your first team and start playing!</div>
          <button onclick="navigateTo('create-team')" style="
            background:linear-gradient(135deg,#2dd4bf,#1a9e8f);color:#fff;border:none;
            border-radius:12px;padding:12px 28px;font-size:15px;font-weight:600;
            cursor:pointer;box-shadow:0 4px 12px rgba(45,212,191,0.3);">
            + Create Team
          </button>
        </div>`;
      return;
    }

    container.innerHTML = myTeams.map(team => {
      const emoji = team.emoji || '🛡️';
      const color = team.color || '#0f2420';
      const memberCount = (team.members || []).length;
      return `
        <div onclick="openTeamDetail('${team._id || team.id || team.localId}')" style="
          background:var(--card,#fff); border-radius:16px; padding:14px 16px;
          border:0.5px solid var(--border,#e6faf8); cursor:pointer;
          display:flex; align-items:center; gap:14px;
        ">
          <div style="width:50px;height:50px;border-radius:50%;background:${color};
            display:flex;align-items:center;justify-content:center;font-size:26px;
            border:2px solid #2dd4bf;">${emoji}</div>
          <div style="flex:1;">
            <div style="font-size:15px;font-weight:700;color:var(--text,#0f2420);">${team.name}</div>
            <div style="font-size:12px;color:var(--text-muted,#5a8a87);margin-top:2px;">👥 ${memberCount} players</div>
          </div>
          <div style="color:var(--text-muted,#c0d5d3);font-size:18px;">›</div>
        </div>`;
    }).join('');
  });
}

function searchTeams(query) {
  const container = document.getElementById('teams-list');
  if (!container) return;
  const q = query.toLowerCase();
  const filtered = myTeams.filter(t => t.name.toLowerCase().includes(q));
  container.innerHTML = filtered.map(team => {
    const emoji = team.emoji || '🛡️';
    const color = team.color || '#0f2420';
    const memberCount = (team.members || []).length;
    return `
      <div onclick="openTeamDetail('${team._id || team.id || team.localId}')" style="
        background:var(--card,#fff); border-radius:16px; padding:14px 16px;
        border:0.5px solid var(--border,#e6faf8); cursor:pointer;
        display:flex; align-items:center; gap:14px;
      ">
        <div style="width:50px;height:50px;border-radius:50%;background:${color};
          display:flex;align-items:center;justify-content:center;font-size:26px;
          border:2px solid #2dd4bf;">${emoji}</div>
        <div style="flex:1;">
          <div style="font-size:15px;font-weight:700;color:var(--text,#0f2420);">${team.name}</div>
          <div style="font-size:12px;color:var(--text-muted,#5a8a87);margin-top:2px;">👥 ${memberCount} players</div>
        </div>
        <div style="color:var(--text-muted,#c0d5d3);font-size:18px;">›</div>
      </div>`;
  }).join('');
}

function selectEmoji(emoji, el) {
  selectedTeamEmoji = emoji;
  document.querySelectorAll('#emoji-picker > div').forEach(d => {
    d.style.border = '0.5px solid #e6faf8';
    d.style.background = '#f0fafa';
  });
  el.style.border = '2px solid #2dd4bf';
  el.style.background = '#e6faf8';
}

function selectColor(color, el) {
  selectedTeamColor = color;
  document.querySelectorAll('#color-picker > div').forEach(d => {
    d.style.border = '2px solid transparent';
  });
  el.style.border = '3px solid #2dd4bf';
}

async function createTeam() {
  const nameInput = document.getElementById('team-name-input');
  const name = (nameInput?.value || '').trim();
  if (!name) { showToast('⚠️', 'Please enter a team name.'); return; }

  const userId = currentUser?._id || currentUser?.id;
  const captainName = currentUser?.name || 'Captain';

  const newTeam = {
    name,
    emoji: selectedTeamEmoji,
    color: selectedTeamColor,
    captain_id: userId || 0,
    members: [captainName]
  };

  if (_backendAvailable && userId) {
    const result = await apiPost('/teams', newTeam);
    if (result && !result.error) {
      newTeam.id = result.id;
      newTeam._id = result._id || result.id;
      newTeam.members = result.members || [captainName];
    } else {
      showToast('⚠️', (result && result.error) || 'Could not save team on server.');
    }
  }

  // Always save locally too
  if (!newTeam.id && !newTeam._id) {
    newTeam.localId = 'local_' + Date.now();
  }
  myTeams.push(newTeam);
  saveLocalTeams(myTeams);

  // Refresh home team card immediately
  renderHomeTeamCard();

  showToast('🛡️', `Team "${name}" created!`);
  nameInput.value = '';
  selectedTeamEmoji = '🛡️';
  selectedTeamColor = '#0f2420';
  navigateTo('teams');
}

function openTeamDetail(teamId) {
  const team = myTeams.find(t =>
    String(t._id || t.id || t.localId) === String(teamId)
  );
  if (!team) return;
  currentTeamDetail = team;

  // Populate detail page
  const avatar = document.getElementById('team-detail-avatar');
  if (avatar) {
    avatar.textContent = team.emoji || '🛡️';
    avatar.style.background = team.color || '#0f2420';
  }
  const nameEl = document.getElementById('team-detail-name');
  if (nameEl) nameEl.textContent = team.name;

  const playersEl = document.getElementById('td-players');
  if (playersEl) playersEl.textContent = (team.members || []).length;

  // Render members list
  const membersList = document.getElementById('team-members-list');
  if (membersList) {
    // Lock container alignment to avoid inherited centering styles.
    membersList.style.display = 'flex';
    membersList.style.flexDirection = 'column';
    membersList.style.alignItems = 'stretch';
    membersList.style.justifyContent = 'flex-start';
    membersList.style.textAlign = 'left';

    membersList.innerHTML = (team.members || []).map((name, i) => {
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase();
      const isCaptain = i === 0;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;width:100%;
          ${i > 0 ? 'border-top:0.5px solid #e6faf8;' : ''}">
          <div style="display:flex;align-items:center;justify-content:flex-start;gap:12px;flex:1;min-width:0;text-align:left;">
            <div style="width:40px;height:40px;border-radius:50%;background:#e6faf8;
              display:flex;align-items:center;justify-content:center;font-size:14px;
              font-weight:700;color:#0f2420;flex-shrink:0;">${initials}</div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;text-align:left;">
              <div style="width:100%;font-size:14px;font-weight:600;color:#0f2420;line-height:1.25;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${name}</div>
              ${isCaptain ? '<div style="font-size:11px;color:#2dd4bf;font-weight:600;text-align:left;">Captain</div>' : ''}
            </div>
          </div>
          ${!isCaptain ? `<button onclick="removePlayer(${i})" style="
            width:28px;height:28px;display:flex;align-items:center;justify-content:center;
            background:none;border:none;color:#e74c3c;font-size:18px;cursor:pointer;flex-shrink:0;">✕</button>` : '<div style="width:28px;height:28px;flex-shrink:0;"></div>'}
        </div>`;
    }).join('');
  }

  navigateTo('team-detail');
}

function addPlayer() {
  if (!currentTeamDetail) return;
  if (typeof openAddPlayer === 'function') {
    openAddPlayer();
    return;
  }
  const name = prompt('Enter player name:');
  if (!name || !name.trim()) return;

  currentTeamDetail.members = currentTeamDetail.members || [];
  currentTeamDetail.members.push(name.trim());

  // Update on server if possible
  _syncTeamMembers(currentTeamDetail);

  saveLocalTeams(myTeams);
  
  // Refresh home team card immediately
  renderHomeTeamCard();
  
  openTeamDetail(currentTeamDetail._id || currentTeamDetail.id || currentTeamDetail.localId);
  showToast('👤', `${name.trim()} added to team!`);
}

function removePlayer(index) {
  if (!currentTeamDetail || index < 1) return;
  const removed = currentTeamDetail.members.splice(index, 1)[0];

  _syncTeamMembers(currentTeamDetail);

  saveLocalTeams(myTeams);
  
  // Refresh home team card immediately
  renderHomeTeamCard();
  
  openTeamDetail(currentTeamDetail._id || currentTeamDetail.id || currentTeamDetail.localId);
  showToast('👤', `${removed} removed from team.`);
}

async function _syncTeamMembers(team) {
  if (!_backendAvailable) return;
  const teamId = team._id || team.id;
  if (!teamId || String(teamId).startsWith('local_')) return;
  try {
    await apiPut('/teams/' + teamId, {
      members: team.members || []
    });
  } catch(e) {
    console.warn('_syncTeamMembers: failed to sync', e.message);
  }
}

function deleteCurrentTeam() {
  if (!currentTeamDetail) return;
  if (!confirm(`Delete team "${currentTeamDetail.name}"?`)) return;

  const id = String(currentTeamDetail._id || currentTeamDetail.id || currentTeamDetail.localId);
  myTeams = myTeams.filter(t => String(t._id || t.id || t.localId) !== id);
  saveLocalTeams(myTeams);
  currentTeamDetail = null;

  // Refresh home team card immediately
  renderHomeTeamCard();

  showToast('🗑️', 'Team deleted.');
  navigateTo('teams');
}

function editTeam() {
  if (!currentTeamDetail) return;
  const newName = prompt('New team name:', currentTeamDetail.name);
  if (!newName || !newName.trim()) return;
  currentTeamDetail.name = newName.trim();
  saveLocalTeams(myTeams);
  
  // Refresh home team card immediately
  renderHomeTeamCard();
  
  openTeamDetail(currentTeamDetail._id || currentTeamDetail.id || currentTeamDetail.localId);
  showToast('✏️', 'Team name updated.');
}




function renderHomeTeamCard() {
  const container = document.getElementById('home-team-card');
  if (!container) return;
  if (myTeams.length === 0) {
    container.innerHTML = `
      <div onclick="navigateTo('create-team')" style="
        background:var(--card,#fff);border-radius:14px;padding:16px;
        border:1.5px dashed #2dd4bf;text-align:center;cursor:pointer;">
        <div style="font-size:13px;color:#2dd4bf;font-weight:600;">+ Create your first team</div>
      </div>`;
    return;
  }
  const team = myTeams[0];
  const emoji = team.emoji || '🛡️';
  const color = team.color || '#0f2420';
  container.innerHTML = `
    <div onclick="openTeamDetail('${team._id || team.id || team.localId}')" style="
      background:var(--card,#fff);border-radius:14px;padding:14px;
      border:0.5px solid var(--border,#e6faf8);cursor:pointer;
      display:flex;align-items:center;gap:12px;">
      <div style="width:44px;height:44px;border-radius:50%;background:${color};
        display:flex;align-items:center;justify-content:center;font-size:22px;
        border:2px solid #2dd4bf;">${emoji}</div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:700;color:var(--text,#0f2420);">${team.name}</div>
        <div style="font-size:11px;color:var(--text-muted,#5a8a87);">👥 ${(team.members||[]).length} players</div>
      </div>
    </div>`;
}

// ==================== MATCH TABS ====================

function setMatchTab(tab) {
  currentMatchTab = tab;
  document.querySelectorAll('#match-tabs .tab-item').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  renderMatchesList();
}

// ==================== CREATE MATCH MODAL ====================

// Match type state for the create-match modal
var selectedMatchType = 'public';
var currentMatchCode = '';

function selectMatchType(type) {
  selectedMatchType = type;

  // ---- Modal elements ----
  var pub = document.getElementById('type-public');
  var priv = document.getElementById('type-private');
  var codeSection = document.getElementById('private-code-section');

  // ---- Page create-match elements ----
  var cmPub  = document.getElementById('cm-type-public');
  var cmPriv = document.getElementById('cm-type-private');
  var cmCode = document.getElementById('cm-code-section');

  if (type === 'public') {
    if (pub)  { pub.style.border  = '2px solid #2dd4bf'; pub.style.background  = '#e6faf8'; }
    if (priv) { priv.style.border = '0.5px solid #e8f5e9'; priv.style.background = 'var(--card,#fff)'; }
    if (codeSection) codeSection.style.display = 'none';
    if (cmPub)  { cmPub.style.border  = '2px solid #2dd4bf'; cmPub.style.background  = '#e6faf8'; }
    if (cmPriv) { cmPriv.style.border = '0.5px solid var(--border,#e8f5e9)'; cmPriv.style.background = 'var(--surface,#fff)'; }
    if (cmCode) cmCode.style.display = 'none';
  } else {
    if (priv) { priv.style.border = '2px solid #e67e22'; priv.style.background = 'var(--bg-orange-card,#fff8e6)'; }
    if (pub)  { pub.style.border  = '0.5px solid #e8f5e9'; pub.style.background  = 'var(--card,#fff)'; }
    if (codeSection) codeSection.style.display = 'block';
    if (cmPriv) { cmPriv.style.border = '2px solid #e67e22'; cmPriv.style.background = '#fff8e6'; }
    if (cmPub)  { cmPub.style.border  = '0.5px solid var(--border,#e8f5e9)'; cmPub.style.background  = 'var(--surface,#fff)'; }
    if (cmCode) cmCode.style.display = 'block';
    if (!currentMatchCode) generateCode();
  }
}

function generateCode() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var code = '';
  for (var i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  currentMatchCode = code;
  // Update both modal and create-match page displays
  var d1 = document.getElementById('match-code-display');
  if (d1) d1.textContent = code;
  var d2 = document.getElementById('cm-code-display');
  if (d2) d2.textContent = code;
}

function copyMatchCode() {
  if (!currentMatchCode) return;
  navigator.clipboard.writeText(currentMatchCode).then(function() {
    showToast('📋', 'Code copied: ' + currentMatchCode);
  }).catch(function() {
    showToast('📋', 'Code: ' + currentMatchCode);
  });
}

function openCreateMatchModal() {
  const modal = document.getElementById('create-match-modal');
  modal.classList.add('open');
  // accessibility handlers
  _addModalHandlers(modal, closeCreateMatchModal);

  // Reset match type to public
  selectedMatchType = 'public';
  currentMatchCode = '';
  selectMatchType('public');
  var codeDisplay = document.getElementById('match-code-display');
  if (codeDisplay) codeDisplay.textContent = '------';

  // Populate stadium dropdown
  const select = document.getElementById('new-match-stadium');
  select.innerHTML = '<option value="">Select a stadium...</option>' +
    stadiums.map(s => `<option value="${s._id}">${s.name} — ${s.price} DA/hr</option>`).join('');

  // Set default date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('new-match-date').value = tomorrow.toISOString().split('T')[0];
  document.getElementById('new-match-time').value = '18:00';

  // Populate friends list
  const friendsContainer = document.getElementById('new-match-friends');
  if (friendsContainer) {
    friendsContainer.innerHTML = playerNames.filter(n => n !== (currentUser ? currentUser.name : '')).map((name, index) => `
      <div style="display: flex; align-items: center; margin-bottom: 8px;">
        <input type="checkbox" id="friend-${index}" value="${name}" style="margin-right: 10px; accent-color: #10b981;">
        <label for="friend-${index}" style="color: #cbd5e1; cursor: pointer; font-size: 0.9rem;">${name}</label>
      </div>
    `).join('');
  }
}

function closeCreateMatchModal() {
  const modal = document.getElementById('create-match-modal');
  modal.classList.remove('open');
  _removeModalHandlers(modal);
}

async function createMatch() {
  const title = document.getElementById('new-match-title').value.trim();
  const description = document.getElementById('new-match-description').value.trim();
  const stadiumId = document.getElementById('new-match-stadium').value;
  const date = document.getElementById('new-match-date').value;
  const time = document.getElementById('new-match-time').value;
  const maxPlayers = parseInt(document.getElementById('new-match-players').value);
  const fee = parseInt(document.getElementById('new-match-fee').value) || 0;

  // Get selected friends
  const selectedFriends = Array.from(document.querySelectorAll('#new-match-friends input:checked')).map(cb => cb.value);

  if (!title) { showToast('⚠️', 'Please enter a match title!'); return; }
  if (!stadiumId) { showToast('⚠️', 'Please select a stadium!'); return; }
  if (!date || !time) { showToast('⚠️', 'Please select date and time!'); return; }

  if (selectedFriends.length + 1 > maxPlayers) {
    showToast('⚠️', `Too many players! Max is ${maxPlayers}.`);
    return;
  }

  if (!currentUser?.name) {
    showToast('🔐', 'Please log in to create a match.');
    navigateTo('login');
    return;
  }

  const matchData = {
    title,
    description,
    stadiumId,
    creator_id: currentUser._id || currentUser.id,
    date,
    time,
    maxPlayers,
    players: [currentUser.name, ...selectedFriends],
    status: 'open',
    rules: [`${maxPlayers / 2} vs ${maxPlayers / 2} format`, '30-minute halves', 'Fair play rules apply', 'Have fun!'],
    fee
  };

  matchData.type = selectedMatchType;
  matchData.code = selectedMatchType === 'private' ? currentMatchCode : null;

  const result = await apiPost('/matches', matchData);
  if (result && !result.error) {
    closeCreateMatchModal();
    showToast('🎉', `Match "${title}" created!`);
    await loadMatches();
    renderMatchesList();
    renderHomeMatches();

    // Clear form
    document.getElementById('new-match-title').value = '';
    document.getElementById('new-match-description').value = '';
    document.getElementById('new-match-fee').value = '';
  } else if (result && result.error === 'offline') {
    matchData._id = 'local_' + Date.now();
    matchData.id = matchData._id;
    const localMatches = getLocalMatches();
    localMatches.push(matchData);
    safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(localMatches));
    matches.push(matchData);

    closeCreateMatchModal();
    showToast('⚠️', `Offline mode: Local Match "${title}" created!`);
    renderMatchesList();
    renderHomeMatches();

    // Clear form
    document.getElementById('new-match-title').value = '';
    document.getElementById('new-match-description').value = '';
    document.getElementById('new-match-fee').value = '';
  } else {
    showToast('❌', (result && result.error) ? result.error : 'Failed to create match. Try again.');
  }
}

// ==================== SUBMIT CREATE MATCH (from page-create-match) ====================
// Makes the Matches-page create form work identically to the Home modal

async function submitCreateMatch() {
  const title = (document.getElementById('cm-title') || {}).value;
  const date  = (document.getElementById('cm-date')  || {}).value;
  const time  = (document.getElementById('cm-time')  || {}).value;
  const maxPlayers = parseInt((document.getElementById('cm-players') || {}).value) || 10;
  const fee   = parseInt((document.getElementById('cm-fee')   || {}).value) || 0;
  const errorDiv = document.getElementById('cm-error');

  const clearErr = () => { if (errorDiv) { errorDiv.style.display = 'none'; errorDiv.textContent = ''; } };
  const showErr  = (msg) => { if (errorDiv) { errorDiv.style.display = 'block'; errorDiv.textContent = msg; } };

  clearErr();

  if (!title || !title.trim()) { showErr('Please enter a match title.'); return; }
  if (!date)  { showErr('Please select a date.'); return; }
  if (!time)  { showErr('Please select a time.'); return; }

  // Stadium: use the modal's stadium dropdown if it's populated, or fall back to the cm-stadium select
  let stadiumId = '';
  const cmStadiumSel = document.getElementById('cm-stadium');
  if (cmStadiumSel) {
    stadiumId = cmStadiumSel.value;
  }
  if (!stadiumId) { showErr('Please select a stadium.'); return; }

  if (!currentUser?.name) {
    showErr('Please log in first.');
    navigateTo('login');
    return;
  }

  const matchData = {
    title: title.trim(),
    description: '',
    stadiumId,
    creator_id: currentUser._id || currentUser.id,
    date,
    time,
    maxPlayers,
    players: [currentUser.name],
    status: 'open',
    rules: [`${maxPlayers / 2} vs ${maxPlayers / 2}`, 'Fair play rules apply'],
    fee,
    type: selectedMatchType,
    code: selectedMatchType === 'private' ? currentMatchCode : null
  };

  const btn = document.querySelector('#page-create-match button[onclick="submitCreateMatch()"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Creating...'; }

  const result = await apiPost('/matches', matchData);

  if (btn) { btn.disabled = false; btn.textContent = '⚡ Create Match'; }

  if (result && !result.error) {
    showToast('🎉', `Match "${matchData.title}" created!`);
    await loadMatches();
    renderMatchesList();
    renderHomeMatches();
    navigateTo('matches');
  } else if (result && result.error === 'offline') {
    matchData._id = 'local_' + Date.now();
    matchData.id  = matchData._id;
    const localMatches = getLocalMatches();
    localMatches.push(matchData);
    safeStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(localMatches));
    matches.push(matchData);
    showToast('⚠️', `Offline: Match "${matchData.title}" saved locally!`);
    renderMatchesList();
    renderHomeMatches();
    navigateTo('matches');
  } else {
    showErr((result && result.error) || 'Failed to create match. Try again.');
  }
}

async function submitLogin() {
  const name = document.getElementById('login-username').value.trim();
  const phone = document.getElementById('login-phone').value.trim();
  const age = document.getElementById('login-age').value;
  const position = document.getElementById('login-position').value;
  const skillLevel = document.getElementById('login-skill').value;

  if (!name || !phone || !age || !position || !skillLevel) {
    showToast('⚠️', 'Please fill in all fields!');
    return;
  }

  if (parseInt(age) < 1 || parseInt(age) > 99) {
    showToast('⚠️', 'Please enter a valid age (1–99).');
    return;
  }

  // Check if user already exists (simple check by phone for this demo)
  // In a real app, the backend handles auth/registration distinction
  let existingUser = users.find(u => u.phone === phone);
  
  // Offline fallback: check if the phone matches the saved local user
  if (!existingUser) {
    const saved = getSavedUser();
    if (saved && saved.phone === phone) existingUser = saved;
  }

  if (existingUser) {
    // Login existing
    currentUser = existingUser;
    saveCurrentUser(currentUser);
    showToast('✅', `Welcome back, ${currentUser.name}!`);
  } else {
    // Register new
    const payload = {
      name,
      phone,
      age: parseInt(age),
      position,
      skillLevel,
      avatar: loginAvatarDataUrl,
      stats: { matchesPlayed: 0, goals: 0, rating: 5.0 },
      matchHistory: []
    };

    const res = await apiPost('/users', payload);
    if (res && !res.error) {
      currentUser = res;
      saveCurrentUser(currentUser);
      showToast('🎉', 'Account created successfully!');
      await loadUsers();
    } else {
      // Fallback if backend doesn't support registration (e.g. 405 Method Not Allowed) or offline
      if (res.error && (res.error.includes('405') || res.error.includes('404') || res.error === 'offline')) {
        currentUser = { ...payload, _id: 'local_' + Date.now() };
        saveCurrentUser(currentUser);
        users.push(currentUser);
        showToast('⚠️', 'Offline mode: Account created locally');
      } else {
        showToast('❌', res.error || 'Registration failed');
        return;
      }
    }
  }

  navigateTo('home');
  updateProfileHeader();
  renderEditProfile();
}

// ==================== ADD STADIUM MODAL ====================

function openAddStadiumModal() {
  const modal = document.getElementById('add-stadium-modal');
  modal.classList.add('open');
  _addModalHandlers(modal, closeAddStadiumModal);
}

function closeAddStadiumModal() {
  const modal = document.getElementById('add-stadium-modal');
  modal.classList.remove('open');
  _removeModalHandlers(modal);
}

async function addStadium() {
  const name = document.getElementById('new-stadium-name').value.trim();
  const address = document.getElementById('new-stadium-address').value.trim();
  const price = parseInt(document.getElementById('new-stadium-price').value);
  const surface = document.getElementById('new-stadium-surface').value;

  if (!name || !address || !price) {
    showToast('⚠️', 'Please fill in all required fields!');
    return;
  }

  const stadiumData = {
    name,
    city: address,
    capacity: 10000,
    address,
    price,
    surface,
    latitude: 36.07 + (Math.random() * 0.02 - 0.01),
    longitude: 4.765 + (Math.random() * 0.02 - 0.01),
    lat: 36.07 + (Math.random() * 0.02 - 0.01),
    lng: 4.765 + (Math.random() * 0.02 - 0.01),
    rating: 0,
    image: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop",
    images: ["https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600&h=400&fit=crop"],
    amenities: ["💡 Floodlights", "🅿️ Parking"],
    slots: ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"],
    unavailableSlots: [],
    description: `${name} - a great place to play football.`
  };

  const result = await apiPost('/stadiums', stadiumData);
  if (result && !result.error) {
    closeAddStadiumModal();
    showToast('🎉', `Stadium "${name}" added!`);
    await loadStadiums();
    renderOwnerStadiums();
    renderFeaturedStadiums();
    renderStadiumList();

    // Clear form
    document.getElementById('new-stadium-name').value = '';
    document.getElementById('new-stadium-address').value = '';
    document.getElementById('new-stadium-price').value = '';
  } else {
    showToast('❌', (result && result.error) ? result.error : 'Failed to add stadium. Try again.');
  }
}

// ==================== TOAST ====================

function showToast(icon, message) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-message').textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ==================== UTILS ====================

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// ==================== MODAL ACCESSIBILITY HELPERS ====================

const _focusableSelectors = 'a[href], area[href], input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function _getFocusable(container) {
  return Array.from(container.querySelectorAll(_focusableSelectors)).filter(el => el.offsetParent !== null);
}

function _addModalHandlers(modal, onClose) {
  const content = modal.querySelector('.modal-content');
  // save previously focused element
  modal._previouslyFocused = document.activeElement;

  // allow overlay click to close
  modal._overlayClick = (e) => { if (e.target === modal) onClose(); };
  modal.addEventListener('mousedown', modal._overlayClick);

  // key handling: Escape to close, Tab to trap
  modal._keyHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab') {
      const focusable = _getFocusable(content);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  document.addEventListener('keydown', modal._keyHandler);

  // set aria-hidden and focus
  modal.setAttribute('aria-hidden', 'false');
  // focus the first focusable element or the dialog container
  const focusable = _getFocusable(content);
  (focusable[0] || content).focus();
}

function _removeModalHandlers(modal) {
  const content = modal.querySelector('.modal-content');
  if (modal._overlayClick) modal.removeEventListener('mousedown', modal._overlayClick);
  if (modal._keyHandler) document.removeEventListener('keydown', modal._keyHandler);
  modal.setAttribute('aria-hidden', 'true');
  if (modal._previouslyFocused && typeof modal._previouslyFocused.focus === 'function') {
    modal._previouslyFocused.focus();
  }
  modal._overlayClick = null;
  modal._keyHandler = null;
  modal._previouslyFocused = null;
}

// ==================== INITIALIZATION ====================

async function initApp() {
  console.log('🚀 JustPlay initializing...');

  if (!_backendAvailable) console.info('Running in offline mode with local data (serve through WAMP for full features).');

  // Load data from API (including users)
  await Promise.all([loadStadiums(), loadMatches(), loadUsers()]);

  // Load leaderboard data from API
  if (typeof LeaderboardSystem !== 'undefined' && LeaderboardSystem.loadFromAPI) {
    LeaderboardSystem.loadFromAPI().catch(() => {});
  }

  // Ensure profile header and edit preview reflect loaded user
  try { updateProfileHeader(); } catch (e) { /* ignore */ }
  try { renderEditProfile(); } catch (e) { /* ignore */ }

  console.log(`📊 Loaded ${stadiums.length} stadiums, ${matches.length} matches`);

  // Render initial content
  renderFeaturedStadiums();
  renderHomeMatches();
  renderMatchesList();
  renderStadiumList();
  renderOwnerStadiums();

  // Keep browser/device back button synced with in-app pages.
  _setupBrowserHistoryNavigation();

  // Load teams and render home team card
  await loadMyTeams();
  renderHomeTeamCard();

  // Navigation event listeners
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      navigateTo(item.dataset.page);
    });
  });

  // Match tabs
  document.querySelectorAll('#match-tabs .tab-item').forEach(tab => {
    tab.addEventListener('click', () => setMatchTab(tab.dataset.tab));
  });

  // Search
  const searchInput = document.getElementById('map-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => filterStadiums(e.target.value));
  }

  // Wire up photo input handler
  const photoInput = document.getElementById('edit-photo-input');
  if (photoInput) {
    photoInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { showToast('⚠️', 'Please select an image file'); return; }

      // Read file as data URL then compress via canvas to reduce payload size
      const reader = new FileReader();
      reader.onload = () => {
        const originalDataUrl = reader.result;
        const img = new Image();
        img.onload = () => {
          const maxDim = 1024; // max width/height
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; } else { w = Math.round(w * (maxDim / h)); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          // convert to jpeg to improve compression (preserve PNG if necessary in fallback)
          let compressed = canvas.toDataURL('image/jpeg', 0.8);

          // fallback: if compression increased size, keep original
          const sizeOf = (d) => Math.round((d.length * 3) / 4 / 1024);
          try {
            if (sizeOf(compressed) > sizeOf(originalDataUrl)) compressed = originalDataUrl;
          } catch (e) {}

          selectedAvatarDataUrl = compressed;
          const editAvatarEl = document.getElementById('edit-profile-avatar');
          if (editAvatarEl) {
            editAvatarEl.style.backgroundImage = `url(${selectedAvatarDataUrl})`;
            editAvatarEl.style.backgroundRepeat = 'no-repeat';
            editAvatarEl.style.backgroundSize = 'cover';
            editAvatarEl.style.backgroundPosition = 'center';
            editAvatarEl.style.backgroundColor = 'transparent';
            editAvatarEl.textContent = '';
          }
          console.log(`Avatar sizes (KB): original=${sizeOf(originalDataUrl)}KB compressed=${sizeOf(selectedAvatarDataUrl)}KB`);
        };
        img.onerror = () => {
          // fallback to original data url
          selectedAvatarDataUrl = originalDataUrl;
          const editAvatarEl = document.getElementById('edit-profile-avatar');
          if (editAvatarEl) {
            editAvatarEl.style.backgroundImage = `url(${selectedAvatarDataUrl})`;
            editAvatarEl.textContent = '';
          }
        };
        img.src = originalDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  // Wire up login photo input handler
  const loginPhotoInput = document.getElementById('login-photo-input');
  if (loginPhotoInput) {
    loginPhotoInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { showToast('⚠️', 'Please select an image file'); return; }

      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 500;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; } else { w = Math.round(w * (maxDim / h)); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          loginAvatarDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          const preview = document.getElementById('login-avatar-preview');
          if (preview) {
            preview.style.backgroundImage = `url(${loginAvatarDataUrl})`;
            preview.textContent = '';
            preview.style.backgroundSize = 'cover';
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  console.log('✅ JustPlay ready!');

  // Make bottom nav bigger
  const bottomNav = document.getElementById('bottom-nav');
  if (bottomNav) {
    bottomNav.style.height = '80px';
    document.querySelectorAll('.page').forEach(p => p.style.paddingBottom = '90px');
  }

  // Theme (dark mode) init: read saved preference and update toggle
  // Uses 'dark-mode' class (matches CSS in app.html) and both storage keys for compatibility
  const darkToggle = document.getElementById('dark-mode-toggle');
  function applyTheme(isDark) {
    if (isDark) {
      document.body.classList.add('dark-mode');
      if (darkToggle) { darkToggle.classList.add('on'); darkToggle.setAttribute('aria-checked','true'); }
    } else {
      document.body.classList.remove('dark-mode');
      if (darkToggle) { darkToggle.classList.remove('on'); darkToggle.setAttribute('aria-checked','false'); }
    }
  }

  // Support both old key ('theme') and new unified key ('justplay-theme')
  const savedTheme = safeStorage.getItem('justplay-theme') || safeStorage.getItem('theme');
  const isDarkSaved = savedTheme === 'dark';
  applyTheme(isDarkSaved);

  // Toggle handler
  if (darkToggle) {
    darkToggle.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark-mode');
      if (isDark) {
        darkToggle.classList.add('on');
        darkToggle.setAttribute('aria-checked','true');
        localStorage.setItem('justplay-theme','dark');
        localStorage.setItem('theme','dark'); // keep old key in sync
      } else {
        darkToggle.classList.remove('on');
        darkToggle.setAttribute('aria-checked','false');
        localStorage.setItem('justplay-theme','light');
        localStorage.setItem('theme','light');
      }
    });
  }

  // Sidebar toggle handlers
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  function openSidebar() {
    if (!sidebar) return;
    sidebar.classList.add('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.add('visible');
    if (sidebarToggle) sidebarToggle.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('visible');
    if (sidebarToggle) sidebarToggle.setAttribute('aria-expanded', 'false');
  }
  // expose closeSidebar to global scope for inline handlers
  window.closeSidebar = closeSidebar;

  if (sidebarToggle) sidebarToggle.addEventListener('click', () => {
    if (sidebar && sidebar.classList.contains('open')) closeSidebar(); else openSidebar();
  });
  if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });

  // Check for login action from index.html
  const urlParams = new URLSearchParams(window.location.search);
  const action = urlParams.get('action');

  if (action) {
    // Use a small delay to ensure the UI is ready for modals
    setTimeout(() => {
      const isUserLoggedIn = !!getSavedUser();

      if (action === 'login' && !isUserLoggedIn) {
        navigateTo('login');
      } else if (action === 'create_match') {
        if (isUserLoggedIn) {
          goToCreateMatchPage();
        } else {
          showToast('🔐', 'Please log in to create a match.');
          navigateTo('login');
        }
      } else if (action === 'join_match') {
        navigateTo('matches');
      }
    }, 100);
  }
}

function updateProfileHeader() {
  const avatarEl = document.getElementById('profile-avatar');
  const pname = document.getElementById('profile-name');
  const prole = document.getElementById('profile-role');
  const pjob = document.getElementById('profile-job');
  const sidebarLoginBtn = document.getElementById('sidebar-login-btn');
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  const sidebarUsername = document.getElementById('sidebar-username');
  const sidebarRole = document.getElementById('sidebar-role');

  if (!currentUser) {
    // Guest State
    if (pname) pname.textContent = 'Guest';
    if (prole) prole.textContent = '⚽ Player';
    if (pjob) pjob.style.display = 'none';
    if (avatarEl) {
      avatarEl.style.backgroundImage = '';
      avatarEl.style.backgroundColor = '#334155';
      avatarEl.textContent = '👤';
    }
    if (sidebarLoginBtn) sidebarLoginBtn.style.display = 'flex';
    if (sidebarAvatar) {
      sidebarAvatar.style.backgroundImage = '';
      sidebarAvatar.textContent = '?';
    }
    if (sidebarUsername) sidebarUsername.textContent = 'Guest';
    if (sidebarRole) sidebarRole.textContent = 'Player';

    // Reset all other avatars to default
    ['matches-user-avatar', 'teams-user-avatar', 'home-avatar'].forEach(function(aid) {
      var el = document.getElementById(aid);
      if (el) { el.style.backgroundImage = ''; el.textContent = 'P'; }
    });
    var _hn = document.getElementById('home-username');
    if (_hn) _hn.textContent = 'Player';
    var _mn = document.getElementById('matches-user-name');
    if (_mn) _mn.textContent = 'Player';
    var _tn = document.getElementById('teams-user-name');
    if (_tn) _tn.textContent = 'Player';

    // Reset profile stats to 0
    var pm = document.getElementById('profile-matches-played');
    var pw = document.getElementById('profile-wins');
    var pg = document.getElementById('profile-goals');
    if (pm) pm.textContent = '0';
    if (pw) pw.textContent = '0';
    if (pg) pg.textContent = '0';
  } else {
    // Logged In State
    var displayName = currentUser.name || currentUser.username || '';
    var initials = displayName ? displayName.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : '?';
    var role = currentUser.role || 'player';
    var roleDisplay = role === 'stadium_owner' ? '🏟️ Stadium Owner' : '⚽ ' + role.charAt(0).toUpperCase() + role.slice(1);

    if (pname) pname.textContent = displayName;
    if (prole) prole.textContent = roleDisplay;
    
    // Display job field for stadium owners
    if (pjob) {
      if (role === 'stadium_owner' && currentUser.job) {
        pjob.textContent = '💼 ' + currentUser.job;
        pjob.style.display = 'block';
      } else {
        pjob.style.display = 'none';
      }
    }
    
    if (avatarEl) {
      if (currentUser.avatar) {
        avatarEl.style.backgroundImage = `url(${currentUser.avatar})`;
        avatarEl.style.backgroundRepeat = 'no-repeat';
        avatarEl.style.backgroundSize = 'cover';
        avatarEl.style.backgroundPosition = 'center';
        avatarEl.textContent = '';
      } else {
        avatarEl.style.backgroundImage = '';
        avatarEl.style.backgroundColor = '';
        avatarEl.textContent = initials;
      }
    }
    if (sidebarLoginBtn) sidebarLoginBtn.style.display = 'none';
    if (sidebarAvatar) {
      if (currentUser.avatar) {
        sidebarAvatar.style.backgroundImage = 'url(' + currentUser.avatar + ')';
        sidebarAvatar.style.backgroundSize = 'cover';
        sidebarAvatar.style.backgroundPosition = 'center';
        sidebarAvatar.textContent = '';
      } else {
        sidebarAvatar.style.backgroundImage = '';
        sidebarAvatar.textContent = initials.charAt(0);
      }
    }
    if (sidebarUsername) sidebarUsername.textContent = displayName;
    if (sidebarRole) sidebarRole.textContent = role.charAt(0).toUpperCase() + role.slice(1);

    // Update ALL avatar locations across pages
    var _allAvatarIds = ['matches-user-avatar', 'teams-user-avatar', 'home-avatar'];
    _allAvatarIds.forEach(function(aid) {
      var el = document.getElementById(aid);
      if (!el) return;
      if (currentUser.avatar) {
        el.style.backgroundImage = 'url(' + currentUser.avatar + ')';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.textContent = '';
      } else {
        el.style.backgroundImage = '';
        el.textContent = initials.charAt(0);
      }
    });
    // Update name labels
    var _mn = document.getElementById('matches-user-name');
    var _tn = document.getElementById('teams-user-name');
    var _hn = document.getElementById('home-username');
    if (_mn) _mn.textContent = displayName;
    if (_tn) _tn.textContent = displayName;
    if (_hn) _hn.textContent = displayName;

    // Update profile stats from user data
    var pm = document.getElementById('profile-matches-played');
    var pw = document.getElementById('profile-wins');
    var pg = document.getElementById('profile-goals');
    if (pm) pm.textContent = currentUser.matches_played || 0;
    if (pw) pw.textContent = currentUser.wins || 0;
    if (pg) pg.textContent = currentUser.goals || 0;

    // Also fetch fresh stats from API
    loadProfileStats();
  }

  // Show/hide owner dashboard link
  const ownerMenuItem = document.getElementById('owner-dashboard-menu-item');
  if (ownerMenuItem) {
    ownerMenuItem.style.display = (currentUser && currentUser.role === 'stadium_owner') ? 'flex' : 'none';
  }
  // ===== CHECK HASH FROM LANDING =====
  if (window.location.hash === '#login') {
    const isLoggedIn = !!getSavedUser();
    if (!isLoggedIn) {
      setTimeout(() => navigateTo('login'), 150);
    }
  } else if (window.location.hash === '#matches') {
    setTimeout(() => navigateTo('matches'), 150);
  }
}

// Fetch profile stats from API
async function loadProfileStats() {
  if (!currentUser || !currentUser._id) return;
  try {
    const data = await apiGet('/users/' + currentUser._id + '/stats');
    if (data) {
      var pm = document.getElementById('profile-matches-played');
      var pw = document.getElementById('profile-wins');
      var pg = document.getElementById('profile-goals');
      if (pm) pm.textContent = data.matches || 0;
      if (pw) pw.textContent = data.wins || 0;
      if (pg) pg.textContent = data.goals || 0;
    }
  } catch(e) { /* ignore */ }
}

// Load owner dashboard data dynamically
async function loadOwnerDashboard() {
  if (!currentUser || !currentUser._id) return;
  try {
    var data = await apiGet('/owner/' + currentUser._id + '/stats');
    if (data) {
      var el;
      el = document.getElementById('owner-stat-stadiums');
      if (el) el.textContent = data.stadiums || 0;
      el = document.getElementById('owner-stat-reservations');
      if (el) el.textContent = data.reservations || 0;
      el = document.getElementById('owner-stat-revenue');
      if (el) el.textContent = (data.revenue || 0) + ' DA';
      el = document.getElementById('owner-stat-rating');
      if (el) el.textContent = data.avg_rating || 0;
    }
  } catch(e) { /* ignore */ }

  // Load reservations
  try {
    var reservations = await apiGet('/owner/' + currentUser._id + '/reservations');
    var container = document.getElementById('owner-reservations');
    if (container && Array.isArray(reservations)) {
      if (reservations.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-muted,#7a9a7a); font-size:13px;">No reservations yet</div>';
      } else {
        container.innerHTML = reservations.map(function(r) {
          return '<div class="reservation-card">' +
            '<div>' +
            '<div class="reservation-name">' + (r.user_name || 'Unknown') + ' — ' + (r.stadium_name || '') + '</div>' +
            '<div class="reservation-time">📅 ' + (r.booking_date || '') + ' • ' + (r.slot_time ? r.slot_time.substring(0,5) : '') + '</div>' +
            '</div>' +
            '<div class="reservation-badge ' + (r.status || 'pending') + '">' + (r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : 'Pending') + '</div>' +
            '</div>';
        }).join('');
      }
    }
  } catch(e) { /* ignore */ }
}

// Load notifications dynamically
async function loadNotifications() {
  var container = document.getElementById('notifications-container');
  if (!container) return;

  if (!currentUser || !currentUser._id) {
    container.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted,#7a9a7a); font-size:13px;">Log in to see your notifications</div>';
    return;
  }

  try {
    var data = await apiGet('/users/' + currentUser._id + '/notifications');
    if (Array.isArray(data) && data.length > 0) {
      container.innerHTML = data.map(function(n) {
        var iconClass = n.type === 'warning' ? 'warning' : (n.type === 'info' ? 'info' : 'success');
        return '<div class="notification-card">' +
          '<div class="notification-icon-wrapper ' + iconClass + '">' + (n.icon || 'ℹ️') + '</div>' +
          '<div class="notification-text">' +
          '<div class="notification-title">' + (n.title || '') + '</div>' +
          '<div class="notification-desc">' + (n.desc || n.description || '') + '</div>' +
          '<div class="notification-time">' + (n.time || '') + '</div>' +
          '</div></div>';
      }).join('');
    } else {
      container.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted,#7a9a7a); font-size:13px;">No notifications yet</div>';
    }
  } catch(e) {
    container.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted,#7a9a7a); font-size:13px;">No notifications yet</div>';
  }
}

// Wait for DOM then init
document.addEventListener('DOMContentLoaded', initApp);
// Ensure header reflects current user after initial data load

const trackPrevious = (el) => {
  const radios = el.querySelectorAll('input[type="radio"]');
  let previousValue = null;
  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        el.setAttribute('c-previous', previousValue ?? '');
        previousValue = radio.getAttribute('c-option');
      }
    });
  });
};
