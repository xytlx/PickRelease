// Click only. No content scripts, browsing history, storage, or downloads API.
chrome.action.onClicked.addListener(tab=>{
  let target=chrome.runtime.getURL('index.html');
  try {
    const u=new URL(tab.url);
    if (u.origin==='https://github.com' && /^\/[^/]+\/[^/]+/.test(u.pathname)) {
      const path=u.pathname.split('/');
      // Pass only the project or tag. Never forward a query, fragment or issue title.
      const tag=path[3]==='releases' && path[4]==='tag';
      target+='#'+encodeURIComponent(u.origin+(tag?u.pathname:path.slice(0,3).join('/')));
    }
  } catch { /* On other origins the tab URL may be unavailable. */ }
  chrome.tabs.create({url:target});
});
