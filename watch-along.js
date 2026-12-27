// Cheese Louise HQ — Watch Along Desk v1
// A low-friction, local-first working surface for movie nights.

(() => {
  const STORAGE_PREFIX = 'cheeseLouise:watchAlong';
  let watchTraitQuery = '';
  let watchTraitCategory = '';
  let savePulseTimer = null;

  function workspaceKey(suffix='') {
    const wid = workspace?.id || 'local';
    return `${STORAGE_PREFIX}:${wid}${suffix ? `:${suffix}` : ''}`;
  }

  function selectedWatchMovieId() {
    const saved = localStorage.getItem(workspaceKey('movie'));
    if (saved && (state.movies || []).some(m => m.id === saved)) return saved;
    if (selectedMovie && (state.movies || []).some(m => m.id === selectedMovie)) return selectedMovie;
    return (state.movies || [])[0]?.id || null;
  }

  function setWatchMovieId(id) {
    if (!id) return;
    localStorage.setItem(workspaceKey('movie'), id);
  }

  function watchMovie() {
    const id = selectedWatchMovieId();
    return (state.movies || []).find(m => m.id === id) || null;
  }

  function draftKey(movieId) {
    return workspaceKey(`draft:${movieId}`);
  }

  function defaultDraft(movie) {
    return {
      movieId: movie.id,
      traitIds: [...new Set(movie.selectedTraitIds || [])],
      notes: '',
      rules: '',
      rundownText: '',
      outline: '',
      outlineItems: [],
      updatedAt: new Date().toISOString()
    };
  }

  function getDraft(movie = watchMovie()) {
    if (!movie) return null;
    try {
      const raw = localStorage.getItem(draftKey(movie.id));
      const local = raw ? JSON.parse(raw) : null;
      const parsed = window.clProductionSync?.read('watch_along',movie.id,local) || local;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultDraft(movie);
      const traitIds = window.clMovieTraits ? window.clMovieTraits.orderedIds(movie,parsed) : [...new Set(Array.isArray(parsed.traitIds) ? parsed.traitIds : (movie.selectedTraitIds || []))];
      let outlineItems = Array.isArray(parsed.outlineItems) ? parsed.outlineItems.filter(Boolean) : [];
      if (!outlineItems.length && String(parsed.outline || '').trim()) {
        outlineItems = [{id:'legacy-outline',type:'note',text:String(parsed.outline).trim()}];
      }
      return {
        ...defaultDraft(movie),
        ...parsed,
        movieId: movie.id,
        traitIds,
        outlineItems
      };
    } catch {
      return defaultDraft(movie);
    }
  }

  function putDraft(draft) {
    if (!draft?.movieId) return;
    draft.updatedAt = new Date().toISOString();
    localStorage.setItem(draftKey(draft.movieId), JSON.stringify(draft));
    window.clProductionSync?.save('watch_along',draft.movieId,draft);
    pulseSaved();
  }
  window.clWatchDrafts={get(movieId){return getDraft((state.movies||[]).find(m=>m.id===movieId));},save:putDraft};

  function pulseSaved() {
    const el = document.querySelector('[data-watch-save-state]');
    if (!el) return;
    el.textContent = 'Saving notes to shared workspace…';
    el.classList.add('is-saved');
    clearTimeout(savePulseTimer);
    savePulseTimer = setTimeout(() => {
      el.classList.remove('is-saved');
      const shared=window.clProductionSync?.status('watch_along',watchMovie()?.id);
      el.textContent = shared==='saved' ? 'Notes saved to shared workspace' : shared==='conflict' ? 'Another device changed these notes. Your edits are held on this device; copy them before refreshing.' : shared==='retry' ? 'Saved on this device — shared retry needed' : 'Saving notes to shared workspace…';
    }, 1200);
  }

  function sortedMovies() {
    return [...(state.movies || [])].sort((a,b) => String(a.title || '').localeCompare(String(b.title || '')));
  }

  function traitGroups(movie, draft) {
    const q = watchTraitQuery.trim().toLowerCase();
    const selected = new Set(draft?.traitIds || []);
    const traits = (state.traits || [])
      .filter(t => t.is_active || selected.has(t.id))
      .filter(t => !watchTraitCategory || t.category === watchTraitCategory)
      .filter(t => !q || `${t.name} ${t.category}`.toLowerCase().includes(q))
      .sort((a,b) => Number(a.is_active===false)-Number(b.is_active===false) || String(a.name).localeCompare(String(b.name)));

    return traits.reduce((acc, trait) => {
      const key = trait.category || 'Other';
      (acc[key] ||= []).push(trait);
      return acc;
    }, {});
  }

  function traitGridHtml(movie, draft) {
    if (watchTraitQuery === '__selected__') return watchAlongOrderedSelectedHtml(movie, draft);
    const selected = new Set(draft?.traitIds || []);
    const confirmed = new Set(movie?.selectedTraitIds || []);
    const groups = traitGroups(movie, draft);
    const order = typeof CL_TROPE_CATEGORIES !== 'undefined' ? CL_TROPE_CATEGORIES : [];
    const rank = category => order.includes(category) ? order.indexOf(category) : order.length;
    const entries = Object.entries(groups).sort(([a],[b]) => rank(a)-rank(b)||a.localeCompare(b));
    if (!entries.length) return '<div class="empty watch-empty">No Cheese Traits match that search.</div>';

    return entries.map(([category, traits]) => `
      <section class="watch-trait-group">
        <div class="watch-trait-group-head">
          <strong>${esc(category)}</strong>
          <span>${traits.filter(t => selected.has(t.id)).length}/${traits.length}</span>
        </div>
        <div class="watch-trait-grid">
          ${traits.map(t => {
            const on = selected.has(t.id);
            const wasConfirmed = confirmed.has(t.id);
            return `<button type="button"
              class="watch-trait ${on ? 'is-selected' : ''} ${wasConfirmed ? 'was-confirmed' : ''}"
              data-watch-trait="${esc(t.id)}"
              onclick="watchAlongToggleTrait('${esc(t.id)}', this)">
              <span class="watch-trait-check">${on ? '✓' : '○'}</span>
              <span class="watch-trait-name">${esc(t.name)}${t.is_active===false?' <small>(retired)</small>':''}</span>
              <span class="watch-trait-points">+${Number(t.points || 0)}</span>
            </button>`;
          }).join('')}
        </div>
      </section>
    `).join('');
  }

  function watchOutlineItemId(prefix='item') {
    if (globalThis.crypto?.randomUUID) return prefix + ':' + crypto.randomUUID();
    return prefix + ':' + Date.now() + ':' + Math.random().toString(36).slice(2,9);
  }

  function watchOutlineItems(draft) {
    return Array.isArray(draft?.outlineItems) ? draft.outlineItems.filter(Boolean) : [];
  }

  function watchOutlineTrait(item) {
    if (!item || item.type !== 'trait') return null;
    return (state.traits || []).find(t => t.id === item.traitId) || null;
  }

  function watchOutlineHtml(movie, draft) {
    const items = watchOutlineItems(draft);
    if (!items.length) {
      return '<div class="empty watch-empty">Nothing in the rundown yet. Add checked Cheese Traits or drop in a note.</div>';
    }

    return items.map((item,index) => {
      const trait = watchOutlineTrait(item);
      const isTrait = item.type === 'trait' && trait;
      const label = isTrait ? trait.name : (item.text || 'Untitled note');
      const meta = isTrait ? `Cheese Trait · +${Number(trait.points || 0)} · ${trait.category || 'Other'}` : 'Note';
      const edit = isTrait ? '' : '<button type="button" class="secondary watch-outline-mini" onclick="watchAlongEditOutlineNote(\''+esc(item.id)+'\')">Edit</button>';
      return '<div class="watch-outline-item" draggable="true" data-outline-id="'+esc(item.id)+'"'
        +' ondragstart="watchAlongOutlineDragStart(event,\''+esc(item.id)+'\')"'
        +' ondragend="watchAlongOutlineDragEnd(event)"'
        +' ondragover="watchAlongOutlineDragOver(event)"'
        +' ondrop="watchAlongOutlineDrop(event,\''+esc(item.id)+'\')">'
        +'<div class="watch-outline-grip" title="Drag to reorder" aria-hidden="true">☰</div>'
        +'<div class="watch-outline-number">'+(index+1)+'</div>'
        +'<div class="watch-outline-copy"><strong>'+esc(label)+'</strong><span>'+esc(meta)+'</span></div>'
        +'<div class="watch-outline-actions">'
          +'<button type="button" class="secondary watch-outline-mini" '+(index===0?'disabled':'')+' onclick="watchAlongMoveOutlineItem(\''+esc(item.id)+'\',-1)">↑</button>'
          +'<button type="button" class="secondary watch-outline-mini" '+(index===items.length-1?'disabled':'')+' onclick="watchAlongMoveOutlineItem(\''+esc(item.id)+'\',1)">↓</button>'
          +edit
          +'<button type="button" class="secondary watch-outline-mini" onclick="watchAlongRemoveOutlineItem(\''+esc(item.id)+'\')">×</button>'
        +'</div>'
      +'</div>';
    }).join('');
  }

  function refreshWatchOutline(movie = watchMovie(), draft = getDraft(movie)) {
    const host = document.getElementById('watchOutlineList');
    if (host && movie && draft) host.innerHTML = watchOutlineHtml(movie, draft);
    const count = document.querySelector('[data-watch-outline-count]');
    const total = watchOutlineItems(draft).length;
    if (count) count.textContent = `${total} item${total===1?'':'s'}`;
  }

  function watchMovieCredits(movie) {
    let meta = movie?.source_metadata || {};
    if (typeof meta === 'string') { try { meta = JSON.parse(meta) || {}; } catch { meta = {}; } }
    const names = value => {
      const entries = Array.isArray(value) ? value : (value ? [value] : []);
      return [...new Set(entries.map(x => typeof x === 'string' ? x.trim() : String(x?.name || '').trim()).filter(Boolean))].join(', ');
    };
    const credits = window.clCredits?.get(movie);
    const production = credits?.production.length ? credits.production.join(', ') : names(movie.production_companies || movie.production_company || meta.production_companies || meta.production_company);
    const director = credits?.director.length ? credits.director.join(', ') : names(movie.director || meta.director);
    const writer = names(movie.writers || movie.writer || meta.writers || meta.writer);
    const leads = names(movie.stars || movie.cast || meta.stars || meta.cast);
    return [
      'MOVIE CREDITS',
      ...(credits?.missing.length ? ['NEEDS RESEARCH: '+credits.missing.join(' and ')] : []),
      'Production company: '+(production || 'Not recorded'),
      'Director: '+(director || 'Not recorded'),
      'Writer: '+(writer || 'Not recorded'),
      'Lead actors: '+(leads || 'Not recorded')
    ];
  }

  function watchRundownText(movie, draft) {
    if (!movie || !draft) return '';
    const byId = new Map((state.traits || []).map(t => [t.id, t]));
    const traits = [...new Set(draft.traitIds || [])].map(id => byId.get(id)).filter(Boolean);
    const notes = String(draft.notes || '').split(/\n+/).map(x => x.replace(/^\s*[•*-]\s*/, '').trim()).filter(Boolean);
    const confirmedIds = [...new Set(movie.selectedTraitIds || [])];
    const confirmedTraits = confirmedIds.map(id => byId.get(id)).filter(Boolean);
    const score = confirmedTraits.reduce((sum,t) => sum + Number(t.points || 0), 0);
    return [
      'CHEESE LOUISE — RECORDING RUNDOWN',
      movie.title || 'Untitled movie',
      [movie.network, movie.season, movie.holiday].filter(Boolean).join(' · '),
      '',
      ...watchMovieCredits(movie),
      '',
      'OPENING / CHEESY CONCOCTIONS',
      '• Opening banter and cocktail',
      '',
      'MOVIE DISCUSSION',
      '• Brief premise, not a scene-by-scene recap',
      ...traits.map((t,i) => (i+1)+'. '+t.name+' (+'+Number(t.points||0)+')'),
      ...(notes.length ? ['', 'THINGS WE NOTICED', ...notes.map(n => '• '+n)] : []),
      '',
      'CHEESE GRATING',
      score+' points from '+confirmedTraits.length+' confirmed movie traits',
      '',
      'HORROR-FIED / BINGO',
      '• Mini-game and Bingo results',
      '',
      'CLOSING',
      '• Final thoughts and sign-off'
    ].join('\n').trim();
  }

  function currentRundownText(movie = watchMovie(), draft = getDraft(movie)) {
    const saved = String(draft?.rundownText || '').trim();
    return draft?.rundownManual ? draft.rundownText : saved || watchRundownText(movie, draft);
  }

  window.watchAlongGenerateRundown = function(automatic = false) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    if (draft.rundownManual || (draft.rundownText && !draft.rundownGenerated)) {
      if (automatic || !confirm('Replace the saved rundown in Prep and Recording with the latest notes and talk order?')) return;
    }
    draft.rundownManual = false;
    draft.rundownGenerated = true;
    draft.rundownText = watchRundownText(movie, draft);
    putDraft(draft);
    const preview = document.getElementById('watchRundownPreview');
    if (preview) preview.value = draft.rundownText;
  };

  window.watchAlongSaveRundown = function(value) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    draft.rundownManual = true;
    draft.rundownGenerated = false;
    draft.rundownText = String(value || '');
    const status = document.getElementById('watchRundownStatus');
    try {
      putDraft(draft);
      if(status) status.textContent = 'Saved on this device. Open Recording for this movie to see your rundown.';
    } catch {
      if(status) status.textContent = 'Save failed. Copy your rundown before leaving this page.';
    }
  };

  window.watchAlongCopyRundown = async function() {
    const movie = watchMovie();
    if (!movie) return;
    const preview = document.getElementById('watchRundownPreview');
    const content = String(preview?.value || currentRundownText(movie, getDraft(movie)));
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(content);
      else {
        const field = document.createElement('textarea');
        field.value = content;
        field.style.position = 'fixed';
        document.body.appendChild(field);
        field.select();
        try { if (!document.execCommand('copy')) throw new Error('Copy blocked'); }
        finally { field.remove(); }
      }
      alert('Copied. Paste the rundown into Samsung Notes.');
    } catch {
      alert('Automatic copy unavailable. Select and copy the rundown text.');
    }
  };

  window.watchAlongShareRundown = async function() {
    const movie = watchMovie();
    if (!movie) return;
    const preview = document.getElementById('watchRundownPreview');
    const content = String(preview?.value || currentRundownText(movie, getDraft(movie)));
    const title = `Cheese Louise — ${movie.title || 'Recording rundown'}`;
    if (typeof navigator.share !== 'function') {
      await window.watchAlongCopyRundown();
      return;
    }
    try {
      await navigator.share({ title, text: content });
    } catch (error) {
      if (error?.name !== 'AbortError') alert('Could not open sharing. Your rundown is still saved here.');
    }
  };

  function watchGratingSnapshot(draft){
    const byId=new Map((state.traits||[]).map(t=>[t.id,t]));
    const traits=[...new Set(draft?.traitIds||[])].map(id=>byId.get(id)).filter(Boolean);
    const total=traits.reduce((sum,t)=>sum+Number(t.points||0),0);
    return {traits,total};
  }

  function watchGratingMemeBrief(movie,draft){
    const {traits,total}=watchGratingSnapshot(draft);
    return [
      'Create a polished, shareable Cheese Grating scorecard meme for the Cheese Louise podcast using the current Watch Along tally below.',
      '',
      'MOVIE: '+(movie.title||'Untitled movie')+(movie.year?' ('+movie.year+')':''),
      ...(movie.network?['NETWORK: '+movie.network]:[]),
      ...(movie.season?['SEASON: '+movie.season]:[]),
      'CHEESE GRATING: '+total+' points',
      'CHECKED TROPES: '+traits.length,
      '',
      'CHECKED TROPE BREAKDOWN:',
      ...traits.map(t=>'- '+t.name+': +'+Number(t.points||0)+' points'),
      ...(!traits.length?['None checked yet. This is the current tally, not a confirmed final result.']:[]),
      '',
      'Make an original 1080 × 1350 (4:5) Instagram/Facebook post. Use “CHEESE GRATING” as the heading, the movie title, and the big exact points tally as the visual focus. Show the checked trope count and a few actual high-value trope highlights with their exact individual points; if you omit any, clearly label the list “Trope highlights” rather than implying it is the full breakdown.',
      'Use the established Romantiverse visual style: sophisticated, cozy storybook-meets-realistic detail, warm cheese-gold accents, deep rich colors, clean legible typography and a season-appropriate background. No generic Christmas decorations unless the movie is actually Christmas-themed. Keep the hierarchy simple and avoid clutter.',
      'Cheese Grating awards points for romance-movie tropes noticed by Nick and Jenny. It helps fuel Romantiverse Bingo, but it is not a quality rating or a Bingo score. Never invent tropes, points, a denominator, or a star rating. Use the exact spelling Cheese Louise, Cheese Grating and Romantiverse.',
      'Generate the artwork as an image, not just a design description. Include subtle Cheese Louise branding and cheeselouisepod.com. Also give a concise caption with the score, a natural invitation to discuss the tropes, and the website; use Nick and Jenny if mentioning the hosts. Do not invent quotes or publish anything.'
    ].join('\n');
  }

  window.watchAlongCreateGratingMeme = async function(){
    const movie=watchMovie(),draft=getDraft(movie);
    if(!movie||!draft)return;
    const brief=watchGratingMemeBrief(movie,draft);
    const status=document.getElementById('watchGratingMemeStatus');
    // Start clipboard access and open ChatGPT during the same user gesture.
    // The copied brief is also a fallback if ChatGPT does not accept the URL prompt.
    let copyPromise;
    try {
      copyPromise=navigator.clipboard?.writeText(brief);
    } catch {}
    if(!copyPromise){
      try {
        const field=document.createElement('textarea');
        field.value=brief;field.style.position='fixed';field.style.opacity='0';
        document.body.appendChild(field);field.select();
        try {copyPromise=Promise.resolve(document.execCommand('copy'));}
        finally {field.remove();}
      } catch {}
    }
    const url='https://chatgpt.com/?q='+encodeURIComponent(brief);
    let tab=null;
    try {
      tab=window.open('about:blank','_blank');
      if(tab){
        tab.opener=null;
        tab.location.replace(url.length<=7500?url:'https://chatgpt.com/');
      }
    } catch {tab=null;}
    let copied=false;
    try {if(copyPromise)copied=(await copyPromise)!==false;} catch {}
    if(!status)return;
    if(tab){
      status.textContent=url.length>7500?(copied?'ChatGPT opened. Paste the full grading brief from your clipboard.':'ChatGPT opened. Copy the full grading brief from the prompt that follows.'):(copied?'ChatGPT opened. If the brief is not already in the chat, paste it from your clipboard.':'ChatGPT opened with the current grading brief.');
    } else {
      status.textContent=copied?'The brief is copied. Your browser blocked the new tab; open ChatGPT and paste it.':'Your browser blocked the new tab and clipboard. Allow pop-ups and try again.';
    }
    if((!tab||url.length>7500)&&!copied){
      // Never silently lose a long brief when clipboard access is unavailable.
      window.prompt('Copy the Cheese Grating brief, then paste it into ChatGPT:',brief);
    }
  };

  function watchGratingSummaryHtml(draft,location){
    const {traits,total}=watchGratingSnapshot(draft);
    return `<div class="watch-grating-subtotal" data-watch-grating-summary="${location}" ${location==='traits'?'role="status" aria-live="polite" aria-atomic="true"':''}>
      <div><span class="kicker">Cheese Grating</span><span class="watch-grating-count" data-watch-grating-count>${traits.length} trope${traits.length===1?'':'s'} checked</span></div>
      <strong><span data-watch-grating-value>${total}</span> <span class="watch-grating-unit">points</span></strong>
    </div>`;
  }

  function watchGritLyricsHtml(movie) {
    const song = window.clGritLyricsData?.('saved',movie.id) || {};
    const key = esc(song.key || '');
    const lyrics = String(song.lyrics || '');
    const details = String(song.details || '').trim();
    const research = String(song.researchSummary || '').trim();
    const storyDetails = Array.isArray(song.storyDetails) ? song.storyDetails : [];
    const sources = (song.sources || []).filter(source=>{try{return new URL(source.url).protocol==='https:'}catch{return false}})
      .map(source=>'<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title||'Movie source')+' ↗</a>').join(' · ');
    const hasContext = !!(details || research || storyDetails.length);
    return `
      <section id="watchLyricsPanel" tabindex="-1" class="card card-pad watch-writing-card watch-grit-card">
        <div class="watch-panel-head"><div><div class="kicker">Grit Whimsy</div><h2 data-watch-grit-key="${key}" data-watch-grit-title>${esc(song.songTitle || movie.title)}</h2></div></div>
        <div class="watch-grit-context" data-watch-grit-key="${key}" data-watch-grit-context ${hasContext?'':'hidden'}>
          <div data-watch-grit-key="${key}" data-watch-grit-notes-wrap ${details?'':'hidden'}><strong>Your movie notes</strong><p data-watch-grit-key="${key}" data-watch-grit-notes>${esc(details)}</p></div>
          <div data-watch-grit-key="${key}" data-watch-grit-research-wrap ${research?'':'hidden'}><strong>Movie research</strong><p data-watch-grit-key="${key}" data-watch-grit-research>${esc(research)}</p><div class="watch-grit-sources" data-watch-grit-key="${key}" data-watch-grit-sources>${sources}</div></div>
          <div data-watch-grit-key="${key}" data-watch-grit-story-wrap ${storyDetails.length?'':'hidden'}><strong>Story details used in the song</strong><ul data-watch-grit-key="${key}" data-watch-grit-story>${storyDetails.map(item=>'<li>'+esc(item)+'</li>').join('')}</ul></div>
        </div>
        <pre class="watch-grit-lyrics" data-watch-grit-key="${key}" data-watch-grit-display>${esc(lyrics || 'No lyrics have been written for this movie yet.')}</pre>
        <p class="subtle" role="status" data-watch-grit-key="${key}" data-watch-grit-status>${esc(song.status || (lyrics ? 'Lyrics saved on this device.' : ''))}</p>
        <button class="primary" type="button" data-watch-grit-key="${key}" data-watch-grit-action onclick="watchAlongOpenGritLyrics()">${lyrics ? 'Edit lyrics / songwriting brief' : 'Prepare songwriting brief'}</button>
        <details id="watchGritTools"><summary>Songwriting tools</summary><div id="clGritLyricsPanel" data-grit-key="${key}"></div></details>
      </section>
    `;
  }

  window.watchAlongOpenGritLyrics = function() {
    const movie = watchMovie();
    if (!movie || typeof window.clOpenGritLyrics !== 'function') return;
    const tools = document.getElementById('watchGritTools');
    if (tools) tools.open = true;
    window.clOpenGritLyrics('saved',movie.id);
  };

  function watchAlongPage() {
    const movie = watchMovie();
    if (!movie) {
      return `<section class="section"><div class="page-title">Watch Along</div><div class="empty">Add a movie first, then come back here.</div></section>`;
    }
    setWatchMovieId(movie.id);
    const draft = getDraft(movie);
    const selectedCount = draft.traitIds.length;
    const movieOptions = sortedMovies().map(m => `<option value="${esc(m.id)}" ${m.id === movie.id ? 'selected' : ''}>${esc(m.title)}</option>`).join('');

    return `
      <section class="section watch-desk-header">
        <div class="watch-title-row">
          <div>
            <div class="kicker">Movie-night workspace</div>
            <div class="page-title">Watch Along</div>
            <div class="subtle">Everything stays on one screen. No timer. No forced order. Capture it and keep watching.</div>
          </div>
            <div class="watch-save-state"><div data-watch-save-state role="status">${esc(window.clProductionSync?.status('watch_along',movie.id)==='saved'?'Notes saved to shared workspace':window.clProductionSync?.status('watch_along',movie.id)==='conflict'?'Another device changed these notes. Your edits are held on this device; copy them before refreshing.':window.clProductionSync?.status('watch_along',movie.id)==='retry'?'Saved on this device — shared retry needed':'Saving notes to shared workspace…')}</div><div data-watch-trait-sync role="status">${esc(window.clMovieTraits?.status(movie.id).text||'Traits saved to shared workspace')}</div><button type="button" class="secondary" data-watch-trait-retry ${window.clMovieTraits?.status(movie.id).error?'':'hidden'} onclick="clMovieTraits.retry('${esc(movie.id)}')">Retry trait save</button><button type="button" class="secondary" onclick="clProductionSync.retry('watch_along','${esc(movie.id)}')">Retry note sync</button></div>
        </div>

        <div class="watch-movie-bar">
          <label>
            <span class="kicker">Watching</span>
            <select class="search watch-movie-select" onchange="watchAlongChangeMovie(this.value)">${movieOptions}</select>
          </label>
          <div class="watch-movie-meta">
            <strong>${esc(movie.title)}</strong>
            <span>${esc([movie.network, movie.season, movie.holiday].filter(Boolean).join(' · ') || 'Saved movie')}</span>
          </div>
          <button class="secondary watch-clear-button" type="button" onclick="watchAlongClearDraft()">Clear this draft</button>
        </div>

        <div class="watch-quick-capture">
          <input id="watchQuickNote" class="search" placeholder="Quick thought — type it, hit Enter, keep watching…" onkeydown="watchAlongQuickKey(event)">
          <button class="primary" type="button" onclick="watchAlongQuickAdd()">+ Add to my notes</button>
        </div>
      </section>

      <nav class="watch-jump-links" aria-label="Watch Along sections"><a href="#watchTraitsPanel">Traits</a><a href="#watchLyricsPanel">Grit Lyrics</a><a href="#watchNotesPanel">Notes</a><a href="#watchRundownPanel">Rundown</a></nav>
      <section class="section watch-desk-grid">
        <div id="watchTraitsPanel" tabindex="-1" class="card card-pad watch-traits-panel">
          <div class="watch-panel-head">
            <div>
              <div class="kicker">Cheese Traits</div>
              <h2>Tap what happens</h2>
            </div>
            <span class="pill" data-watch-trait-count>${selectedCount} checked</span>
          </div>
          <div class="watch-trait-tools">
            <strong class="pill" data-watch-grating aria-live="polite" style="grid-column:1/-1">Cheese Grating: ${watchGratingSnapshot(draft).total} points</strong>
            <button class="primary" type="button" style="grid-column:1/-1;min-height:44px;white-space:normal" onclick="watchAlongCreateGratingMeme()">Create Cheese Grating Meme in ChatGPT</button>
            <div id="watchGratingMemeStatus" class="subtle" role="status" style="grid-column:1/-1"></div>
            <input class="search" aria-label="Search tropes" placeholder="Search tropes…" value="${esc(watchTraitQuery==='__selected__'?'':watchTraitQuery)}" oninput="watchAlongSearchTraits(this.value)">
            <button class="secondary" type="button" onclick="watchAlongShowSelected()">Show checked</button>
            <button class="secondary" type="button" onclick="watchAlongShowAll()">Show all</button>
            <div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px">
              <select id="watchTraitCategory" class="search" aria-label="Filter tropes by category" onchange="watchAlongFilterCategory(this.value)"><option value="">All categories</option>${(typeof CL_TROPE_CATEGORIES!=='undefined'?CL_TROPE_CATEGORIES:[...new Set((state.traits||[]).filter(t=>t.is_active).map(t=>t.category))]).map(cat=>`<option value="${esc(cat)}" ${watchTraitCategory===cat?'selected':''}>${esc(cat)}</option>`).join('')}</select>
              <button class="primary" type="button" onclick="addTrait()">+ Add trope</button>
            </div>
          </div>
          <div id="watchTraitBody" data-movie-id="${esc(movie.id)}" class="watch-trait-body">${traitGridHtml(movie, draft)}</div>
          ${watchGratingSummaryHtml(draft,'traits')}
        </div>

        <div class="watch-writing-stack">
          ${window.clRecordingDesk?.watchPanel(movie)||''}
          ${watchGritLyricsHtml(movie)}
          <div id="watchNotesPanel" tabindex="-1" class="card card-pad watch-writing-card">
            <div class="watch-panel-head"><div><div class="kicker">Watch Notes</div><h2>Stuff we noticed</h2></div></div>
            <textarea class="watch-textarea watch-notes" aria-label="Watch notes" placeholder="The marina has no boat stuff. Just croissants and a cappuccino machine…" oninput="watchAlongSaveText('notes', this.value)">${esc(draft.notes)}</textarea>
          </div>

          <div id="watchRundownPanel" tabindex="-1" class="card card-pad watch-writing-card">
            <div class="watch-panel-head"><div><div class="kicker">Recording prep</div><h2>Episode Rundown</h2></div></div>
            <div class="subtle">A condensed guide using your existing talk order and Watch Notes.</div>
            <div class="watch-outline-tools">
              <button class="primary" type="button" onclick="watchAlongSaveRundown(document.getElementById('watchRundownPreview').value)">Save to Recording</button>
              <button class="secondary" type="button" onclick="watchAlongGenerateRundown()">Rebuild from notes</button>
              <button class="secondary" type="button" onclick="watchAlongCopyRundown()">Copy to Samsung Notes</button>
              <button class="secondary" type="button" onclick="watchAlongShareRundown()">Share rundown</button>
            </div>
            <textarea id="watchRundownPreview" class="watch-rundown-preview" aria-label="Editable episode rundown" oninput="watchAlongSaveRundown(this.value)">${esc(currentRundownText(movie,draft))}</textarea>
            <div class="subtle" role="status" id="watchRundownStatus">Edits save automatically to Recording. Use Save to Recording to keep the current version even if you haven’t edited it.</div>
            ${watchGratingSummaryHtml(draft,'rundown')}
          </div>
        </div>
      </section>
    `;
  }

  function patchTabs() {
    if (typeof tabs !== 'function') return;
    const originalTabs = tabs;
    tabs = function(...args) {
      const html = originalTabs.apply(this, args);
      if (html.includes("go('watchalong')")) return html;
      const active = currentTab === 'watchalong' ? 'active' : '';
      const button = `<button class="${active}" onclick="go('watchalong')"><span class="tab-icon">👀</span>Watch Along</button>`;
      return html.replace('</nav>', `${button}</nav>`);
    };
    window.tabs = tabs;
  }

  function patchRender() {
    if (typeof render !== 'function') return;
    const originalRender = render;
    render = function(...args) {
      if (currentTab !== 'watchalong') return originalRender.apply(this, args);
      if (!session) return authScreen();
      if (!workspace) return onboardingScreen();
      shell(`<div class="app-shell">${topbar()}${watchAlongPage()}</div>${tabs()}${modal()}`);
    };
    window.render = render;
  }

  window.watchAlongChangeMovie = function(id) {
    setWatchMovieId(id);
    watchTraitQuery = '';
    watchTraitCategory = '';
    render();
    window.scrollTo({top:0, behavior:'instant'});
  };

  window.watchAlongToggleTrait = function(id, button) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const set = new Set(draft.traitIds || []);
    const wasSelected = set.has(id);
    if (wasSelected) set.delete(id); else set.add(id);
    draft.traitIds = [...set];
    if (wasSelected) {
      draft.outlineItems = watchOutlineItems(draft).filter(item => !(item.type === 'trait' && item.traitId === id));
    }
    putDraft(draft);

    // Immediate shared state update, followed by a targeted database write.
    if(window.clMovieTraits) void window.clMovieTraits.set(movie.id,id,!wasSelected);

    if (button) {
      const on = set.has(id);
      button.classList.toggle('is-selected', on);
      const check = button.querySelector('.watch-trait-check');
      if (check) check.textContent = on ? '✓' : '○';
    }
    const count = document.querySelector('[data-watch-trait-count]');
    if (count) count.textContent = `${draft.traitIds.length} checked`;
    const body = document.getElementById('watchTraitBody');
    if (body && watchTraitQuery === '__selected__') body.innerHTML = watchAlongOrderedSelectedHtml(movie, draft);
    refreshWatchOutline(movie, draft);
    watchAlongGenerateRundown(true);
  };

  window.watchAlongRefreshSharedTraits = function(movieId){
    const movie=watchMovie();if(!movie||movie.id!==movieId)return;
    const draft=getDraft(movie),{traits,total}=watchGratingSnapshot(draft);
    for(const el of document.querySelectorAll?.('[data-watch-grating]')||[]) el.textContent=`Cheese Grating: ${total} points`;
    for(const el of document.querySelectorAll?.('[data-watch-grating-value]')||[]) el.textContent=String(total);
    for(const el of document.querySelectorAll?.('[data-watch-grating-count]')||[]) el.textContent=`${traits.length} trope${traits.length===1?'':'s'} checked`;
    const count=document.querySelector('[data-watch-trait-count]');if(count)count.textContent=`${draft.traitIds.length} checked`;
    const body=document.getElementById('watchTraitBody');
    if(body)body.innerHTML=watchTraitQuery==='__selected__'?watchAlongOrderedSelectedHtml(movie,draft):traitGridHtml(movie,draft);
    const status=window.clMovieTraits?.status(movieId);
    const label=document.querySelector('[data-watch-trait-sync]');if(label&&status)label.textContent=status.text;
    const retry=document.querySelector('[data-watch-trait-retry]');if(retry)retry.hidden=!status?.error;
    refreshWatchOutline(movie,draft);
    const preview=document.getElementById('watchRundownPreview');
    if(preview&&document.activeElement!==preview&&!draft.rundownManual&&!String(draft.rundownText||'').trim()){
      preview.value=watchRundownText(movie,draft);
    }
  };

  window.watchAlongSaveText = function(field, value) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!draft || !['notes','rules'].includes(field)) return;
    draft[field] = value;
    putDraft(draft);
    watchAlongGenerateRundown(true);
  };

  window.watchAlongQuickAdd = function() {
    const input = document.getElementById('watchQuickNote');
    const text = input?.value.trim();
    if (!text) return;
    const movie = watchMovie();
    if (!movie || !window.clRecordingDesk?.watchAddQuickNote(movie.id,text)) {
      alert('Could not save to your recording notes. Your note is still in the input.');
      return;
    }
    input.value = '';
    input.focus();
  };

  window.watchAlongQuickKey = function(event) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    watchAlongQuickAdd();
  };

  window.watchAlongFilterCategory = function(value) {
    watchTraitCategory=value||'';
    if(watchTraitQuery==='__selected__')watchTraitQuery='';
    const movie=watchMovie(), draft=getDraft(movie);
    const body=document.getElementById('watchTraitBody');
    if(body&&movie&&draft)body.innerHTML=traitGridHtml(movie,draft);
  };

  window.watchAlongSearchTraits = function(value) {
    watchTraitQuery = value || '';
    const movie = watchMovie();
    const draft = getDraft(movie);
    const body = document.getElementById('watchTraitBody');
    if (body && movie && draft) body.innerHTML = traitGridHtml(movie, draft);
  };

  function watchAlongOrderedSelectedHtml(movie, draft) {
    const byId = new Map((state.traits || []).map(t => [t.id, t]));
    const ordered = (draft?.traitIds || []).map(id => byId.get(id)).filter(Boolean);
    const confirmed = new Set(movie?.selectedTraitIds || []);
    if (!ordered.length) return '<div class="empty watch-empty">Nothing checked yet.</div>';

    return '<section class="watch-trait-group">'
      +'<div class="watch-trait-group-head"><strong>Talk order</strong><span>'+ordered.length+' checked</span></div>'
      +'<div style="display:grid;gap:8px">'
      +ordered.map((t,index) => {
        const upDisabled=index===0?'disabled':'';
        const downDisabled=index===ordered.length-1?'disabled':'';
        return '<div class="watch-trait is-selected '+(confirmed.has(t.id)?'was-confirmed':'')+'" style="display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:center">'
          +'<strong style="text-align:center">'+(index+1)+'</strong>'
          +'<button type="button" style="border:0;background:transparent;color:inherit;text-align:left;padding:0;min-width:0" onclick="watchAlongToggleTrait(\''+esc(t.id)+'\',this)">'
            +'<span class="watch-trait-name">'+esc(t.name)+'</span> '
            +'<span class="watch-trait-points">+'+Number(t.points||0)+'</span>'
            +'<span class="subtle" style="display:block">'+esc(t.category||'Other')+'</span>'
          +'</button>'
          +'<span style="display:flex;gap:4px">'
            +'<button type="button" class="secondary" '+upDisabled+' aria-label="Move '+esc(t.name)+' up" onclick="watchAlongMoveTrait(\''+esc(t.id)+'\',-1)">↑</button>'
            +'<button type="button" class="secondary" '+downDisabled+' aria-label="Move '+esc(t.name)+' down" onclick="watchAlongMoveTrait(\''+esc(t.id)+'\',1)">↓</button>'
          +'</span>'
        +'</div>';
      }).join('')
      +'</div>'
      +'<div class="subtle" style="margin-top:10px">This is the order you plan to talk about these traits on mic. It autosaves for this movie.</div>'
      +'</section>';
  }

  window.watchAlongShowSelected = function() {
    watchTraitQuery = '__selected__';
    watchTraitCategory = '';
    const category=document.getElementById('watchTraitCategory');
    if(category)category.value='';
    const search=document.querySelector('.watch-trait-tools input.search');
    if(search)search.value='';
    const movie = watchMovie();
    const draft = getDraft(movie);
    const body = document.getElementById('watchTraitBody');
    if (!body || !movie || !draft) return;
    body.innerHTML = watchAlongOrderedSelectedHtml(movie, draft);
  };

  window.watchAlongMoveTrait = function(id, direction) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const order=[...(draft.traitIds || [])];
    const from=order.indexOf(id);
    if(from<0) return;
    const to=from+Number(direction||0);
    if(to<0 || to>=order.length) return;
    [order[from],order[to]]=[order[to],order[from]];
    draft.traitIds=order;
    putDraft(draft);
    const body=document.getElementById('watchTraitBody');
    if(body && watchTraitQuery==='__selected__') body.innerHTML=watchAlongOrderedSelectedHtml(movie,draft);
    watchAlongGenerateRundown(true);
  };

  window.watchAlongAddCheckedTraitsToOutline = function() {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const items = watchOutlineItems(draft);
    const existing = new Set(items.filter(i => i.type === 'trait').map(i => i.traitId));
    for (const traitId of (draft.traitIds || [])) {
      if (existing.has(traitId)) continue;
      items.push({id:'trait:'+traitId,type:'trait',traitId});
      existing.add(traitId);
    }
    draft.outlineItems = items;
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongAddWatchNotesToOutline = function() {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const notes = String(draft.notes || '')
      .split(/\n+/)
      .map(line => line.replace(/^\s*[•*-]\s*/, '').trim())
      .filter(Boolean);
    if (!notes.length) return alert('There are no Watch Notes to add yet.');
    const items = watchOutlineItems(draft);
    const existingNotes = new Set(items.filter(i => i.type === 'note').map(i => String(i.text || '').trim().toLowerCase()));
    for (const note of notes) {
      const key = note.toLowerCase();
      if (existingNotes.has(key)) continue;
      items.push({id:watchOutlineItemId('note'),type:'note',text:note});
      existingNotes.add(key);
    }
    draft.outlineItems = items;
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongAddOutlineNote = function() {
    const movie = watchMovie();
    const draft = getDraft(movie);
    const input = document.getElementById('watchOutlineNoteInput');
    const note = input?.value.trim();
    if (!movie || !draft || !note) return;
    draft.outlineItems = [...watchOutlineItems(draft), {id:watchOutlineItemId('note'),type:'note',text:note}];
    putDraft(draft);
    if (input) { input.value=''; input.focus(); }
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongOutlineNoteKey = function(event) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    watchAlongAddOutlineNote();
  };

  window.watchAlongEditOutlineNote = function(id) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const items = [...watchOutlineItems(draft)];
    const item = items.find(i => i.id === id);
    if (!item || item.type !== 'note') return;
    const next = prompt('Edit talking point:', item.text || '');
    if (next === null) return;
    const text = next.trim();
    if (!text) {
      draft.outlineItems = items.filter(i => i.id !== id);
    } else {
      item.text = text;
      draft.outlineItems = items;
    }
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongRemoveOutlineItem = function(id) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    draft.outlineItems = watchOutlineItems(draft).filter(i => i.id !== id);
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongMoveOutlineItem = function(id, direction) {
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const items = [...watchOutlineItems(draft)];
    const from = items.findIndex(i => i.id === id);
    if (from < 0) return;
    const to = from + Number(direction || 0);
    if (to < 0 || to >= items.length) return;
    [items[from],items[to]] = [items[to],items[from]];
    draft.outlineItems = items;
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  let watchOutlineDragId = null;

  window.watchAlongOutlineDragStart = function(event, id) {
    watchOutlineDragId = id;
    event.currentTarget?.classList.add('is-dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
    }
  };

  window.watchAlongOutlineDragEnd = function(event) {
    watchOutlineDragId = null;
    event.currentTarget?.classList.remove('is-dragging');
  };

  window.watchAlongOutlineDragOver = function(event) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  };

  window.watchAlongOutlineDrop = function(event, targetId) {
    event.preventDefault();
    const movie = watchMovie();
    const draft = getDraft(movie);
    if (!movie || !draft) return;
    const sourceId = event.dataTransfer?.getData('text/plain') || watchOutlineDragId;
    watchOutlineDragId = null;
    if (!sourceId || sourceId === targetId) return;
    const items = [...watchOutlineItems(draft)];
    const from = items.findIndex(i => i.id === sourceId);
    const to = items.findIndex(i => i.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = items.splice(from,1);
    items.splice(to,0,moved);
    draft.outlineItems = items;
    putDraft(draft);
    refreshWatchOutline(movie, draft);
  };

  window.watchAlongShowAll = function() {
    watchTraitQuery = '';
    watchTraitCategory = '';
    const category=document.getElementById('watchTraitCategory');
    if(category)category.value='';
    const search = document.querySelector('.watch-trait-tools input.search');
    if (search) search.value = '';
    const movie = watchMovie();
    const draft = getDraft(movie);
    const body = document.getElementById('watchTraitBody');
    if (body && movie && draft) body.innerHTML = traitGridHtml(movie, draft);
  };

  window.watchAlongClearDraft = function() {
    const movie = watchMovie();
    if (!movie) return;
    if (!confirm(`Clear the Watch Along notes and talk order for “${movie.title}”? Shared trait selections and the Cheese Grating will be kept.`)) return;
    localStorage.removeItem(draftKey(movie.id));
    putDraft(defaultDraft(movie));
    watchTraitQuery = '';
    watchTraitCategory = '';
    render();
  };

  patchTabs();
  patchRender();
})();

