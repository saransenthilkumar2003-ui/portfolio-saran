// Builds the downloadable SEO audit report in the browser. No library and no upload: it writes the PDF itself.
// auditPdf({report, groups, issues, tests}) returns a Blob.
// issues = one entry per problem (see issuesIn in audit/index.html). tests = finished page speed tests.
(()=>{
// Helvetica and Helvetica Bold character widths, codes 32 to 255.
const WIDTHS=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,1000,222,556,333,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,222,222,333,333,350,556,1000,333,1000,500,333,944,1000,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,1000,278,556,500,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,278,278,500,500,350,556,1000,333,1000,556,333,944,1000,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
const WIN={"€":128,"‚":130,"„":132,"…":133,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"™":153,"œ":156,"Œ":140,"š":154,"Š":138,"ž":158,"Ž":142};
const C={purple:"#54348a",bar:"#6b48a6",tint:"#f4f0fa",rail:"#e7e1f0",ink:"#17141d",text:"#3d3947",muted:"#625d6c",rule:"#e3dfe8",white:"#ffffff",High:"#c8322b",Medium:"#e0a03a",Low:"#8a6cc4",Review:"#a5a1ad",good:"#2f8f5b",fair:"#e0a03a",poor:"#c8322b",none:"#a5a1ad",grey1:"#b9b5c2",grey2:"#d5d2db",grey3:"#eae8ee"};
const AREAS={
"Crawlability & indexability":"Can search engines open and list your pages?",
"On-page SEO":"Titles, descriptions and headings that explain each page.",
"Technical SEO":"Redirects, page code and web addresses.",
"Content optimization":"Useful, readable text that matches the topic.",
"Links & navigation":"Links that work and lead visitors to the right pages.",
"Image optimization":"Image size, format and descriptions.",
"Performance & Core Web Vitals":"Things in the page that slow it down.",
"Mobile optimization":"How well pages are set up for phones.",
"Schema & structured data":"Extra code that describes your content to Google.",
"Website security":"A safe connection and safe page settings.",
"Accessibility":"Can everyone use the page, including with a screen reader?",
"E-E-A-T & local SEO":"Signs that a real, trusted business is behind the site.",
"AI search & GEO":"Can AI search tools read and quote your pages?",
"Social media metadata":"How links look when shared on social media.",
"Site-wide SEO":"Sitemap, duplicate pages and how pages connect."};
const LAB={"largest-contentful-paint":"Time until the main content shows. Aim for 2.5 s or less.","first-contentful-paint":"Time until anything shows. Aim for 1.8 s or less.","total-blocking-time":"How long the page ignores taps. Aim for 200 ms or less.","cumulative-layout-shift":"How much the page jumps while loading. Aim for 0.1 or less.","speed-index":"How fast the visible area fills in. Aim for 3.4 s or less."};
const WORDS=[["Alt text","A short description of an image, used by screen readers and search engines."],["Canonical","A tag that tells Google which version of a page is the main one."],["Core Web Vitals","Google's three measures of loading speed, response and layout stability."],["Index","Google's list of pages. A page must be in it to appear in search."],["Lazy loading","Loading an image only when the visitor scrolls near it."],["Meta description","The summary that may appear under your page title in search results."],["Robots.txt","A file that tells search engines which parts of a site they may open."],["Schema","Code that labels content, such as an article, product or business."],["Sitemap","A file that lists the pages you want search engines to find."]];
const STATE={passed:["Passed",C.good],warning:["Warning",C.fair],failed:["Failed",C.poor],advisory:["Review yourself",C.grey1],not_measured:["Not measured",C.grey2],not_applicable:["Does not apply",C.grey3]};
const PRIORITY={High:"Fix these first. They can keep pages out of search or break them for visitors.",Medium:"Fix these next. They make pages harder to find, understand or use.",Low:"Improvements to make when you work on the page.",Review:"Look at these yourself and decide if a change is needed."};
const many=(n,one,more)=>n+" "+(n===1?one:more||one+"s");
const rating=n=>!Number.isFinite(n)?"Not measured":n>=85?"Excellent":n>=70?"Good":n>=50?"Fair":"Poor";
const L=42,R=553,WIDE=R-L,BOTTOM=792;

window.auditPdf=({report:r,groups,issues,tests=[]})=>{
 const pages=[],links=[],marks=[];let ops,y,part="";
 // Text in scripts these fonts lack (Tamil, Hindi and others) is left out, with a note when nothing else remains.
 const clean=v=>{let lost=false,out="";for(const ch of String(v??"").normalize("NFC").replace(/\s+/g," ")){const n=ch.codePointAt(0);if(n>=32&&n<127||n>=160&&n<256)out+=ch;else if(WIN[ch])out+=String.fromCharCode(WIN[ch]);else{const plain=ch.normalize("NFKD").replace(/[^\x20-\x7e]/g,"");if(plain)out+=plain;else if(/[\p{L}\p{N}]/u.test(ch))lost=true}}out=out.replace(/ +/g," ").trim();return lost&&!/[a-z0-9]/i.test(out)?"(text in a script this PDF cannot show)":out};
 const width=(t,size,bold)=>{let n=0;for(let i=0;i<t.length;i++)n+=WIDTHS[bold?1:0][t.charCodeAt(i)-32]||0;return n*size/1000};
 const f=n=>String(+n.toFixed(2)),rgb=h=>[1,3,5].map(i=>f(parseInt(h.slice(i,i+2),16)/255)).join(" "),Y=v=>842-v;
 const raw=(t,x,yy,size,o={})=>{if(o.align==="right")x-=width(t,size,o.bold);if(o.align==="center")x-=width(t,size,o.bold)/2;ops.push(`${rgb(o.color||C.text)} rg BT /${o.bold?"F2":"F1"} ${size} Tf ${f(x)} ${f(Y(yy))} Td (${t.replace(/([\\()])/g,"\\$1")}) Tj ET`)};
 const text=(t,x,yy,size=10,o)=>raw(clean(t),x,yy,size,o);
 const fit=(t,size,w,bold)=>{t=clean(t);if(width(t,size,bold)<=w)return t;while(t&&width(t+"\x85",size,bold)>w)t=t.slice(0,-1);return t.trimEnd()+"\x85"};
 const wrap=(t,size,w,bold)=>{const out=[];let line="";for(let word of clean(t).split(" ")){while(width(word,size,bold)>w){let n=word.length;while(n>1&&width(word.slice(0,n),size,bold)>w)n--;const room=line?line+" ":"";if(room)out.push(line);out.push(word.slice(0,n));line="";word=word.slice(n)}const next=line?line+" "+word:word;if(width(next,size,bold)>w){out.push(line);line=word}else line=next}if(line)out.push(line);return out};
 const box=(x,yy,w,h,color,radius=0)=>{if(w<=0)return;const a=Math.min(radius,w/2,h/2),k=a*.5523,t=Y(yy),b=Y(yy+h),q=x+w;ops.push(rgb(color)+" rg "+(a?`${f(x+a)} ${f(t)} m ${f(q-a)} ${f(t)} l ${f(q-a+k)} ${f(t)} ${f(q)} ${f(t-a+k)} ${f(q)} ${f(t-a)} c ${f(q)} ${f(b+a)} l ${f(q)} ${f(b+a-k)} ${f(q-a+k)} ${f(b)} ${f(q-a)} ${f(b)} c ${f(x+a)} ${f(b)} l ${f(x+a-k)} ${f(b)} ${f(x)} ${f(b+a-k)} ${f(x)} ${f(b+a)} c ${f(x)} ${f(t-a)} l ${f(x)} ${f(t-a+k)} ${f(x+a-k)} ${f(t)} ${f(x+a)} ${f(t)} c f`:`${f(x)} ${f(b)} ${f(w)} ${f(h)} re f`))};
 const stroke=(x1,y1,x2,y2,color=C.rule,w=.7)=>ops.push(`${rgb(color)} RG ${w} w ${f(x1)} ${f(Y(y1))} m ${f(x2)} ${f(Y(y2))} l S`);
 const frame=(x,yy,w,h,color)=>ops.push(`${rgb(color)} RG .9 w ${f(x)} ${f(Y(yy+h))} ${f(w)} ${f(h)} re S`);
 const arc=(cx,cy,radius,part,color,w)=>{if(part<=0)return;const steps=Math.max(1,Math.ceil(part*4)),d=part*2*Math.PI/steps,k=4/3*Math.tan(d/4);let a=Math.PI/2,s=`${rgb(color)} RG ${w} w ${f(cx+radius*Math.cos(a))} ${f(Y(cy)+radius*Math.sin(a))} m`;for(let i=0;i<steps;i++){const b=a-d,p=(t,e,z)=>f(cx+radius*(Math.cos(t)+z*e*Math.sin(t)))+" "+f(Y(cy)+radius*(Math.sin(t)-z*e*Math.cos(t)));s+=` ${p(a,k,1)} ${p(b,k,-1)} ${p(b,0,1)} c`;a=b}ops.push(s+" S")};
 const gauge=(cx,cy,radius,score,color,size,w)=>{arc(cx,cy,radius,1,C.rail,w);if(Number.isFinite(score))arc(cx,cy,radius,score/100,color,w);text(Number.isFinite(score)?String(score):"–",cx,cy+size*.35,size,{bold:true,color:C.ink,align:"center"})};
 const link=(x,yy,w,h,url)=>links.push({page:pages.length-1,x,y:yy,w,h,url});
 const page=()=>{ops=[];pages.push(ops);if(pages.length>1){text("SEO audit report",L,34,9,{bold:true,color:C.purple});raw(fit(site,9,300),R,34,9,{color:C.muted,align:"right"});stroke(L,43,R,43)}y=74};
 const room=h=>{if(y+h>BOTTOM)page()};
 const para=(t,o={})=>{const size=o.size||10,x=o.x||L,lead=o.lead||size*1.45;for(const line of wrap(t,size,o.width||WIDE,o.bold)){room(lead);raw(line,x,y,size,o);y+=lead}};
 const chapter=(title,intro)=>{page();marks.push({title,page:pages.length-1});raw(clean(title),L,y+10,21,{bold:true,color:C.ink});y+=34;if(intro){para(intro,{color:C.text});y+=8}};
 const heading=(t,intro,need=90)=>{room(need);y+=8;raw(clean(t),L,y+4,13,{bold:true,color:C.ink});y+=22;if(intro){para(intro,{size:9.5,color:C.muted});y+=5}};
 const pill=(t,x,yy,color)=>{const w=width(clean(t),8.5,true)+20;box(x,yy-9,w,13,C.tint,6.5);box(x+6,yy-5,5,5,color,2.5);text(t,x+14,yy,8.5,{bold:true,color:C.ink});return w};
 const stack=(x,yy,w,h,parts)=>{const list=parts.filter(p=>p[0]>0),sum=list.reduce((n,p)=>n+p[0],0),space=w-2*(list.length-1);for(const [n,color] of list){const size=space*n/sum;box(x,yy,size,h,color);x+=size+2}};
 const legend=(rows,x,yy)=>{for(const [label,color] of rows){box(x,yy-7,8,8,color,2);text(label,x+13,yy,9,{color:C.text});x+=width(clean(label),9)+31}};

 const host=new URL(r.start).hostname.replace(/^www\./,""),site=r.demo?"Sample report":host,date=new Date(r.date).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const rules=Array.isArray(r.ruleResults)?r.ruleResults:[],scores=Array.isArray(r.categoryScores)?r.categoryScores:[],of=s=>rules.filter(x=>x.status===s).length,inOrder=["High","Medium","Low","Review"],count=p=>issues.filter(x=>x.priority===p).length;
 const score=Number.isFinite(r.score)?r.score:null,measured=of("passed")+of("warning")+of("failed"),path=u=>{try{const x=new URL(u),plain=decodeURI(x.pathname);return x.hostname.replace(/^www\./,"")===host?(/^[\x20-\xff]*$/.test(plain)?plain:x.pathname)+x.search:u}catch{return String(u)}};
 const pageName=u=>path(u)==="/"?"Home page (/)":path(u);

 // 1. Summary
 page();marks.push({title:"Summary",page:0});
 box(0,0,595,118,C.purple);text("SEObySaran",L,34,11,{bold:true,color:C.white});text(date,R,34,10,{color:C.white,align:"right"});
 text("SEO audit report",L,72,25,{bold:true,color:C.white});raw(fit((r.demo?"Sample made from a test website: ":"")+new URL(r.start).href,11.5,WIDE),L,94,11.5,{color:"#e9e0f7"});
 gauge(L+58,191,47,score,C.bar,31,11);text("out of 100",L+58,217,8.5,{color:C.muted,align:"center"});
 y=162;const x0=L+138;text("SEO health: "+rating(score),x0,y+6,18,{bold:true,color:C.ink});y+=27;
 const worst=scores.filter(c=>Number.isFinite(c.score)&&c.score<85).sort((a,b)=>a.score-b.score).slice(0,2).map(c=>c.name);
 para(score===null?"The website could not be measured. See the page list near the end of this report.":(count("High")?many(count("High"),"high-priority issue needs","high-priority issues need")+" attention first. ":issues.length?"No high-priority issues were found. ":"No issues were found in the checks that could be measured. ")+(worst.length?"The "+(worst.length>1?"weakest areas are ":"weakest area is ")+worst.join(" and ")+".":score>=85?"All measured areas score 85 or more.":""),{x:x0,width:R-x0,size:10.5});
 y+=3;para("The score shows how many checks passed, with important areas counting more. It is not a Google score and does not predict rankings.",{x:x0,width:R-x0,size:9,color:C.muted});
 y=270;const tiles=[[r.checked,r.checked===1?"page checked":"pages checked"],[issues.length,issues.length===1?"issue to fix":"issues to fix"],[count("High"),"high priority"],[of("passed")+" of "+measured,"measured checks passed"]],tw=(WIDE-30)/4;
 tiles.forEach(([n,t],i)=>{const x=L+i*(tw+10);box(x,y,tw,58,C.tint,6);text(String(n),x+12,y+27,19,{bold:true,color:C.ink});text(t,x+12,y+44,9,{color:C.muted})});
 y=356;text(issues.length?"Start with these":"What to do next",L,y,14,{bold:true,color:C.ink});y+=22;
 issues.slice(0,3).forEach((x,i)=>{box(L,y-10,18,18,C.purple,9);text(String(i+1),L+9,y+2.5,9.5,{bold:true,color:C.white,align:"center"});raw(fit(x.name,11,310,true),L+28,y+2,11,{bold:true,color:C.ink});pill(x.priority,R-width(x.priority,8.5,true)-20,y+2,C[x.priority]);y+=16;for(const line of wrap(x.fix.replace(" listed below",""),9.5,WIDE-40).slice(0,2)){raw(line,L+28,y,9.5);y+=13}y+=12});
 if(!issues.length)para("Look at the checks marked “Review yourself” in the full list. A tool cannot judge those for you.");
 const toc=y+6;y=toc;text("In this report",L,y+10,14,{bold:true,color:C.ink});

 // 2. Scores
 chapter("Scores by area","A longer bar is better. The lowest scores come first, so start at the top. Areas with little data may change once more checks can be measured.");
 const sorted=[...scores].sort((a,b)=>(a.score??101)-(b.score??101)),bx=318,bw=142,top=y+2;
 for(const n of [0,50,100])text(String(n),bx+bw*n/100,top,8,{color:C.muted,align:"center"});
 for(const n of [0,50,100])stroke(bx+bw*n/100,top+5,bx+bw*n/100,top+12+sorted.length*32,C.rule,.6);
 y=top+24;for(const c of sorted){const total=groups.find(g=>g.name===c.name)?.checks.length||c.total,ok=Number.isFinite(c.score);text(c.name,L,y,10,{bold:true,color:C.ink});text(AREAS[c.name]||"",L,y+12,8.5,{color:C.muted});if(ok){box(bx,y-3,bw,9,C.rail,2);box(bx,y-3,Math.max(2,bw*c.score/100),9,C.bar,2)}text(ok?String(c.score):"–",bx+bw+10,y+5,11,{bold:true,color:C.ink});text(!ok?"Not measured":c.measured<total/2?"Limited data":rating(c.score),R,y+5,9,{color:C.text,align:"right"});y+=32}
 y+=8;heading("What happened in the "+rules.length+" checks",null,110);const keys=Object.keys(STATE).filter(k=>of(k));stack(L,y-4,WIDE,14,keys.map(k=>[of(k),STATE[k][1]]));y+=26;
 keys.forEach((k,i)=>{const x=L+(i%3)*WIDE/3,yy=y+Math.floor(i/3)*17;box(x,yy-7,8,8,STATE[k][1],2);text(STATE[k][0]+": "+of(k),x+13,yy,9.5)});y+=Math.ceil(keys.length/3)*17+2;para("The score uses only passed, warning and failed checks. “Review yourself” means a person needs to judge it.",{size:9,color:C.muted});

 // 3. Where the issues are
 if(issues.length){chapter("Where the issues are","Each issue is counted once here, even when it appears on several pages.");
  heading("Issues by priority",null,60);stack(L,y-4,WIDE,16,inOrder.map(p=>[count(p),C[p]]));y+=29;legend(inOrder.filter(count).map(p=>[p+": "+count(p),C[p]]),L,y);y+=20;
  const gains=issues.filter(x=>x.gain>=.05).sort((a,b)=>b.gain-a.gain).slice(0,8);
  if(gains.length){heading("Fixes that raise your score most","Points this report's score could gain if the issue is fixed on every page. These are estimates.",70+gains.length*22);const max=gains[0].gain;for(const x of gains){raw(fit(x.name,9.5,218),L,y+4,9.5,{color:C.ink});box(270,y-4,Math.max(2,225*x.gain/max),10,C.bar,2);text("+"+x.gain.toFixed(1),270+Math.max(2,225*x.gain/max)+7,y+4,9.5,{bold:true,color:C.ink});y+=22}y+=4}
  const byPage=new Map();for(const x of issues)for(const u of x.pages){if(!byPage.has(u))byPage.set(u,{High:0,Medium:0,Low:0,Review:0,n:0});const e=byPage.get(u);e[x.priority]++;e.n++}
  const rows=[...byPage].sort((a,b)=>b[1].High-a[1].High||b[1].n-a[1].n).slice(0,Math.max(5,Math.min(15,Math.floor((BOTTOM-y-75)/22))));
  heading("Issues on each page",byPage.size>rows.length?"The "+rows.length+" pages that need the most work, out of "+byPage.size+".":count("High")?"Pages with high-priority issues come first.":"Pages with the most issues come first.",110);legend(inOrder.filter(count).map(p=>[p,C[p]]),L,y+2);y+=22;const most=Math.max(...rows.map(x=>x[1].n));
  for(const [u,e] of rows){room(22);raw(fit(pageName(u),9.5,218),L,y+4,9.5,{color:C.ink});const w=Math.max(8,225*e.n/most);stack(270,y-4,w,10,inOrder.map(p=>[e[p],C[p]]));text(String(e.n),270+w+7,y+4,9.5,{bold:true,color:C.ink});y+=22}
 }

 // 4. Speed
 if(tests.length){chapter("Page speed","Google's speed test loads a page once on a simulated phone or computer. Scores of 90 or more are good, and below 50 is poor.");
  const level=n=>!Number.isFinite(n)?"none":n>=90?"good":n>=50?"fair":"poor",says={good:"Good",fair:"Needs work",poor:"Poor",none:"No rating"};
  for(const t of tests){heading((t.device==="desktop"?"Desktop":"Mobile")+" test",t.url,330);y+=36;t.categories.slice(0,4).forEach((c,i)=>{const x=L+60+i*(WIDE/4);gauge(x,y,27,c.score,C[level(c.score)],16,6);text(c.title,x,y+43,9.5,{bold:true,color:C.ink,align:"center"});text(says[level(c.score)],x,y+55,9,{color:C.muted,align:"center"})});y+=84;
   for(const m of t.lab){room(28);raw(fit(m.name,10,190,true),L,y,10,{bold:true,color:C.ink});text(LAB[m.id]||"",L,y+12,8.5,{color:C.muted});text(m.value,400,y+4,11,{bold:true,color:C.ink,align:"right"});box(434,y-3,7,7,C[m.rating]||C.none,3.5);text(says[m.rating]||says.none,447,y+4,9.5);stroke(L,y+19,R,y+19);y+=31}
   const real=(t.page||t.origin||[]).filter(m=>["lcp","inp","cls"].includes(m.id));
   heading("Real visitors, last 28 days",real.length?(t.page?"Chrome visits to this page.":"Too few visits to this page, so this covers the whole website."):"Google does not have enough visits to this website to show real visitor data.",real.length?130:50);
   if(real.length){legend([["Good",C.good],["Needs work",C.fair],["Poor",C.poor]],L,y+2);y+=22;for(const m of real){room(26);const v=m.id==="cls"?(m.value/100).toFixed(2):m.id==="inp"?Math.round(m.value)+" ms":(m.value/1000).toFixed(1)+" s";raw(fit(m.name,9.5,210),L,y+4,9.5,{color:C.ink});if(m.share?.length===3)stack(262,y-4,180,10,m.share.map((n,i)=>[n,[C.good,C.fair,C.poor][i]]));text(v+", "+(says[m.rating]||says.none).toLowerCase(),R,y+4,9.5,{bold:true,color:C.ink,align:"right"});y+=24}}
   const fixes=(t.categories.find(c=>c.id==="performance")?.issues||[]).filter(x=>x.rating!=="none").slice(0,5);if(fixes.length){heading("What to fix for speed",null,60);for(const x of fixes){const lines=wrap(x.title+(x.value?" ("+x.value+")":""),10,WIDE-20,true);room(lines.length*14+16);frame(L,y-8,9,9,C.muted);for(const line of lines){raw(line,L+18,y,10,{bold:true,color:C.ink});y+=14}if(x.detail)para(x.detail,{x:L+18,width:WIDE-20,size:9});y+=6}}
  }}

 // 5. Action plan
 if(issues.length){chapter("Action plan","Work from top to bottom and tick each box when the fix is live. Each issue shows what was found, how to fix it and where.");let n=0;
  for(const p of inOrder){const list=issues.filter(x=>x.priority===p);if(!list.length)continue;heading(p+" priority ("+list.length+")",PRIORITY[p],150);y+=5;
   for(const x of list){n++;const inner=WIDE-28,found=wrap(x.found,9.5,inner-54),fix=wrap(x.fix,9.5,inner-54),where=x.pages.slice(0,4),items=[...new Set(x.list.flatMap(e=>Array.isArray(e.items)?e.items:[]).map(String))].slice(0,3),h=34+(found.length+fix.length)*13+where.length*12+(x.pages.length>4?12:0)+(items.length?items.length*12+3:0);
    room(Math.min(h,700));const x1=L+24;frame(L,y-9,11,11,C.muted);raw(fit(n+". "+x.name,11,inner-110,true),x1,y,11,{bold:true,color:C.ink});raw(fit(x.category,8.5,150),R,y,8.5,{color:C.muted,align:"right"});y+=17;
    const block=(label,lines,size=9.5,lead=13,color=C.text)=>{text(label,x1,y,9,{bold:true,color:C.purple});for(const line of lines){raw(line,x1+54,y,size,{color});y+=lead}};
    block("Found",found);block("Fix",fix);block(x.pages.length>1?"Pages":"Page",[...where.map(u=>fit(pageName(u),9,inner-54)),...(x.pages.length>4?[clean("and "+many(x.pages.length-4,"more page"))]:[])],9,12,C.muted);if(items.length){block("Example"+(items.length>1?"s":""),items.map(t=>fit(t,9,inner-54)),9,12,C.muted)}
    stroke(x1,y-2,R,y-2);y+=17}
  }}

 // 6. First page
 const p=r.pages.find(x=>x.pageSignals),s=p?.pageSignals;
 if(s){chapter("A closer look at "+(path(p.url)==="/"?"your home page":"the first page"),"This shows one page in detail: "+p.url);
  heading("How it may look in Google","Google can choose a different title or description.",110);box(L,y-8,WIDE,76,C.tint,6);raw(fit(p.url,9,WIDE-28),L+14,y+9,9,{color:C.muted});raw(fit(p.title||"No title found",14,WIDE-28),L+14,y+28,14,{color:"#1a4fa0"});wrap(p.description||"No description found. Google will pick text from the page.",9.5,WIDE-28).slice(0,2).forEach((line,i)=>raw(line,L+14,y+44+i*13,9.5));y+=84;text("Title: "+many((p.title||"").length,"character")+" | Description: "+many((p.description||"").length,"character"),L,y,9,{color:C.muted});y+=16;
  const rd=p.readability;if(rd&&Number.isFinite(rd.score)){heading("How easy it is to read","Reading score "+rd.score+" out of 100, "+String(rd.grade).replace(/^./,c=>c.toLowerCase())+" level. Aim for 60 to 70, which most adults can read easily.",95);box(L,y+6,WIDE,8,C.rail,2);box(L+WIDE*.6,y+6,WIDE*.1,8,C.good);const mx=L+WIDE*Math.min(100,Math.max(0,rd.score))/100;box(Math.min(R-3,Math.max(L,mx-1.5)),y+1,3,18,C.ink);text("0, hard",L,y+31,8.5,{color:C.muted});text("Aim: 60–70",L+WIDE*.65,y+31,8.5,{bold:true,color:C.ink,align:"center"});text("100, easy",R,y+31,8.5,{color:C.muted,align:"right"});text("This page: "+rd.score,Math.min(R-32,Math.max(L+32,mx)),y-3,9,{bold:true,color:C.ink,align:"center"});y+=46;if(rd.score<60&&rd.tip)para(rd.tip,{size:9.5})}
  heading("What is on the page",null,90);const facts=[[s.words,"words"],[s.internalLinks,"links to your pages"],[s.externalLinks,"links to other sites"],[s.images,"images"]];facts.forEach(([n,t],i)=>{const x=L+i*(tw+10);box(x,y-6,tw,48,C.tint,6);text(String(n??"–"),x+12,y+16,15,{bold:true,color:C.ink});text(t,x+12,y+32,9,{color:C.muted})});y+=60;
  const heads=[1,2,3,4,5,6].map(n=>({n,...(s.headingGroups?.["h"+n]||{count:0,text:[]})})).filter(h=>h.count||h.n===1),most=Math.max(1,...heads.map(h=>h.count));
  heading("Headings","Headings are the outline of the page. Use one H1 for the topic, then H2 and H3 for its parts.",100);for(const h of heads){const names=(h.text||[]).filter(Boolean).slice(0,3),lines=names.length?wrap(names.map(t=>"“"+t+"”").join("  ")+(h.count>names.length?"  and "+(h.count-names.length)+" more":""),8.5,WIDE-130).slice(0,2):[];room(20+lines.length*11);text("H"+h.n,L,y+4,10,{bold:true,color:C.ink});box(L+28,y-3,Math.max(h.count?2:0,60*h.count/most),9,C.bar,2);text(String(h.count),L+28+Math.max(h.count?2:0,60*h.count/most)+6,y+4,9.5,{bold:true,color:C.ink});(lines.length?lines:[clean(h.count?"":"None found")]).forEach((line,i)=>raw(line,L+130,y+3+i*11,8.5,{color:C.muted}));y+=Math.max(20,lines.length*11+9)}
 }

 // 7. Every check
 chapter("All "+rules.length+" checks","The full record, for whoever does the work. If a check covers several pages, the result shown is the worst one.");
 for(const g of groups){const list=rules.filter(x=>x.category===g.name);if(!list.length)continue;heading(g.name,null,70);
  for(const x of list){const st=STATE[x.status]||[x.status,C.none],a=wrap(x.name,9,165,true),b=[...wrap(x.evidence||"No details available.",8.5,238),...(x.status==="advisory"&&x.fix?wrap(x.fix,8.5,238):[])],h=Math.max(a.length*11.5,b.length*11)+8;room(h);a.forEach((line,i)=>raw(line,L,y+i*11.5,9,{bold:true,color:C.ink}));box(L+175,y-6,6,6,st[1],3);text(st[0],L+185,y,8.5,{color:C.ink});b.forEach((line,i)=>raw(line,L+268,y+i*11,8.5));y+=h;stroke(L,y-11,R,y-11,C.grey3,.5)}}

 // 8. Pages, method, words
 chapter("Pages checked",many(r.pages.length,"page was","pages were")+" opened for this report."+(r.remaining>0?" "+many(r.remaining,"more address was","more addresses were")+" found but not checked.":""));
 text("Page",L,y,9,{bold:true,color:C.muted});text("Response",372,y,9,{bold:true,color:C.muted});text("Can Google list it?",R,y,9,{bold:true,color:C.muted,align:"right"});y+=7;stroke(L,y,R,y);y+=15;
 for(const q of r.pages){const yes=q.html?(q.indexable?"No block found":"Check settings"):"Not checked";room(30);raw(fit(pageName(q.url),9.5,315,true),L,y,9.5,{bold:true,color:C.ink});text(q.status?q.status===200?"200, working":String(q.status):"No answer",372,y,9.5);text(yes,R,y,9.5,{align:"right"});if(q.title)raw(fit(q.title,8.5,480),L,y+12,8.5,{color:C.muted});y+=q.title?21:10;stroke(L,y,R,y,C.grey3,.5);y+=14}
 chapter("How to read this report");
 heading("What was checked",null,80);para(r.demo?"This sample uses a small two-page test website, so you can see a full report without anyone's private data.":r.method||"Up to 15 public pages were read from the website.");if(!tests.length)para(r.demo?"Google's speed test is part of live audits only, so it is not in this sample.":"No speed test was finished when this report was downloaded. You can run one on the report page and download it again.");y+=6;
 heading("What this report cannot tell you",null,80);para("It does not include your Google rankings, visits, backlinks or competitors. Google Search Console is the free place to see how your pages do in Google. Fixing these issues helps, but no report can promise a ranking.");y+=6;
 heading("Words used in this report",null,120);for(const [a,b] of WORDS){const lines=wrap(b,9.5,WIDE-120);room(lines.length*13+6);text(a,L,y,9.5,{bold:true,color:C.ink});for(const line of lines){raw(line,L+120,y,9.5);y+=13}y+=5}
 y+=8;room(86);box(L,y,WIDE,76,C.tint,8);text("Need help with the fixes?",L+18,y+26,13,{bold:true,color:C.ink});text("Talk to Saran Senthilkumar: seobysaran.in/#contact",L+18,y+44,10);link(L+18,y+34,300,14,"https://seobysaran.in/#contact");text("Made the changes? Run the audit again: seobysaran.in/audit",L+18,y+60,10);link(L+18,y+50,300,14,"https://seobysaran.in/audit/");

 // Contents on page 1, now that the page numbers are known.
 const last=ops;ops=pages[0];y=toc+32;const half=Math.ceil((marks.length-1)/2);marks.slice(1).forEach((m,i)=>{const x=L+(i>=half?WIDE/2+12:0),yy=y+(i%half)*21;text(m.title,x,yy,10);text(String(m.page+1),x+WIDE/2-12,yy,10,{bold:true,color:C.ink,align:"right"});stroke(x,yy+6,x+WIDE/2-12,yy+6);links.push({page:0,x,y:yy-12,w:WIDE/2-12,h:18,to:m.page})});
 pages.forEach((o,i)=>{ops=o;text("Report by seobysaran.in/audit",L,818,8.5,{color:C.muted});text("Page "+(i+1)+" of "+pages.length,R,818,8.5,{color:C.muted,align:"right"})});ops=last;

 // Write the file.
 const str=t=>"("+t.replace(/([\\()])/g,"\\$1")+")",objs=["","","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"],id=i=>5+i*2;
 pages.forEach((o,i)=>{const stream=o.join("\n"),notes=links.filter(l=>l.page===i).map(l=>`<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${f(l.x)} ${f(Y(l.y+l.h))} ${f(l.x+l.w)} ${f(Y(l.y))}] `+(l.url?`/A << /S /URI /URI ${str(l.url)} >>`:`/Dest [${id(l.to)} 0 R /Fit]`)+" >>").join(" ");objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id(i)+1} 0 R`+(notes?` /Annots [${notes}]`:"")+" >>",`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)});
 objs[1]=`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>id(i)+" 0 R").join(" ")}] >>`;
 const outline=objs.length+1;objs.push(`<< /Type /Outlines /First ${outline+1} 0 R /Last ${outline+marks.length} 0 R /Count ${marks.length} >>`);marks.forEach((m,i)=>objs.push(`<< /Title ${str(clean(m.title))} /Parent ${outline} 0 R /Dest [${id(m.page)} 0 R /Fit]`+(i?` /Prev ${outline+i} 0 R`:"")+(i<marks.length-1?` /Next ${outline+i+2} 0 R`:"")+" >>"));
 const info=objs.length+1;objs.push(`<< /Title ${str(clean("SEO audit report: "+(r.demo?"sample":host)))} /Author (SEObySaran) >>`);
 objs[0]=`<< /Type /Catalog /Pages 2 0 R /Outlines ${outline} 0 R /Lang (en) /ViewerPreferences << /DisplayDocTitle true >> >>`;
 let out="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";const at=[];objs.forEach((o,i)=>{at.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});const xref=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+at.map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return new Blob([Uint8Array.from(out,ch=>ch.charCodeAt(0))],{type:"application/pdf"});
};
})();
