(function(){
  document.body.classList.add('locked');

  /* ====== FECHA DEL EVENTO (EDITA AQUÍ) ====== */
  var EVENT = { year: 2027, month: 5, day: 11, hour: 15, minute: 30, tz: '-06:00' };
  var MESES = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
  var pad = function(n){ return String(n).padStart(2,'0'); };
  var target = Date.parse(EVENT.year+'-'+pad(EVENT.month)+'-'+pad(EVENT.day)+'T'+pad(EVENT.hour)+':'+pad(EVENT.minute)+':00'+EVENT.tz);

  /* ====== CALENDARIO DINÁMICO ====== */
  var calEl = document.getElementById('cal');
  if (calEl) {
    var first = new Date(Date.UTC(EVENT.year, EVENT.month-1, 1)).getUTCDay();
    var days  = new Date(Date.UTC(EVENT.year, EVENT.month, 0)).getUTCDate();
    var h = '<h3>'+MESES[EVENT.month-1]+' '+EVENT.year+'</h3><div class="g">';
    'DLMMJVS'.split('').forEach(function(l){ h += '<b>'+l+'</b>'; });
    for (var i=0;i<first;i++) h += '<span></span>';
    for (var d=1; d<=days; d++) h += '<span'+(d===EVENT.day?' class="day"':'')+'>'+d+'</span>';
    calEl.innerHTML = h + '</div>';
  }

  /* ====== CUENTA REGRESIVA ====== */
  var el = {d:cd('d'),h:cd('h'),m:cd('m'),s:cd('s')};
  function cd(k){ return document.getElementById('cd-'+k); }
  function tick(){
    var diff = Math.max(0, target - Date.now()), s = Math.floor(diff/1000);
    if(el.d) el.d.textContent = pad(Math.floor(s/86400));
    if(el.h) el.h.textContent = pad(Math.floor(s%86400/3600));
    if(el.m) el.m.textContent = pad(Math.floor(s%3600/60));
    if(el.s) el.s.textContent = pad(s%60);
  }
  tick(); setInterval(tick, 1000);

  /* ====== REPRODUCTOR DE MÚSICA (YOUTUBE API) ====== */
  var MUSIC_URL = 'https://youtu.be/P61FN0qUmE0';
  var BACKUP    = ['https://youtu.be/qSE7kUEDXrk'];

  var pp = document.getElementById('pp'), mbtn = document.getElementById('mbtn');
  var prog = document.getElementById('prog'), tcur = document.getElementById('tcur'), bar = document.getElementById('bar');
  var fmt = function(t){ t = Math.floor(t||0); return Math.floor(t/60)+':'+pad(t%60); };
  function ytId(u){ var m = String(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; }
  var ids = [MUSIC_URL].concat(BACKUP).map(ytId).filter(Boolean);
  var playing = false, wantPlay = false, yt = null, ytReady = false, idx = 0;

  function ui(){
    if(pp) pp.classList.toggle('paused', !playing);
    if(mbtn){
      mbtn.classList.toggle('muted', !playing);
      mbtn.classList.toggle('on', playing);
    }
  }
  function cur(){ try{ return ytReady ? yt.getCurrentTime() : 0; }catch(e){ return 0; } }
  function dur(){ try{ return ytReady ? yt.getDuration() : 0; }catch(e){ return 0; } }
  function play(){ wantPlay = true; if (ytReady){ try{ yt.playVideo(); }catch(e){} } }
  function pause(){ wantPlay = false; if (ytReady){ try{ yt.pauseVideo(); }catch(e){} } }
  function toggle(){ playing ? pause() : play(); }
  function seek(t){ try{ if (ytReady) yt.seekTo(t, true); }catch(e){} }

  if (ids.length){
    window.onYouTubeIframeAPIReady = function(){
      yt = new YT.Player('yt', {
        width:'220', height:'220', videoId:ids[0],
        playerVars:{ playsinline:1, controls:0, disablekb:1, rel:0, modestbranding:1, loop:1, playlist:ids[0] },
        events:{
          onReady:function(){ ytReady = true; if (wantPlay) yt.playVideo(); },
          onStateChange:function(e){
            playing = (e.data === 1 || e.data === 3); ui();
            if (e.data === 0 && wantPlay){ yt.seekTo(0); yt.playVideo(); }
          },
          onError:function(){
            if (idx < ids.length-1){ idx++; yt.loadVideoById(ids[idx]); }
            else { playing = false; wantPlay = false; ui(); }
          }
        }
      });
    };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; document.head.appendChild(s);
  }

  setInterval(function(){
    var d = dur(); if (!d || !isFinite(d)) return;
    if(prog) prog.style.width = (cur()/d*100)+'%';
    if(tcur) tcur.textContent = fmt(cur());
  }, 400);

  if(pp) pp.addEventListener('click', toggle);
  if(mbtn) mbtn.addEventListener('click', toggle);
  if(document.getElementById('prev')) document.getElementById('prev').addEventListener('click', function(){ seek(0); });
  if(document.getElementById('next')) document.getElementById('next').addEventListener('click', function(){ seek(Math.min((dur()||0)-1, cur()+15)); });
  if(bar) bar.addEventListener('click', function(e){
    var r = bar.getBoundingClientRect(), d = dur(); if (d) seek((e.clientX-r.left)/r.width*d);
  });

  var resume = false;
  document.addEventListener('visibilitychange', function(){
    if (document.hidden && playing){ pause(); resume = true; }
    else if (!document.hidden && resume){ resume = false; play(); }
  });

  /* ====== DESATAR LISTÓN Y ABRIR SOBRE ====== */
  var opened = false;
  function reveal(){
    var items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)){ items.forEach(function(n){ n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold:.08 });
    items.forEach(function(n){ io.observe(n); });
  }

  function openEnvelope(){
    if (opened) return;
    opened = true;
    play();
    ui();

    var cover = document.getElementById('cover');
    cover.classList.add('opening');

    setTimeout(function(){
      cover.classList.add('gone');
      document.body.classList.add('opened');
      document.body.classList.remove('locked');
      window.scrollTo(0, 0);
      setTimeout(reveal, 280);
    }, 780);
  }

  document.getElementById('open').addEventListener('click', openEnvelope);
  document.getElementById('ribbonSystem').addEventListener('click', openEnvelope);
  ui();
})();
