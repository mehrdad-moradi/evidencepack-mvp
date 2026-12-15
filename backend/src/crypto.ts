import {createHash,createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
export const uuid=()=>randomUUID();
export const sha256=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex');
export const randomToken=(bytes=32)=>randomBytes(bytes).toString('base64url');
export const hashToken=(t:string)=>sha256(t);
export function isExpired(expiresAt:string|Date,now=new Date()){return new Date(expiresAt).getTime()<=now.getTime();}
const b64u=(b:Buffer|string)=>Buffer.from(b).toString('base64url');
export interface JwtPayload{sub:string;email:string;iat:number;exp:number;[k:string]:unknown}
export function signJwt(payload:Record<string,unknown>,secret:string,ttlSec:number,nowSec=Math.floor(Date.now()/1000)):string{
  const header=b64u(JSON.stringify({alg:'HS256',typ:'JWT'}));
  const body=b64u(JSON.stringify({...payload,iat:nowSec,exp:nowSec+ttlSec}));
  const sig=createHmac('sha256',secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}
export function verifyJwt(token:string,secret:string,nowSec=Math.floor(Date.now()/1000)):JwtPayload{
  const parts=token.split('.'); if(parts.length!==3) throw new Error('invalid token');
  const [header,body,sig]=parts;
  const expected=createHmac('sha256',secret).update(`${header}.${body}`).digest();
  const got=Buffer.from(sig,'base64url');
  if(got.length!==expected.length||!timingSafeEqual(got,expected)) throw new Error('invalid signature');
  const hdr=JSON.parse(Buffer.from(header,'base64url').toString());
  if(hdr.alg!=='HS256') throw new Error('invalid alg');
  const payload=JSON.parse(Buffer.from(body,'base64url').toString()) as JwtPayload;
  if(!payload.exp||payload.exp<=nowSec) throw new Error('token expired');
  return payload;
}
// Hash-chained activity log
export function chainHash(prevHash:string,entry:Record<string,unknown>):string{
  return sha256(prevHash+'|'+JSON.stringify(entry,Object.keys(entry).sort()));
}
export function verifyChain(entries:{prevHash:string;hash:string;entry:Record<string,unknown>}[]):boolean{
  let prev='GENESIS';
  for(const e of entries){
    if(e.prevHash!==prev) return false;
    if(chainHash(e.prevHash,e.entry)!==e.hash) return false;
    prev=e.hash;
  }
  return true;
}
export const escapeHtml=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function slugify(s:string){return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'item';}
