// Explicit maintainer task. Downloads only GitHub release file listings.
import {writeFile,readFile} from 'node:fs/promises';
const config = [
  ['localsend/localsend','v1.19.1',23],
  ['notepad-plus-plus/notepad-plus-plus','v8.9.9.1',28],
  ['microsoft/PowerToys','v0.102.3290',7],
  ['ShareX/ShareX','v22.5.0',2],
  ['obsproject/obs-studio','33.0.3',12]
];
const file = new URL('../src/examples.json',import.meta.url);
const old = JSON.parse(await readFile(file,'utf8').catch(()=>'[]'));
async function fetchList([repo,tag,count]) {
  const url='https://github.com/'+repo+'/releases/expanded_assets/'+tag;
  for (let i=0; i<3; i++) {
    try {
      const r = await fetch(url,{signal:AbortSignal.timeout(11000),redirect:'error'});
      if(!r.ok) throw Error('HTTP '+r.status);
      const html=await r.text();
      const prefix='/'+repo+'/releases/download/'+tag+'/';
      const names=Array.from(html.matchAll(/\bhref="([^"]+)"/g),m=>m[1])
        .filter(s=>s.startsWith(prefix)).map(s=>decodeURIComponent(s.slice(prefix.length)));
      if(new Set(names).size!==count || names.length!==count) throw Error('unexpected listing');
      console.log(repo, names.length, 'verified');
      return {repo,tag,names};
    } catch(e) { console.warn(repo,e.cause?.code||e.message); }
  }
  process.exitCode=1;
  return old.find(r=>r.repo===repo && r.tag===tag);
}
const all=(await Promise.all(config.map(fetchList))).filter(Boolean);
await writeFile(file,JSON.stringify(all,null,2)+'\n');
