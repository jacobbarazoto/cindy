import { confirmDelete } from './confirmDelete.js';

export function initTimer({ submitScore, isEligible }) {
  var FULL = 1200000;

  var dur = FULL, remain = FULL, endAt = null, raf = null, running = false;
  var everStarted = false;
  var reps = 0, splits = [], best = null, ghost = [], mode = 'pr';
  var globalBoard = [];
  var currentUser = null;
  var isAdminFlag = false;

  function evenSplits(n){ var a = []; for (var i=1;i<=n;i++) a.push(Math.round(FULL*i/n)); return a; }
  function hollandSplits(){
    var n = 27, w = [], sum = 0, i;
    for (i=0;i<n;i++){ var x = 0.84 + 0.34*(i/(n-1)); if (i >= n-3) x -= 0.12; w.push(x); sum += x; }
    var out = [], acc = 0;
    for (i=0;i<n;i++){ acc += w[i]/sum*FULL; out.push(Math.round(acc)); }
    out[n-1] = FULL;
    return out;
  }
  function ghostName(){ return mode === 'th' ? 'Holland' : mode === 'global' ? 'Global' : 'PR pace'; }

  var $ = function(id){ return document.getElementById(id); };
  var clock=$('clock'), mm=$('mm'), ss=$('ss'), go=$('go'), tre=$('tre'), err=$('err'), save=$('save');
  var sq=$('sq'), cnt=$('cnt'), track=$('track'), now=$('now'), gdot=$('gdot');
  var glabel=$('glabel'), gdelta=$('gdelta'), hint=$('hint'), pr=$('pr');

  function pad(v){ return v < 10 ? '0' + v : String(v); }
  function clk(ms){
    ms = Math.max(0, Math.floor(ms));
    return Math.floor(ms/60000) + ':' + pad(Math.floor((ms%60000)/1000)) + '.' + pad(Math.floor((ms%1000)/10));
  }
  function gap(ms){
    ms = Math.max(0, Math.floor(ms));
    var m = Math.floor(ms/60000), s = Math.floor((ms%60000)/1000), h = Math.floor((ms%1000)/10);
    return (m > 0 ? m + ':' + pad(s) : s) + '.' + pad(h);
  }
  function day(ts){
    var d = new Date(ts);
    return d.toLocaleDateString(undefined,{month:'short',day:'numeric'}) + ' · ' + d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  }
  function fromInputs(){
    var m = parseInt(mm.value,10), s = parseInt(ss.value,10);
    if (isNaN(m)) m = 0;
    if (isNaN(s)) s = 0;
    return (m*60 + s)*1000;
  }

  function globalTop(){
    return globalBoard.length ? globalBoard[0] : null;
  }
  function refreshGhostSource(){
    ghost = [];
    if (mode === 'th') ghost = hollandSplits();
    else if (mode === 'global'){
      var top = globalTop();
      if (top) ghost = (top.splits && top.splits.length === top.reps) ? top.splits.slice() : evenSplits(top.reps);
    } else if (best) {
      ghost = (best.splits && best.splits.length === best.reps) ? best.splits.slice() : evenSplits(best.reps);
    }
    drawGhost();
  }
  function setBest(newBest){
    best = newBest;
    pr.textContent = best ? 'pr ' + best.reps + ' rounds' : 'no pr yet';
    refreshGhostSource();
  }
  function updateGlobalModeAvailability(){
    var top = globalTop();
    var isSelf = !!(top && currentUser && top.uid === currentUser.uid);
    var btn = $('m-global');
    btn.disabled = !top || isSelf;
    btn.title = isSelf ? "You're already #1 — nothing to chase" : (!top ? 'No global scores yet' : '');
    if (btn.disabled && mode === 'global') setMode('pr');
  }
  function setMode(m){
    mode = m;
    $('m-pr').className = 'grow mini' + (m === 'pr' ? ' on' : '');
    $('m-global').className = 'grow mini' + (m === 'global' ? ' on' : '');
    $('m-th').className = 'grow mini' + (m === 'th' ? ' on' : '');
    refreshGhostSource();
  }

  function ghostActive(){ return dur === FULL && ghost.length > 0; }

  function drawGhost(){
    var old = track.querySelectorAll('.tick,.mine');
    for (var i=0;i<old.length;i++) old[i].remove();
    if (!ghostActive()){
      gdot.style.display='none'; now.style.display='none';
      var name = ghostName();
      var hasSource = mode === 'th' || (mode === 'global' ? !!globalTop() : !!best);
      glabel.textContent = dur === FULL
        ? (hasSource ? name + ' ready' : name + ' — finish a run to set one')
        : name + ' runs on 20 min only';
      gdelta.textContent = '—'; gdelta.className = 'delta even';
      return;
    }
    gdot.style.display=''; now.style.display='';
    var f;
    for (var j=0;j<ghost.length;j++){
      f = Math.min(1, ghost[j]/FULL);
      var t = document.createElement('div');
      t.className='tick'; t.style.left = (f*100) + '%';
      track.appendChild(t);
    }
    for (var k=0;k<splits.length;k++){
      f = Math.min(1, splits[k]/FULL);
      var m = document.createElement('div');
      m.className='mine'; m.style.left = (f*100) + '%';
      track.appendChild(m);
    }
    tickGhost();
  }

  function ghostRepsAt(el){
    var c = 0;
    for (var i=0;i<ghost.length;i++) if (ghost[i] <= el) c++;
    return c;
  }

  function tickGhost(){
    if (!ghostActive()) return;
    var el = dur - remain;
    var f = Math.max(0, Math.min(1, el/FULL));
    now.style.left = (f*100) + '%';
    gdot.style.left = (f*100) + '%';
    var g = ghostRepsAt(el);
    glabel.textContent = ghostName() + ' ' + g + ' · you ' + reps;
    var d = reps - g;
    gdelta.textContent = d > 0 ? '+' + d + ' ahead' : (d < 0 ? d + ' behind' : 'level');
    gdelta.className = 'delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : 'even');
  }

  function syncBanner(){
    var b = $('banner');
    b.style.display = dur === FULL ? 'none' : 'block';
  }
  function show(){ clock.textContent = clk(remain); tickGhost(); }

  function updateSaveButton(){
    save.style.display = (!running && everStarted && reps > 0) ? '' : 'none';
  }

  function stop(){
    running = false;
    if (raf){ cancelAnimationFrame(raf); raf = null; }
    go.textContent = 'Start';
    mm.disabled = false; ss.disabled = false;
    updateSaveButton();
  }

  function frame(){
    remain = endAt - Date.now();
    if (remain <= 0){
      remain = 0; show(); stop();
      clock.className = 'clock done';
      finish();
      return;
    }
    show();
    raf = requestAnimationFrame(frame);
  }

  async function submitRun(official, elapsedMs, successText){
    if (!currentUser){
      hint.textContent = 'Time. ' + reps + ' rounds — sign in to put it on the board.';
      return;
    }
    try{
      var payload = { reps: reps, splits: splits.slice(), official: official };
      if (!official) payload.elapsedMs = elapsedMs;
      await submitScore(payload);
      hint.textContent = successText;
    }catch(e){
      hint.textContent = 'Time. ' + reps + ' rounds — couldn\'t sync (offline?). Try again from Scores.';
    }
  }

  async function finish(){
    if (!isEligible(dur, FULL, reps)){
      hint.textContent = dur !== FULL ? 'Time. Scores are recorded on 20 min runs only.' : 'Time. No rounds logged.';
      return;
    }
    everStarted = false;
    updateSaveButton();
    await submitRun(true, 0, 'Time. ' + reps + ' rounds — synced to the board.');
  }

  async function saveNow(){
    if (reps === 0) return;
    var elapsedMs = dur - remain;
    save.disabled = true;
    everStarted = false;
    updateSaveButton();
    await submitRun(false, elapsedMs, 'Saved ' + reps + ' rounds — this run won\'t count for the global board.');
    save.disabled = false;
  }
  save.addEventListener('click', saveNow);

  go.addEventListener('click', function(){
    if (running){ remain = endAt - Date.now(); stop(); show(); return; }
    if (remain <= 0){ dur = fromInputs(); remain = dur; }
    if (remain <= 0){ err.textContent = 'Set a time above 0 first'; return; }
    syncBanner();
    err.textContent = '';
    clock.className = 'clock run';
    endAt = Date.now() + remain;
    running = true;
    everStarted = true;
    updateSaveButton();
    go.textContent = 'Stop';
    mm.disabled = true; ss.disabled = true;
    hint.textContent = dur === FULL ? 'Tap the square each round.' : 'Practice run — scores record on 20 min only.';
    raf = requestAnimationFrame(frame);
  });

  tre.addEventListener('click', function(){
    stop();
    err.textContent = '';
    clock.className = 'clock run';
    dur = fromInputs(); remain = dur;
    reps = 0; splits = []; everStarted = false;
    cnt.textContent = '0';
    hint.textContent = 'Tap the square each round. Splits record while the clock runs.';
    syncBanner(); show(); drawGhost(); updateSaveButton();
  });

  function onEdit(){
    err.textContent = '';
    if (!running){
      dur = fromInputs(); remain = dur;
      clock.className = 'clock run';
      syncBanner(); show(); drawGhost();
    }
  }
  mm.addEventListener('input', onEdit);
  ss.addEventListener('input', onEdit);

  sq.addEventListener('click', function(){
    reps++;
    cnt.textContent = String(reps);
    splits.push(dur - remain);
    sq.style.transform = 'scale(.985)';
    setTimeout(function(){ sq.style.transform = 'scale(1)'; }, 90);
    drawGhost();
  });

  function splitRows(list, total){
    if (!list || !list.length) return '<p class="empty">No splits logged for this run.</p>';
    var h = '<table><tr><th>#</th><th>Clock</th><th class="r">Split</th></tr>';
    for (var i=0;i<list.length;i++){
      var prev = i ? list[i-1] : 0;
      h += '<tr><td class="rank">' + (i+1) + '</td><td>' + clk(Math.max(0,total - list[i])) + ' left</td><td class="r">' + gap(list[i]-prev) + '</td></tr>';
    }
    return h + '</table>';
  }

  function open(el){ el.classList.add('open'); }
  function close(el){ el.classList.remove('open'); }
  document.addEventListener('click', function(e){
    if (e.target.hasAttribute && e.target.hasAttribute('data-close')) close(e.target.closest('.overlay'));
    if (e.target.classList && e.target.classList.contains('overlay')) close(e.target);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape'){
      document.querySelectorAll('.overlay.open').forEach(close);
    }
  });

  $('bsplits').addEventListener('click', function(){
    $('sp-title').textContent = 'Splits — current run';
    $('sp-body').innerHTML = splitRows(splits, dur);
    open($('ov-splits'));
  });

  function canDelete(row){
    return !!currentUser && (row.uid === currentUser.uid || isAdminFlag);
  }

  function renderBoard(){
    var h;
    if (!globalBoard.length) h = '<p class="empty">Be the first to put up a score.</p>';
    else {
      h = '<table><tr><th>#</th><th>Rounds</th><th>Who</th><th>Date</th><th class="r"></th></tr>';
      for (var i=0;i<globalBoard.length;i++){
        var row = globalBoard[i];
        h += '<tr><td class="rank">' + (i+1) + '</td><td class="reps">' + row.reps + '</td>' +
             '<td>' + (row.displayName || '') + '</td>' +
             '<td class="date">' + day(row.date) + '</td>' +
             '<td class="r">' +
               '<button class="mini" data-run="' + i + '">Splits</button>' +
               (canDelete(row) ? '<button class="delbtn" data-del="' + row.id + '" title="Delete" aria-label="Delete">✕</button>' : '') +
             '</td></tr>';
      }
      h += '</table>';
    }
    $('bd-body').innerHTML = h;
  }

  $('bboard').addEventListener('click', function(){
    renderBoard();
    open($('ov-board'));
  });

  $('bd-body').addEventListener('click', function(e){
    var del = e.target.closest('button[data-del]');
    if (del){
      var id = del.getAttribute('data-del');
      confirmDelete().then(function(ok){
        if (!ok) return;
        del.disabled = true;
        Promise.resolve(deleteHandler && deleteHandler(id)).catch(function(){ del.disabled = false; });
      });
      return;
    }
    var b = e.target.closest('button[data-run]');
    if (!b) return;
    var run = globalBoard[parseInt(b.getAttribute('data-run'),10)];
    $('sp-title').textContent = run.reps + ' rounds — ' + day(run.date);
    $('sp-body').innerHTML = splitRows(run.splits, FULL);
    close($('ov-board'));
    open($('ov-splits'));
  });

  $('m-pr').addEventListener('click', function(){ setMode('pr'); });
  $('m-global').addEventListener('click', function(){ if (!$('m-global').disabled) setMode('global'); });
  $('m-th').addEventListener('click', function(){ setMode('th'); });

  syncBanner();
  show();
  updateSaveButton();
  updateGlobalModeAvailability();

  var deleteHandler = null;

  return {
    setBest: setBest,
    setUser: function(user, adminFlag){
      currentUser = user;
      isAdminFlag = !!adminFlag;
      updateGlobalModeAvailability();
      var boardOpen = $('ov-board').classList.contains('open');
      if (boardOpen) renderBoard();
    },
    setGlobalBoard: function(rows){
      globalBoard = rows;
      updateGlobalModeAvailability();
      if (mode === 'global') refreshGhostSource();
      var boardOpen = $('ov-board').classList.contains('open');
      if (boardOpen) renderBoard();
    },
    onDelete: function(fn){ deleteHandler = fn; },
    day: day,
    clk: clk,
    showSplits: function(title, list, total){
      $('sp-title').textContent = title;
      $('sp-body').innerHTML = splitRows(list, total);
      open($('ov-splits'));
    },
    FULL: FULL,
  };
}
