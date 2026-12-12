(() => {
  const drafts = [
    ['description', 'Episode description', 5],
    ['launch', 'Instagram / Facebook caption', 5],
    ['teaser', 'Short teaser caption', 3]
  ];
  const tasks = [
    ['audio', 'Upload and schedule the episode'],
    ['links', 'Verify the episode, cocktail, and Bingo links'],
    ['clip', 'Choose and export a promo clip'],
    ['posts', 'Schedule or publish the social posts'],
    ['site', 'Update the Cheese Louise website']
  ];
  let selectedId;
  const fallback = new Map();
  const keyFor = id => 'cheeseLouise:marketing:v1:' + workspace.id + ':' + id;

  function read(id) {
    const key = keyFor(id);
    if (fallback.has(key)) return fallback.get(key);
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  }

  function save(id, data) {
    const key = keyFor(id);
    let message = 'Saved in this browser.';
    try {
      localStorage.setItem(key, JSON.stringify(data));
      fallback.delete(key);
    } catch {
      fallback.set(key, data);
      message = 'Browser storage is unavailable. Changes will be lost when HQ reloads.';
    }
    document.getElementById('marketing-status').textContent = message;
  }

  function starterCopy(episode, movie) {
    const topic = movie ? 'Nick and Jenny watch ' + movie.title + '. ' : '';
    const drink = episode.cocktail ? ' This week’s Cheesy Concoction is ' + episode.cocktail + '.' : '';
    return {
      description: topic + 'Join Nick and Jenny on Cheese Louise for a made-for-TV romance, a themed cocktail, and a round of Romantiverse Bingo.' + drink,
      launch: 'This week on Cheese Louise: ' + episode.title + '. ' + topic + 'Mix a drink and play along with Romantiverse Bingo.' + drink + '\n\nhttps://cheeselouisepod.com',
      teaser: 'What would you put on the Bingo card for ' + (movie?.title || 'this week’s movie') + '?'
    };
  }


  const memePresets = {
    8: ['Small businesses do not require customers.', 'The sign says OPEN. The till says ON THE HOUSE.', 'cafe'],
    10: ['A community festival can resolve any crisis.', 'The bank said no. The gingerbread committee said yes.', 'fair'],
    14: ['Misunderstandings must not be resolved immediately.', 'One text could fix this. Unfortunately, there are 23 minutes left.', 'window'],
    0: ['', '', 'cafe']
  };
  const memeThemes = {cafe:['#391f30','#692e44','#a96260'],fair:['#203235','#375658','#65918a'],window:['#292344','#514666','#877092']};
  let memeDraft = null;
  const memeKey = () => 'cheeseLouise:meme:v1:' + workspace.id;
  function memeData() {
    if (memeDraft) return memeDraft;
    try { const d=JSON.parse(localStorage.getItem(memeKey())); if(d && Object.hasOwn(memePresets,d.preset) && Object.hasOwn(memeThemes,d.art)) return memeDraft=d; } catch {}
    return memeDraft={preset:'8',number:'8',title:memePresets[8][0],line:memePresets[8][1],art:'cafe'};
  }
  function memePanel() {
    const d=memeData();
    requestAnimationFrame(drawMeme);
    return '<section class="section card card-pad" id="hq-meme-maker" aria-labelledby="hq-meme-title">'+
      '<h2 id="hq-meme-title">Create a Meme</h2><p>Choose a ready-to-post rule. No editing required.</p>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;align-items:start">'+
      '<div><canvas id="hq-meme-canvas" width="1080" height="1350" aria-label="Live text meme preview" style="display:block;width:100%;height:auto;max-width:420px;margin:auto;border-radius:8px"></canvas></div>'+
      '<div style="display:grid;gap:10px">'+
      '<label for="hq-meme-preset">Choose a post</label><select id="hq-meme-preset" onchange="clMarketing.memePreset(this.value)">'+
      [['8','Rule 8 — Small businesses'],['10','Rule 10 — Community festivals'],['14','Rule 14 — Misunderstandings'],['0','Write my own']].map(([k,v])=>'<option value="'+k+'" '+(d.preset===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<button class="primary" type="button" style="min-height:48px" onclick="clMarketing.shareMeme()">Share Meme / Save Image</button>'+
      '<button class="secondary" type="button" style="min-height:44px" onclick="clMarketing.copyMemeCaption()">Copy Post Caption</button>'+
      '<details><summary>Customize wording (optional)</summary><div style="display:grid;gap:8px;margin-top:10px">'+
      '<label for="hq-meme-number">Rule number</label><input id="hq-meme-number" inputmode="numeric" maxlength="3" value="'+esc(d.number)+'" oninput="clMarketing.memeEdit(\'number\',this.value)">'+
      '<label for="hq-meme-title-text">Headline</label><textarea id="hq-meme-title-text" maxlength="95" rows="2" oninput="clMarketing.memeEdit(\'title\',this.value)">'+esc(d.title)+'</textarea>'+
      '<label for="hq-meme-line">Punchline</label><textarea id="hq-meme-line" maxlength="145" rows="3" oninput="clMarketing.memeEdit(\'line\',this.value)">'+esc(d.line)+'</textarea>'+
      '</div></details><p id="hq-meme-status" class="subtle" role="status">Ready to share. Optional edits stay in this browser.</p></div></div></section>';
  }
  function drawMeme() {
    const c=document.getElementById('hq-meme-canvas'); if(!c)return;
    const g=c.getContext('2d'), d=memeData();
    const ink='#f8efdc', gold='#e7bd75', muted='#d5d9c8', bg='#193f35';
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    function label(v,x,y,font,color) {
      g.font=font;g.fillStyle=color;g.textAlign='left';g.textBaseline='middle';g.fillText(v,x,y);
    }
    function fit(v,maxW,maxH,maxSize,fontFor,leading) {
      const words=String(v||'').trim().split(/\s+/u).filter(Boolean);
      for(let size=maxSize;size>=1;size--){
        const font=fontFor(size);g.font=font;
        // Fit whole words first, including the longest word in the input.
        if(words.some(word=>g.measureText(word).width>maxW))continue;
        const lines=[];let line='';
        for(const word of words){
          const candidate=line?line+' '+word:word;
          if(line&&g.measureText(candidate).width>maxW){lines.push(line);line=word;}
          else line=candidate;
        }
        if(line)lines.push(line);
        const lh=size*leading;
        if(lines.length*lh<=maxH)return {lines,lh,height:lines.length*lh,font};
      }
      return {lines:[],lh:0,height:0,font:fontFor(1)};
    }
    function write(block,y,color){block.lines.forEach((line,i)=>label(line,100,y+(i+.5)*block.lh,block.font,color));}
    const main=fit(d.title,880,460,112,n=>'bold '+n+'px Georgia, serif',1.13);
    const punch=fit(d.line,880,220,55,n=>n+'px Arial, sans-serif',1.28);
    rect(0,0,1080,1350,bg);
    rect(100,100,64,7,gold);
    label('THE RULES OF THE',100,158,'bold 29px Arial, sans-serif',gold);
    label('ROMANTIVERSE',100,200,'bold 29px Arial, sans-serif',gold);
    label(d.number?'RULE '+String(d.number).padStart(2,'0'):'A NEW RULE',100,307,'bold 39px Arial, sans-serif',gold);
    const gap=punch.lines.length?62:0;
    const total=main.height+gap+punch.height;
    const top=360+Math.max(0,(775-total)/2);
    write(main,top,ink);
    if(punch.lines.length){rect(100,top+main.height+29,85,3,gold);write(punch,top+main.height+gap,ink);}
    rect(100,1180,880,2,'#648074');
    label('CHEESE LOUISE',100,1230,'bold 31px Arial, sans-serif',ink);
    label('cheeselouisepod.com',100,1280,'27px Arial, sans-serif',muted);
  }
  function memeStatus(message){const el=document.getElementById('hq-meme-status');if(el)el.textContent=message;}
  function persistMeme(){try{localStorage.setItem(memeKey(),JSON.stringify(memeData()));memeStatus('Draft saved in this browser.');}catch{memeStatus('Draft is available for this session only.');}}
  function memeCaption(){const d=memeData();return (d.number?'Rule '+d.number+': ':'')+d.title+'\n\n'+d.line+'\n\nWhat rules would you add to the Romantiverse?\nhttps://cheeselouisepod.com\n#CheeseLouise #Romantiverse';}
  function memeImage(){const c=document.getElementById('hq-meme-canvas');if(!c)throw Error('Preview unavailable');drawMeme();const data=c.toDataURL('image/png').split(',')[1];const bytes=Uint8Array.from(atob(data),v=>v.charCodeAt(0));return new File([bytes],'romantiverse-rule-'+(memeData().number||'custom')+'.png',{type:'image/png'});}

  function page() {
    const episodes = state.episodes;
    const heading = '<section class="section"><h1 class="page-title">Marketing</h1><p class="subtle">Promo copy and release checklist. Edits stay in this browser.</p></section>';
    if (!episodes.length) {
      return heading + memePanel() + clWebsiteTraffic.panel() + '<section class="section card card-pad"><p>Add an episode to start preparing its release.</p><button class="primary" type="button" onclick="hqWorkspace.open(\'episodes\')">Open Episodes</button></section>';
    }

    const episode = episodes.find(item => item.id === selectedId) || episodes[0];
    selectedId = episode.id;
    const movie = state.movies.find(item => item.id === episode.movie_id);
    const saved = read(selectedId);
    const starter = starterCopy(episode, movie);
    const release = episode.release_date ? 'Release ' + fmtDate(episode.release_date) : 'Release date TBD';
    const done = tasks.filter(([key]) => saved.checks?.[key]).length;
    return heading + memePanel() + clWebsiteTraffic.panel() + `
      <section class="section card card-pad marketing-context">
        <label for="marketing-episode">Episode</label>
        <select id="marketing-episode" onchange="clMarketing.select(this.value)">
          ${episodes.map(item => `<option value="${esc(item.id)}" ${item.id === episode.id ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}
        </select>
        <p class="subtle">${esc([release, movie?.title, episode.cocktail].filter(Boolean).join(' · '))}</p>
        <p id="marketing-status" class="subtle" role="status">${fallback.has(keyFor(episode.id)) ? 'Changes are saved for this session only.' : 'Changes save as you edit.'}</p>
      </section>
      <div class="section marketing-grid">
        <section class="card card-pad marketing-copy" aria-labelledby="marketing-copy-title">
          <h2 id="marketing-copy-title">Promo drafts</h2>
          ${drafts.map(([key, label, rows]) => `
            <div class="marketing-draft">
              <label for="marketing-${key}">${label}</label>
              <textarea id="marketing-${key}" rows="${rows}" oninput="clMarketing.edit('${key}', this.value)">${esc(saved.drafts?.[key] ?? starter[key])}</textarea>
              <button class="secondary" type="button" aria-label="Copy ${label}" onclick="clMarketing.copy('${key}')">Copy</button>
            </div>`).join('')}
        </section>
        <section class="card card-pad marketing-checklist" aria-labelledby="marketing-checklist-title">
          <h2 id="marketing-checklist-title">Release checklist</h2>
          <p class="subtle" id="marketing-progress" aria-live="polite">${done} of ${tasks.length} complete</p>
          ${tasks.map(([key, label]) => `<label><input type="checkbox" ${saved.checks?.[key] ? 'checked' : ''} onchange="clMarketing.check('${key}', this.checked)"> ${label}</label>`).join('')}
        </section>
      </div>`;
  }

  window.clMarketing = {
    page,
    memePreset(preset) {
      if(!Object.hasOwn(memePresets,preset))return;
      const [title,line,art]=memePresets[preset];
      memeDraft={preset,number:preset==='0'?'':preset,title,line,art};
      document.getElementById('hq-meme-number').value=memeDraft.number;
      document.getElementById('hq-meme-title-text').value=title;
      document.getElementById('hq-meme-line').value=line;
      if(preset==='0')document.getElementById('hq-meme-title-text').closest('details').open=true;
      drawMeme();persistMeme();
    },
    memeEdit(key,value) {
      if(!['number','title','line','art'].includes(key))return;
      if(key==='art'&&!Object.hasOwn(memeThemes,value))return;
      if(key==='number'){value=value.replace(/\D/g,'').slice(0,3);document.getElementById('hq-meme-number').value=value;}
      memeData()[key]=value;drawMeme();persistMeme();
    },
    async shareMeme() {
      try{
        if(!memeData().title.trim()){memeStatus('Add a headline first.');return;}
        const file=memeImage();
        if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});memeStatus('Image shared.');return;}catch(e){if(e.name==='AbortError')return;}}
        const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);memeStatus('Image save requested. Choose it when creating your social post.');
      }catch{memeStatus('Could not share the image. Please try again.');}
    },
    async copyMemeCaption() {
      try{await navigator.clipboard.writeText(memeCaption());memeStatus('Caption copied. Paste it into your social post.');}
      catch{memeStatus('Clipboard unavailable on this device.');}
    },
    select(id) {
      selectedId = id;
      render();
      document.getElementById('marketing-episode')?.focus();
    },
    edit(key, value) {
      const saved = read(selectedId);
      save(selectedId, { ...saved, drafts: { ...saved.drafts, [key]: value } });
    },
    check(key, checked) {
      const saved = read(selectedId);
      const checks = { ...saved.checks, [key]: checked };
      save(selectedId, { ...saved, checks });
      const done = tasks.filter(([id]) => checks[id]).length;
      document.getElementById('marketing-progress').textContent = done + ' of ' + tasks.length + ' complete';
    },
    async copy(key) {
      const field = document.getElementById('marketing-' + key);
      const status = document.getElementById('marketing-status');
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = 'Copied to clipboard.';
      } catch {
        field.focus();
        field.select();
        status.textContent = 'Draft selected. Press Ctrl+C or use your device’s Copy command.';
      }
    }
  };
})();
