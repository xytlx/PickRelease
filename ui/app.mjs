import { parseProject, releaseLink, assetLink, fromPaste, extractLinks, parseLinks, sameRepo } from '../src/project.mjs';
import { choose, detectDevice } from '../src/select.mjs';
import { lookup } from '../src/network.mjs';
// EXAMPLES is embedded at build time. No fetch is needed to try a saved release.
const $=id=>document.getElementById(id);
const extension=location.protocol==='chrome-extension:';
const lxKey='PickRelease.language';
function firstLanguage() {
  try { return localStorage.getItem(lxKey)==='zh-CN'?'zh-CN':'en' } catch { return 'en' }
}
function rememberLanguage(code) {
  try { localStorage.setItem(lxKey,code) } catch { /* Storage is optional, including for local files. */ }
}
function updateSwitch(english) {
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('en').setAttribute('aria-pressed',String(english));
  document.getElementById('zh').setAttribute('aria-pressed',String(!english));
  document.querySelector('.lx-languages').setAttribute('aria-label',english?'Language':'语言');
}
let en=firstLanguage()==='en', current=null, running=null, auto=true, detection=0, manualDevice={os:'',arch:''};
let captured=null, problem='', problemProject=null;
const T=(zh,english)=>en?english:zh;
const create=(tag,text,style)=>{
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(style) el.className=style;
  return el;
};
function icon(id) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','icon');
  svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+id);
  svg.append(use);
  return svg;
}
function anchor(url,text,style='') {
  const a=create('a',text,style);
  a.href=url;
  a.target='_blank';
  a.rel='noreferrer noopener';
  a.append(icon(style==='primary'?'down':'out'));
  return a;
}
function button(text,click,style='text') {
  const b=create('button',text,style);
  b.type='button';
  b.onclick=click;
  return b;
}
const osLabels={win:'Windows',mac:'macOS',linux:'Linux',android:'Android'};
const processor=(arch,os)=>{
  const common={x64:'Intel / AMD · 64 '+T('位','bit')+' (x64)',arm64:'ARM64',x86:'Intel / AMD · 32 '+T('位','bit')+' (x86)'};
  if(os==='mac') return {x64:'Intel Mac',arm64:'Apple '+T('芯片','silicon')+' (M1 / M2 / M3…)' }[arch];
  if(os==='android') return {arm64:'ARM64 (arm64-v8a)',x64:'x86_64',x86:'x86'}[arch];
  return common[arch];
};
function choices(select,items,value) {
  select.replaceChildren(...Object.entries(items).map(([key,text])=>new Option(text,key)));
  select.value=Object.hasOwn(items,value)?value:'';
}
function expand(id,trigger,open) {
  $(id).hidden=!open;
  $(trigger).setAttribute('aria-expanded',String(open));
}
function refreshDevice(){
  const {os,arch}=manualDevice;
  choices($('os'),{'':T('请选择系统','Choose a system'),...osLabels},os);
  const cpus={'':T('我不确定','Not sure')};
  for(const id of ['x64','arm64','x86']) if(processor(id,os)) cpus[id]=processor(id,os);
  choices($('cpu'),cpus,arch);
  choices($('distro'),{auto:T('优先 AppImage','Prefer AppImage'),deb:'Ubuntu / Debian (.deb)',rpm:'Fedora / RHEL (.rpm)',appimage:'AppImage'},$('distro').value||'auto');
  $('distroWrap').hidden=os!=='linux';
  $('prefWrap').hidden=os!=='win';
  const label=arch?({x64:T('64 位 (x64)','64-bit (x64)'),x86:T('32 位 (x86)','32-bit (x86)'),arm64:'ARM64'}[arch]):T('待确认处理器','Confirm processor');
  $('machine').textContent=os?(auto?T('本机 · ','Detected · '):T('已选 · ','Selected · '))+osLabels[os]+' · '+label:T('请选择设备系统','Choose your device');
  $('cpuHelp').textContent=({
    win:T('打开「设置 → 系统 → 系统信息（关于）」，看“系统类型”。写着 x64 就选 Intel / AMD 64 位，写着 ARM 就选 ARM64。','Open Settings → System → About. Under System type, check whether the processor is x64, x86 or ARM.'),
    mac:T('打开左上角苹果菜单 → 关于本机。看到“芯片 Apple M…”选 Apple 芯片，看到“处理器 Intel”选 Intel Mac。','Choose Apple menu → About This Mac. Select Apple silicon for an Apple M-series chip, or Intel for an Intel processor.'),
    android:T('查看手机厂商的型号参数。不能确定时保留“我不确定”，只推荐明确标注为通用的版本。','Check the manufacturer’s device specifications. If unsure, leave Not sure selected for universal packages only.'),
    linux:T('请确认发行版和处理器。x86_64 对应 x64，aarch64 对应 ARM64。选择 DEB 或 RPM 时还需核对发行版版本。','Check your distribution and processor. x86_64 is x64 and aarch64 is ARM64. For DEB or RPM, check the distribution version.')
  })[os]||T('请选择实际要安装软件的设备。暂不支持 iPhone、iPad 或 ChromeOS。','Select the target device. iOS, iPadOS and ChromeOS are not supported.');
  if(current) renderResult(false);
}
async function detect() {
  const token=++detection;
  let hints={};
  const ua=navigator.userAgentData;
  try {hints=await ua?.getHighEntropyValues(['architecture','bitness','wow64','platform'])||{};} catch {}
  if(token!==detection) return;
  auto=true;
  const ipad=navigator.platform==='MacIntel' && navigator.maxTouchPoints>1;
  manualDevice=detectDevice(ipad?'iPad':(hints.platform||ua?.platform||navigator.platform),navigator.userAgent,hints);
  refreshDevice();
  expand('settings','edit',!manualDevice.os||!manualDevice.arch);
}

function message(code='',project=null) {
  problem=code; problemProject=project;
  const el=$('message');
  el.hidden=!code;
  el.className=code==='wait'?'wait':'';
  el.replaceChildren();
  if(!code) return;
  const texts={
    wait:T('正在向 GitHub 查询下载文件…','Checking GitHub release files…'),
    project:T('请粘贴公开的 GitHub 项目链接，或输入“作者名/项目名”。','Paste a public GitHub project link, or enter owner/project.'),
    paste:T('没找到文件名。请复制 Assets 中的文件列表，每行一个。','No filenames found. Copy the file list under Assets, one per line.'),
    mixed:T('列表中有不同的项目或版本。请只复制一个版本的文件，并检查上方链接是否对应。','Files belong to different projects or releases. Paste one release and check the project field.'),
    missing:T('没有找到这个公开版本。请检查名称，项目也可能没有发布正式版。','No matching public release. Check the spelling. This project may not have a stable release.'),
    rate:T('GitHub 暂时限制了查询次数。可以在发布页复制下载列表，再粘贴到下方。','GitHub has limited requests. Copy the file list from the release page and paste it below.'),
    refused:T('GitHub 拒绝了这次查询。请确认这是公开项目，或复制发布页的下载文件列表。','GitHub denied this request. Check that the project is public or paste its release file list.'),
    timeout:T('GitHub 响应超时。请重试，或粘贴文件列表。','GitHub took too long. Try again or paste the file list.'),
    invalid:T('发布信息不完整或链接无法核对，请到原发布页查看。','Could not verify release metadata or links. Check the release page.'),
    limit:T('文件列表过长，请只复制你需要的部分，最多 1,000 项。','List too large. Copy up to 1,000 files from the same release.'),
    clipboard:T('浏览器无法直接粘贴。请在输入框里按 Ctrl + V，Mac 用 ⌘ + V。','Paste into the field with Ctrl + V or ⌘ + V on Mac.'),
    network:T('暂时连不上 GitHub。可重试，也可以复制发布页的文件列表到下方。','Cannot reach GitHub. Try again or paste the release file list below.')
  };
  el.append(document.createTextNode(texts[code]||texts.network));
  if(project && code!=='wait') {
    el.append(' ',anchor(releaseLink(project),T('打开发布页','Open release page')));
    if(!project.tag) el.append(' · ',anchor('https://github.com/'+project.repo+'/releases',T('所有版本','All releases')));
  }
}
function clearResult() {
  current=null;
  $('out').hidden=true;
  $('examples').hidden=false;
  $('result').replaceChildren();
}
function stop() {
  running?.abort();
  running=null;
  $('search').disabled=false;
  $('query').removeAttribute('aria-busy');
  message();
}
function openList(show){
  expand('manual','useList',show);
  if(show) $('list').focus();
}
function showExample(ex,reason=''){
  stop();
  openList(false);
  $('repo').value='https://github.com/'+ex.repo;
  current={...ex,source:'example',reason,assets:ex.names.map(name=>({name,url:assetLink(ex,name)}))};
  renderResult(true);
}
async function search(){
  stop();
  clearResult();
  let project;
  try {project=parseProject($('repo').value);}
  catch {message('project');$('repo').focus();return;}
  const controller=new AbortController();
  running=controller;
  message('wait',project);
  openList(false);
  $('search').disabled=true;
  $('query').setAttribute('aria-busy','true');
  const timer=setTimeout(()=>controller.abort(),extension?22000:14000);
  try{
    const release=await lookup(project,controller.signal,extension);
    if(controller!==running) return;
    stop();
    current=release;
    renderResult(true);
  }catch(err){
    if(controller!==running) return;
    const code=controller.signal.aborted?'timeout':err.message;
    stop();
    const sample=EXAMPLES.find(e=>sameRepo(e.repo,project.repo)&&(!project.tag||project.tag===e.tag));
    if(sample && !['missing','invalid','limit'].includes(code)) {
      showExample(sample,code==='rate'?'rate':'network');
      if(project.tag) $('repo').value=releaseLink(project);
    } else {
      message(code,project);
      expand('manual','useList',true);
    }
  }finally{clearTimeout(timer);}
}
function why(skip) {
  return ({
    system:T('适用于其他系统','Different system'),cpu:T('处理器不匹配','Different processor'),
    platform:T('系统不明或不支持','Unknown or unsupported platform'),metadata:T('签名、校验或更新信息','Signature, checksum or metadata'),
    developer:T('源码或开发资料','Sources or developer files'),extra:T('附加工具、命令行或测试版','Add-on, CLI or test build'),
    format:T('不是支持的安装格式','Unsupported format'),uncertain:T('需要确认处理器','Check processor compatibility'),
    type:T('与所选安装方式不同','Different package preference'),distro:T('需要确认 Linux 发行版','Confirm Linux distribution'),
    variant:T('特殊版本，需核对要求','Special build — check requirements')
  })[skip]||T('其他匹配项','Another match');
}
function kind(f){
  if(f.userSetup) return T('个人安装版','Per-user installer');
  if(f.kind==='installer') return T('安装版','Installer');
  if(f.ext==='appimage') return 'AppImage';
  if(f.archive) return T('压缩包','Archive');
  if(f.kind==='portable') return T('免安装版','Portable');
  return T('可执行程序','Program');
}
function nextStep(f){
  if(f.archive) return T('下载后，先将整个压缩包解压到一个新文件夹，再按项目说明打开程序。','Extract the whole archive to a new folder, then follow the project instructions.');
  if(f.ext==='dmg') return T('下载后，双击打开磁盘映像，按窗口说明安装。','Open the disk image and follow the instructions.');
  if(f.ext==='appimage') return T('核对发布说明中的系统要求，再按项目文档运行 AppImage。','Check system requirements and follow the project’s AppImage instructions.');
  if(f.os==='android') return T('这是安卓应用包。安装前请核对项目来源和设备要求。','This is an Android package. Check its publisher and requirements before installing.');
  if(f.os==='linux') return T('请先确认发行版版本，再用系统的软件安装工具打开。','Check the distribution version before opening with your package installer.');
  if(f.kind==='installer') return T('在浏览器的下载记录里找到这个文件，核对发布者后双击，按提示安装。','Find the file in your browser downloads, check the publisher, then open the installer.');
  return T('这是程序文件。请先核对项目说明，再确认它需要安装还是直接运行。','This is a program. Check the release notes for how to use it.');
}
function fileRow(f,isBest){
  const row=create('div',undefined,'file');
  const match=!f.skip;
  const name=match&&f.url?anchor(f.url,f.name):create('span',f.name);
  row.append(name,create('span',isBest?T('当前推荐','Recommended'):match?kind(f):why(f.skip),'muted'));
  return row;
}
function renderResult(focus){
  const rel=current;
  const prefer=manualDevice.os==='linux'?$('distro').value:manualDevice.os==='win'&&$('portable').checked?'portable':'auto';
  const {rows,best,matches,tie}=choose(rel.assets,manualDevice,prefer,rel.repo);
  $('out').hidden=false;
  $('examples').hidden=true;
  const root=$('result');
  root.className='box';
  const head=create('div',undefined,'apart repoLine');
  const info=create('div',undefined,'row');
  info.append(create('h2',rel.repo||T('粘贴的文件列表','Pasted files')));
  if(rel.tag) info.append(create('span',rel.tag,'version'));
  head.append(info);
  if(rel.repo) head.append(anchor(releaseLink(rel),T('查看 GitHub 发布页','View release on GitHub')));
  root.replaceChildren(head);
  if(rel.source==='example'){
    const prefix=rel.reason==='rate'?T('GitHub 查询次数已用完。','GitHub rate limit reached. '):rel.reason?T('实时查询未成功。','Live lookup failed. '):'';
    const note=create('div',prefix+T('以下为已保存的真实版本示例，可能已有新版。','Saved release example. A newer version may exist. '),'note');
    note.append(' ',button(T('查最新正式版','Check latest release'),()=>{$('repo').value='https://github.com/'+rel.repo;search();}));
    root.append(note);
  }else if(rel.source==='names'||rel.source==='links'){
    root.append(create('div',rel.source==='names'?T('只有文件名，无法核实下载链接。请在原页面找到下方同名文件。','No direct links supplied. Find the same filename on the original page.'):T('按粘贴的链接筛选。请核对项目、版本及发布状态。','Based on pasted links. Verify the project, version and release status.'),'note info'));
  }else if(rel.preview || (rel.source==='page' && parseProject($('repo').value).tag)){
    root.append(create('div',rel.preview?T('你选择的是预发布版，可能不稳定。','You selected a pre-release. It may be unstable.'):T('当前是指定版本，请在原页核对是否为测试版。','Pinned release. Check whether this is a pre-release.'),'note'));
  }
  if(best){
    const card=create('div',undefined,'best');
    const line=create('div',undefined,'apart');
    const desc=create('div');
    const title=create('h3',T('推荐这个文件','Recommended file'));
    title.prepend(icon('check'));
    desc.append(title,create('bdi',best.name,'name'));
    const cpu=best.arch==='all'?T('通用版','Universal'):processor(best.arch,best.os);
    const size=best.size?' · '+(best.size>=1048576?(best.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(best.size/1024))+' KB'):'';
    desc.append(create('p',osLabels[best.os]+' · '+cpu+' · '+kind(best)+size));
    if(best.userSetup) desc.append(create('p',T('文件名中的 UserSetup 表示安装给当前用户。','UserSetup indicates an installation for the current user.')));
    line.append(desc);
    if(best.url){
      line.append(anchor(best.url,T('从 GitHub 下载','Download from GitHub'),'primary'));
    }else{
      const copy=button(T('复制文件名','Copy filename'),async()=>{
        try{await navigator.clipboard.writeText(best.name);copy.textContent=T('已复制','Copied');}
        catch{const range=document.createRange();range.selectNodeContents(desc.querySelector('.name'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);copy.textContent=T('已选中，请手动复制','Selected. Copy manually');}
      },'primary');
      line.append(copy);
    }
    card.append(line); root.append(card);
    root.append(create('p',nextStep(best),'after'));
  } else {
    const box=create('div',undefined,'nohit');
    let title=T('没找到能确认适用的文件','No confirmed match');
    let advice=T('这个版本可能没有适用于你的安装包。请查看原发布页的安装说明，不建议直接下载 Source code。','Check the original release notes. Source code is not a ready-to-install program.');
    let settings=false;
    if(!rows.length){
      title=T('没有可供下载的程序文件','No uploaded program files');
    }else if(!manualDevice.os||!manualDevice.arch){
      advice=T('请在上方“更改”里确认设备和处理器。','Confirm your device and processor under Change.'); settings=true;
    }else if(tie){
      title=T('几个文件都匹配，需要核对用途','Multiple files match');
      advice=T('下方列出了候选文件。请先看发布说明，确认你需要的是哪个程序。','Check the release notes to distinguish the matching programs listed below.');
    }else if(rows.some(f=>f.skip==='type')){
      advice=T('没有符合当前安装方式的文件。可取消免安装限制或更改安装包格式。','Try allowing installers or changing the package format.');settings=true;
    }else if(rows.some(f=>f.skip==='distro')){
      advice=T('请在“更改”中选择与你的 Linux 发行版对应的安装包格式。','Choose the correct package format for your distribution under Change.'); settings=true;
    }else if(rows.some(f=>f.skip==='uncertain')){
      advice=T('以下候选文件没有明确标注处理器。先查看项目说明，确认支持你的设备后再下载。','Some files lack a processor label. Confirm compatibility on the release page.');
    }
    box.append(create('h3',title),create('p',advice));
    if(settings) box.append(button(T('调整设备与安装方式','Adjust device and package'),()=>{expand('settings','edit',true);$('entry').scrollIntoView({block:'center'});$('os').focus();}));
    root.append(box);
    const possible=tie?matches:rows.filter(f=>f.skip==='uncertain').slice(0,10);
    for(const f of possible) root.append(fileRow(f,false));
  }
  const detail=create('details');
  detail.append(create('summary',T('全部 '+rows.length+' 个文件及筛选原因','All '+rows.length+' files and matching details')));
  if(rel.omitted) detail.append(create('p',T('另有 '+rel.omitted+' 项因链接或文件信息不完整而未列出。',rel.omitted+' additional records omitted because their metadata could not be verified.')));
  for(const f of rows) detail.append(fileRow(f,f===best));
  if(rows.length) root.append(detail);
  root.append(create('p',T('按文件名判断兼容性，无法验证软件安全性。请核对项目作者，确认来源可信再安装。','Filenames indicate compatibility, not safety. Check the project and publisher before installing.'),'footnote'));
  root.append(button(T('返回示例','Back to examples'),()=>{clearResult();$('repo').value='';$('repo').focus();}));
  if(focus){$('outTitle').focus({preventScroll:true});if(root.getBoundingClientRect().bottom>innerHeight) $('out').scrollIntoView({block:'start'});}
}
