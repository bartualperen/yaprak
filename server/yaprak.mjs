// Single-user encrypted snapshot store. TLS terminates at the reverse proxy.
import http from 'node:http';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,unlinkSync} from 'node:fs';
import {resolve,join} from 'node:path';
const dir=resolve(process.env.YAPRAK_DATA||'./yaprak-data');
mkdirSync(dir,{recursive:true,mode:0o700});
const auth=join(dir,'auth'),file=join(dir,'snapshot');
const hash=data=>createHash('sha256').update(data).digest('hex');
if(process.argv.includes('--init')){
 if(existsSync(file)||existsSync(auth))throw Error('Mevcut depo için yeni anahtar oluşturulmadı.');
 const secret=randomBytes(32);
 writeFileSync(auth,hash(hash(secret)),{mode:0o600,flag:'wx'});
 console.log(secret.toString('hex'));process.exit(0)
}
const expected=Buffer.from(readFileSync(auth,'utf8').trim(),'hex');
if(expected.length!==32)throw Error('Geçersiz depo');
const max=48*1024*1024+32;
const origins=new Set(['https://yaprak.app','app://yaprak',process.env.YAPRAK_TEST_ORIGIN].filter(Boolean));
let tag=existsSync(file)?'"'+hash(readFileSync(file))+'"':'"empty"';
const server=http.createServer(async(req,res)=>{
 const end=(code,data)=>{res.writeHead(code);res.end(data)};
 try{
  const origin=req.headers.origin;
  if(req.url!=='/v1/snapshot')return end(404);
  if(origin&&!origins.has(origin))return end(403);
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Access-Control-Allow-Methods','GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, If-Match, If-None-Match');
  res.setHeader('Access-Control-Expose-Headers','ETag');
  if(req.method==='OPTIONS')return end(204);
  const bearer=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!bearer||!timingSafeEqual(expected,Buffer.from(hash(bearer),'hex')))return end(401);
  res.setHeader('ETag',tag);
  if(req.method==='GET'){
   if(req.headers['if-none-match']===tag)return end(304);
   if(tag==='"empty"')return end(204);
   res.setHeader('Content-Type','application/octet-stream');
   return end(200,readFileSync(file))
  }
  if(req.method!=='PUT')return end(405);
  if(req.headers['if-match']!==tag)return end(412);
  if(+req.headers['content-length']>max)return end(413);
  let n=0;const chunks=[];
  for await(const chunk of req){
   n+=chunk.length;if(n>max)return end(413);chunks.push(chunk)
  }
  if(n<29)return end(400);
  // Recheck after reading the body. No await between compare and atomic swap.
  if(req.headers['if-match']!==tag)return end(412);
  const data=Buffer.concat(chunks),temp=file+'.new';
  try{writeFileSync(temp,data,{mode:0o600,flush:true});renameSync(temp,file)}
  finally{if(existsSync(temp))unlinkSync(temp)}
  tag='"'+hash(data)+'"';res.setHeader('ETag',tag);end(204)
 }catch{if(!res.headersSent)end(500);else res.destroy()}
});
server.requestTimeout=90000;
server.listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('Yaprak '+server.address().port));
