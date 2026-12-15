import {loadConfig} from './config.js';
import {createDb} from './db.js';
import {buildApp} from './app.js';
import {runMigrations} from './migrate.js';
const cfg=loadConfig();
const db=createDb(cfg.databaseUrl);
if(process.env.RUN_MIGRATIONS==='true'){await runMigrations(db);}
const app=buildApp({cfg,db});
await app.listen({port:cfg.port,host:cfg.host});
