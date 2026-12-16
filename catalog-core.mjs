function validCalendarDate(s) {
  return typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
}
// Pure catalog validation and diff; no network access or manufacturer data.
export function validateCatalog(doc, approvals) {
  if (!doc || !Array.isArray(doc.products) || doc.products.length > 100000) throw Error('Invalid catalog');
  const ids = new Set();
  return doc.products.map(p => {
    if (!p || typeof p !== 'object') throw Error('Invalid product');
    for (const k of ['maker','sku','name','source','date','approvalId']) if(typeof p[k] !== 'string' || !p[k].trim()) throw Error('Missing '+k);
    const a = approvals.find(a=>a.id===p.approvalId && a.maker===p.maker && a.redistribution===true && a.commercial===true);
    if(!a || !a.evidence || !Array.isArray(a.hosts)) throw Error('Unapproved source');
    for(const k of ['source','catalog','manual']) if(p[k]) {
      const u=new URL(p[k]); if(u.protocol!=='https:' || u.username || u.password || !a.hosts.includes(u.hostname)) throw Error('Unapproved URL');
    }
    if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !Number.isFinite(Date.parse(p.date)) || new Date(p.date).toISOString().slice(0,10)!==p.date) throw Error('Invalid date');
    for(const k of ['priceEffective','discontinuedDate']) if(p[k]!=null && !validCalendarDate(p[k])) throw Error('Invalid '+k);
    if(p.priceYen!=null && (!Number.isSafeInteger(p.priceYen)||p.priceYen<0||!['税込','税別'].includes(p.taxType)||!p.salesUnit||!p.priceRegion||!p.priceEffective)) throw Error('Invalid price conditions');
    const id=JSON.stringify([p.maker,p.sku]); if(ids.has(id)) throw Error('Duplicate SKU'); ids.add(id);
    return {...p,id};
  });
}
function sameValue(a,b) {
  if(a===b) return true;
  if(a==null || b==null || typeof a!=='object' || typeof b!=='object') return false;
  if(Array.isArray(a)!==Array.isArray(b)) return false;
  const ak=Object.keys(a), bk=Object.keys(b);
  return ak.length===bk.length && ak.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&sameValue(a[k],b[k]));
}
export function diffCatalog(previous,next) {
  const old=new Map(previous.map(p=>[p.id,p])), current=new Map(next.map(p=>[p.id,p]));
  const added=[],changed=[],missing=[];
  const keys=['name','category','priceYen','taxType','salesUnit','priceRegion','priceEffective','lifeStatus','discontinuedDate','spec','source','catalog','manual'];
  for(const p of next){const before=old.get(p.id);if(!before)added.push(p.id);else {const fields=keys.filter(k=>!sameValue(before[k]??null,p[k]??null));if(fields.length)changed.push({id:p.id,fields,details:fields.map(field=>({field,before:before[field]??null,after:p[field]??null}))});}}
  for(const p of previous)if(!current.has(p.id))missing.push(p.id);
  return {added,changed,missing}; // Missing is NOT discontinued.
}
