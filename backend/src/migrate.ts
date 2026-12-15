import {readFile,readdir,access} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from './config.js';
import {createDb,type Db} from './db.js';
export async function runMigrations(db:Db,dir?:string){
  let migrationsDir=dir||'';
  if(!migrationsDir){
    const here=dirname(fileURLToPath(import.meta.url));
    for(const cand of [join(here,'..','migrations'),join(here,'..','..','migrations')]){
      try{await access(cand);migrationsDir=cand;break;}catch{}
    }
    if(!migrationsDir) throw new Error('migrations directory not found');
  }
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const files=(await readdir(migrationsDir)).filter(f=>f.endsWith('.sql')).sort();
  const applied:string[]=[];
  for(const f of files){
    const {rows}=await db.query('SELECT name FROM schema_migrations WHERE name=$1',[f]);
    if(rows.length) continue;
    const sql=await readFile(join(migrationsDir,f),'utf8');
    for(const stmt of sql.split(/;\s*\n/).map(s=>s.trim()).filter(Boolean)){
      await db.query(stmt);
    }
    await db.query('INSERT INTO schema_migrations (name) VALUES ($1)',[f]);
    applied.push(f);
  }
  return applied;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const cfg=loadConfig(); const db=createDb(cfg.databaseUrl);
  runMigrations(db).then(async a=>{console.log('applied',a); await db.end();})
    .catch(async e=>{console.error(e); await db.end(); process.exit(1);});
}
