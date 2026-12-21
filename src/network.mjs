import { parseProject, parseAsset, sameRepo, validTag, releaseLink, extractLinks, parseLinks } from './project.mjs';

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
export function fromAPI(project,data) {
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

export async function apiRelease(project,signal) {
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
export async function pageRelease(project,signal) {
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

export async function lookup(project,signal,extension=false) {
  // Re-validate at the network boundary, including calls from extension tabs.
  const parsed=parseProject(project.repo);
  if(!sameRepo(parsed.repo,project.repo) || (project.tag && !validTag(project.tag))) throw Error('project');
  try { return await apiRelease(project,signal); }
  catch (error) {
    if(!extension || signal.aborted || ['limit','invalid'].includes(error.message)) throw error;
    return pageRelease(project,signal);
  }
}
