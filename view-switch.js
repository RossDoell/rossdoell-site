// Featured / All work menu bar: slides the underline across, slides the
// current content out, then changes page. It leaves a short-lived note in
// sessionStorage so the next page knows to slide its content in (the inline
// script in each page's <head> reads it before first paint).
(function(){
  var bar = document.querySelector('.view-switch');
  if(!bar) return;
  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  bar.querySelectorAll('a').forEach(function(a, i){
    a.addEventListener('click', function(e){
      if(a.getAttribute('aria-current') === 'page'){ e.preventDefault(); return; }
      if(reduced) return; // plain link
      e.preventDefault();
      try{ sessionStorage.setItem('rd-view-switch', String(Date.now())); }catch(err){}
      bar.setAttribute('data-active', i);
      root.classList.remove('vs-enter');
      root.classList.add('vs-exit');
      setTimeout(function(){ location.href = a.href; }, 320);
    });
  });

  // a page restored from the back/forward cache comes back mid-exit
  window.addEventListener('pageshow', function(e){
    if(!e.persisted) return;
    root.classList.remove('vs-exit', 'vs-enter');
    bar.setAttribute('data-active', root.dataset.view === 'all' ? 1 : 0);
  });
})();
