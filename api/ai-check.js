import {database} from '../lib/audit-store.js';
import {googleUser,startCheck,answerCheck} from '../lib/ai-check.js';
export const config={maxDuration:60};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>3000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 if(!body||typeof body!=='object'||!['start','answer'].includes(body.step))return res.status(400).json({error:'Invalid check.'});
 try{
  const user=await googleUser(req.headers.authorization),db=database();
  return res.status(200).json(await (body.step==='start'?startCheck:answerCheck)(db,user,body));
 }catch(e){
  if(!e.status)console.error('AI check failed:',e?.code||e?.message);
  return res.status(e.status||503).json({error:e.status?e.message:'AI checks are not available right now.',code:e.code&&e.status?e.code:undefined});
 }
}
