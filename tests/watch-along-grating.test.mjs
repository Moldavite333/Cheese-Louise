import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const state={movies:[{id:'m1',title:"Winter & Love",year:2026,network:'Hallmark',season:'Winter',selectedTraitIds:['t1','t2','t1','missing']},{id:'m2',title:'Next Movie',selectedTraitIds:[]}],traits:[{id:'t1',name:'Meet Cute',category:'Romance',points:5,is_active:true},{id:'t2',name:'Man in flannel',category:'Characters',points:20,is_active:true},{id:'t3',name:'Unselected trope',category:'Other',points:12,is_active:true}]};
const storage=new Map();const status={textContent:''};let copied='',opened='',popupBlocked=false,prompted='',html='';
const ctx={workspace:{id:'test'},state,selectedMovie:'m1',currentTab:'watchalong',session:true,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{clipboard:{writeText:v=>{copied=v;return Promise.resolve()}}},document:{getElementById:id=>id==='watchGratingMemeStatus'?status:null,querySelector:()=>null,querySelectorAll:()=>[]},
open:()=>popupBlocked?null:{location:{replace:url=>{opened=url}}},prompt:(message,brief)=>{prompted=brief},scrollTo(){},esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),render(){},tabs:()=>'<nav></nav>',shell:s=>{html=s},modal:()=>'',topbar:()=>''};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL('../watch-along.js',import.meta.url),'utf8'),ctx);
test('Watch Along exports current Cheese Grating to ChatGPT with clipboard fallback',async()=>{
ctx.render();
assert.match(html,/Cheese Grating: 25 points/);
assert.equal((html.match(/Create Cheese Grating Meme in ChatGPT/g)||[]).length,1);
await ctx.watchAlongCreateGratingMeme();
let q=new URL(opened).searchParams.get('q');
assert.equal(q,copied);
assert.match(q,/MOVIE: Winter & Love \(2026\)/);
assert.match(q,/CHEESE GRATING: 25 points/);
assert.match(q,/CHECKED TROPES: 2/);
assert.match(q,/Meet Cute: \+5 points/);
assert.match(q,/Man in flannel: \+20 points/);
assert.doesNotMatch(q,/Unselected trope/);
assert.equal((q.match(/Meet Cute: /g)||[]).length,1);
assert.match(status.textContent,/ChatGPT opened/);
// Recompute at click time, without reloading or using stale markup.
storage.set('cheeseLouise:watchAlong:test:draft:m1',JSON.stringify({traitIds:['t3']}));
await ctx.watchAlongCreateGratingMeme();
assert.match(copied,/CHEESE GRATING: 12 points/);assert.doesNotMatch(copied,/Meet Cute: /);
// A different movie gets its own live tally.
ctx.watchAlongChangeMovie('m2');
await ctx.watchAlongCreateGratingMeme();
assert.match(copied,/MOVIE: Next Movie/);assert.match(copied,/CHEESE GRATING: 0 points/);
assert.match(copied,/None checked yet/);
popupBlocked=true;await ctx.watchAlongCreateGratingMeme();assert.match(status.textContent,/browser blocked the new tab/);
popupBlocked=false;
state.traits.push({id:'huge',name:'x'.repeat(8000),points:3,is_active:true});
storage.set('cheeseLouise:watchAlong:test:draft:m2',JSON.stringify({traitIds:['huge']}));
await ctx.watchAlongCreateGratingMeme();
assert.equal(opened,'https://chatgpt.com/');assert.ok(copied.length>8000);assert.match(status.textContent,/Paste the full grading brief/);
ctx.navigator.clipboard.writeText=()=>Promise.reject(new Error('clipboard denied'));
await ctx.watchAlongCreateGratingMeme();assert.ok(prompted.length>8000);
});
