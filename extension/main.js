'use strict';
/*
MIT License

Copyright (c) 2026 PickRelease contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const EXAMPLES=[{"repo":"localsend/localsend","tag":"v1.19.1","names":["LocalSend-1.19.1-android-arm32v7.apk","LocalSend-1.19.1-android-arm64v8.apk","LocalSend-1.19.1-android-google-play.apk","LocalSend-1.19.1-android-x64.apk","LocalSend-1.19.1-linux-arm-64.deb","LocalSend-1.19.1-linux-arm-64.tar.gz","LocalSend-1.19.1-linux-x86-64.AppImage","LocalSend-1.19.1-linux-x86-64.AppImage.zsync","LocalSend-1.19.1-linux-x86-64.deb","LocalSend-1.19.1-linux-x86-64.rpm","LocalSend-1.19.1-linux-x86-64.tar.gz","LocalSend-1.19.1-windows-arm-64.zip","LocalSend-1.19.1-windows-x86-64.exe","LocalSend-1.19.1-windows-x86-64.zip","LocalSend-1.19.1.dmg","LocalSend-CLI-1.19.1-linux-arm-64-musl.tar.gz","LocalSend-CLI-1.19.1-linux-arm-64.tar.gz","LocalSend-CLI-1.19.1-linux-x86-64-musl.tar.gz","LocalSend-CLI-1.19.1-linux-x86-64.tar.gz","LocalSend-CLI-1.19.1-macos-arm-64.tar.gz","LocalSend-CLI-1.19.1-macos-x86-64.tar.gz","LocalSend-CLI-1.19.1-windows-arm-64.exe","LocalSend-CLI-1.19.1-windows-x86-64.exe"]},{"repo":"notepad-plus-plus/notepad-plus-plus","tag":"v8.9.9.1","names":["npp.8.9.9.1.checksums.sha256","npp.8.9.9.1.checksums.sha256.sig","npp.8.9.9.1.Installer.arm64.exe","npp.8.9.9.1.Installer.arm64.exe.sig","npp.8.9.9.1.Installer.exe","npp.8.9.9.1.Installer.exe.sig","npp.8.9.9.1.Installer.x64.exe","npp.8.9.9.1.Installer.x64.exe.sig","npp.8.9.9.1.Installer.x64.msi","npp.8.9.9.1.Installer.x64.msi.sig","npp.8.9.9.1.portable.7z","npp.8.9.9.1.portable.7z.sig","npp.8.9.9.1.portable.arm64.7z","npp.8.9.9.1.portable.arm64.7z.sig","npp.8.9.9.1.portable.arm64.zip","npp.8.9.9.1.portable.arm64.zip.sig","npp.8.9.9.1.portable.minimalist.7z","npp.8.9.9.1.portable.minimalist.7z.sig","npp.8.9.9.1.portable.minimalist.arm64.7z","npp.8.9.9.1.portable.minimalist.arm64.7z.sig","npp.8.9.9.1.portable.minimalist.x64.7z","npp.8.9.9.1.portable.minimalist.x64.7z.sig","npp.8.9.9.1.portable.x64.7z","npp.8.9.9.1.portable.x64.7z.sig","npp.8.9.9.1.portable.x64.zip","npp.8.9.9.1.portable.x64.zip.sig","npp.8.9.9.1.portable.zip","npp.8.9.9.1.portable.zip.sig"]},{"repo":"microsoft/PowerToys","tag":"v0.102.3290","names":["GroupPolicyObjectFiles-0.102.3290.0.zip","PowerToysSetup-0.102.3290.0-arm64.exe","PowerToysSetup-0.102.3290.0-x64.exe","PowerToysUserSetup-0.102.3290.0-arm64.exe","PowerToysUserSetup-0.102.3290.0-x64.exe","symbols-arm64.zip","symbols-x64.zip"]},{"repo":"ShareX/ShareX","tag":"v22.5.0","names":["ShareX-22.5.0-portable-x64.zip","ShareX-22.5.0-setup-x64.exe"]},{"repo":"obsproject/obs-studio","tag":"33.0.3","names":["OBS-Studio-33.0.3-macOS-Apple-dSYMs.tar.xz","OBS-Studio-33.0.3-macOS-Apple.dmg","OBS-Studio-33.0.3-macOS-Intel-dSYMs.tar.xz","OBS-Studio-33.0.3-macOS-Intel.dmg","OBS-Studio-33.0.3-Sources.tar.gz","OBS-Studio-33.0.3-Ubuntu-26.04-x86_64-dbsym.ddeb","OBS-Studio-33.0.3-Ubuntu-26.04-x86_64.deb","OBS-Studio-33.0.3-Windows-arm64-PDBs.zip","OBS-Studio-33.0.3-Windows-arm64.zip","OBS-Studio-33.0.3-Windows-x64-Installer.exe","OBS-Studio-33.0.3-Windows-x64-PDBs.zip","OBS-Studio-33.0.3-Windows-x64.zip"]}];
// src/project.mjs
// Only accept GitHub repository identifiers. Never treat a pasted URL as a
// network destination. Requests are constructed from parsed components.
const forbidden = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff\\]/u;
const ownerPattern = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
const repoPattern = /^[a-z0-9_.-]{1,100}$/i;
function validRepo(owner, name) {
  return !!owner && !!name && ownerPattern.test(owner) && repoPattern.test(name) && !/^\.+$/.test(name)
    && !/^(orgs|users|settings|topics|features|sponsors|collections|marketplace|login|search|notifications|explore|new)$/i.test(owner);
}
function validTag(tag) {
  return typeof tag === 'string' && !!tag && tag.length <= 240 && !forbidden.test(tag)
    && !/[\s?#%:*[\]~^]/u.test(tag) && tag.split('/').every(s=>s && s!=='.' && s!=='..');
}
function validFile(s) {
  return typeof s === 'string' && !!s && s.length <= 255 && !forbidden.test(s) &&
    !/[\/:*?"<>|%]/u.test(s) && !/[. ]$/u.test(s) && s === s.trim() && !/^\.+$/.test(s);
}
const safeURL = raw => {
  if (forbidden.test(raw) || /\s/.test(raw) || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(raw)) throw Error('project');
  const u = new URL(raw);
  if(u.origin !== 'https://github.com' || u.username || u.password) throw Error('project');
  return u;
};

function parseProject(input) {
  let text = input.trim();
  if (!text || text.length > 1600) throw Error('project');
  if (/^github\.com\//i.test(text)) text = 'https://' + text;
  if (!/^https:\/\//i.test(text)) {
    if (!/^[^/]+\/[^/]+\/?$/.test(text)) throw Error('project');
    text = 'https://github.com/' + text;
  }
  const url = safeURL(text);
  const [owner,project,...rest] = url.pathname.slice(1).replace(/\/+$/, '').split('/');
  const repo = project?.replace(/\.git$/i,'');
  if (!validRepo(owner,repo)) throw Error('project');
  let tag = '';
  if(rest[0] === 'releases' && rest[1] && rest[1] !== 'latest') {
    if (!['tag','download','expanded_assets'].includes(rest[1])) throw Error('project');
    tag = decodeURIComponent(rest.slice(2,rest[1] === 'download' ? -1 : undefined).join('/'));
    if (!validTag(tag)) throw Error('project');
  }
  return {repo:owner + '/' + repo,tag};
}

function releaseLink({repo,tag}) {
  return 'https://github.com/' + repo + '/releases/' + (tag ? 'tag/' + encodeURIComponent(tag) : 'latest');
}

function assetLink({repo,tag},name) {
  if (!validFile(name) || !validTag(tag) || !validRepo(...repo.split('/')) || repo.split('/').length !== 2) throw Error('asset');
  return 'https://github.com/'+repo+'/releases/download/'+encodeURIComponent(tag)+'/'+encodeURIComponent(name);
}

// Compare decoded path components, not just the host or a URL prefix.
function parseAsset(raw) {
  try {
    if (typeof raw !== 'string' || !/^https:\/\/github\.com\//i.test(raw) || raw.length>2000) return null;
    const url=safeURL(raw);
    if (url.search || url.hash) return null;
    const parts=url.pathname.slice(1).split('/');
    if(parts.length<6 || parts[2]!=='releases' || parts[3]!=='download') return null;
    const repo=parts.slice(0,2).join('/');
    const tag=decodeURIComponent(parts.slice(4,-1).join('/'));
    const name=decodeURIComponent(parts.at(-1));
    if (!validRepo(parts[0],parts[1]) || !validTag(tag) || !validFile(name)) return null;
    return {repo,tag,name,url:url.href};
  } catch { return null; }
}

const sameRepo = (a,b) => a.toLowerCase() === b.toLowerCase();
function parseLinks(list,expected=null) {
  let project;
  const unique=new Map();
  for(const raw of list) {
    const link=parseAsset(raw);
    if(!link) continue;
    if(expected && (!sameRepo(link.repo,expected.repo) || (expected.tag && link.tag !== expected.tag))) throw Error('mixed');
    if(project && (!sameRepo(project.repo,link.repo) || project.tag !== link.tag)) throw Error('mixed');
    project={repo:link.repo,tag:link.tag};
    unique.set(link.name,{name:link.name,url:link.url});
    if(unique.size>1000) throw Error('limit');
  }
  if(!project) return null;
  return {...project,assets:[...unique.values()],source:'links'};
}

// Clipboard HTML is text only. Never insert it in a document or fetch its media.
function extractLinks(html) {
  const links=[];
  for(const m of html.matchAll(/\bhref\s*=\s*["']((?:https:\/\/github\.com)?\/[^"']{1,1500})["']/gi)) {
    const s=m[1].replace(/&amp;/gi,'&');
    if(s.startsWith('//')) continue;
    links.push(s.startsWith('/') ? 'https://github.com'+s : s);
  }
  return links;
}
function fromPaste(text,expected=null) {
  if(text.length>1500000) throw Error('limit');
  const urls=text.match(/https:\/\/github\.com\/[^\s<>"']+/gi)||[];
  const release=parseLinks(urls, expected);
  if(release) return release;
  const names=new Set();
  for (let s of text.split(/\r?\n/)) {
    s=s.trim().replace(/^[*•-]\s+/,'').replace(/\s+\d+(?:[.,]\d+)?\s*(?:[kmgt]i?)?b\b.*$/i,'').trim();
    if(validFile(s) && /\.(?:exe|msi|msix|msixbundle|appx|apk|aab|deb|rpm|appimage|dmg|pkg|zip|tgz|gz|xz|bz2|zst|7z|rar|sig|asc|sha\d+|blockmap|yml|json|txt|zsync|jar|vsix)$/i.test(s)) names.add(s);
    if(names.size>1000) throw Error('limit');
  }
  if(!names.size) throw Error('paste');
  // A plain name is not proof of a URL. Never create a download link here.
  return {repo:expected?.repo||'',tag:expected?.tag||'',source:'names',assets:[...names].map(name=>({name}))};
}

// src/network.mjs


async function request(url, signal, html=false) {
  const options={signal,credentials:'omit',referrerPolicy:'no-referrer',
    redirect:html?'follow':'error', cache:'no-store'};
  let response;
  try {response=await fetch(url,options);}
  catch(error){
    // A transient dropped connection to the public page gets one retry.
    // Never retry a GitHub error status or an aborted lookup.
    if(!html || signal.aborted || error.name!=='TypeError') throw error;
    await new Promise(resolve=>setTimeout(resolve,400));
    response=await fetch(url,options);
  }
  if(response.status===404) throw Error('missing');
  if(response.status===429 || (response.status===403 &&
      (response.headers.get('x-ratelimit-remaining')==='0' || response.headers.has('retry-after')))) throw Error('rate');
  if(response.status===403) throw Error('refused');
  if(!response.ok) throw Error('network');
  if(Number(response.headers.get('content-length'))>12000000) throw Error('limit');
  return response;
}
function fromAPI(project,data) {
  if(!validTag(data?.tag_name) || !Array.isArray(data.assets) || data.draft ||
    (project.tag && data.tag_name!==project.tag) || (!project.tag && data.prerelease)) throw Error('invalid');
  const tag=data.tag_name;
  const assets=new Map();
  let omitted=0;
  for (const a of data.assets) {
    const file=parseAsset(a?.browser_download_url);
    if(!file || !sameRepo(project.repo,file.repo) || tag!==file.tag || file.name!==a.name ||
      a.state!=='uploaded' || !Number.isSafeInteger(a.size) || a.size<=0) {
      omitted++; continue;
    }
    assets.set(a.name,{name:a.name,url:file.url,size:a.size});
  }
  if(!assets.size && omitted) throw Error('invalid');
  return {...project,tag,source:'api',assets:[...assets.values()],omitted,preview:!!data.prerelease};
}

async function apiRelease(project,signal) {
  const root='https://api.github.com/repos/'+project.repo+'/releases/';
  const suffix=project.tag ? 'tags/'+encodeURIComponent(project.tag) : 'latest';
  const r=await request(root+suffix,signal);
  const data=await r.json();
  if(Array.isArray(data?.assets) && data.assets.length>=100) {
    if(!Number.isSafeInteger(data.id)) throw Error('invalid');
    const all=[];
    for(let i=1;i<=11;i++){
      const page=await request(root+data.id+'/assets?per_page=100&page='+i,signal);
      const files=await page.json();
      if(!Array.isArray(files)) throw Error('invalid');
      all.push(...files);
      if(all.length>1000) throw Error('limit');
      if(files.length<100) break;
    }
    data.assets=all;
  }
  return fromAPI(project,data);
}

// Optional browser extension only. The HTML endpoint is not part of the REST
// contract. Only accept an exact GitHub tag and same-release download links.
async function pageRelease(project,signal) {
  let selected=project;
  if (!project.tag) {
    const page=await request(releaseLink(project),signal,true);
    selected=parseProject(page.url);
    if(!sameRepo(selected.repo,project.repo) || !selected.tag) throw Error('invalid');
    await page.body?.cancel();
  }
  const url='https://github.com/'+selected.repo+'/releases/expanded_assets/'+encodeURIComponent(selected.tag);
  const res=await request(url,signal,true);
  const final=parseProject(res.url);
  if(!sameRepo(final.repo,selected.repo)||final.tag!==selected.tag) throw Error('invalid');
  const data=parseLinks(extractLinks(await res.text()),selected);
  if(!data) throw Error('missing');
  return {...data,source:'page'};
}

async function lookup(project,signal,extension=false) {
  // Re-validate at the network boundary, including calls from extension tabs.
  const parsed=parseProject(project.repo);
  if(!sameRepo(parsed.repo,project.repo) || (project.tag && !validTag(project.tag))) throw Error('project');
  try { return await apiRelease(project,signal); }
  catch (error) {
    if(!extension || signal.aborted || ['limit','invalid'].includes(error.message)) throw error;
    return pageRelease(project,signal);
  }
}

// src/select.mjs
// Deliberately deterministic. Never execute a file or infer safety from its name.
const extensions = [
  ['win', 'exe msi msix msixbundle appx'], ['mac','dmg pkg'],
  ['linux','deb rpm appimage'], ['android','apk']
];
const archiveExt = new Set(['zip','7z','tar.gz','tar.xz','tgz','tar.bz2','tar.zst']);
const oneOf = set => set.size>1 ? 'mixed' : [...set][0] || '';
const has = (s,re) => re.test(' '+s+' ');
function classify(name,repo='') {
  const n=name.toLowerCase();
  const ext=n.match(/\.(tar\.(?:gz|xz|bz2|zst)|[a-z0-9]+)$/)?.[1] || '';
  const base=n.slice(0,ext ? -ext.length-1 : undefined);
  const s=base.replace(/[^a-z0-9]+/g,' ').trim();
  const archive=archiveExt.has(ext);
  const general={name,ext,archive};
  if(/(\.(sig|asc|minisig|pem|crt|cer|gpg|sha\d+|sha\d+sum|md5|blockmap|zsync|p7s|json|ya?ml|txt|xml|torrent|sbom|sha|checksum|digest|attestation))$/i.test(n)
    ||has(s,/ (?:checksum[s]?|sha\d+sums?|signatures?|shasums?|hashes|sbom|attestations?|manifest) /)) return {...general,skip:'metadata'};
  if(has(s,/ (?:source[s]?|src|sourcecode|debuginfo|dbgsym|dbsym|debug|pdbs?|dsym[s]?|symbols?|sdk|headers?|groupPolicyObjectFiles|dev|docs?|documentation|examples?|locales?|languagepack|libraries|libs?) /i)
    || /^(?:pdb|ddeb|lib|dll|h|map|patch)$/.test(ext)) return {...general,skip:'developer'};
  if(has(s,/ (?:uninstaller?|uninstall|updates?|updater|delta|patch|hotfix|crashpad|webview|helper|plugin[s]?|drivers?|service|server|cli|cmd|headless|console|daemon|tools|ffmpeg|portableapps|adb|pluginpack|symbols|addons?|nightly|preview|alpha\d*|beta\d*|rc\d*|canary|experimental|test[s]?|unsigned|bootstrapper) /)
    || /(?:uninstall(?:er)?|updater|websetup|patcher|cli|crashreporter)$/.test(s)) return {...general,skip:'extra'};

  const systems=new Set();
  for(const [os,exts] of extensions) if(exts.split(' ').includes(ext)) systems.add(os);
  // The official Windows project omits "win" from its portable releases.
  // Never apply this convention to other repositories or bare pasted names.
  if(repo.toLowerCase()==='notepad-plus-plus/notepad-plus-plus' &&
      /^npp\.\d+(?:\.\d+)*\.portable\.(?:minimalist\.)?(?:x64|arm64)\.(?:zip|7z)$/.test(n)) systems.add('win');
  if(has(s,/ (?:windows(?:7|10|11|32|64)?|win(?:dows)?(?:32|64|x64|x86|arm64)?|mingw\w*|msvc|w64) /)) systems.add('win');
  if(has(s,/ (?:darwin|macosx?|mac|osx|macintosh|mac64) /)) systems.add('mac');
  if(has(s,/ (?:linux(?:32|64)?|ubuntu|debian|fedora|centos|rhel|alpine|appimage) /)) systems.add('linux');
  if(has(s,/ (?:android|android64) /)) systems.add('android');
  if(has(s,/ (?:ios|ipados|iphone|freebsd|openbsd|netbsd|solaris|wasm|haiku|chromeos|tvos) /)) systems.add('other');
  const os=oneOf(systems);
  if(!archive && !extensions.some(([,exts])=>exts.split(' ').includes(ext))) return {...general,os,skip:'format'};
  if(!os || os==='mixed' || os==='other') return {...general,os,skip:'platform'};

  const cpu = new Set();
  const split=s.replace(/\bx86 64\b/g,'x64').replace(/\barm 64\b/g,'arm64').replace(/\bamd 64\b/g,'amd64');
  if(has(split,/ (?:amd64|x64|x8664|x86x64|win64|winx64|linux64|windows64|mac64) /) ||
    (os==='mac' && has(split,/ intel /))) cpu.add('x64');
  if(has(split,/ (?:arm64(?:v8a?|e)?|aarch64|winarm64|armv8a?) /) ||
    (os==='mac' && has(split,/ (?:apple(?! darwin)|silicon|m[1-9]) /))) cpu.add('arm64');
  if(has(split,/ (?:ia32|x86|i[3-6]86|winx86|windows32|32bit|linux32) /)) cpu.add('x86');
  if(has(split,/ (?:armhf|arm32\w*|armv[5-7]\w*|armeabi|armel|arm|riscv\w*|loong\w*|ia64|s390\w*|mips\w*|ppc\w*|powerpc\w*) /)) cpu.add('other');
  if(!cpu.size && has(split,/ (?:universal2?|anycpu|noarch|fat|all) /)) cpu.add('all');
  const arch=oneOf(cpu);
  const portable=archive || has(s,/ (?:portable|standalone|noinstall|no setup) /) || ext==='appimage';
  const installer=!portable && (ext!=='exe' || /(?:setup|installer)(?:\d+)?(?: |$)/.test(s));
  const variant=has(s,/ (?:cuda\w*|vulkan|gpu|rocm\w*|avx\w*|sse\w*|minimal(?:ist)?|lite|legacy|musl|nocuda|qt[56]|enterprise|net\d+|web|online|servercore|special) /);
  const distro=ext==='deb'||ext==='rpm';
  const userSetup=/usersetup|user setup|per user/.test(s);
  const kind=portable?'portable':installer?'installer':'program';
  return {...general,os,arch,kind,variant,distro,userSetup};
}

function choose(assets,device,preference='auto',repo='') {
  const rows=assets.map(asset=>{
    const f={...asset,...classify(asset.name,repo)};
    if(f.skip) return f;
    if(!device.os || f.os!==device.os) return {...f,skip:'system'};
    if(f.arch==='mixed'||f.arch==='other'||(f.arch&&f.arch!=='all'&&device.arch&&f.arch!==device.arch)) return {...f,skip:'cpu'};
    if(f.variant) return {...f,skip:'variant'};
    if((preference==='portable'&&f.kind!=='portable') ||
      (preference==='installer'&& f.kind!=='installer') ||
      (['deb','rpm','appimage'].includes(preference) && f.ext!==preference)) return {...f,skip:'type'};
    if(f.distro && f.ext!==preference) return {...f,skip:'distro'};
    if(!f.arch || (!device.arch && f.arch!=='all')) return {...f,skip:'uncertain'};
    const rank={exe:55,msi:47,msix:45,msixbundle:45,appx:42,pkg:53,dmg:56,
      deb:56,rpm:56,appimage:54,apk:55,zip:31,'7z':21,'tar.gz':28,tgz:28,'tar.xz':25};
    const score=(rank[f.ext]??18)+(f.arch===device.arch?3:0)
        +(f.userSetup?5:0)+(f.kind==='installer'?18:0)-(f.ext==='exe'&&f.kind==='program'?11:0);
    return {...f,score};
  });
  const matches=rows.filter(r=>!r.skip).sort((a,b)=>b.score-a.score);
  const tie=matches.length>1 && matches[0].score===matches[1].score;
  const best=tie?null:(matches[0]||null);
  return {best,rows,matches,tie};
}

function detectDevice(platform, ua, hints={}) {
  const info=String(platform||ua).toLowerCase();
  let os='';
  if (/iphone|ipad|ipod|cros|chrome os/i.test(platform+' '+ua)) return {os:'',arch:''};
  if(info.includes('android') || /android/i.test(ua)) os='android';
  else if(info.includes('win') && !info.includes('darwin')) os='win';
  else if(/mac|darwin/.test(info)) os='mac';
  else if(/linux/.test(info)) os='linux';
  const a=String(hints.architecture||'').toLowerCase();
  const bits=String(hints.bitness||'');
  let arch='';
  if(a==='arm' && bits==='64') arch='arm64';
  else if(a==='x86' && (bits==='64'||hints.wow64)) arch='x64';
  else if(a==='x86' && bits==='32') arch='x86';
  else if(!a && /arm64|aarch64/i.test(ua)) arch='arm64';
  else if(!a && os==='linux' && /x86_64|amd64/i.test(ua)) arch='x64';
  // A reduced "Win64; x64" or "Intel Mac" UA can also be sent by an ARM device.
  return {os,arch:os?arch:''};
}

// ui/app.mjs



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

// ui/start.mjs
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
  }
  updateSwitch(en);
  document.title=T('PickRelease · GitHub 下载助手','PickRelease · GitHub download assistant');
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
for (const language of ['en','zh']) {
  $(language).onclick=()=>{
    en=language==='en';
    rememberLanguage(en?'en':'zh-CN');
    translate();
  };
}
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
