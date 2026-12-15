export type Role='owner'|'admin'|'editor'|'reviewer'|'viewer';
export type Action='read'|'comment'|'write'|'approve'|'manage'|'export'|'deleteOrg';
const MATRIX:Record<Role,Action[]> = {
  viewer:['read'],
  reviewer:['read','comment'],
  editor:['read','comment','write','approve'],
  admin:['read','comment','write','approve','manage','export'],
  owner:['read','comment','write','approve','manage','export','deleteOrg'],
};
export function can(role:string|null|undefined,action:Action):boolean{
  if(!role||!(role in MATRIX)) return false;
  return MATRIX[role as Role].includes(action);
}
export {MATRIX as PERMISSION_MATRIX};
