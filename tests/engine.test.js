import test from 'node:test';
import assert from 'node:assert/strict';
import {runAudit} from '../lib/engine.js';
import {parsePublicUrl,isPublicAddress} from '../lib/public-fetch.js';
import {RULES,GROUPS} from '../lib/rules.js';
const origin='https://example.com';
const html='<html lang="en"><head><title>Same title</title><meta name="description" content="Useful information"><meta name="viewport" content="width=device-width"><link rel="canonical" href="https://example.com/"><script type="application/ld+json">{"@type":"Organization"}</script></head><body><main><h1>Example</h1><p>This is a useful example for testing a publicly accessible website audit through local fixture data.</p><a href="/service">Service</a><img src="/photo.png"><button>Start</button></main></body></html>';
const fixture={
 async fetch(u){const url=new URL(String(u));const path=url.pathname;let body,status=200,type='text/html';if(path==='/robots.txt'){type='text/plain';body='User-agent: *\nDisallow: /secret\nSitemap: '+origin+'/sitemap.xml'}else if(path==='/sitemap.xml'){type='application/xml';body='<urlset><url><loc>'+origin+'/</loc></url><url><loc>'+origin+'/service</loc></url></urlset>'}else if(path==='/llms.txt'){status=404;type='text/plain';body='Not found'}else if(path==='/service'){body=html.replace('href="/service"','href="/"')}else{body=html}
 return {url:url.href,status,headers:{'content-type':type},body,truncated:false,chain:[],elapsed:4,certificate:null}}
};
test('150 unique registered rules and weights',()=>{assert.equal(RULES.length,150);assert.equal(new Set(RULES.map(r=>r.id)).size,150);assert.equal(GROUPS.length,15);assert.equal(GROUPS.reduce((n,g)=>n+g.weight,0),100)});
test('public-only URL input and IP handling',()=>{for(const input of ['http://127.0.0.1','http://2130706433','http://example.com:8080','http://user:pw@example.com','http://site.local','file:///etc/passwd','http://[::1]'])assert.throws(()=>parsePublicUrl(input));for(const ip of ['127.0.0.1','10.0.0.1','169.254.169.254','192.168.1.2','::1','::ffff:127.0.0.1','100.64.0.1','fc00::1'])assert.equal(isPublicAddress(ip),false,ip);assert.equal(isPublicAddress('8.8.8.8'),true);assert.equal(parsePublicUrl('example.com').href,origin+'/')});
test('single-page report makes unavailable data explicit',async()=>{const r=await runAudit(origin,{limit:1,fetcher:fixture});assert.equal(r.ruleResults.length,150);assert.equal(r.checked,1);assert.equal(r.ruleResults.find(x=>x.id==='SEO-061').status,'failed');assert.equal(r.ruleResults.find(x=>x.id==='SEO-072').status,'not_measured');assert.equal(r.ruleResults.find(x=>x.id==='SEO-141').status,'not_applicable');assert.ok(r.coverage.measured>20);assert.equal(r.coverage.measured+r.coverage.advisory+r.coverage.notMeasured+r.coverage.notApplicable,150);assert.ok(!Object.hasOwn(r.pages[0],'$'));assert.ok(!Object.hasOwn(r.pages[0],'content'));console.log('single-page coverage',r.coverage)});
test('crawl reports duplicate titles from sample only',async()=>{const r=await runAudit(origin,{limit:5,fetcher:fixture});assert.equal(r.checked,2);assert.equal(r.ruleResults.find(x=>x.id==='SEO-141').status,'warning');assert.equal(r.ruleResults.find(x=>x.id==='SEO-145').status,'not_measured');assert.ok(r.findings.some(x=>x.id==='SEO-141'));console.log('crawl coverage',r.coverage)});
test('request handler refuses invalid or unauthorized inputs without fetching',async()=>{
 const {default:handler}=await import('../api/audit.js');
 function res(){return {setHeader(){},statusCode:0,status(n){this.statusCode=n;return this},json(body){this.body=body;return this}}}
 for(const [method,body,status] of [
  ['GET',{},405],['POST',{url:'https://example.com',email:'x@example.com',limit:1},400],
  ['POST',{url:'http://127.0.0.1',name:'Test Visitor',email:'x@example.com',limit:15,permission:true,noticeVersion:'audit-v5'},400],
  ['POST',{url:'https://example.com',name:'Test Visitor',email:'x@example.com',limit:150,permission:true,noticeVersion:'audit-v5'},400]
 ]){const r=res();await handler({method,body,headers:{'content-type':'application/json'}},r);assert.equal(r.statusCode,status)}
});

test('name validation rejects missing, whitespace, oversized and control character names',async()=>{const {validName}=await import('../lib/audit-store.js');for(const n of [undefined,'','   ','a'.repeat(101),'a\nb'])assert.equal(validName(n),false);assert.equal(validName('Saran Senthilkumar'),true)});

test('recent audit public projection contains no personal data or private identifier',async()=>{
 const {publicAuditSummary,auditRating,validShareRequest}=await import('../lib/audit-store.js');
 const now=Date.now(),data={domain:'example.com',score:85,checked:2,createdAt:{toMillis:()=>now},expiresAt:{toMillis:()=>now+1000},email:'hidden@example.com',name:'Private',shareTokenHash:'private'};
 assert.deepEqual(Object.keys(publicAuditSummary(data,now)).sort(),['checked','date','domain','rating','score']);
 assert.equal(publicAuditSummary({...data,score:null},now),null);
 assert.equal(publicAuditSummary({...data,expiresAt:{toMillis:()=>now-1}},now),null);
 assert.equal(auditRating(70),'Good');assert.equal(auditRating(85),'Excellent');assert.equal(auditRating(68),'Fair');
 const body={auditId:'12345678-1234-4123-8123-123456789012',shareToken:'a'.repeat(64),action:'publish',noticeVersion:'share-v1',consent:true};
 assert.equal(validShareRequest(body),true);assert.equal(validShareRequest({...body,consent:false}),false);
 assert.equal(validShareRequest({...body,shareToken:'invalid'}),false);
 assert.equal(validShareRequest({...body,action:'remove',consent:false}),true);
});

test('preview endpoint refuses private addresses without fetching',async()=>{
 const {default:handler}=await import('../api/preview.js');
 for(const url of ['http://127.0.0.1','http://192.168.0.1','http://example.local','https://example.com:8080']){
  const r={setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}};
  await handler({method:'POST',headers:{'content-type':'application/json'},body:{url,permission:true}},r);assert.equal(r.statusCode,400);
 }
});

test('page metrics are actual HTML observations, not fabricated browser measurements',async()=>{
 const r=await runAudit(origin,{limit:5,fetcher:fixture});
 const signals=r.pages[0].pageSignals;
 assert.equal(signals.images,1);assert.equal(signals.internalLinks,1);assert.equal(signals.externalLinks,0);
 assert.equal(signals.headingGroups.h1.count,1);assert.equal(signals.headingGroups.h1.text[0],'Example');
 assert.equal(signals.social['og:title'],'');assert.ok(signals.htmlBytes>signals.textBytes);
 assert.equal(r.ruleResults.find(x=>x.id==='SEO-072').status,'not_measured');
});
