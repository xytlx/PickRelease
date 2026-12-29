import addFinder from '../workspace.cjs';
import {readFile,writeFile} from 'node:fs/promises';
const base=new URL('../',import.meta.url);
const read=async path=>(await readFile(new URL(path,base),'utf8')).replaceAll('\r\n','\n');
const js=[];
for(const path of ['src/project.mjs','src/network.mjs','src/select.mjs','ui/app.mjs','ui/start.mjs']){
  const s=(await read(path)).replace(/^import .*;$/gm,'').replace(/^export /gm,'');
  if(/^import |^export |<\/script/i.test(s)) throw Error('Unsupported script in '+path);
  js.push('// '+path+'\n'+s);
}
const examples=JSON.parse(await read('src/examples.json'));
if(examples.length!==5) throw Error('Missing fixtures');
const script="'use strict';\n/*\n"+await read('LICENSE')+'*/\nconst EXAMPLES='+
  JSON.stringify(examples).replaceAll('<','\\u003c')+';\n'+js.join('\n');
new Function(script); // Verify combined scope at build time only.
const html=await read('ui/layout.html'),css=await read('ui/style.css');
const standalone=html.replace('/*STYLE*/',()=>css).replace('/*CODE*/',()=>script);
const extension=html.replace(/^<meta http-equiv="Content-Security-Policy".*\n/m,'')
  .replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="style.css">')
  .replace('<script>/*CODE*/</script>','<script src="main.js"></script>');
for(const [name,value] of [['PickRelease.html',addFinder(standalone)],['extension/index.html',extension],['extension/main.js',script],
  ['extension/style.css',css],['extension/LICENSE',await read('LICENSE')]]){
  if(process.argv.includes('--check')){
    if(value!==await read(name)) throw Error('Rebuild '+name);
  }else await writeFile(new URL(name,base),value);
  console.log(name,Buffer.byteLength(value),'bytes');
}
