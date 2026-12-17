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


  // Editorial benchmark: absurd situation + mandatory behavior + deadpan delivery.
  // Keep the rule understandable without the movie; attribution is separate.
  const approvedRule174 = {number:'174',title:"If your Christmas decoration comes to life, just date. Do not ask questions.",line:"Science can wait until after the kiss.",inspiredBy:"A Very Nutty Christmas"};
  const rule175 = {number:'175',title:"If you wake up in an alternate reality, don't ask why. Just find the town's most eligible bachelors.",line:"Existential crises can wait until after Christmas.",inspiredBy:"A Christmas Movie Christmas"};
  const memePresets = {
    175: [rule175.title,rule175.line,'cafe',rule175.inspiredBy],
    174: [approvedRule174.title,approvedRule174.line,'cafe',approvedRule174.inspiredBy],
    8: ['Small businesses do not require customers.', 'The sign says OPEN. The till says ON THE HOUSE.', 'cafe'],
    10: ['A community festival can resolve any crisis.', 'The bank said no. The gingerbread committee said yes.', 'fair'],
    14: ['Misunderstandings must not be resolved immediately.', 'One text could fix this. Unfortunately, there are 23 minutes left.', 'window'],
    0: ['', '', 'cafe']
  };
  const memeThemes = {cafe:['#391f30','#692e44','#a96260'],fair:['#203235','#375658','#65918a'],window:['#292344','#514666','#877092']};

  const movieMemeIdeas = {
  "a christmas movie christmas": [
    [rule175.title,rule175.line,rule175.number],
    ["If you become trapped in a Christmas movie, do not attempt to escape until you have saved Christmas.","Getting home is a secondary objective."],
    ["If two handsome men are interested in you, disregard all other emergencies.","Reality can wait."],
    ["If Santa grants you a wish, never request clarification of the terms and conditions.","There is no customer service department at the North Pole."]
  ],
  "a very nutty christmas": [
    [approvedRule174.title,approvedRule174.line,approvedRule174.number],
    ["If a stranger appears in your home at Christmas, offer him a job.","Background checks would interfere with the magic."],
    ["If Christmas magic solves your staffing problem, do not involve human resources.","The North Pole handles all employment disputes."]
  ],
  "adventures in love and birding": [
    [
      "All first dates must be disguised as something other than a date.",
      "Birdwatching counts. Dinner would be far too obvious."
    ],
    [
      "A lesson from an attractive stranger must include unnecessary physical proximity.",
      "Apparently binoculars require two operators."
    ],
    [
      "A shared hobby eliminates the need for a sensible dating process.",
      "Matching field guides are considered proof of compatibility."
    ]
  ],
  "pumpkin regatta romance": [
    [
      "Every small-town competition must be treated like a national championship.",
      "Even when the competitors are sitting inside vegetables."
    ],
    [
      "No visiting professional may decline a ridiculous local tradition.",
      "The town committee has jurisdiction over your calendar."
    ],
    [
      "A community event must solve at least one problem unrelated to the event.",
      "The trophy committee is also the dating service."
    ]
  ],
  "the nights before christmas": [
    [
      "Christmas magic must interfere until the correct couple falls in love.",
      "The space-time continuum can wait."
    ],
    [
      "All major life decisions must be completed before Christmas morning.",
      "Extensions are available only through supernatural intervention."
    ],
    [
      "A romantic lead may not escape a lesson by simply going home.",
      "Even the calendar is in on it."
    ]
  ],
  "hot frosty": [
    [
      "Medical professionals must accept Christmas magic without a second opinion.",
      "A medical degree apparently comes with a holiday exemption."
    ],
    [
      "A romantic lead is exempt from employment requirements if sufficiently handsome.",
      "No job. No references. Excellent cheekbones."
    ],
    [
      "The laws of physics must yield to the laws of romance.",
      "Science may file a complaint after the credits."
    ]
  ],
  "the nine lives of christmas": [
    [
      "A pet may select its owner's spouse without prior consent.",
      "The human will be notified once the decision is final."
    ],
    [
      "A sworn bachelor must be assigned a woman before Christmas.",
      "His objection has been entered into the record and ignored."
    ],
    [
      "An unexpected houseguest must be more attractive than inconvenient.",
      "There is no separate application process."
    ]
  ],
  "christmas at the catnip cafe": [
    [
      "No inherited business may be sold until its heir falls in love.",
      "Probate apparently includes a mandatory courtship period."
    ],
    [
      "Selling a failing small business is forbidden, regardless of the numbers.",
      "The town accepts gingerbread in lieu of a business plan."
    ],
    [
      "A successful city career must be abandoned in favor of a small-town business.",
      "Retirement planning is not part of the happily ever after."
    ]
  ]
};
  const previousMovieMemeIdeas = {"adventures in love and birding":[["A shared hobby is a legally binding form of courtship.","Two people cannot enjoy the same obscure activity without falling in love."],["Every romantic lead must have a skill the other one lacks.","Lessons are just dates with plausible deniability."],["Outdoor activities are never just outdoor activities.","The scenery is lovely. The real objective is romantic tension."]],"pumpkin regatta romance":[["Community competitions are never really about winning.","The trophy is optional. Catching feelings is mandatory."],["Local traditions must take priority over all sensible plans.","Participation is compulsory for anyone with an unresolved love life."],["The more ridiculous the town event, the more seriously everyone takes it.","No one is allowed to ask why this is happening."]],"the nights before christmas":[["The universe will interfere until the romantic leads learn their lesson.","Free will is available on a trial basis."],["Personal growth must be completed before the holidays are over.","The deadline is firm. The laws of time are negotiable."],["A happily ever after requires at least one major change of perspective.","The universe is prepared to repeat the lesson as necessary."]],"hot frosty":[["Medical professionals must accept the impossible immediately.","A medical degree is no match for Christmas magic."],["A romantic lead may arrive with no identifiable source of income.","Financial stability is optional. Excellent cheekbones are not."],["The laws of physics are suspended when love is involved.","Science may resume after the credits."]],"the nine lives of christmas":[["Pets are permitted to make major romantic decisions.","Their owners will be informed at the appropriate time."],["A confirmed bachelor is merely a romantic lead in denial.","His objections have been noted and will be ignored."],["An unexpected houseguest is a legitimate matchmaking strategy.","Personal space is a small price to pay for a happily ever after."]],"christmas at the catnip cafe":[["An inheritance must come with an attractive complication.","A simple transfer of assets would not support a ninety-minute movie."],["Selling a small business is a morally questionable life choice.","The spreadsheet is wrong. The locals are right."],["A successful career in the city is merely a temporary condition.","The cure is usually a small town and someone who refuses to sell."]]};
  const legacyMovieMemeIdeas = [["Birdwatching is a perfectly reasonable dating strategy.","The field guide covers everything except catching feelings."],["The rarest bird is an emotionally available romantic lead.","Keep your binoculars handy."],["Love at first sight requires binoculars.","Some people swipe right. Some people check the life list."],["A pumpkin is a perfectly respectable mode of transportation.","In the Romantiverse, a vegetable can take you places."],["Romance is a competitive sport.","Apparently the equipment list includes a giant pumpkin."],["Never underestimate the romantic potential of produce.","Flowers are nice. A seaworthy pumpkin is commitment."],["Christmas can be repeated until morale improves.","Apparently the calendar is only a suggestion."],["If at first you do not find love, repeat the entire day.","A normal second date would have been too easy."],["The holidays are a time for second chances.","And third chances. And fourth chances."],["A snowman is boyfriend material.","The dating pool has officially reached freezing temperatures."],["A red scarf is a perfectly adequate origin story.","No further documentation required."],["Love conquers all. Except room temperature.","Some relationships really do need to keep their cool."],["The cat is in charge of your love life.","You were under the impression that you had a choice."],["Never underestimate a cat with an agenda.","Cupid has whiskers now."],["The best dating advice comes with nine lives.","And absolutely no respect for personal boundaries."],["Never sell a small business before Christmas.","Especially if your business partner is a handsome veterinarian."],["A cat café is a terrible place to make a purely financial decision.","The shareholders have paws."],["The shortest route to a dream condo may involve a detour through a cat café.","Apparently the real estate market has feelings."]];
  const previousFallbackMemeIdeas = [["The pets are the real matchmakers.","Humans are simply supporting cast."],["The Romantiverse has flexible rules of physics.","The heart wants what the heart wants. Science can wait."],["In love, practice makes perfect.","Even if the calendar has to cooperate."],["Small businesses are also dating agencies.","The business plan did not mention catching feelings."],["Nothing says romance like a community event.","The committee may be doing more than it realizes."],["The past is never really past in the Romantiverse.","Especially when the hometown has other plans."],["A trip home is rarely just a trip home.","The Romantiverse has a very different itinerary."],["Career plans are subject to romantic revisions.","Please consult your heart before updating your calendar."],["Communication is apparently an optional life skill.","A conversation would ruin a perfectly good third act."],["Pretend dating is a dangerous business.","The terms and conditions never cover real feelings."],["Christmas is not a season. It is a plot device.","The decorations are merely supporting evidence."],["Wedding plans are subject to change.","The Romantiverse reserves the right to rearrange the guest list."],["Romantic tension is a competitive advantage.","Apparently the real prize is feelings."],["The way to the heart is suspiciously food-related.","The recipe never specifies how many feelings to add."],["The happily ever after is never allowed to be practical.","Logic is a supporting character, not the romantic lead."],["Romantic chemistry overrides all scheduling conflicts.","Apparently everyone has unlimited personal time."],["A ninety-minute romance must contain at least one unnecessary obstacle.","A perfectly reasonable conversation would end the movie too early."]];
  const normalizeMemeMovie = v => String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9 ]/gi,' ').replace(/\s+/g,' ').trim().toLowerCase();
  function memeMovies(){return [...(state.movies||[])].filter(m=>m.id&&m.title).sort((a,b)=>String(a.title).localeCompare(String(b.title)));}
  function movieForMeme(id){return memeMovies().find(m=>String(m.id)===String(id));}
  function ideasForMovie(movie){
    if(!movie)return [];
    const movieKey=normalizeMemeMovie(movie.title).replace(/ \d{4}$/,'');
    const known=movieMemeIdeas[movieKey]||movieMemeIdeas['a '+movieKey];
    if(known)return known.map(([title,line,number])=>({title,line,...(number?{number}: {})}));
    const watch=window.clWatchDrafts?.get(movie.id)||{};
    const ids=new Set([...(movie.selectedTraitIds||[]),...(watch.traitIds||[])]);
    const traits=(state.traits||[]).filter(t=>ids.has(t.id)).map(t=>t.name||'');
    const context=[movie.title,movie.summary,movie.notes,...(Array.isArray(movie.tags)?movie.tags:[]),...traits,watch.notes,watch.rules,...(Array.isArray(watch.outlineItems)?watch.outlineItems.map(x=>x.text):[])].filter(Boolean).join(' ').toLowerCase();
    const candidates=[
      [/\b(cat|cats|kitten|pet|dog|veterinarian)\b/i,"Every stray animal must be assigned a second job as a matchmaker.","Its human's consent is not required."],
      [/\b(snowman|magic|magical|miracle|wish)\b/i,"The laws of physics must yield to the laws of romance.","Science may file a complaint after the credits."],
      [/\b(time loop|repeat the day|reliv|same day)\b/i,"The calendar must repeat until the romantic leads get it right.","The universe does not offer refunds."],
      [/\b(cafe|café|bakery|coffee shop|bookstore|small business|inn|shop)\b/i,"Small businesses may remain open indefinitely without paying customers.","The sign says OPEN. The till says ON THE HOUSE."],
      [/\b(festival|regatta|pageant|competition|contest|fair|parade)\b/i,"Every community festival must save something other than the festival.","The bank said no. The gingerbread committee said yes."],
      [/\b(ex|second chance|reunion|reconnect|old flame|high school sweetheart)\b/i,"A hometown ex must still be single, attractive and conveniently available.","Nobody is permitted to move on until the movie begins."],
      [/\b(hometown|small town|home town|return home|small-town)\b/i,"A brief trip home must result in a permanent change of address.","Return tickets are a waste of money."],
      [/\b(career|executive|promotion|corporate|business deal|workaholic)\b/i,"No city executive may finish a vacation without reconsidering their entire career.","A promotion cannot compete with a man in flannel."],
      [/\b(misunderstand|miscommunication|overheard|secret identity|mistaken identity)\b/i,"A misunderstanding may not be resolved while there are twenty minutes left.","One text could fix this. That is strictly forbidden."],
      [/\b(fake dating|pretend|fake boyfriend|fake fiance|fake fiancé)\b/i,"A fake relationship must become legally binding in the emotional sense.","The contract never covers actual feelings."],
      [/\b(christmas|holiday|mistletoe|santa)\b/i,"All romantic deadlines must fall on Christmas Eve.","Apparently nothing important can happen on December 26."],
      [/\b(wedding|bride|groom|engagement)\b/i,"A wedding may not proceed if a more suitable romantic lead is available.","The deposits are somebody else's problem."],
      [/\b(rival|competitor|enemies|competing)\b/i,"Two attractive rivals must fall in love before either is allowed to win.","The trophy is merely an administrative detail."],
      [/\b(chef|cooking|baking|baker|food|restaurant)\b/i,"A baking lesson must be conducted at unnecessarily close range.","The recipe calls for two cups of flour and zero personal space."]
    ];
    const options=candidates.filter(([re])=>re.test(context)).map(([,title,line])=>({title,line}));
    const generalRules=[
  {
    "title": "No romantic lead may leave town without one last public declaration.",
    "line": "Private conversations are not accepted as proof of love."
  },
  {
    "title": "All romantic leads must have unlimited time off work.",
    "line": "Nobody has ever had to clock in during a montage."
  },
  {
    "title": "A simple misunderstanding must consume the entire third act.",
    "line": "One text could fix this. There are still twenty minutes left."
  }
];
    return [...options,...generalRules].slice(0,3);
  }
  function movieIdeaButtons(movie,selected){
    return ideasForMovie(movie).map((idea,i)=>'<button type="button" class="'+(Number(selected)===i?'primary':'secondary')+'" aria-pressed="'+(Number(selected)===i)+'" style="width:100%;text-align:left;white-space:normal;min-height:48px" onclick="clMarketing.memeIdea('+i+')"><strong>Suggestion '+(i+1)+'</strong><br>'+esc(idea.title)+'</button>').join('');
  }

  let memeDraft = null;
  const memeKey = () => 'cheeseLouise:meme:v1:' + workspace.id;
  function memeData() {
    if (memeDraft) return memeDraft;
    try { const d=JSON.parse(localStorage.getItem(memeKey())); if(d && Object.hasOwn(memePresets,d.preset) && Object.hasOwn(memeThemes,d.art)) {
      if(d.movieId && Number(d.ruleStyleVersion||0)<3){
        const film=movieForMeme(d.movieId);
        const legacyQuestions=['How early did you call the happily ever after?','What belongs on this movie’s Bingo card?','How much cheese would you give this movie?'];
        if(film && ([...legacyMovieMemeIdeas,...(previousMovieMemeIdeas[normalizeMemeMovie(film.title).replace(/ \d{4}$/,'')]||[]),...previousFallbackMemeIdeas].some(([title,line])=>d.title===title&&d.line===line)||legacyQuestions.includes(d.title))){
          const idea=ideasForMovie(film)[Number(d.ideaIndex)||0];
          if(idea)Object.assign(d,idea);
        }
        d.ruleStyleVersion=3;
      }
      return memeDraft=d;
    } } catch {}
    return memeDraft={preset:'8',number:'8',title:memePresets[8][0],line:memePresets[8][1],art:'cafe'};
  }
  function memePanel() {
    const d=memeData();
    const movie=movieForMeme(d.movieId);
    requestAnimationFrame(drawMeme);
    return '<section class="section card card-pad" id="hq-meme-maker" aria-labelledby="hq-meme-title">'+
      '<h2 id="hq-meme-title">Create a Meme</h2><p>Choose a movie for inspiration. Write an absurd situation, a mandatory response and a deadpan punchline. The rule must work even if you have never seen the movie.</p>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;align-items:start">'+
      '<div><canvas id="hq-meme-canvas" width="1080" height="1350" aria-label="Live text meme preview" style="display:block;width:100%;height:auto;max-width:420px;margin:auto;border-radius:8px"></canvas></div>'+
      '<div style="display:grid;gap:10px">'+
      '<label for="hq-meme-movie">Movie</label><select id="hq-meme-movie" onchange="clMarketing.memeMovie(this.value)"><option value="">General Romantiverse rules</option>'+
      memeMovies().map(m=>'<option value="'+esc(m.id)+'" '+(String(d.movieId||'')===String(m.id)?'selected':'')+'>'+esc(m.title)+(m.year?' ('+esc(m.year)+')':'')+'</option>').join('')+'</select>'+
      (movie?'<label>Choose a law of the Romantiverse</label><div id="hq-meme-ideas" style="display:grid;gap:8px">'+movieIdeaButtons(movie,d.ideaIndex)+'</div>':
      '<label for="hq-meme-preset">Choose a post</label><select id="hq-meme-preset" onchange="clMarketing.memePreset(this.value)">'+
      [['175','Rule 175 — Alternate reality'],['174','Rule 174 — Christmas decorations'],['8','Rule 8 — Small businesses'],['10','Rule 10 — Community festivals'],['14','Rule 14 — Misunderstandings'],['0','Write my own']].map(([k,v])=>'<option value="'+k+'" '+(d.preset===k?'selected':'')+'>'+v+'</option>').join('')+'</select>')+
      '<button class="primary" type="button" style="min-height:48px" onclick="clMarketing.shareMeme()">Share Meme / Save Image</button>'+
      '<button class="secondary" type="button" style="min-height:44px" onclick="clMarketing.copyMemeCaption()">Copy Post Caption</button>'+
      '<details><summary>Customize wording (optional)</summary><div style="display:grid;gap:8px;margin-top:10px">'+
      '<label for="hq-meme-number">Rule number</label><input id="hq-meme-number" inputmode="numeric" maxlength="3" value="'+esc(d.number)+'">'+
      '<label for="hq-meme-title-text">Headline</label><textarea id="hq-meme-title-text" maxlength="120" rows="2">'+esc(d.title)+'</textarea>'+
      '<label for="hq-meme-line">Punchline</label><textarea id="hq-meme-line" maxlength="145" rows="3">'+esc(d.line)+'</textarea>'+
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
    const film=movieForMeme(d.movieId)||(d.inspiredBy?{title:d.inspiredBy}:null);
    const main=fit(d.title,880,film?390:460,112,n=>'bold '+n+'px Georgia, serif',1.13);
    const punch=fit(d.line,880,film?185:220,55,n=>n+'px Arial, sans-serif',1.28);
    rect(0,0,1080,1350,bg);
    rect(100,100,64,7,gold);
    label('THE RULES OF THE',100,158,'bold 29px Arial, sans-serif',gold);
    label('ROMANTIVERSE',100,200,'bold 29px Arial, sans-serif',gold);
    label(d.number?'RULE '+String(d.number).padStart(2,'0'):(film?'A ROMANTIVERSE RULE':'A NEW RULE'),100,307,d.number?'bold 39px Arial, sans-serif':'bold 29px Arial, sans-serif',gold);
    const gap=punch.lines.length?62:0;
    const total=main.height+gap+punch.height;
    const top=360+Math.max(0,((film?650:775)-total)/2);
    write(main,top,ink);
    if(punch.lines.length){rect(100,top+main.height+29,85,3,gold);write(punch,top+main.height+gap,ink);}
    if(film){
      label('INSPIRED BY',100,1061,'bold 19px Arial, sans-serif',gold);
      write(fit(film.title,880,76,32,n=>'bold '+n+'px Arial, sans-serif',1.12),1081,muted);
    }
    rect(100,1180,880,2,'#648074');
    label('CHEESE LOUISE',100,1230,'bold 31px Arial, sans-serif',ink);
    label('cheeselouisepod.com',100,1280,'27px Arial, sans-serif',muted);
  }
  const memeFieldIds = {'hq-meme-number':'number','hq-meme-title-text':'title','hq-meme-line':'line'};
  function syncMemeFields() {
    const d=memeData();
    for(const [id,key] of Object.entries(memeFieldIds)){
      const field=document.getElementById(id);if(!field)continue;
      const value=key==='number'?String(field.value).replace(/\D/g,'').slice(0,3):String(field.value);
      if(field.value!==value)field.value=value;
      d[key]=value;
    }
    return d;
  }
  // Delegated events survive HQ page re-renders and support typing, paste and mobile input.
  function onMemeField(event){
    const target=event.target;
    if(!Object.hasOwn(memeFieldIds,target?.id))return;
    syncMemeFields();drawMeme();persistMeme();
  }
  document.addEventListener('input',onMemeField,true);
  document.addEventListener('change',onMemeField,true);
  document.addEventListener('compositionend',onMemeField,true);
  function memeStatus(message){const el=document.getElementById('hq-meme-status');if(el)el.textContent=message;}
  function persistMeme(){try{localStorage.setItem(memeKey(),JSON.stringify(memeData()));memeStatus('Draft saved in this browser.');}catch{memeStatus('Draft is available for this session only.');}}
  function memeCaption(){const d=memeData();return (d.number?'Rule '+d.number+': ':'')+d.title+'\n\n'+d.line+((movieForMeme(d.movieId)?.title||d.inspiredBy)?'\n\nInspired by '+(movieForMeme(d.movieId)?.title||d.inspiredBy):'')+'\n\nWhat rules would you add to the Romantiverse?\nhttps://cheeselouisepod.com\n#CheeseLouise #Romantiverse';}
  function memeImage(){const c=document.getElementById('hq-meme-canvas');if(!c)throw Error('Preview unavailable');drawMeme();const data=c.toDataURL('image/png').split(',')[1];const bytes=Uint8Array.from(atob(data),v=>v.charCodeAt(0));return new File([bytes],'romantiverse-rule-'+(memeData().number||'custom')+'.png',{type:'image/png'});}


  // Bingo-first weekly marketing kit. Independent of the existing release drafts.
  const kitTasks = ['Share the movie-specific Bingo post','Publish a short Bingo or trope Reel','Share the Cheesy Concoction','Post a Rules of the Romantiverse meme','Share a weekend Bingo reminder','Review results in Metricool'];
  let kitMovieId='', kitRevision=0, kitImageReady=false;
  const kitMemory=new Map();
  const kitSlug=v=>String(v||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
  function kitMovies(){
    const movies=memeMovies(), episodes=state.episodes||[];
    const ids=new Set(episodes.map(e=>String(e.movie_id)));
    return [...movies].sort((a,b)=>Number(ids.has(String(b.id)))-Number(ids.has(String(a.id)))||String(a.title).localeCompare(String(b.title)));
  }
  function kitMovie(){
    const movies=kitMovies(), episodes=state.episodes||[];
    const upcoming=episodes.filter(e=>e.movie_id&&e.release_date&&String(e.release_date).slice(0,10)>=new Date().toISOString().slice(0,10)&&!/^(cancelled|canceled|retired)$/i.test(e.status||'')).sort((a,b)=>String(a.release_date).localeCompare(String(b.release_date)));
    let remembered='';try{remembered=localStorage.getItem('clMarketingKit:movie:'+workspace.id)||'';}catch{}
    const movie=movies.find(m=>String(m.id)===(kitMovieId||remembered))||movies.find(m=>String(m.id)===String(upcoming[0]?.movie_id))||movies[0];
    if(movie)kitMovieId=String(movie.id);
    return movie;
  }
  function kitKey(movie){return 'clMarketingKit:v1:'+workspace.id+':'+movie.id;}
  function kitRead(movie){
    const key=kitKey(movie);if(kitMemory.has(key))return kitMemory.get(key);
    let data={};try{data=JSON.parse(localStorage.getItem(key))||{};}catch{}
    kitMemory.set(key,data);return data;
  }
  function kitSave(movie,data){
    kitMemory.set(kitKey(movie),data);
    try{localStorage.setItem(kitKey(movie),JSON.stringify(data));kitStatus('Saved in this browser.');}catch{kitStatus('Saved for this session only.');}
  }
  function kitStatus(message){const el=document.getElementById('cl-kit-status');if(el)el.textContent=message;}
  function kitContext(movie){
    const e=(state.episodes||[]).find(x=>String(x.movie_id)===String(movie.id))||{};
    const url=new URL('https://bingo.cheeselouisepod.com/');
    url.searchParams.set('play',kitSlug(movie.title));
    const year=Number(movie.year||movie.release_year);
    if(Number.isInteger(year)&&year>=1900&&year<=2200)url.searchParams.set('year',String(year));
    url.searchParams.set('utm_source','social');url.searchParams.set('utm_campaign',kitSlug(movie.title));
    const stored=kitRead(movie);
    return {drink:stored.drink??e.cocktail??'',link:stored.link??url.href,episode:stored.episode??'https://cheeselouisepod.com/#episodes'};
  }
  function kitTraits(movie){
    const all=state.traits||[], watch=window.clWatchDrafts?.get(movie.id)||{};
    const ids=new Set([...(movie.selectedTraitIds||[]),...(watch.traitIds||[])].map(String));
    return all.filter(t=>ids.has(String(t.id))&&t.name);
  }
  function kitBoard(movie){
    // Saved HQ boards have no movie_id; use only exact named matches or explicit selection.
    const data=kitRead(movie), cards=(state.bingoCards||[]).filter(c=>Array.isArray(c.squares)&&c.squares.length===25&&c.squares.every((id,i)=>i===12||Boolean(id)));
    const match=data.cardId==='preview'?null:cards.find(c=>String(c.id)===String(data.cardId))||cards.find(c=>kitSlug(c.name)===kitSlug(movie.title));
    if(match){
      const traits=new Map((state.traits||[]).map(t=>[String(t.id),t]));
      const squares=match.squares.map((id,i)=>i===12?null:traits.get(String(id)));
      if(squares.every((t,i)=>i===12||t?.name))return {full:true,squares};
    }
    return {full:false,squares:kitTraits(movie).slice(0,3)};
  }
  function kitDrafts(movie){
    const ctx=kitContext(movie), data=kitRead(movie), title=movie.title, tag='#'+title.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
    const tags=tag+' #RomantiverseBingo #RomanceMovies #CheeseLouise';
    const trait=kitTraits(movie)[0]?.name;
    const hook=trait?'Will "'+trait+'" get you a Bingo in '+title+'?':'Think you can get a Bingo before the final kiss in '+title+'?';
    const common='\n\nWatch it. Play it. Laugh with us.\n\n'+tags;
    return {
      bingo:'Watching '+title+'? Make a game of it!\n\nSpot the familiar romance-movie tropes, tap the illustrated squares, and see who gets Bingo first. Free to play — no downloads or account required.\n\nPlay the movie card: '+ctx.link+common,
      instagram:'Watching '+title+'? Make a game of it!\n\nSpot the tropes, tap the squares, and see who gets Bingo first. Free to play — no downloads or account required.\n\nFind Romantiverse Bingo via the link in our bio.'+common,
      reel:'0–2 sec: '+hook+'\n2–7 sec: Screen-record the actual '+title+' card; tap a square and let its sound play.\n7–12 sec: Show a second square or a genuine Bingo celebration.\n12–15 sec: On-screen text: FREE ROMANTIVERSE BINGO · Play tonight. Link in bio.\n\nCaption: '+hook+' Play free at '+ctx.link+'\n'+tags,
      followup:'Watching '+title+' this weekend? Which Bingo square do you think will hit first?\n\nMake your movie night a little cheesier: '+ctx.link+common,
      cocktail:ctx.drink?'This week’s Cheesy Concoction: '+ctx.drink+' — inspired by '+title+'.\n\nFind the recipe at https://cheeselouisepod.com/ and play along with Romantiverse Bingo.\n\n'+tags:'Add the cocktail name in Optional details to generate this caption.',
      podcast:'We watched '+title+', played Romantiverse Bingo'+(ctx.drink?', and mixed up a '+ctx.drink:'')+'. Now Nick and Jenny have a few things to discuss.\n\nListen to Cheese Louise: '+ctx.episode+'\n\n'+tags
    };
  }
  const kitLabels={bingo:'Bingo post · Facebook',instagram:'Bingo post · Instagram',reel:'15-second Reel plan',followup:'Weekend Bingo reminder',cocktail:'Cocktail caption',podcast:'Podcast follow-up'};
  function kitPanel(){
    const m=kitMovie();
    if(!m)return '<section class="section card card-pad"><h2>Weekly Marketing Kit</h2><p>Add a movie to HQ to start.</p></section>';
    const d=kitRead(m), ctx=kitContext(m), drafts=kitDrafts(m), type=Object.hasOwn(kitLabels,d.type)?d.type:'bingo';
    const cards=(state.bingoCards||[]).filter(c=>Array.isArray(c.squares)&&c.squares.length===25&&c.squares.every((id,i)=>i===12||Boolean(id)));
    requestAnimationFrame(()=>drawKit());
    return '<section class="section card card-pad" id="cl-weekly-kit"><h2>Weekly Marketing Kit</h2><p>One movie. Ready-to-share posts. Bingo first.</p>'+
      '<label for="cl-kit-movie">Choose movie</label><select id="cl-kit-movie" style="width:100%;min-height:48px" onchange="clMarketing.kitSelect(this.value)">'+kitMovies().map(x=>'<option value="'+esc(x.id)+'" '+(String(x.id)===String(m.id)?'selected':'')+'>'+esc(x.title)+(x.year?' ('+esc(x.year)+')':'')+'</option>').join('')+'</select>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px;margin-top:16px;align-items:start">'+
      '<div><canvas id="cl-kit-canvas" width="1080" height="1350" aria-label="Movie-specific Bingo promotion preview" style="width:100%;height:auto;max-width:420px;display:block;margin:auto;border-radius:8px"></canvas>'+
      '<p id="cl-kit-art-note" class="subtle">Preparing graphic…</p><button class="primary" type="button" style="width:100%;min-height:48px" onclick="clMarketing.kitShare()">Share / Save Bingo Graphic</button>'+
      '<details style="margin-top:8px"><summary>Use a saved Bingo card (optional)</summary><select aria-label="Saved Bingo card" style="width:100%" onchange="clMarketing.kitField(\'cardId\',this.value)"><option value="" '+(!d.cardId?'selected':'')+'>Auto-match movie by card name</option><option value="preview" '+(d.cardId==='preview'?'selected':'')+'>Movie promotion only</option>'+cards.map(c=>'<option value="'+esc(c.id)+'" '+(String(d.cardId)===String(c.id)?'selected':'')+'>'+esc(c.name||'Saved card')+'</option>').join('')+'</select></details></div>'+
      '<div style="display:grid;gap:10px"><label for="cl-kit-type">Choose what to post</label><select id="cl-kit-type" style="min-height:48px" onchange="clMarketing.kitField(\'type\',this.value)">'+Object.entries(kitLabels).map(([key,label])=>'<option value="'+key+'" '+(key===type?'selected':'')+'>'+label+'</option>').join('')+'</select>'+
      '<textarea id="cl-kit-copy" rows="11" aria-label="Editable post caption" oninput="clMarketing.kitEdit(this.value)" style="width:100%;resize:vertical">'+esc(d.drafts?.[type]??drafts[type])+'</textarea>'+
      '<button class="primary" type="button" style="min-height:48px" onclick="clMarketing.kitCopy()">Copy Caption</button><button class="secondary" type="button" onclick="clMarketing.kitReset()">Regenerate this draft</button>'+
      '<a class="secondary" href="'+esc(ctx.link)+'" target="_blank" rel="noopener" style="display:block;text-align:center;padding:12px">Test Movie Bingo Link</a>'+
      '<button class="secondary" type="button" onclick="clMarketing.kitMeme()">Create Meme for This Movie</button>'+
      '<a class="secondary" href="https://app.metricool.com/" target="_blank" rel="noopener" style="display:block;text-align:center;padding:12px">Open Metricool to Schedule</a>'+
      '<details><summary>Optional details / links</summary><p class="subtle">Changes save here. Regenerate an edited draft to use updated details.</p>'+[['drink','Cocktail'],['link','Movie Bingo link'],['episode','Episode link']].map(([key,label])=>'<label style="display:block;margin-top:8px">'+label+'<input style="width:100%" value="'+esc(ctx[key])+'" onchange="clMarketing.kitField(\''+key+'\',this.value)"></label>').join('')+'</details>'+
      '<p id="cl-kit-status" role="status" class="subtle">Ready. Drafts and checklist are saved in this browser.</p></div></div>'+
      '<h3>Weekly checklist</h3><p class="subtle">Monday: Bingo · Tuesday: Reel · Wednesday: Cocktail · Thursday: Meme · Friday: Bingo reminder</p><div class="marketing-checklist">'+kitTasks.map((task,i)=>'<label><input type="checkbox" '+(d.checks?.[i]?'checked':'')+' onchange="clMarketing.kitCheck('+i+',this.checked)"> '+esc(task)+'</label>').join('')+'</div></section>';
  }
  function kitSafeLink(value,fallback){
    try{const u=new URL(value);return u.protocol==='https:'?u.href:fallback;}catch{return fallback;}
  }
  async function drawKit(){
    const canvas=document.getElementById('cl-kit-canvas'), m=kitMovie();if(!canvas||!m)return;
    const rev=++kitRevision;kitImageReady=false;
    const g=canvas.getContext('2d'), board=kitBoard(m), ink='#fff4db',gold='#e7bd75',green='#193f35';
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    function center(t,x,y,size,color,bold=true){g.font=(bold?'bold ':'')+size+'px Arial,sans-serif';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);}
    function fit(t,maxW,maxH,maxSize,serif=false){
      const words=String(t||'').trim().split(/\s+/u);let result;
      for(let size=maxSize;size>=12;size-=2){
        const font='bold '+size+'px '+(serif?'Georgia,serif':'Arial,sans-serif');g.font=font;
        if(words.some(w=>g.measureText(w).width>maxW))continue;
        const lines=[];let line='';
        for(const w of words){const next=line?line+' '+w:w;if(line&&g.measureText(next).width>maxW){lines.push(line);line=w;}else line=next;}
        if(line)lines.push(line);if(lines.length*size*1.12<=maxH){result={lines,size,font};break;}
      }
      return result||{lines:[String(t).slice(0,35)+'…'],size:16,font:'bold 16px Arial'};
    }
    function block(t,x,y,w,h,max,serif,color){const b=fit(t,w,h,max,serif);g.font=b.font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;b.lines.forEach((line,i)=>g.fillText(line,x,y+(i-(b.lines.length-1)/2)*b.size*1.12));}
    rect(0,0,1080,1350,green);g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(28,28,1024,1294);
    center('CHEESE LOUISE PRESENTS',540,83,32,gold);
    block('Romantiverse Bingo',540,154,950,100,74,true,ink);
    center('TONIGHT’S MOVIE',540,227,28,gold);
    block(m.title,540,315,940,130,65,true,ink);
    const arts=await Promise.all(board.squares.map(async t=>{
      if(!t)return null;
      try{const uri=typeof traitArtUrl==='function'?traitArtUrl(t):'';if(uri&&typeof traitArtLoadImage==='function'){const img=await traitArtLoadImage(uri);if(img)return img;}
        if(typeof traitArtDataUri==='function'&&typeof traitArtLoadImage==='function')return await traitArtLoadImage(traitArtDataUri(t.name,t.category,t.image_seed));}catch{}return null;
    }));
    if(rev!==kitRevision||canvas!==document.getElementById('cl-kit-canvas'))return;
    if(board.full){
      const cell=172,gap=8,left=94,top=397;
      board.squares.forEach((t,i)=>{const x=left+(i%5)*(cell+gap),y=top+Math.floor(i/5)*126;rect(x,y,cell,118,'#f4ead1');
        if(i===12){center('FREE',x+cell/2,y+42,29,green);center('SPACE',x+cell/2,y+79,26,green);return;}
        if(arts[i])g.drawImage(arts[i],x+cell/2-31,y+4,62,62);
        block(t.name,x+cell/2,y+90,cell-10,44,23,false,green);
      });
      center('Sample card • Your game may vary',540,1055,25,ink,false);
    }else if(board.squares.length){
      center('SPOT THE TROPES',540,434,33,gold);
      const n=board.squares.length,w=Math.min(280,870/n),gap=18,left=(1080-(n*w+(n-1)*gap))/2;
      board.squares.forEach((t,i)=>{const x=left+i*(w+gap);rect(x,494,w,340,'#f4ead1');if(arts[i])g.drawImage(arts[i],x+w/2-94,515,188,188);block(t.name,x+w/2,770,w-20,105,37,false,green);});
      block('Think you can get a Bingo before the final kiss?',540,955,880,150,49,true,ink);
    }else{
      block('You know how it ends. Can you get a Bingo before it happens?',540,685,870,420,82,true,ink);
    }
    center('PLAY FREE • NO DOWNLOADS',540,1134,34,gold);
    center('Watch it. Play it. Laugh with us.',540,1196,34,ink);
    center('bingo.cheeselouisepod.com',540,1260,29,ink,false);
    kitImageReady=true;
    const note=document.getElementById('cl-kit-art-note');if(note)note.textContent=board.full?'Saved HQ card preview; public games may be randomized.':board.squares.length?'Movie-specific promotion using selected HQ trope artwork.':'Movie-specific text promotion; select a saved card to include its actual squares.';
  }
  function kitCurrentType(movie){const d=kitRead(movie);return Object.hasOwn(kitLabels,d.type)?d.type:'bingo';}

  function page() {
    const episodes = state.episodes;
    const heading = '<section class="section"><h1 class="page-title">Marketing</h1><p class="subtle">Promo copy and release checklist. Edits stay in this browser.</p><a class="primary" href="clip-studio.html" style="display:inline-block;padding:12px 16px;margin-top:10px;text-decoration:none">Open Clip Studio</a></section>';
    if (!episodes.length) {
      return heading + kitPanel() + memePanel() + clWebsiteTraffic.panel() + '<section class="section card card-pad"><p>Add an episode to start preparing its release.</p><button class="primary" type="button" onclick="hqWorkspace.open(\'episodes\')">Open Episodes</button></section>';
    }

    const episode = episodes.find(item => item.id === selectedId) || episodes[0];
    selectedId = episode.id;
    const movie = state.movies.find(item => item.id === episode.movie_id);
    const saved = read(selectedId);
    const starter = starterCopy(episode, movie);
    const release = episode.release_date ? 'Release ' + fmtDate(episode.release_date) : 'Release date TBD';
    const done = tasks.filter(([key]) => saved.checks?.[key]).length;
    return heading + kitPanel() + memePanel() + clWebsiteTraffic.panel() + `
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
    kitSelect(id){if(!movieForMeme(id))return;kitMovieId=String(id);try{localStorage.setItem('clMarketingKit:movie:'+workspace.id,kitMovieId);}catch{}render();document.getElementById('cl-kit-movie')?.focus();},
    kitField(key,value){
      const m=kitMovie();if(!m||!['type','drink','link','episode','cardId'].includes(key))return;
      if(key==='type'&&!Object.hasOwn(kitLabels,value))return;
      if(key==='link'||key==='episode'){const fallback=kitContext(m)[key];value=kitSafeLink(value,fallback);}
      kitSave(m,{...kitRead(m),[key]:value});render();
    },
    kitEdit(value){const m=kitMovie();if(!m)return;const d=kitRead(m);kitSave(m,{...d,drafts:{...d.drafts,[kitCurrentType(m)]:value}});},
    kitReset(){const m=kitMovie();if(!m)return;const d=kitRead(m),drafts={...d.drafts};delete drafts[kitCurrentType(m)];kitSave(m,{...d,drafts});render();},
    kitCheck(i,value){const m=kitMovie();if(!m)return;const d=kitRead(m);kitSave(m,{...d,checks:{...d.checks,[i]:value}});},
    kitMeme(){const m=kitMovie();if(!m)return;this.memeMovie(m.id);document.getElementById('hq-meme-maker')?.scrollIntoView({block:'start'});},
    async kitCopy(){const field=document.getElementById('cl-kit-copy');if(!field)return;try{await navigator.clipboard.writeText(field.value);kitStatus('Caption copied.');}catch{field.focus();field.select();kitStatus('Caption selected. Use your device’s Copy command.');}},
    async kitShare(){
      const c=document.getElementById('cl-kit-canvas'),m=kitMovie();if(!c||!m||!kitImageReady){kitStatus('Graphic is still loading. Try again.');return;}
      try{
        const bytes=Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),v=>v.charCodeAt(0)),file=new File([bytes],kitSlug(m.title)+'-bingo-promo.png',{type:'image/png'});
        if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});kitStatus('Graphic shared.');return;}catch(e){if(e.name==='AbortError')return;}}
        const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);kitStatus('Graphic download requested.');
      }catch{kitStatus('Could not export graphic. Try movie promotion only or check artwork permissions.');}
    },
    memeMovie(id) {
      const movie=movieForMeme(id);
      if(!movie){const [title,line,art]=memePresets[8];memeDraft={preset:'8',number:'8',title,line,art};}
      else {const idea=ideasForMovie(movie)[0];memeDraft={preset:'0',number:'',art:'cafe',movieId:String(movie.id),ideaIndex:0,ruleStyleVersion:3,...idea};}
      persistMeme();render();document.getElementById('hq-meme-movie')?.focus();
    },
    memeIdea(index) {
      const movie=movieForMeme(memeData().movieId),idea=ideasForMovie(movie)[index];
      if(!idea)return;
      const draft=memeData(),previous=ideasForMovie(movie)[draft.ideaIndex];
      const number=(!draft.number||draft.number===previous?.number)?(idea.number||''):draft.number;
      Object.assign(draft,idea,{number,ideaIndex:index,ruleStyleVersion:3});
      document.getElementById('hq-meme-number').value=number;
      document.getElementById('hq-meme-title-text').value=idea.title;
      document.getElementById('hq-meme-line').value=idea.line;
      const host=document.getElementById('hq-meme-ideas');if(host)host.innerHTML=movieIdeaButtons(movie,index);
      drawMeme();persistMeme();
    },
    memePreset(preset) {
      if(!Object.hasOwn(memePresets,preset))return;
      const [title,line,art,inspiredBy]=memePresets[preset];
      memeDraft={preset,number:preset==='0'?'':preset,title,line,art,...(inspiredBy?{inspiredBy}:{})};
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
        syncMemeFields();persistMeme();
        if(!memeData().title.trim()){memeStatus('Add a headline first.');return;}
        const file=memeImage();
        if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});memeStatus('Image shared.');return;}catch(e){if(e.name==='AbortError')return;}}
        const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);memeStatus('Image save requested. Choose it when creating your social post.');
      }catch{memeStatus('Could not share the image. Please try again.');}
    },
    async copyMemeCaption() {
      try{syncMemeFields();drawMeme();persistMeme();await navigator.clipboard.writeText(memeCaption());memeStatus('Caption copied. Paste it into your social post.');}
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
