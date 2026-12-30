import {setAuditSharing,validShareRequest} from '../lib/audit-store.js';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'POST required'});
  if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
  let body=req.body;
  try {if(typeof body ==='string'){if(body.length>2000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
  if(!validShareRequest(body))return res.status(400).json({error:'An audit share token and explicit sharing action are required.'});
  try {
    const result=await setAuditSharing(body);
    if(!result.authorized)return res.status(403).json({error:'This report cannot be shared or removed with this token.'});
    if(result.unavailable)return res.status(409).json({error:'This report has no eligible score or has expired.'});
    return res.status(200).json({shared:result.shared});
  }catch{return res.status(503).json({error:'Sharing is temporarily unavailable.'})}
}
