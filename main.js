/* ============================================
   GAME OF THRONES ANALYTICS — main.js
   Works with original data/ folder structure
   ============================================ */
'use strict';

const State = {
  characters: [], characterDetails: {}, episodes: [], allData: null,
  currentHouseFilter: 'all', currentSeasonFilter: 0, charFilter: '', chartsRendered: {}
};

const HOUSE_COLORS = {
  'Stark':'#5b7fa6','Lannister':'#C9A227','Targaryen':'#c0392b','Baratheon':'#888',
  'Greyjoy':'#5c6bc0','Tyrell':'#2e7d32','Martell':'#e65100','Tully':'#1976d2',
  'Mormont':'#78909c','Bolton':'#4a4a4a','Frey':'#795548','Tarly':'#33691e','Other':'#555'
};
const GROUP_COLORS = {
  'Stark':'#5b7fa6','Lannister':'#C9A227','Targaryen':'#c0392b','Baratheon':'#888',
  'Greyjoy':'#5c6bc0','Tyrell':'#2e7d32','Martell':'#e65100',"Night's Watch":'#455a64',
  'Wildlings':'#6d4c41','White Walkers':'#90caf9','Dothraki':'#8d6e63','Other':'#555'
};

// ─────────────────────── DATA LOAD ───────────────────────
async function loadData() {
  try {
    const [c,e,a] = await Promise.all([
      fetch('data/characters.json').then(r=>r.json()),
      fetch('data/episodes.json').then(r=>r.json()),
      fetch('data/all_data.json').then(r=>r.json())
    ]);
    State.characters       = c.characters || [];
    State.episodes         = e.episodes   || [];
    State.allData          = a;
    State.characterDetails = a.char_detail || {};
    hideLoader();
    initApp();
  } catch(err) {
    console.error('Load failed:', err);
    hideLoader();
    initApp();
  }
}

function hideLoader() {
  setTimeout(() => document.getElementById('pageLoader')?.classList.add('hidden'), 400);
}

// ─────────────────────── NAVIGATION ──────────────────────
function initNavigation() {
  document.querySelectorAll('.nav-link').forEach(l => {
    l.addEventListener('click', e => { e.preventDefault(); navigateTo(l.dataset.section); });
  });
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.getElementById('navLinks').classList.toggle('open'));
  window.addEventListener('scroll', () =>
    document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 50));
}

window.navigateTo = function(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
  document.querySelector(`.nav-link[data-section="${id}"]`)?.classList.add('active');
  document.getElementById('navLinks')?.classList.remove('open');
  window.scrollTo({ top:0, behavior:'smooth' });
  if (!State.chartsRendered[id]) { State.chartsRendered[id]=true; renderSection(id); }
};

function renderSection(id) {
  ({ characters:renderCharacters, houses:renderHouses, episodes:renderEpisodes,
     network:renderNetwork, deaths:renderDeaths, analytics:renderAnalytics }[id] || (() => {}))();
}

// ─────────────────────── SEARCH ──────────────────────────
function initSearch() {
  const inp = document.getElementById('heroSearch');
  const btn = document.getElementById('heroSearchBtn');
  const box = document.getElementById('searchSuggestions');

  inp?.addEventListener('input', () => {
    const q = inp.value.toLowerCase().trim();
    if (q.length < 2) { box.innerHTML=''; box.classList.remove('visible'); return; }
    const hits = State.characters.filter(c => c.characterName.toLowerCase().includes(q)).slice(0,8);
    if (!hits.length) { box.classList.remove('visible'); return; }
    box.innerHTML = hits.map(c => {
      const h = State.characterDetails[c.characterName]?.house || c.houseName || '';
      return `<div class="suggestion-item" data-name="${c.characterName}">
        <span>${c.characterName}</span><span class="suggestion-house">${h?'House '+h:''}</span></div>`;
    }).join('');
    box.classList.add('visible');
    box.querySelectorAll('.suggestion-item').forEach(it =>
      it.addEventListener('click', () => { openCharacterModal(it.dataset.name); box.classList.remove('visible'); inp.value=''; }));
  });

  btn?.addEventListener('click', () => {
    const q = inp.value.trim(); if (!q) return;
    const m = State.characters.find(c => c.characterName.toLowerCase() === q.toLowerCase());
    if (m) openCharacterModal(m.characterName);
    else { navigateTo('characters'); setTimeout(() => { document.getElementById('charSearch').value=q; filterCharacters(); }, 200); }
  });

  inp?.addEventListener('keydown', e => {
    if (e.key==='Enter') btn.click();
    if (e.key==='Escape') { box.classList.remove('visible'); box.innerHTML=''; }
  });
  document.addEventListener('click', e => { if (!box?.contains(e.target) && e.target!==inp) box?.classList.remove('visible'); });
  document.getElementById('charSearch')?.addEventListener('input', e => { State.charFilter=e.target.value.toLowerCase(); filterCharacters(); });
}

// ─────────────────────── CHARACTERS ──────────────────────
function renderCharacters() {
  renderCharGrid(State.characters);
  document.querySelectorAll('.house-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.house-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      State.currentHouseFilter = b.dataset.house;
      filterCharacters();
    });
  });
  document.getElementById('modalClose')?.addEventListener('click', () =>
    document.getElementById('charModal')?.classList.remove('open'));
  document.getElementById('charModal')?.addEventListener('click', e => {
    if (e.target.id==='charModal') e.target.classList.remove('open');
  });
}

function filterCharacters() {
  let f = State.characters;
  if (State.currentHouseFilter !== 'all') {
    f = f.filter(c => (State.characterDetails[c.characterName]?.house || c.houseName || '') === State.currentHouseFilter);
  }
  if (State.charFilter) f = f.filter(c => c.characterName.toLowerCase().includes(State.charFilter));
  renderCharGrid(f);
}

function renderCharGrid(chars) {
  const grid = document.getElementById('charGrid'); if (!grid) return;
  const stMap = {};
  (State.allData?.top_characters||[]).forEach(c => stMap[c.name]=c.minutes);
  const sorted = [...chars].sort((a,b) => (stMap[b.characterName]||0)-(stMap[a.characterName]||0));
  grid.innerHTML = sorted.map(c => {
    const d = State.characterDetails[c.characterName]||{};
    const house = d.house||c.houseName||'';
    const img = d.image||c.characterImageThumb||'';
    const nameE = c.characterName.replace(/'/g,"\\'").replace(/"/g,'&quot;');
    return `<div class="char-card" onclick="openCharacterModal('${nameE}')">
      ${d.killedBy?.length ? '<span class="char-dead-badge">☠ DEAD</span>' : ''}
      ${img ? `<img class="char-avatar" src="${img}" alt="${c.characterName}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ''}
      <div class="char-avatar-placeholder"${img?' style="display:none"':''}>👤</div>
      <div class="char-name">${c.characterName}</div>
      <div class="char-house-badge">${house?'House '+house:(d.actor||'')}</div>
    </div>`;
  }).join('');
}

window.openCharacterModal = function(name) {
  const d = State.characterDetails[name]||{};
  const st = (State.allData?.top_characters||[]).find(c=>c.name===name);
  const wd = (State.allData?.top_speakers||[]).find(c=>c.name===name);
  const house = d.house||'Unknown';
  const hc = HOUSE_COLORS[house]||'#888';
  const body = document.getElementById('modalBody'); if (!body) return;
  body.innerHTML = `
    <div class="modal-char-header">
      ${d.image ? `<img class="modal-char-img" src="${d.image}" alt="${name}" onerror="this.style.display='none'">` : `<div class="modal-char-img" style="background:var(--dark3);display:flex;align-items:center;justify-content:center;font-size:2.5rem;border-radius:4px">👤</div>`}
      <div>
        <div class="modal-char-name">${name}</div>
        ${d.nickname?`<div class="modal-char-aka">"${d.nickname}"</div>`:''}
        ${d.actor?`<div class="modal-char-actor">Portrayed by ${d.actor}</div>`:''}
        ${d.royal?`<div style="color:var(--gold);font-size:.75rem;margin-top:.5rem;font-family:var(--font-title);letter-spacing:.1em">👑 ROYALTY</div>`:''}
      </div>
    </div>
    <div class="modal-section"><div class="modal-section-title">Allegiance</div>
      <span class="modal-tag gold" style="border-color:${hc};color:${hc}">House ${house}</span></div>
    ${st||wd?`<div class="modal-section"><div class="modal-section-title">Presence</div>
      ${st?`<span class="modal-tag">⏱ ${st.minutes} min on screen</span>`:''}
      ${wd?`<span class="modal-tag">💬 ${wd.words.toLocaleString()} words</span>`:''}</div>`:''}
    <div class="modal-section"><div class="modal-section-title">Fate</div>
      ${d.killedBy?.length ? d.killedBy.map(k=>`<span class="modal-tag red">☠ Killed by ${k}</span>`).join('') : `<span class="modal-tag" style="color:#4caf50;border-color:#2e7d32">✓ Survived</span>`}
    </div>
    ${d.killed?.length?`<div class="modal-section"><div class="modal-section-title">Killed</div>${d.killed.slice(0,8).map(k=>`<span class="modal-tag">⚔ ${k}</span>`).join('')}</div>`:''}
    ${d.parents?.length?`<div class="modal-section"><div class="modal-section-title">Parents</div>${d.parents.map(p=>`<span class="modal-tag gold">${p}</span>`).join('')}</div>`:''}
    ${d.siblings?.length?`<div class="modal-section"><div class="modal-section-title">Siblings</div>${d.siblings.slice(0,6).map(p=>`<span class="modal-tag">${p}</span>`).join('')}</div>`:''}`;
  document.getElementById('charModal')?.classList.add('open');
};

// ─────────────────────── HOUSES ──────────────────────────
function renderHouses() {
  const det = State.characterDetails;
  const H = ['Stark','Lannister','Targaryen','Baratheon','Greyjoy','Tyrell','Martell'];
  const hST={}, hW={}, hD={};
  H.forEach(h=>{hST[h]=0;hW[h]=0;hD[h]=0;});
  const charST = State.allData?.character_screentime||{};
  State.characters.forEach(c=>{
    const d=det[c.characterName]||{}, h=d.house||c.houseName||'';
    if(!H.includes(h)) return;
    const st=charST[c.characterName];
    if(st) hST[h]+=Object.values(st).reduce((a,b)=>a+b,0);
    if(d.killedBy?.length) hD[h]++;
  });
  (State.allData?.top_speakers||[]).forEach(s=>{
    const h=det[s.name]?.house||''; if(H.includes(h)) hW[h]=(hW[h]||0)+s.words;
  });
  mkBar('houseScreentimeChart',H,H.map(h=>Math.round(hST[h]/60)),H.map(h=>HOUSE_COLORS[h]));
  mkBar('houseDialogueChart',H,H.map(h=>hW[h]||0),H.map(h=>HOUSE_COLORS[h]));
  mkBar('houseDeathsChart',H,H.map(h=>hD[h]||0),H.map(h=>HOUSE_COLORS[h]));
}

// ─────────────────────── EPISODES ────────────────────────
function renderEpisodes() {
  const seasons=[1,2,3,4,5,6,7,8];
  const sc={}; seasons.forEach(s=>sc[s]=new Set());
  State.episodes.forEach(ep=>ep.scenes?.forEach(s=>s.characters?.forEach(c=>sc[ep.seasonNum]?.add(c.name))));
  mkBar('episodeCharChart',seasons.map(s=>`S${s}`),seasons.map(s=>sc[s]?.size||0),seasons.map(()=>'#C9A227'));

  const top15=(State.allData?.top_characters||[]).slice(0,15);
  mkHBar('screentimeChart',top15.map(c=>({label:c.name,value:c.minutes,color:HOUSE_COLORS[State.characterDetails[c.name]?.house||'']||'#C9A227'})));

  renderEpList(0);
  const slider=document.getElementById('seasonSlider'), lbl=document.getElementById('seasonLabel');
  slider?.addEventListener('input',()=>{
    const v=parseInt(slider.value);
    lbl.textContent=v===0?'All':String(v);
    slider.style.setProperty('--val',(v/8*100)+'%');
    renderEpList(v);
  });
}
function renderEpList(season){
  const el=document.getElementById('episodeList'); if(!el) return;
  const eps=season===0?State.episodes:State.episodes.filter(e=>e.seasonNum===season);
  el.innerHTML=eps.map(ep=>{
    const c=new Set(); ep.scenes?.forEach(s=>s.characters?.forEach(x=>c.add(x.name)));
    return `<div class="ep-item"><div class="ep-title"><span class="ep-season-badge">S${ep.seasonNum}E${ep.episodeNum}</span> ${ep.episodeTitle}</div>
      <div class="ep-meta"><span>📅 ${ep.episodeAirDate}</span><span>👤 ${c.size}</span><span>🎬 ${ep.scenes?.length||0} scenes</span></div></div>`;
  }).join('');
}

// ─────────────────────── NETWORK ─────────────────────────
function renderNetwork() {
  const el=document.getElementById('networkViz'); if(!el) return;
  const net=State.allData?.network;
  if(!net?.nodes?.length){el.innerHTML='<div style="color:var(--gray);padding:3rem;text-align:center;font-family:var(--font-title)">Network unavailable</div>';return;}

  const W=el.clientWidth||900, H=Math.max(el.clientHeight||600,500);
  const groups=[...new Set(net.nodes.map(n=>n.group))];
  const legend=document.getElementById('networkLegend');
  if(legend) legend.innerHTML=groups.map(g=>`<div class="legend-item"><div class="legend-dot" style="background:${GROUP_COLORS[g]||'#888'}"></div><span>${g}</span></div>`).join('');

  const svg=d3.select('#networkViz').append('svg').attr('width','100%').attr('height','100%').attr('viewBox',`0 0 ${W} ${H}`);
  const defs=svg.append('defs');
  const bg=defs.append('radialGradient').attr('id','nbg').attr('cx','50%').attr('cy','50%').attr('r','70%');
  bg.append('stop').attr('offset','0%').attr('stop-color','#131313');
  bg.append('stop').attr('offset','100%').attr('stop-color','#080808');
  svg.append('rect').attr('width',W).attr('height',H).attr('fill','url(#nbg)');

  const g=svg.append('g');
  svg.call(d3.zoom().scaleExtent([0.2,4]).on('zoom',ev=>g.attr('transform',ev.transform)));

  const maxV=d3.max(net.nodes,d=>d.value)||1;
  const rS=d3.scaleSqrt().domain([0,maxV]).range([5,26]);

  const nodes=net.nodes.map(d=>({...d})), links=net.links.map(d=>({...d}));
  const sim=d3.forceSimulation(nodes)
    .force('link',d3.forceLink(links).id(d=>d.id).distance(d=>Math.max(60,120-d.weight*0.3)).strength(0.25))
    .force('charge',d3.forceManyBody().strength(-180))
    .force('center',d3.forceCenter(W/2,H/2))
    .force('collide',d3.forceCollide().radius(d=>rS(d.value)+5));

  const link=g.append('g').selectAll('line').data(links).join('line')
    .attr('stroke','rgba(201,162,39,0.1)').attr('stroke-width',d=>Math.min(Math.sqrt(d.weight||1)*0.4,2.5));

  const node=g.append('g').selectAll('g').data(nodes).join('g')
    .call(d3.drag()
      .on('start',(ev,d)=>{if(!ev.active)sim.alphaTarget(0.3).restart();d.fx=d.x;d.fy=d.y;})
      .on('drag',(ev,d)=>{d.fx=ev.x;d.fy=ev.y;})
      .on('end',(ev,d)=>{if(!ev.active)sim.alphaTarget(0);d.fx=null;d.fy=null;}));

  node.append('circle').attr('r',d=>rS(d.value))
    .attr('fill',d=>GROUP_COLORS[d.group]||'#888').attr('fill-opacity',0.82)
    .attr('stroke',d=>{const c=d3.color(GROUP_COLORS[d.group]||'#888');return c?c.brighter(0.6).toString():'#fff';})
    .attr('stroke-width',1.5).style('cursor','pointer');

  node.append('text').attr('text-anchor','middle').attr('dy',d=>rS(d.value)+10)
    .attr('font-size',d=>d.value>150?'9px':'0px').attr('fill','#bbb').attr('font-family','Cinzel,serif').attr('pointer-events','none')
    .text(d=>d.id.split(' ').pop());

  const tip=document.getElementById('networkTooltip');
  node.on('mouseover',(ev,d)=>{if(!tip)return;tip.classList.add('visible');tip.innerHTML=`<div class="tooltip-name">${d.id}</div><div class="tooltip-detail">House: ${d.group}</div><div class="tooltip-detail">${d.value} min</div>`;})
    .on('mousemove',ev=>{if(!tip)return;tip.style.left=(ev.clientX+14)+'px';tip.style.top=(ev.clientY-35)+'px';})
    .on('mouseout',()=>tip?.classList.remove('visible'))
    .on('click',(ev,d)=>openCharacterModal(d.id));

  sim.on('tick',()=>{
    link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y).attr('x2',d=>d.target.x).attr('y2',d=>d.target.y);
    node.attr('transform',d=>`translate(${d.x},${d.y})`);
  });
}

// ─────────────────────── DEATHS ──────────────────────────
function renderDeaths() {
  const seasons=[1,2,3,4,5,6,7,8];
  const dp=State.allData?.deaths_per_season||{};
  const vals=seasons.map(s=>dp[String(s)]||0);
  const mx=Math.max(...vals);
  mkBar('deathsBarChart',seasons.map(s=>`Season ${s}`),vals,vals.map(d=>{const t=d/mx;return `rgb(${Math.round(60+t*95)},${Math.round(5+t*5)},${Math.round(5+t*5)})`;} ));

  const killers={};
  State.characters.forEach(c=>{ const d=State.characterDetails[c.characterName]||{}; d.killed?.forEach(()=>killers[c.characterName]=(killers[c.characterName]||0)+1); });
  const top=Object.entries(killers).sort((a,b)=>b[1]-a[1]).slice(0,15);
  mkHBar('killersChart',top.map(([n,v])=>({label:n,value:v,color:'#8B0000'})));

  const vl=document.getElementById('victimsList');
  if(vl){
    const deaths=State.characters.filter(c=>State.characterDetails[c.characterName]?.killedBy?.length)
      .map(c=>({name:c.characterName,by:State.characterDetails[c.characterName].killedBy?.join(', ')||''}));
    vl.innerHTML=deaths.map(d=>`<div style="display:flex;justify-content:space-between;padding:.45rem 0;border-bottom:1px solid var(--dark4);font-size:.82rem">
      <span style="color:var(--white)">${d.name}</span><span style="color:var(--gray);font-style:italic;font-size:.72rem">☠ ${d.by}</span></div>`).join('');
  }
}

// ─────────────────────── ANALYTICS ───────────────────────
function renderAnalytics() {
  // Treemap
  const tEl=document.getElementById('dialogueTreemap');
  if(tEl){
    const data=(State.allData?.top_speakers||[]).slice(0,28);
    const W=tEl.clientWidth||800, H=390;
    const svg=d3.select('#dialogueTreemap').append('svg').attr('width','100%').attr('height',H).attr('viewBox',`0 0 ${W} ${H}`);
    const root=d3.hierarchy({name:'root',children:data.map(d=>({name:d.name,value:d.words}))}).sum(d=>d.value);
    d3.treemap().size([W,H]).padding(2)(root);
    const cell=svg.selectAll('g').data(root.leaves()).join('g').attr('transform',d=>`translate(${d.x0},${d.y0})`);
    cell.append('rect').attr('width',d=>Math.max(0,d.x1-d.x0)).attr('height',d=>Math.max(0,d.y1-d.y0))
      .attr('fill',(d,i)=>d3.interpolate('#1a1100','#7a4e00')(1-(i/data.length)*0.75)).attr('stroke','#050505').attr('stroke-width',1.5);
    cell.filter((d,i)=>i<3).append('rect').attr('width',d=>Math.max(0,d.x1-d.x0)).attr('height',d=>Math.max(0,d.y1-d.y0)).attr('fill','none').attr('stroke','rgba(201,162,39,0.7)').attr('stroke-width',1.5);
    cell.append('text').filter(d=>(d.x1-d.x0)>55).attr('x',d=>(d.x1-d.x0)/2).attr('y',d=>(d.y1-d.y0)/2-5)
      .attr('text-anchor','middle').attr('font-size',d=>Math.min((d.x1-d.x0)/8,13)).attr('font-family','Cinzel,serif').attr('fill','#C9A227')
      .text(d=>d.data.name.split(' ').pop());
    cell.append('text').filter(d=>(d.x1-d.x0)>75&&(d.y1-d.y0)>32).attr('x',d=>(d.x1-d.x0)/2).attr('y',d=>(d.y1-d.y0)/2+12)
      .attr('text-anchor','middle').attr('font-size',9).attr('font-family','EB Garamond,serif').attr('fill','#aaa')
      .text(d=>d.data.value.toLocaleString()+'w');
  }

  // Stacked
  const sEl=document.getElementById('stackedChart');
  if(sEl){
    const canvas=document.createElement('canvas'); sEl.appendChild(canvas);
    const top8=(State.allData?.top_characters||[]).slice(0,8);
    const charST=State.allData?.character_screentime||{};
    const seasons=[1,2,3,4,5,6,7,8];
    const pal=['#C9A227','#5b7fa6','#c0392b','#2e7d32','#5c6bc0','#e65100','#888','#78909c'];
    new Chart(canvas,{type:'bar',data:{labels:seasons.map(s=>`S${s}`),datasets:top8.map((c,i)=>({label:c.name,data:seasons.map(s=>Math.round((charST[c.name]?.[String(s)]||0)/60)),backgroundColor:pal[i]+'bb',borderColor:pal[i],borderWidth:1}))},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#aaa',font:{family:'Cinzel,serif',size:10},boxWidth:12}},tooltip:{backgroundColor:'#161616',borderColor:'rgba(201,162,39,0.4)',borderWidth:1,titleColor:'#C9A227',bodyColor:'#ddd',titleFont:{family:'Cinzel,serif'}}},
        scales:{x:{stacked:true,ticks:{color:'#888',font:{family:'Cinzel,serif',size:10}},grid:{color:'rgba(255,255,255,0.04)'}},y:{stacked:true,ticks:{color:'#888',font:{size:10}},grid:{color:'rgba(255,255,255,0.04)'}}}}});
  }

  // Locations
  const locs=State.allData?.location_time||[];
  if(locs.length) mkHBar('locationChart',locs.map(([n,m])=>({label:n,value:m,color:'#5b7fa6'})));
}

// ─────────────────────── CHART HELPERS ───────────────────
function mkBar(id, labels, data, colors) {
  const el=document.getElementById(id); if(!el) return;
  el.querySelectorAll('canvas').forEach(c=>c.remove());
  const canvas=document.createElement('canvas'); el.appendChild(canvas);
  new Chart(canvas,{type:'bar',
    data:{labels,datasets:[{data,backgroundColor:colors.map(c=>c+'cc'),borderColor:colors,borderWidth:1}]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{backgroundColor:'#161616',borderColor:'rgba(201,162,39,0.4)',borderWidth:1,titleColor:'#C9A227',bodyColor:'#ddd',titleFont:{family:'Cinzel,serif'}}},
      scales:{x:{ticks:{color:'#aaa',font:{family:'Cinzel,serif',size:11}},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#888',font:{size:10}},grid:{color:'rgba(255,255,255,0.04)'}}}}});
}

function mkHBar(id, items) {
  const el=document.getElementById(id); if(!el) return;
  el.querySelectorAll('canvas').forEach(c=>c.remove());
  const canvas=document.createElement('canvas'); el.appendChild(canvas);
  new Chart(canvas,{type:'bar',
    data:{labels:items.map(i=>i.label),datasets:[{data:items.map(i=>i.value),backgroundColor:items.map(i=>(i.color||'#C9A227')+'cc'),borderColor:items.map(i=>i.color||'#C9A227'),borderWidth:1}]},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{backgroundColor:'#161616',borderColor:'rgba(201,162,39,0.4)',borderWidth:1,titleColor:'#C9A227',bodyColor:'#ddd'}},
      scales:{x:{ticks:{color:'#888',font:{size:10}},grid:{color:'rgba(255,255,255,0.04)'}},y:{ticks:{color:'#C9A227',font:{family:'Cinzel,serif',size:10}},grid:{color:'rgba(255,255,255,0.04)'}}}}});
}

// ─────────────────────── INIT ────────────────────────────
function animateCounters() {
  const dp=State.allData?.deaths_per_season||{};
  const totalDeaths=Object.values(dp).reduce((a,b)=>a+b,0);
  [{id:'statChars',val:State.characters.length||389},{id:'statEpisodes',val:State.episodes.length||73},
   {id:'statDeaths',val:totalDeaths||376},{id:'statSeasons',val:8}].forEach(({id,val})=>{
    const el=document.getElementById(id); if(!el) return;
    let n=0; const step=val/60;
    const t=setInterval(()=>{n=Math.min(n+step,val);el.textContent=Math.round(n);if(n>=val)clearInterval(t);},18);
  });
}

function initApp() {
  initNavigation();
  initSearch();
  animateCounters();
}

document.addEventListener('DOMContentLoaded', loadData);
