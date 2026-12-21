import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {choose,classify,detectDevice} from '../src/select.mjs';
const fixtures=JSON.parse(readFileSync(new URL('../src/examples.json',import.meta.url),'utf8'));
const pick=(names,os='win',arch='x64',pref='auto',repo='')=>choose(names.map(name=>({name})),{os,arch},pref,repo);
const winner=(...args)=>pick(...args).best?.name;
test('72 real GitHub asset names across five distinct releases',()=>{
  assert.equal(fixtures.flatMap(e=>e.names).length,72);
  const expected=['LocalSend-1.19.1-windows-x86-64.exe','npp.8.9.9.1.Installer.x64.exe',
    'PowerToysUserSetup-0.102.3290.0-x64.exe','ShareX-22.5.0-setup-x64.exe','OBS-Studio-33.0.3-Windows-x64-Installer.exe'];
  fixtures.forEach((ex,i)=>assert.equal(winner(ex.names),expected[i]));
});
test('same release, different CPU or requested package',()=>{
  const n=fixtures[1].names;
  assert.equal(winner(n,'win','arm64'),'npp.8.9.9.1.Installer.arm64.exe');
  assert.equal(winner(n,'win','arm64','portable',fixtures[1].repo),'npp.8.9.9.1.portable.arm64.zip');
  assert.equal(winner(n,'win','x64','portable',fixtures[1].repo),'npp.8.9.9.1.portable.x64.zip');
  assert.equal(winner(n,'win','x64','portable','other/repo'),undefined);
  assert.equal(winner(n,'win','x64','portable'),undefined);
  assert.equal(winner(n,'win','x86'),undefined);
  assert.equal(winner(fixtures[2].names,'win','x64','portable'),undefined);
});
test('OBS Intel and Apple variants and their symbols',()=>{
  const n=fixtures[4].names;
  assert.equal(winner(n,'mac','arm64'),'OBS-Studio-33.0.3-macOS-Apple.dmg');
  assert.equal(winner(n,'mac','x64'),'OBS-Studio-33.0.3-macOS-Intel.dmg');
  assert.equal(winner(n,'mac',''),undefined);
});
test('Linux package formats require a distro choice for DEB/RPM',()=>{
  const list=fixtures[0].names;
  assert.equal(winner(list,'linux','x64'),'LocalSend-1.19.1-linux-x86-64.AppImage');
  assert.equal(winner(list,'linux','arm64','deb'),'LocalSend-1.19.1-linux-arm-64.deb');
  assert.equal(winner(list,'linux','x64','rpm'),'LocalSend-1.19.1-linux-x86-64.rpm');
  assert.equal(winner(['x-amd64.deb'],'linux','x64'),undefined);
});
test('Android ARM and x64, CLI ignored',()=>{
  const names=fixtures[0].names;
  assert.equal(winner(names,'android','arm64'),'LocalSend-1.19.1-android-arm64v8.apk');
  assert.equal(winner(names,'android','x64'),'LocalSend-1.19.1-android-x64.apk');
  assert.equal(winner(names,'win','arm64'),'LocalSend-1.19.1-windows-arm-64.zip');
});
test('signatures, update data, source bundles and development files are not apps',()=>{
  const junk=['src-win-x64.zip','source-code-win-x64.zip','x-win-x64.exe.sig','x-x64-setup.exe.sha512','x-win-x64-blockmap.yml',
    'x-win-x64-pdbs.zip','x64-installer.exe.blockmap','debug-win-x64.zip','x64-setup-debug.exe','x64-uninstaller.exe',
    'x64-server.exe','x64-cli.exe','linux-x64.exe','app-win-x64-helper.exe','app-updater-x64.exe','app-x64-nightly.exe',
    'app-x64-sources.zip','app-x64-beta1.exe','x-win-x64-delta.zip','uninstall-x64.exe','x-win-x64-sbom.zip','windows-x64-SDK.zip'];
  assert.equal(pick(junk).matches.length,0);
});
test('Darwin is not Windows; Android is not Linux',()=>{
  assert.equal(winner(['darwin-amd64.zip']),undefined);
  assert.equal(winner(['viewer-x86_64-apple-darwin.zip'],'mac','x64'),'viewer-x86_64-apple-darwin.zip');
  assert.equal(winner(['viewer-x86_64-apple-darwin.zip'],'mac','arm64'),undefined);
  assert.equal(winner(['android-x64.apk'],'linux'),undefined);
  assert.equal(winner(['generic-x64.zip']),undefined);
  assert.equal(winner(['darwin-universal.dmg'],'mac',''),'darwin-universal.dmg');
});
test('unknown, conflicting or other CPU cannot win',()=>{
  for (const name of ['app-setup.exe','app-win32.exe','app-arm32.exe','app-arm64-x64.exe','app-riscv64.exe','app-arm.exe','app-x86.exe','app-win-x64-cuda12.exe']){
    assert.equal(winner([name]),undefined,name);
  }
  assert.equal(winner(['x64-setup.exe'],'win',''),undefined);
  assert.equal(winner(['app-universal.apk'],'android',''),'app-universal.apk');
});
test('architecture aliases and Electron platform labels',()=>{
  for(const a of ['amd64','x86_64','x86-64','x64','win32-x64']) assert.equal(classify('foo-'+a+'.exe').arch,'x64');
  for(const a of ['arm-64','arm64','aarch64']) assert.equal(classify('foo-'+a+'.exe').arch,'arm64');
});
test('ties produce a shortlist, not an arbitrary winner',()=>{
  const r=pick(['editor-x64.exe','viewer-x64.exe']);
  assert.equal(r.tie,true);assert.equal(r.best,null);assert.equal(r.matches.length,2);
});
test('client hints take precedence, reduced browser UA is not sufficient',()=>{
  assert.deepEqual(detectDevice('Windows','Win64; x64',{architecture:'arm',bitness:'64'}),{os:'win',arch:'arm64'});
  assert.deepEqual(detectDevice('Win32','Win64; x64',{}),{os:'win',arch:''});
  assert.deepEqual(detectDevice('MacIntel','Intel Mac OS X',{}),{os:'mac',arch:''});
  assert.equal(detectDevice('Windows','',{architecture:'x86',bitness:'32',wow64:true}).arch,'x64');
  assert.equal(detectDevice('Linux','android').os,'android');
  assert.equal(detectDevice('iPad','Macintosh').os,'');
});
