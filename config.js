// PitchAPI configuration
// Sign up at https://pitchapi.dev/get-api-key to get your free API key
// Free plan: 15,000 requests/day, covers current and previous season
// Replace 'pk_live_YOUR_KEY' with your actual key

// Base URL for PitchAPI
window.API_BASE = 'https://api.pitchapi.dev/v1';

// Your PitchAPI key - KEEP THIS SERVER-SIDE!
// For client-side use, you need a server proxy. This demo uses a simple approach.
window.API_KEY = 'pk_live_YOUR_API_KEY_HERE'; // TODO: Replace with your actual key

// Cache configuration - PitchAPI caches 8s by default
window.CACHE_TTL = 8000;

// In-memory cache
window.cache = new Map();

/**
 * Fetch from PitchAPI with caching
 * @param {string} path - API path (e.g., 'matches/eng.1/scoreboard')
 * @returns {Promise<Object>} - Parsed JSON response
 */
async function pitchFetch(path) {
  const cacheKey = path + '-' + Date.now();
  if (window.cache.has(cacheKey) && Date.now() - window.cache.get(cacheKey).t < window.CACHE_TTL) {
    return window.cache.get(cacheKey).data;
  }

  const response = await fetch(`${window.API_BASE}/${path}`, {
    method: 'GET',
    headers: {
      'X-API-KEY': window.API_KEY,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API error: ${response.status}`);
  }

  const data = await response.json();
  window.cache.set(cacheKey, { t: Date.now(), data });
  return data;
}

/**
 * Get matches for a league and optional date
 * @param {string} league - League ID (e.g., 'eng.1')
 * @param {string} [date] - Date in YYYY-MM-DD format
 * @returns {Promise<Array>} - Array of match objects
 */
async function getMatches(league, date) {
  const path = date
    ? `matches/${league}/scoreboard?dates=${date}`
    : `matches/${league}/scoreboard`;
  const data = await pitchFetch(path);
  // Handle both data.data and direct array return
  if (data && data.data) return data.data;
  if (Array.isArray(data)) return data;
  return data.matches || [];
}

/**
 * Get match details by ID
 * @param {string} matchId - Match ID (e.g., 'm_B8x2K9')
 * @returns {Promise<Object>} - Match details
 */
async function getMatchDetails(matchId) {
  const data = await pitchFetch(`matches/${matchId}`);
  if (data && data.data) return data.data;
  return data;
}

/**
 * Get match events (narrative/events)
 * @param {string} matchId - Match ID
 * @returns {Promise<Array>} - Array of event objects
 */
async function getMatchEvents(matchId) {
  const data = await pitchFetch(`matches/${matchId}/events`);
  if (data && data.data) return data.data;
  if (Array.isArray(data)) return data;
  return data.events || [];
}

/**
 * Get lineups for a match
 * @param {string} matchId - Match ID
 * @returns {Promise<Object>} - Lineup data
 */
async function getMatchLineups(matchId) {
  const data = await pitchFetch(`matches/${matchId}/lineups`);
  if (data && data.data) return data.data;
  return data;
}

/**
 * Get shot data for a match
 * @param {string} matchId - Match ID
 * @returns {Promise<Array>} - Array of shot objects
 */
async function getMatchShots(matchId) {
  const data = await pitchFetch(`matches/${matchId}/shots`);
  if (data && data.data) return data.data;
  if (Array.isArray(data)) return data;
  return data.shots || [];
}

/**
 * Get advanced analytics for a match
 * @param {string} matchId - Match ID
 * @returns {Promise<Object>} - Advanced metrics
 */
async function getMatchAdvanced(matchId) {
  const data = await pitchFetch(`matches/${matchId}/advanced`);
  if (data && data.data) return data.data;
  return data;
}

/**
 * Get player stats for a match
 * @param {string} matchId - Match ID
 * @returns {Promise<Array>} - Array of player stat lines
 */
async function getMatchPlayerStats(matchId) {
  const data = await pitchFetch(`matches/${matchId}/player-stats`);
  if (data && data.data) return data.data;
  if (Array.isArray(data)) return data;
  return data.players || [];
}

/**
 * Get momentum data for a match
 * @param {string} matchId - Match ID
 * @returns {Promise<Array>} - Momentum data
 */
async function getMatchMomentum(matchId) {
  const data = await pitchFetch(`matches/${matchId}/momentum`);
  if (data && data.data) return data.data;
  if (Array.isArray(data)) return data;
  return data.momentum || [];
}

/**
 * Format a PitchAPI event to match the old format
 * @param {Object} event - PitchAPI event object
 * @returns {Object} - Formatted event object
 */
function formatPitchEvent(event) {
  const typeMap = {
    'goal': 'goal',
    'yellow_card': 'yellow', 
    'red_card': 'red',
    'penalty_miss': 'pen',
    'penalty_saved': 'pen',
    'penalty_scored': 'goal'
  };

  const kind = typeMap[event.type?.type] || 'goal';
  const side = event.team.homeAway === 'home' ? 'h' : 'a';
  const min = event.clock?.displayValue || '0';
  const displayMin = event.clock?.displayValue || min;

  return {
    k: event.id || `p${event.id}`,
    x: kind === 'goal' ? `⚽ ${event.athletes_involved?.[0]?.shortName || 'Mål'}` : '',
    m: min,
    i: kind === 'goal' ? '⚽' : (kind === 'yellow' ? '🟨' : kind === 'red' ? '🟥' : ''),
    t: Math.floor((new Date().getTime() - new Date(event.date).getTime()) / 60000),
    s: side,
    d: false,
    text: kind === 'goal' 
      ? `MÅL! ${event.athletes_involved?.[0]?.shortName || 'Mål'} ${displayMin}`
      : kind === 'yellow'
      ? `🟨 Gult kort: ${event.athletes_involved?.[0]?.shortName || 'Spiller'} ${displayMin}`
      : kind === 'red'
      ? `🟥 Rødt kort: ${event.athletes_involved?.[0]?.shortName || 'Spiller'} ${displayMin}`
      : ''
  };
}
