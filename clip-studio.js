(() => {
'use strict';
const $=id=>document.getElementById(id), audio=$('audio'),canvas=$('canvas'),ctx=canvas.getContext('2d');
let fileURL='',videoURL='',episodes=[],cues=[],ac,node,analyser,dest,rec,stream,frame=0,running=false,exporting=false,limit=0,aborted=false;
const time=v=>{const s=String(v??'').trim().replace(',','.');return /^\d+(?::\d+){0,2}(?:\.\d+)?$/.test(s)?s.split(':').reduce((a,b)=>a*60+Number(b),0):NaN;};
const stamp=v=>Math.floor(v/60)+':'+(v%60).toFixed(2).padStart(5,'0');
const plain=s=>String(s??'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const offset=()=>Number($('offset').value)||0;
function parse(raw){
 const out=[];let cur=null;
 const flush=()=>{if(cur&&cur.text)out.push(cur);cur=null;};
 try{const j=JSON.parse(raw),list=Array.isArray(j)?j:j.segments||j.cues||[];for(const x of list){const start=time(x.startTime??x.start??x.timestamp),end=time(x.endTime??x.end),text=plain(x.body??x.text);if(Number.isFinite(start)&&text)out.push({start,end,text,speaker:String(x.speaker??'')});}}catch{}
 if(!out.length)for(let line of raw.replace(/\r/g,'').split('\n')){
  line=line.trim();if(!line||/^(WEBVTT|NOTE|STYLE|REGION|\d+)$/.test(line))continue;
  const range=line.match(/^(\d{1,3}:\d{2}(?::\d{2})?(?:[.,]\d+)?)\s*-->\s*(\d{1,3}:\d{2}(?::\d{2})?(?:[.,]\d+)?)/);
  if(range){flush();cur={start:time(range[1]),end:time(range[2]),speaker:'',text:''};continue;}
  const m=line.match(/^(?:(SPEAKER[_ ]?\d+|[A-Za-z][A-Za-z .'-]{0,25})\s+)?[\[(]?(\d{1,3}:\d{2}(?::\d{2})?(?:[.,]\d+)?)[\])]?\s*[:–-]?\s*(.*)$/i);
  if(m){flush();cur={start:time(m[2]),end:NaN,speaker:m[1]||'',text:plain(m[3])};continue;}
  if(cur){const speaker=line.match(/^<v\s+([^>]+)>/i);if(speaker)cur.speaker=speaker[1];cur.text+=(cur.text?' ':'')+plain(line);}
 }flush();
 out.sort((a,b)=>a.start-b.start);
 return out.filter(c=>c.text&&c.start>=0).map((c,i)=>({...c,end:Number.isFinite(c.end)&&c.end>c.start?c.end:out[i+1]?.start>c.start?out[i+1].start:c.start+Math.min(12,Math.max(2,c.text.split(' ').length/2.5))}));
}
function rank(items){
 const pool=[];
 for(let i=0;i<items.length;i++)for(let j=i;j<Math.min(i+10,items.length);j++){
  const a=items[i],b=items[j],duration=b.end-a.start;if(duration>36)break;if(duration<12||a.start<20)continue;
  const part=items.slice(i,j+1),txt=part.map(x=>x.text).join(' '),words=txt.split(/\s+/).length;if(words<18||words>125)continue;
  const turns=part.slice(1).filter((x,k)=>x.speaker&&part[k].speaker&&x.speaker!==part[k].speaker).length;
  const laugh=(txt.match(/\b(laughs?|laughter|laughing|hilarious|ridiculous|absurd|what the hell|why the hell|no way|oh my god|seriously|are you kidding|what the fuck)\b/gi)||[]).length;
  const score=2*turns+3*Math.min(laugh,4)+3*Number(/\?|imagine|apparently|what if|why /i.test(a.text))+2*Number(/[.!?]$/.test(b.text)&&b.text.split(' ').length<=22)-Math.abs(duration-24)/5-9*Number(/subscribe|follow us|welcome to cheese louise|thanks for listening/i.test(txt));
  pool.push({start:a.start,end:b.end,score,text:part.map(x=>(x.speaker?x.speaker+': ':'')+x.text).join('\n')});
 }
 const picks=[];for(const p of pool.sort((a,b)=>b.score-a.score)){if(picks.every(q=>p.end<=q.start||p.start>=q.end))picks.push(p);if(picks.length===3)break;}return picks;
}
function refresh(){cues=parse($('transcript').value);draw();}
$('transcript').addEventListener('input',refresh);
$('transcriptFile').onchange=async()=>{const f=$('transcriptFile').files[0];if(f){$('transcript').value=await f.text();refresh();}};
$('file').onchange=()=>{if(running)stop(true);const f=$('file').files[0];if(!f)return;if(fileURL)URL.revokeObjectURL(fileURL);fileURL=URL.createObjectURL(f);audio.src=fileURL;if(!$('title').value)$('title').value=f.name.replace(/\.[^.]+$/,'');draw();};
$('feed').onclick=async()=>{const b=$('feed');b.disabled=true;$('feedStatus').textContent='Reading Buzzsprout RSS…';try{
 const r=await fetch('https://feeds.buzzsprout.com/2561358.rss');if(!r.ok)throw Error();const xml=new DOMParser().parseFromString(await r.text(),'application/xml');
 episodes=Array.from(xml.querySelectorAll('item')).map(e=>({title:e.querySelector('title')?.textContent||'Episode',links:Array.from(e.getElementsByTagNameNS('*','transcript')).map(t=>({url:t.getAttribute('url'),type:t.getAttribute('type')||''})).filter(t=>t.url)}));if(!episodes.length)throw Error();
 $('episode').replaceChildren(...episodes.map((e,i)=>new Option(e.title,String(i))));$('episode').disabled=false;$('import').disabled=false;$('feedStatus').textContent=episodes.length+' episodes found.';
 }catch{$('feedStatus').textContent='RSS unavailable in this browser. Paste or upload the transcript below.';}finally{b.disabled=false;}};
$('import').onclick=async()=>{const e=episodes[Number($('episode').value)];if(!e)return;const b=$('import');b.disabled=true;$('feedStatus').textContent='Looking for timestamped transcript…';try{
 for(const t of [...e.links].sort((a,b)=>Number(/json|vtt|srt/i.test(b.type))-Number(/json|vtt|srt/i.test(a.type)))){try{const r=await fetch(t.url);if(!r.ok)continue;const s=await r.text();if(!parse(s).length)continue;$('title').value=e.title;$('transcript').value=s;refresh();$('feedStatus').textContent='Transcript imported.';return;}catch{}}
 $('feedStatus').textContent='No readable timed transcript in the feed. Copy the transcript from the Buzzsprout episode page or download its subtitle file.';
 }finally{b.disabled=false;}};
$('find').onclick=()=>{refresh();const box=$('candidates');box.replaceChildren();const picks=rank(cues);$('findStatus').textContent=picks.length?picks.length+' possible clips; listen for a complete joke.':'No suitable timed exchanges found. Add a timestamped transcript or set a manual cut.';
 picks.forEach((p,i)=>{const el=document.createElement('article');el.className='candidate';const title=document.createElement('strong');title.textContent='Clip '+(i+1)+' · '+stamp(p.start)+'–'+stamp(p.end);const body=document.createElement('p');body.textContent=p.text;const b=document.createElement('button');b.textContent='Use this clip';b.onclick=()=>{if(running)stop(true);$('start').value=stamp(Math.max(0,p.start+offset()-.15));$('end').value=stamp(p.end+offset()+.25);draw();$('start').scrollIntoView({behavior:'smooth',block:'center'});};el.append(title,body,b);box.append(el);});};
function wrap(text,y,size,max){ctx.font='700 '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';const lines=[];let line='';for(const w of String(text||'').split(/\s+/)){const next=line?line+' '+w:w;if(line&&ctx.measureText(next).width>880){lines.push(line);line=w;}else line=next;}if(line)lines.push(line);if(lines.length>max){lines.length=max;lines[max-1]+='…';}lines.forEach((l,i)=>ctx.fillText(l,540,y+i*size*1.22,880));}
function draw(){
 ctx.fillStyle='#193f35';ctx.fillRect(0,0,1080,1920);ctx.fillStyle='#f7d47d';ctx.fillRect(100,240,880,4);ctx.fillRect(100,1570,880,4);wrap('Cheese Louise',290,100,2);
 ctx.fillStyle='#fff4da';wrap($('title').value||'Romantiverse podcast',520,58,3);ctx.fillStyle='#f7d47d';wrap($('hook').value,755,64,3);
 let samples=null;if(analyser&&running){samples=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(samples);}
 ctx.strokeStyle='#f7d47d';ctx.lineWidth=11;ctx.lineCap='round';
 for(let i=0;i<58;i++){let amp=0;if(samples)for(let j=Math.floor(i*samples.length/58);j<Math.floor((i+1)*samples.length/58);j++)amp=Math.max(amp,Math.abs(samples[j]-128)/128);const h=Math.max(8,amp*260),x=112+i*15;ctx.beginPath();ctx.moveTo(x,1040-h);ctx.lineTo(x,1040+h);ctx.stroke();}
 if($('captions').checked){const t=(running?audio.currentTime:time($('start').value))-offset(),c=cues.find(x=>x.start<=t&&x.end>t);if(c){ctx.fillStyle='#fff';wrap(c.text,1260,52,4);}}
 ctx.fillStyle='#f7d47d';wrap('cheeselouisepod.com',1610,44,1);
}
async function setup(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();node=ac.createMediaElementSource(audio);analyser=ac.createAnalyser();analyser.fftSize=2048;dest=ac.createMediaStreamDestination();node.connect(analyser);analyser.connect(ac.destination);analyser.connect(dest);}await ac.resume();}
function cut(){const a=time($('start').value),b=time($('end').value);if(!fileURL||!Number.isFinite(audio.duration))throw Error('Select an audio file and let it load.');if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>audio.duration+.02||b-a>90)throw Error('Choose a valid cut within the episode, up to 90 seconds.');return [a,Math.min(b,audio.duration)];}
function lock(on){for(const id of ['file','preview','export','start','end','offset','hook','title','captions','transcript','transcriptFile','import','find']){if(id==='import')$(id).disabled=on||!episodes.length;else $(id).disabled=on;}}
function stop(cancel=false){aborted=cancel;running=false;audio.pause();cancelAnimationFrame(frame);if(rec&&rec.state!=='inactive')rec.stop();else{exporting=false;lock(false);}draw();}
function tick(){if(!running)return;if(audio.currentTime>=limit||audio.ended){stop(false);return;}draw();frame=requestAnimationFrame(tick);}
audio.addEventListener('ended',()=>{if(running)stop(false);});audio.addEventListener('error',()=>{if(running){stop(true);$('status').textContent='Audio playback failed.';}});
async function run(makeVideo){if(running||exporting)return;try{
 const [a,b]=cut();limit=b;lock(true);await setup();audio.pause();if(Math.abs(audio.currentTime-a)>.01){await new Promise((resolve,reject)=>{const done=()=>{clearTimeout(timer);resolve();};const timer=setTimeout(()=>{audio.removeEventListener('seeked',done);reject(Error('Audio seek timed out.'));},5000);audio.addEventListener('seeked',done,{once:true});audio.currentTime=a;});}
 aborted=false;running=true;draw();
 if(makeVideo){
  if(!window.MediaRecorder||!canvas.captureStream)throw Error('Video export is unsupported in this browser. Try Chrome or Edge.');
  const mime=['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('No supported video recording format.');
  stream=canvas.captureStream(30);const track=dest.stream.getAudioTracks()[0].clone();stream.addTrack(track);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000,audioBitsPerSecond:160000});const chunks=[];exporting=true;$('download').hidden=true;
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onerror=()=>{stop(true);$('status').textContent='Recording failed.';};
  rec.onstop=()=>{const cancelled=aborted;stream.getTracks().forEach(t=>t.stop());exporting=false;rec=null;lock(false);if(cancelled||!chunks.length){$('status').textContent='Export canceled or failed.';return;}const type=mime.startsWith('video/mp4')?'video/mp4':'video/webm';if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(new Blob(chunks,{type}));const link=$('download');link.href=videoURL;link.download=($('title').value||'cheese-louise').replace(/[^a-z0-9]+/gi,'-')+'-clip.'+(type.endsWith('mp4')?'mp4':'webm');link.textContent='Download '+(type.endsWith('mp4')?'MP4':'WebM')+' video';link.hidden=false;$('status').textContent='Video ready. Preview the downloaded file before posting.';};
  rec.start();$('status').textContent='Recording '+(b-a).toFixed(1)+' seconds… keep this tab visible.';
 }else $('status').textContent='Previewing cut…';
 await audio.play();tick();
 }catch(e){stop(true);$('status').textContent=e.message||'Playback failed.';}}
$('preview').onclick=()=>run(false);$('export').onclick=()=>run(true);$('stop').onclick=()=>{if(running)stop(true);$('status').textContent='Stopped.';};
for(const id of ['title','start','hook','captions','offset'])$(id).addEventListener('input',draw);draw();
})();