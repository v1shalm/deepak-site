// The case sheet: a native dialog that slides in from the right.
// One history entry per open sheet: switching cases replaces it, Back closes it.
export function initCases({ cases, order, getLenis }) {
  const sheet = document.getElementById('sheet');
  const inner = document.getElementById('sheet-inner');
  let lastTrigger = null;
  let pushed = false;

  const html = (id) => {
    const c = cases[id];
    const nextId = order[(order.indexOf(id) + 1) % order.length];
    const next = cases[nextId];
    const cover = c.cover ? `<figure class="case-figure"><img src="${c.cover}" alt="${c.name} cover" /></figure>` : '';
    return `
      <div class="sheet-bar">
        <div class="toggle" role="group" aria-label="Reading mode">
          <button type="button" data-mode="read" aria-pressed="true">Read</button>
          <button type="button" data-mode="scan" aria-pressed="false">Quick scan</button>
        </div>
        <button class="close" type="button" data-close>Close</button>
      </div>
      <article>
        <header class="case-head">
          <p class="case-name">${c.name}</p>
          <h2 id="sheet-title">${c.title}</h2>
          <p class="summary">${c.summary}</p>
          <dl class="meta">${c.meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        </header>
        ${cover}
        <dl class="quick">
          <div><dt>Problem</dt><dd>${c.challenge.split('. ')[0]}.</dd></div>
          <div><dt>Key decision</dt><dd>${c.decisions[0][0]}</dd></div>
          <div><dt>Result</dt><dd>${c.outcomes.length ? c.outcomes.map(([v, l]) => `${v} ${l}`).join(', ') : c.outcomeNote}</dd></div>
        </dl>
        <section class="case-section long"><h3>Context and role</h3><p>${c.context}</p></section>
        <section class="case-section long"><h3>The challenge</h3><p>${c.challenge}</p></section>
        <section class="case-section">
          <h3>Decisions</h3>
          ${c.decisions
            .map(
              ([t, b, img, cap]) => `<div class="decision"><h4>${t}</h4><p class="long">${b}</p>${
                img ? `<figure class="case-figure long"><img src="${img}" alt="${cap}" loading="lazy" /><figcaption>${cap}</figcaption></figure>` : ''
              }</div>`,
            )
            .join('')}
        </section>
        <section class="case-section">
          <h3>Outcomes</h3>
          ${c.outcomes.length ? `<div class="outcomes">${c.outcomes.map(([v, l]) => `<div><strong>${v}</strong><span>${l}</span></div>`).join('')}</div>` : `<p>${c.outcomeNote}</p>`}
          ${c.quote ? `<blockquote class="long"><p>“${c.quote[0]}”</p><footer>${c.quote[1]}</footer></blockquote>` : ''}
        </section>
        ${
          c.images.length
            ? `<section class="case-section long"><h3>A closer look</h3><div class="gallery">${c.images
                .map(([src, alt]) => `<figure class="case-figure" style="margin:0"><img src="${src}" alt="${alt}" loading="lazy" /><figcaption>${alt}</figcaption></figure>`)
                .join('')}</div></section>`
            : ''
        }
        <section class="case-section long"><h3>What I learned</h3><p>${c.reflection}</p></section>
        <nav class="next-case" aria-label="Next case">
          <p><span class="case-name">Next case</span><br /><strong>${next.name}</strong>. ${next.title}</p>
          <button class="btn" type="button" data-next="${nextId}">Read the ${next.name} case</button>
        </nav>
      </article>`;
  };

  function open(id, trigger, { history: mode = 'push' } = {}) {
    if (!cases[id]) return;
    lastTrigger = trigger || document.activeElement;
    inner.innerHTML = html(id);
    inner.dataset.mode = 'read';
    inner.scrollTop = 0;
    if (!sheet.open) sheet.showModal();
    getLenis()?.stop();
    sheet.querySelector('[data-close]').focus();
    if (location.hash !== `#/work/${id}`) {
      if (mode === 'push' && !pushed) {
        history.pushState({ id }, '', `#/work/${id}`);
        pushed = true;
      } else {
        history.replaceState({ id }, '', `#/work/${id}`);
      }
    }
  }

  const close = () => sheet.open && sheet.close();

  sheet.addEventListener('close', () => {
    getLenis()?.start();
    if (location.hash.startsWith('#/work/')) {
      if (pushed) history.back();
      else history.replaceState({}, '', location.pathname + location.search);
    }
    pushed = false;
    lastTrigger?.focus?.({ preventScroll: true });
  });

  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('[data-close]')) close();
    const mode = e.target.closest('[data-mode]');
    if (mode) {
      inner.dataset.mode = mode.dataset.mode;
      sheet.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === mode)));
    }
    const nx = e.target.closest('[data-next]');
    if (nx) open(nx.dataset.next, lastTrigger, { history: 'replace' });
  });

  const route = () => {
    const m = location.hash.match(/^#\/work\/([a-z]+)/);
    if (m && cases[m[1]]) open(m[1], null, { history: 'replace' });
    else close();
  };
  window.addEventListener('popstate', route);
  route();
  return { open };
}
