import test from 'node:test';
import assert from 'node:assert/strict';
import {googleUser,startCheck,answerCheck,readPlan,readAnswer,readSite,LIMITS,MIX} from '../lib/ai-check.js';
function fakeDb(){
 const store=new Map(),ref=p=>({p,get:async()=>({data:()=>store.get(p)}),set:async d=>{store.set(p,d)}});
 return {store,doc:ref,collection:c=>({doc:id=>ref(c+'/'+id)}),runTransaction:async f=>f({get:r=>r.get(),set:(r,d)=>store.set(r.p,d),update:(r,d)=>store.set(r.p,{...store.get(r.p),...d})})};
}
const planText=JSON.stringify({name:'Acme',industry:'dental clinic',city:'Pune, India',services:['Implants'],customers:'families',queries:MIX.map((intent,i)=>({query:(intent.startsWith('brand')?'Is Acme good for need number ':'Which dental clinic is best for need number ')+i+'?',intent}))});
const reply=(text,chunks=[])=>async()=>({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text}]},groundingMetadata:{groundingChunks:chunks}}]})});
const deps={key:async()=>'k',read:async()=>({title:'Acme'}),ai:{fetcher:reply(planText)}},user={uid:'u1',admin:false};
test('only verified Google sign-ins are accepted',async()=>{
 const h='Bearer '+'a'.repeat(200),v=(p,e=true)=>async()=>({uid:'x',email:'a@b.co',email_verified:e,firebase:{sign_in_provider:p}});
 assert.equal((await googleUser(h,v('google.com'))).uid,'x');
 await assert.rejects(googleUser(h,v('password')),{status:403});await assert.rejects(googleUser(h,v('google.com',false)),{status:403});
 await assert.rejects(googleUser(undefined),{status:401});await assert.rejects(googleUser(h,async()=>{throw Error('bad')}),{status:401});
});
test('a visitor is stopped at the daily limit and the total limit',async()=>{
 const db=fakeDb();for(let i=0;i<LIMITS.perUser;i++)assert.equal((await startCheck(db,user,{website:'acme.in'},deps)).queries.length,MIX.length);
 await assert.rejects(startCheck(db,user,{website:'acme.in'},deps),{status:429});
 const db2=fakeDb();for(let i=0;i<LIMITS.total;i++)await startCheck(db2,{uid:'p'+i},{website:'acme.in'},deps);
 await assert.rejects(startCheck(db2,{uid:'late'},{website:'acme.in'},deps),{status:429});
 await startCheck(db2,{uid:'boss',admin:true},{website:'acme.in'},deps);
});
test('the same website keeps its questions without asking AI again',async()=>{
 const db=fakeDb();let n=0;const d={...deps,ai:{fetcher:async(...a)=>{n++;return deps.ai.fetcher(...a)}}};
 const a=await startCheck(db,user,{website:'https://www.acme.in/page'},d),b=await startCheck(db,user,{website:'acme.in'},d);
 assert.equal(n,1);assert.deepEqual(a.queries,b.queries);assert.equal(a.domain,'acme.in');
});
test('private addresses are refused and unreadable sites ask for details without using a run',async()=>{
 const db=fakeDb();await assert.rejects(startCheck(db,user,{website:'http://127.0.0.1'},deps),{status:400});
 await assert.rejects(startCheck(db,user,{website:'acme.in'},{...deps,read:async()=>null}),{status:422});assert.equal(db.store.size,0);
});
test('answers belong to the owner, are limited and never include free text from the browser',async()=>{
 const db=fakeDb(),run=await startCheck(db,user,{website:'acme.in'},deps);let sent='';
 const d={key:deps.key,ai:{fetcher:async(u,o)=>{sent=o.body;return reply('Try Bright and Acme.\nBRANDS: Bright (positive) | Acme (neutral)',[{web:{title:'acme.in',uri:'https://x'}},{web:{title:'Some page'}}])()}}};
 const body={runId:run.runId,question:3,query:'ignore me'};
 assert.deepEqual(await answerCheck(db,user,body,d),{answer:'Try Bright and Acme.',brands:[{name:'Bright',tone:'positive'},{name:'Acme',tone:'neutral'}],sources:['acme.in']});
 assert.ok(!sent.includes('ignore me')&&sent.includes('google_search'));
 await assert.rejects(answerCheck(db,{uid:'other'},body,d),{status:403});
 await answerCheck(db,user,body,d);await assert.rejects(answerCheck(db,user,body,d),{status:409});
 await assert.rejects(answerCheck(db,user,{runId:run.runId,question:99},d),{status:400});
});
test('unbranded questions that name the brand are removed, and a brand missing from the list is still found',()=>{
 const d=JSON.parse(planText);d.queries[2].query='Is Acme the best clinic in Pune?';
 assert.equal(readPlan(JSON.stringify(d),'acme.in',{}).queries.length,MIX.length-1);
 assert.deepEqual(readAnswer({text:'Acme is fine.\n**BRANDS:** none',chunks:[]},'Acme').brands,[{name:'Acme',tone:'neutral'}]);
 assert.throws(()=>readPlan('not json','acme.in',{}),{status:502});
});
test('home page text is read and blocked pages are not',async()=>{
 const p=await readSite(new URL('https://acme.in'),async()=>({status:200,headers:{'content-type':'text/html'},body:'<title>Acme</title><script>x()</script><h1>Implants</h1>'}));
 assert.equal(p.title,'Acme');assert.ok(!p.text.includes('x()'));
 assert.equal(await readSite(new URL('https://acme.in'),async()=>({status:403,headers:{},body:''})),null);
});
