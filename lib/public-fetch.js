import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import ipaddr from 'ipaddr.js';
const UA='SEObySaranAudit/1.0 (+https://seobysaran.in/audit/)';
export function parsePublicUrl(input) {
 if(typeof input!=='string'||input.length>1000)throw Error('Invalid website URL.');
 let u;try{u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(input.trim())?input.trim():'https://'+input.trim())}catch{throw Error('Invalid website URL.')}
 const host=u.hostname.toLowerCase();
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!host.includes('.')||net.isIP(host)||host.includes(':')||host.endsWith('.')||/\.(localhost|local|internal|test|invalid|onion|home|lan)$/.test(host))throw Error('Only public HTTP and HTTPS domain URLs on standard ports are supported.');
 u.hash='';return u;
}
export const siteKey=u=>u.hostname.toLowerCase().replace(/^www\./,'');
export function sameSite(a,b){return siteKey(a)===siteKey(b)}
export function isPublicAddress(address){
 try {const parsed=ipaddr.process(address);return parsed.range()==='unicast'}catch{return false}
}
export async function resolvePublic(host,timeout=3000){
 let timer;try{const records=await Promise.race([dns.lookup(host,{all:true,verbatim:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('DNS lookup timeout.')),timeout)})]);if(!records.length||records.some(r=>!isPublicAddress(r.address)))throw Error('Host resolves to a non-public network address.');return records[0]}finally{clearTimeout(timer)}
}
export function createFetcher({deadline=Date.now()+40000,maxRequests=32,limitBytes=1500000}={}){
 let requests=0;const cache=new Map();
 async function fetchOne(input,{owner,redirects=4,allowRedirect}={}){
  let url=parsePublicUrl(String(input)),chain=[];
  if(owner&&!sameSite(owner,url))throw Error('Off-site destination not fetched.');
  for(let hop=0;hop<=redirects;hop++){
   if(Date.now()>deadline||requests>=maxRequests)throw Error('Audit request budget exhausted.');
   const cacheKey=url.href;
   let result=cache.get(cacheKey);
   if(!result){
    requests++;const started=Date.now(),remaining=Math.min(5000,deadline-started);
    if(remaining<200)throw Error('Audit time budget exhausted.');
    const record=await resolvePublic(url.hostname,Math.min(remaining,2500));
    result=await new Promise((resolve,reject)=>{
     let timer;const client=url.protocol==='https:'?https:http;
     const req=client.request(url,{method:'GET',agent:false,servername:url.hostname,headers:{'User-Agent':UA,'Accept':'text/html,application/xhtml+xml,application/xml,text/xml,text/plain;q=0.9,*/*;q=0.1','Accept-Encoding':'identity'},lookup(_host,options,cb){if(options?.all)cb(null,[record]);else cb(null,record.address,record.family)}},res=>{
      const chunks=[];let bytes=0;const cap=limitBytes;let truncated=false;let certificate=null;try{const c=res.socket?.getPeerCertificate?.();if(c?.valid_to)certificate={validTo:c.valid_to}}catch{}
      res.on('data',chunk=>{bytes+=chunk.length;if(bytes<=cap)chunks.push(chunk);else{truncated=true;res.destroy();resolve({url:url.href,status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('utf8'),truncated,elapsed:Date.now()-started,certificate:null})}});
      res.on('end',()=>{resolve({url:url.href,status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('utf8'),truncated,elapsed:Date.now()-started,certificate})});
      res.on('error',reject)
     });
     timer=setTimeout(()=>req.destroy(Error('Request timed out.')),Math.min(remaining,Math.max(1,deadline-Date.now())));
     req.on('close',()=>clearTimeout(timer));req.on('error',reject);req.end();
    });
    cache.set(cacheKey,result);
   }
   if(result.status>=300&&result.status<400&&result.headers.location){
    const destination=parsePublicUrl(new URL(result.headers.location,url).href);chain.push({from:url.href,to:destination.href,status:result.status});
    if(chain.some(x=>x.from===destination.href))return {...result,chain,loop:true};
    if(!sameSite(owner||parsePublicUrl(String(input)),destination))return {...result,chain,offSite:true};
    if(hop===redirects)return {...result,chain,redirectLimit:true};
    if(allowRedirect&&!(await allowRedirect(destination)))return {...result,chain,robotsBlocked:true};
    url=destination;continue;
   }
   return {...result,chain};
  }
 }
 return {fetch:fetchOne,cache,get used(){return requests}};
}
