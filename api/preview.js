// Verify public DNS before allowing a browser-only preview. Never proxy page content.
import {parsePublicUrl,resolvePublic} from '../lib/public-fetch.js';
let active=0;
const quotas=new Map();
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>2000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 let url;
 try{if(body?.permission!==true)throw Error('Permission required');url=parsePublicUrl(body.url)}catch{return res.status(400).json({error:'Public website URL and permission required'})}
 const now=Date.now(),ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').slice(0,100);
 for(const [key,value] of quotas)if(value.until<=now)quotas.delete(key);
 const q=quotas.get(ip)||{n:0,until:now+60000};
 if(active>=4||q.n>=4||quotas.size>=1000&&!quotas.has(ip))return res.status(429).json({error:'Preview capacity reached'});
 q.n++;quotas.set(ip,q);active++;
 try{await resolvePublic(url.hostname);return res.status(200).json({url:url.href})}
 catch{return res.status(400).json({error:'Website preview unavailable'})}
 finally{active--}
}
