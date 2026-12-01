// Original, movie-specific songwriting. No canned lyric fallback.
(() => {
 const drafts=new Map();let enginePromise;
 const engine=()=>enginePromise||(enginePromise=import('./supabase/functions/grit-lyrics/engine.mjs?v=3'));
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const wid=()=>typeof workspace!=='undefined'&&workspace?.id||'local';
 const storageKey=()=> 'cheeseLouise:grit:v2:'+wid();
 let warned=false;
 function read(){try{const x=JSON.parse(localStorage.getItem(storageKey())||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
 function persist(){const data=read();data.drafts={...(data.drafts||{})};for(const [key,entry]of drafts)if(key.startsWith(wid()+':'))data.drafts[key]={...entry,busy:false,status:''};try{localStorage.setItem(storageKey(),JSON.stringify(data))}catch{if(!warned){warned=true;alert('HQ could not save this song on this device. Copy your lyrics before closing.')}}}
 function movieFor(kind,id){
  if(kind==='saved')return (state.movies||[]).find(m=>String(m.id)===String(id));
  return [...(state.discoveryResults||[]),...(state.romantiverseSearchResults||[])].find(m=>String(m.tmdb_id)===String(id));
 }
 function meta(m){try{return typeof m.source_metadata==='string'?JSON.parse(m.source_metadata):m.source_metadata||{}}catch{return {}}}
 function keyFor(kind,id){const m=movieFor(kind,id),md=m?meta(m):{};const tmdb=m?.tmdb_id||md.tmdb_id;return wid()+':'+(tmdb?'tmdb:'+tmdb+':'+(m.tmdb_type||md.tmdb_type||'movie'):kind+':'+id)}
 function get(kind,id){const key=keyFor(kind,id);if(!drafts.has(key)){const old=read().drafts?.[key];drafts.set(key,{lyrics:'',details:'',take:0,...old,busy:false,status:''})}return drafts.get(key)}
 function movieMaterial(kind,id){
  const m=movieFor(kind,id),md=meta(m);let watch={};try{watch=JSON.parse(localStorage.getItem('cheeseLouise:watchAlong:'+wid()+':draft:'+m.id)||'{}')}catch{}
  if(kind==='saved')watch=window.clWatchDrafts?.get(m.id)||watch;
  const selected=kind==='saved'?(m.selectedTraits||[]).map(t=>t.name):[];
  const traits=selected.length?selected:kind==='saved'?(state.traits||[]).filter(t=>(m.selectedTraitIds||[]).includes(t.id)).map(t=>t.name):[];
  const outline=(watch.outlineItems||[]).map(x=>x.type==='trait'?(state.traits||[]).find(t=>t.id===x.traitId)?.name:x.text).filter(Boolean);
  const comments=(m.comments||[]).map(c=>c.body||c.text).filter(Boolean);
  return {title:m.title,year:m.year||String(m.premiere_date||m.release_date||md.release_date||'').slice(0,4),summary:m.summary||md.overview||'',network:m.network,
   tmdb_id:m.tmdb_id||md.tmdb_id,tmdb_type:m.tmdb_type||md.tmdb_type||'movie',characters:(m.cast||md.cast||[]).filter(x=>x&&typeof x==='object').map(x=>({name:x.character,actor:x.name})),
   traits,notes:[m.notes,...comments].filter(Boolean).join('\n'),watch_notes:[watch.notes,...outline].filter(Boolean).join('\n')};
 }
 function history(){return Array.isArray(read().history)?read().history:[]}
 function remember(kind,id,lyrics){if(!lyrics.trim()||history().some(x=>x.lyrics===lyrics.slice(0,12000)))return;const data=read();data.history=[...(Array.isArray(data.history)?data.history:[]),{movie:movieFor(kind,id)?.title,lyrics:lyrics.slice(0,12000)}].slice(-12);try{localStorage.setItem(storageKey(),JSON.stringify(data))}catch{}}
 function args(kind,id){const entry=get(kind,id);return {workspace_id:wid(),movie:movieMaterial(kind,id),details:entry.details,research:entry.research||null,history:[...history(),...(entry.lyrics?[{lyrics:entry.lyrics}]:[])].slice(-12),take:entry.take,web_research:false}}
 async function invoke(body){const {data,error}=await db.functions.invoke('grit-lyrics',{body});if(error){let message;try{message=(await error.context?.json())?.error}catch{}throw Error(message||'Songwriting could not connect. Your draft is safe. Use Copy songwriting brief to continue in ChatGPT.')}if(data?.error)throw Error(data.error);return data}
 function links(sources){return (sources||[]).filter(s=>{try{return new URL(s.url).protocol==='https:'}catch{return false}}).map(s=>'<a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.title||'Movie source')+' ↗</a>').join(' · ')}
 function panel(kind,id){
  const entry=get(kind,id),key=keyFor(kind,id),call=fn=>fn+'('+JSON.stringify(kind)+','+JSON.stringify(String(id))+')';
  const button=(label,fn,primary=false)=>'<button type="button" class="'+(primary?'primary':'secondary')+'" '+(entry.busy?'disabled':'')+' onclick="'+e(call(fn))+'">'+label+'</button>';
  const material=movieMaterial(kind,id), research=entry.research||{};const show=(title,value)=>value?'<p><strong>'+e(title)+'</strong></p><p style="white-space:pre-wrap">'+e(value)+'</p>':'';const cast=[...(material.characters||[]),...(research.characters||[])].map(c=>[c.name,c.actor].filter(Boolean).join(' — '));
  return '<div class="cl-grit-panel" aria-busy="'+!!entry.busy+'"><div class="cl-grit-panel-head"><div><div class="kicker">Grit Whimsy &amp; the Post-Podcast Players</div><h3>Movie songwriting</h3></div><div class="cl-grit-actions">'+button('Copy ChatGPT songwriting brief','clCopyGritBrief',true)+button('Copy story material','clCopyGritMaterial')+'</div></div>'+
   '<p class="subtle">No AI API credits. HQ gathers existing movie material; write in ChatGPT and paste your finished lyrics below. Nothing is automatically generated or sent to AI.</p>'+
   '<details open><summary>Movie material — song foundations</summary>'+show('Synopsis',material.summary||'No synopsis saved yet.')+show('Characters and cast',[...new Set(cast)].join('\n'))+show('Movie notes and comments',material.notes)+show('Watch Along notes',material.watch_notes)+show('Confirmed tropes',(material.traits||[]).join(', '))+'</details>'+
   '<label>More story details or a new angle<textarea class="cl-grit-details" maxlength="12000" '+(entry.busy?'disabled':'')+' oninput="'+e(call('clGritDetails').replace(/\)$/,',this.value)'))+'" placeholder="Add specific scenes, character names, a longer synopsis, or observations. Viewer comments are opinions, not confirmed plot.">'+e(entry.details)+'</textarea></label>'+
   '<div class="cl-grit-actions">'+button('Fetch TMDB movie details (no AI)','clResearchGrit')+'<a href="https://www.google.com/search?q='+encodeURIComponent([material.title,material.year,material.network,'plot synopsis characters'].filter(Boolean).join(' '))+'" target="_blank" rel="noopener noreferrer">Look up movie sources ↗</a><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT ↗</a></div>'+
   '<p role="status" aria-live="polite">'+e(entry.status||entry.error||'')+'</p>'+
   (entry.songTitle?'<h4>'+e(entry.songTitle)+'</h4><p class="subtle">'+e(entry.angle||'')+'</p>':'')+
   '<textarea aria-label="Editable Grit song lyrics" class="cl-grit-lyrics" '+(entry.busy?'readonly ':'')+' data-grit-key="'+e(key)+'" oninput="'+e(call('clUpdateGritLyrics').replace(/\)$/,',this.value)'))+'" placeholder="Paste finished lyrics from ChatGPT here, or write them yourself.">'+e(entry.lyrics)+'</textarea>'+
   '<div class="cl-grit-actions">'+button('Copy lyrics','clCopyGritLyrics')+'</div>'+
   (entry.storyDetails?.length?'<details><summary>Story details used</summary><ul>'+entry.storyDetails.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul></details>':'')+
   (entry.research?'<details class="cl-grit-research"><summary>Movie research and sources</summary><p>'+e(entry.research.overview||'')+'</p><p style="white-space:pre-wrap">'+e(entry.research.web_summary||'')+'</p><p class="subtle">Public reviews are opinions, not verified plot. Previously saved research may include older AI-assisted summaries.</p><div>'+links(entry.research.sources)+'</div><p class="subtle">'+e((entry.research.warnings||[]).join(' '))+'</p><p class="subtle">Movie data: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></details>':'')+'</div>';
 }
 function refresh(kind,id){
  const key=keyFor(kind,id),entry=get(kind,id),host=document.getElementById('clGritLyricsPanel');
  const focusedEditor=host?.contains(document.activeElement)&&document.activeElement.matches?.('.cl-grit-details,.cl-grit-lyrics');
  if(host&&host.dataset.gritKey===key&&!focusedEditor)host.innerHTML=panel(kind,id);
  document.querySelectorAll('[data-watch-grit-key]').forEach(el=>{
   if(el.dataset.watchGritKey!==key)return;
   if(el.hasAttribute('data-watch-grit-display'))el.textContent=entry.lyrics||'No lyrics have been written for this movie yet.';
   if(el.hasAttribute('data-watch-grit-title'))el.textContent=entry.songTitle||movieFor(kind,id)?.title||'Grit Whimsy song';
   if(el.hasAttribute('data-watch-grit-status'))el.textContent=entry.status||entry.error||(entry.lyrics?'Lyrics saved on this device.':'');
   if(el.hasAttribute('data-watch-grit-action'))el.textContent=entry.lyrics?'Edit lyrics / songwriting brief':'Prepare songwriting brief';
   if(el.hasAttribute('data-watch-grit-notes'))el.textContent=entry.details||'';
   if(el.hasAttribute('data-watch-grit-research'))el.textContent=entry.research?.web_summary||entry.research?.overview||'';
   if(el.hasAttribute('data-watch-grit-sources'))el.innerHTML=links(entry.research?.sources);
   if(el.hasAttribute('data-watch-grit-story'))el.innerHTML=(entry.storyDetails||[]).map(x=>'<li>'+e(x)+'</li>').join('');
   if(el.hasAttribute('data-watch-grit-context'))el.hidden=!(String(entry.details||'').trim()||String(entry.research?.web_summary||entry.research?.overview||'').trim()||(entry.storyDetails||[]).length);
   if(el.hasAttribute('data-watch-grit-notes-wrap'))el.hidden=!String(entry.details||'').trim();
   if(el.hasAttribute('data-watch-grit-research-wrap'))el.hidden=!String(entry.research?.web_summary||entry.research?.overview||'').trim();
   if(el.hasAttribute('data-watch-grit-story-wrap'))el.hidden=!(entry.storyDetails||[]).length;
  });
 }
 function mount(kind,id){const host=document.getElementById('clGritLyricsPanel');if(host){host.dataset.gritKey=keyFor(kind,id);host.innerHTML=panel(kind,id)}}
 window.clGritLyricsData=(kind,id)=>{
  if(!movieFor(kind,id))return null;
  const entry=get(kind,id);
  return {key:keyFor(kind,id),lyrics:String(entry.lyrics||''),songTitle:String(entry.songTitle||''),status:String(entry.status||entry.error||''),details:String(entry.details||''),researchSummary:String(entry.research?.web_summary||entry.research?.overview||''),sources:Array.isArray(entry.research?.sources)?entry.research.sources:[],storyDetails:Array.isArray(entry.storyDetails)?entry.storyDetails:[]};
 };
 window.clGritDetails=(kind,id,text)=>{get(kind,id).details=String(text).slice(0,12000);persist();refresh(kind,id)};
 window.clUpdateGritLyrics=(kind,id,value)=>{const entry=get(kind,id);entry.lyrics=String(value).slice(0,12000);entry.edited=true;persist()};
 window.clOpenGritLyrics=(kind,id)=>{
  if(!movieFor(kind,id))return;mount(kind,id);document.querySelector('.cl-grit-panel')?.scrollIntoView({behavior:'smooth',block:'nearest'});
 };
 window.clResearchGrit=async(kind,id)=>{
  const entry=get(kind,id);if(entry.busy)return;entry.busy=true;entry.error='';entry.status='Fetching TMDB movie details…';refresh(kind,id);
  try{const m=movieMaterial(kind,id);const data=await invoke({workspace_id:wid(),action:'research',web_research:false,movie:{title:m.title,year:m.year,tmdb_id:m.tmdb_id,tmdb_type:m.tmdb_type}});entry.research=data.research;entry.status='Movie details ready. Copy story material or songwriting brief.'}
  catch(error){entry.error=error.message;entry.status=''}finally{entry.busy=false;persist();refresh(kind,id)}
 };
 async function copy(text){try{await navigator.clipboard.writeText(text)}catch{const temp=document.createElement('textarea');temp.value=text;temp.style.position='fixed';document.body.appendChild(temp);temp.select();const ok=document.execCommand('copy');temp.remove();if(!ok)throw Error('Could not copy. Select and copy the text manually.')}}
 window.clCopyGritLyrics=async(kind,id)=>{const entry=get(kind,id);if(!entry.lyrics)return;try{await copy(entry.lyrics);remember(kind,id,entry.lyrics);entry.error='';entry.status='Lyrics copied.'}catch(error){entry.error=error.message;entry.status=''}refresh(kind,id)};
 window.clCopyGritBrief=async(kind,id)=>{const entry=get(kind,id);try{const module=await engine();await copy(module.buildChatGPTBrief(args(kind,id)));entry.error='';entry.status='Songwriting brief copied. Paste into ChatGPT.'}catch(error){entry.error=error.message;entry.status=''}refresh(kind,id)};
 window.clCopyGritMaterial=async(kind,id)=>{const entry=get(kind,id);try{const module=await engine();await copy(module.buildStoryPacket(args(kind,id)));entry.error='';entry.status='Story material copied.'}catch(error){entry.error=error.message;entry.status=''}refresh(kind,id)};
  function injectGrit(html,kind,id){
    if(!html || html.includes('clOpenGritLyrics(')) return html;
    const button='<button class="secondary cl-grit-button" type="button" onclick="clOpenGritLyrics(\''+e(kind)+'\',\''+e(id)+'\')">🎸 Grit Lyrics</button>';
    html=html.replace('<div class="kicker">Full synopsis</div>','<div class="cl-synopsis-head"><div class="kicker">Full synopsis</div>'+button+'</div>');
    html=html.replace('</p>\n    </section>','</p><div id="clGritLyricsPanel" data-grit-key="'+e(keyFor(kind,id))+'">'+(drafts.has(keyFor(kind,id))?panel(kind,id):'')+'</div>\n    </section>');
    return html;
  }

  if(typeof clSavedMovieDetailModal==='function'){
    const originalSaved=clSavedMovieDetailModal;
    clSavedMovieDetailModal=function(){
      const id=selectedMovie;
      return injectGrit(originalSaved(), 'saved', id);
    };
  }

  if(typeof clDiscoveryMovieDetailModal==='function'){
    const originalDiscovery=clDiscoveryMovieDetailModal;
    clDiscoveryMovieDetailModal=function(){
      const id=clDiscoveryMovieDetailId;
      return injectGrit(originalDiscovery(), 'discovery', id);
    };
  }

  (function injectGritStyles(){
    if(document.getElementById('clGritLyricsStyles')) return;
    const style=document.createElement('style');
    style.id='clGritLyricsStyles';
    style.textContent=`
      .cl-synopsis-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
      .cl-grit-button{white-space:nowrap}
      .cl-grit-panel{margin-top:14px;padding:14px;border:1px solid rgba(244,200,75,.35);border-radius:14px;background:rgba(244,200,75,.05)}
      .cl-grit-panel-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
      .cl-grit-panel-head h3{margin:4px 0 0}
      .cl-grit-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
      .cl-grit-details{display:block;width:100%;min-height:100px;margin:8px 0;padding:10px;background:var(--panel2,#20232c);color:inherit;border:1px solid #666;border-radius:8px;font:inherit}.cl-grit-research-option{display:flex;gap:8px;align-items:center;margin-top:12px}.cl-grit-research-option input{width:auto}.cl-grit-research a{overflow-wrap:anywhere}.cl-grit-actions button{min-height:44px}.cl-grit-lyrics{width:100%;min-height:330px;margin-top:12px;resize:vertical;line-height:1.5;font:inherit;border-radius:12px;padding:12px 13px;background:var(--panel2,#20232c);color:inherit;border:1px solid rgba(255,255,255,.12);outline:none}
      .cl-grit-lyrics:focus{border-color:rgba(244,200,75,.72);box-shadow:0 0 0 3px rgba(244,200,75,.12)}
      @media(max-width:680px){
        .cl-synopsis-head,.cl-grit-panel-head{align-items:stretch;display:grid}
        .cl-grit-actions{justify-content:flex-start}
        .cl-grit-lyrics{min-height:360px}
      }
    `;
    document.head.appendChild(style);
  })();
})();

