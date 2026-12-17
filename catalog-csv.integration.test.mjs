import test from 'node:test';
import assert from 'node:assert/strict';
import {importApprovedCSV} from './catalog-csv.mjs';
import {diffCatalog} from './catalog-core.mjs';
const approvals=[{id:'fixture',maker:'TEST',commercial:true,redistribution:true,evidence:'synthetic test only',hosts:['example.invalid']}];
const header='sku,name,source,date,priceYen,taxType,salesUnit,priceRegion,priceEffective';
const row=(price=100,host='example.invalid')=>`A,"Test, item",https://${host}/a,2026-12-18,${price},税別,個,日本,2026-12-18`;
const load=(body)=>importApprovedCSV(header+'\n'+body,'fixture',approvals);
test('approved CSV integrates with diff',()=>{
 const before=load(row()), after=load(row(200));
 assert.equal(before[0].name,'Test, item');
 assert.equal(before[0].priceYen,100);
 assert.deepEqual(diffCatalog(before,after).changed[0].details,[{field:'priceYen',before:100,after:200}]);
 assert.deepEqual(diffCatalog(before,[]).missing,[before[0].id]);
});
test('rejects unapproved host and approval',()=>{
 assert.throws(()=>load(row(100,'other.invalid')));
 assert.throws(()=>importApprovedCSV(header+'\n'+row(),'missing',approvals));
});
test('rejects duplicate SKU and invalid price',()=>{
 assert.throws(()=>load(row()+'\n'+row()));
 assert.throws(()=>load(row(-1)));
 assert.throws(()=>load(row('9007199254740992')));
});
test('rejects invalid date and malformed CSV',()=>{
 assert.throws(()=>load(row().replace('2026-12-18','2026-02-30')));
 assert.throws(()=>load('A,"unfinished'));
});
