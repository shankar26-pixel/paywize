/* Filter popover (Figma node 37521:100589) anchored to the table's Filter button */
(function () {
  const btn = [...document.querySelectorAll('#app p')].filter((p) => p.textContent.trim() === 'Filter').map((p) => p.closest('div[class*="rounded"]'))[0];
  if (!btn) return;
  btn.style.cursor = 'pointer';
  const OPTS = { time: ['Last 24 hours', 'Last 7 days', 'Last 30 days'], status: ['Scheduled', 'Processing', 'Settled', 'On hold', 'Failed'] };
  const st = { date: '', time: '', status: '' };
  const pop = document.createElement('div');
  pop.className = 'hidden fixed z-[60] w-[265px] bg-white rounded-[16px] p-[18px] flex-col gap-[12px] border border-[#eaeaf3]';
  pop.style.boxShadow = '0 12px 32px rgba(37,37,60,.16)';
  document.body.appendChild(pop);

  const field = (key, label, ph, req, icon) => `
    <div class="flex flex-col gap-[4px] w-full relative">
      <div class="flex gap-[2px] text-[12px] leading-[14px] font-semibold"><span class="text-[#606078]">${label}</span></div>
      <div data-f="${key}" class="flex items-center gap-[8px] h-[40px] px-[12px] rounded-[12px] border border-[#d9d9e8] cursor-pointer">
        <p class="flex-1 min-w-0 text-[12px] leading-[14px] font-medium ${st[key] ? 'text-[#25253c]' : 'text-[#b0b0c3]'}">${st[key] || ph}</p>
        <img src="assets/${icon}" class="size-[16px]" alt="">
      </div>
      ${key === 'date' ? '<input id="flt-date" type="date" class="absolute left-0 bottom-0 w-full h-[40px] opacity-0 pointer-events-none">' : ''}
      ${st.open === key ? `<div class="absolute left-0 right-0 top-full mt-[4px] z-10 bg-white rounded-[12px] border border-[#eaeaf3] p-[4px]" style="box-shadow:0 8px 24px rgba(37,37,60,.14)">${OPTS[key].map((o) => `<div data-o="${key}" data-v="${o}" class="px-[10px] py-[8px] rounded-[8px] text-[12px] leading-[14px] font-medium text-[#25253c] cursor-pointer hover:bg-[#f4f4f4]">${o}</div>`).join('')}</div>` : ''}
    </div>`;
  const render = () => {
    const ok = !!st.date;
    pop.innerHTML = field('date', 'Date', 'Select date', true, 'f-date.svg') + field('time', 'Time', 'Select time', false, 'f-chev.svg') + field('status', 'Status', 'Select status', false, 'f-chev.svg') + `
      <div class="flex gap-[8px] w-full">
        <div data-a="reset" class="flex-1 h-[32px] rounded-[16px] border border-[#eaeaf3] flex items-center justify-center text-[12px] font-semibold ${st.date || st.time || st.status ? 'text-[#25253c] cursor-pointer' : 'text-[#b0b0c3]'}">Reset</div>
        <div data-a="apply" class="flex-1 h-[32px] rounded-[16px] flex items-center justify-center text-[12px] font-semibold ${ok ? 'bg-[#231f45] text-white cursor-pointer' : 'bg-[#eee] text-[#b0b0c3]'}">Apply</div>
      </div>`;
  };
  const place = () => { const r = btn.getBoundingClientRect(); pop.style.top = Math.max(8, Math.min(r.bottom + 8, innerHeight - pop.offsetHeight - 8)) + 'px'; pop.style.left = Math.max(8, r.right - 265) + 'px'; };
  const open = () => { st.open = ''; render(); place(); pop.classList.remove('hidden'); pop.classList.add('flex'); };
  const close = () => { pop.classList.add('hidden'); pop.classList.remove('flex'); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); pop.classList.contains('hidden') ? open() : close(); });
  document.addEventListener('click', (e) => { if (!btn.contains(e.target) && !pop.contains(e.target)) close(); });
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  pop.addEventListener('click', (e) => {
    e.stopPropagation();
    const o = e.target.closest('[data-o]'), f = e.target.closest('[data-f]'), a = e.target.closest('[data-a]');
    if (o) { st[o.dataset.o] = o.dataset.v; st.open = ''; render(); }
    else if (f && f.dataset.f === 'date') { const i = pop.querySelector('#flt-date'); i.style.pointerEvents = 'auto'; i.showPicker ? i.showPicker() : i.focus(); }
    else if (f) { st.open = st.open === f.dataset.f ? '' : f.dataset.f; render(); }
    else if (a && a.dataset.a === 'reset') { st.date = st.time = st.status = st.open = ''; render(); }
    else if (a && a.dataset.a === 'apply' && st.date) { close(); window.SettlementsUI && window.SettlementsUI.toast('Filters applied'); }
    else if (st.open) { st.open = ''; render(); }
  });
  pop.addEventListener('change', (e) => {
    if (e.target.id !== 'flt-date') return;
    const d = new Date(e.target.value);
    st.date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); render();
  });
})();
