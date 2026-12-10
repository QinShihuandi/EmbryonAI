function syncLanguageLinks(){
  document.querySelectorAll('a[data-language]').forEach(link=>{
    const target=new URL(link.href);
    target.search=location.search;
    target.hash=location.hash;
    link.href=target.href;
  });
}
syncLanguageLinks();
document.addEventListener('demo:render',syncLanguageLinks);
addEventListener('hashchange',syncLanguageLinks);
addEventListener('popstate',syncLanguageLinks);
document.querySelectorAll('.language-switch').forEach(menu=>{
  menu.addEventListener('toggle',()=>{if(menu.open)syncLanguageLinks();});
  menu.addEventListener('focusout',event=>{if(event.relatedTarget&&!menu.contains(event.relatedTarget))menu.open=false;});
});
document.addEventListener('click',event=>{
  document.querySelectorAll('.language-switch[open]').forEach(menu=>{
    if(!menu.contains(event.target))menu.open=false;
  });
});
const topButton=document.querySelector('.back-to-top');
if(topButton){
  let queued=false;
  const update=()=>{topButton.hidden=scrollY<Math.max(600,innerHeight);queued=false;};
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});
  topButton.addEventListener('click',()=>{
    document.querySelector('.brand,main')?.focus({preventScroll:true});
    scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  update();
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')document.querySelectorAll('.language-switch[open]').forEach(menu=>{menu.open=false;menu.querySelector('summary').focus();});
});
