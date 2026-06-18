// admin.js - LexBharat Admin Dashboard Logic

const token = localStorage.getItem('lb_token');
let currentPage = 1;

document.addEventListener('DOMContentLoaded', () => {
  verifyAdminAccess();
});

function verifyAdminAccess() {
  const userStr = localStorage.getItem('lb_user');
  if (!token || !userStr) { kickOut(); return; }
  try {
    const user = JSON.parse(userStr);
    if (user.role !== 'admin') { kickOut(); return; }
    document.getElementById('adminEmail').innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      ${user.email}
    `;
    loadJudgments();
  } catch (e) { kickOut(); }
}

function kickOut() {
  localStorage.removeItem('lb_token');
  localStorage.removeItem('lb_user');
  window.location.href = '/';
}

function adminLogout() { kickOut(); }

// ── Load judgments table ──────────────────────────────────────────────
async function loadJudgments(page = 1) {
  try {
    const res  = await fetch(`/api/judgments?page=${page}&limit=50`);
    const data = await res.json();
    if (data.success) {
      document.getElementById('statJudgments').innerText = data.total || data.data.length;
      renderTable(data.data, data.total, page);
    } else {
      document.getElementById('judgmentsTableBody').innerHTML =
        `<tr><td colspan="6" style="color:red">Failed to load data.</td></tr>`;
    }
  } catch (err) {
    document.getElementById('judgmentsTableBody').innerHTML =
      `<tr><td colspan="6" style="color:red">API Error: ${err.message}</td></tr>`;
  }
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function renderTable(judgments, total, page) {
  const tbody = document.getElementById('judgmentsTableBody');
  tbody.innerHTML = '';

  if (!judgments.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:2rem">
      No judgments found. Use "Run Aggregator" to fetch from IndiaKanoon.
    </td></tr>`;
    return;
  }

  judgments.forEach(j => {
    const hasAI = !!(j.aiSummary && j.aiSummary.layman && j.aiSummary.layman.text);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-family:monospace;color:var(--text-muted);font-size:12px">${esc(j.judgmentId)}</td>
      <td style="font-weight:500;max-width:320px">
        <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(j.title)}</div>
        ${hasAI ? '<div style="font-size:10px;color:#10b981;margin-top:3px">✓ AI Summary Ready</div>'
                : '<div style="font-size:10px;color:#f59e0b;margin-top:3px">⚠ No AI Summary</div>'}
      </td>
      <td><span class="badge">${esc(j.court)}</span></td>
      <td style="color:var(--text-muted);font-size:12px">${esc(j.date)}</td>
      <td style="font-size:11px;color:var(--text-muted)">
        ${j.sourceUrl ? `<a href="${esc(j.sourceUrl)}" target="_blank" style="color:#3b82f6">IK ↗</a>` : '—'}
      </td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-ai" onclick="previewSummary('${esc(j.judgmentId)}', '${esc(j.title.replace(/'/g, "\\'"))}')">
            👁 Preview
          </button>
          <button class="btn btn-ai" style="background:#f59e0b10;color:#f59e0b;border-color:#f59e0b40"
            onclick="runResummarize('${esc(j.judgmentId)}', this)">
            🔄 Re-AI
          </button>
          <button class="btn" style="background:#ef444410;color:#ef4444;border:1px solid #ef444440"
            onclick="deleteJudgment('${esc(j.judgmentId)}', this)">
            🗑 Delete
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
  
  // Update pagination controls
  const totalPages = Math.ceil(total / 50);
  document.getElementById('pageInfo').innerText = `Page ${page} of ${totalPages}`;
  document.getElementById('prevPageBtn').disabled = (page <= 1);
  document.getElementById('nextPageBtn').disabled = (page >= totalPages);
}

function changePage(delta) {
  currentPage += delta;
  loadJudgments(currentPage);
}

// ── Preview AI summary ────────────────────────────────────────────────
async function previewSummary(judgmentId, title) {
  const modal      = document.getElementById('aiModal');
  const modalBody  = document.getElementById('aiModalBody');
  const modalTitle = document.getElementById('aiModalTitle');

  modalTitle.innerText = title || judgmentId;
  modalBody.innerHTML  = `<div class="loading-spinner"></div><p style="text-align:center;color:var(--text-muted)">Loading...</p>`;
  modal.classList.add('active');

  try {
    const res  = await fetch(`/api/judgments/${judgmentId}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Not found');
    const j = data.data;
    const ai = j.aiSummary && j.aiSummary.layman;

    if (ai && ai.text) {
      modalBody.innerHTML = `
        <div style="margin-bottom:1.2rem">
          <h3 style="color:var(--accent);margin-bottom:.5rem">AI Summary <span style="font-size:11px;font-weight:400;color:var(--text-muted)">(DeepSeek · ${ai.generatedAt ? new Date(ai.generatedAt).toLocaleDateString() : 'cached'})</span></h3>
          <p style="line-height:1.7">${esc(ai.text)}</p>
        </div>
        ${ai.keyPoints && ai.keyPoints.length ? `
        <div style="margin-bottom:1.2rem">
          <h3 style="color:var(--accent);margin-bottom:.5rem">Key Points</h3>
          <ul style="padding-left:1.2rem;line-height:1.8">
            ${ai.keyPoints.map(kp => `<li>${esc(kp)}</li>`).join('')}
          </ul>
        </div>` : ''}
        ${ai.practicalImplications ? `
        <div>
          <h3 style="color:var(--accent);margin-bottom:.5rem">Practical Implications</h3>
          <p style="line-height:1.7">${esc(ai.practicalImplications)}</p>
        </div>` : ''}
        <div style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid rgba(255,255,255,.1);font-size:11px;color:var(--text-muted)">
          Source: <a href="${esc(j.sourceUrl || j.indianKanoonUrl || '#')}" target="_blank" style="color:#3b82f6">View on IndiaKanoon ↗</a>
        </div>
      `;
    } else {
      modalBody.innerHTML = `
        <p style="color:var(--text-muted);margin-bottom:1rem">No AI summary generated yet for this judgment.</p>
        <p style="font-size:13px"><strong>Headline (from IndiaKanoon):</strong><br>${esc(j.headline_summary || j.holding || 'N/A')}</p>
        <button class="btn btn-ai" style="margin-top:1rem" onclick="runResummarize('${esc(judgmentId)}', null, true)">
          🔄 Generate AI Summary Now
        </button>
      `;
    }
  } catch(err) {
    modalBody.innerHTML = `<p style="color:#ef4444">Error: ${esc(err.message)}</p>`;
  }
}

function closeAiModal() {
  document.getElementById('aiModal').classList.remove('active');
}

// ── Re-summarize (regenerate DeepSeek for one judgment) ───────────────
async function runResummarize(judgmentId, btn, fromModal = false) {
  if (btn) {
    btn.disabled    = true;
    btn.textContent = '⏳ Running...';
  }
  try {
    const res  = await fetch(`/api/judgments/${judgmentId}/resummarize`, {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const data = await res.json();
    if (data.success) {
      if (fromModal) {
        closeAiModal();
        previewSummary(judgmentId, judgmentId);
      } else {
        if (btn) { btn.textContent = '✓ Done'; setTimeout(() => loadJudgments(), 1500); }
      }
    } else {
      alert('Re-summarize failed: ' + (data.error || 'Unknown error'));
      if (btn) { btn.disabled = false; btn.textContent = '🔄 Re-AI'; }
    }
  } catch(err) {
    alert('Error: ' + err.message);
    if (btn) { btn.disabled = false; btn.textContent = '🔄 Re-AI'; }
  }
}

// ── Delete judgment ───────────────────────────────────────────────────
async function deleteJudgment(judgmentId, btn) {
  if (!confirm(`Delete judgment ${judgmentId}? This cannot be undone.`)) return;
  btn.disabled    = true;
  btn.textContent = '...';
  try {
    const res  = await fetch(`/api/judgments/${judgmentId}`, {
      method:  'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      btn.closest('tr').remove();
      const stat = document.getElementById('statJudgments');
      stat.innerText = Math.max(0, parseInt(stat.innerText) - 1);
    } else {
      alert('Delete failed: ' + (data.error || 'Unknown'));
      btn.disabled = false; btn.textContent = '🗑 Delete';
    }
  } catch(err) {
    alert('Error: ' + err.message);
    btn.disabled = false; btn.textContent = '🗑 Delete';
  }
}

// ── Run aggregator manually ───────────────────────────────────────────
async function runAggregator() {
  const btn = document.getElementById('runAggregatorBtn');
  if (!btn) return;
  btn.disabled    = true;
  btn.textContent = '⏳ Starting...';
  try {
    const res  = await fetch('/api/judgments/run-aggregator', {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const data = await res.json();
    alert(data.success ? '✓ Aggregator started! It runs in the background — refresh in ~5 minutes to see new judgments.' : 'Error: ' + data.error);
  } catch(err) {
    alert('Error: ' + err.message);
  } finally {
    btn.disabled    = false;
    btn.textContent = '🔄 Run Aggregator';
  }
}
