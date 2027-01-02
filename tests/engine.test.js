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
test('crawl reports duplicate titles from sample only',async()=>{const r=await runAudit(origin,{limit:5,fetcher:fixture});assert.equal(r.checked,2);assert.equal(r.ruleResults.find(x=>x.id==='SEO-141').status,'warning');assert.equal(r.ruleResults.find(x=>x.id==='SEO-145').status,'passed');assert.ok(r.findings.some(x=>x.id==='SEO-141'));console.log('crawl coverage',r.coverage)});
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

test('website picture comes from a desktop speed test and must be a real image',async()=>{
 const {pageScreenshot}=await import('../lib/pagespeed.js');let asked;
 const reply=data=>({fetcher:async u=>{asked=new URL(u);return {ok:true,json:async()=>({lighthouseResult:{audits:{'final-screenshot':{details:{data}}}}})}}});
 assert.equal(await pageScreenshot('https://example.com/','KEY',reply('data:image/jpeg;base64,AAAA')),'data:image/jpeg;base64,AAAA');
 assert.equal(asked.searchParams.get('strategy'),'desktop');assert.deepEqual(asked.searchParams.getAll('category'),['performance']);
 for(const bad of [undefined,'https://example.com/a.jpg','data:image/svg+xml;base64,AAAA'])await assert.rejects(pageScreenshot('https://example.com/','KEY',reply(bad)),{status:502});
});

test('page metrics are actual HTML observations, not fabricated browser measurements',async()=>{
 const r=await runAudit(origin,{limit:5,fetcher:fixture});
 const signals=r.pages[0].pageSignals;
 assert.equal(signals.images,1);assert.equal(signals.internalLinks,1);assert.equal(signals.externalLinks,0);
 assert.equal(signals.headingGroups.h1.count,1);assert.equal(signals.headingGroups.h1.text[0],'Example');
 assert.equal(signals.social['og:title'],'');assert.ok(signals.htmlBytes>signals.textBytes);
 assert.equal(r.ruleResults.find(x=>x.id==='SEO-072').status,'not_measured');
});

test('readability follows the Flesch formula, bands and English-only limits',async()=>{
 const {analyseReadability,countSyllables,readingLevel}=await import('../lib/readability.js');
 for(const [w,n] of [['are',1],['use',1],['website',2],['readability',5],['created',3],['table',2],['PDF',3]])assert.equal(countSyllables(w),n,w);
 assert.equal(readingLevel(60).grade,'8th–9th grade');assert.equal(readingLevel(70).grade,'8th–9th grade');assert.equal(readingLevel(71).grade,'7th grade');assert.equal(readingLevel(59).grade,'10th–12th grade');
 const easy=analyseReadability(['The dog ran to the park and sat in the sun. '.repeat(12)]);
 // 11 words and 11 syllables per sentence: 206.835 - 11.165 - 84.6 = 111, capped at 100.
 assert.equal(easy.score,100);assert.equal(easy.wordsPerSentence,11);
 const {load}=await import('cheerio'),{readableBlocks}=await import('../lib/readability.js');const $=load('<main><h2>Title</h2><p>First <a href="/a">linked</a> text.</p><p><a href="/a">Home</a><a href="/b">Blog</a></p><nav>Menu</nav><button>Go</button><ul><li>List item</li></ul></main>');
 assert.deepEqual(readableBlocks($,$('main')),['First linked text.','List item']);
 assert.equal(analyseReadability(['We sell shoes. They are good.']).score,null);
 assert.match(analyseReadability(['यह एक परीक्षण वाक्य है और इसमें कई शब्द हैं। '.repeat(20)]).reason,/English/);
});

test('speed tests need a matching audit, stay within the limit and never expose the key',async()=>{
 const {createHash}=await import('node:crypto');const {validSpeedRequest,claimSpeedTest,pageSpeedKey,runPageSpeed,parsePageSpeed,MAX_TESTS}=await import('../lib/pagespeed.js');
 const token='a'.repeat(64),body={auditId:'12345678-1234-4123-8123-123456789012',shareToken:token,device:'mobile',url:'https://example.com/'};
 assert.equal(validSpeedRequest(body),true);assert.equal(validSpeedRequest({...body,device:'tv'}),false);assert.equal(validSpeedRequest({...body,shareToken:'x'}),false);
 const run={domain:'example.com',shareTokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:{toMillis:()=>Date.now()+1000},speedTests:MAX_TESTS-1};
 const db={collection:()=>({doc:()=>({})}),runTransaction:f=>f({get:async()=>({data:()=>run}),update:(_,v)=>Object.assign(run,v)}),doc:p=>({get:async()=>({data:()=>p==='config/ai'?{psi:'SECRET-KEY'}:null})})};
 await assert.rejects(claimSpeedTest(db,body,'other.com'),{status:403});await assert.rejects(claimSpeedTest(db,{...body,shareToken:'b'.repeat(64)},'example.com'),{status:403});
 await claimSpeedTest(db,body,'www.example.com');assert.equal(run.speedTests,MAX_TESTS);await assert.rejects(claimSpeedTest(db,body,'example.com'),{status:429});
 assert.equal(await pageSpeedKey(db),'SECRET-KEY');
 for(const [status,message,expected] of [[429,'Quota',429],[403,'Requests from referer SECRET-KEY are blocked',503],[400,'Lighthouse returned error: NO_FCP',502]])await assert.rejects(runPageSpeed(body.url,'mobile','SECRET-KEY',{fetcher:async()=>({ok:false,status,json:async()=>({error:{message}})})}),e=>e.status===expected&&!e.message.includes('SECRET'));
 assert.throws(()=>parsePageSpeed({}),{status:502});
 const ok=parsePageSpeed({lighthouseResult:{categories:{performance:{title:'Performance',score:.42,auditRefs:[{id:'x',group:'diagnostics'}]}},audits:{x:{title:'Slow `thing`',description:'Fix it. [Learn more](https://a.b).',score:.2,scoreDisplayMode:'metricSavings'}}}});
 assert.equal(ok.categories[0].score,42);assert.deepEqual([ok.categories[0].issues[0].title,ok.categories[0].issues[0].detail],['Slow thing','Fix it.']);
});

test('image checks measure status, size, format and loading, and skip hosts that block bots',async()=>{
 const {imageInfo,isBroken,isBlocked,compressionSaving}=await import('../lib/images.js');
 const png=Buffer.alloc(33);png.writeUInt32BE(0x89504e47,0);png.writeUInt32BE(1200,16);png.writeUInt32BE(800,20);assert.deepEqual(imageInfo(png),{format:'PNG',width:1200,height:800});
 assert.equal(isBroken({status:404}),true);assert.equal(isBroken({status:403}),false);assert.equal(isBlocked({status:0,error:'No answer'}),true);assert.equal(isBroken({status:200,page:true}),true);
 assert.equal(compressionSaving({format:'JPEG',size:500000,width:1000,height:1000}),250000);assert.equal(compressionSaving({format:'JPEG',size:200000,width:1000,height:1000}),0);
 const files={'/ok.webp':{status:200,size:20000,format:'WebP',width:600,height:400},'/big.png':{status:200,size:900000,format:'PNG',width:2400,height:1600},'/gone.jpg':{status:404},'/blocked.jpg':{status:403}};
 const imgs='<img src="/ok.webp" alt="A red shoe" loading="lazy" width="600" height="400">'+['big.png','gone.jpg','blocked.jpg','ok.webp','ok.webp'].map(f=>'<img src="/'+f+'" alt="IMG_2041.jpg">').join('')+'<img src="https://t.example.org/p" width="1" height="1">';
 const site={async fetch(u){const r=await fixture.fetch(u);if(r.headers['content-type']==='text/html')r.body=r.body.replace('<img src="/photo.png">',imgs);return r}};
 const r=await runAudit(origin,{limit:1,fetcher:site,imageProbe:async u=>files[new URL(u).pathname]}),get=n=>r.ruleResults.find(x=>x.id==='SEO-0'+n);
 assert.deepEqual([62,63,64,65,66,68,69,70].map(n=>get(n).status),['warning','failed','warning','passed','warning','warning','warning','warning']);
 assert.match(get(63).evidence,/^1 broken of 3 images checked\. 1 could not be checked/);assert.equal(r.findings.find(f=>f.id==='SEO-064').items[0],origin+'/big.png (879 KB)');
 const none=await runAudit(origin,{limit:1,fetcher:fixture});assert.equal(none.ruleResults.find(x=>x.id==='SEO-063').status,'not_measured');
});

test('extra checks: links, redirects, parity, compression, caching, schema and Lighthouse',async()=>{
 const {parsePageSpeed}=await import('../lib/pagespeed.js'),{similarPages}=await import('../lib/extra-checks.js');
 const html='<!doctype html><html lang="en"><head><title>Red running shoes guide</title><meta name="description" content="Shoes"><meta name="viewport" content="width=device-width"><link rel="canonical" href="https://example.com/"><link rel="stylesheet" href="/a.css"><script src="/a.js"></script><script type="application/ld+json">{"@graph":[{"@type":"Article","headline":"Hidden headline","author":"A"},{"@type":"Organization","@id":"#o","name":"Shop","telephone":"+91 98765 43210"}]}</script></head><body><main><h1>Red running shoes</h1><h2>How do shoes fit?</h2><p>'+'Shoes should fit well and leave a little space at the front of the foot. '.repeat(12)+'</p><ul><li>One</li></ul><a href="/gone">Old page</a><a href="/moved">Moved page</a><a href="https://dead.example.org/x">Dead</a><a href="https://shy.example.org/x">Shy</a><div style="width:900px" aria-lable="x">Wide</div></main></body></html>';
 const site={async fetch(u){const r=await fixture.fetch(u);if(new URL(String(u)).pathname==='/')r.body=html;return r}},H=(status,headers={},body='')=>({status,headers,body:Buffer.from(body),location:headers.location||'',url:''});
 const ask=async(u,o)=>{const x=new URL(u);if(x.protocol==='http:')return H(301,{location:'https://example.com/'});if(x.hostname==='www.example.com')return {status:0,error:'address not found'};if(x.hostname==='dead.example.org')return H(404);if(x.hostname==='shy.example.org')return H(403);if(x.pathname==='/gone')return H(410);if(x.pathname==='/moved')return H(301,{location:'https://example.com/service'});if(x.pathname==='/a.css')return {...H(200,{'cache-control':'max-age=60'},'a:focus{outline:none} p{font-size:10px}')};if(x.pathname==='/a.js')return H(200,{'cache-control':'public, max-age=31536000'});return H(200,{'content-type':'text/html'},html.replace('Red running shoes guide','Mobile title').replace(/Shoes should fit well[^<]*/,'Short.'))};
 const speed=parsePageSpeed({loadingExperience:{metrics:{INTERACTION_TO_NEXT_PAINT:{percentile:620,category:'SLOW'}}},lighthouseResult:{categories:{performance:{title:'Performance',score:.4,auditRefs:[]}},audits:{'largest-contentful-paint':{title:'LCP',displayValue:'5.1 s',score:.2},'color-contrast':{title:'c',score:0,scoreDisplayMode:'binary',details:{items:[{node:{snippet:'<p class="pale">'}}]}},'unused-javascript':{title:'j',score:1,scoreDisplayMode:'metricSavings'},'target-size':{title:'t',score:null,scoreDisplayMode:'notApplicable'}}}});
 const r=await runAudit(origin,{limit:1,fetcher:site,ask,lighthouse:Promise.resolve(speed)}),get=n=>r.ruleResults.find(x=>x.id==='SEO-'+String(n).padStart(3,'0')),st=Object.fromEntries([29,30,36,43,46,47,52,53,54,71,72,78,79,81,82,86,87,88,89,91,92,95,96,97,104,114,118,119,127].map(n=>[n,get(n).status]));
 assert.deepEqual(st,{29:'passed',30:'passed',36:'passed',43:'not_applicable',46:'warning',47:'passed',52:'failed',53:'warning',54:'warning',71:'failed',72:'failed',78:'warning',79:'passed',81:'warning',82:'warning',86:'passed',87:'warning',88:'warning',89:'not_applicable',91:'failed',92:'failed',95:'passed',96:'failed',97:'warning',104:'passed',114:'warning',118:'warning',119:'warning',127:'warning'});
 assert.match(get(53).evidence,/^1 broken of 1 external links checked\. 1 could not be checked/);assert.deepEqual(r.findings.find(f=>f.id==='SEO-114').items,['<p class="pale">']);
 assert.equal(r.speed.device,'mobile');assert.equal(r.speed.data.checks,undefined);
 const text='one two three four five six seven eight nine ten '.repeat(1)+Array.from({length:60},(_,i)=>'word'+String.fromCharCode(97+i%26)+String.fromCharCode(97+i%7)).join(' ');
 assert.equal(similarPages([{url:'a',content:text},{url:'b',content:text+' extra'},{url:'c',content:text.split(' ').reverse().join(' ')}]).pairs.length,1);
});

test('SVG titles, image preview rules and pages hidden from Google are read correctly',async()=>{
 const at=async(change,robots)=>runAudit(origin,{limit:1,fetcher:{async fetch(u){const r=await fixture.fetch(u),p=new URL(String(u)).pathname;if(p==='/')r.body=change(r.body);if(p==='/robots.txt'&&robots)r.body=robots;return r}}}),rule=(r,n)=>r.ruleResults.find(x=>x.id==='SEO-0'+n);
 const svg=await at(h=>h.replace('<h1>','<svg><title>Menu</title></svg><svg><title>Search</title></svg><h1>'));assert.equal(rule(svg,19).status,'passed');
 const two=await at(h=>h.replace('</title>','</title><title>Second</title>'));assert.equal(rule(two,19).status,'failed');
 const preview=await at(h=>h.replace('<title>','<meta name="robots" content="index, follow, max-image-preview:none"><title>'));assert.equal(rule(preview,'06').status,'passed');assert.equal(preview.pages[0].noindex,false);assert.ok(preview.score>49);
 for(const v of ['noindex','none','nofollow, none']){const r=await at(h=>h.replace('<title>','<meta name="robots" content="'+v+'"><title>'));assert.equal(r.findings.find(f=>f.id==='SEO-006').priority,'High',v);assert.ok(r.score<=49)}
 const blocked=await at(h=>h,'User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nAllow: /');assert.equal(blocked.findings.find(f=>f.id==='SEO-004').priority,'High');assert.ok(blocked.score<=49);
});

test('audit-v7 needs no email, while older notices still do',async()=>{
 const {default:handler}=await import('../api/audit.js');
 const send=async body=>{const r={setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}};await handler({method:'POST',headers:{'content-type':'application/json'},body},r);return r};
 const base={url:'http://127.0.0.1',limit:15,permission:true};
 // A private address is refused after the details check, so its message shows that the details were accepted.
 const accepted=await send({...base,noticeVersion:'audit-v7'}),old=await send({...base,noticeVersion:'audit-v6'});
 assert.equal(accepted.statusCode,400);assert.doesNotMatch(accepted.body.error,/email/i);
 assert.equal(old.statusCode,400);assert.match(old.body.error,/email/i);
});

test('a lead is saved only with the report token, and newsletter consent only when ticked',async()=>{
 const {validLeadRequest,saveLead}=await import('../lib/audit-store.js'),{createHash}=await import('node:crypto');
 const token='a'.repeat(64),body={auditId:'12345678-1234-4123-8123-123456789012',shareToken:token,email:' Visitor@Example.com ',name:'',noticeVersion:'audit-v7'};
 assert.equal(validLeadRequest(body),true);assert.equal(validLeadRequest({...body,email:'nope'}),false);assert.equal(validLeadRequest({...body,name:'a\nb'}),false);
 const run={domain:'example.com',shareNoticeVersion:'share-v1',shareTokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:{toMillis:()=>Date.now()+1000}};
 const db=(data,writes)=>({collection:name=>({doc:id=>({name,id})}),runTransaction:fn=>fn({get:async()=>({data:()=>data}),set:(ref,value)=>writes.push([ref.name,value])})});
 let writes=[];assert.deepEqual(await saveLead(body,db(run,writes)),{authorized:true});
 assert.equal(writes[0][0],'publicAuditLeads');assert.equal(writes[0][1].email,'visitor@example.com');assert.equal(writes[0][1].newsletterOptIn,false);assert.equal(writes[0][1].newsletterConsentAt,null);assert.equal(writes[0][1].expiresAt,run.expiresAt);
 writes=[];assert.deepEqual(await saveLead({...body,shareToken:'b'.repeat(64)},db(run,writes)),{authorized:false});
 assert.deepEqual(await saveLead(body,db({...run,expiresAt:{toMillis:()=>Date.now()-1}},writes)),{authorized:false});
 assert.deepEqual(await saveLead(body,db(undefined,writes)),{authorized:false});assert.equal(writes.length,0);
});

test('the PDF report is a valid file with its charts, action plan and every check',async()=>{
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');const box={window:{},URL,Blob,Uint8Array};vm.runInNewContext(readFileSync(new URL('../audit/report-pdf.js',import.meta.url),'utf8'),box);
 const report=await runAudit(origin,{limit:2,fetcher:fixture}),groups=[...new Set(report.ruleResults.map(r=>r.category))].map(name=>({name,checks:report.ruleResults.filter(r=>r.category===name)}));
 const issues=report.findings.map(f=>({name:f.issue,category:f.category,priority:f.priority,found:f.evidence,fix:f.fix,gain:1,pages:[f.url],list:[f]}));
 const make=async(r,i)=>Buffer.from(await box.window.auditPdf({report:r,groups,issues:i}).arrayBuffer()).toString('latin1');
 const pdf=await make(report,issues),at=Number(/startxref\n(\d+)/.exec(pdf)[1]);
 assert.ok(pdf.startsWith('%PDF-1.4'));assert.equal(pdf.slice(at,at+4),'xref');for(const m of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n/g))assert.equal(pdf.slice(m.index+m[0].length+Number(m[1]),m.index+m[0].length+Number(m[1])+10),'\nendstream');
 for(const text of ['(Scores by area)','(Action plan)','(All 150 checks)','(Page 1 of '])assert.ok(pdf.includes(text),text);
 const empty=await make({...report,score:null,checked:0,findings:[],categoryScores:report.categoryScores.map(c=>({...c,score:null,measured:0})),pages:[{url:origin+'/',status:0,html:false}]},[]);assert.ok(empty.includes('Not measured'));assert.ok(!/NaN|undefined/.test(empty+pdf));
});
