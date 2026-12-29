'use strict';
// Standalone keyboard navigation. No entered values, browser history or storage.
function installControlFinder(){
  const keys = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[contenteditable=true],[tabindex],[role=button]';
  let dlg;
  function open(){
    if(dlg || document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])'))return;
    const zh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const previous = document.activeElement;
    const items=[];
    for(const el of document.querySelectorAll(keys)){
      if(el.tabIndex<0 || el.matches(':disabled,[aria-disabled=true]') || el.closest('[hidden],[inert],[aria-hidden=true]') || !el.getClientRects().length || getComputedStyle(el).visibility!=='visible')continue;
      const label = el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.title ||
        el.getAttribute('placeholder') || (el.matches('button,a,summary,[role=button]') ? el.textContent : '') || el.name || el.id;
      if(!label)continue;
      const text=label.trim().replace(/\s+/g,' ').slice(0,112);
      if(text)items.push({el,text});
    }
    dlg=document.createElement('dialog');
    dlg.setAttribute('data-lx-find','');
    const heading=zh?'查找操作':'Find a control';
    dlg.setAttribute('aria-label',heading);
    function child(type,text,parent=dlg){
      const e=document.createElement(type);
      if(text)e.textContent=text;
      parent.append(e);return e;
    }
    child('strong',heading);
    const close=child('button',zh?'关闭':'Close');
    close.type='button';
    close.addEventListener('click',dismiss);
    const input=child('input');
    input.setAttribute('aria-label',heading);
    input.autocomplete='off'; input.spellcheck=false;
    input.placeholder=zh?'输入按钮或输入框名称':'Search buttons and fields';
    const info=child('small');
    info.setAttribute('role','status');
    const list=child('div');
    const hint=child('small',zh?'回车只移动焦点，Esc 返回。':'Enter moves focus only. Esc returns.');
    const box=dlg;
    for(const type of ['click','input','change','keyup'])box.addEventListener(type,e=>e.stopPropagation());
    function dismiss(){
      if(!box.open)return;
      box.close();box.remove();dlg=null;
      if(previous?.isConnected)previous.focus({preventScroll:true});
    }
    function go(el){
      if(!el?.isConnected)return;
      dismiss();
      el.focus({preventScroll:true});
      el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    }
    function render(){
      list.replaceChildren();
      const terms=input.value.toLowerCase().split(/\s+/).filter(Boolean);
      const matches=items.filter(row=>terms.every(t=>row.text.toLowerCase().includes(t)));
      info.textContent=matches.length?(zh?matches.length+' 个匹配项':matches.length+' matches'):(zh?'没有匹配项，试试更短的词。':'No match. Try a shorter term.');
      for(const row of matches){
        const b=child('button',row.text,list);
        b.type='button';b.setAttribute('data-target','');
        b.addEventListener('click',()=>go(row.el));
      }
    }
    input.addEventListener('input',render);
    box.addEventListener('keydown',event=>{
      if(event.isComposing)return;
      event.stopPropagation();
      if(event.key==='Escape'){event.preventDefault();dismiss();return;}
      if(event.key==='Enter'&&event.target===input){event.preventDefault();list.firstElementChild?.click();return;}
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault();
        const down=event.key==='ArrowDown';
        const next=event.target===input?(down?list.firstElementChild:list.lastElementChild):(down?event.target.nextElementSibling:event.target.previousElementSibling);
        (next?.matches('button[data-target]')?next:input).focus();
      }
    },true);
    box.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
    box.addEventListener('close',()=>{if(dlg===box){box.remove();dlg=null;}},{once:true});
    document.body.append(box);render();box.showModal();input.focus();
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.repeat && !e.isComposing && (e.code==='Slash'||e.key==='/')){
      e.preventDefault();e.stopImmediatePropagation();open();
    }
  },true);
}
const style=`
:where(a,button,input,select,textarea,summary,[tabindex],[contenteditable]):focus-visible{
 outline:3px solid #2256ca!important;outline-offset:2px!important;box-shadow:0 0 0 3px #fff,0 0 0 6px #fff!important
}
@media(prefers-reduced-motion:reduce){
 *,*::after,*::before{scroll-behavior:auto!important;transition-duration:0s!important;animation-duration:.01ms!important;animation-iteration-count:1!important}
}
dialog[data-lx-find][open]{display:block!important;position:fixed!important;inset:0!important;margin:auto!important;width:min(440px,90vw)!important;height:fit-content!important;max-height:88vh!important;box-sizing:border-box!important;padding:22px!important;border:1px solid #aac4ee!important;border-radius:18px!important;background:#fff!important;color:#142849!important;box-shadow:0 18px 68px #09163240!important;text-align:left!important;font:16px/1.5 system-ui,sans-serif!important;overflow:auto!important}
dialog[data-lx-find]::backdrop{background:#07172b80!important}
dialog[data-lx-find] strong{font-size:19px;color:#142849!important}
dialog[data-lx-find] :is(input,button,small,div){position:static!important;max-width:none!important;min-width:0!important;box-sizing:border-box!important;letter-spacing:normal!important;text-transform:none!important;font:15px/1.4 system-ui,sans-serif!important;text-align:left!important;color:#142849!important}
dialog[data-lx-find] input,dialog[data-lx-find] button{height:auto!important;background:#f1f6fd!important;margin:0!important;padding:8px 12px!important;min-height:36px!important;border-radius:8px!important;border:1px solid transparent!important;white-space:normal!important;overflow-wrap:anywhere!important;cursor:pointer!important}
dialog[data-lx-find]>button{float:right!important;width:auto!important}
dialog[data-lx-find] input{display:block!important;width:100%!important;margin:18px 0 10px!important;border-color:#6982ad!important;background:#fff!important;cursor:text!important}
dialog[data-lx-find] input::placeholder{color:#4a6386!important}
dialog[data-lx-find] div{display:block!important;max-height:38vh!important;margin:6px -6px!important;padding:6px!important;overflow:auto!important}
dialog[data-lx-find] button[data-target]{display:block!important;width:100%!important;margin-bottom:6px!important}
dialog[data-lx-find] button:is(:hover,:focus-visible){background:#173f8a!important;color:#fff!important}
dialog[data-lx-find] small{display:block!important;font-size:13px!important;color:#455b7c!important}
@media(forced-colors:active){:focus-visible{outline-color:Highlight!important}}
`;
const code='('+installControlFinder.toString().replace(/\r\n/g,'\n')+')();';
const digest=t=>"'sha256-"+require('node:crypto').createHash('sha256').update(t.replace(/\r\n/g,'\n')).digest('base64')+"'";
function add(html) {
 if(html.includes('function installControlFinder('))return html;
 if(!html.includes('</body>'))throw Error('Standalone page needs a body');
 const extra='<style>'+style+'</style><script>'+code+'</script>';
 return html.replace(/<meta\b[^>]*Content-Security-Policy[^>]*>/gi,meta=>meta.replace(/(script|style)-src\s+[^;"]+/gi,(directive,kind)=>directive.includes("'sha256-")?directive+' '+digest(kind==='style'?style:code):directive))
  .replace(/<\/body>(?![\s\S]*<\/body>)/i,()=>extra+'\n</body>');
}
module.exports=add;
