document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initDataPages();
});

function initMobileNav() {
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", () => {
    const isOpen = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function initDataPages() {
  const latestEl = document.getElementById("latest-videos");
  const videosGridEl = document.getElementById("videos-grid");
  const resourcesListEl = document.getElementById("resources-list");
  const correctionsListEl = document.getElementById("corrections-list");

  if (!latestEl && !videosGridEl && !resourcesListEl && !correctionsListEl) return;

  try {
    const res = await fetch("data/videos.json");
    if (!res.ok) throw new Error("Failed to load data/videos.json");
    const data = await res.json();
    const videos = data.videos || [];
    const corrections = data.corrections || [];

    // Home page stats & latest 3 videos
    if (latestEl) {
      updateHomeStats(videos, corrections);
      renderVideoCards(latestEl, videos.slice(0, 3));
    }

    // Videos archive page
    if (videosGridEl) {
      setupFilterableView({
        items: videos,
        container: videosGridEl,
        renderFn: renderVideoCards
      });
    }

    // Resources & Proofs page
    if (resourcesListEl) {
      setupFilterableView({
        items: videos,
        container: resourcesListEl,
        renderFn: renderDossierRows
      });
    }

    // Public Corrections Log
    if (correctionsListEl) {
      renderCorrections(correctionsListEl, corrections);
    }
  } catch (err) {
    const msg = `<div class="empty-state">Unable to load archive data. Make sure the site is running on GitHub Pages or a local web server.</div>`;
    if (latestEl) latestEl.innerHTML = msg;
    if (videosGridEl) videosGridEl.innerHTML = msg;
    if (resourcesListEl) resourcesListEl.innerHTML = msg;
  }
}

function updateHomeStats(videos, corrections) {
  const totalSources = videos.reduce((sum, v) => sum + (Number(v.sourcesCount) || 0), 0);
  const elEpisodes = document.getElementById("stat-episodes");
  const elSources = document.getElementById("stat-sources");
  const elCorrections = document.getElementById("stat-corrections");

  if (elEpisodes) elEpisodes.textContent = videos.length;
  if (elSources) elSources.textContent = `${totalSources}+`;
  if (elCorrections) elCorrections.textContent = corrections.length;
}

function setupFilterableView({ items, container, renderFn }) {
  const searchInput = document.getElementById("search-input");
  const filterWrap = document.getElementById("category-filters");
  let activeCategory = "All";

  const categories = ["All", ...new Set(items.map((item) => item.category))];

  if (filterWrap) {
    filterWrap.innerHTML = categories
      .map(
        (cat) =>
          `<button type="button" class="pill ${cat === "All" ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
      )
      .join("");

    filterWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      filterWrap.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      applyFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", applyFilters);
  }

  function applyFilters() {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const filtered = items.filter((item) => {
      const matchesCat = activeCategory === "All" || item.category === activeCategory;
      const haystack = `${item.caseNumber} ${item.title} ${item.summary} ${item.category}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesCat && matchesQuery;
    });
    renderFn(container, filtered);
  }

  applyFilters();
}

function renderVideoCards(container, items) {
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No investigations match your search.</div>`;
    return;
  }

  container.innerHTML = items
    .map(
      (v) => `
      <article class="card">
        <div>
          <div class="card-meta">
            <span>${escapeHtml(v.caseNumber)} • ${escapeHtml(v.date)}</span>
            <span class="tag">${escapeHtml(v.category)}</span>
          </div>
          <h3>${escapeHtml(v.title)}</h3>
          <p>${escapeHtml(v.summary)}</p>
        </div>
        <div class="card-actions">
          <a class="btn btn-proof" href="${escapeHtml(v.pdfUrl)}" target="_blank" rel="noopener">Proof PDF (${escapeHtml(v.sourcesCount)} Sources)</a>
          <a class="btn btn-dark" href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener">Watch Episode</a>
        </div>
      </article>
    `
    )
    .join("");
}

function renderDossierRows(container, items) {
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No proof documents match your filter.</div>`;
    return;
  }

  container.innerHTML = items
    .map((v) => {
      const linksHtml = (v.keySources || [])
        .map(
          (s) =>
            `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">↗ ${escapeHtml(s.label)}</a></li>`
        )
        .join("");

      return `
        <article class="dossier-row">
          <div>
            <div class="card-meta" style="justify-content: flex-start; gap: 12px;">
              <span>${escapeHtml(v.caseNumber)}</span>
              <span>•</span>
              <span>${escapeHtml(v.date)}</span>
              <span class="tag tag-verified">${escapeHtml(v.sourcesCount)} Verified Citations</span>
            </div>
            <h3 style="margin-bottom: 6px;">${escapeHtml(v.title)}</h3>
            <p style="color: var(--text-muted); font-size: 0.93rem;">${escapeHtml(v.summary)}</p>
            ${linksHtml ? `<ul class="source-links">${linksHtml}</ul>` : ""}
          </div>
          <div class="card-actions">
            <a class="btn btn-proof" href="${escapeHtml(v.pdfUrl)}" target="_blank" rel="noopener">Download Proof PDF</a>
            <a class="btn btn-dark" href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener">Watch Video</a>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCorrections(container, corrections) {
  if (!corrections.length) {
    container.innerHTML = `<div class="empty-state">No corrections logged yet.</div>`;
    return;
  }

  container.innerHTML = corrections
    .map(
      (c) => `
      <div class="correction-box">
        <div class="card-meta">
          <span>${escapeHtml(c.caseNumber)} • Logged ${escapeHtml(c.date)}</span>
          <span class="tag tag-correction">${escapeHtml(c.status)}</span>
        </div>
        <h3 style="font-size: 1.05rem; margin-bottom: 6px;">${escapeHtml(c.videoTitle)}</h3>
        <p style="color: var(--text-muted); font-size: 0.93rem; margin: 0;">${escapeHtml(c.note)}</p>
      </div>
    `
    )
    .join("");
}