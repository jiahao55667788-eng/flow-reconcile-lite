'use strict';
(async()=>{
  const by=id=>document.getElementById(id);
  const assert=(f,m)=>{if(!f)throw new Error(m);};
  by('demo').click();
  assert(by('table').tBodies[0].rows.length===3,'demo count');
  assert(by('status').textContent.includes('疑似重复 1 对，疑似互转 2 对'),'demo summary');
  assert([...by('table').tBodies[0].rows].slice(1).every(x=>x.cells[5].textContent==='有'),'ambiguity');
  const wait=()=>new Promise(resolve=>setTimeout(resolve,30));
  function fill(id,name,content){
    const dt=new DataTransfer();
    dt.items.add(new File([content],name,{type:'text/csv'}));
    by(id).files=dt.files;
    by(id).dispatchEvent(new Event('change'));
  }
  function run(){
    by('run').click();
    return (async()=>{for(let i=0;by('run').disabled&&i<50;i++)await wait();assert(!by('run').disabled,'completion');})();
  }
  fill('fileA','a.csv','\uFEFFdate,amount,id,description\r\n2026-01-05,-2,,"=FAKE,\r\nquoted"\r\n');
  fill('fileB','b.csv','date,amount,id,description\n2026-01-05,-2,,"=FAKE,\r\nquoted"\n');
  await run();
  assert(by('table').tBodies[0].rows.length===1,'file controls and multiline parser');
  assert(by('table').tBodies[0].rows[0].cells[1].textContent.startsWith('2 · '),'source line');
  let exported, downloaded;
  URL.createObjectURL=blob=>{exported=blob;return 'blob:mock';};
  HTMLAnchorElement.prototype.click=function(){downloaded=this.download;};
  by('save').click();
  assert(downloaded==='reconciliation-candidates.csv','download filename');
  const csv=await exported.text();
  assert(csv.includes('duplicate,2,2026-01-05,2,2026-01-05,2.00,description,no'),'download matches');
  assert(!csv.includes('FAKE'),'untrusted columns not exported');
  fill('fileB','b.csv','date,amount,id\n2026-02-30,-2,INVALID\n');
  await run();
  assert(by('status').textContent.includes('第 2 行日期'),'invalid calendar date');
  assert(by('save').disabled&&by('table').hidden,'stale results cleared');
  fill('fileA','a.csv','date,amount,id,description\n2026-01-05,-2,AA,SAME\n');
  fill('fileB','b.csv','date,amount,id,description\n2026-01-05,-2,BB,SAME\n2026-01-06,+2,,\n');
  await run();
  assert(by('status').textContent.includes('疑似重复 0 对，疑似互转 0 对'),'different identifiers & transfers off');
  by('transfers').checked=true;
  by('transfers').dispatchEvent(new Event('change'));
  await run();
  assert(by('status').textContent.includes('疑似重复 0 对，疑似互转 1 对'),'transfers opt-in');
  document.body.dataset.smoke='PASS';
})().catch(error=>{document.body.dataset.smoke='FAIL';document.body.dataset.error=String(error);});
