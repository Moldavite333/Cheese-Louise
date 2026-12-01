import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBrief,buildStoryPacket,buildChatGPTBrief,repeatedLines,sourceLinks} from '../supabase/functions/grit-lyrics/engine.mjs';
import {createHandler} from '../supabase/functions/grit-lyrics/handler.mjs';
const movie={title:'Christmas at the Catnip Cafe',year:2025,summary:'A woman opens a cat cafe and works with a local veterinarian to find homes for rescued cats before Christmas.'};
const song={status:'ready',title:'A Table for the Strays',angle:'The cats witness a rescue',story_details:['cat cafe','veterinarian','rescue cats','Christmas adoptions'],lyrics:'[Verse 1]\n'+Array.from({length:20},(_,i)=>'The rescued cat studies the veterinarian and the cafe window '+i).join('\n'),question:''};
const response=value=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
function setup({key=true,member=true,responses=[song],providerStatus=200}={}){
 const calls=[];let n=0;
 const handler=createHandler({env:name=>({OPENAI_API_KEY:key?'server-only-secret':'',SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_ANON_KEY:'anon'}[name]),fetcher:async(url,options)=>{
  calls.push({url,options});if(url.endsWith('/auth/v1/user'))return response({id:'user-a'});
  if(url.includes('/rest/v1/'))return response(member?[{workspace_id:'workspace-a'}]:[]);
  if(url==='https://api.openai.com/v1/responses'){if(providerStatus!==200)return new Response('private provider error',{status:providerStatus});return response({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(responses[Math.min(n++,responses.length-1)])}]}]})}
  throw Error('Unexpected URL '+url);
 }});
 const call=body=>handler(new Request('https://fixture/grit-lyrics',{method:'POST',headers:{Authorization:'Bearer signed-user-token'},body:JSON.stringify({workspace_id:'workspace-a',movie,research:{},action:'generate',...body})}));return {handler,call,calls};
}
test('song brief includes actual story, characters, Watch Along notes and previous songs, not a title-swapped template',()=>{
 const a=buildBrief({movie:{...movie,characters:[{name:'Ada',actor:'Actor'}],watch_notes:'The cats choose the Christmas tree.',notes:'The adoption paperwork makes no sense.'},details:'The vet is afraid of cats.',history:[{lyrics:'My previous unique hook belongs to another movie'}]});
 for(const text of ['Catnip Cafe','Ada','Christmas tree','adoption paperwork','afraid of cats','previous unique hook'])assert.ok(a.prompt.includes(text));
 assert.ok(a.prompt.includes('four distinct concrete movie details'));assert.notEqual(a.prompt,buildBrief({movie:{title:'Forgotten Holiday',summary:'A woman pretends not to know her husband.'}}).prompt);
});
test('repetition guard catches prior songs and old canned choruses while allowing a new chorus inside one song',()=>{
 assert.equal(repeatedLines('My brand new hook\nMy brand new hook',[]).length,0);
 assert.equal(repeatedLines('REALITY packed up and romance took the wheel!',[]).length,1);
 assert.equal(repeatedLines('The cat ate the Christmas adoption forms',[{lyrics:'The cat ate the Christmas adoption forms'}]).length,1);
});
test('only HTTPS research links survive and provider citations are retained',()=>{
 const sources=sourceLinks({output:[{type:'web_search_call',action:{sources:[{url:'https://example.com/plot',title:'Plot'}]}},{type:'message',content:[{annotations:[{type:'url_citation',url:'javascript:alert(1)'},{type:'url_citation',url:'https://example.com/plot'}]}]}]});assert.equal(sources.length,1);
});
test('generation checks real user and workspace membership before spending API credit',async()=>{
 const h=setup({member:false});assert.equal((await h.call({})).status,403);assert.ok(!h.calls.some(x=>x.url.includes('openai')));
 assert.equal((await h.handler(new Request('https://fixture/grit',{method:'POST',body:'{}'}))).status,401);
});
test('generation disabled even with a key; research never spends AI credit',async()=>{
 for(const key of [true,false]){
  const h=setup({key});const r=await h.call({});assert.equal(r.status,410);assert.match((await r.json()).error,/ChatGPT/);
  const health=await (await h.handler(new Request('https://fixture/grit'))).json();assert.equal(health.ai_enabled,false);assert.equal(health.version,3);
  assert.equal((await h.call({action:'research',web_research:true})).status,200);assert.ok(!h.calls.some(x=>x.url.includes('openai')));
 }
});
test('local story packet and songwriting handoff',()=>{
 const input={movie:{...movie,notes:'Missing form',watch_notes:'Cats steal the wreath',characters:[{name:'Ada',actor:'Actor'}],traits:['Meet Cute']},details:'Final adoption',history:[{lyrics:'Prior hook'}]};
 const packet=buildStoryPacket(input),brief=buildChatGPTBrief(input);
 for(const value of ['Catnip Cafe','Missing form','steal the wreath','Ada','Meet Cute','Final adoption'])assert.ok(packet.includes(value));
 assert.ok(!packet.includes('Prior hook'));assert.ok(brief.includes('Prior hook'));assert.ok(brief.includes('slide guitar'));
});
test('research verifies title and year before attaching public reviews or character details',async()=>{
 for(const wrongMovie of [false,true]){
  const handler=createHandler({env:name=>({TMDB_READ_ACCESS_TOKEN:'movie-token',SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_ANON_KEY:'anon'}[name]),fetcher:async url=>{
   if(url.endsWith('/auth/v1/user'))return response({id:'user-a'});
   if(url.includes('/rest/v1/'))return response([{workspace_id:'workspace-a'}]);
   if(url.includes('api.themoviedb.org'))return response({title:wrongMovie?'A Different Christmas':movie.title,release_date:'2025-11-01',overview:'A veterinarian and a cafe owner plan a Christmas adoption event.',credits:{cast:[{name:'Actor',character:'Ada'}]},reviews:{results:[{author:'Viewer',content:'The adoption event has a ridiculous budget.',url:'https://www.themoviedb.org/review/test'}]}});
   throw Error('Unexpected research URL');
  }});
  const r=await handler(new Request('https://fixture/grit',{method:'POST',headers:{Authorization:'Bearer token'},body:JSON.stringify({action:'research',workspace_id:'workspace-a',movie:{...movie,tmdb_id:123}})}));
  assert.equal(r.status,200);const result=(await r.json()).research;
  assert.equal(result.reviews.length,wrongMovie?0:1);assert.equal(result.characters.length,wrongMovie?0:1);
  if(!wrongMovie){assert.match(result.reviews[0].kind,/opinion/);assert.ok(result.sources.some(s=>s.url.includes('/review/')))}
 }
});
