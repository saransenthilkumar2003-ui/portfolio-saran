import * as cheerio from 'cheerio';
import robotsParser from 'robots-parser';
import { GROUPS,RULES } from './rules.js';
import {readableBlocks,analyseReadability} from './readability.js';
import {parsePublicUrl,sameSite,createFetcher} from './public-fetch.js';
const normalize=s=>String(s||'').replace(/\s+/g,' ').trim();
const short=s=>normalize(s).slice(0,260);
const abs=(v,b)=>{if(typeof v!=='string'||!v.trim())return null;try{const u=new URL(v,b);u.hash='';return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}};
const uniq=a=>[...new Set(a.filter(Boolean))];
const nameById=new Map(RULES.map(r=>[Number(r.id.slice(4)),r]));
const rank={failed:5,warning:4,advisory:3,passed:2,not_measured:1,not_applicable:0};
const statusValue={passed:1,warning:.5,failed:0};
const metadata=($,n)=>$('meta').filter((_,x)=>String($(x).attr('name')||'').toLowerCase()===n).map((_,x)=>normalize($(x).attr('content'))).get();
const prop=($,n)=>$('meta').filter((_,x)=>String($(x).attr('property')||'').toLowerCase()===n).map((_,x)=>normalize($(x).attr('content'))).get()[0]||'';
function collector(url){
 const result=new Map();
 function put(n,status,evidence,fix='Review the evidence and correct the issue where applicable.'){
  const rule=nameById.get(n);if(!rule)throw Error('Unknown rule '+n);
  result.set(n,{...rule,url,status:rule.advisory&&status!=='not_applicable'&&status!=='not_measured'?'advisory':status,evidence:short(evidence),fix});
 }
 const test=(n,ok,evidence,fix,level='failed')=>put(n,ok?'passed':level,evidence,fix);
 const na=(n,e)=>put(n,'not_applicable',e,'No action required for this page type.');
 const nm=(n,e)=>put(n,'not_measured',e,'Use a suitable data source or manual inspection.');
 // Up to 10 concrete examples per page so the report can show exactly what was found.
 const items=(n,list)=>{const o=result.get(n);if(o&&(o.status==='failed'||o.status==='warning')&&list.length){o.items=list.slice(0,10).map(short);o.itemTotal=list.length}};
 return {result,put,test,na,nm,items};
}
function readPage(r,owner){
 const $=cheerio.load(r.body||'',{},true),links=[],images=[];
 const documentBase=abs($('base[href]').first().attr('href'),r.url)||r.url;
 $('a[href]').each((_,el)=>{const raw=$(el).attr('href');const dest=abs(raw,documentBase);links.push({raw,url:dest,anchor:normalize($(el).text()||$(el).attr('aria-label')||$(el).find('img').attr('alt')),rel:$(el).attr('rel')||''})});
 $('img').each((_,el)=>images.push({src:abs($(el).attr('src'),documentBase),alt:$(el).attr('alt'),width:$(el).attr('width'),height:$(el).attr('height'),srcset:$(el).attr('srcset'),loading:$(el).attr('loading'),lazy:abs($(el).attr('data-src')||$(el).attr('data-lazy-src'),documentBase)}));
 const canonical=$('link[rel]').filter((_,el)=>String($(el).attr('rel')).toLowerCase().split(/\s+/).includes('canonical')).map((_,el)=>$(el).attr('href')||'').get();
 const robots=[...metadata($,'robots'),...metadata($,'googlebot'),String(r.headers['x-robots-tag']||'')].join(', ').toLowerCase();
 const noindex=/\bnoindex\b|\bnone\b/.test(robots);
 const textRoot=$('main').length?$('main').first():$('[role=main]').length?$('[role=main]').first():$('body').first();
 const clone=textRoot.clone();clone.find('script,style,noscript,header,footer,nav,aside').remove();
 const readability=analyseReadability(readableBlocks($,textRoot));
 const content=normalize(clone.text());const title=normalize($('title').first().text()),description=metadata($,'description')[0]||'',h1=normalize($('h1').first().text());
 const headingGroups={};for(let level=1;level<=6;level++){const entries=$('h'+level);headingGroups['h'+level]={count:entries.length,text:entries.slice(0,75).map((_,el)=>normalize($(el).text()).slice(0,300)).get()};}
 const social={};for(const tag of ['og:title','og:description','og:image','og:url','og:type','og:site_name','twitter:card','twitter:site','twitter:title','twitter:description','twitter:image']){social[tag]=(prop($,tag)||metadata($,tag)[0]||'').slice(0,600)}
 const pageSignals={internalLinks:links.filter(l=>l.url&&sameSite(new URL(l.url),owner)).length,externalLinks:links.filter(l=>l.url&&!sameSite(new URL(l.url),owner)).length,images:images.length,scripts:$('script').length,words:content?content.split(/\s+/).length:0,htmlBytes:Buffer.byteLength(r.body||'','utf8'),textBytes:Buffer.byteLength(content,'utf8'),headingGroups,social};
 return {pageSignals,readability,url:r.url,requested:r.requested||r.url,status:r.status,state:'fetched',html:true,indexable:!noindex,title,description,h1,canonical:canonical[0]||'',canonicalTarget:canonical.length?abs(canonical[0],documentBase):null,noindex,missingAlt:images.filter(i=>i.alt===undefined).length,words:content?content.split(/\s+/).length:0,content,links,images,$,r,robots,canonicalList:canonical,documentBase};
}
function inspect(p,context){
 const c=collector(p.url),{put,test,na,nm}=c,{$,r}=p,html=r.body,headers=r.headers,docOrigin=new URL(p.url).origin;
 const vals=n=>metadata($,n),titleLen=p.title.length,descLen=p.description.length;
 test(1,true,'HTML response received.','Keep the page publicly accessible.');
 test(2,r.status>=200&&r.status<300,'HTTP '+r.status,'Return a successful response for intended indexable pages.');
 const rr=context.robotRecords.get(docOrigin);
 if(rr?.response){test(3,rr.response.status===200,'robots.txt HTTP '+rr.response.status,'Provide a valid robots.txt when crawl rules are needed.','warning');
 for(const [n,bot] of [[4,'Googlebot'],[5,'Bingbot'],[129,'OAI-SearchBot'],[130,'PerplexityBot']]){if(rr.parser)test(n,rr.parser.isAllowed(p.url,bot)!==false,bot+' policy from robots.txt.','Review whether search crawling is intentionally restricted.','warning');else nm(n,'robots.txt could not be interpreted.')}
 if(rr.parser){const bots=['GPTBot','Google-Extended','ClaudeBot'];put(131,'advisory',bots.map(b=>b+': '+(rr.parser.isAllowed(p.url,b)===false?'disallowed':'not explicitly disallowed')).join('; '),'Set training permissions according to your content policy.');}
 }else for(const n of [3,4,5,129,130,131])nm(n,'robots.txt was unavailable within the request budget.');
 const robotMeta=[...vals('robots'),...vals('googlebot')].join(' ').toLowerCase();
 test(6,!/\bnoindex\b|\bnone\b/.test(robotMeta),robotMeta||'No meta exclusion detected.','Remove unintended noindex directives only from pages intended for search.','warning');
 put(7,'advisory',/\bnofollow\b|\bnone\b/.test(robotMeta)?'Nofollow directive detected.':'No nofollow meta directive detected.','Review whether restrictions are intentional.');
 test(8,!/\bnoindex\b|\bnone\b/.test(String(headers['x-robots-tag']||'').toLowerCase()),String(headers['x-robots-tag']||'No X-Robots-Tag exclusion detected.'),'Review server-level indexing directives.','warning');
 const directives=p.robots;test(9,!(/\bnoindex\b/.test(directives)&&/(?:^|[\s,;])index\b/.test(directives)),'Combined directives: '+(directives||'none'),'Remove contradictory indexing instructions.','warning');
 if(context.sitemap){const sm=context.sitemap;test(10,true,'Sitemap found: '+sm.url,'Maintain a sitemap for intended indexable pages.');test(11,sm.valid,'HTTP '+sm.status+'; XML '+(sm.valid?'recognized':'not recognized'),'Publish a valid XML sitemap.','warning');if(sm.valid&&sm.urls.length)put(12,'advisory',sm.urls.includes(p.url)?'URL listed in inspected sitemap.':'URL absent from sampled sitemap. Sitemap indexes may require further inspection.','Check sitemap coverage for important canonical URLs.');else nm(12,'Sitemap URL list was not measured.')}else{nm(10,'No sitemap measurement available.');nm(11,'No sitemap measurement available.');nm(12,'No sitemap measurement available.')}
 test(13,p.canonicalList.length>0,p.canonicalList.length?'Canonical: '+p.canonical:'No canonical in HTML.','Declare a preferred URL when duplicate variants exist.','warning');
 if(p.canonicalList.length){test(14,!!p.canonicalTarget,'Canonical value: '+p.canonical,'Provide a resolvable HTTP(S) canonical URL.');const target=context.pagesByURL.get(p.canonicalTarget);if(target)test(15,target.status===200&&!target.noindex,'Sampled canonical target status '+target.status,'Point to an accessible indexable target.');else nm(15,'Canonical target was outside the retrieved crawl sample.')}else{na(14,'No canonical declaration.');na(15,'No canonical target.')}
 put(16,'advisory',r.status===200&&p.words<20?'Very little visible-text content in static HTML; possible thin/soft-404 page or client rendering.':'No short-text flag in the fetched HTML.','Verify the actual rendered page and intended page purpose.');
 test(17,!!p.title,p.title||'Missing title.','Add a descriptive title.');
 put(18,'advisory',titleLen+' title characters.','Assess search display and clarity; character count is not a ranking threshold.');
 test(19,$('title').length<=1,$('title').length+' title elements.','Keep one meaningful document title.');
 test(20,!!p.description,p.description||'Missing meta description.','Write a concise page-specific description.','warning');
 put(21,'advisory',descLen+' description characters.','Assess whether the description is clear and useful.');
 test(22,vals('description').length<=1,vals('description').length+' description tags.','Remove conflicting duplicate descriptions.');
 test(23,$('h1').length>0,p.h1||'No H1 found.','Add a clear primary heading when appropriate.','warning');
 put(24,'advisory',p.h1?'Primary heading: '+p.h1:'No primary heading.','Review topic clarity manually.');
 put(25,'advisory',$('h1').length+' H1 elements.','Use heading structure appropriate to the document.');
 const headings=$('h1,h2,h3,h4,h5,h6').toArray().map(x=>Number(x.tagName.slice(1)));const skips=headings.filter((h,i)=>i&&h>headings[i-1]+1).length;
 test(26,skips===0,skips+' increasing heading-level skips.','Review logical heading hierarchy.','warning');
 const emptyHead=$('h1,h2,h3,h4,h5,h6').filter((_,el)=>!normalize($(el).text())).length;
 test(27,emptyHead===0,emptyHead+' empty headings.','Remove or populate empty headings.');
 nm(28,'Topic alignment needs semantic or human review.');
 nm(29,'HTTP-to-HTTPS counterpart not fetched.');nm(30,'WWW counterpart not fetched.');
 test(31,r.chain.length<=1,r.chain.length+' observed redirects.','Reduce avoidable redirects.','warning');
 test(32,!r.loop,r.loop?'Redirect loop detected.':'No loop in the observed redirect chain.','Correct redirect rules.');
 put(33,'advisory',new URL(p.url).pathname,'Prefer understandable, stable URL structures where possible.');
 test(34,/<!doctype\s+html/i.test(html)&&($('meta[charset]').length>0||/charset=/i.test(String(headers['content-type']||''))), 'Doctype '+(/<!doctype\s+html/i.test(html)?'found':'missing')+'; charset declaration '+($('meta[charset]').length||/charset=/i.test(String(headers['content-type']||''))?'found':'missing'),'Use an HTML doctype and declare character encoding.','warning');
 const headerCan=String(headers.link||'').match(/<([^>]+)>\s*;\s*rel\s*=\s*["']?canonical/i)?.[1];
 if(headerCan&&p.canonicalTarget)test(35,abs(headerCan,p.url)===p.canonicalTarget,'Header and HTML canonical comparison.','Align canonical declarations.');else na(35,'No competing header and HTML canonical declarations.');
 nm(36,'No browser render to compare initial content.');nm(37,'No browser console measurement.');
 const alternates=$('link[hreflang]');if(alternates.length){const invalid=alternates.filter((_,x)=>!abs($(x).attr('href'),p.documentBase)||!/^([a-z]{2,3})(-[a-z0-9]{2,8})*$|^x-default$/i.test($(x).attr('hreflang')||'')).length;put(38,invalid?'warning':'not_measured',invalid?invalid+' syntactically suspicious alternate annotations.':'Syntax plausible; reciprocity not verified.','Validate language codes and reciprocal target annotations.')}else na(38,'No hreflang annotations found.');
 test(39,!!p.content,p.words+' static main-text words.','Ensure intended content is present in HTML.','warning');
 put(40,'advisory',p.words+' static words; no universal minimum.','Review the page purpose and rendered content.');
 test(41,!/\blorem ipsum\b|\binsert text here\b/i.test(p.content),'Common placeholder search in visible HTML.','Replace placeholder copy.','warning');
 const paragraphs=$('main p, article p').map((_,x)=>normalize($(x).text())).get().filter(t=>t.length>60),dupes=paragraphs.length-new Set(paragraphs).size;
 test(42,dupes===0,dupes+' repeated substantial paragraph strings in main/article content.','Review whether duplicated text is necessary.','warning');
 for(const n of [43,44,46,47,48,49,50])nm(n,'Requires editorial evaluation or richer analysis; not inferred from word counts.');
 const rd=p.readability;if(rd.score===null)nm(45,rd.reason);else{test(45,rd.score>=60,'Reading score '+rd.score+' ('+rd.grade+' level, '+rd.label.toLowerCase()+'). Average sentence: '+rd.wordsPerSentence+' words.',rd.tip,'warning');c.items(45,rd.hardest.map(h=>h.words+' words: “'+h.text+'”'))}
 const intern=p.links.filter(l=>l.url&&sameSite(new URL(l.url),context.owner)&&l.url!==p.url);
 test(51,intern.length>0,intern.length+' internal link occurrences.','Add relevant crawlable internal navigation.','warning');
 const seenTargets=intern.map(l=>context.pagesByURL.get(l.url)).filter(Boolean);
 if(seenTargets.length){const broken=seenTargets.filter(t=>t.status>=400);test(52,broken.length===0,broken.length+' broken sampled linked targets out of '+seenTargets.length+' retrieved links.','Repair links to error destinations.');const redirected=seenTargets.filter(t=>t.r?.chain?.length);test(54,redirected.length===0,redirected.length+' sampled linked targets redirected.','Link directly to final canonical URLs.','warning');const blocked=seenTargets.filter(t=>t.noindex||t.state==='robots blocked');put(55,'advisory',blocked.length+' sampled targets have exclusion signals.','Review whether the links are intentional.')}else for(const n of [52,54,55])nm(n,'Linked destinations were not retrieved in the crawl sample.');
 nm(53,'Off-site links are not fetched by this permission-limited audit.');
 const invalid=p.links.filter(l=>!normalize(l.raw)||/^javascript:/i.test(l.raw));test(56,invalid.length===0,invalid.length+' empty or JavaScript-scheme hrefs.','Use meaningful link destinations.','warning');
 const generic=p.links.filter(l=>l.url&&/^(click here|read more|here|learn more)$/i.test(l.anchor));test(57,generic.length===0,generic.length+' generic anchor strings.','Use descriptive anchors where useful.','warning');
 test(58,$('a:not([href])[onclick]').length===0,$('a:not([href])[onclick]').length+' onclick-only anchors.','Use crawlable anchor href attributes.','warning');
 nm(59,'Sponsored or user-generated context cannot be reliably inferred.');
 put(60,'advisory',$('[aria-label*=breadcrumb i],.breadcrumb,.breadcrumbs').length?'Breadcrumb-like markup found.':'No common breadcrumb markup found.','Consider breadcrumbs on hierarchical pages.');
 test(61,p.missingAlt===0,p.missingAlt+' images missing alt attributes.','Use descriptive alt for informative images, empty alt for decorative ones.');
 nm(62,'Requires visual and content context.');nm(63,'Image URLs not requested.');nm(64,'Image file sizes not retrieved.');nm(65,'No image compression measurement.');
 put(66,'not_measured','Image encodings not retrieved.','Review efficient formats after measuring actual assets.');
 const missingDim=p.images.filter(i=>!i.width||!i.height);test(67,missingDim.length===0,missingDim.length+' images lack explicit width or height attributes; CSS may provide sizing.','Reserve layout space for images.','warning');
 nm(68,'Responsive rendered image selection not measured.');nm(69,'Below-fold position requires rendering.');nm(70,'Primary visible image identification requires rendering.');
 for(const n of [71,72,73,74,75,76,77,78,79,80,82,84])nm(n,'Requires browser performance measurement, asset requests or field data.');
 nm(81,'Fetch requested identity encoding; compression negotiation was not measured.');
 test(83,$('*').length<1500,$('*').length+' elements in parsed static HTML; rendered DOM may differ.','Review unnecessarily complex markup.','warning');
 test(85,vals('viewport').length>0,vals('viewport')[0]||'No viewport meta tag.','Set an appropriate responsive viewport.');
 for(const n of [86,87,88,89,90,91,92])nm(n,'Requires desktop/mobile browser rendering.');
 const schemaScripts=$('script[type="application/ld+json"]'),structured=[],errors=[];
 schemaScripts.each((_,x)=>{try{const v=JSON.parse($(x).text());const recur=z=>{if(Array.isArray(z))z.forEach(recur);else if(z&&typeof z==='object'){structured.push(z);if(z['@graph'])recur(z['@graph'])}};recur(v)}catch(e){errors.push(e.message)}});
 put(93,'advisory',schemaScripts.length+' JSON-LD scripts; microdata and RDFa not counted.','Add applicable structured data reflecting visible content.');
 if(schemaScripts.length){test(94,errors.length===0,errors.length+' invalid JSON-LD scripts.','Correct JSON syntax.');const types=structured.flatMap(v=>Array.isArray(v['@type'])?v['@type']:[v['@type']]).filter(Boolean);nm(95,'Schema types detected: '+types.join(', ')+'; vocabulary validity not verified.');nm(96,'Rich-result required fields require type-specific validation.');nm(97,'Visible content consistency requires entity-level comparison.');for(const [n,t] of [[98,['Organization','LocalBusiness']],[99,['Article','BlogPosting','NewsArticle']],[100,['Product','Offer']],[101,['BreadcrumbList']],[102,['VideoObject']]])put(n,'advisory',t.some(x=>types.includes(x))?'Relevant type detected: '+t.join('/'):'Type not detected: '+t.join('/'),'Use only if relevant to this page.');const ids=structured.map(x=>x['@id']).filter(Boolean);nm(103,ids.length+' @id values; semantic conflicts not verified.');nm(104,'Use Google Rich Results Test for eligibility.')}else{for(const n of [94,95,96,97,103,104])na(n,'No JSON-LD script to evaluate.');for(const n of [98,99,100,101,102])put(n,'advisory','No JSON-LD detected.','Review applicable schema types only.')}
 test(105,new URL(p.url).protocol==='https:',new URL(p.url).protocol,'Use HTTPS for public pages.');
 if(new URL(p.url).protocol==='https:'&&r.certificate?.validTo){test(106,true,'HTTPS connection validated by Node TLS.','Maintain a trusted certificate.');const days=Math.floor((new Date(r.certificate.validTo)-Date.now())/86400000);test(107,days>14,'Certificate expiry in approximately '+days+' days.','Renew before expiration.','warning')}else{nm(106,'Certificate details not captured.');nm(107,'Certificate expiry details unavailable.')}
 const mixed=$('script[src],img[src],iframe[src],link[rel=stylesheet][href],link[rel=preload][href],link[rel=icon][href],video[src],audio[src]').filter((_,x)=>/^http:\/\//i.test($(x).attr('src')||$(x).attr('href')||'')).length;
 if(new URL(p.url).protocol==='https:')test(108,mixed===0,mixed+' HTTP resource references on HTTPS page.','Use secure resource URLs.','warning');else na(108,'Page is HTTP.');
 for(const [n,key] of [[109,'strict-transport-security'],[110,'content-security-policy'],[111,'x-content-type-options']])put(n,'advisory',headers[key]?key+' header present.':key+' header not found.','Review the appropriate security header configuration.');
 put(112,'advisory',headers['x-frame-options']||/frame-ancestors/i.test(String(headers['content-security-policy']||''))?'Frame policy signal detected.':'No common frame-control signal detected.','Review embedding requirements.');
 test(113,!!normalize($('html').attr('lang')),'HTML language: '+($('html').attr('lang')||'missing'),'Set the correct document language.','warning');
 nm(114,'Colour contrast requires rendered styles.');
 const missingLabelEls=$('input:not([type=hidden]):not([type=submit]):not([type=button]),textarea,select').filter((_,x)=>{let id=$(x).attr('id');return !$(x).attr('aria-label')&&!$(x).attr('aria-labelledby')&&!$(x).closest('label').length&&!(id&&$('label[for]').filter((_,y)=>$(y).attr('for')===id).length)}).toArray(),missingLabels=missingLabelEls.length;
 test(115,missingLabels===0,missingLabels+' controls with no common static label association.','Associate labels with inputs.','warning');
 const unnamedButtonEls=$('button').filter((_,x)=>!normalize($(x).text())&&!$(x).attr('aria-label')&&!$(x).attr('aria-labelledby')&&!$(x).find('img[alt]').length).toArray(),unnamedButtons=unnamedButtonEls.length;
 test(116,unnamedButtons===0,unnamedButtons+' buttons with no common accessible name signal.','Provide accessible button names.','warning');
 const unnamedLinks=p.links.filter(x=>x.url&&!x.anchor);test(117,unnamedLinks.length===0,unnamedLinks.length+' anchors with no static text or basic label.','Provide meaningful link names.','warning');
 nm(118,'Comprehensive ARIA validation requires an accessibility engine.');nm(119,'Keyboard interaction and focus need browser testing.');
 test(120,$('main,[role=main]').length>0,$('main,[role=main]').length+' main landmarks.','Use a main landmark when appropriate.','warning');
 for(const [n,sel] of [[121,'[rel=author],[itemprop=author],.author'],[122,'[rel=author]']])put(n,'advisory',$(sel).length?'Common author markup found.':'No common author markup detected.','Review authorship where relevant.');
 const allLinks=p.links.map(l=>l.url||'');for(const [n,re,label] of [[123,/\/(about|about-us)(\/|$)/i,'About'],[124,/\/(contact|contact-us)(\/|$)/i,'Contact'],[125,/\/(privacy|privacy-policy)(\/|$)/i,'Privacy']])put(n,'advisory',allLinks.some(l=>re.test(l))?label+' link candidate found.':label+' link not detected in this page’s anchors.','Review applicable business information and legal requirements.');
 for(const n of [126,127,128])nm(n,'Requires verified business and location context.');
 const limits=/\bnosnippet\b|\bmax-snippet\s*:\s*0\b/.test(directives);test(132,!limits,limits?'Restrictive snippet directive detected.':'No nosnippet or zero snippet limit detected.','Review intentional snippet policies.','warning');
 put(133,'advisory',$('main,article,section,header,footer,nav').length+' semantic landmarks/elements in static markup.','Organize content for people; semantic tags alone do not determine visibility.');
 nm(134,'Answer quality requires semantic review.');nm(135,'Entity consistency needs contextual verification.');
 if(context.llms)put(136,'advisory','llms.txt returned HTTP '+context.llms.status+'.','Optional, not required for Google Search.');else nm(136,'llms.txt was not measured.');
 for(const [n,k] of [[137,'og:title'],[138,'og:description']])test(n,!!prop($,k),prop($,k)||'Missing '+k,'Add appropriate social metadata.','warning');
 const ogImg=prop($,'og:image');test(139,!!ogImg&&!!abs(ogImg,p.url),ogImg||'Missing og:image; asset response not tested.','Provide a valid public social preview image.','warning');
 test(140,!!(vals('twitter:card')[0]||prop($,'twitter:card')),vals('twitter:card')[0]||prop($,'twitter:card')||'No explicit X card metadata.','Set social card type as appropriate.','warning');
 const img=i=>i.lazy||i.src||'Inline or script-loaded image'+(i.alt?' (alt: '+i.alt+')':'');
 const tag=x=>'<'+x.tagName+['type','id','name','class'].map(a=>$(x).attr(a)?' '+a+'="'+$(x).attr(a)+'"':'').join('')+'>';
 const headEls=$('h1,h2,h3,h4,h5,h6').toArray(),headLabel=x=>x.tagName.toUpperCase()+' “'+(normalize($(x).text()).slice(0,80)||'empty')+'”';
 c.items(19,$('title').map((_,x)=>normalize($(x).text())||'(empty title)').get());
 c.items(22,vals('description'));
 c.items(26,headEls.flatMap((x,i)=>i&&headings[i]>headings[i-1]+1?[headLabel(headEls[i-1])+' is followed by '+headLabel(x)]:[]));
 c.items(27,headEls.filter(x=>!normalize($(x).text())).map(tag));
 c.items(42,uniq(paragraphs.filter((t,i)=>paragraphs.indexOf(t)!==i)).map(t=>'“'+t.slice(0,160)+(t.length>160?'…':'')+'”'));
 c.items(52,uniq(seenTargets.filter(t=>t.status>=400).map(t=>t.url+' (HTTP '+t.status+')')));
 c.items(54,uniq(intern.filter(l=>context.pagesByURL.get(l.url)?.r?.chain?.length).map(l=>l.url+' redirects to '+context.pagesByURL.get(l.url).url)));
 c.items(56,invalid.map(l=>(normalize(l.raw)?'href="'+normalize(l.raw)+'"':'Empty href')+' on link “'+(l.anchor||'no text')+'”'));
 c.items(57,generic.map(l=>'“'+l.anchor+'” links to '+l.url));
 c.items(58,$('a:not([href])[onclick]').toArray().map(x=>'“'+(normalize($(x).text())||'no text')+'”'));
 c.items(61,p.images.filter(i=>i.alt===undefined).map(img));
 c.items(67,missingDim.map(img));
 c.items(94,errors);
 c.items(108,$('script[src],img[src],iframe[src],link[rel=stylesheet][href],link[rel=preload][href],link[rel=icon][href],video[src],audio[src]').toArray().map(x=>$(x).attr('src')||$(x).attr('href')||'').filter(u=>/^http:\/\//i.test(u)));
 c.items(115,missingLabelEls.map(tag));
 c.items(116,unnamedButtonEls.map(tag));
 c.items(117,unnamedLinks.map(l=>l.url));
 return c.result;
}
function crawlChecks(pages,context){
 const c=collector(context.owner.href),{put,test,nm}=c;const html=pages.filter(p=>p.html);
 if(context.limit===1){for(let n=141;n<=150;n++)c.na(n,'Single-page mode.');return c.result}
 if(html.length<2){for(let n=141;n<=150;n++)nm(n,'Fewer than two HTML pages retrieved.');return c.result}
 for(const [n,k] of [[141,'title'],[142,'description'],[143,'h1']]){const vals=html.map(p=>normalize(p[k]).toLowerCase()).filter(Boolean);const d=vals.length-new Set(vals).size;if(n===143)put(n,'advisory',d+' repeated primary heading values in sampled URLs.','Review repeated heading use.');else test(n,d===0,d+' duplicate '+k+' values in sampled URLs.','Make relevant page metadata unique.','warning')}
 const texts=html.map(p=>normalize(p.content).toLowerCase()).filter(x=>x.length>=100);const dup=texts.length-new Set(texts).size;if(dup)test(144,false,dup+' exact repeated substantial text bodies in sample.','Review canonicalization or content differentiation.','warning');else nm(144,'Exact duplicates not found; near-duplicate similarity not measured.');
 nm(145,'A complete URL universe and link graph are needed to evaluate orphan candidates.');
 const depths=html.filter(p=>Number.isFinite(p.depth)).map(p=>p.depth);test(146,Math.max(...depths,0)<=3,'Maximum observed crawl depth '+Math.max(...depths,0)+'. Sampling does not establish site-wide click depth.','Improve access to important deep pages.','warning');
 if(context.sitemap?.urls.length){const sampled=context.sitemap.urls.map(u=>context.pagesByURL.get(u)).filter(Boolean);if(sampled.length){test(147,sampled.every(p=>p.status<400),sampled.filter(p=>p.status>=400).length+' sampled sitemap errors out of '+sampled.length+' inspected sitemap targets.','Remove broken sitemap URLs.');test(148,sampled.every(p=>p.html&&!p.noindex),sampled.filter(p=>!p.html||p.noindex).length+' sampled sitemap URLs with exclusion or unavailable HTML signals.','Review sitemap membership.','warning')}else{nm(147,'Sitemap targets not retrieved.');nm(148,'Sitemap targets not retrieved.')}}else{nm(147,'No sitemap URL sample.');nm(148,'No sitemap URL sample.')}
 const chains=html.filter(p=>p.canonicalTarget&&p.canonicalTarget!==p.url&&context.pagesByURL.get(p.canonicalTarget)?.canonicalTarget&&context.pagesByURL.get(p.canonicalTarget).canonicalTarget!==p.canonicalTarget);
 test(149,!chains.length,chains.length+' observed canonical chains in the sample.','Point to the intended final canonical URL.','warning');
 const links=new Set(html.flatMap(p=>p.links.map(l=>l.url)));put(150,'advisory',html.filter(p=>p.url!==context.owner.href&&!links.has(p.url)).length+' sampled pages without an observed incoming link; not proof of orphan status.','Review full internal link architecture.');
 const groups=(key,label)=>{const m=new Map();for(const p of html){const v=key(p);if(v)m.set(v,[...(m.get(v)||[]),p.url])}return [...m].filter(([,u])=>u.length>1).map(([v,u])=>label(v)+u.join(', '))};
 const say=v=>'“'+v.slice(0,90)+(v.length>90?'…':'')+'” is used on ';
 c.items(141,groups(p=>normalize(p.title),say));c.items(142,groups(p=>normalize(p.description),say));
 c.items(144,groups(p=>{const t=normalize(p.content).toLowerCase();return t.length>=100?t:''},()=>'Same text on '));
 c.items(146,html.filter(p=>p.depth>3).map(p=>p.url+' ('+p.depth+' clicks deep)'));
 const inSitemap=(context.sitemap?.urls||[]).map(u=>context.pagesByURL.get(u)).filter(Boolean);
 c.items(147,inSitemap.filter(p=>p.status>=400).map(p=>p.url+' (HTTP '+p.status+')'));
 c.items(148,inSitemap.filter(p=>!p.html||p.noindex).map(p=>p.url+(p.noindex?' (noindex)':p.status?' (HTTP '+p.status+')':' ('+p.state+')')));
 c.items(149,chains.map(p=>p.url+' points to '+p.canonicalTarget));
 return c.result;
}
export async function runAudit(input,{limit=1,fetcher=createFetcher(),deadline=Date.now()+40000}={}){
 const owner=parsePublicUrl(input);limit=Math.max(1,Math.min(15,Number(limit)||1));const pages=[],pagesByURL=new Map(),robotRecords=new Map(),queue=[{url:owner.href,depth:0}],queued=new Set([owner.href]);let sitemap=null,llms=null,stopped='Requested URL limit reached',checked=0;
 async function robotFor(u){const origin=new URL(u).origin;if(robotRecords.has(origin))return robotRecords.get(origin);let record={};try{const response=await fetcher.fetch(origin+'/robots.txt',{owner});record={response,parser:response.status===200&&!response.truncated?robotsParser(origin+'/robots.txt',response.body):response.status===404?robotsParser(origin+'/robots.txt',''):null}}catch{}robotRecords.set(origin,record);return record}
 const initialRobots=await robotFor(owner.href);
 if(initialRobots.parser){const candidates=initialRobots.parser.getSitemaps?.()||[];const target=candidates.find(x=>{try{return sameSite(parsePublicUrl(x),owner)}catch{return false}})||owner.origin+'/sitemap.xml';try{if(initialRobots.parser.isAllowed(target,'SEObySaranAudit')===false)throw Error('Sitemap blocked.');const sr=await fetcher.fetch(target,{owner});const x=cheerio.load(sr.body,{xmlMode:true});sitemap={url:sr.url,status:sr.status,valid:sr.status===200&&!sr.truncated&&!!x('urlset,sitemapindex').length,urls:x('urlset url loc').map((_,el)=>abs(x(el).text(),sr.url)).get().filter(Boolean).slice(0,2000)}}catch{}}
 while(queue.length&&pages.length<limit){if(Date.now()>deadline){stopped='Time budget reached';break}const item=queue.shift();let p;
  try{const rr=await robotFor(item.url);if(!rr.parser&&rr.response?.status!==404)throw Error('robots.txt unavailable or access restricted; could not safely establish crawl permission.');if(rr.parser?.isAllowed(item.url,'SEObySaranAudit')===false){p={url:item.url,status:null,state:'robots blocked',html:false,indexable:false,depth:item.depth};}else{
   // Every redirect target is public-IP validated; fetcher does not leave the permitted domain.
   const r=await fetcher.fetch(item.url,{owner,allowRedirect:async destination=>{const rules=await robotFor(destination.href);return !!rules.parser&&rules.parser.isAllowed(destination.href,'SEObySaranAudit')!==false}});const isHtml=/text\/html|application\/xhtml\+xml/i.test(String(r.headers['content-type']||''));
   // Redirect responses are recorded without parsing if they leave the permitted site.
   if(r.status>=200&&r.status<300&&isHtml&&(!r.headers['content-encoding']||r.headers['content-encoding']==='identity')&&!r.truncated&&!r.offSite&&!r.loop){p=readPage({...r,requested:item.url},owner);const finalPolicy=await robotFor(p.url);p.indexable=!p.noindex&&finalPolicy.parser?.isAllowed(p.url,'Googlebot')!==false;p.depth=item.depth;checked++;for(const l of p.links){if(!l.url||queued.has(l.url)||queued.size>=200||!sameSite(new URL(l.url),owner)||/\.(pdf|png|jpg|jpeg|zip|mp4|svg|webp)(\?|$)/i.test(l.url)||/\b(?:logout|signout|delete|unsubscribe|checkout|cart|wp-admin)\b/i.test(l.url))continue;try{parsePublicUrl(l.url)}catch{continue}queued.add(l.url);queue.push({url:l.url,depth:item.depth+1})}}
   else p={url:r.url,status:r.status,state:r.truncated?'response too large':r.offSite?'off-site redirect':r.loop?'redirect loop':r.robotsBlocked?'redirect target blocked by robots policy':'non-HTML or unsuccessful',html:false,indexable:false,r,depth:item.depth};
  }}catch(error){p={url:item.url,status:null,state:short(error.message),html:false,indexable:false,depth:item.depth}}
  // A redirect that lands on a page already audited is the same page, not a duplicate.
  if(pagesByURL.has(p.url)){pagesByURL.set(item.url,p);if(p.html)checked--;continue}
  pages.push(p);pagesByURL.set(item.url,p);pagesByURL.set(p.url,p);
 }
 if(!queue.length)stopped='Discovered crawl sample exhausted';if(Date.now()<deadline-1000&&initialRobots.parser&&initialRobots.parser.isAllowed(owner.origin+'/llms.txt','SEObySaranAudit')!==false){try{llms=await fetcher.fetch(owner.origin+'/llms.txt',{owner})}catch{}}
 const context={owner,limit,robotRecords,pagesByURL,sitemap,llms};
 const observations=[];for(const p of pages){const before=observations.length;if(p.html)observations.push(...inspect(p,context).values());else{const c=collector(p.url);c.test(1,false,p.state,'Review URL accessibility and crawl permission.','warning');if(p.status!==null)c.test(2,p.status>=200&&p.status<300,'HTTP '+p.status,'Review unsuccessful or redirected responses.');if(p.r?.loop)c.test(32,false,'Observed redirect loop.','Correct redirect configuration.');observations.push(...c.result.values())}
  // Outcome of every rule on this page, so the report can be viewed page by page.
  p.checks=observations.slice(before).map(o=>[o.id,o.status,o.evidence])}
 observations.push(...crawlChecks(pages,context).values());
 const grouped=new Map();for(const o of observations){const a=grouped.get(o.id)||[];a.push(o);grouped.set(o.id,a)}
 const rules=RULES.map(r=>{const list=grouped.get(r.id)||[];const worst=[...list].sort((a,b)=>rank[b.status]-rank[a.status])[0];return worst?{...worst,items:undefined,itemTotal:undefined,observations:list.length}:{...r,url:owner.href,status:r.scope==='crawl'&&limit===1?'not_applicable':'not_measured',evidence:'No measurement available in this run.',fix:'Use the relevant browser, field-data or manual review source.',observations:0}});
 const measured=rules.filter(r=>Object.hasOwn(statusValue,r.status)&&!r.advisory);
 const categories=GROUPS.map(g=>{const m=measured.filter(r=>r.category===g.name);return {name:g.name,weight:g.weight,measured:m.length,total:g.checks.length,score:m.length?Math.round(m.reduce((s,r)=>s+statusValue[r.status],0)/m.length*100):null}});
 const eligible=categories.filter(c=>c.score!==null);let score=checked&&eligible.length?Math.round(eligible.reduce((s,c)=>s+c.score*c.weight,0)/eligible.reduce((s,c)=>s+c.weight,0)):null;
 // A fetch failure is not a positive score; critical intentional restrictions are highlighted, not silently ignored.
 const startPage=pages[0];if(score!==null&&startPage?.noindex)score=Math.min(score,49);
 const findings=observations.filter(f=>f.status==='failed'||f.status==='warning').map(f=>({id:f.id,category:f.category,priority:f.status==='failed'&&[1,2,9,14,15,19,32,52,56,94,105].includes(Number(f.id.slice(4)))?'High':f.status==='failed'?'Medium':'Low',issue:f.name,url:f.url,evidence:f.evidence,fix:f.fix,items:f.items,itemTotal:f.itemTotal}));
 return {start:owner.href,date:new Date().toISOString(),score,checked,stopped,remaining:queue.length,pages:pages.map(({content,links,images,$,r,canonicalList,documentBase,robots,...p})=>p),findings,ruleResults:rules,categoryScores:categories,engineVersion:4,coverage:{configured:150,measured:measured.length,advisory:rules.filter(r=>r.status==='advisory').length,notMeasured:rules.filter(r=>r.status==='not_measured').length,notApplicable:rules.filter(r=>r.status==='not_applicable').length},method:'Limited static HTML crawl; browser rendering, field Core Web Vitals and external resource measurements not performed.'}
}
