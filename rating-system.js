// ⭐ RATING SYSTEM
// Stores ratings locally in localStorage.
// When the backend API is available, ratings are persisted server-side via apiPost().

const RatingSystem = {
  _storageKey: 'justplay_ratings',

  ratings: (function() {
    try {
      const raw = localStorage.getItem('justplay_ratings');
      const parsed = raw ? JSON.parse(raw) : {};
      // Guard: parsed value must be a plain object, not an array or null
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch(e) {
      console.warn('RatingSystem: failed to load from localStorage:', e.message);
      return {};
    }
  })(),

  saveToStorage: function() {
    try {
      localStorage.setItem(this._storageKey, JSON.stringify(this.ratings));
      return true;
    } catch(e) {
      console.warn('RatingSystem: localStorage save error (quota exceeded?):', e.message);
      return false;
    }
  },

  addRating: function(playerId, rating, review = '') {
    if (!playerId) { console.warn('RatingSystem.addRating: missing playerId'); return; }
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      console.warn('RatingSystem.addRating: rating must be 1–5, got', rating); return;
    }

    if (!this.ratings[playerId]) this.ratings[playerId] = [];

    this.ratings[playerId].push({
      id:      Date.now(),
      rating:  rating,
      review:  review,
      ratedAt: new Date().toISOString()
    });

    this.saveToStorage();

    // Sync to backend if available (silent fail — local data is source of truth)
    if (typeof apiPost === 'function' && typeof _backendAvailable !== 'undefined' && _backendAvailable) {
      apiPost(`/users/${playerId}/rate`, { rating, review }).catch(() => {});
    }
  },

  getAverageRating: function(playerId) {
    const ratings = this.ratings[playerId];
    if (!ratings || ratings.length === 0) return 0;
    const sum = ratings.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / ratings.length).toFixed(1);
  },

  getRatingCount: function(playerId) {
    return (this.ratings[playerId] || []).length;
  },

  renderStars: function(rating) {
    let stars = '';
    const r = Math.round(rating); // handles fractional ratings (e.g. 3.6 → 4 stars)
    for (let i = 1; i <= 5; i++) {
      stars += i <= r ? '⭐' : '☆';
    }
    return stars;
  },

  renderRatingCard: function(playerId, playerName) {
    const ratings = this.ratings[playerId] || [];
    const avg     = this.getAverageRating(playerId);

    return `
      <div style="background:#fff;padding:15px;border-radius:12px;border:1px solid #ddd;">
        <h3>${playerName || 'Unknown Player'}</h3>
        <h2>⭐ ${avg}/5</h2>
        <p>${ratings.length} review${ratings.length !== 1 ? 's' : ''}</p>

        ${ratings.map(r => `
          <div style="margin-top:10px;">
            <div>${this.renderStars(r.rating)}</div>
            ${r.review ? `<small style="color:#555;">${r.review}</small>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }
};