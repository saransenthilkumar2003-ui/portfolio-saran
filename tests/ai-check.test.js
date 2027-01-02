import test from 'node:test';
import assert from 'node:assert/strict';
import {googleUser,startCheck,readPlan,readSite,LIMITS,MIX} from '../lib/ai-check.js';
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
test('past the daily limits a check still starts, without using AI',async()=>{
 const db=fakeDb();let n=0;const d={...deps,ai:{fetcher:async(...a)=>{n++;return deps.ai.fetcher(...a)}}};
 for(let i=0;i<LIMITS.perUser;i++)assert.equal((await startCheck(db,user,{website:'acme'+i+'.in'},d)).queries.length,MIX.length);
 const r=await startCheck(db,user,{website:'late.in',industry:'clinic'},d);assert.equal(r.queries,null);assert.equal(r.profile.industry,'clinic');assert.equal(r.profile.name,'Late');assert.equal(n,LIMITS.perUser);
 const db2=fakeDb();n=0;for(let i=0;i<LIMITS.total+3;i++)await startCheck(db2,{uid:'p'+i},{website:'acme.in'},d);assert.equal(n,LIMITS.total);
 assert.ok((await startCheck(db2,{uid:'boss',admin:true},{website:'acme.in'},d)).queries);
});
test('a used-up or missing AI key does not stop a check',async()=>{
 const busy={...deps,ai:{fetcher:async()=>({ok:false,status:429,json:async()=>({})})}};
 assert.equal((await startCheck(fakeDb(),user,{website:'acme.in'},busy)).queries,null);
 assert.equal((await startCheck(fakeDb(),user,{website:'acme.in'},{read:deps.read})).queries,null);
});
test('the same website keeps its questions without asking AI again',async()=>{
 const db=fakeDb();let n=0;const d={...deps,ai:{fetcher:async(...a)=>{n++;return deps.ai.fetcher(...a)}}};
 const a=await startCheck(db,user,{website:'https://www.acme.in/page'},d),b=await startCheck(db,user,{website:'acme.in'},d);
 assert.equal(n,1);assert.deepEqual(a.queries,b.queries);assert.equal(a.domain,'acme.in');
});
test('private addresses are refused and unreadable sites do not use AI',async()=>{
 const db=fakeDb();await assert.rejects(startCheck(db,user,{website:'http://127.0.0.1'},deps),{status:400});
 assert.equal((await startCheck(db,user,{website:'acme.in'},{...deps,read:async()=>null})).queries,null);assert.equal(db.store.size,0);
});
test('unbranded questions that name the brand are removed',()=>{
 const d=JSON.parse(planText);d.queries[2].query='Is Acme the best clinic in Pune?';
 assert.equal(readPlan(JSON.stringify(d),'acme.in',{}).queries.length,MIX.length-1);
 assert.throws(()=>readPlan('not json','acme.in',{}),{status:502});
});
test('home page text is read and blocked pages are not',async()=>{
 const p=await readSite(new URL('https://acme.in'),async()=>({status:200,headers:{'content-type':'text/html'},body:'<title>Acme</title><script>x()</script><h1>Implants</h1>'}));
 assert.equal(p.title,'Acme');assert.ok(!p.text.includes('x()'));
 assert.equal(await readSite(new URL('https://acme.in'),async()=>({status:403,headers:{},body:''})),null);
});
