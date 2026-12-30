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
  ['POST',{url:'http://127.0.0.1',email:'x@example.com',limit:1,permission:true,noticeVersion:'audit-v2'},400],
  ['POST',{url:'https://example.com',email:'x@example.com',limit:150,permission:true,noticeVersion:'audit-v2'},400]
 ]){const r=res();await handler({method,body,headers:{'content-type':'application/json'}},r);assert.equal(r.statusCode,status)}
});
