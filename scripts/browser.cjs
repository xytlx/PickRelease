// Controlled browser tests. Real release fixtures, synthetic API responses.
// No installer is fetched and no user's default browser profile is used.
const {chromium}=require('playwright');
const {mkdir}=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'.qa');
const file=pathToFileURL(path.join(root,'PickRelease.html')).href;
const project='sample/paint';
const url='https://github.com/'+project;
const fake=(name,tag='v3')=>({name,size:6000000,state:'uploaded',browser_download_url:url+'/releases/download/'+tag+'/'+name});
async function check(channel) {
  const b=await chromium.launch({channel});
  try {
    const p=await b.newPage({viewport:{width:1366,height:920},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https:\/\//,async r=>{
      const dest=r.request().url();requests.push(dest);
      const headers={'Access-Control-Allow-Origin':'*'};
      if(dest.includes('/limit/')) return r.fulfill({status:403,headers:{...headers,'x-ratelimit-remaining':'0','Access-Control-Expose-Headers':'x-ratelimit-remaining'},body:'{}'});
      if(dest.includes('/blank/')) return r.fulfill({status:404,headers,body:'{}'});
      if(dest.includes('/slow/')) await new Promise(resolve=>setTimeout(resolve,500));
      return r.fulfill({headers,json:{tag_name:'v3',draft:false,prerelease:dest.includes('/tags/'),
        assets:['Paint-x64-Setup.exe','Paint-x64-Setup.exe.sig','Paint-arm64-Setup.exe','Paint-win-x64-portable.zip',
          'Paint-win-x64-source.zip','Paint-macos-arm64.dmg'].map(n=>fake(n))}});
    });
    const capture=async name=>{
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow');
      await p.screenshot({path:path.join(out,name+'.png'),fullPage:true});
    };
    await p.goto(file);
    await p.waitForFunction(()=>document.querySelector('#machine').textContent.includes('x64'));
    assert.deepEqual(requests,[]);
    await capture('home');
    for(const width of [768,1024,1440]){
      await p.setViewportSize({width,height:820});
      await p.emulateMedia({colorScheme:width===768?'dark':'light'});
      await capture('home-'+width);
    }
    await p.locator('.sample').nth(1).focus();await p.keyboard.press('Enter');
    assert.match(await p.innerText('.name'),/Installer.x64.exe/);
    await p.check('#portable');
    assert.match(await p.innerText('.name'),/portable.x64.zip/);
    await p.click('#edit'); await p.selectOption('#cpu','arm64');
    assert.match(await p.innerText('.name'),/portable.arm64.zip/);
    await p.click('#zh');assert.match(await p.innerText('#result'),/推荐这个文件/);
    await p.click('#en');assert.match(await p.innerText('#result'),/Recommended file/);
    await p.click('#zh');
    await p.setViewportSize({width:960,height:620});await capture('compact-result');
    await p.addStyleTag({content:'html{font-size:200%}'});
    await capture('large-result');
    assert.deepEqual(requests,[]);
    await p.setViewportSize({width:1300,height:900});await p.reload();
    await p.waitForFunction(()=>document.querySelector('#machine').textContent.includes('x64'));
    await p.fill('#repo','https://github.com.evil.invalid/owner/repo');await p.click('#search');
    assert.deepEqual(requests,[]);
    await p.fill('#repo',url);
    await p.press('#repo','Enter');await p.waitForSelector('.best');
    assert.equal(await p.innerText('.name'),'Paint-x64-Setup.exe');
    assert.equal(await p.getAttribute('.best a','href'),url+'/releases/download/v3/Paint-x64-Setup.exe');
    await p.click('#edit');await p.selectOption('#os','mac');
    assert.equal(await p.locator('.best a').count(),0);
    await p.selectOption('#cpu','arm64');
    assert.equal(await p.innerText('.name'),'Paint-macos-arm64.dmg');
    await p.click('#detect');await p.waitForSelector('#settings[hidden]',{state:'attached'});
    await p.fill('#repo',url+'/releases/tag/v3');await p.click('#search');await p.waitForSelector('.best');
    assert.match(await p.innerText('#result'),/预发布版/);
    await p.fill('#repo','slow/paint');await p.click('#search');await p.fill('#repo','limit/paint');
    await p.click('#search');await p.waitForSelector('#manual:not([hidden])');
    assert.match(await p.innerText('#message'),/暂时限制/);
    await p.waitForTimeout(600);
    assert.equal(await p.locator('.best a').count(),0);
    await p.fill('#repo','blank/paint');await p.click('#search');await p.waitForSelector('#manual:not([hidden])');
    assert.match(await p.innerText('#message'),/没有找到/);
    await p.fill('#repo','');await p.fill('#list','App-Setup-x64.exe\nApp-win-arm64.zip');
    await p.click('#analyze');
    assert.equal(await p.innerText('.name'),'App-Setup-x64.exe');
    assert.equal(await p.locator('#result a').count(),0);
    await p.click('#useList');
    await p.locator('#list').evaluate(el=>{
      const data=new DataTransfer();
      data.setData('text/html','<img src="https://external.invalid/a"><a href="https://github.com/foo/coffee/releases/download/v1/Coffee-x64.exe">C</a>');
      el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
    });
    await p.click('#analyze');
    assert.equal(await p.getAttribute('.best a','href'),'https://github.com/foo/coffee/releases/download/v1/Coffee-x64.exe');
    await p.fill('#repo','x');await p.locator('.sample').nth(2).click();
    await capture('example');
    assert.equal(await p.innerText('.name'),'PowerToysUserSetup-0.102.3290.0-x64.exe');
    assert.deepEqual(errors,[]);
    assert.ok(requests.every(s=>s.startsWith('https://api.github.com/repos/')));
    console.log(channel,'OK. No unexpected traffic.',requests.length,'simulated API queries.');
  }finally{await b.close();}
}
async function checkExtension(){
  const ext=path.join(root,'extension');
  const context=await chromium.launchPersistentContext('',{channel:'msedge',headless:true,
    args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:8000});
    const p=await context.newPage();
    p.setDefaultTimeout(6000);
    const requests=[];
    await p.route(/^https:\/\//,r=>{
      const u=r.request().url();requests.push(u);
      if(u.startsWith('https://api.github.com'))return r.fulfill({status:403,body:'{}'});
      if(u===url+'/releases/latest')return r.fulfill({status:302,headers:{location:url+'/releases/tag/v3'}});
      return r.fulfill({contentType:'text/html',body:'<a href="/sample/paint/releases/download/v3/Art-x64.exe">art</a>'});
    });
    await p.goto(worker.url().replace('worker.js','index.html')+'#'+encodeURIComponent(url+'/releases/tag/v3'));
    await p.waitForSelector('.best');
    assert.equal(await p.innerText('.name'),'Art-x64.exe');
    assert.equal(requests[1],url+'/releases/expanded_assets/v3');
    console.log('Edge extension loaded, scoped page fallback OK.');
  }finally{await context.close();}
}
(async()=>{
  await mkdir(out,{recursive:true});
  await check('chrome');await check('msedge');await checkExtension();
})().catch(e=>{console.error(e);process.exitCode=1;});
