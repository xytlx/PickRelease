import test from 'node:test';
import assert from 'node:assert/strict';
import {lookup,fromAPI} from '../src/network.mjs';
import {assetLink} from '../src/project.mjs';
const needle={repo:'studio/editor',tag:''}, tagged={...needle,tag:'v2'};
const make=name=>({name,state:'uploaded',size:2048,browser_download_url:assetLink(tagged,name)});
const example={id:123,tag_name:'v2',assets:[make('editor-x64.exe')]};
const get=(p=needle,ext=false)=>lookup(p,new AbortController().signal,ext);
test('official endpoint for latest, no credentials and no download request',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async (url,opt)=>{
    assert.equal(url,'https://api.github.com/repos/studio/editor/releases/latest');
    assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'error');
    return Response.json(example);
  });
  const result=await get();
  assert.equal(mock.mock.callCount(),1);assert.equal(result.tag,'v2');assert.equal(result.assets.length,1);
  assert.equal(result.assets[0].url,example.assets[0].browser_download_url);
});
test('preserves pinned version, distinguishes pre-releases',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.endsWith('/releases/tags/v2'));
    return Response.json({...example,prerelease:true});
  });
  assert.ok((await get(tagged)).preview);
  assert.throws(()=>fromAPI(needle,{...example,prerelease:true}),/invalid/);
  assert.throws(()=>fromAPI(tagged,{...example,tag_name:'v1'}),/invalid/);
  assert.throws(()=>fromAPI(tagged,{...example,draft:true}),/invalid/);
});
test('unuploaded, foreign, zero-sized and wrong name assets cannot get a link',()=>{
  const asset=make('editor.exe');
  for(const bad of [{...asset,state:'starter'},{...asset,size:0},{...asset,name:'decoy.exe'},
    {...asset,browser_download_url:'https://thirdparty.invalid/file.exe'},
    {...asset,browser_download_url:asset.browser_download_url.replace('studio','wrong')},
    {...asset,browser_download_url:asset.browser_download_url.replace('v2','v3')}]){
    assert.throws(()=>fromAPI(needle,{...example,assets:[bad]}),/invalid/);
    assert.equal(fromAPI(needle,{...example,assets:[bad,asset]}).omitted,1);
  }
  assert.deepEqual(fromAPI(needle,{...example,assets:[]}).assets,[]);
});
test('asset pagination includes files past the first hundred',async t=>{
  const assets=Array.from({length:100},(_,i)=>make('file-'+i+'.txt'));
  const mock=t.mock.method(globalThis,'fetch',async url=>{
    if(url.endsWith('latest')) return Response.json({...example,assets});
    if(url.endsWith('123/assets?per_page=100&page=1')) return Response.json(assets);
    assert.ok(url.endsWith('123/assets?per_page=100&page=2'));
    return Response.json(example.assets);
  });
  const r=await get();assert.equal(r.assets.length,101);assert.equal(mock.mock.callCount(),3);
});
test('403, 429 and 404 become user-facing states without retry loops',async t=>{
  for(const [status,re] of [[403,/refused/],[429,/rate/],[404,/missing/],[500,/network/]]){
    const mock=t.mock.method(globalThis,'fetch',async()=>new Response('',{status}));
    await assert.rejects(get(),re);assert.equal(mock.mock.callCount(),1);mock.mock.restore();
  }
});
test('a rate-limited 403 is distinct from an unexplained refusal',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:403,headers:{'x-ratelimit-remaining':'0'}}));
  await assert.rejects(get(),/rate/);
});
test('optional extension only falls back to a same-repository public release listing',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async(url,opt)=>{
    assert.equal(opt.credentials,'omit');
    if(url.startsWith('https://api.'))return new Response('',{status:403});
    if(url.endsWith('/latest'))return {url:'https://github.com/studio/editor/releases/tag/v2',ok:true,headers:new Headers()};
    assert.equal(url,'https://github.com/studio/editor/releases/expanded_assets/v2');
    return {url,ok:true,headers:new Headers(),text:async()=>'<a href="/studio/editor/releases/download/v2/editor-x64.exe"></a>'};
  });
  const r=await get(needle,true);
  assert.equal(r.source,'page');assert.equal(r.assets.length,1);assert.equal(mock.mock.callCount(),3);
});
test('an aborted request never triggers an extension fallback',async t=>{
  const c=new AbortController();
  const mock=t.mock.method(globalThis,'fetch',async()=>{c.abort();throw Error('abort');});
  await assert.rejects(lookup(needle,c.signal,true),/abort/);
  assert.equal(mock.mock.callCount(),1);
});
