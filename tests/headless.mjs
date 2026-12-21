import fs from 'node:fs';
import vm from 'node:vm';

class ButtonOrInput {
  constructor(){this.events=new Map();this.files=[];}
  addEventListener(type, fn){this.events.set(type,fn);}
  async click(){await this.events.get('click')?.();}
  dispatchEvent(event){this.events.get(event.type)?.();}
}
class TableBody {
  rows=[];
  replaceChildren(){this.rows=[];}
  insertRow(){
    const row={cells:[],insertCell(){const cell={textContent:''};this.cells.push(cell);return cell;}};
    this.rows.push(row);
    return row;
  }
}
class TestAnchor {click(){}}
class DataTransfer {
  files=[];
  items={add:file=>this.files.push(file)};
}
const controls=new Map();
const body={dataset:{}};
const document={
  body,
  getElementById(id){
    if(!controls.has(id))controls.set(id,id==='table'?{tBodies:[new TableBody()]}:new ButtonOrInput());
    return controls.get(id);
  },
  createElement(){return new TestAnchor();}
};
const context=vm.createContext({document,URL,Blob,File,DataTransfer,TextDecoder,Event,HTMLAnchorElement:TestAnchor,
  setTimeout:(fn,t)=>{const timer=setTimeout(fn,t);if(t>1000)timer.unref();return timer;}});
const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=page.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
if(!code)throw new Error('cannot locate app script');
vm.runInContext(code,context,{filename:'index.html'});
await vm.runInContext(fs.readFileSync(new URL('./smoke.js',import.meta.url),'utf8'),context,{filename:'smoke.js'});
if(body.dataset.smoke!=='PASS')throw new Error(body.dataset.error||'test did not finish');
console.log('PASS: exact page script; demo, file/import logic, multiline CSV, ambiguity, invalid input, export (DOM stand-in).');
