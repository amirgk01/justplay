// 🏆 LEADERBOARD SYSTEM

const LeaderboardSystem = {
  players: [],
  _loaded: false,

  loadFromAPI: async function() {
    if (this._loaded) return;
    try {
      const res = await fetch(API_BASE + '/leaderboard');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          this.players = data.map(function(p) {
            return {
              id: p.id,
              name: p.name || p.username,
              rating: parseFloat(p.rating) || 0,
              wins: parseInt(p.wins) || 0,
              goals: parseInt(p.goals) || 0,
              matches_played: parseInt(p.matches_played) || 0
            };
          });
          this._loaded = true;
        }
      }
    } catch(e) {
      console.warn('LeaderboardSystem: API fetch failed:', e.message);
    }
  },

  getRankedPlayers: function() {
    if (!this.players || this.players.length === 0) return [];
    return [...this.players].sort((a, b) => b.rating - a.rating);
  },

  renderLeaderboard: function() {
    try {
      const players = this.getRankedPlayers();
      
      if (!players || players.length === 0) {
        return '<div style="background:var(--card,#fff);padding:15px;border-radius:12px;color:var(--text-muted,#7a9a7a);text-align:center;">No leaderboard data yet. Play some matches!</div>';
      }

      return `
        <div style="background:var(--card,#fff);padding:15px;border-radius:12px;">
          <h2 style="margin:0 0 12px 0;color:#2dd4bf;">🏆 Leaderboard</h2>

          ${players.map((p, i) => `
            <div style="padding:8px;border-bottom:1px solid var(--border,#eee);display:flex;justify-content:space-between;align-items:center;">
              <span style="color:var(--text,#1a2e1a);">${i + 1}️⃣ ${p.name}</span>
              <span style="color:#2dd4bf;font-weight:700;">⭐ ${p.rating}</span>
            </div>
          `).join('')}
        </div>
      `;
    } catch(e) {
      console.error('LeaderboardSystem.renderLeaderboard error:', e.message);
      return '<div style="color:#e74c3c;">Error rendering leaderboard</div>';
    }
  }
};