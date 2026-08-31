import { initTimer } from './timer.js';
import { signIn, signOutUser, onAuthChange } from './auth.js';
import { submitScore, subscribeGlobalBoard, fetchMyBest, deleteScore, checkIsAdmin } from './scores.js';
import { fetchProfile, saveProfile, resolveDisplayName } from './profile.js';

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
const accUseGoogle = document.getElementById('acc-usegoogle');
const accName = document.getElementById('acc-name');
const accErr = document.getElementById('acc-err');
const accSave = document.getElementById('acc-save');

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

accmenu.addEventListener('click', (e) => {
  const item = e.target.closest('button[data-action]');
  if (!item) return;
  closeMenu();
  const action = item.getAttribute('data-action');
  if (action === 'account') openAccountPanel();
  else if (action === 'settings') openSheet(ovSettings);
  else if (action === 'logout') signOutUser();
});

document.addEventListener('click', (e) => {
  if (!accmenu.contains(e.target) && e.target.closest('.signin') === null) closeMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu();
});
document.querySelectorAll('#ov-account [data-close], #ov-settings [data-close]').forEach((btn) => {
  btn.addEventListener('click', (e) => closeSheet(e.target.closest('.overlay')));
});
[ovAccount, ovSettings].forEach((el) => {
  el.addEventListener('click', (e) => { if (e.target === el) closeSheet(el); });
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
});

unsubscribeBoard = subscribeGlobalBoard((rows) => {
  timer.setGlobalBoard(rows);
});

window.addEventListener('unload', () => {
  if (unsubscribeBoard) unsubscribeBoard();
});
