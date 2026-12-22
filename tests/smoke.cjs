// Run with: node --test tests/smoke.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function boot(){
 const nodes=new Map(), storage=new Map();
 function node(tag=''){return {tag,value:'',checked:false,children:[],style:{},handlers:{},append(...x){for(const child of x){if(child&&typeof child==='object')child.parent=this;this.children.push(child)}},replaceChildren(){this.children=[]},addEventListener(k,f){this.handlers[k]=f},reset(){},focus(){},scrollIntoView(){},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)},set innerHTML(html){this.children=[];for(const m of html.matchAll(/<(input|button)\b([^>]*)>/g)){const child=node(m[1]);child.type=(m[2].match(/type="([^"]+)"/)||[])[1]||'';child.value=(m[2].match(/value="([^"]+)"/)||[])[1]||'';child.valueAsNumber=child.value===''?NaN:Number(child.value);this.append(child)}},querySelectorAll(selector){return this.children.filter(x=>selector==='button'?x.tag==='button':selector==='input[type=number]'&&x.tag==='input'&&x.type==='number')},querySelector(selector){return this.querySelectorAll(selector)[0]||null}}}
 const by=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const ctx=vm.createContext({document:{getElementById:by,createElement:node},navigator:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},URL,confirm:()=>true});
 vm.runInContext(script,ctx);
 return {by,storage,ctx};
}
test('application and service worker parse',()=>{new vm.Script(script);new vm.Script(fs.readFileSync(path.join(root,'sw.js'),'utf8'));});
test('material calculation: 5 x 4 m, 100 mm, 10% allowance',()=>{const {by}=boot();[5,4,100,10].forEach((v,i)=>by(['l','w','t','p'][i]).valueAsNumber=v);by('calc').handlers.submit({preventDefault(){}});assert.match(by('result').textContent,/20\.000 m².*2\.200 m³/);});
test('register, search and favorite',()=>{const {by,storage}=boot();by('maker').value='TEST';by('name').value='Sample';by('sku').value='ABC123';by('product').handlers.submit({preventDefault(){}});assert.equal(JSON.parse(storage.get('exterior-pro-products-v1')).length,1);by('query').value='abc123';by('query').handlers.input();assert.equal(by('products').children.length,1);const item=by('products').children[0];item.children.find(x=>x.textContent==='☆ お気に入り').onclick();assert.equal(JSON.parse(storage.get('exterior-pro-products-v1'))[0].fav,true);by('query').value='not-found';by('query').handlers.input();assert.equal(by('products').children.length,0);});

test('multiple estimate rows: add, calculate, remove and invalid input',()=>{const {by}=boot();const root=by('estimateRows');assert.equal(root.children.length,1);by('addEstimateRow').onclick();assert.equal(root.children.length,2);const submit=()=>by('multiEstimate').handlers.submit({preventDefault(){}});[[2,1000],[3,500]].forEach((values,i)=>root.children[i].querySelectorAll('input[type=number]').forEach((input,j)=>input.valueAsNumber=values[j]));submit();assert.match(by('multiResult').textContent,/税込 3,850円/);root.children[1].querySelector('button').onclick();assert.equal(root.children.length,1);submit();assert.match(by('multiResult').textContent,/税込 2,200円/);root.children[0].querySelectorAll('input[type=number]')[1].valueAsNumber=NaN;submit();assert.match(by('multiResult').textContent,/入力値を確認/);});

// Keep catalog regression coverage in the existing CI entrypoint.
test('catalog safety regression suite',()=>{
 const {execFileSync}=require('node:child_process');
 execFileSync(process.execPath,['--test',path.join(root,'tests/catalog-safety-20261222.mjs')],{stdio:'inherit'});
});
