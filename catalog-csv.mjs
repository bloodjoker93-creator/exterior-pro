// CSV adapter for explicitly approved feeds. No network access.
import {validateCatalog} from './catalog-core.mjs';
export function parseCSV(text) {
 if(typeof text!=='string'||text.length>20000000) throw Error('Invalid CSV size');
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],field='',state=0;
 const push=()=>{row.push(field);field='';state=0};
 const end=()=>{push();rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){
 const c=text[i];
 if(state===1){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else state=2}else field+=c;continue}
 if(c===','){push();continue}
 if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;end();continue}
 if(state===2)throw Error('Unexpected character after quote');
 if(c==='"'){if(field)throw Error('Unexpected quote');state=1}else field+=c;
 }
 if(state===1)throw Error('Unclosed quote');
 if(row.length||field||state===2)end();
 return rows;
}
export function importApprovedCSV(text, approvalId, approvals){
 const a=approvals.find(x=>x.id===approvalId&&x.commercial===true&&x.redistribution===true&&x.evidence);
 if(!a)throw Error('Unapproved feed');
 const [header,...rows]=parseCSV(text);
 const allowed=['sku','name','source','date','category','spec','priceYen','taxType','salesUnit','priceRegion','priceEffective','lifeStatus','discontinuedDate','catalog','manual'];
 if(!header||new Set(header).size!==header.length||header.some(k=>!allowed.includes(k))||!['sku','name','source','date'].every(k=>header.includes(k)))throw Error('Invalid headers');
 const products=rows.map(row=>{
 if(row.length!==header.length)throw Error('Invalid row width');
 const p=Object.fromEntries(header.map((k,i)=>[k,row[i].trim()]).filter(([,v])=>v!==''));
 if(p.priceYen!==undefined){if(!/^\d+$/.test(p.priceYen))throw Error('Invalid price');p.priceYen=Number(p.priceYen)}
 return {...p,maker:a.maker,approvalId};
 });
 return validateCatalog({products},approvals);
}
