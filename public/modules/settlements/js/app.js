// Navigation between the Settlements module screens.
(() => {
  const PAGE = { Scheduled: 'detail-scheduled', Settled: 'detail-settled', 'On hold': 'detail-on-hold', Failed: 'detail-failed', Processing: 'detail-processing' };
  const go = (p) => { location.href = p + '.html'; };
  const mark = (el, fn) => {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => { e.preventDefault(); fn(e); });
  };
  const textOf = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  window.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    // sidebar: settlements (landmark) is the module home
    mark(app.querySelector('[data-name="icon-wrap/landmark"]'), () => go('index'));

    // overview + completed: table rows open the detail screen matching their status
    const irns = [...app.querySelectorAll('p')].filter((p) => /^PW2025/.test(textOf(p)));
    const statuses = [...app.querySelectorAll('[data-name="Col ONBOARDING"] p')].map(textOf).filter((s) => PAGE[s]);
    irns.forEach((irn, i) => {
      const page = PAGE[statuses[i]];
      if (!page) return;
      mark(irn, () => go(page));
    });
    [...app.querySelectorAll('[data-name="Col ONBOARDING"] p')].forEach((p) => PAGE[textOf(p)] && mark(p, () => go(PAGE[textOf(p)])));

    // "Back to Settlements"
    [...app.querySelectorAll('p')].filter((p) => textOf(p) === 'Back to Settlements')
      .forEach((p) => mark(p.parentElement, () => go('index')));

    // settlement-level actions on the detail screens
    const ui = window.SettlementsUI;
    const actions = {
      'Raise query': () => ui.show('query'),
      'Update bank account': () => ui.show('manage'),
      Manage: () => ui.show('manage'),
      Share: () => ui.toast('Link copied'),
      'Download statement': () => ui.toast('Statement download started'),
    };
    Object.assign(actions, {
      'Upload documents': () => ui.toast('Choose documents to upload'),
      Upload: () => ui.toast('Choose a document to upload'),
      'View details': () => go('detail-settled'),
    });
    [...app.querySelectorAll('p')].forEach((p) => {
      const fn = actions[textOf(p)];
      if (fn && ui) mark(p.closest('a, [data-name$="button"], [data-name="Manage button"]') || p.parentElement, fn);
    });
  });
})();
