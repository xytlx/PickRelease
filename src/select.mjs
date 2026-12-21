// Deliberately deterministic. Never execute a file or infer safety from its name.
const extensions = [
  ['win', 'exe msi msix msixbundle appx'], ['mac','dmg pkg'],
  ['linux','deb rpm appimage'], ['android','apk']
];
const archiveExt = new Set(['zip','7z','tar.gz','tar.xz','tgz','tar.bz2','tar.zst']);
const oneOf = set => set.size>1 ? 'mixed' : [...set][0] || '';
const has = (s,re) => re.test(' '+s+' ');
export function classify(name,repo='') {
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

export function choose(assets,device,preference='auto',repo='') {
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

export function detectDevice(platform, ua, hints={}) {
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
