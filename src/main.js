import { initTimer } from './timer.js';
import { signIn, signOutUser, onAuthChange } from './auth.js';
import { submitScore, subscribeGlobalBoard, fetchMyBest, fetchMyRuns, deleteScore, checkIsAdmin } from './scores.js';
import { fetchProfile, saveProfile, resolveDisplayName } from './profile.js';
import { confirmDelete } from './confirmDelete.js';

function isEligible(dur, full, reps) {
  return dur === full && reps > 0;
}

let currentUser = null;
let currentProfile = { useGoogleName: true, customName: '' };
let unsubscribeBoard = null;

const timer = initTimer({
  isEligible,
  submitScore: (run) => {
    if (!currentUser) return Promise.reject(new Error('not signed in'));
    const name = resolveDisplayName(currentUser, currentProfile);
    return submitScore(currentUser, name, run);
  },
});

timer.onDelete((id) => deleteScore(id));

const signinEl = document.getElementById('signin');
const menuwrap = document.getElementById('menuwrap');
const accmenu = document.getElementById('accmenu');
const ovAccount = document.getElementById('ov-account');
const ovSettings = document.getElementById('ov-settings');
const ovMyRuns = document.getElementById('ov-myruns');
const accUseGoogle = document.getElementById('acc-usegoogle');
const accName = document.getElementById('acc-name');
const accErr = document.getElementById('acc-err');
const accSave = document.getElementById('acc-save');
const mrBody = document.getElementById('mr-body');
const mrSortDate = document.getElementById('mr-sort-date');
const mrSortReps = document.getElementById('mr-sort-reps');

let myRuns = [];
let mrSortKey = 'date';
let mrSortDir = { date: 'desc', reps: 'desc' };

function openSheet(el) { el.classList.add('open'); }
function closeSheet(el) { el.classList.remove('open'); }
function closeMenu() { accmenu.classList.remove('open'); }

function renderSignIn() {
  const existing = signinEl.querySelector('button.signbtn');
  if (existing) existing.remove();

  const btn = document.createElement('button');
  btn.className = 'signbtn mini';

  if (currentUser) {
    if (currentUser.photoURL) {
      const img = document.createElement('img');
      img.className = 'avatar';
      img.src = currentUser.photoURL;
      img.alt = currentUser.displayName || 'Signed in';
      btn.className = 'signbtn';
      btn.style.cssText = 'border:none;background:transparent;padding:0';
      btn.appendChild(img);
    } else {
      btn.textContent = resolveDisplayName(currentUser, currentProfile).slice(0, 1).toUpperCase() || '?';
    }
    btn.title = resolveDisplayName(currentUser, currentProfile);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      accmenu.classList.toggle('open');
    });
  } else {
    btn.textContent = 'Sign in';
    btn.addEventListener('click', () => {
      signIn().catch((e) => {
        console.error('Sign-in failed', e);
      });
    });
  }

  signinEl.insertBefore(btn, menuwrap);
}

function openAccountPanel() {
  accUseGoogle.checked = currentProfile.useGoogleName;
  accName.value = currentProfile.useGoogleName
    ? (currentUser.displayName || '')
    : currentProfile.customName;
  accName.disabled = currentProfile.useGoogleName;
  accErr.textContent = '';
  openSheet(ovAccount);
}

accUseGoogle.addEventListener('change', () => {
  accName.disabled = accUseGoogle.checked;
  if (accUseGoogle.checked) accName.value = currentUser.displayName || '';
});

accSave.addEventListener('click', async () => {
  const useGoogleName = accUseGoogle.checked;
  const customName = accName.value.trim();
  if (!useGoogleName && !customName) {
    accErr.textContent = 'Enter a name, or check "Use my Google name".';
    return;
  }
  accSave.disabled = true;
  try {
    await saveProfile(currentUser.uid, { useGoogleName, customName });
    currentProfile = { useGoogleName, customName };
    renderSignIn();
    closeSheet(ovAccount);
  } catch (e) {
    accErr.textContent = 'Could not save. Try again.';
  }
  accSave.disabled = false;
});

function renderMyRuns() {
  if (!myRuns.length) {
    mrBody.innerHTML = '<p class="empty">Finish a 20 minute run to see it here.</p>';
    return;
  }
  const dir = mrSortDir[mrSortKey] === 'asc' ? 1 : -1;
  const sorted = myRuns.slice().sort((a, b) => (a[mrSortKey] - b[mrSortKey]) * dir);

  let h = '<table><tr><th>Rounds</th><th>Date</th><th class="r"></th></tr>';
  sorted.forEach((run) => {
    const badge = !run.official && run.elapsedMs
      ? ' <span class="date">' + timer.clk(run.elapsedMs) + '</span>'
      : '';
    h += '<tr><td class="reps">' + run.reps + badge + '</td>' +
         '<td class="date">' + timer.day(run.date) + '</td>' +
         '<td class="r">' +
           '<button class="mini" data-mr-run="' + run.id + '">Splits</button> ' +
           '<button class="delbtn" data-mr-del="' + run.id + '" title="Delete" aria-label="Delete">✕</button>' +
         '</td></tr>';
  });
  h += '</table>';
  mrBody.innerHTML = h;
}

function setSort(key) {
  if (mrSortKey === key) {
    mrSortDir[key] = mrSortDir[key] === 'asc' ? 'desc' : 'asc';
  } else {
    mrSortKey = key;
  }
  mrSortDate.className = 'grow mini' + (mrSortKey === 'date' ? ' on' : '');
  mrSortReps.className = 'grow mini' + (mrSortKey === 'reps' ? ' on' : '');
  const arrow = mrSortDir[mrSortKey] === 'asc' ? ' ↑' : ' ↓';
  mrSortDate.textContent = 'Date' + (mrSortKey === 'date' ? arrow : '');
  mrSortReps.textContent = 'Rounds' + (mrSortKey === 'reps' ? arrow : '');
  renderMyRuns();
}

mrSortDate.addEventListener('click', () => setSort('date'));
mrSortReps.addEventListener('click', () => setSort('reps'));

mrBody.addEventListener('click', async (e) => {
  const del = e.target.closest('button[data-mr-del]');
  if (del) {
    const id = del.getAttribute('data-mr-del');
    const ok = await confirmDelete();
    if (!ok) return;
    del.disabled = true;
    try {
      await deleteScore(id);
      myRuns = myRuns.filter((r) => r.id !== id);
      renderMyRuns();
    } catch (err) {
      del.disabled = false;
    }
    return;
  }
  const runBtn = e.target.closest('button[data-mr-run]');
  if (runBtn) {
    const run = myRuns.find((r) => r.id === runBtn.getAttribute('data-mr-run'));
    if (run) {
      const total = !run.official && run.elapsedMs ? run.elapsedMs : timer.FULL;
      timer.showSplits(run.reps + ' rounds — ' + timer.day(run.date), run.splits, total);
    }
  }
});

async function openMyRuns() {
  mrBody.innerHTML = '<p class="empty">Loading…</p>';
  openSheet(ovMyRuns);
  try {
    myRuns = await fetchMyRuns(currentUser.uid);
  } catch (e) {
    myRuns = [];
  }
  setSort(mrSortKey);
}

accmenu.addEventListener('click', (e) => {
  const item = e.target.closest('button[data-action]');
  if (!item) return;
  closeMenu();
  const action = item.getAttribute('data-action');
  if (action === 'account') openAccountPanel();
  else if (action === 'myruns') openMyRuns();
  else if (action === 'settings') openSheet(ovSettings);
  else if (action === 'logout') signOutUser();
});

document.addEventListener('click', (e) => {
  if (!accmenu.contains(e.target) && e.target.closest('.signin') === null) closeMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu();
});

onAuthChange(async (user) => {
  currentUser = user;

  if (user) {
    const [best, admin, profile] = await Promise.all([
      fetchMyBest(user.uid),
      checkIsAdmin(user.uid),
      fetchProfile(user.uid),
    ]);
    currentProfile = profile;
    timer.setBest(best);
    timer.setUser(user, admin);
  } else {
    currentProfile = { useGoogleName: true, customName: '' };
    timer.setBest(null);
    timer.setUser(null, false);
  }

  renderSignIn();
  window.__cindyUser = user;
});

unsubscribeBoard = subscribeGlobalBoard((rows) => {
  timer.setGlobalBoard(rows);
});

window.addEventListener('unload', () => {
  if (unsubscribeBoard) unsubscribeBoard();
});
