import {clean,normalize} from './engine.mjs';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
class Problem extends Error{constructor(message,status=400){super(message);this.status=status;}}
export function createHandler({env,fetcher=fetch,now=()=>Date.now()}){
 const usage=new Map();
 async function request(url,options={}){return fetcher(url,{...options,signal:AbortSignal.timeout(65000)});}
 async function tmdb(path){const r=await request('https://api.themoviedb.org/3'+path,{headers:{Authorization:'Bearer '+env('TMDB_READ_ACCESS_TOKEN'),accept:'application/json'}});if(!r.ok)throw new Problem('Movie research provider is unavailable.',502);return r.json();}
 async function research(movie){
  const result={overview:'',characters:[],reviews:[],sources:[],warnings:[]};
  if(env('TMDB_READ_ACCESS_TOKEN'))try{
   let id=Number(movie.tmdb_id),type=movie.tmdb_type==='tv'?'tv':'movie';
   if(!Number.isSafeInteger(id)||id<=0){
    const year=clean(movie.year||String(movie.premiere_date||movie.release_date||'').slice(0,4),4);
    const q=new URLSearchParams({query:clean(movie.title,180),include_adult:'false',language:'en-US'});if(year)q.set('year',year);
    const found=await tmdb('/search/movie?'+q);const exact=(found.results||[]).filter(m=>normalize(m.title)===normalize(movie.title)&&(!year||String(m.release_date||'').slice(0,4)===year));
    if(exact.length===1)id=exact[0].id;else result.warnings.push('No unambiguous movie record matched the title and year.');
   }
   if(Number.isSafeInteger(id)&&id>0){
    const m=await tmdb('/'+type+'/'+id+'?append_to_response=credits,reviews&language=en-US');
    const year=clean(movie.year||String(movie.premiere_date||movie.release_date||'').slice(0,4),4);
    if(normalize(m.title||m.name)!==normalize(movie.title)||(year&&String(m.release_date||m.first_air_date||'').slice(0,4)!==year))throw new Error('Movie identity mismatch');
    result.overview=clean(m.overview,12000);result.characters=(m.credits?.cast||[]).slice(0,10).map(c=>({name:clean(c.character,100),actor:clean(c.name,100)}));
    result.reviews=(m.reviews?.results||[]).slice(0,3).map(r=>({text:clean(r.content,1800),url:r.url,author:clean(r.author,100),kind:'viewer opinion, not verified plot'}));
    result.sources.push({title:'TMDB movie synopsis and credits',url:'https://www.themoviedb.org/'+type+'/'+id});
    for(const r of result.reviews)result.sources.push({title:'TMDB viewer review by '+r.author,url:r.url});
   }
  }catch{result.warnings.push('Could not verify additional movie details; existing notes are still available.');}
  if(!env('TMDB_READ_ACCESS_TOKEN'))result.warnings.push('TMDB details are not connected. Use existing HQ notes and source links.');
  return result;
 }
 return async req=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
  // Public readiness only. Every data/research/generation operation below validates a real user.
  if(req.method==='GET')return json({ready:false,ai_enabled:false,movie_research_ready:!!env('TMDB_READ_ACCESS_TOKEN'),version:3});
  if(req.method!=='POST')return json({error:'POST required'},405);
  try{
   const auth=req.headers.get('Authorization')||'';if(!/^Bearer\s+\S+$/i.test(auth))throw new Problem('Sign in to HQ first.',401);
   const headers={Authorization:auth,apikey:env('SUPABASE_ANON_KEY')||''};
   const userResult=await request(env('SUPABASE_URL')+'/auth/v1/user',{headers});if(!userResult.ok)throw new Problem('Sign in to HQ again.',401);
   const user=await userResult.json();if(!user.id)throw new Problem('Sign in to HQ first.',401);
   const raw=await req.text();if(raw.length>100000)throw new Problem('Movie material is too long. Shorten the added details.',413);
   let input;try{input=JSON.parse(raw)}catch{throw new Problem('Invalid movie request.');}
   if(!input.workspace_id||!input.movie?.title)throw new Problem('Choose a movie in your HQ workspace first.');
   const query=new URLSearchParams({select:'workspace_id',workspace_id:'eq.'+clean(input.workspace_id,80),user_id:'eq.'+user.id,limit:'1'});
   const membership=await request(env('SUPABASE_URL')+'/rest/v1/workspace_members?'+query,{headers});
   if(!membership.ok||!(await membership.json()).length)throw new Problem('This HQ workspace is not available to your account.',403);
   if(input.action==='generate')throw new Problem('Automatic AI songwriting is disabled. Copy your songwriting brief into ChatGPT.',410);
   if(input.action!=='research')throw new Problem('Unknown songwriting action.');
   const bucket=usage.get(user.id)||{at:now(),count:0};if(now()-bucket.at>3600000){bucket.at=now();bucket.count=0;}
   if(bucket.count>=30)throw new Problem('Songwriting request limit reached. Try again in an hour.',429);bucket.count++;usage.set(user.id,bucket);
   if(usage.size>1000)for(const [id,b]of usage)if(now()-b.at>3600000)usage.delete(id);
   return json({research:await research(input.movie)});
  }catch(error){return json({error:error instanceof Problem?error.message:'Songwriting could not finish. Your draft is safe; please try again.'},error instanceof Problem?error.status:500);}
 };
}
