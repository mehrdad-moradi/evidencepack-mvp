import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import type {Config} from './config.js';
export interface Storage{put(key:string,data:Buffer,contentType:string):Promise<{key:string}>}
export function createStorage(cfg:Config):Storage{
  if(cfg.storageDriver==='s3'){
    return {async put(key,data,contentType){
      const {S3Client,PutObjectCommand}=await import('@aws-sdk/client-s3');
      if(!cfg.s3.bucket) throw new Error('S3_BUCKET not configured');
      const client=new S3Client({region:cfg.s3.region,
        ...(cfg.s3.endpoint?{endpoint:cfg.s3.endpoint,forcePathStyle:true}:{}),
        ...(cfg.s3.accessKeyId?{credentials:{accessKeyId:cfg.s3.accessKeyId,secretAccessKey:cfg.s3.secretAccessKey}}:{})});
      await client.send(new PutObjectCommand({Bucket:cfg.s3.bucket,Key:key,Body:data,ContentType:contentType}));
      return {key};
    }};
  }
  return {async put(key,data){
    const safe=key.replace(/\.\.+/g,'.').replace(/^\/+/,'');
    const path=join(cfg.storageLocalDir,safe);
    await mkdir(dirname(path),{recursive:true}); await writeFile(path,data);
    return {key:safe};
  }};
}
