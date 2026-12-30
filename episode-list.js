// Shared episode archive. Use the saved release score, never the movie's current estimate.
(() => {
  'use strict';
  const controls = [
    ['season','Season','number'], ['number','Episode number','number'],
    ['runtime','Runtime','timecode'], ['cue','Cocktail starts at','timecode'],
    ['score','Cheese Grating','number'], ['tropes','Confirmed tropes','number'],
    ['nick','Nick’s Bingos','number'], ['jenny','Jenny’s Bingos','number'],
    ['song','Grit Whimsy song','text'], ['kind','Special or bonus label','text'],
    ['listen','Episode link','url'], ['bingo','Bingo card link','url'],
    ['highlights','Episode highlights','textarea']
  ];
  const present = v => v !== null && v !== undefined && v !== '';
  const clean = v => String(v ?? '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/['’]/g,'')
    .replace(/[^a-z0-9]+/g,' ').trim();
  const released = e => ['released','published'].includes(e.status);
  const details = e => e?.release_details || {};
  const validLink = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };
  const link = (url, name) => validLink(url)
    ? `<a href="${esc(validLink(url))}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>` : '';
  const filters = [['all','All'],['released','Released'],['work','In progress']];
  let scope, query = '', filter = 'all';
  const expanded = new Map();

  function fields(episode) {
    const data = details(episode);
    const entries = controls.map(([key,label,type]) => {
      const val = esc(data[key] ?? ''), id = 'epArchive-'+key;
      const wide = ['url','textarea'].includes(type) ? ' class="wide"' : '';
      const input = type === 'textarea'
        ? `<textarea class="search" id="${id}" rows="3" maxlength="4000">${val}</textarea>`
        : `<input class="search" id="${id}" type="${type === 'timecode' ? 'text' : type}" value="${val}"
            ${type === 'number' ? 'min="0" step="1"' : ''}
            ${type === 'timecode' ? 'placeholder="m:ss or h:mm:ss"' : ''}>`;
      return `<label${wide}>${label}${input}</label>`;
    }).join('');
    return `<details class="wide ep-fields"><summary>Release details, music and Bingo</summary>
      <div class="episode-editor-grid">${entries}</div></details>`;
  }

  function readFields(episode) {
    const data = {...details(episode)};
    if (!document.getElementById('epArchive-season')) return;
    for (const [key,,type] of controls) {
      const input = document.getElementById('epArchive-'+key);
      const value = input.value.trim();
      input.setCustomValidity('');
      if (value && type==='url' && !validLink(value)) input.setCustomValidity('Use a complete HTTPS link.');
      if (value && type==='timecode' && !/^(?:\d+:)?[0-5]?\d:[0-5]\d$/.test(value))
        input.setCustomValidity('Enter minutes and seconds, or hours, minutes and seconds.');
      if (!input.checkValidity()) {
        input.closest('details').open = true;
        input.focus();
        input.reportValidity();
        return false;
      }
      if (!value) delete data[key];
      else data[key] = type==='number' ? Number(value) : value;
    }
    return data;
  }

  function lookup(e) {
    const movie = (state.movies || []).find(m => m.id === e.movie_id);
    const cocktail = (state.cocktails || []).find(c => c.id === e.cocktail_id);
    const drink = cocktail?.name || e.cocktail || '';
    const d = details(e);
    const index = clean([e.title,movie?.title,e.status,e.guest,drink,cocktail?.base_spirit,
      cocktail?.ingredients,d.song,d.kind,d.highlights,e.release_date,
      present(d.number) ? 'Episode '+d.number : ''].join(' '));
    return {e, d, movie, cocktail, drink, index};
  }

  function compare(a,b) {
    const date = item => item.e.release_date || (released(item.e) ? '' : '9999-12-31');
    return date(a).localeCompare(date(b)) * (released(a.e) ? -1 : 1)
      || (Number(b.d.number)||0) - (Number(a.d.number)||0)
      || String(b.e.created_at || '').localeCompare(String(a.e.created_at || ''))
      || a.e.title.localeCompare(b.e.title);
  }

  function episodeRow({e,d,movie,cocktail,drink}) {
    const aired = released(e);
    const date = e.release_date ? fmtDate(e.release_date) : 'Date open';
    const number = present(d.number) ? (present(d.season) ? 'S'+d.season+' · ' : '')+'Ep '+d.number : '';
    const guest = e.guest && !/^no guest$/i.test(e.guest.trim()) ? e.guest : '';
    const result = [present(d.nick) ? 'Nick '+d.nick : '',present(d.jenny) ? 'Jenny '+d.jenny : ''].filter(Boolean).join(' · ');
    const meta = [
      ['Grit Whimsy',d.song],['Bingos',result],['Tropes',d.tropes],
      ['Cocktail starts',d.cue],['Guest',guest],
      ['Movie',movie?.title && clean(movie.title)!==clean(e.title) ? movie.title : '']
    ].filter(([,v]) => present(v)).map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    const subtitle = [date,d.runtime,d.kind].filter(Boolean).join(' · ');
    const status = aired ? '' : String(e.status || 'idea').replace(/^./,c=>c.toUpperCase());
    const info = [number,status].filter(Boolean).join(' · ') || 'Released';
    const working = [['Outline',e.outline],['Working notes',e.notes]].filter(([,v]) => v?.trim())
      .map(([k,v])=>`<details class="ep-note"><summary>${k}</summary><p>${esc(v)}</p></details>`).join('');
    const id = esc(e.id);
    return `<details class="ep-item" data-episode="${id}" ${expanded.has(e.id)?'open':''} ontoggle="clEpisodeList.toggle(this)">
      <summary class="ep-line">
        <span class="ep-title">${info?`<small>${esc(info)}</small>`:''}<strong>${esc(e.title)}</strong>
          <span class="ep-date">${esc(subtitle)}</span></span>
        <span class="ep-drink">${drink ? esc(drink) : '<em>Choose a cocktail</em>'}
          ${cocktail?.base_spirit?`<span>${esc(cocktail.base_spirit)}</span>`:''}</span>
        <span class="ep-score">${present(d.score)?`<b>${esc(d.score)}</b><span> pts</span>`:'—'}</span>
        <span class="ep-expand"><span>Details</span></span>
      </summary>
      <div class="ep-body">
        <div class="ep-actions">${link(d.listen,'Listen')}${link(d.bingo,'Bingo card')}
          <button type="button" class="secondary" onclick="openEpisode(this.closest('[data-episode]').dataset.episode)">Edit episode</button>
        </div>
        ${meta ? `<dl>${meta}</dl>` : ''}
        ${d.highlights ? `<p>${esc(d.highlights)}</p>` : ''}
        ${working}
        ${cocktail ? '<div class="ep-recipe" aria-live="polite"></div>' : ''}
      </div>
    </details>`;
  }

  function displayRecipe(doc) {
    const ingredients = (doc.ingredients||[]).map(i => `<li>${esc([i.quantity,i.unit,i.name].filter(Boolean).join(' '))}</li>`).join('');
    const steps = (doc.steps||[]).map(s => `<li>${esc(s.text)}</li>`).join('');
    const desc = [doc.servings?'Serves '+doc.servings:'',doc.glassware].filter(Boolean).join(' · ');
    return `<h3>${esc(doc.name)}</h3><p>${esc(desc)}</p>
      <div class="ep-method"><div><h4>Ingredients</h4><ul>${ingredients || '<li>No ingredients saved yet.</li>'}</ul></div>
      <div><h4>Method</h4><ol>${steps || '<li>No steps saved yet.</li>'}</ol>
      ${doc.garnish ? `<p><b>Garnish</b> · ${esc(doc.garnish)}</p>` : ''}</div></div>
      ${doc.notes?`<details class="ep-note"><summary>Recipe notes</summary><p>${esc(doc.notes)}</p></details>`:''}`;
  }

  // Fetch only the opened row. Reading never starts or modifies a recipe in the Lab.
  async function toggle(row) {
    if (!row.isConnected) return;
    const id = row.dataset.episode;
    if (!row.open) { expanded.delete(id); return; }
    expanded.set(id,expanded.get(id)||'alcoholic');
    const target = row.querySelector('.ep-recipe');
    const e = state.episodes.find(x=>x.id===id);
    if (!target || !e?.cocktail_id) return;
    const {cocktail} = lookup(e);
    const wid = workspace.id;
    target.textContent='Loading recipe…';
    let recipes = [], failed = false;
    try {
      const {data,error} = await db.from('mixology_recipes').select('variant,document')
        .eq('workspace_id',wid).eq('cocktail_id',cocktail.id);
      if (error) throw error;
      recipes = data || [];
    } catch { failed = true; }
    if (!row.isConnected || !row.open || workspace?.id !== wid) return;
    const drinks = new Map(recipes.map(r=>[r.variant,r.document]));
    if (!drinks.has('alcoholic')) drinks.set('alcoholic',clMixologyCore.fromLegacy(cocktail));
    const bar = document.createElement('div');
    bar.className='ep-actions';
    const body = document.createElement('div');
    const renderVariant = key => {
      if (!drinks.has(key)) key = 'alcoholic';
      expanded.set(id,key);
      bar.querySelectorAll('[data-variant]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.variant===key)));
      body.innerHTML=displayRecipe(drinks.get(key));
    };
    const button = (text,action) => {
      const b=document.createElement('button');
      b.type='button'; b.className='secondary'; b.textContent=text; b.onclick=action; bar.append(b);
      return b;
    };
    for (const [key,label] of [['alcoholic','Cocktail'],['alcohol_free','Alcohol-free']]) {
      if (drinks.has(key)) button(label,()=>renderVariant(key)).dataset.variant=key;
    }
    button('Edit in Mixology Lab',()=>window.clMixology.open(cocktail.id,expanded.get(id)));
    target.replaceChildren(bar,body);
    if (failed) {
      target.insertAdjacentHTML('afterbegin','<p>Showing the Cocktail Bar copy. Shared recipes could not load.</p>');
      button('Retry',()=>toggle(row));
    }
    renderVariant(expanded.get(id));
  }

  function groups() {
    const normalized = clean(query);
    const episode = normalized.match(/^(?:episode|ep)\s*(\d+)$/);
    const terms = normalized.split(' ');
    const matches = state.episodes.map(lookup).filter(r => episode
      ? present(r.d.number) && Number(r.d.number) === Number(episode[1])
      : terms.every(word=>r.index.includes(word)));
    const out = [];
    for (const [key,label] of filters.slice(1)) {
      if (filter!=='all' && filter!==key) continue;
      const items = matches.filter(item=>released(item.e)===(key==='released')).sort(compare);
      if (items.length) out.push(`<section class="ep-section"><div class="ep-line ep-head">
        <h2>${label} <span>${items.length}</span></h2><span>Cheesy Concoction</span><span>Cheese Grating</span></div>
        <div class="ep-rows">${items.map(episodeRow).join('')}</div></section>`);
    }
    return out.join('') || `<div class="empty">${state.episodes.length?'No episodes match. <button class="secondary" onclick="clEpisodeList.reset()">Show all episodes</button>':'No episodes yet.'}</div>`;
  }

  function refresh() {
    const host = document.getElementById('ep-results');
    if (!host) return;
    for (const b of document.querySelectorAll('[data-ep-filter]'))
      b.setAttribute('aria-pressed',String(filter===b.dataset.epFilter));
    host.innerHTML=groups();
  }

  function page() {
    const account = workspace.id+':'+session.user.id;
    if (scope !== account) {scope=account; filter='all'; query=''; expanded.clear();}
    const counts={all:state.episodes.length,released:state.episodes.filter(released).length};
    counts.work=counts.all-counts.released;
    return `<section class="ep-list">
      <div class="ep-heading"><h1>Episodes</h1>
        <div class="ep-actions"><button class="secondary" onclick="openCocktailBar()">Cocktail Bar</button>
        <button class="primary" onclick="clEpisodeList.create()">+ New episode</button></div></div>
      <div class="ep-tools"><div role="group" aria-label="Episode status" class="ep-filters">
        ${filters.map(([key,label])=>`<button type="button" data-ep-filter="${key}" aria-pressed="${filter===key}" onclick="clEpisodeList.select(this.dataset.epFilter)">${label} <span>${counts[key]}</span></button>`).join('')}
        </div><div class="hq-movie-search"><span class="hq-search-icon" aria-hidden="true"></span>
        <input type="search" placeholder="Movie, cocktail, ingredient or song" aria-label="Search episodes" value="${esc(query)}" oninput="clEpisodeList.search(this.value)"></div>
      </div>
      <div id="ep-results">${groups()}</div></section>`;
  }

  window.clEpisodeList = {
    page, fields, readFields, toggle,
    select(key){filter=key; refresh();},
    search(value){query=value; refresh();},
    reset(){filter='all';query='';render();},
    async create(){
      const id = await addEpisode();
      if(id && document.getElementById('ep-results')) {query='';filter='work';openEpisode(id);}
    }
  };
})();
