import {describe,it,expect,beforeAll} from 'vitest';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
// @ts-ignore pg-mem has no bundled types matching this usage
import {newDb} from 'pg-mem';
import {loadConfig} from '../src/config.js';
import {buildApp} from '../src/app.js';
import {runMigrations} from '../src/migrate.js';

const cfg={...loadConfig({NODE_ENV:'test',JWT_SECRET:'test-secret-at-least-32-characters-long',ADMIN_KEY:'test-admin'} as any),
  publicBaseUrl:'http://test.local'};
let app:any, token:string, orgId:string, projectId:string, shareUrl:string, uploadUrl:string;
const auth=()=>({authorization:`Bearer ${token}`});
const sentMail:any[]=[];

beforeAll(async()=>{
  const mem=newDb();
  const {Pool}=mem.adapters.createPg();
  const pool=new Pool();
  const db={query:(sql:string,params?:unknown[])=>pool.query(sql,params)};
  const dir=join(dirname(fileURLToPath(import.meta.url)),'..','migrations');
  await runMigrations(db as any,dir);
  app=buildApp({cfg,db:db as any,
    storage:{put:async(key:string)=>({key})},
    mailer:{send:async(to,subject,text)=>{sentMail.push({to,subject,text});}}});
  await app.ready();
});

describe('integration (pg-mem, real SQL migrations)',()=>{
  it('health + docs + public 404s',async()=>{
    expect((await app.inject({url:'/health'})).statusCode).toBe(200);
    expect((await app.inject({url:'/api/public/share/nope'})).statusCode).toBe(404);
    expect((await app.inject({url:'/public/instructions/nope/latest'})).statusCode).toBe(404);
    expect((await app.inject({url:'/supplier/nope'})).statusCode).toBe(404);
  });
  it('auth validation errors',async()=>{
    expect((await app.inject({method:'POST',url:'/api/auth/register',payload:{email:'x'}})).statusCode).toBe(400);
    expect((await app.inject({method:'POST',url:'/api/auth/login',payload:{email:'a@example.com',password:'wrong-password'}})).statusCode).toBe(401);
    expect((await app.inject({url:'/api/auth/me'})).statusCode).toBe(401);
  });
  it('register -> product line -> project -> state -> approve locks',async()=>{
    const r=await app.inject({method:'POST',url:'/api/auth/register',payload:{email:'owner@example.com',password:'long-password-1',name:'Owner',orgName:'Acme Machines'}});
    expect(r.statusCode).toBe(201);
    const body=r.json(); token=body.accessToken; orgId=body.org.id;
    expect(body.org.role).toBe('owner'); expect(body.refreshToken).toBeTruthy();
    const me=await app.inject({url:'/api/auth/me',headers:auth()}); expect(me.json().orgs).toHaveLength(1);
    const pl=await app.inject({method:'POST',url:`/api/orgs/${orgId}/product-lines`,headers:auth(),payload:{name:'Press Line'}});
    expect(pl.statusCode).toBe(201);
    const p=await app.inject({method:'POST',url:`/api/orgs/${orgId}/projects`,headers:auth(),payload:{name:'Press X1',productLineId:pl.json().id}});
    expect(p.statusCode).toBe(201); projectId=p.json().id;
    const put=await app.inject({method:'PUT',url:`/api/projects/${projectId}/state`,headers:auth(),
      payload:{state:{risks:[{id:'r1',status:'open'}],gaps:[{id:'g1'}]},baseVersion:1}});
    expect(put.json().version).toBe(2);
    const snaps=await app.inject({url:`/api/projects/${projectId}/snapshots`,headers:auth()});
    expect(snaps.json().length).toBeGreaterThanOrEqual(1); // auto-snapshot
    const comment=await app.inject({method:'POST',url:`/api/projects/${projectId}/comments`,headers:auth(),payload:{body:'Looks good'}});
    expect(comment.statusCode).toBe(201);
    const approve=await app.inject({method:'POST',url:`/api/projects/${projectId}/approve`,headers:auth(),payload:{note:'signed off'}});
    expect(approve.statusCode).toBe(201); expect(approve.json().stateHash).toHaveLength(64);
    expect((await app.inject({method:'PUT',url:`/api/projects/${projectId}/state`,headers:auth(),payload:{state:{}}})).statusCode).toBe(423);
    expect((await app.inject({method:'POST',url:`/api/projects/${projectId}/unlock`,headers:auth()})).statusCode).toBe(200);
    const act=await app.inject({url:`/api/projects/${projectId}/activity`,headers:auth()});
    expect(act.json().length).toBeGreaterThanOrEqual(3);
    expect(act.json()[0].prevHash).toBeDefined();
  });
  it('refresh rotates',async()=>{
    const login=await app.inject({method:'POST',url:'/api/auth/login',payload:{email:'owner@example.com',password:'long-password-1'}});
    const rt=login.json().refreshToken;
    const refreshed=await app.inject({method:'POST',url:'/api/auth/refresh',payload:{refreshToken:rt}});
    expect(refreshed.statusCode).toBe(200);
    expect((await app.inject({method:'POST',url:'/api/auth/refresh',payload:{refreshToken:rt}})).statusCode).toBe(401);
  });
  it('supplier magic-link flow',async()=>{
    const due=new Date(Date.now()+5*86400000).toISOString().slice(0,10);
    const r=await app.inject({method:'POST',url:`/api/orgs/${orgId}/evidence-requests`,headers:auth(),
      payload:{component:'Guard sensor',docType:'doi',supplierName:'SensorCo',supplierEmail:'s@sensor.example',dueDate:due,projectId}});
    expect(r.statusCode).toBe(201); uploadUrl=r.json().uploadUrl;
    expect(sentMail.some(m=>m.to==='s@sensor.example')).toBe(true);
    const tok=uploadUrl.split('/supplier/')[1];
    const page=await app.inject({url:`/supplier/${tok}`});
    expect(page.statusCode).toBe(200); expect(page.body).toContain('Guard sensor');
    const up=await app.inject({method:'POST',url:`/api/supplier/${tok}/upload`,
      payload:{fileName:'doi.pdf',contentType:'application/pdf',dataBase64:Buffer.from('%PDF-fake').toString('base64')}});
    expect(up.statusCode).toBe(201); expect(up.json().status).toBe('received');
    const list=await app.inject({url:`/api/orgs/${orgId}/evidence-requests`,headers:auth()});
    expect(list.json()[0].status).toBe('received');
    const patch=await app.inject({method:'PATCH',url:`/api/evidence-requests/${list.json()[0].id}`,headers:auth(),payload:{status:'accepted'}});
    expect(patch.json().status).toBe('accepted');
  });
  it('watchtower: watch, admin OJ change creates alert, jobs idempotent-ish',async()=>{
    const std=await app.inject({url:'/api/standards',headers:auth()});
    expect(std.json().some((s:any)=>s.designation==='EN ISO 12100')).toBe(true);
    await app.inject({method:'POST',url:`/api/orgs/${orgId}/watchlist`,headers:auth(),payload:{designation:'EN ISO 13849-1',title:'PL'}});
    expect((await app.inject({method:'POST',url:'/api/admin/standards/EN%20ISO%2013849-1/oj-status',payload:{ojStatus:'cited'}})).statusCode).toBe(401);
    const change=await app.inject({method:'POST',url:'/api/admin/standards/EN%20ISO%2013849-1/oj-status',
      headers:{'x-admin-key':'test-admin'},payload:{ojStatus:'cited',edition:'2023',note:'OJ update'}});
    expect(change.json().alertsCreated).toBe(1);
    const alerts=await app.inject({url:`/api/orgs/${orgId}/alerts`,headers:auth()});
    expect(alerts.json().length).toBeGreaterThanOrEqual(1);
    const jobs=await app.inject({method:'POST',url:'/api/jobs/run',headers:{'x-admin-key':'test-admin'}});
    expect(jobs.statusCode).toBe(200); expect(jobs.json()).toHaveProperty('notificationsSent');
    const jobs2=await app.inject({method:'POST',url:'/api/jobs/run',headers:{'x-admin-key':'test-admin'}});
    expect(jobs2.json().evidenceReminders).toBe(0);
  });
  it('hosted instructions + paper request',async()=>{
    const pls=await app.inject({url:`/api/orgs/${orgId}/product-lines`,headers:auth()});
    const r=await app.inject({method:'POST',url:`/api/orgs/${orgId}/instructions`,headers:auth(),
      payload:{productLineId:pls.json()[0].id,slug:'press-x1',version:'1.0',language:'nl',title:'Handleiding Press X1',markdown:'# Veiligheid\n\nLees **dit** eerst.',kind:'instructions'}});
    expect(r.statusCode).toBe(201);
    const pub=await app.inject({url:'/public/instructions/press-x1/latest?lang=nl'});
    expect(pub.statusCode).toBe(200); expect(pub.body).toContain('Veiligheid');
    const paper=await app.inject({method:'POST',url:'/api/public/instructions/press-x1/paper-request',
      payload:{name:'Jan',email:'jan@example.com',language:'nl',address:'Street 1'}});
    expect(paper.statusCode).toBe(201);
    const list=await app.inject({url:`/api/orgs/${orgId}/paper-requests`,headers:auth()});
    expect(list.json()).toHaveLength(1);
  });
  it('share room: create, public read-only summary, revoke',async()=>{
    const r=await app.inject({method:'POST',url:`/api/projects/${projectId}/share-links`,headers:auth(),payload:{label:'Auditor',expiresInDays:14}});
    expect(r.statusCode).toBe(201); shareUrl=r.json().url;
    const tok=shareUrl.split('/share/')[1];
    const pub=await app.inject({url:`/api/public/share/${tok}`});
    expect(pub.statusCode).toBe(200);
    expect(pub.json().projectName).toBe('Press X1');
    expect(pub.json().summary.risks).toBe(1);
    expect(pub.json().readOnly).toBe(true);
    const links=await app.inject({url:`/api/projects/${projectId}/share-links`,headers:auth()});
    expect(Number(links.json()[0].accessCount)).toBe(1);
    expect((await app.inject({method:'DELETE',url:`/api/share-links/${r.json().id}`,headers:auth()})).statusCode).toBe(204);
    expect((await app.inject({url:`/api/public/share/${tok}`})).statusCode).toBe(404);
  });
  it('free reviewer: can comment, cannot write state',async()=>{
    const reg=await app.inject({method:'POST',url:'/api/auth/register',payload:{email:'reviewer@example.com',password:'long-password-2',name:'Rev',orgName:'Rev Org'}});
    const rtok=reg.json().accessToken;
    const add=await app.inject({method:'POST',url:`/api/orgs/${orgId}/members`,headers:auth(),payload:{email:'reviewer@example.com',role:'reviewer'}});
    expect(add.statusCode).toBe(201);
    const rh={authorization:`Bearer ${rtok}`};
    expect((await app.inject({method:'POST',url:`/api/projects/${projectId}/comments`,headers:rh,payload:{body:'review note'}})).statusCode).toBe(201);
    expect((await app.inject({method:'PUT',url:`/api/projects/${projectId}/state`,headers:rh,payload:{state:{}}})).statusCode).toBe(403);
    expect((await app.inject({url:`/api/orgs/${orgId}/export`,headers:rh})).statusCode).toBe(403);
  });
  it('export works, other org is invisible',async()=>{
    const exp=await app.inject({url:`/api/orgs/${orgId}/export`,headers:auth()});
    expect(exp.statusCode).toBe(200); expect(exp.json().projects).toHaveLength(1);
    expect(JSON.stringify(exp.json())).not.toContain('token_hash');
    expect((await app.inject({url:`/api/orgs/nonexistent/projects`,headers:auth()})).statusCode).toBe(404);
  });
});
