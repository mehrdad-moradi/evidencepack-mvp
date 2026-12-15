export type ExpiryStatus='overdue'|'due-7'|'due-30'|'due-90'|'ok'|'done';
export function daysUntil(date:string|Date,now=new Date()):number{
  const d=new Date(date); const start=new Date(now); start.setHours(0,0,0,0); d.setHours(0,0,0,0);
  return Math.round((d.getTime()-start.getTime())/86400000);
}
export function expiryStatus(due:string|Date,status:string,now=new Date()):ExpiryStatus{
  if(['accepted','rejected'].includes(status)) return 'done';
  const d=daysUntil(due,now);
  if(d<0) return 'overdue'; if(d<=7) return 'due-7'; if(d<=30) return 'due-30'; if(d<=90) return 'due-90'; return 'ok';
}
/** Which 90/30/7 threshold bucket a date falls in (null if >90 or past). */
export function alertThreshold(due:string|Date,now=new Date()):90|30|7|null{
  const d=daysUntil(due,now);
  if(d<0||d>90) return null;
  if(d<=7) return 7; if(d<=30) return 30; return 90;
}
export function summarizeState(state:any){
  const summary:Record<string,number>={};
  const gaps:any[]=[];
  if(state&&typeof state==='object'){
    for(const [k,v] of Object.entries(state)){
      if(Array.isArray(v)){
        summary[k]=v.length;
        if(/gap/i.test(k)) gaps.push(...v.slice(0,50));
        const open=v.filter((x:any)=>x&&typeof x==='object'&&['open','missing','todo','pending'].includes(String(x.status||'').toLowerCase()));
        if(open.length) summary[k+'Open']=open.length;
      }
    }
    // nested common shapes
    const nested=(obj:any,prefix:string)=>{
      if(!obj||typeof obj!=='object')return;
      for(const [k,v] of Object.entries(obj)){
        if(Array.isArray(v)&&/gap|risk|component|document|evidence|requirement/i.test(k)){
          summary[prefix+k]=v.length;
          if(/gap/i.test(k)) gaps.push(...v.slice(0,50));
        } else if(v&&typeof v==='object'&&!Array.isArray(v)) nested(v,prefix+k+'.');
      }
    };
    for(const [k,v] of Object.entries(state)) if(v&&typeof v==='object'&&!Array.isArray(v)) nested(v,k+'.');
  }
  return {summary,gaps:gaps.slice(0,50)};
}
export function sanitizeHtml(html:string):string{
  return html
    .replace(/<\s*(script|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi,'')
    .replace(/<\s*\/?\s*(script|iframe|object|embed|form|link|meta|base)[^>]*>/gi,'')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi,'$1="#"');
}
export function markdownToHtml(md:string,escape:(s:unknown)=>string):string{
  return md.split(/\n{2,}/).map(block=>{
    const t=block.trim(); if(!t) return '';
    const h=t.match(/^(#{1,4})\s+(.*)$/s);
    const inline=(s:string)=>escape(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
    if(h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
    if(/^[-*]\s/m.test(t)) return '<ul>'+t.split('\n').map(l=>`<li>${inline(l.replace(/^[-*]\s/,''))}</li>`).join('')+'</ul>';
    return `<p>${inline(t)}</p>`;
  }).join('\n');
}
