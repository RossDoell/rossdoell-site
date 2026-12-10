// Journal columns. The posts are written into the page as a plain list (so
// they show up without script, and for search engines); this deals them into
// columns that drift in opposite directions. Scrolling or swiping a column
// throws it with momentum, and it keeps drifting the way it was last thrown.
(function(){
  var list = document.getElementById('journal-list');
  var host = document.getElementById('journal-frames');
  if(!list || !host) return;
  // reduced motion keeps the still grid
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var posts = Array.prototype.map.call(list.children, function(li){ return li.innerHTML; });
  var SPEED = 24.2, MAXV = 3200;
  var wide = window.matchMedia('(min-width:1000px)');
  var mid = window.matchMedia('(min-width:600px)');

  // placeholder posts have no pages yet
  host.addEventListener('click', function(e){ var a = e.target.closest('a[data-placeholder]'); if(a) e.preventDefault(); });
  list.addEventListener('click', function(e){ var a = e.target.closest('a[data-placeholder]'); if(a) e.preventDefault(); });

  function clamp(x, lo, hi){ return Math.max(lo, Math.min(hi, x)); }

  function column(html, sign, start){
    var col = document.createElement('div');
    col.className = 'journal-col';
    // the list twice, so it loops; the copy is hidden from screen readers and
    // the keyboard but stays clickable, since it is on screen half the time
    col.innerHTML = '<div class="journal-track"><div class="journal-group">' + html +
      '</div><div class="journal-group" aria-hidden="true">' + html + '</div></div>';
    host.appendChild(col);
    Array.prototype.forEach.call(col.querySelectorAll('.journal-group[aria-hidden] a'), function(a){ a.tabIndex = -1; });

    var track = col.firstChild, group = track.firstChild;
    // positive velocity moves the posts up; sign is the drift direction
    var pos = start, v = sign * SPEED, held = false, last = performance.now();

    // only keyboard focus stops a column, so someone tabbing can read it
    col.addEventListener('focusin', function(){ if(col.querySelector(':focus-visible')) held = true; });
    col.addEventListener('focusout', function(){ held = false; });

    col.addEventListener('wheel', function(e){
      var d = e.deltaY;
      if(!d) return;
      e.preventDefault();
      if(e.deltaMode === 1) d *= 16; else if(e.deltaMode === 2) d *= col.clientHeight;
      v = clamp(v + d * 2.5, -MAXV, MAXV);
      sign = d > 0 ? 1 : -1;
    }, {passive:false});

    // a mouse press stops the column dead, so the post under the pointer is
    // still there when the button comes up and the click lands
    col.addEventListener('pointerdown', function(e){ if(e.pointerType !== 'touch' && e.button === 0){ held = true; v = 0; } });
    function release(e){ if(e.pointerType !== 'touch') held = false; }
    col.addEventListener('pointerup', release);
    col.addEventListener('pointercancel', release);
    col.addEventListener('pointerleave', release);

    // a touch stops the column too; it only becomes a swipe once the finger
    // has moved a few pixels, so a slightly shaky tap still opens the post
    var tp = 0, tt = 0, ty = 0, dragging = false;
    col.addEventListener('touchstart', function(e){ held = true; dragging = false; ty = tp = e.touches[0].clientY; tt = performance.now(); v = 0; }, {passive:true});
    col.addEventListener('touchmove', function(e){
      var p = e.touches[0].clientY, now = performance.now();
      if(!dragging){
        if(Math.abs(p - ty) < 10) return;
        dragging = true; tp = p; tt = now;
      }
      var d = tp - p;
      pos += d;
      v = clamp(v * .4 + d / Math.max(.008, (now - tt) / 1000) * .6, -MAXV, MAXV);
      tp = p; tt = now;
      e.preventDefault();
    }, {passive:false});
    col.addEventListener('touchend', function(){ if(Math.abs(v) > 40) sign = v > 0 ? 1 : -1; held = false; }, {passive:true});

    function tick(now){
      if(!col.isConnected) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var target = held ? 0 : sign * SPEED;
      // a fast throw glides out slowly; the cruise itself settles quickly
      v += (target - v) * Math.min(1, dt * (Math.abs(v) > SPEED * 2 ? 2.4 : 3.5));
      pos += v * dt;
      var size = group.offsetHeight;
      if(size){
        var m = ((pos % size) + size) % size;
        track.style.transform = 'translate3d(0,' + (-m) + 'px,0)';
        // photos trail a little behind fast movement
        col.style.setProperty('--lag', clamp(v * .012, -12, 12).toFixed(2) + 'px');
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function build(){
    // each column needs at least two posts to fill the screen without
    // repeating, so a short Journal gets fewer columns
    var n = Math.min(wide.matches ? 3 : mid.matches ? 2 : 1, Math.floor(posts.length / 2));
    host.innerHTML = '';
    if(n < 1){ list.hidden = false; host.hidden = true; return; }
    host.style.setProperty('--cols', n);
    for(var c = 0; c < n; c++){
      // neighbours run opposite ways and start a little staggered, so the
      // first row still reads newest first, left to right
      column(posts.filter(function(_, i){ return i % n === c; }).join(''), c % 2 ? -1 : 1, c * 80);
    }
    list.hidden = true; host.hidden = false;
  }

  build();
  [wide, mid].forEach(function(m){ if(m.addEventListener) m.addEventListener('change', build); });
})();
