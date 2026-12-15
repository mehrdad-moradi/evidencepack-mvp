import {describe,it,expect} from 'vitest';
import {signJwt,verifyJwt,hashToken,randomToken,isExpired,chainHash,verifyChain,escapeHtml} from '../src/crypto.js';
import {can,PERMISSION_MATRIX} from '../src/permissions.js';
import {alertThreshold,expiryStatus,summarizeState,sanitizeHtml} from '../src/logic.js';

describe('JWT',()=>{
  it('signs and verifies',()=>{
    const t=signJwt({sub:'u1',email:'a@b.c'},'secret',900,1000);
    expect(verifyJwt(t,'secret',1100).sub).toBe('u1');
  });
  it('rejects expired and tampered',()=>{
    const t=signJwt({sub:'u1'},'secret',10,1000);
    expect(()=>verifyJwt(t,'secret',2000)).toThrow(/expired/);
    expect(()=>verifyJwt(t,'wrong',1005)).toThrow();
    expect(()=>verifyJwt(t.slice(0,-2)+'xx','secret',1005)).toThrow();
  });
});
describe('magic tokens',()=>{
  it('hashes deterministically, tokens differ, expiry works',()=>{
    const a=randomToken(),b=randomToken();
    expect(a).not.toBe(b); expect(hashToken(a)).toBe(hashToken(a)); expect(hashToken(a)).not.toContain(a);
    expect(isExpired(new Date(Date.now()-1000))).toBe(true);
    expect(isExpired(new Date(Date.now()+100000))).toBe(false);
  });
});
describe('hash chain',()=>{
  it('verifies and detects tamper',()=>{
    const e1={action:'a'},e2={action:'b'};
    const h1=chainHash('GENESIS',e1),h2=chainHash(h1,e2);
    const entries=[{prevHash:'GENESIS',hash:h1,entry:e1},{prevHash:h1,hash:h2,entry:e2}];
    expect(verifyChain(entries)).toBe(true);
    expect(verifyChain([{...entries[0],entry:{action:'evil'}},entries[1]])).toBe(false);
    expect(verifyChain([entries[1],entries[0]])).toBe(false);
  });
});
describe('alert scheduling 90/30/7',()=>{
  const now=new Date('2026-01-01T12:00:00');
  it('buckets',()=>{
    expect(alertThreshold('2026-03-15',now)).toBe(90);
    expect(alertThreshold('2026-01-25',now)).toBe(30);
    expect(alertThreshold('2026-01-05',now)).toBe(7);
    expect(alertThreshold('2026-06-01',now)).toBeNull();
    expect(alertThreshold('2025-12-01',now)).toBeNull();
  });
  it('expiry status',()=>{
    expect(expiryStatus('2025-12-31','requested',now)).toBe('overdue');
    expect(expiryStatus('2026-01-05','requested',now)).toBe('due-7');
    expect(expiryStatus('2026-01-05','accepted',now)).toBe('done');
  });
});
describe('permission matrix',()=>{
  it('viewer/reviewer read-only-ish, editor writes, admin manages, owner deletes',()=>{
    expect(can('viewer','read')).toBe(true); expect(can('viewer','write')).toBe(false); expect(can('viewer','comment')).toBe(false);
    expect(can('reviewer','comment')).toBe(true); expect(can('reviewer','write')).toBe(false);
    expect(can('editor','write')).toBe(true); expect(can('editor','manage')).toBe(false); expect(can('editor','export')).toBe(false);
    expect(can('admin','manage')).toBe(true); expect(can('admin','export')).toBe(true); expect(can('admin','deleteOrg')).toBe(false);
    expect(can('owner','deleteOrg')).toBe(true);
    expect(can(null,'read')).toBe(false); expect(can('bogus','read')).toBe(false);
    expect(Object.keys(PERMISSION_MATRIX)).toHaveLength(5);
  });
});
describe('misc logic',()=>{
  it('summarizes state and escapes/sanitizes',()=>{
    const s=summarizeState({risks:[{status:'open'},{}],gaps:[{id:1}]});
    expect(s.summary.risks).toBe(2); expect(s.gaps).toHaveLength(1);
    expect(escapeHtml('<script>')).not.toContain('<script>');
    expect(sanitizeHtml('<p onclick="x()">hi</p><script>alert(1)</script>')).not.toContain('script');
    expect(sanitizeHtml('<p onclick="x()">hi</p>')).not.toContain('onclick');
  });
});
