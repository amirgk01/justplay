// 📊 STATS SYSTEM

const StatsSystem = {
  _cache: {},

  get players() {
    // Lazy-load from LeaderboardSystem (ensures it is loaded first).
    return typeof LeaderboardSystem !== 'undefined' ? LeaderboardSystem.players : [];
  },

  /**
   * Fetches stats for a player from the API.
   * Returns cached data if available.
   */
  fetchStats: async function(playerId) {
    // Prevent API calls with invalid IDs
    if (!playerId || !Number.isFinite(playerId) || isNaN(playerId)) {
      console.warn('StatsSystem: Invalid playerId', playerId);
      return null;
    }

    if (this._cache[playerId]) return this._cache[playerId];

    try {
      const res = await fetch(API_BASE + '/users/' + playerId + '/stats');
      if (res.ok) {
        const data = await res.json();
        this._cache[playerId] = {
          id: playerId,
          matches_played: data.matches || 0,
          wins: data.wins || 0,
          goals: data.goals || 0,
          rating: data.rating || 0
        };
        return this._cache[playerId];
      }
    } catch(e) {
      console.warn('StatsSystem: API fetch failed for', playerId);
    }

    // Fallback to leaderboard data
    return this.getStats(playerId);
  },

  /**
   * Returns the player object for the given id, or null if not found.
   */
  getStats: function(playerId) {
    if (this._cache[playerId]) return this._cache[playerId];
    return this.players.find(p => p.id === playerId) || null;
  },

  /**
   * Returns total matches played for a player.
   * Reads matches_played (DB field) or matchesPlayed (camelCase alias).
   * Falls back to wins * 2 as a safe estimate when neither is available.
   */
  getMatchesPlayed: function(playerId) {
    const p = this.getStats(playerId);
    if (!p) return 0;
    return p.matches_played || p.matchesPlayed || (p.wins ? p.wins * 2 : 0);
  },

  /**
   * Returns win rate as a percentage (0–100).
   * Never divides by zero.
   */
  getWinRate: function(playerId) {
    const p = this.getStats(playerId);
    if (!p) return 0;

    const played = this.getMatchesPlayed(playerId);
    if (played === 0) return 0;

    return Math.round(((p.wins ?? 0) / played) * 100);
  },

  /**
   * Renders an HTML stats card for the given player id.
   * Returns an error message string if the player is not found.
   */
  renderStats: function(playerId) {
    const p = this.getStats(playerId);
    if (!p) return '<div style="color:#e74c3c;">Player not found</div>';

    const played  = this.getMatchesPlayed(playerId);
    const winRate = this.getWinRate(playerId);

    return `
      <div style="background:#fff;padding:15px;border-radius:12px;">
        <h2>📊 Stats</h2>
        <p>Matches Played: ${played}</p>
        <p>Wins: ${p.wins ?? 0}</p>
        <p>Goals: ${p.goals ?? 0}</p>
        <p>Win Rate: ${winRate}%</p>
      </div>
    `;
  }
};