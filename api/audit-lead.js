import {saveLead,validLeadRequest} from '../lib/audit-store.js';
// Saves the email a visitor gives when downloading the PDF. Only the browser that ran the audit holds its token.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>2000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 if(!validLeadRequest(body))return res.status(400).json({error:'A completed audit and valid email are required.'});
 try{
  const result=await saveLead(body);
  if(!result.authorized)return res.status(403).json({error:'This email cannot be saved for this report.'});
  return res.status(200).json({leadSaved:true});
 }catch{return res.status(503).json({error:'Your email could not be saved right now.'})}
}
