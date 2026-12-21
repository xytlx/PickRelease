// Only accept GitHub repository identifiers. Never treat a pasted URL as a
// network destination. Requests are constructed from parsed components.
const forbidden = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff\\]/u;
const ownerPattern = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
const repoPattern = /^[a-z0-9_.-]{1,100}$/i;
function validRepo(owner, name) {
  return !!owner && !!name && ownerPattern.test(owner) && repoPattern.test(name) && !/^\.+$/.test(name)
    && !/^(orgs|users|settings|topics|features|sponsors|collections|marketplace|login|search|notifications|explore|new)$/i.test(owner);
}
export function validTag(tag) {
  return typeof tag === 'string' && !!tag && tag.length <= 240 && !forbidden.test(tag)
    && !/[\s?#%:*[\]~^]/u.test(tag) && tag.split('/').every(s=>s && s!=='.' && s!=='..');
}
export function validFile(s) {
  return typeof s === 'string' && !!s && s.length <= 255 && !forbidden.test(s) &&
    !/[\/:*?"<>|%]/u.test(s) && !/[. ]$/u.test(s) && s === s.trim() && !/^\.+$/.test(s);
}
const safeURL = raw => {
  if (forbidden.test(raw) || /\s/.test(raw) || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(raw)) throw Error('project');
  const u = new URL(raw);
  if(u.origin !== 'https://github.com' || u.username || u.password) throw Error('project');
  return u;
};

export function parseProject(input) {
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

export function releaseLink({repo,tag}) {
  return 'https://github.com/' + repo + '/releases/' + (tag ? 'tag/' + encodeURIComponent(tag) : 'latest');
}

export function assetLink({repo,tag},name) {
  if (!validFile(name) || !validTag(tag) || !validRepo(...repo.split('/')) || repo.split('/').length !== 2) throw Error('asset');
  return 'https://github.com/'+repo+'/releases/download/'+encodeURIComponent(tag)+'/'+encodeURIComponent(name);
}

// Compare decoded path components, not just the host or a URL prefix.
export function parseAsset(raw) {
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

export const sameRepo = (a,b) => a.toLowerCase() === b.toLowerCase();
export function parseLinks(list,expected=null) {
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
export function extractLinks(html) {
  const links=[];
  for(const m of html.matchAll(/\bhref\s*=\s*["']((?:https:\/\/github\.com)?\/[^"']{1,1500})["']/gi)) {
    const s=m[1].replace(/&amp;/gi,'&');
    if(s.startsWith('//')) continue;
    links.push(s.startsWith('/') ? 'https://github.com'+s : s);
  }
  return links;
}
export function fromPaste(text,expected=null) {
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
