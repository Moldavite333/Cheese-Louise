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
      '<h2 id="hq-meme-title">Create a Meme</h2><p>Pick a rule, make it yours, then share your finished post. No separate app needed.</p>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;align-items:start"><div style="display:grid;gap:8px">'+
      '<label for="hq-meme-preset">Start with an idea</label><select id="hq-meme-preset" onchange="clMarketing.memePreset(this.value)">'+
      [['8','Rule 8 — Small businesses'],['10','Rule 10 — Community festivals'],['14','Rule 14 — Misunderstandings'],['0','Write my own']].map(([k,v])=>'<option value="'+k+'" '+(d.preset===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<label for="hq-meme-number">Rule number</label><input id="hq-meme-number" inputmode="numeric" maxlength="3" value="'+esc(d.number)+'" oninput="clMarketing.memeEdit(\'number\',this.value)">'+
      '<label for="hq-meme-title-text">Headline</label><textarea id="hq-meme-title-text" maxlength="95" rows="2" oninput="clMarketing.memeEdit(\'title\',this.value)">'+esc(d.title)+'</textarea>'+
      '<label for="hq-meme-line">Punchline</label><textarea id="hq-meme-line" maxlength="145" rows="3" oninput="clMarketing.memeEdit(\'line\',this.value)">'+esc(d.line)+'</textarea>'+
      '<label for="hq-meme-art">Artwork</label><select id="hq-meme-art" onchange="clMarketing.memeEdit(\'art\',this.value)">'+
      [['cafe','Empty café'],['fair','Community festival'],['window','Romantic window']].map(([k,v])=>'<option value="'+k+'" '+(d.art===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<button class="primary" type="button" style="min-height:48px" onclick="clMarketing.shareMeme()">Share Meme / Save Image</button>'+
      '<button class="secondary" type="button" style="min-height:44px" onclick="clMarketing.copyMemeCaption()">Copy Post Caption</button>'+
      '<p id="hq-meme-status" class="subtle" role="status">Draft stays in this browser when storage is available. Rule numbers and wording are editable starters.</p></div>'+
      '<div><canvas id="hq-meme-canvas" width="1080" height="1350" aria-label="Live meme preview" style="display:block;width:100%;height:auto;max-width:420px;margin:auto;border-radius:12px"></canvas></div></div></section>';
  }
  function drawMeme() {
    const c=document.getElementById('hq-meme-canvas'); if(!c)return;
    const g=c.getContext('2d'), d=memeData(), [dark,mid,light]=memeThemes[d.art] || memeThemes.cafe;
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
    const poly=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
    const text=(v,x,y,font,color='#fff1d3')=>{g.font=font;g.fillStyle=color;g.textAlign='center';g.fillText(v,x,y);};
    function block(v,y,maxW,maxH,big,bold,color) {
      let size=big,lines=[],lh;
      while(size>=18){g.font=(bold?'bold ':'')+size+'px Georgia';lh=size*1.12;lines=[];let line='';
        for(const word of String(v).trim().split(/\s+/u).filter(Boolean)){
          if(g.measureText((line?line+' ':'')+word).width<=maxW){line=(line?line+' ':'')+word;continue;}
          if(line)lines.push(line);line='';
          for(const ch of word){if(line&&g.measureText(line+ch).width>maxW){lines.push(line);line='';}line+=ch;}
        }
        if(line)lines.push(line);if(lines.length*lh<=maxH)break;size--;
      }
      lines.forEach((l,i)=>text(l,540,y+i*lh,(bold?'bold ':'')+size+'px Georgia',color));
    }
    rect(0,0,1080,1350,dark);g.strokeStyle='#d6a873';g.lineWidth=3;g.strokeRect(34,34,1012,1282);g.lineWidth=1;g.strokeRect(46,46,988,1258);
    text('THE RULES OF THE ROMANTIVERSE',540,116,'bold 28px Georgia','#f1c18f');
    rect(84,165,912,476,dark);g.save();g.beginPath();g.rect(84,165,912,476);g.clip();
    dot(802,289,67,'#f2c67f');
    poly([[84,499],[260,300],[455,490],[620,352],[865,492],[996,405],[996,641],[84,641]],mid);
    poly([[84,549],[240,526],[470,560],[725,523],[996,554],[996,641],[84,641]],light);
    if(d.art==='fair'){
      rect(315,503,450,110,dark);poly([[275,508],[367,451],[716,451],[804,508]],'#e1a269');
      for(let i=0;i<8;i++){const x=170+i*100,y=398+Math.sin(i/2)*35;poly([[x,y],[x+54,y],[x+27,y+46]],i%2?'#f0bd78':'#d7796b');}
      text('COMMUNITY FAIR',540,565,'bold 30px Georgia');
    }else{
      rect(306,332,468,294,'#291a24');rect(338,359,404,225,'#f4be74');
      if(d.art==='cafe'){rect(352,374,376,191,'#e0a462');rect(360,527,360,15,'#6c3c42');for(let i=0;i<2;i++){const x=421+i*213;poly([[x-49,441],[x+49,441],[x+28,404],[x-28,404]],'#fce0a6');}rect(481,451,118,51,'#532a3b');text('OPEN',540,486,'bold 29px Georgia');}
      else{rect(526,359,28,225,'#291a24');rect(338,455,404,16,'#291a24');dot(631,514,20,'#513243');poly([[600,584],[605,551],[628,538],[656,551],[672,584]],'#513243');dot(433,539,13,'#513243');poly([[408,584],[410,564],[450,564],[456,584]],'#513243');}
    }
    for(let i=0;i<57;i++)dot(96+(i*227%890),179+(i*99%441),i%4===0?3.3:1.8,'#f3d4a2');
    g.restore();rect(421,617,238,67,mid);text(d.number?'RULE '+d.number:'A NEW RULE',540,661,'bold 33px Georgia');
    block(d.title,790,880,224,78,true,'#fff1d3');rect(405,1035,270,2,'#d6a873');block(d.line,1103,860,136,43,false,'#f2cbb0');
    text('CHEESE LOUISE  •  THE ROMANTIVERSE',540,1274,'bold 23px Georgia','#e9bc92');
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
      document.getElementById('hq-meme-art').value=art;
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
