// Independent merge helper. No network access or implicit discontinuation.
export function mergeApproved(previous, incoming, approval) {
  if (approval?.redistribution !== true || approval?.commercial !== true || !approval.evidence || !approval.source) throw Error("Permission required");
  const key = p => JSON.stringify([p.maker,p.sku]);
  const map = new Map(previous.map(p=>[key(p),p]));
  const changes=[];
  for(const p of incoming){
    if(!p.maker || !p.sku || !p.name || !/^\d{4}-\d{2}-\d{2}$/.test(p.checkedAt) || !Number.isFinite(Date.parse(p.checkedAt)) || new Date(p.checkedAt).toISOString().slice(0,10)!==p.checkedAt) throw Error("Invalid product");
    if(p.maker!==approval.maker) throw Error("Maker mismatch");
    if(p.price!=null && (!Number.isFinite(p.price)||p.price<0||!p.priceCondition)) throw Error("Invalid price");
    const k=key(p), old=map.get(k);
    if(old && old.checkedAt>p.checkedAt) continue;
    const next={...old,...Object.fromEntries(Object.entries(p).filter(([k,v])=>v!=null&&v!=="")),source:approval.source,permissionEvidence:approval.evidence};
    if(old && p.price==null && p.priceCondition && p.priceCondition!==old.priceCondition) throw Error("Price condition mismatch");
    map.set(k,next);
    if(!old || old.price!==next.price || old.priceCondition!==next.priceCondition || old.status!==next.status) changes.push({key:k,previousPrice:old?.price??null,price:next.price??null,previousPriceCondition:old?.priceCondition??null,priceCondition:next.priceCondition??null,status:next.status??null});
  }
  return {products:[...map.values()],changes};
}
