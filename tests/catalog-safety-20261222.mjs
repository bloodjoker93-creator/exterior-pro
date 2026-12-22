import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateCatalog,diffCatalog} from '../catalog-core.mjs';
const approvals=[{id:'fixture',maker:'TEST',redistribution:true,commercial:true,evidence:'synthetic test only',hosts:['example.com']}];
const p={maker:'TEST',sku:'A',name:'Fixture',source:'https://example.com/a',date:'2026-12-22',approvalId:'fixture'};
const validate=(products,a=approvals)=>validateCatalog({products},a);
test('reject unapproved, duplicate and foreign URL',()=>{
 assert.throws(()=>validate([p],[]));
 assert.throws(()=>validate([p,p]));
 assert.throws(()=>validate([{...p,manual:'https://other.example/a'}]));
});
test('reject invalid dates and incomplete price',()=>{
 assert.throws(()=>validate([{...p,date:'2026-02-30'}]));
 assert.throws(()=>validate([{...p,priceYen:100}]));
});
test('missing does not mean discontinued',()=>{
 const old=validate([p]);assert.deepEqual(diffCatalog(old,[]),{added:[],changed:[],missing:[old[0].id]});
});
test('price changes preserve before and after',()=>{
 const priced={...p,priceYen:100,taxType:'税別',salesUnit:'個',priceRegion:'全国',priceEffective:'2026-12-22'};
 const diff=diffCatalog(validate([priced]),validate([{...priced,priceYen:120}]));
 assert.deepEqual(diff.changed[0].details,[{field:'priceYen',before:100,after:120}]);
});
