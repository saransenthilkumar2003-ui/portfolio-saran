// Flesch Reading Ease for English page copy. No dependencies.
// Score = 206.835 - 1.015 x (words / sentences) - 84.6 x (syllables / words)
export const TARGET={min:60,max:70,label:'8th–9th grade'};
const MIN_WORDS=100,MIN_SENTENCES=3,LONG_SENTENCE=25;
const BANDS=[[90,'5th grade','Very easy'],[80,'6th grade','Easy'],[71,'7th grade','Fairly easy'],[60,'8th–9th grade','Plain English'],[50,'10th–12th grade','Fairly difficult'],[30,'College','Difficult'],[10,'College graduate','Very difficult'],[0,'Professional','Extremely difficult']];
export const readingLevel=score=>{const [,grade,label]=BANDS.find(b=>score>=b[0])||BANDS.at(-1);return {grade,label}};

const IRREGULAR={business:2,businesses:3,every:2,everyone:3,everything:3,different:3,evening:2,people:2,being:2,seeing:2,something:2,sometimes:2,someone:2,somewhere:2,therefore:2,maybe:2,area:3,areas:3,idea:3,ideas:3,website:2,websites:2,homepage:2,online:2,create:2,creates:2,created:3,creating:3,creative:3,creation:3,science:2,client:2,clients:2,quiet:2,diet:2,trial:2,real:1,really:2,course:1,courses:2,one:1,once:1,done:1,have:1,wednesday:2,interest:2,interested:3,interesting:3,comfortable:4,several:3,favorite:3,vegetable:4,camera:3,poem:2,doing:2,going:2,via:2,experience:4,experiences:5,experienced:4,element:3,elements:3,audience:3,audiences:4,creator:3,creators:3,anyone:3,safety:2,behavior:3,behaviour:3,unique:2,entire:3,algorithm:4,algorithms:4,opinion:3,january:4,framework:2,frameworks:2,everyday:3,everywhere:3,wherever:3,controlled:2,genuinely:4,linear:3,react:2,union:2,installed:2,aren:1,isn:2,doesn:2,didn:2,wasn:2,hasn:2,hadn:2,couldn:2,wouldn:2,shouldn:2};
export function countSyllables(input){
 if(/^[B-DF-HJ-NP-TV-XZ]{2,5}s?$/.test(input))return input.replace(/s$/,'').length; // PDF, CSV, CTR are spelled out
 const word=input.toLowerCase().replace(/[’']s$/,'').replace(/[^a-z]/g,'').replace(/ically$/,'icly');
 if(!word)return 1; // numbers and symbols
 if(Object.hasOwn(IRREGULAR,word))return IRREGULAR[word];
 if(/^[aeiou][^aeiou]e$|^eye$/.test(word))return 1; // are, use, age
 if(word.length<=3)return Math.max(1,(word.match(/[aeiouy]+/g)||[]).length+(/^(seo|geo|aeo|neo|bio|duo|ios)$/.test(word)?1:0));
 let w=word,extra=0;
 // Compound words keep a silent e in the middle: some-thing, home-work.
 w=w.replace(/^(some|home|fore|here|there|where|side|life|time|make|wire|safe|use|care|hope|white|base|name|page|site|note|state|price)(?=[bcdfghjklmnpqrstvwz][a-z]{2,})/,m=>{extra++;return ''});
 w=w.replace(/(ful|less|ness|ment|ments|ly)$/,m=>{extra++;return ''});if(extra&&/[^aeiou]e$/.test(w)&&!/[^aeiouy]le$/.test(w)&&/[aeiouy].*e$/.test(w))w=w.slice(0,-1);
 if(/[^aeiouy]i$/.test(w)&&extra)w=w.slice(0,-1)+'y';
 if(/[^aeiouytd]ed$/.test(w)&&!/[^aeiouy]led$/.test(w)&&/[aeiouy].*ed$/.test(w))w=w.slice(0,-2);
 else if(/es$/.test(w)&&!/(?:[sxz]|ch|sh|[cg])es$/.test(w)&&!/[^aeiouy]les$/.test(w)&&/[aeiouy].*es$/.test(w))w=w.slice(0,-2);
 else if(/[^aeiouy]e$/.test(w)&&!/[^aeiouyl]le$/.test(w)&&/[aeiouy].*e$/.test(w))w=w.slice(0,-1);
 let n=(w.match(/[aeiouy]+/g)||[]).length;
 n+=(w.match(/[^cgstx]ia(?!ge)|[^aeiou]io(?=[^nu]|$)|[^cgstx]ion|[^cgstxr]iou|[^gq]ua(?=[lt])|[aeiou]ing|iu|[^g]eo|ier$|iet|[^aeiou]ying|ism$|[aeiou]y[aeiou]/g)||[]).length;
 return Math.max(1,n+extra);
}

const BLOCK=new Set('address article blockquote body dd div dl dt figure li main ol p section ul details summary'.split(' '));
// Paragraph-like text only: headings, buttons, forms, tables and code are not sentences.
export function readableBlocks($,root){
 const el=root.clone();el.find('script,style,noscript,template,svg,iframe,header,footer,nav,aside,h1,h2,h3,h4,h5,h6,button,form,select,textarea,table,pre,figcaption,[hidden],[aria-hidden=true]').remove();
 const blocks=[];let text='',linked=0;
 // A block that is nearly all links is a menu, not a paragraph.
 const flush=()=>{const t=text.replace(/\s+/g,' ').trim();if(t&&linked<t.length*.8)blocks.push(t);text='';linked=0};
 const walk=(node,inLink)=>{
  if(node.type==='text'){text+=node.data;if(inLink)linked+=node.data.trim().length;return}
  if(node.type!=='tag'&&node.type!=='root')return;if(node.name==='br'){text+=' ';return}
  if(node.name==='a'&&node.prev?.name==='a')text+=' ';
  const block=BLOCK.has(node.name);if(block)flush();for(const child of node.children||[])walk(child,inLink||node.name==='a');if(block)flush();
 };
 el.each((_,n)=>walk(n,false));flush();return blocks;
}
const wordsIn=s=>s.match(/[\p{L}\p{N}]+(?:[’'\-.][\p{L}\p{N}]+)*/gu)||[];
const syllablesIn=word=>word.split(/[-.]/).reduce((n,part)=>n+countSyllables(part),0);
function sentencesIn(block){
 const safe=block.replace(/\b(e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|sr|jr|st|no|inc|ltd|co|approx|fig)\./gi,(m,a)=>a.replace(/\./g,'\u0001')+'\u0001').replace(/\b([A-Z])\.(?=\s?[A-Z]\b)/g,'$1\u0001');
 return safe.split(/(?<=[.!?…]["”’')\]]*)\s+(?=["“‘'(\[]*[\p{Lu}\p{N}])/u).map(s=>s.replace(/\u0001/g,'.').trim()).filter(Boolean);
}
const flesch=(words,sentences,syllables)=>206.835-1.015*(words/sentences)-84.6*(syllables/words);

export function analyseReadability(blocks){
 const rows=[];
 for(const block of blocks)for(const text of sentencesIn(block)){const words=wordsIn(text);
  // Skip labels such as "Read more" or "4.8 rating": short, with no end punctuation.
  if(!words.length||words.length<5&&!/[.!?…]["”’')\]]*$/.test(text))continue;
  rows.push({text,words,count:words.length,syllables:words.reduce((n,w)=>n+syllablesIn(w),0)})}
 const letters=blocks.join(' ').match(/\p{L}/gu)||[],latin=letters.filter(c=>/\p{Script=Latin}/u.test(c)).length;
 const notEnglish='Not scored: the text does not appear to be in English. This formula works for English only.';
 if(letters.length>=100&&latin/letters.length<.7)return {score:null,words:rows.reduce((n,r)=>n+r.count,0),sentences:rows.length,reason:notEnglish};
 const all=rows.flatMap(r=>r.words),words=all.length,sentences=rows.length;
 if(words<MIN_WORDS||sentences<MIN_SENTENCES)return {score:null,words,sentences,reason:'Not enough text to score: '+words+' words in full sentences. At least '+MIN_WORDS+' are needed.'};
 const common=all.filter(w=>/^(the|and|of|to|is|for|with|that|this|your|are|you|it|we|our|in|on|can)$/i.test(w)).length/words;
 if(common<.1)return {score:null,words,sentences,reason:notEnglish};
 const syllables=rows.reduce((n,r)=>n+r.syllables,0),wps=words/sentences,spw=syllables/words;
 const score=Math.round(Math.max(0,Math.min(100,flesch(words,sentences,syllables)))),{grade,label}=readingLevel(score),long=rows.filter(r=>r.count>LONG_SENTENCE);
 const hard=new Map();for(const w of all){const k=w.toLowerCase().replace(/[’']s$/,'');if(/^[a-z]+$/.test(k)&&countSyllables(k)>=4)hard.set(k,(hard.get(k)||0)+1)}
 const hardest=rows.filter(r=>r.count>=12).map(r=>({...r,ease:flesch(r.count,1,r.syllables)})).filter(r=>r.ease<TARGET.min).sort((a,b)=>a.ease-b.ease).slice(0,5);
 // Sentence length that would reach the target with the current words.
 const needed=Math.floor((206.835-84.6*spw-TARGET.min)/1.015);
 const tip=score>TARGET.max?'This is easier than the target, which is fine for most readers. No change is needed.':score>=TARGET.min?'The text is in the target range. Keep sentences and words at this level.':
  needed>=10?'Shorten sentences from an average of '+wps.toFixed(1)+' words to about '+needed+' or fewer. Split the long sentences listed first.':
  'Long words are the main cause. Replace them with everyday words where the meaning stays the same'+(wps>15?', and split long sentences.':'.');
 return {score,grade,label,words,sentences,wordsPerSentence:+wps.toFixed(1),syllablesPerWord:+spw.toFixed(2),longSentences:long.length,tip,
  hardest:hardest.map(r=>({words:r.count,text:r.text.length>280?r.text.slice(0,279)+'…':r.text})),
  hardWords:[...hard].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,12).map(([word,count])=>({word,count}))};
}
