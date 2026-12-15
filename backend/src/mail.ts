import type {Config} from './config.js';
export interface Mailer{send(to:string,subject:string,text:string):Promise<void>}
export function createMailer(cfg:Config,log:(m:string)=>void=console.log):Mailer{
  if(cfg.mailDriver==='smtp'){
    return {async send(to,subject,text){
      const nodemailer=(await import('nodemailer')).default;
      const t=nodemailer.createTransport({host:cfg.smtp.host,port:cfg.smtp.port,secure:cfg.smtp.secure,
        ...(cfg.smtp.user?{auth:{user:cfg.smtp.user,pass:cfg.smtp.pass}}:{})});
      await t.sendMail({from:cfg.mailFrom,to,subject,text});
    }};
  }
  return {async send(to,subject,text){log(`[mail:console] to=${to} subject=${JSON.stringify(subject)}\n${text}`);}};
}
