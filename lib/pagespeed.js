// Google PageSpeed Insights (Lighthouse + Chrome UX Report) for audited pages.
// The API key is the one saved in AI visibility tools > Admin > PageSpeed API key
// (Firestore config/ai, field psi). It is read here on the server and never sent to the browser.
import {createHash,timingSafeEqual} from 'node:crypto';
const CATEGORIES=['performance','accessibility','best-practices','seo'];
const FIELD=[['lcp','LARGEST_CONTENTFUL_PAINT_MS','Largest Contentful Paint (LCP)'],['inp','INTERACTION_TO_NEXT_PAINT','Interaction to Next Paint (INP)'],['cls','CUMULATIVE_LAYOUT_SHIFT_SCORE','Cumulative Layout Shift (CLS)'],['fcp','FIRST_CONTENTFUL_PAINT_MS','First Contentful Paint (FCP)'],['ttfb','EXPERIMENTAL_TIME_TO_FIRST_BYTE','Time to First Byte (TTFB)']];
const LAB=['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index'];
// Single results that feed the 150 checks for the first page.
const CHECKS=/^(errors-in-console|render-blocking-insight|unused-javascript|unused-css-rules|server-response-time|target-size|color-contrast|aria-.+)$/;
const example=i=>{const n=i?.node||i,u=typeof i?.url==='string'?i.url:'',t=i?.description||n?.snippet||u||n?.nodeLabel||'';return plain(i?.description&&u?t+' ('+u+')':t).slice(0,240)};
export const MAX_TESTS=40; // per audit: 15 pages on mobile and desktop, plus a few repeats
export class SpeedError extends Error{constructor(status,message){super(message);this.status=status}}

export function validSpeedRequest(b){
 return Boolean(b&&typeof b==='object'&&typeof b.auditId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.auditId)&&
  typeof b.shareToken==='string'&&/^[0-9a-f]{64}$/.test(b.shareToken)&&(b.device==='mobile'||b.device==='desktop')&&typeof b.url==='string');
}
// Only the visitor who ran an audit can test pages of that audited website, so strangers cannot use up the key.
export async function claimSpeedTest(db,body,host){
 const ref=db.collection('publicAuditRuns').doc(body.auditId);
 return db.runTransaction(async t=>{
  const run=(await t.get(ref)).data(),hash=createHash('sha256').update(body.shareToken).digest();
  if(!run||typeof run.shareTokenHash!=='string'||!/^[0-9a-f]{64}$/.test(run.shareTokenHash)||!timingSafeEqual(Buffer.from(run.shareTokenHash,'hex'),hash)||!(run.expiresAt?.toMillis?.()>Date.now())||run.domain!==host.toLowerCase().replace(/^www\./,''))throw new SpeedError(403,'Run a new audit of this website to test its speed.');
  const used=Number(run.speedTests)||0;if(used>=MAX_TESTS)throw new SpeedError(429,'This audit has used all of its speed tests. Run a new audit to test more.');
  t.update(ref,{speedTests:used+1});
 });
}
let cached={key:'',until:0};
export async function pageSpeedKey(db){
 if(cached.until>Date.now())return cached.key;
 const key=String((await db.doc('config/ai').get()).data()?.psi||'').trim();
 if(!key){console.error('PageSpeed key missing: add it in AI visibility tools > Admin > PageSpeed API key.');throw new SpeedError(503,'Speed tests are not available right now.')}
 cached={key,until:Date.now()+300000};return key;
}
export async function runPageSpeed(url,device,key,{fetcher=fetch,timeout=55000,categories=CATEGORIES,parse=parsePageSpeed}={}){
 const q=new URLSearchParams({url,strategy:device,key});for(const c of categories)q.append('category',c);
 let res,data;
 try{res=await fetcher('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?'+q,{signal:AbortSignal.timeout(timeout),headers:{Referer:'https://seobysaran.in/audit/'}});data=await res.json()}
 catch(e){throw new SpeedError(504,e?.name==='TimeoutError'?'Google took too long to test this page. Try again.':'Could not reach Google PageSpeed. Try again shortly.')}
 if(res.ok)return parse(data);
 const message=String(data?.error?.message||'HTTP '+res.status);
 if(res.status===429)throw new SpeedError(429,'The daily or per-minute speed test limit is reached. Try again later.');
 if([400,403].includes(res.status)&&/api.?key|referer|referrer|permission|blocked|disabled/i.test(message)){cached.until=0;console.error('PageSpeed key rejected by Google (HTTP '+res.status+'). Check its restrictions in Google Cloud.');throw new SpeedError(503,'Speed tests are not available right now.')}
 throw new SpeedError(502,'Google could not load this page. Check that it opens in a browser, then try again.');
}
const plain=t=>String(t||'').replace(/\s*\[(?:learn|find out|see|read)[^\]]*\]\([^)]+\)[^.]*\.?/gi,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/`/g,'').trim().slice(0,600);
const picture=v=>typeof v==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<400000?v:'';
// Desktop picture of a page for the scanning screen. Asks for one category only, which is quicker than a full test.
export function pageScreenshot(url,key,options={}){
 return runPageSpeed(url,'desktop',key,{timeout:45000,...options,categories:['performance'],parse:d=>{
  const image=picture(d?.lighthouseResult?.audits?.['final-screenshot']?.details?.data);
  if(!image)throw new SpeedError(502,'Google did not return a picture of this page.');
  return image;
 }});
}
export function parsePageSpeed(d){
 const lh=d?.lighthouseResult||{},audits=lh.audits||{},groups=lh.categoryGroups||{};
 if(!lh.categories)throw new SpeedError(502,'Google returned an incomplete test. Try again.');
 const field=x=>{const metrics=FIELD.flatMap(([id,key,name])=>{const m=x?.metrics?.[key];return m?[{id,name,value:m.percentile,rating:{FAST:'good',AVERAGE:'fair',SLOW:'poor'}[m.category]||'none',share:(m.distributions||[]).map(s=>Math.round((s.proportion||0)*100))}]:[]});return metrics.length?metrics:null};
 const page=d.loadingExperience?.origin_fallback?null:field(d.loadingExperience),origin=field(d.originLoadingExperience);
 const categories=CATEGORIES.filter(id=>lh.categories[id]).map(id=>{const c=lh.categories[id],issues=[],passed=[],manual=[];let na=0;
  for(const ref of c.auditRefs||[]){const a=audits[ref.id];if(!a||ref.group==='hidden'||id==='performance'&&(ref.group==='metrics'||ref.group==='budgets')||a.scoreDisplayMode==='error')continue;
   if(a.scoreDisplayMode==='notApplicable'){na++;continue}
   const info=a.scoreDisplayMode==='informative'||a.score===null,row={title:plain(a.title),detail:plain(a.description),value:plain(a.displayValue),rating:info?'none':a.score<.5?'poor':a.score<.9?'fair':'good',group:plain(groups[ref.group]?.title)||'Other checks'};
   if(a.scoreDisplayMode==='manual')manual.push(row);else if(row.rating==='good')passed.push(row);
   else issues.push({...row,saving:Math.max(a.details?.overallSavingsMs||0,(a.metricSavings?.LCP||0)+(a.metricSavings?.FCP||0)+(a.metricSavings?.TBT||0))});}
  const rank={poor:0,fair:1,none:2};issues.sort((a,b)=>rank[a.rating]-rank[b.rating]||b.saving-a.saving);
  return {id,title:plain(c.title),score:typeof c.score==='number'?Math.round(c.score*100):null,issues:issues.map(({saving,...r})=>r),passed,manual,notApplicable:na}});
 const checks=Object.fromEntries(Object.entries(audits).filter(([id])=>CHECKS.test(id)).map(([id,a])=>[id,{score:a.score??null,mode:a.scoreDisplayMode,title:plain(a.title),value:plain(a.displayValue),items:a.score!==null&&a.score<.9?(a.details?.items||[]).slice(0,10).map(example).filter(Boolean):[]}]));
 return {checks,url:String(lh.finalDisplayedUrl||lh.finalUrl||d.id||''),testedAt:lh.fetchTime||new Date().toISOString(),version:String(lh.lighthouseVersion||''),page,origin,categories,
  lab:LAB.filter(id=>audits[id]).map(id=>{const a=audits[id];return {id,name:plain(a.title),value:plain(a.displayValue)||'—',rating:a.score===null||a.score===undefined?'none':a.score>=.9?'good':a.score>=.5?'fair':'poor'}}),
  screenshot:picture(audits['final-screenshot']?.details?.data),film:(audits['screenshot-thumbnails']?.details?.items||[]).map(i=>picture(i?.data)).filter(Boolean).slice(0,10)};
}
