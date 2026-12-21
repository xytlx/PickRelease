function drawExamples(){
  const names=['LocalSend','Notepad++','PowerToys','ShareX','OBS Studio'];
  const hints=en?['File sharing','Text editor','Windows tools','Screenshots','Recording']:['文件传输','文本编辑','系统工具','屏幕截图','录屏直播'];
  $('samples').replaceChildren(...EXAMPLES.map((ex,i)=>{
    const b=button('',()=>showExample(ex),'sample');
    const tile=create('span',undefined,'tile');
    tile.append(icon(['send','write','tool','frame','video'][i]));
    const label=create('span',names[i]);
    label.append(create('small',hints[i]));
    b.append(tile,label);
    return b;
  }));
}
function translate() {
  for(const el of document.querySelectorAll('[data-en]')){
    if(!el.dataset.zh) el.dataset.zh=el.textContent;
    el.textContent=en?el.dataset.en:el.dataset.zh;
    if(el.tagName==='H1' && !en) el.replaceChildren('这么多文件，',create('span','该下哪个？'));
  }
  document.documentElement.lang=en?'en':'zh-CN';
  document.title=T('选对版 · GitHub 下载助手','PickRelease · GitHub download assistant');
  $('lang').textContent=en?'中文':'English';
  $('lang').lang=en?'zh-CN':'en';
  $('repo').placeholder=T('例如 https://github.com/localsend/localsend','https://github.com/localsend/localsend');
  $('list').placeholder=T('每行一个文件名，或直接粘贴复制的列表','One filename per line, or paste a copied list');
  refreshDevice();
  drawExamples();
  message(problem,problemProject);
}
$('query').onsubmit=e=>{e.preventDefault();search();};
$('repo').oninput=()=>{stop();clearResult();};
$('paste').onclick=async()=>{
  try {
    const text=(await navigator.clipboard.readText()).trim();
    if(!text) throw Error();
    stop();clearResult();$('repo').value=text;$('repo').focus();
  }catch{message('clipboard');$('repo').focus();}
};
$('edit').onclick=()=>expand('settings','edit',$('settings').hidden);
$('detect').onclick=detect;
$('os').onchange=()=>{
  detection++;auto=false;
  manualDevice={os:$('os').value,arch:''};
  $('portable').checked=false;
  $('distro').value='auto';
  refreshDevice();
};
$('cpu').onchange=()=>{detection++;auto=false;manualDevice.arch=$('cpu').value;refreshDevice();};
$('distro').onchange=$('portable').onchange=()=>{if(current) renderResult(false);};
$('lang').onclick=()=>{en=!en;translate();};
$('help').onclick=()=>{$('guide').open=true;$('guide').querySelector('summary').focus();$('guide').scrollIntoView({block:'center'});};
$('useList').onclick=()=>{stop();openList($('manual').hidden);};
$('cancelList').onclick=()=>openList(false);
$('list').oninput=()=>{captured=null;stop();clearResult();};
$('list').onpaste=e=>{
  const html=e.clipboardData?.getData('text/html')||'';
  if(html.length>3000000) return;
  const links=extractLinks(html).filter(s=>s.includes('/releases/download/'));
  if(!links.length) return;
  e.preventDefault();
  stop();clearResult();
  captured=links;
  $('list').value=links.join('\n');
};
$('analyze').onclick=()=>{
  stop();clearResult();
  try{
    let expected=null;
    if($('repo').value.trim()){
      try{expected=parseProject($('repo').value);}catch{throw Error('project');}
    }
    const release=captured?parseLinks(captured,expected):fromPaste($('list').value,expected);
    if(!release) throw Error('paste');
    current=release;
    openList(false);renderResult(true);
  }catch(e){message(e.message);$('message').scrollIntoView({block:'nearest'});}
};
translate();
detect().then(()=>{
  if(!extension || !location.hash) return;
  try{
    const p=parseProject(decodeURIComponent(location.hash.slice(1)));
    $('repo').value=p.tag?releaseLink(p):'https://github.com/'+p.repo;
    search();
  } catch {message('project');}
});
