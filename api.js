/**
 * LexBharat Frontend API Client
 * Drop this <script> into Index.html and call LexAPI.*() instead of
 * reading hardcoded JS arrays.
 *
 * Add to Index.html:
 *   <script src="api.js"></script>
 */

const LexAPI = (() => {
  const BASE = window.LEXBHARAT_API_URL || 'http://localhost:5000/api';
  let _token = localStorage.getItem('lb_token') || null;

  // ── Core fetch wrapper ────────────────────────────────────────────
  async function request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (_token) headers['Authorization'] = `Bearer ${_token}`;

    const res = await fetch(`${BASE}${path}`, { headers, ...options });
    const data = await res.json();

    if (!res.ok) {
      const err = new Error(data.error || `API error ${res.status}`);
      err.status = res.status;
      err.data   = data;
      throw err;
    }
    return data;
  }

  const get    = (path, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`${path}${qs ? '?' + qs : ''}`);
  };
  const post   = (path, body) => request(path, { method: 'POST',   body: JSON.stringify(body) });
  const put    = (path, body) => request(path, { method: 'PUT',    body: JSON.stringify(body) });
  const del    = (path)       => request(path, { method: 'DELETE' });

  // ── Auth ──────────────────────────────────────────────────────────
  const auth = {
    async login(email, password) {
      const data = await post('/auth/login', { email, password });
      _token = data.token;
      localStorage.setItem('lb_token', _token);
      return data;
    },
    async register(payload) {
      const data = await post('/auth/register', payload);
      _token = data.token;
      localStorage.setItem('lb_token', _token);
      return data;
    },
    async logout() {
      await post('/auth/logout', {});
      _token = null;
      localStorage.removeItem('lb_token');
    },
    async me()  { return get('/auth/me'); },
    async updateMe(payload) { return put('/auth/me', payload); },
    async newsletter(email) { return post('/auth/newsletter', { email }); },
    async bookmarkJudgment(judgmentId) {
      return post(`/auth/bookmark/judgment/${judgmentId}`, {});
    },
    async updateWatchlist(payload) { return put('/auth/watchlist', payload); },
    isLoggedIn() { return !!_token; },
    getToken()   { return _token; },
  };

  // ── Judgments ─────────────────────────────────────────────────────
  const judgments = {
    list(params = {})        { return get('/judgments', params); },
    featured()               { return get('/judgments/featured'); },
    get(id)                  { return get(`/judgments/${id}`); },
    actsIndex(q = '')        { return get('/judgments/acts-index', q ? { q } : {}); },
    search(q, filters = {})  { return get('/judgments', { q, ...filters }); },
    create(data)             { return post('/judgments', data); },
    update(id, data)         { return put(`/judgments/${id}`, data); },
    remove(id)               { return del(`/judgments/${id}`); },
  };

  // ── Articles ──────────────────────────────────────────────────────
  const articles = {
    list(params = {})    { return get('/articles', params); },
    get(slug)            { return get(`/articles/${slug}`); },
    featured()           { return get('/articles', { featured: 'true', limit: 6 }); },
    byCategory(cat)      { return get('/articles', { category: cat }); },
    create(data)         { return post('/articles', data); },
    update(slug, data)   { return put(`/articles/${slug}`, data); },
    remove(slug)         { return del(`/articles/${slug}`); },
  };

  // ── Events ────────────────────────────────────────────────────────
  const events = {
    upcoming(limit = 6)  { return get('/events', { limit }); },
    past(limit = 6)      { return get('/events', { past: 'true', limit }); },
    create(data)         { return post('/events', data); },
    update(id, data)     { return put(`/events/${id}`, data); },
    remove(id)           { return del(`/events/${id}`); },
  };

  // ── Deadlines ─────────────────────────────────────────────────────
  const deadlines = {
    list(params = {})    { return get('/deadlines', params); },
    byCategory(cat)      { return get('/deadlines', { category: cat }); },
    create(data)         { return post('/deadlines', data); },
    update(id, data)     { return put(`/deadlines/${id}`, data); },
  };

  // ── Acts ──────────────────────────────────────────────────────────
  const acts = {
    list(params = {})    { return get('/acts', params); },
    featured()           { return get('/acts', { featured: 'true' }); },
    get(id)              { return get(`/acts/${id}`); },
    create(data)         { return post('/acts', data); },
    update(id, data)     { return put(`/acts/${id}`, data); },
  };

  // ── Search ────────────────────────────────────────────────────────
  const search = {
    all(q, limit = 5)            { return get('/search', { q, type: 'all', limit }); },
    judgments(q, limit = 10)     { return get('/search', { q, type: 'judgments', limit }); },
    autocomplete(q)              { return get('/search/autocomplete', { q }); },
  };

  // ── Health ────────────────────────────────────────────────────────
  const health = () => get('/health');

  // ── Convenience: load home page data in one parallel call ─────────
  async function loadHomePage() {
    const [featuredJudgments, latestArticles, upcomingEvents, urgentDeadlines] = await Promise.all([
      judgments.featured(),
      articles.list({ limit: 6, sort: '-publishedAt' }),
      events.upcoming(3),
      deadlines.list({ urgency: 'urgent', days: 14 }),
    ]);
    return { featuredJudgments, latestArticles, upcomingEvents, urgentDeadlines };
  }

  // ── Expose public API ─────────────────────────────────────────────
  return { auth, judgments, articles, events, deadlines, acts, search, health, loadHomePage };
})();

// Make available globally for use in Index.html onclick handlers
window.LexAPI = LexAPI;

// Example: Replace SAMPLE_JUDGMENTS with live API data
// Call this from navigate('judgments') in Index.html instead of loadSampleData()
async function loadJudgmentsFromAPI(courtFilter, areaFilter, searchQuery) {
  try {
    const params = { limit: 20 };
    if (courtFilter)  params.court = courtFilter;
    if (areaFilter)   params.area  = areaFilter;
    if (searchQuery)  params.q     = searchQuery;

    const response = await LexAPI.judgments.list(params);
    renderFeedItems(response.data.map(j => ({
      id: j.judgmentId,
      courtKey: j.court,
      courtName: j.courtName || j.court,
      title: j.title,
      citation: j.citation,
      date: j.judgment_date || j.date,
      bench: j.bench,
      holding: j.holding,
      significance: j.significance,
      tags: j.tags || [],
      actsReferred: j.acts || [],
      viewCount: j.view_count || j.viewCount,
      sourceUrl: j.source_url || j.sourceUrl,
    })), false);
  } catch (err) {
    console.error('API load failed, falling back to local data:', err.message);
    loadSampleData(courtFilter, areaFilter); // graceful fallback
  }
}

// Example: Load acts index from API
async function loadActsIndexFromAPI(searchQuery) {
  try {
    const response = await LexAPI.judgments.actsIndex(searchQuery);
    ACTS_INDEX = response.data; // replace the in-memory index
    _actsIndexBuilt = true;
    filterActsIndex();
  } catch (err) {
    console.warn('Acts index API unavailable, using local data:', err.message);
    buildActsIndex(); // fallback to local
  }
}
