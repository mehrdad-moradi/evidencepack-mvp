export interface Config {
  port:number; host:string; nodeEnv:string; databaseUrl:string;
  jwtSecret:string; jwtAccessTtlSec:number; jwtRefreshTtlSec:number;
  adminKey:string; corsOrigins:string[]; publicBaseUrl:string;
  storageDriver:'local'|'s3'; storageLocalDir:string;
  s3:{bucket:string;region:string;endpoint:string;accessKeyId:string;secretAccessKey:string};
  mailDriver:'console'|'smtp'; mailFrom:string;
  smtp:{host:string;port:number;secure:boolean;user:string;pass:string};
  maxUploadBytes:number; bodyLimitBytes:number;
}
export function loadConfig(env:NodeJS.ProcessEnv=process.env):Config{
  const nodeEnv=env.NODE_ENV||'development';
  let jwtSecret=env.JWT_SECRET||'';
  if(!jwtSecret){
    if(nodeEnv==='production') throw new Error('JWT_SECRET is required in production');
    jwtSecret='dev-only-insecure-secret-change-me';
  }
  if(nodeEnv==='production' && jwtSecret.length<32) throw new Error('JWT_SECRET must be at least 32 chars in production');
  return {
    port:Number(env.PORT||8080), host:env.HOST||'0.0.0.0', nodeEnv,
    databaseUrl:env.DATABASE_URL||'postgres://evidencepack:evidencepack@localhost:5432/evidencepack',
    jwtSecret, jwtAccessTtlSec:Number(env.JWT_ACCESS_TTL_SEC||900),
    jwtRefreshTtlSec:Number(env.JWT_REFRESH_TTL_SEC||60*60*24*30),
    adminKey:env.ADMIN_KEY||(nodeEnv==='production'?'':'dev-admin-key'),
    corsOrigins:(env.CORS_ORIGINS||'http://localhost:5173').split(',').map(s=>s.trim()).filter(Boolean),
    publicBaseUrl:(env.PUBLIC_BASE_URL||'http://localhost:8080').replace(/\/$/,''),
    storageDriver:(env.STORAGE_DRIVER==='s3'?'s3':'local'),
    storageLocalDir:env.STORAGE_LOCAL_DIR||'./data/uploads',
    s3:{bucket:env.S3_BUCKET||'',region:env.S3_REGION||'eu-central-1',endpoint:env.S3_ENDPOINT||'',accessKeyId:env.S3_ACCESS_KEY_ID||'',secretAccessKey:env.S3_SECRET_ACCESS_KEY||''},
    mailDriver:(env.MAIL_DRIVER==='smtp'?'smtp':'console'),
    mailFrom:env.MAIL_FROM||'EvidencePack <no-reply@example.com>',
    smtp:{host:env.SMTP_HOST||'',port:Number(env.SMTP_PORT||587),secure:env.SMTP_SECURE==='true',user:env.SMTP_USER||'',pass:env.SMTP_PASS||''},
    maxUploadBytes:Number(env.MAX_UPLOAD_MB||10)*1024*1024,
    bodyLimitBytes:Number(env.BODY_LIMIT_MB||16)*1024*1024,
  };
}
