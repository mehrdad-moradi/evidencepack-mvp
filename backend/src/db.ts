import pg from 'pg';
export interface Db { query(sql:string,params?:unknown[]):Promise<{rows:any[]}>; }
export function createDb(databaseUrl:string):Db & {end():Promise<void>}{
  const pool=new pg.Pool({connectionString:databaseUrl,max:10});
  return { query:(sql,params)=>pool.query(sql,params as any), end:()=>pool.end() };
}
