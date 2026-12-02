// Overlays for the Settlements overview: manage accounts, add account, row menu,
// change primary / settlement account dialogs and raise-a-query.
(() => {
  const ICON = (n, c = '') => `<img alt="" src="assets/${n}.svg" class="${c}">`;
  const FONT = (w) => `font-['Figtree'] font-${w}`;

  const state = {
    accounts: [
      { bank: 'HDFC Bank', name: 'Noble Web Studio Pvt Ltd', no: '50100412349489', ifsc: 'HDFC0001234', status: 'Active', primary: true },
      { bank: 'ICICI Bank', name: 'Noble Web Studio Pvt Ltd', no: '000405123401', ifsc: 'ICIC0000004', status: 'Rejected' },
      { bank: 'Axis Bank', name: 'Noble Web Studio Pvt Ltd', no: '917020045577', ifsc: 'UTIB0000123', status: 'Active' },
      { bank: 'Kotak Mahindra Bank', name: 'Noble Web Studio Pvt Ltd', no: '7411893302', ifsc: 'KKBK0000761', status: 'Inactive' },
    ],
    adding: false, verified: false,
    form: { no: '', confirm: '', ifsc: '', holder: '' },
  };
  const BANKS = { HDFC: 'HDFC Bank · Koramangala, Bengaluru', ICIC: 'ICICI Bank · Indiranagar, Bengaluru', UTIB: 'Axis Bank · MG Road, Bengaluru', KKBK: 'Kotak Mahindra Bank · Whitefield, Bengaluru', SBIN: 'State Bank of India · Residency Road, Bengaluru' };
  const DOT = { Active: 'm-966ec', Rejected: 'm-e43eb', Pending: 'm-a3c34', Inactive: 'm-6bea3' };
  const ifscOk = (v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v);

  // ---- shared pieces ------------------------------------------------------
  const btn = (label, cls, attrs = '') =>
    `<button type="button" ${attrs} class="h-[40px] rounded-[20px] px-[24px] text-[14px] leading-[16px] ${FONT('semibold')} whitespace-nowrap ${cls}">${label}</button>`;
  const ghost = 'bg-white border border-[#d9d9e8] text-[#25253c]';
  const dark = 'bg-[#231f45] text-white';
  const closeBtn = (attr = 'data-close') =>
    `<button type="button" ${attr} aria-label="Close" class="flex items-center justify-center size-[32px] rounded-[16px] shrink-0 hover:bg-[#f4f4f4]">${ICON('m-16aab', 'size-[16px]')}</button>`;
  const header = (title, sub) => `
    <div class="flex items-start justify-between w-full">
      <div class="flex flex-col gap-[4px]">
        <h2 class="m-0 text-[18px] leading-[22px] ${FONT('semibold')} text-[#25253c]">${title}</h2>
        <p class="m-0 text-[12px] leading-[14px] text-[#606078]">${sub}</p>
      </div>${closeBtn()}
    </div>`;
  const label = (t, req) => `<div class="flex gap-[2px] text-[12px] leading-[14px] ${FONT('medium')} text-[#25253c]"><span>${t}</span>${req ? '<span class="text-[#e5484d]">*</span>' : ''}</div>`;

  // ---- dialogs ------------------------------------------------------------
  const alertDialog = ({ tint, icon, title, body, no, yes, yesCls, yesAttr }) => `
    <div role="alertdialog" aria-modal="true" class="w-[440px] bg-white rounded-[24px] p-[18px] flex flex-col gap-[16px] items-center shadow-[0_12px_16px_rgba(37,37,60,0.18)]">
      <div class="flex justify-end w-full"><button type="button" data-close aria-label="Close">${ICON('m-16aab', 'size-[16px]')}</button></div>
      <div class="flex flex-col gap-[12px] items-center w-full">
        <div class="size-[48px] rounded-[24px] flex items-center justify-center ${tint}">${icon}</div>
        <h2 class="m-0 text-[18px] leading-[22px] ${FONT('semibold')} text-[#25253c]">${title}</h2>
        <p class="m-0 text-[12px] leading-[14px] text-[#606078] text-center max-w-[360px]">${body}</p>
      </div>
      ${dialogExtra || ''}
      <div class="flex gap-[10px] w-full">
        ${btn(no, ghost + ' flex-1', 'data-close')}
        ${btn(yes, yesCls + ' flex-1', yesAttr)}
      </div>
    </div>`;
  let dialogExtra = '';

  const LOGO = { HDFC: 'm-fa30d', ICIC: 'm-1fc41', UTIB: 'm-axis' };
  const logo = (a) => {
    const k = a.ifsc.slice(0, 4);
    if (k === 'ICIC') return `<div class="relative size-[16px] shrink-0 overflow-clip"><img alt="" src="assets/m-1fc41.svg" class="absolute block max-w-none inset-y-0 inset-x-[3.83%] w-[92.34%] h-full"></div>`;
    if (k === 'UTIB') return `<div class="relative size-[16px] shrink-0 overflow-clip"><img alt="" src="assets/m-84751.svg" class="absolute block max-w-none inset-x-0 inset-y-[7.06%] w-full h-[85.88%]"></div>`;
    return ICON(LOGO[k] || 'm-afde9', 'size-[16px] shrink-0');
  };
  const nextPrimary = () => state.accounts.findIndex((a) => a.status === 'Active' && !a.primary);

  // "Change settlement account?" — current primary -> account about to become primary
  const changePrimary = (idx) => {
    const cur = state.accounts.find((a) => a.primary);
    const next = state.accounts[idx];
    // design shows the Axis account as ••4021
    const tail = (a) => (a.ifsc.startsWith('UTIB') ? '4021' : a.no.slice(-4));
    const opt = (a, sub, on) => `
      <div class="flex-1 min-w-0 rounded-[16px] p-[12px] border-[0.5px] ${on ? 'bg-[#efecff] border-[#533cd2]' : 'bg-[#f4f4f4] border-[#eaeaf3]'}">
        <div class="flex flex-col gap-[4px]">
          <div class="flex gap-[4px] items-start">${logo(a)}<p class="m-0 text-[14px] leading-[16px] ${FONT('semibold')} text-[#25253c] whitespace-nowrap">${a.bank} ••${tail(a)}</p></div>
          <p class="m-0 text-[12px] leading-[14px] text-[#606078] whitespace-nowrap">${sub}</p>
        </div></div>`;
    dialogExtra = `<div class="flex items-center gap-[8px] w-full">
      ${opt(cur, 'Current primary', false)}${ICON('m-292e0', 'size-[20px] shrink-0')}${opt(next, 'Verified · set as new primary', true)}</div>`;
    const html = alertDialog({
      tint: 'bg-[#fef3dc]', icon: ICON('m-afde9', 'size-[22px]'),
      title: 'Change settlement account?',
      body: 'Payouts pause for 24 hours as we verify your account with<br>a ₹1 test credit. Settlements begin after verification.',
      no: 'No', yes: 'Yes', yesCls: dark, yesAttr: `data-action="confirm-primary" data-idx="${idx}"`,
    });
    dialogExtra = '';
    return html;
  };

  const raiseQuery = () => `
    <div role="dialog" aria-modal="true" class="w-[440px] bg-white rounded-[24px] p-[18px] flex flex-col gap-[20px] shadow-[0_16px_48px_rgba(36,31,69,0.18)]">
      ${header('Raise a query', 'Settlement UTR 407813414008 · ₹8,30,450.75')}
      <div class="flex flex-col gap-[6px]">
        <label class="text-[12px] leading-[14px] ${FONT('semibold')} text-[#25253c]" for="q-type">Issue type</label>
        <select id="q-type" class="h-[40px] px-[12px] rounded-[12px] border border-[#d9d9e8] bg-white text-[14px] text-[#25253c]">
          <option>Amount mismatch</option><option>Settlement delayed</option><option>Wrong bank account</option><option>Other</option>
        </select>
      </div>
      <div class="flex flex-col gap-[6px]">
        <label class="text-[12px] leading-[14px] ${FONT('semibold')} text-[#25253c]" for="q-desc">Describe the issue</label>
        <textarea id="q-desc" maxlength="50" placeholder="What does your business sell?" class="h-[104px] p-[10px_12px] rounded-[12px] border border-[#d9d9e8] text-[14px] leading-[16px] text-[#25253c] placeholder:text-[#8b8ba3] resize-none"></textarea>
        <p id="q-count" class="m-0 text-[10px] leading-[12px] text-[#8b8ba3] text-right">0/50 characters</p>
      </div>
      <div class="flex gap-[12px] justify-end">${btn('Cancel', ghost, 'data-close')}${btn('Submit query', dark, 'data-action="submit-query"')}</div>
    </div>`;

  // ---- manage accounts ----------------------------------------------------
  const cell = (inner, last) => `<div class="h-[44px] px-[16px] flex items-center ${last ? '' : 'border-b-[0.5px] border-[#d9d9e8]'} text-[12px] leading-[14px] ${FONT('medium')} text-[#25253c] whitespace-nowrap">${inner}</div>`;
  const head = (t, i, n) => `<div class="h-[30px] px-[16px] flex items-center bg-[#eee] text-[10px] leading-[12px] ${FONT('semibold')} text-[#25253c] ${i === 0 ? 'rounded-l-[16px]' : ''} ${i === n - 1 ? 'rounded-r-[16px]' : ''}">${t}</div>`;
  const GRID = 'grid-template-columns:1.1fr 1.3fr 142px 1fr 1fr 81px';

  const table = () => {
    const cols = ['BANK', 'NAME', 'ACCOUNT NO.', 'IFSC', 'STATUS', 'ACTION'];
    const rows = state.accounts.map((a, i) => {
      const last = i === state.accounts.length - 1;
      const chip = a.primary ? `<span class="h-[22px] px-[10px] rounded-[12px] border-[0.5px] border-[#2f1a99] bg-[#efecff] text-[#2f1a99] inline-flex items-center ${FONT('semibold')}">Primary</span>` : '';
      const status = `<span class="inline-flex items-center gap-[6px]">${ICON(DOT[a.status], 'size-[8px]')}${a.status}${a.status === 'Rejected' ? ICON('m-6be30', 'size-[14px]') : ''}</span>`;
      const act = `<button type="button" data-row-menu="${i}" aria-label="Row actions" class="size-[16px] flex items-center justify-center">${ICON('m-c76f5', 'size-[16px] rotate-90')}</button>`;
      return [cell(`<span class="flex items-center gap-[6px]">${a.bank} ${chip}</span>`, last), cell(a.name, last), cell(a.no, last), cell(a.ifsc, last), cell(status, last), cell(act, last)].join('');
    }).join('');
    return `<div class="grid w-full" style="${GRID}">${cols.map((c, i) => head(c, i, cols.length)).join('')}${rows}</div>`;
  };

  const input = (id, val, ph, { err, readonly } = {}) =>
    `<input id="${id}" value="${val}" placeholder="${ph}" ${readonly ? 'readonly' : ''} autocomplete="off"
      class="h-[44px] w-full px-[14px] rounded-[16px] bg-white border ${err ? 'border-[#e5484d]' : 'border-[#d9d9e8]'} text-[12px] text-[#25253c] outline-none focus:border-[#533cd2]">`;

  const addForm = () => {
    const f = state.form;
    const mismatch = f.confirm && f.no !== f.confirm;
    const bank = ifscOk(f.ifsc) ? (BANKS[f.ifsc.slice(0, 4)] || 'Bank detected') : '';
    const ready = f.no && f.no === f.confirm && ifscOk(f.ifsc);
    const second = state.verified
      ? `<div class="flex flex-col gap-[6px] flex-1 min-w-0">${label('Holder Name')}
          <div class="relative">${input('f-holder', f.holder, 'Account holder name')}<span class="absolute right-[14px] top-[14px]">${ICON('m-a6cb5', 'size-[16px]')}</span></div></div>`
      : `<div class="flex-1"></div>`;
    return `<div class="bg-[#eee] rounded-[24px] p-[16px] flex flex-col gap-[12px]">
      <p class="m-0 text-[14px] leading-[16px] ${FONT('bold')} text-[#25253c]">New Account</p>
      <div class="flex gap-[12px]">
        <div class="flex flex-col gap-[6px] flex-1 min-w-0">${label('Account No', true)}${input('f-no', f.no, 'Enter account number')}</div>
        <div class="flex flex-col gap-[6px] flex-1 min-w-0">${label('Confirm Account No', true)}${input('f-confirm', f.confirm, 'Re-enter account number', { err: mismatch })}
          ${mismatch ? `<p class="m-0 flex items-center gap-[4px] text-[10px] leading-[12px] text-[#e5484d]">${ICON('m-6be30', 'size-[12px]')}Account numbers do not match</p>` : ''}</div>
      </div>
      <div class="flex gap-[12px]">
        <div class="flex flex-col gap-[6px] flex-1 min-w-0">${label('IFSC Code', true)}${input('f-ifsc', f.ifsc, 'e.g. HDFC0001234')}
          ${bank ? `<p class="m-0 flex items-center gap-[6px] text-[12px] leading-[14px] ${FONT('semibold')} text-[#0b5d32]">${ICON('m-ebea8', 'size-[16px]')}${bank}</p>` : ''}</div>
        ${second}
      </div>
      <div class="flex gap-[12px] justify-end">
        ${btn('Cancel', ghost + ' !px-[32px]', 'data-action="cancel-add"')}
        ${state.verified
          ? btn('Save', dark, `data-action="save-account" ${f.holder.trim() ? '' : 'disabled'}`)
          : btn('Verify', ready ? dark : 'bg-[#8b8ba3] text-white cursor-not-allowed', `data-action="verify" ${ready ? '' : 'disabled'}`)}
      </div></div>`;
  };

  const manage = () => `
    <div role="dialog" aria-modal="true" class="relative w-[1000px] max-w-[calc(100vw-32px)] bg-white rounded-[24px] p-[18px] flex flex-col gap-[16px] shadow-[0_16px_48px_rgba(36,31,69,0.18)]">
      ${header('Settlement accounts', 'All collections are credited to your primary account. Only active accounts can be set as primary.')}
      ${table()}
      ${state.adding ? addForm() : `<div class="flex justify-center"><button type="button" data-action="add-account" class="h-[40px] px-[20px] rounded-[20px] bg-[#efecff] text-[#533cd2] flex items-center gap-[8px] text-[14px] ${FONT('semibold')}">${ICON('m-2dfb6', 'size-[18px]')}Add Account</button></div>`}
    </div>`;

  // ---- overlay plumbing ---------------------------------------------------
  const root = document.createElement('div');
  root.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-[rgba(37,37,60,0.45)] backdrop-blur-[1px]';
  document.body.appendChild(root);
  let current = null, menu = null;

  const closeMenu = () => { menu && menu.remove(); menu = null; };
  const show = (kind, arg) => {
    current = { kind, arg };
    root.innerHTML = kind === 'manage' ? manage() : kind === 'primary' ? changePrimary(arg) : raiseQuery();
    root.classList.remove('hidden'); root.classList.add('flex');
  };
  const hide = () => { root.classList.add('hidden'); root.classList.remove('flex'); root.innerHTML = ''; current = null; closeMenu(); };
  const rerender = () => {
    if (current?.kind !== 'manage') return;
    const focus = document.activeElement?.id, pos = document.activeElement?.selectionStart;
    root.innerHTML = manage();
    const el = focus && document.getElementById(focus);
    if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} }
  };
  const resetForm = () => { state.adding = false; state.verified = false; state.form = { no: '', confirm: '', ifsc: '', holder: '' }; };

  const toast = (msg) => {
    const t = document.createElement('div');
    t.textContent = msg;
    t.className = `fixed bottom-[24px] left-1/2 -translate-x-1/2 z-[60] bg-[#231f45] text-white text-[14px] ${FONT('medium')} px-[20px] py-[12px] rounded-[20px] shadow-lg`;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  };

  const rowMenu = (btnEl, idx) => {
    closeMenu();
    const a = state.accounts[idx], r = btnEl.getBoundingClientRect();
    const canPrimary = a.status === 'Active' && !a.primary;
    menu = document.createElement('div');
    menu.className = 'fixed z-[70] w-[200px] bg-white border-[0.5px] border-[#b4bbcc] rounded-[16px] flex flex-col shadow-lg overflow-hidden';
    menu.style.cssText = `top:${r.bottom + 4}px;left:${Math.max(8, r.right - 200)}px`;
    menu.innerHTML = `<button type="button" ${canPrimary ? `data-action="set-primary" data-idx="${idx}"` : 'disabled'} class="text-left px-[12px] py-[12px] text-[12px] leading-[14px] ${FONT('semibold')} border-b-[0.5px] border-[#b4bbcc] ${canPrimary ? 'text-[#25253c] hover:bg-[#f4f4f4]' : 'text-[#8b8ba3] cursor-not-allowed'}">Set as primary</button>
      <button type="button" ${a.primary ? 'disabled' : `data-action="remove" data-idx="${idx}"`} class="text-left px-[12px] py-[12px] text-[12px] leading-[14px] ${FONT('semibold')} ${a.primary ? 'text-[#8b8ba3] cursor-not-allowed' : 'text-[#e5484d] hover:bg-[#fff1f1]'}">Remove account</button>`;
    document.body.appendChild(menu);
  };

  // table-row menu on the overview table: raise a query
  const pageMenu = (btnEl) => {
    closeMenu();
    const r = btnEl.getBoundingClientRect();
    menu = document.createElement('div');
    menu.className = 'fixed z-[40] w-[200px] bg-white border-[0.5px] border-[#b4bbcc] rounded-[16px] shadow-lg overflow-hidden';
    menu.style.cssText = `top:${r.bottom + 4}px;left:${Math.max(8, r.right - 200)}px`;
    menu.innerHTML = `<button type="button" data-action="raise-query" class="w-full text-left px-[12px] py-[12px] text-[12px] leading-[14px] ${FONT('semibold')} text-[#25253c] hover:bg-[#f4f4f4]">Raise a query</button>`;
    document.body.appendChild(menu);
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-close],[data-action],[data-row-menu],[data-open],[data-page-menu]');
    const inMenu = menu && menu.contains(e.target);
    if (!t) { if (!inMenu) closeMenu(); if (e.target === root) hide(); return; }
    if (t.dataset.close !== undefined) return hide();
    if (t.dataset.open === 'change-account') { closeMenu(); state.from = ''; const i = nextPrimary(); return i < 0 ? toast('No other active account to switch to') : show('primary', i); }
    if (t.dataset.open) { closeMenu(); return show(t.dataset.open); }
    if (t.dataset.pageMenu !== undefined) return pageMenu(t);
    if (t.dataset.rowMenu !== undefined) return rowMenu(t, +t.dataset.rowMenu);
    const idx = +t.dataset.idx;
    switch (t.dataset.action) {
      case 'open-manage': resetForm(); show('manage'); break;
      case 'add-account': state.adding = true; rerender(); break;
      case 'cancel-add': resetForm(); rerender(); break;
      case 'verify': state.verified = true; state.form.holder = 'Sachin Tendulkar'; rerender(); break;
      case 'save-account': {
        const f = state.form;
        state.accounts.push({ bank: (BANKS[f.ifsc.slice(0, 4)] || 'New bank').split(' · ')[0], name: f.holder, no: f.no, ifsc: f.ifsc, status: 'Pending' });
        resetForm(); rerender(); toast('Account added · verification in progress'); break;
      }
      case 'set-primary': state.from = 'manage'; closeMenu(); show('primary', idx); break;
      case 'confirm-primary':
        state.accounts.forEach((a, i) => (a.primary = i === idx));
        state.from === 'manage' ? show('manage') : hide(); toast('Primary account updated'); break;
      case 'remove': state.accounts.splice(idx, 1); closeMenu(); rerender(); break;
      case 'raise-query': closeMenu(); show('query'); break;
      case 'submit-query': hide(); toast('Query submitted'); break;
    }
  });

  root.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'q-desc') return void (document.getElementById('q-count').textContent = `${e.target.value.length}/50 characters`);
    const k = { 'f-no': 'no', 'f-confirm': 'confirm', 'f-ifsc': 'ifsc', 'f-holder': 'holder' }[id];
    if (!k) return;
    state.form[k] = k === 'ifsc' ? e.target.value.toUpperCase().replace(/\s/g, '') : k === 'holder' ? e.target.value : e.target.value.replace(/\D/g, '');
    rerender();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') (menu ? closeMenu() : hide()); });

  // ---- wire up triggers already on the page -------------------------------
  const wire = () => {
    const app = document.getElementById('app');
    const mark = (el, attr, val = '') => { if (el) { el.setAttribute(attr, val); el.style.cursor = 'pointer'; } };
    [...app.querySelectorAll('p,span')].forEach((p) => {
      const t = p.textContent.trim();
      if (t === 'Manage') mark(p.closest('a,div'), 'data-open', 'manage');
      if (t === '+4 other accounts') mark(p.closest('a'), 'data-open', 'manage');
      if (t === 'Settle to') mark(p.parentElement, 'data-open', 'change-account');
    });
    app.querySelectorAll('img[src$="c76f5.svg"]').forEach((img) => mark(img.parentElement.closest('div:not([class*="size-[16px]"])') && img.closest('div[class*="size-[16px]"], div'), 'data-page-menu'));
  };
  wire();
  window.SettlementsUI = { show, toast };
})();
