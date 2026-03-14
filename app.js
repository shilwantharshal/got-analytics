
'use strict';

// ===================== GLOBAL STATE =====================
const State = {
  characters: [],
  characterDetails: {},
  episodes: [],
  network: { nodes: [], links: [] },
  wordcountSummary: [],
  processed: {},
  currentHouseFilter: 'all',
  currentSeasonFilter: 0,
  charFilter: '',
  activeSection: 'home',
  chartsRendered: {}
};

const HOUSE_COLORS = {
  'Stark': '#5b7fa6',
  'Lannister': '#C9A227',
  'Targaryen': '#c0392b',
  'Baratheon': '#888888',
  'Greyjoy': '#5c6bc0',
  'Tyrell': '#2e7d32',
  'Martell': '#e65100',
  'Tully': '#1976d2',
  'Mormont': '#78909c',
  'Bolton': '#4a4a4a',
  'Frey': '#795548',
  'Tarly': '#33691e',
  'Umber': '#546e7a',
  'Other': '#555555'
};

const GROUP_COLORS = {
  'Stark': '#5b7fa6',
  'Lannister': '#C9A227',
  'Targaryen': '#c0392b',
  'Baratheon': '#888888',
  'Greyjoy': '#5c6bc0',
  'Tyrell': '#2e7d32',
  'Martell': '#e65100',
  'Night\'s Watch': '#455a64',
  'Wildlings': '#6d4c41',
  'White Walkers': '#b0bec5',
  'Dothraki': '#8d6e63',
  'Other': '#555555'
};

// ===================== DATA LOADING =====================
async function loadData() {
  try {
    const [characters, episodes, network, wordcount, processed, charDetails] = await Promise.all([
      fetch('data/characters.json').then(r => r.json()),
      fetch('data/episodes.json').then(r => r.json()),
      fetch('data/network.json').then(r => r.json()),
      fetch('data/wordcount_summary.json').then(r => r.json()),
      fetch('data/processed.json').then(r => r.json()),
      fetch('data/character_details.json').then(r => r.json())
    ]);

    State.characters = characters.characters || [];
    State.episodes = episodes.episodes || [];
    State.network = network;
    State.wordcountSummary = wordcount.speakers || [];
    State.processed = processed;
    State.characterDetails = charDetails;

    hideLoader();
    initApp();
  } catch (err) {
    console.error('Failed to load data:', err);
    hideLoader();
    initApp();
  }
}

function hideLoader() {
  const loader = document.getElementById('pageLoader');
  if (loader) {
    setTimeout(() => loader.classList.add('hidden'), 500);
  }
}

// ===================== NAVIGATION =====================
function initNavigation() {
  // Nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      navigateTo(section);
    });
  });

  // Nav brand
  document.querySelector('.nav-brand')?.addEventListener('click', () => navigateTo('home'));

  // Mobile toggle
  const toggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => navLinks.classList.toggle('open'));

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    nav.classList.toggle('scrolled', window.scrollY > 50);
  });

  // Anchor links in hero
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const sectionId = a.getAttribute('href').slice(1);
      if (document.getElementById(sectionId)) {
        e.preventDefault();
        navigateTo(sectionId);
      }
    });
  });
}

window.navigateTo = function(sectionId) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  // Show target
  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Update nav
  const navLink = document.querySelector(`.nav-link[data-section="${sectionId}"]`);
  if (navLink) navLink.classList.add('active');

  // Close mobile nav
  document.getElementById('navLinks')?.classList.remove('open');

  State.activeSection = sectionId;
  renderSection(sectionId);
};

function renderSection(sectionId) {
  if (State.chartsRendered[sectionId]) return;
  State.chartsRendered[sectionId] = true;

  switch(sectionId) {
    case 'characters': renderCharacters(); break;
    case 'houses': renderHouses(); break;
    case 'episodes': renderEpisodes(); break;
    case 'network': renderNetwork(); break;
    case 'deaths': renderDeaths(); break;
    case 'analytics': renderAnalytics(); break;
  }
}

// ===================== SEARCH =====================
function initSearch() {
  const input = document.getElementById('heroSearch');
  const btn = document.getElementById('heroSearchBtn');
  const suggestions = document.getElementById('searchSuggestions');

  input?.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    if (q.length < 2) {
      suggestions.classList.remove('visible');
      suggestions.innerHTML = '';
      return;
    }

    const matches = State.characters
      .filter(c => c.characterName.toLowerCase().includes(q))
      .slice(0, 8);

    if (matches.length === 0) {
      suggestions.classList.remove('visible');
      return;
    }

    suggestions.innerHTML = matches.map(c => {
      const house = State.characterDetails[c.characterName]?.house || c.houseName || '';
      return `<div class="suggestion-item" data-name="${c.characterName}">
        <span>${c.characterName}</span>
        <span class="suggestion-house">${house ? 'House ' + house : ''}</span>
      </div>`;
    }).join('');
    suggestions.classList.add('visible');

    suggestions.querySelectorAll('.suggestion-item').forEach(item => {
      item.addEventListener('click', () => {
        openCharacterModal(item.dataset.name);
        suggestions.classList.remove('visible');
        input.value = '';
      });
    });
  });

  btn?.addEventListener('click', () => {
    const q = input.value.trim();
    if (q) {
      const match = State.characters.find(c => c.characterName.toLowerCase() === q.toLowerCase());
      if (match) {
        openCharacterModal(match.characterName);
      } else {
        navigateTo('characters');
        document.getElementById('charSearch').value = q;
        setTimeout(() => filterCharacters(), 100);
      }
    }
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btn.click();
    if (e.key === 'Escape') {
      suggestions.classList.remove('visible');
      suggestions.innerHTML = '';
    }
  });

  document.addEventListener('click', (e) => {
    if (!input?.contains(e.target) && !suggestions?.contains(e.target)) {
      suggestions?.classList.remove('visible');
    }
  });

  // Character page search
  document.getElementById('charSearch')?.addEventListener('input', (e) => {
    State.charFilter = e.target.value.toLowerCase();
    filterCharacters();
  });
}

// ===================== CHARACTERS PAGE =====================
function renderCharacters() {
  renderCharGrid(State.characters);

  // House filter buttons
  document.querySelectorAll('.house-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.house-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      State.currentHouseFilter = btn.dataset.house;
      filterCharacters();
    });
  });
}

function filterCharacters() {
  let filtered = State.characters;

  if (State.currentHouseFilter !== 'all') {
    filtered = filtered.filter(c => {
      const house = State.characterDetails[c.characterName]?.house || c.houseName || '';
      return house === State.currentHouseFilter;
    });
  }

  if (State.charFilter) {
    filtered = filtered.filter(c => c.characterName.toLowerCase().includes(State.charFilter));
  }

  renderCharGrid(filtered);
}

function renderCharGrid(chars) {
  const grid = document.getElementById('charGrid');
  if (!grid) return;

  // Sort by screentime (from processed data)
  const screentime = State.processed.top_characters || [];
  const stMap = {};
  screentime.forEach(c => stMap[c.name] = c.minutes);

  const sorted = [...chars].sort((a, b) => {
    const at = stMap[a.characterName] || 0;
    const bt = stMap[b.characterName] || 0;
    return bt - at;
  });

  grid.innerHTML = sorted.map(c => {
    const detail = State.characterDetails[c.characterName] || {};
    const house = detail.house || c.houseName || '';
    const isDead = detail.killedBy && detail.killedBy.length > 0;
    const img = detail.image || c.characterImageThumb || '';

    return `<div class="char-card" data-name="${c.characterName}" onclick="openCharacterModal('${c.characterName.replace(/'/g, "\\'")}')">
      ${isDead ? '<span class="char-dead-badge">☠ DEAD</span>' : ''}
      ${img
        ? `<img class="char-avatar" src="${img}" alt="${c.characterName}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
        : ''}
      <div class="char-avatar-placeholder" style="${img ? 'display:none' : ''}">👤</div>
      <div class="char-name">${c.characterName}</div>
      <div class="char-house-badge">${house ? 'House ' + house : (detail.actor ? detail.actor : '')}</div>
    </div>`;
  }).join('');
}

// ===================== CHARACTER MODAL =====================
window.openCharacterModal = function(charName) {
  const char = State.characters.find(c => c.characterName === charName);
  const detail = State.characterDetails[charName] || {};
  const modal = document.getElementById('charModal');
  const body = document.getElementById('modalBody');
  if (!modal || !body) return;

  const img = detail.image || char?.characterImageThumb || '';
  const screentime = State.processed.top_characters?.find(c => c.name === charName);
  const worddata = State.wordcountSummary.find(c => c.name === charName);
  const house = detail.house || char?.houseName || 'Unknown';
  const houseColor = HOUSE_COLORS[house] || '#888';

  body.innerHTML = `
    <div class="modal-char-header">
      ${img ? `<img class="modal-char-img" src="${img}" alt="${charName}" onerror="this.style.display='none'">` : `<div class="modal-char-img" style="background:var(--dark3);display:flex;align-items:center;justify-content:center;font-size:3rem">👤</div>`}
      <div>
        <div class="modal-char-name">${charName}</div>
        ${detail.nickname ? `<div class="modal-char-aka">"${detail.nickname}"</div>` : ''}
        ${detail.actor ? `<div class="modal-char-actor">Portrayed by ${detail.actor}</div>` : ''}
        ${detail.royal ? `<div style="color:var(--gold);font-size:0.75rem;margin-top:0.5rem;font-family:var(--font-title);letter-spacing:0.1em">👑 ROYALTY</div>` : ''}
      </div>
    </div>

    <div class="modal-section">
      <div class="modal-section-title">Allegiance</div>
      <span class="modal-tag gold" style="border-color:${houseColor};color:${houseColor}">House ${house}</span>
    </div>

    ${screentime ? `
    <div class="modal-section">
      <div class="modal-section-title">Screen Presence</div>
      <span class="modal-tag">${screentime.minutes} minutes on screen</span>
      ${worddata ? `<span class="modal-tag">${worddata.words.toLocaleString()} words spoken</span>` : ''}
    </div>` : ''}

    ${detail.killedBy?.length ? `
    <div class="modal-section">
      <div class="modal-section-title">Fate</div>
      ${detail.killedBy.map(k => `<span class="modal-tag red">☠ Killed by ${k}</span>`).join('')}
    </div>` : `
    <div class="modal-section">
      <div class="modal-section-title">Fate</div>
      <span class="modal-tag" style="color:#4caf50;border-color:#2e7d32">✓ Survived</span>
    </div>`}

    ${detail.killed?.length ? `
    <div class="modal-section">
      <div class="modal-section-title">Killed</div>
      <div>${detail.killed.slice(0, 8).map(k => `<span class="modal-tag">⚔ ${k}</span>`).join('')}</div>
    </div>` : ''}

    ${detail.parents?.length ? `
    <div class="modal-section">
      <div class="modal-section-title">Parents</div>
      ${detail.parents.map(p => `<span class="modal-tag gold">${p}</span>`).join('')}
    </div>` : ''}

    ${detail.siblings?.length ? `
    <div class="modal-section">
      <div class="modal-section-title">Siblings</div>
      ${detail.siblings.slice(0,6).map(p => `<span class="modal-tag">${p}</span>`).join('')}
    </div>` : ''}
  `;

  modal.classList.add('open');
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modalClose')?.addEventListener('click', () => {
    document.getElementById('charModal')?.classList.remove('open');
  });
  document.getElementById('charModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'charModal') e.target.classList.remove('open');
  });
});

// ===================== HOUSES PAGE =====================
function renderHouses() {
  // Compute house stats from processed data
  const screentime = State.processed.character_screentime || {};
  const houseScreentime = {};
  const houseWords = {};
  const houseDeaths = {};

  // Get house membership
  const charDetail = State.characterDetails;

  State.characters.forEach(c => {
    const name = c.characterName;
    const detail = charDetail[name] || {};
    const house = detail.house || c.houseName || 'Other';
    if (!house) return;

    // Screentime
    const st = screentime[name];
    if (st) {
      const total = Object.values(st).reduce((a, b) => a + b, 0);
      houseScreentime[house] = (houseScreentime[house] || 0) + total;
    }

    // Deaths
    if (detail.killedBy?.length) {
      houseDeaths[house] = (houseDeaths[house] || 0) + 1;
    }
  });

  // Word count by house
  State.wordcountSummary.forEach(s => {
    const detail = charDetail[s.name] || {};
    const house = detail.house || 'Other';
    houseWords[house] = (houseWords[house] || 0) + s.words;
  });

  const mainHouses = ['Stark', 'Lannister', 'Targaryen', 'Baratheon', 'Greyjoy', 'Tyrell', 'Martell'];

  renderBarChart('houseScreentimeChart', 'House Screen Time (minutes)',
    mainHouses,
    mainHouses.map(h => Math.round((houseScreentime[h] || 0) / 60)),
    mainHouses.map(h => HOUSE_COLORS[h])
  );

  renderBarChart('houseDialogueChart', 'Words Spoken',
    mainHouses,
    mainHouses.map(h => houseWords[h] || 0),
    mainHouses.map(h => HOUSE_COLORS[h])
  );

  renderBarChart('houseDeathsChart', 'Deaths',
    mainHouses,
    mainHouses.map(h => houseDeaths[h] || 0),
    mainHouses.map(h => HOUSE_COLORS[h])
  );
}

// ===================== EPISODES PAGE =====================
function renderEpisodes() {
  // Characters per season
  const seasonChars = {};
  const allSeasons = [1,2,3,4,5,6,7,8];
  allSeasons.forEach(s => seasonChars[s] = new Set());

  State.episodes.forEach(ep => {
    const s = ep.seasonNum;
    ep.scenes?.forEach(scene => {
      scene.characters?.forEach(c => seasonChars[s]?.add(c.name));
    });
  });

  renderBarChart('episodeCharChart', 'Unique Characters per Season',
    allSeasons.map(s => `Season ${s}`),
    allSeasons.map(s => seasonChars[s]?.size || 0),
    allSeasons.map(() => '#C9A227')
  );

  // Top 15 characters screentime horizontal bar
  renderHBarChart('screentimeChart',
    State.processed.top_characters?.slice(0, 15) || []
  );

  // Episode list
  renderEpisodeList(0);

  // Season slider
  const slider = document.getElementById('seasonSlider');
  const label = document.getElementById('seasonLabel');
  slider?.addEventListener('input', () => {
    const val = parseInt(slider.value);
    State.currentSeasonFilter = val;
    label.textContent = val === 0 ? 'All' : `${val}`;
    const pct = (val / 8) * 100;
    slider.style.setProperty('--val', pct + '%');
    renderEpisodeList(val);
  });
}

function renderEpisodeList(season) {
  const container = document.getElementById('episodeList');
  if (!container) return;

  const eps = season === 0
    ? State.episodes
    : State.episodes.filter(e => e.seasonNum === season);

  container.innerHTML = eps.map(ep => {
    const charCount = new Set();
    ep.scenes?.forEach(s => s.characters?.forEach(c => charCount.add(c.name)));
    return `<div class="ep-item">
      <div class="ep-title">
        <span class="ep-season-badge">S${ep.seasonNum}E${ep.episodeNum}</span>
        ${ep.episodeTitle}
      </div>
      <div class="ep-meta">
        <span>📅 ${ep.episodeAirDate}</span>
        <span>👤 ${charCount.size} characters</span>
        <span>🎬 ${ep.scenes?.length || 0} scenes</span>
      </div>
    </div>`;
  }).join('');
}

// ===================== FORCE NETWORK =====================
function renderNetwork() {
  const container = document.getElementById('networkViz');
  if (!container || !State.network.nodes.length) return;

  const width = container.clientWidth || 900;
  const height = container.clientHeight || 600;

  // Build legend
  const groups = [...new Set(State.network.nodes.map(n => n.group))];
  const legend = document.getElementById('networkLegend');
  if (legend) {
    legend.innerHTML = groups.map(g => `
      <div class="legend-item">
        <div class="legend-dot" style="background:${GROUP_COLORS[g] || '#888'}"></div>
        <span>${g}</span>
      </div>`).join('');
  }

  const svg = d3.select('#networkViz')
    .append('svg')
    .attr('width', '100%')
    .attr('height', '100%')
    .attr('viewBox', `0 0 ${width} ${height}`);

  // Gradient background
  const defs = svg.append('defs');
  const grad = defs.append('radialGradient')
    .attr('id', 'netBg')
    .attr('cx', '50%').attr('cy', '50%').attr('r', '70%');
  grad.append('stop').attr('offset', '0%').attr('stop-color', '#141414');
  grad.append('stop').attr('offset', '100%').attr('stop-color', '#080808');
  svg.append('rect').attr('width', width).attr('height', height).attr('fill', 'url(#netBg)');

  const g = svg.append('g');

  // Zoom
  svg.call(d3.zoom()
    .scaleExtent([0.3, 3])
    .on('zoom', (event) => g.attr('transform', event.transform)));

  // Value scale
  const maxVal = d3.max(State.network.nodes, d => d.value);
  const nodeR = d3.scaleSqrt().domain([0, maxVal]).range([5, 28]);

  // Simulation
  const simulation = d3.forceSimulation(State.network.nodes)
    .force('link', d3.forceLink(State.network.links)
      .id(d => d.id)
      .distance(d => 80 - Math.min(d.weight, 50) * 0.5)
      .strength(0.3))
    .force('charge', d3.forceManyBody().strength(-200))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(d => nodeR(d.value) + 4));

  // Links
  const link = g.append('g').selectAll('line')
    .data(State.network.links)
    .join('line')
    .attr('stroke', 'rgba(201,162,39,0.12)')
    .attr('stroke-width', d => Math.min(Math.sqrt(d.weight) * 0.5, 3));

  // Nodes
  const node = g.append('g').selectAll('g')
    .data(State.network.nodes)
    .join('g')
    .attr('class', 'network-node')
    .call(d3.drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x; d.fy = d.y;
      })
      .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null; d.fy = null;
      }));

  node.append('circle')
    .attr('r', d => nodeR(d.value))
    .attr('fill', d => GROUP_COLORS[d.group] || '#888')
    .attr('fill-opacity', 0.85)
    .attr('stroke', d => d3.color(GROUP_COLORS[d.group] || '#888')?.brighter(0.5) || '#fff')
    .attr('stroke-width', 1.5)
    .style('cursor', 'pointer');

  node.append('text')
    .text(d => d.id.split(' ').slice(-1)[0])
    .attr('text-anchor', 'middle')
    .attr('dy', d => nodeR(d.value) + 11)
    .attr('font-size', d => d.value > 200 ? '9px' : '0px')
    .attr('fill', '#aaa')
    .attr('font-family', 'Cinzel, serif')
    .attr('pointer-events', 'none');

  // Tooltip
  const tooltip = document.getElementById('networkTooltip');
  node.on('mouseover', (event, d) => {
    if (!tooltip) return;
    tooltip.classList.add('visible');
    tooltip.innerHTML = `<div class="tooltip-name">${d.id}</div>
      <div class="tooltip-detail">House: ${d.group}</div>
      <div class="tooltip-detail">Screen time: ${d.value} min</div>`;
  }).on('mousemove', (event) => {
    if (!tooltip) return;
    tooltip.style.left = (event.clientX + 12) + 'px';
    tooltip.style.top = (event.clientY - 30) + 'px';
  }).on('mouseout', () => {
    tooltip?.classList.remove('visible');
  }).on('click', (event, d) => {
    openCharacterModal(d.id);
  });

  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    node.attr('transform', d => `translate(${d.x},${d.y})`);
  });
}

// ===================== DEATHS PAGE =====================
function renderDeaths() {
  const seasons = [1,2,3,4,5,6,7,8];
  const deaths = State.processed.deaths_per_season || {};

  // Deaths bar chart
  renderBarChart('deathsBarChart', 'Deaths per Season',
    seasons.map(s => `S${s}`),
    seasons.map(s => deaths[s] || 0),
    seasons.map(s => {
      const d = deaths[s] || 0;
      const maxD = Math.max(...Object.values(deaths));
      const intensity = d / maxD;
      const r = Math.round(100 + intensity * 55);
      return `rgb(${r}, ${Math.round(20 - intensity * 15)}, ${Math.round(20 - intensity * 15)})`;
    })
  );

  // Top killers
  const killers = {};
  State.characters.forEach(c => {
    const detail = State.characterDetails[c.characterName] || {};
    if (detail.killed?.length) {
      detail.killed.forEach(victim => {
        killers[c.characterName] = (killers[c.characterName] || 0) + 1;
      });
    }
  });
  const topKillers = Object.entries(killers).sort((a, b) => b[1] - a[1]).slice(0, 15);

  renderHBarChartRaw('killersChart', topKillers.map(([name, count]) => ({
    name, count, color: '#8B0000'
  })));

  // Victims list
  const victims = document.getElementById('victimsList');
  if (victims) {
    const allDeaths = State.characters
      .filter(c => State.characterDetails[c.characterName]?.killedBy?.length)
      .map(c => {
        const detail = State.characterDetails[c.characterName] || {};
        return { name: c.characterName, killedBy: detail.killedBy?.join(', ') || '' };
      });

    victims.innerHTML = `<div style="padding:0.5rem 0">
      <div style="font-family:var(--font-title);font-size:0.7rem;color:var(--gold3);letter-spacing:0.2em;margin-bottom:1rem">${allDeaths.length} CONFIRMED DEATHS</div>
      ${allDeaths.slice(0, 50).map(d => `
        <div style="display:flex;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid var(--dark4);font-size:0.85rem">
          <span style="color:var(--white)">${d.name}</span>
          <span style="color:var(--gray);font-style:italic;font-size:0.75rem">by ${d.killedBy}</span>
        </div>`).join('')}
    </div>`;
  }
}

// ===================== ANALYTICS PAGE =====================
function renderAnalytics() {
  // Dialogue treemap
  renderTreemap();

  // Stacked bar - top 8 chars by season
  renderStackedChart();

  // Location chart
  renderLocationChart();
}

function renderTreemap() {
  const container = document.getElementById('dialogueTreemap');
  if (!container) return;

  const data = State.wordcountSummary.slice(0, 25);
  if (!data.length) return;

  const width = container.clientWidth || 800;
  const height = 380;

  const svg = d3.select('#dialogueTreemap')
    .append('svg')
    .attr('width', '100%')
    .attr('height', height)
    .attr('viewBox', `0 0 ${width} ${height}`);

  const root = d3.hierarchy({ name: 'root', children: data.map(d => ({
    name: d.name,
    value: d.words
  }))}).sum(d => d.value);

  d3.treemap()
    .size([width, height])
    .padding(2)
    (root);

  const color = d3.scaleSequential()
    .domain([0, data.length])
    .interpolator(d3.interpolate('#1a1000', '#8B5E00'));

  const cell = svg.selectAll('g')
    .data(root.leaves())
    .join('g')
    .attr('transform', d => `translate(${d.x0},${d.y0})`);

  cell.append('rect')
    .attr('width', d => d.x1 - d.x0)
    .attr('height', d => d.y1 - d.y0)
    .attr('fill', (d, i) => {
      const idx = data.findIndex(x => x.name === d.data.name);
      const t = idx / data.length;
      return d3.interpolate('#1a1000', '#6b4a00')(1 - t * 0.8);
    })
    .attr('stroke', '#0a0a0a')
    .attr('stroke-width', 1);

  // Gold border for top 3
  cell.filter((d, i) => i < 3)
    .append('rect')
    .attr('width', d => d.x1 - d.x0)
    .attr('height', d => d.y1 - d.y0)
    .attr('fill', 'none')
    .attr('stroke', 'rgba(201,162,39,0.6)')
    .attr('stroke-width', 1.5);

  cell.append('text')
    .filter(d => (d.x1 - d.x0) > 60)
    .attr('x', d => (d.x1 - d.x0) / 2)
    .attr('y', d => (d.y1 - d.y0) / 2 - 6)
    .attr('text-anchor', 'middle')
    .attr('font-size', d => Math.min((d.x1 - d.x0) / 8, 13))
    .attr('font-family', 'Cinzel, serif')
    .attr('fill', '#C9A227')
    .text(d => d.data.name.split(' ').slice(-1)[0]);

  cell.append('text')
    .filter(d => (d.x1 - d.x0) > 80 && (d.y1 - d.y0) > 35)
    .attr('x', d => (d.x1 - d.x0) / 2)
    .attr('y', d => (d.y1 - d.y0) / 2 + 10)
    .attr('text-anchor', 'middle')
    .attr('font-size', 9)
    .attr('font-family', 'EB Garamond, serif')
    .attr('fill', '#aaa')
    .text(d => d.data.value.toLocaleString() + 'w');
}

function renderStackedChart() {
  const container = document.getElementById('stackedChart');
  if (!container) return;

  // Top 8 characters by total screentime
  const top8 = (State.processed.top_characters || []).slice(0, 8);
  const seasons = [1,2,3,4,5,6,7,8];
  const screentime = State.processed.character_screentime || {};

  const datasets = top8.map((c, i) => {
    const colors = ['#C9A227', '#5b7fa6', '#c0392b', '#2e7d32', '#5c6bc0', '#e65100', '#888', '#78909c'];
    return {
      label: c.name,
      data: seasons.map(s => Math.round((screentime[c.name]?.[String(s)] || 0) / 60)),
      backgroundColor: colors[i] + 'cc',
      borderColor: colors[i],
      borderWidth: 1
    };
  });

  new Chart(container, {
    type: 'bar',
    data: { labels: seasons.map(s => `Season ${s}`), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#aaa',
            font: { family: 'Cinzel, serif', size: 10 },
            boxWidth: 12
          }
        },
        tooltip: {
          backgroundColor: '#161616',
          borderColor: 'rgba(201,162,39,0.4)',
          borderWidth: 1,
          titleColor: '#C9A227',
          bodyColor: '#ddd',
          titleFont: { family: 'Cinzel, serif' }
        }
      },
      scales: {
        x: {
          stacked: true,
          ticks: { color: '#888', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          stacked: true,
          ticks: { color: '#888', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  });
}

function renderLocationChart() {
  const container = document.getElementById('locationChart');
  if (!container) return;

  // Compute location screentime from episodes
  const locationTime = {};
  State.episodes.forEach(ep => {
    ep.scenes?.forEach(scene => {
      if (!scene.location) return;
      const dur = secToNum(scene.sceneEnd) - secToNum(scene.sceneStart);
      locationTime[scene.location] = (locationTime[scene.location] || 0) + Math.abs(dur);
    });
  });

  const sorted = Object.entries(locationTime)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18);

  renderHBarChartRaw('locationChart', sorted.map(([name, secs]) => ({
    name,
    count: Math.round(secs / 60),
    color: '#5b7fa6'
  })));
}

function secToNum(ts) {
  if (!ts) return 0;
  const parts = ts.split(':');
  return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseFloat(parts[2]);
}

// ===================== CHART HELPERS =====================
function renderBarChart(containerId, title, labels, data, colors) {
  const canvas = document.createElement('canvas');
  const container = document.getElementById(containerId);
  if (!container) return;
  container.appendChild(canvas);

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.map(c => c + 'cc'),
        borderColor: colors,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#161616',
          borderColor: 'rgba(201,162,39,0.4)',
          borderWidth: 1,
          titleColor: '#C9A227',
          bodyColor: '#ddd',
          titleFont: { family: 'Cinzel, serif' }
        }
      },
      scales: {
        x: {
          ticks: { color: '#888', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: { color: '#888', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  });
}

function renderHBarChart(containerId, topChars) {
  const canvas = document.createElement('canvas');
  const container = document.getElementById(containerId);
  if (!container) return;
  container.appendChild(canvas);

  const colors = topChars.map(c => {
    const detail = State.characterDetails[c.name] || {};
    const house = detail.house || 'Other';
    return HOUSE_COLORS[house] || '#888';
  });

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: topChars.map(c => c.name),
      datasets: [{
        data: topChars.map(c => c.minutes),
        backgroundColor: colors.map(c => c + 'cc'),
        borderColor: colors,
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#161616',
          borderColor: 'rgba(201,162,39,0.4)',
          borderWidth: 1,
          titleColor: '#C9A227',
          bodyColor: '#ddd',
          callbacks: {
            label: ctx => ` ${ctx.parsed.x} minutes`
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#888', font: { size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: { color: '#C9A227', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  });
}

function renderHBarChartRaw(containerId, items) {
  const canvas = document.createElement('canvas');
  const container = document.getElementById(containerId);
  if (!container) return;
  // Clear canvas elements
  container.querySelectorAll('canvas').forEach(c => c.remove());
  container.appendChild(canvas);

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: items.map(c => c.name),
      datasets: [{
        data: items.map(c => c.count),
        backgroundColor: items.map(c => (c.color || '#C9A227') + 'cc'),
        borderColor: items.map(c => c.color || '#C9A227'),
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#161616',
          borderColor: 'rgba(201,162,39,0.4)',
          borderWidth: 1,
          titleColor: '#C9A227',
          bodyColor: '#ddd'
        }
      },
      scales: {
        x: {
          ticks: { color: '#888', font: { size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: { color: '#ddd', font: { family: 'Cinzel, serif', size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  });
}

// ===================== INIT =====================
function initApp() {
  initNavigation();
  initSearch();
  renderSection('home');

  // Animate hero stats on load
  animateCounters();
}

function animateCounters() {
  const counters = [
    { el: document.getElementById('statChars'), target: State.characters.length || 389 },
    { el: document.getElementById('statEpisodes'), target: State.episodes.length || 73 },
    { el: document.getElementById('statDeaths'), target: Object.values(State.processed.deaths_per_season || {}).reduce((a,b) => a+b, 0) || 376 },
    { el: document.getElementById('statSeasons'), target: 8 }
  ];

  counters.forEach(({ el, target }) => {
    if (!el) return;
    let count = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      count = Math.min(count + step, target);
      el.textContent = Math.round(count);
      if (count >= target) clearInterval(timer);
    }, 20);
  });
}

// Start the app
document.addEventListener('DOMContentLoaded', () => {
  loadData();
});