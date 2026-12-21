import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProject,parseAsset,assetLink,releaseLink,fromPaste,extractLinks,parseLinks} from '../src/project.mjs';
const repo='example/demo', p={repo,tag:'v1.0'}, base='https://github.com/'+repo;
const url=base+'/releases/download/v1.0/app-x64.exe';
test('supports short names, project URLs and release URLs',()=>{
  for(const s of [repo,base,base+'.git',base+'/releases/latest',base+'/tree/main?x=2#readme','github.com/'+repo])
    assert.deepEqual(parseProject(s),{repo,tag:''});
  assert.deepEqual(parseProject(url),p);
  assert.deepEqual(parseProject(base+'/releases/tag/v1.0?utm=xx'),p);
  assert.equal(releaseLink(p),base+'/releases/tag/v1.0');
});
test('unsupported hosts, spoofed authorities, malformed paths and credentials are rejected',()=>{
  for(const s of ['','foo','http://github.com/user/repo','https://github.com.example.org/a/b','https://github.com@invalid.example/a/b',
    'https://user:token@github.com/a/b','https://github.com/a/../x/y','https://github.com/a/b/releases/tag/%2E%2E',
    'https://github.com/user/b/releases/tag/%00','https://github.com/orgs/owner','a/b/c','javascript:alert(1)'])
    assert.throws(()=>parseProject(s),undefined,s);
});
test('preserves encoded slash inside tags and Unicode file names',()=>{
  const project={repo,tag:'build/v2.1'};
  const direct=assetLink(project,'示例-x64.exe');
  assert.equal(parseAsset(direct).name,'示例-x64.exe');
  assert.deepEqual(parseProject(direct),project);
});
test('direct URLs cannot contain query, fragment, other hosts, direction controls or path separators',()=>{
  for(const s of [url+'?x',url+'#go',url.replace('github.com','github.com.fake.org'),url.replace('app','a%2Fb'),
    url.replace('app','a%5Cb'),url.replace('app','%E2%80%AE'),url.replace('app','a%0Db'),'javascript:'+url])
    assert.equal(parseAsset(s),null,s);
});
test('clipboard HTML handled as text, exact release URL only',()=>{
  const html='<img src="x"><a href="javascript:alert(1)">test</a><a href="'+url+'">foo</a>';
  const result=parseLinks(extractLinks(html),p);
  assert.equal(result.assets.length,1);
  assert.equal(result.assets[0].url,url);
  assert.equal(parseLinks([url,url]).assets.length,1);
});
test('mixed tags or wrong repository require correction',()=>{
  assert.throws(()=>fromPaste(url+'\n'+url.replace('v1.0','v2')),/mixed/);
  assert.throws(()=>fromPaste(url,{repo:'other/app',tag:''}),/mixed/);
  assert.throws(()=>fromPaste(url,{repo,tag:'v2'}),/mixed/);
});
test('plain names can be matched offline but do not generate download links',()=>{
  const r=fromPaste('Assets 2\n app-win-x64.exe  100 MB\nsha256:123\n* app-arm64.exe\nSource code (zip)',p);
  assert.deepEqual(r.assets,[{name:'app-win-x64.exe'},{name:'app-arm64.exe'}]);
  assert.equal(r.source,'names');
  assert.throws(()=>fromPaste('not a filename'),/paste/);
  assert.throws(()=>fromPaste('x'.repeat(1500001)),/limit/);
});
