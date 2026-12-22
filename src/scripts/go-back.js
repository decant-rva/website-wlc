// Go Back returns to the page the visitor came from on this site. Arriving from somewhere else, or from
// a new tab, it follows its link to the page one level up.
document.querySelectorAll('.gobk').forEach((a) => a.addEventListener('click', (e) => {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  let same = false;
  try { same = new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
  if (!same || history.length < 2) return;
  e.preventDefault();
  history.back();
}));
