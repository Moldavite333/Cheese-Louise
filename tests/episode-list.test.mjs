import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const js = readFileSync(new URL('../episode-list.js', import.meta.url), 'utf8');
function setup(){
  const env = {
    window:{}, workspace:{id:'one'}, session:{user:{id:'host'}},
    URL, document:{getElementById:()=>null},
    fmtDate:v=>v, esc:v=>String(v).replaceAll('<','&lt;').replaceAll('"','&quot;'),
    state:{
      movies:[], cocktails:[{id:'c',name:'Citrus Fizz',ingredients:'4 oz orange juice'}],
      episodes:[
        {id:'d',title:'Draft',status:'watched'},
        {id:'a',title:'The Café',status:'released',release_date:'2026-02-10',cocktail_id:'c',
          release_details:{number:1,nick:0,jenny:2,score:0,song:'A Song',listen:'https://example.org/one'}},
        {id:'b',title:'Second',status:'released',release_date:'2026-02-10',release_details:{number:2}},
        {id:'c',title:'Third',status:'released',release_date:'2026-02-11',release_details:{number:4}},
        {id:'e',title:'<Fourth>',status:'released',release_date:'2026-02-09',
          release_details:{number:40,bingo:'javascript:void(0)'}}
      ]
    }
  };
  vm.runInNewContext(js,env);
  const list = env.window.clEpisodeList;
  list.page();
  return {env,list,ids:()=>Array.from(list.page().matchAll(/data-episode="(.)"/g),m=>m[1])};
}

test('Newest first, episode number breaks ties, work stays separate',()=>{
  const {list,ids}=setup();
  assert.deepEqual(ids(),['c','b','a','e','d']);
  list.select('work');
  assert.deepEqual(ids(),['d']);
  assert.match(list.page(),/Choose a cocktail/);
  list.select('released');
  assert.deepEqual(ids(),['c','b','a','e']);
});

test('Search handles accents, recipe ingredients, songs and exact episode numbers',()=>{
  const {list,ids}=setup();
  for(const search of ['Cafe','Citrus fizz','juice orange','a song','ep 01']){
    list.search(search);
    assert.deepEqual(ids(),['a'],search);
  }
  list.search('Episode 4');
  assert.deepEqual(ids(),['c']);
  list.search('no such episode');
  assert.match(list.page(),/No episodes match/);
});

test('Keep zeroes visible, escape titles, and link only safe episode destinations',()=>{
  const html=setup().list.page();
  assert.match(html,/Nick 0 · Jenny 2/);
  assert.match(html,/<b>0<\/b>/);
  assert.match(html,/&lt;Fourth/);
  assert.doesNotMatch(html,/javascript:|<Fourth>/);
  assert.match(html,/href="https:\/\/example.org\/one"/);
});

test('Do not retain search or filters across workspace changes',()=>{
  const {list,env,ids}=setup();
  list.select('work');
  list.search('draft');
  env.workspace.id='two';
  assert.equal(ids().length,5);
});

test('Release editor keeps other metadata, saves zero and removes cleared fields',()=>{
  const {list,env}=setup();
  env.document.getElementById=id=>({
    value:id==='epArchive-nick'?'0':'',setCustomValidity(){},checkValidity(){return true;}
  });
  const edited=list.readFields({release_details:{nick:3,score:80,extra:'keep'}});
  assert.equal(edited.nick,0);
  assert.ok(!('score' in edited));
  assert.equal(edited.extra,'keep');
});
