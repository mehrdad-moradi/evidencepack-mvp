import Fastify, {type FastifyInstance, type FastifyReply, type FastifyRequest} from 'fastify';
import bcrypt from 'bcryptjs';
import {z} from 'zod';
import type {Config} from './config.js';
import type {Db} from './db.js';
import {chainHash,escapeHtml,hashToken,isExpired,randomToken,sha256,signJwt,slugify,uuid,verifyJwt} from './crypto.js';
import {can,type Action} from './permissions.js';
import {alertThreshold,expiryStatus,markdownToHtml,sanitizeHtml,summarizeState} from './logic.js';
import {createStorage,type Storage} from './storage.js';
import {createMailer,type Mailer} from './mail.js';

export interface AppDeps{cfg:Config;db:Db;storage?:Storage;mailer?:Mailer}
const email=z.string().email().max(254);
class HttpError extends Error{constructor(public status:number,msg:string){super(msg)}}
const err=(s:number,m:string)=>{throw new HttpError(s,m)};

export function buildApp({cfg,db,storage,mailer}:AppDeps):FastifyInstance{
  const store=storage||createStorage(cfg);
  const mail=mailer||createMailer(cfg);
  const app=Fastify({logger:cfg.nodeEnv!=='test',bodyLimit:cfg.bodyLimitBytes});
  // rate limit: in-memory fixed window (single-instance; use Redis/gateway when scaling out)
  const buckets=new Map<string,{count:number;reset:number}>();
  function rateLimit(req:FastifyRequest,bucket:string,max:number,windowMs=60000){
    const key=`${bucket}:${req.ip}`; const now=Date.now();
    let b=buckets.get(key); if(!b||b.reset<now){b={count:0,reset:now+windowMs};buckets.set(key,b);}
    if(++b.count>max) err(429,'rate limit exceeded');
  }
  app.addHook('onRequest',async(req,reply)=>{
    reply.header('x-content-type-options','nosniff');
    reply.header('x-frame-options','DENY');
    reply.header('referrer-policy','no-referrer');
    reply.header('content-security-policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
    if(cfg.nodeEnv==='production') reply.header('strict-transport-security','max-age=31536000; includeSubDomains');
    const origin=req.headers.origin;
    if(origin&&cfg.corsOrigins.includes(origin)){
      reply.header('access-control-allow-origin',origin);
      reply.header('vary','Origin');
      reply.header('access-control-allow-headers','content-type,authorization,x-admin-key');
      reply.header('access-control-allow-methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');
    }
    if(req.method==='OPTIONS'){reply.code(204).send();return;}
    const url=req.url.split('?')[0];
    if(url.startsWith('/api/auth/')) rateLimit(req,'auth',30);
    else if(url.startsWith('/api/public/')||url.startsWith('/api/supplier/')||url.startsWith('/supplier/')||url.startsWith('/public/')) rateLimit(req,'public',60);
    else if(url.startsWith('/api/')) rateLimit(req,'api',600);
  });
  app.setErrorHandler((e,req,reply)=>{
    if(e instanceof HttpError) return reply.code(e.status).send({error:e.message});
    if(e instanceof z.ZodError) return reply.code(400).send({error:'validation failed',issues:e.issues.map(i=>({path:i.path.join('.'),message:i.message}))});
    req.log.error(e);
    const status=(e as any).statusCode||500;
    return reply.code(status).send({error:status>=500?'internal error':(e as Error).message});
  });

  const q=async(sql:string,params:unknown[]=[])=>(await db.query(sql,params)).rows;
  const one=async(sql:string,params:unknown[]=[])=>(await q(sql,params))[0]||null;
  async function activity(orgId:string|null,projectId:string|null,actor:string,action:string,detail:Record<string,unknown>={}){
    const last=projectId?await one('SELECT hash FROM activity_log WHERE project_id=$1 ORDER BY created_at DESC, id DESC LIMIT 1',[projectId])
      :await one('SELECT hash FROM activity_log WHERE org_id=$1 AND project_id IS NULL ORDER BY created_at DESC, id DESC LIMIT 1',[orgId]);
    const prevHash=last?.hash||'GENESIS';
    const entry={orgId,projectId,actor,action,detail};
    await q('INSERT INTO activity_log (id,org_id,project_id,actor,action,detail,prev_hash,hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [uuid(),orgId,projectId,actor,action,JSON.stringify(detail),prevHash,chainHash(prevHash,entry)]);
  }
  async function audit(orgId:string|null,actor:string,action:string,detail:Record<string,unknown>={}){
    await q('INSERT INTO audit_log (id,org_id,actor,action,detail) VALUES ($1,$2,$3,$4,$5)',[uuid(),orgId,actor,action,JSON.stringify(detail)]);
  }
  function authUser(req:FastifyRequest):{id:string;email:string}{
    const h=req.headers.authorization||'';
    if(!h.startsWith('Bearer ')) err(401,'missing bearer token');
    try{const p=verifyJwt(h.slice(7),cfg.jwtSecret);return{id:String(p.sub),email:String(p.email)};}
    catch{return err(401,'invalid or expired token') as never;}
  }
  async function roleInOrg(userId:string,orgId:string):Promise<string|null>{
    const m=await one('SELECT role FROM memberships WHERE user_id=$1 AND org_id=$2',[userId,orgId]);
    return m?.role||null;
  }
  async function requireOrg(req:FastifyRequest,orgId:string,action:Action){
    const user=authUser(req); const role=await roleInOrg(user.id,orgId);
    if(!role) err(404,'organisation not found');
    if(!can(role,action)) err(403,'insufficient role');
    return {user,role:role!};
  }
  async function getProject(id:string){const p=await one('SELECT * FROM projects WHERE id=$1',[id]);if(!p)err(404,'project not found');return p;}
  async function requireProject(req:FastifyRequest,id:string,action:Action){
    const user=authUser(req); const project=await getProject(id);
    const role=await roleInOrg(user.id,project.org_id);
    if(!role) err(404,'project not found');
    if(!can(role,action)) err(403,'insufficient role');
    return {user,role:role!,project};
  }
  function requireAdminKey(req:FastifyRequest){
    if(!cfg.adminKey||req.headers['x-admin-key']!==cfg.adminKey) err(401,'invalid admin key');
  }
  async function issueTokens(user:{id:string;email:string}){
    const accessToken=signJwt({sub:user.id,email:user.email},cfg.jwtSecret,cfg.jwtAccessTtlSec);
    const refreshToken=randomToken(48);
    await q('INSERT INTO refresh_tokens (id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,$4)',
      [uuid(),user.id,hashToken(refreshToken),new Date(Date.now()+cfg.jwtRefreshTtlSec*1000).toISOString()]);
    return {accessToken,refreshToken};
  }
  const pubUser=(u:any)=>({id:u.id,email:u.email,name:u.name});
  async function firstOrg(userId:string){
    const o=await one('SELECT o.id,o.name,m.role FROM memberships m JOIN organisations o ON o.id=m.org_id WHERE m.user_id=$1 ORDER BY m.created_at LIMIT 1',[userId]);
    return o?{id:o.id,name:o.name,role:o.role}:null;
  }

  app.get('/health',async()=>({ok:true,service:'evidencepack-backend',time:new Date().toISOString()}));
  app.get('/api/docs',async()=>({endpoints:ENDPOINTS}));

  // ---- Auth ----
  app.post('/api/auth/register',async(req,reply)=>{
    const b=z.object({email,password:z.string().min(10).max(200),name:z.string().min(1).max(120),orgName:z.string().min(1).max(160)}).parse(req.body);
    if(await one('SELECT id FROM users WHERE email=$1',[b.email.toLowerCase()])) err(409,'email already registered');
    const user={id:uuid(),email:b.email.toLowerCase(),name:b.name};
    const org={id:uuid(),name:b.orgName};
    await q('INSERT INTO users (id,email,password_hash,name) VALUES ($1,$2,$3,$4)',[user.id,user.email,await bcrypt.hash(b.password,12),user.name]);
    await q('INSERT INTO organisations (id,name) VALUES ($1,$2)',[org.id,org.name]);
    await q('INSERT INTO memberships (id,org_id,user_id,role) VALUES ($1,$2,$3,$4)',[uuid(),org.id,user.id,'owner']);
    await activity(org.id,null,user.email,'org.created',{name:org.name});
    return reply.code(201).send({...(await issueTokens(user)),user,org:{...org,role:'owner'}});
  });
  app.post('/api/auth/login',async(req)=>{
    const b=z.object({email,password:z.string().min(1).max(200)}).parse(req.body);
    const u=await one('SELECT * FROM users WHERE email=$1',[b.email.toLowerCase()]);
    if(!u||!(await bcrypt.compare(b.password,u.password_hash))) err(401,'invalid credentials');
    return {...(await issueTokens(u)),user:pubUser(u),org:await firstOrg(u.id)};
  });
  app.post('/api/auth/refresh',async(req)=>{
    const b=z.object({refreshToken:z.string().min(10)}).parse(req.body);
    const row=await one('SELECT * FROM refresh_tokens WHERE token_hash=$1',[hashToken(b.refreshToken)]);
    if(!row||row.revoked_at||isExpired(row.expires_at)) err(401,'invalid refresh token');
    await q('UPDATE refresh_tokens SET revoked_at=now() WHERE id=$1',[row.id]);
    const u=await one('SELECT * FROM users WHERE id=$1',[row.user_id]);
    if(!u) err(401,'user not found');
    return issueTokens(u);
  });
  app.get('/api/auth/me',async(req)=>{
    const {id}=authUser(req);
    const u=await one('SELECT * FROM users WHERE id=$1',[id]); if(!u)err(404,'user not found');
    const orgs=await q('SELECT o.id,o.name,m.role FROM memberships m JOIN organisations o ON o.id=m.org_id WHERE m.user_id=$1 ORDER BY m.created_at',[id]);
    return {user:pubUser(u),orgs};
  });
  app.delete('/api/auth/me',async(req,reply)=>{
    const {id,email:em}=authUser(req);
    // delete orgs where this user is the sole owner, then the user (cascades memberships/tokens)
    const sole=await q(`SELECT m.org_id FROM memberships m WHERE m.user_id=$1 AND m.role='owner'
      AND (SELECT COUNT(*) FROM memberships m2 WHERE m2.org_id=m.org_id AND m2.role='owner')=1`,[id]);
    for(const s of sole) await q('DELETE FROM organisations WHERE id=$1',[s.org_id]);
    await q('DELETE FROM users WHERE id=$1',[id]);
    await audit(null,em,'user.deleted',{});
    return reply.code(204).send();
  });

  // ---- Orgs / product lines / projects ----
  app.get('/api/orgs',async(req)=>{
    const {id}=authUser(req);
    return q('SELECT o.id,o.name,m.role,o.created_at AS "createdAt" FROM memberships m JOIN organisations o ON o.id=m.org_id WHERE m.user_id=$1 ORDER BY m.created_at',[id]);
  });
  app.post('/api/orgs',async(req,reply)=>{
    const user=authUser(req);
    const b=z.object({name:z.string().min(1).max(160)}).parse(req.body);
    const org={id:uuid(),name:b.name};
    await q('INSERT INTO organisations (id,name) VALUES ($1,$2)',[org.id,org.name]);
    await q('INSERT INTO memberships (id,org_id,user_id,role) VALUES ($1,$2,$3,$4)',[uuid(),org.id,user.id,'owner']);
    return reply.code(201).send({...org,role:'owner'});
  });
  app.get('/api/orgs/:orgId/product-lines',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT id,org_id AS "orgId",name,slug,created_at AS "createdAt" FROM product_lines WHERE org_id=$1 ORDER BY created_at',[orgId]);
  });
  app.post('/api/orgs/:orgId/product-lines',async(req,reply)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'write');
    const b=z.object({name:z.string().min(1).max(160),slug:z.string().max(80).optional()}).parse(req.body);
    const row={id:uuid(),orgId,name:b.name,slug:slugify(b.slug||b.name)};
    try{await q('INSERT INTO product_lines (id,org_id,name,slug) VALUES ($1,$2,$3,$4)',[row.id,orgId,row.name,row.slug]);}
    catch{err(409,'product line slug already exists in this org');}
    return reply.code(201).send(row);
  });
  const projectOut=(p:any)=>({id:p.id,orgId:p.org_id,productLineId:p.product_line_id,name:p.name,state:typeof p.state==='string'?JSON.parse(p.state):p.state,version:p.version,locked:!!p.locked,updatedAt:p.updated_at});
  app.get('/api/orgs/:orgId/projects',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    const rows=await q('SELECT * FROM projects WHERE org_id=$1 ORDER BY updated_at DESC',[orgId]);
    return rows.map(projectOut);
  });
  app.post('/api/orgs/:orgId/projects',async(req,reply)=>{
    const {orgId}=req.params as any; const {user}=await requireOrg(req,orgId,'write');
    const b=z.object({name:z.string().min(1).max(200),productLineId:z.string().nullable().optional(),state:z.record(z.any()).optional()}).parse(req.body);
    if(b.productLineId&&!(await one('SELECT id FROM product_lines WHERE id=$1 AND org_id=$2',[b.productLineId,orgId]))) err(400,'productLineId not in org');
    const id=uuid();
    await q('INSERT INTO projects (id,org_id,product_line_id,name,state) VALUES ($1,$2,$3,$4,$5)',[id,orgId,b.productLineId||null,b.name,JSON.stringify(b.state||{})]);
    await activity(orgId,id,user.email,'project.created',{name:b.name});
    return reply.code(201).send(projectOut(await getProject(id)));
  });
  app.get('/api/projects/:id',async(req)=>{
    const {id}=req.params as any; const {project}=await requireProject(req,id,'read');
    return projectOut(project);
  });
  app.put('/api/projects/:id/state',async(req)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'write');
    if(project.locked) err(423,'project is locked (approved); an admin/owner must unlock');
    const b=z.object({state:z.record(z.any()),baseVersion:z.number().int().optional()}).parse(req.body);
    // last-write wins; auto-snapshot previous state (baseVersion is advisory, reported back)
    await q('INSERT INTO project_snapshots (id,project_id,label,state,version,created_by) VALUES ($1,$2,$3,$4,$5,$6)',
      [uuid(),id,`auto v${project.version}`,JSON.stringify(typeof project.state==='string'?JSON.parse(project.state):project.state),project.version,user.id]);
    const version=project.version+1;
    await q('UPDATE projects SET state=$1,version=$2,updated_at=now() WHERE id=$3',[JSON.stringify(b.state),version,id]);
    await activity(project.org_id,id,user.email,'project.state_updated',{version,baseVersion:b.baseVersion??null});
    const p=await getProject(id);
    return {version:p.version,updatedAt:p.updated_at};
  });
  app.post('/api/projects/:id/snapshots',async(req,reply)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'write');
    const b=z.object({label:z.string().min(1).max(160)}).parse(req.body);
    const snap={id:uuid(),projectId:id,label:b.label,version:project.version};
    await q('INSERT INTO project_snapshots (id,project_id,label,state,version,created_by) VALUES ($1,$2,$3,$4,$5,$6)',
      [snap.id,id,b.label,JSON.stringify(typeof project.state==='string'?JSON.parse(project.state):project.state),project.version,user.id]);
    return reply.code(201).send(snap);
  });
  app.get('/api/projects/:id/snapshots',async(req)=>{
    const {id}=req.params as any; await requireProject(req,id,'read');
    return q('SELECT id,project_id AS "projectId",label,version,created_at AS "createdAt" FROM project_snapshots WHERE project_id=$1 ORDER BY created_at DESC',[id]);
  });
  app.get('/api/projects/:id/activity',async(req)=>{
    const {id}=req.params as any; await requireProject(req,id,'read');
    const rows=await q('SELECT id,actor,action,detail,prev_hash AS "prevHash",hash,created_at AS "createdAt" FROM activity_log WHERE project_id=$1 ORDER BY created_at,id',[id]);
    return rows.map((r:any)=>({...r,detail:typeof r.detail==='string'?JSON.parse(r.detail):r.detail}));
  });
  app.post('/api/projects/:id/comments',async(req,reply)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'comment');
    const b=z.object({body:z.string().min(1).max(5000)}).parse(req.body);
    const u=await one('SELECT name FROM users WHERE id=$1',[user.id]);
    const c={id:uuid(),projectId:id,body:b.body,authorName:u?.name||user.email};
    await q('INSERT INTO comments (id,project_id,user_id,author_name,body) VALUES ($1,$2,$3,$4,$5)',[c.id,id,user.id,c.authorName,b.body]);
    await activity(project.org_id,id,user.email,'comment.added',{});
    return reply.code(201).send(c);
  });
  app.get('/api/projects/:id/comments',async(req)=>{
    const {id}=req.params as any; await requireProject(req,id,'read');
    return q('SELECT id,project_id AS "projectId",author_name AS "authorName",body,created_at AS "createdAt" FROM comments WHERE project_id=$1 ORDER BY created_at',[id]);
  });
  app.post('/api/projects/:id/approve',async(req,reply)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'approve');
    const b=z.object({note:z.string().max(2000).optional()}).parse(req.body||{});
    const state=typeof project.state==='string'?JSON.parse(project.state):project.state;
    const stateHash=sha256(JSON.stringify(state));
    const approval={id:uuid(),projectId:id,note:b.note||null,stateHash,version:project.version,approvedBy:user.email};
    await q('INSERT INTO approvals (id,project_id,user_id,note,state_hash,version) VALUES ($1,$2,$3,$4,$5,$6)',[approval.id,id,user.id,approval.note,stateHash,project.version]);
    await q('UPDATE projects SET locked=true,updated_at=now() WHERE id=$1',[id]);
    await activity(project.org_id,id,user.email,'project.approved',{stateHash,version:project.version});
    return reply.code(201).send(approval);
  });
  app.post('/api/projects/:id/unlock',async(req)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'manage');
    await q('UPDATE projects SET locked=false,updated_at=now() WHERE id=$1',[id]);
    await activity(project.org_id,id,user.email,'project.unlocked',{});
    return {id,locked:false};
  });

  // ---- Members (free reviewers/viewers: no per-seat logic anywhere) ----
  app.get('/api/orgs/:orgId/members',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT m.id,m.role,u.id AS "userId",u.email,u.name FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.org_id=$1 ORDER BY m.created_at',[orgId]);
  });
  app.post('/api/orgs/:orgId/members',async(req,reply)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'manage');
    const b=z.object({email,role:z.enum(['admin','editor','reviewer','viewer'])}).parse(req.body);
    const u=await one('SELECT * FROM users WHERE email=$1',[b.email.toLowerCase()]);
    if(!u) err(404,'no account with that email yet — ask them to register first (invite emails are roadmap)');
    try{await q('INSERT INTO memberships (id,org_id,user_id,role) VALUES ($1,$2,$3,$4)',[uuid(),orgId,u.id,b.role]);}
    catch{err(409,'already a member');}
    return reply.code(201).send({userId:u.id,email:u.email,name:u.name,role:b.role});
  });
  app.patch('/api/orgs/:orgId/members/:userId',async(req)=>{
    const {orgId,userId}=req.params as any; await requireOrg(req,orgId,'manage');
    const b=z.object({role:z.enum(['admin','editor','reviewer','viewer'])}).parse(req.body);
    const m=await one('SELECT * FROM memberships WHERE org_id=$1 AND user_id=$2',[orgId,userId]);
    if(!m) err(404,'member not found'); if(m.role==='owner') err(403,'owner role cannot be changed here');
    await q('UPDATE memberships SET role=$1 WHERE id=$2',[b.role,m.id]);
    return {userId,role:b.role};
  });
  app.delete('/api/orgs/:orgId/members/:userId',async(req,reply)=>{
    const {orgId,userId}=req.params as any; await requireOrg(req,orgId,'manage');
    const m=await one('SELECT * FROM memberships WHERE org_id=$1 AND user_id=$2',[orgId,userId]);
    if(!m) err(404,'member not found'); if(m.role==='owner') err(403,'owner cannot be removed here');
    await q('DELETE FROM memberships WHERE id=$1',[m.id]);
    return reply.code(204).send();
  });
  app.get('/api/orgs/:orgId/instructions',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT id,product_line_id AS "productLineId",slug,version,language,title,kind,created_at AS "createdAt" FROM instructions_pages WHERE org_id=$1 ORDER BY created_at DESC',[orgId]);
  });

  // ---- Supplier evidence portal ----
  const evidenceOut=(r:any)=>({id:r.id,orgId:r.org_id,productLineId:r.product_line_id,projectId:r.project_id,component:r.component,docType:r.doc_type,supplierName:r.supplier_name,supplierEmail:r.supplier_email,dueDate:String(r.due_date).slice(0,10),status:r.status,expiryStatus:expiryStatus(r.due_date,r.status),fileId:r.file_id,note:r.note,tokenExpiresAt:r.token_expires_at,createdAt:r.created_at,updatedAt:r.updated_at});
  app.get('/api/orgs/:orgId/evidence-requests',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return (await q('SELECT * FROM evidence_requests WHERE org_id=$1 ORDER BY due_date',[orgId])).map(evidenceOut);
  });
  app.post('/api/orgs/:orgId/evidence-requests',async(req,reply)=>{
    const {orgId}=req.params as any; const {user}=await requireOrg(req,orgId,'write');
    const b=z.object({component:z.string().min(1).max(300),docType:z.enum(['doi','doc','test-report','other']),
      supplierName:z.string().min(1).max(200),supplierEmail:email,productLineId:z.string().nullable().optional(),
      projectId:z.string().nullable().optional(),dueDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      expiresInDays:z.number().int().min(1).max(365).optional()}).parse(req.body);
    const token=randomToken(32); const id=uuid();
    const expires=new Date(Date.now()+(b.expiresInDays||90)*86400000);
    await q(`INSERT INTO evidence_requests (id,org_id,product_line_id,project_id,component,doc_type,supplier_name,supplier_email,due_date,token_hash,token_expires_at,created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [id,orgId,b.productLineId||null,b.projectId||null,b.component,b.docType,b.supplierName,b.supplierEmail.toLowerCase(),b.dueDate,hashToken(token),expires.toISOString(),user.id]);
    const uploadUrl=`${cfg.publicBaseUrl}/supplier/${token}`;
    await mail.send(b.supplierEmail,'Evidence requested for EU machinery technical file',
      `Hello ${b.supplierName},\n\nPlease upload the ${b.docType} for "${b.component}" by ${b.dueDate}:\n${uploadUrl}\n\nThis link is personal and expires ${expires.toISOString().slice(0,10)}.`).catch(()=>{});
    await activity(orgId,b.projectId||null,user.email,'evidence.requested',{component:b.component,docType:b.docType});
    const row=await one('SELECT * FROM evidence_requests WHERE id=$1',[id]);
    return reply.code(201).send({...evidenceOut(row),uploadUrl});
  });
  app.patch('/api/evidence-requests/:id',async(req)=>{
    const {id}=req.params as any;
    const row=await one('SELECT * FROM evidence_requests WHERE id=$1',[id]); if(!row)err(404,'evidence request not found');
    const {user}=await requireOrg(req,row.org_id,'write');
    const b=z.object({status:z.enum(['accepted','rejected','requested'])}).parse(req.body);
    await q('UPDATE evidence_requests SET status=$1,updated_at=now() WHERE id=$2',[b.status,id]);
    await activity(row.org_id,row.project_id,user.email,'evidence.'+b.status,{component:row.component});
    return evidenceOut(await one('SELECT * FROM evidence_requests WHERE id=$1',[id]));
  });
  async function supplierRow(token:string){
    const row=await one('SELECT * FROM evidence_requests WHERE token_hash=$1',[hashToken(token)]);
    if(!row) err(404,'upload link not found');
    if(isExpired(row.token_expires_at)) err(410,'upload link expired; ask the requester for a new link');
    return row;
  }
  app.get('/supplier/:token',async(req,reply)=>{
    const {token}=req.params as any;
    let row:any; try{row=await supplierRow(token);}catch(e:any){
      return reply.code(e.status||404).type('text/html').send(page('Link unavailable',`<p>${escapeHtml(e.message)}</p>`));
    }
    const html=`<h1>Upload evidence</h1>
      <p>Component: <strong>${escapeHtml(row.component)}</strong><br>Document type: ${escapeHtml(row.doc_type)}<br>
      Due: ${escapeHtml(String(row.due_date).slice(0,10))} &middot; Status: ${escapeHtml(row.status)}</p>
      <label>File <input type="file" id="f"></label><br><br>
      <label>Note (optional)<br><textarea id="n" rows="3" cols="50"></textarea></label><br><br>
      <button id="b">Upload</button><p id="m" role="status"></p>
      <script>
      document.getElementById('b').onclick=async()=>{
        const f=document.getElementById('f').files[0],m=document.getElementById('m');
        if(!f){m.textContent='Choose a file first.';return;}
        m.textContent='Uploading…';
        const dataBase64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f);});
        const r=await fetch('/api/supplier/${escapeHtml(token)}/upload',{method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({fileName:f.name,contentType:f.type||'application/octet-stream',dataBase64,note:document.getElementById('n').value})});
        m.textContent=r.ok?'Thank you — file received.':'Upload failed: '+((await r.json().catch(()=>({}))).error||r.status);
      };
      </script>`;
    return reply.type('text/html').send(page('Upload evidence — EvidencePack',html));
  });
  app.post('/api/supplier/:token/upload',async(req,reply)=>{
    const {token}=req.params as any; const row=await supplierRow(token);
    if(row.status==='accepted') err(409,'evidence already accepted; contact the requester to replace it');
    const b=z.object({fileName:z.string().min(1).max(255),contentType:z.string().min(1).max(120),
      dataBase64:z.string().min(1),note:z.string().max(2000).optional()}).parse(req.body);
    const data=Buffer.from(b.dataBase64,'base64');
    if(data.length===0) err(400,'empty file');
    if(data.length>cfg.maxUploadBytes) err(413,`file exceeds ${Math.round(cfg.maxUploadBytes/1048576)} MB limit`);
    const fileId=uuid();
    const key=`orgs/${row.org_id}/evidence/${row.id}/${fileId}-${b.fileName.replace(/[^\w.\-]+/g,'_')}`;
    await store.put(key,data,b.contentType);
    await q('INSERT INTO files (id,org_id,storage_key,file_name,content_type,size_bytes,sha256) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [fileId,row.org_id,key,b.fileName,b.contentType,data.length,sha256(data)]);
    await q("UPDATE evidence_requests SET status='received',file_id=$1,note=$2,updated_at=now() WHERE id=$3",[fileId,b.note||row.note,row.id]);
    await activity(row.org_id,row.project_id,row.supplier_email,'evidence.received',{component:row.component,fileName:b.fileName});
    return reply.code(201).send({ok:true,status:'received',fileId,sizeBytes:data.length});
  });

  // ---- Watchtower ----
  app.get('/api/standards',async(req)=>{authUser(req);
    return q('SELECT designation,title,edition,oj_status AS "ojStatus",oj_note AS "ojNote",cessation_date AS "cessationDate",updated_at AS "updatedAt" FROM standards ORDER BY designation');});
  app.get('/api/orgs/:orgId/watchlist',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT id,org_id AS "orgId",product_line_id AS "productLineId",designation,title,created_at AS "createdAt" FROM watchlist WHERE org_id=$1 ORDER BY designation',[orgId]);
  });
  app.post('/api/orgs/:orgId/watchlist',async(req,reply)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'write');
    const b=z.object({designation:z.string().min(1).max(80),title:z.string().min(1).max(300),productLineId:z.string().nullable().optional()}).parse(req.body);
    const id=uuid();
    try{await q('INSERT INTO watchlist (id,org_id,product_line_id,designation,title) VALUES ($1,$2,$3,$4,$5)',[id,orgId,b.productLineId||null,b.designation,b.title]);}
    catch{err(409,'already watching this designation');}
    return reply.code(201).send({id,orgId,productLineId:b.productLineId||null,designation:b.designation,title:b.title});
  });
  app.post('/api/admin/standards/:designation/oj-status',async(req)=>{
    requireAdminKey(req);
    const designation=decodeURIComponent((req.params as any).designation);
    const b=z.object({ojStatus:z.string().min(1).max(60),edition:z.string().max(40).optional(),title:z.string().max(300).optional(),
      note:z.string().max(2000).optional(),cessationDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()}).parse(req.body);
    const existing=await one('SELECT * FROM standards WHERE designation=$1',[designation]);
    if(existing){
      await q('UPDATE standards SET oj_status=$1,edition=COALESCE($2,edition),oj_note=COALESCE($3,oj_note),cessation_date=COALESCE($4,cessation_date),updated_at=now() WHERE designation=$5',
        [b.ojStatus,b.edition||null,b.note||null,b.cessationDate||null,designation]);
    }else{
      await q('INSERT INTO standards (designation,title,edition,oj_status,oj_note,cessation_date) VALUES ($1,$2,$3,$4,$5,$6)',
        [designation,b.title||designation,b.edition||null,b.ojStatus,b.note||null,b.cessationDate||null]);
    }
    const eventId=uuid();
    await q('INSERT INTO change_events (id,designation,oj_status,edition,note) VALUES ($1,$2,$3,$4,$5)',[eventId,designation,b.ojStatus,b.edition||null,b.note||null]);
    const watchers=await q('SELECT DISTINCT org_id FROM watchlist WHERE designation=$1',[designation]);
    for(const w of watchers){
      await q('INSERT INTO alerts (id,org_id,kind,title,body,dedupe_key) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (dedupe_key) DO NOTHING',
        [uuid(),w.org_id,'standard-change',`${designation}: OJ status ${b.ojStatus}`,b.note||'',`change:${eventId}:${w.org_id}`]);
    }
    await audit(null,'admin','standard.oj_status',{designation,ojStatus:b.ojStatus});
    return {designation,ojStatus:b.ojStatus,changeEventId:eventId,alertsCreated:watchers.length};
  });
  app.get('/api/orgs/:orgId/alerts',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT id,org_id AS "orgId",kind,title,body,read_at AS "readAt",created_at AS "createdAt" FROM alerts WHERE org_id=$1 ORDER BY created_at DESC',[orgId]);
  });
  app.post('/api/alerts/:id/read',async(req)=>{
    const {id}=req.params as any;
    const a=await one('SELECT * FROM alerts WHERE id=$1',[id]); if(!a)err(404,'alert not found');
    await requireOrg(req,a.org_id,'read');
    await q('UPDATE alerts SET read_at=now() WHERE id=$1',[id]);
    return {id,read:true};
  });
  app.post('/api/jobs/run',async(req)=>{
    requireAdminKey(req);
    const summary={evidenceReminders:0,expiryAlerts:0,standardAlerts:0,notificationsSent:0,notificationsFailed:0};
    const today=new Date().toISOString().slice(0,10);
    const pending=await q("SELECT * FROM evidence_requests WHERE status IN ('requested','rejected')");
    for(const r of pending){
      const st=expiryStatus(r.due_date,r.status);
      if(['overdue','due-7','due-30'].includes(st)){
        const dedupe=`evidence-reminder:${r.id}:${today}`;
        const before=await one('SELECT id FROM notifications WHERE dedupe_key=$1',[dedupe]);
        if(!before){
          await q('INSERT INTO notifications (id,org_id,recipient_email,subject,body,kind,dedupe_key) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (dedupe_key) DO NOTHING',
            [uuid(),r.org_id,r.supplier_email,`Reminder: ${r.doc_type} for ${r.component} due ${String(r.due_date).slice(0,10)}`,
             `Hello ${r.supplier_name}, the requested evidence (${r.doc_type} for "${r.component}") is ${st}. Please use your original upload link or contact the requester for a new one.`,'evidence-reminder',dedupe]);
          summary.evidenceReminders++;
        }
      }
      const th=alertThreshold(r.due_date);
      if(th){
        const dedupe=`evidence-expiry:${r.id}:${th}`;
        if(!(await one('SELECT id FROM alerts WHERE dedupe_key=$1',[dedupe]))){
          await q('INSERT INTO alerts (id,org_id,kind,title,body,dedupe_key) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (dedupe_key) DO NOTHING',
            [uuid(),r.org_id,'evidence-expiry',`Evidence due in ≤${th}d: ${r.component}`,`${r.doc_type} from ${r.supplier_name} due ${String(r.due_date).slice(0,10)}`,dedupe]);
          summary.expiryAlerts++;
        }
      }
    }
    const cessation=await q('SELECT w.org_id,s.designation,s.cessation_date FROM watchlist w JOIN standards s ON s.designation=w.designation WHERE s.cessation_date IS NOT NULL');
    for(const c of cessation){
      const th=alertThreshold(c.cessation_date);
      if(!th) continue;
      const dedupe=`standard-cessation:${c.org_id}:${c.designation}:${th}`;
      if(!(await one('SELECT id FROM alerts WHERE dedupe_key=$1',[dedupe]))){
        await q('INSERT INTO alerts (id,org_id,kind,title,body,dedupe_key) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (dedupe_key) DO NOTHING',
          [uuid(),c.org_id,'standard-cessation',`${c.designation} OJ cessation in ≤${th}d`,`Cessation date ${String(c.cessation_date).slice(0,10)} — check presumption of conformity.`,dedupe]);
        summary.standardAlerts++;
      }
    }
    const outbox=await q('SELECT * FROM notifications WHERE sent_at IS NULL ORDER BY created_at LIMIT 200');
    for(const n of outbox){
      try{await mail.send(n.recipient_email,n.subject,n.body);
        await q('UPDATE notifications SET sent_at=now() WHERE id=$1',[n.id]); summary.notificationsSent++;}
      catch{summary.notificationsFailed++;}
    }
    return summary;
  });

  // ---- Hosted digital instructions / DoC ----
  app.post('/api/orgs/:orgId/instructions',async(req,reply)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'manage');
    const b=z.object({productLineId:z.string(),slug:z.string().min(1).max(80),version:z.string().min(1).max(40),
      language:z.string().min(2).max(10).default('en'),title:z.string().min(1).max(300),
      html:z.string().max(500000).optional(),markdown:z.string().max(500000).optional(),
      kind:z.enum(['instructions','doc']).default('instructions')}).parse(req.body);
    if(!b.html&&!b.markdown) err(400,'html or markdown required');
    if(!(await one('SELECT id FROM product_lines WHERE id=$1 AND org_id=$2',[b.productLineId,orgId]))) err(400,'productLineId not in org');
    const html=b.html?sanitizeHtml(b.html):markdownToHtml(b.markdown!,escapeHtml);
    const row={id:uuid(),orgId,productLineId:b.productLineId,slug:slugify(b.slug),version:b.version,language:b.language,title:b.title,kind:b.kind,
      url:`${cfg.publicBaseUrl}/public/instructions/${slugify(b.slug)}/${encodeURIComponent(b.version)}?lang=${encodeURIComponent(b.language)}`};
    try{await q('INSERT INTO instructions_pages (id,org_id,product_line_id,slug,version,language,title,html,kind) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [row.id,orgId,b.productLineId,row.slug,b.version,b.language,b.title,html,b.kind]);}
    catch{err(409,'this slug/version/language already published (versions are immutable)');}
    return reply.code(201).send(row);
  });
  app.get('/public/instructions/:slug/:version',async(req,reply)=>{
    const {slug,version}=req.params as any;
    const lang=String((req.query as any).lang||'en');
    const row=version==='latest'
      ?await one('SELECT * FROM instructions_pages WHERE slug=$1 AND language=$2 ORDER BY created_at DESC LIMIT 1',[slug,lang])
        ||await one('SELECT * FROM instructions_pages WHERE slug=$1 ORDER BY created_at DESC LIMIT 1',[slug])
      :await one('SELECT * FROM instructions_pages WHERE slug=$1 AND version=$2 AND language=$3',[slug,version,lang])
        ||await one('SELECT * FROM instructions_pages WHERE slug=$1 AND version=$2 ORDER BY created_at DESC LIMIT 1',[slug,version]);
    if(!row) return reply.code(404).type('text/html').send(page('Not found','<p>These instructions were not found.</p>'));
    const body=`<h1>${escapeHtml(row.title)}</h1>
      <p><small>Version ${escapeHtml(row.version)} &middot; ${escapeHtml(row.language)} &middot; ${escapeHtml(row.kind)}</small></p>
      ${row.html}
      <hr><h2>Request a paper copy</h2>
      <p>Under the EU Machinery Regulation you may request paper instructions. Use the form in the product portal or contact the manufacturer; API: POST /api/public/instructions/${escapeHtml(slug)}/paper-request</p>`;
    return reply.type('text/html').send(page(row.title,body));
  });
  app.post('/api/public/instructions/:slug/paper-request',async(req,reply)=>{
    const {slug}=req.params as any;
    const b=z.object({name:z.string().min(1).max(160),email,language:z.string().min(2).max(10),address:z.string().max(500).optional()}).parse(req.body);
    const pageRow=await one('SELECT org_id FROM instructions_pages WHERE slug=$1 ORDER BY created_at DESC LIMIT 1',[slug]);
    if(!pageRow) err(404,'instructions not found');
    const id=uuid();
    await q('INSERT INTO paper_requests (id,org_id,slug,name,email,language,address) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [id,pageRow.org_id,slug,b.name,b.email.toLowerCase(),b.language,b.address||null]);
    return reply.code(201).send({id,ok:true,message:'Paper copy request recorded; the manufacturer will fulfil it.'});
  });
  app.get('/api/orgs/:orgId/paper-requests',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'read');
    return q('SELECT id,slug,name,email,language,address,created_at AS "createdAt" FROM paper_requests WHERE org_id=$1 ORDER BY created_at DESC',[orgId]);
  });

  // ---- Auditor sharing room ----
  app.post('/api/projects/:id/share-links',async(req,reply)=>{
    const {id}=req.params as any; const {user,project}=await requireProject(req,id,'manage');
    const b=z.object({label:z.string().max(160).optional(),expiresInDays:z.number().int().min(1).max(365).default(30)}).parse(req.body||{});
    const token=randomToken(32); const linkId=uuid();
    const expiresAt=new Date(Date.now()+b.expiresInDays*86400000);
    await q('INSERT INTO share_links (id,project_id,label,token_hash,expires_at,created_by) VALUES ($1,$2,$3,$4,$5,$6)',
      [linkId,id,b.label||null,hashToken(token),expiresAt.toISOString(),user.id]);
    await activity(project.org_id,id,user.email,'share.created',{label:b.label||null});
    return reply.code(201).send({id:linkId,url:`${cfg.publicBaseUrl}/api/public/share/${token}`,expiresAt:expiresAt.toISOString()});
  });
  app.get('/api/projects/:id/share-links',async(req)=>{
    const {id}=req.params as any; await requireProject(req,id,'manage');
    const links=await q('SELECT id,label,expires_at AS "expiresAt",revoked_at AS "revokedAt",created_at AS "createdAt" FROM share_links WHERE project_id=$1 ORDER BY created_at DESC',[id]);
    for(const l of links){const c=await one('SELECT COUNT(*) AS n FROM share_access_log WHERE share_link_id=$1',[l.id]); l.accessCount=Number(c?.n||0);}
    return links;
  });
  app.delete('/api/share-links/:id',async(req,reply)=>{
    const {id}=req.params as any;
    const link=await one('SELECT s.*,p.org_id FROM share_links s JOIN projects p ON p.id=s.project_id WHERE s.id=$1',[id]);
    if(!link) err(404,'share link not found');
    await requireOrg(req,link.org_id,'manage');
    await q('UPDATE share_links SET revoked_at=now() WHERE id=$1',[id]);
    return reply.code(204).send();
  });
  app.get('/api/public/share/:token',async(req)=>{
    const {token}=req.params as any;
    const link=await one('SELECT * FROM share_links WHERE token_hash=$1',[hashToken(token)]);
    if(!link||link.revoked_at) err(404,'share link not found');
    if(isExpired(link.expires_at)) err(410,'share link expired');
    const project=await getProject(link.project_id);
    await q('INSERT INTO share_access_log (id,share_link_id,ip,user_agent) VALUES ($1,$2,$3,$4)',
      [uuid(),link.id,req.ip,String(req.headers['user-agent']||'').slice(0,300)]);
    const state=typeof project.state==='string'?JSON.parse(project.state):project.state;
    const {summary,gaps}=summarizeState(state);
    const approvals=await q('SELECT state_hash AS "stateHash",version,note,created_at AS "createdAt" FROM approvals WHERE project_id=$1 ORDER BY created_at DESC',[project.id]);
    return {projectName:project.name,summary,gaps,
      stateMeta:{version:project.version,locked:!!project.locked,updatedAt:project.updated_at,stateHash:sha256(JSON.stringify(state))},
      approvals,readOnly:true};
  });

  // ---- GDPR / misc ----
  app.get('/api/orgs/:orgId/export',async(req)=>{
    const {orgId}=req.params as any; await requireOrg(req,orgId,'export');
    const tables:Record<string,string>={productLines:'product_lines',projects:'projects',evidenceRequests:'evidence_requests',
      watchlist:'watchlist',alerts:'alerts',instructions:'instructions_pages',paperRequests:'paper_requests',memberships:'memberships'};
    const out:Record<string,unknown>={org:await one('SELECT * FROM organisations WHERE id=$1',[orgId]),exportedAt:new Date().toISOString()};
    for(const [k,t] of Object.entries(tables)) out[k]=await q(`SELECT * FROM ${t} WHERE org_id=$1`,[orgId]);
    out.activity=await q('SELECT * FROM activity_log WHERE org_id=$1 ORDER BY created_at',[orgId]);
    // never export token hashes
    out.evidenceRequests=(out.evidenceRequests as any[]).map(({token_hash,...r})=>r);
    return out;
  });
  app.delete('/api/orgs/:orgId',async(req,reply)=>{
    const {orgId}=req.params as any; const {user}=await requireOrg(req,orgId,'deleteOrg');
    await q('DELETE FROM organisations WHERE id=$1',[orgId]);
    await audit(null,user.email,'org.deleted',{orgId});
    return reply.code(204).send();
  });

  return app;
}
function page(title:string,body:string){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.55}button{padding:.6rem 1.2rem}</style></head>
<body>${body}<footer><hr><small>EvidencePack</small></footer></body></html>`;
}
export const ENDPOINTS=[
 'GET /health','GET /api/docs',
 'POST /api/auth/register','POST /api/auth/login','POST /api/auth/refresh','GET /api/auth/me','DELETE /api/auth/me',
 'GET /api/orgs','POST /api/orgs','GET /api/orgs/:orgId/product-lines','POST /api/orgs/:orgId/product-lines',
 'GET /api/orgs/:orgId/projects','POST /api/orgs/:orgId/projects','GET /api/projects/:id','PUT /api/projects/:id/state',
 'POST /api/projects/:id/snapshots','GET /api/projects/:id/snapshots','GET /api/projects/:id/activity',
 'POST /api/projects/:id/comments','GET /api/projects/:id/comments','POST /api/projects/:id/approve','POST /api/projects/:id/unlock',
 'GET /api/orgs/:orgId/evidence-requests','POST /api/orgs/:orgId/evidence-requests','PATCH /api/evidence-requests/:id',
 'GET /supplier/:token','POST /api/supplier/:token/upload',
 'GET /api/orgs/:orgId/watchlist','POST /api/orgs/:orgId/watchlist','GET /api/standards',
 'POST /api/admin/standards/:designation/oj-status','GET /api/orgs/:orgId/alerts','POST /api/alerts/:id/read','POST /api/jobs/run',
 'POST /api/orgs/:orgId/instructions','GET /public/instructions/:slug/:version','POST /api/public/instructions/:slug/paper-request',
 'GET /api/orgs/:orgId/paper-requests',
 'POST /api/projects/:id/share-links','GET /api/projects/:id/share-links','DELETE /api/share-links/:id','GET /api/public/share/:token',
 'GET /api/orgs/:orgId/export','DELETE /api/orgs/:orgId',
 'GET /api/orgs/:orgId/members','POST /api/orgs/:orgId/members','PATCH /api/orgs/:orgId/members/:userId','DELETE /api/orgs/:orgId/members/:userId','GET /api/orgs/:orgId/instructions',
];
