const ov = document.getElementById('ov-confirm-del');
const cancelBtn = document.getElementById('cd-cancel');
const confirmBtn = document.getElementById('cd-confirm');

let pendingResolve = null;

function settle(result) {
  ov.classList.remove('open');
  const resolve = pendingResolve;
  pendingResolve = null;
  if (resolve) resolve(result);
}

cancelBtn.addEventListener('click', () => settle(false));
confirmBtn.addEventListener('click', () => settle(true));
ov.addEventListener('click', (e) => { if (e.target === ov) settle(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pendingResolve) settle(false);
});

export function confirmDelete() {
  ov.classList.add('open');
  return new Promise((resolve) => { pendingResolve = resolve; });
}
