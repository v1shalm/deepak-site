import { person, cases, lab, roles } from './content.js';

const order = ['magnifi', 'jove', 'roofdrp', 'biowaste', 'hodge'];

const caseBlock = (id) => {
  const c = cases[id];
  return `<article class="s-case" id="${id}" aria-labelledby="h-${id}">
    <p class="mono eyebrow">${c.index} · ${c.name} · ${c.kind}</p>
    <h2 id="h-${id}">${c.title}</h2>
    <p class="s-summary">${c.summary}</p>
    <dl class="meta">${c.meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${c.cover ? `<figure class="case-figure"><img src="${c.cover}" alt="${c.name} cover" loading="lazy" /></figure>` : ''}
    <section class="case-section"><h3>Context and role</h3><p>${c.context}</p></section>
    <section class="case-section"><h3>The challenge</h3><p>${c.challenge}</p></section>
    <section class="case-section"><h3>Decisions</h3>${c.decisions
      .map(([t, b, img, cap]) => `<div class="decision"><h4>${t}</h4><p>${b}</p>${img ? `<figure class="case-figure"><img src="${img}" alt="${cap}" loading="lazy" /><figcaption>${cap}</figcaption></figure>` : ''}</div>`)
      .join('')}</section>
    <section class="case-section"><h3>Outcomes</h3>${
      c.outcomes.length ? `<div class="outcomes">${c.outcomes.map(([v, l]) => `<div><strong>${v}</strong><span>${l}</span></div>`).join('')}</div>` : `<p>${c.outcomeNote}</p>`
    }${c.quote ? `<blockquote><p>“${c.quote[0]}”</p><footer>${c.quote[1]}</footer></blockquote>` : ''}</section>
    <section class="case-section"><h3>What I learned</h3><p>${c.reflection}</p></section>
  </article>`;
};

document.getElementById('main').innerHTML = `
  <section class="s-intro" aria-labelledby="h-intro">
    <h1 id="h-intro" class="display">Complexity in. Simplicity out.</h1>
    <p class="lede">I lead product design at Magnifi. After hours I ship my own apps and games.</p>
    <nav aria-label="Work" class="s-index">
      <ol>${order.map((id) => `<li><a href="#${id}"><span class="mono">${cases[id].index}</span> ${cases[id].name}<span class="s-out">${cases[id].outcome ? `${cases[id].outcome.value} ${cases[id].outcome.label}` : ''}</span></a></li>`).join('')}
        <li><a href="#lab"><span class="mono">06</span> Lab</a></li>
        <li><a href="#contact"><span class="mono">07</span> Contact</a></li>
      </ol>
    </nav>
  </section>
  ${order.map(caseBlock).join('')}
  <section class="s-case" id="lab" aria-labelledby="h-lab">
    <p class="mono eyebrow">06 · Lab</p>
    <h2 id="h-lab">Things I build after hours.</h2>
    <ul class="lab-list">${lab.map((p) => `<li><h3>${p.name}</h3><p class="mono">${p.tag}</p><p>${p.body}</p>${p.href ? `<a href="${p.href}" target="_blank" rel="noopener">Play ${p.name} ↗</a>` : ''}</li>`).join('')}</ul>
  </section>
  <section class="s-case" id="contact" aria-labelledby="h-contact">
    <h2 id="h-contact">Send me your hardest workflow.</h2>
    <p><a class="email" href="mailto:${person.email}">${person.email}</a></p>
    <p class="s-summary">${person.city}, India. ${person.availability}.</p>
    <ul class="roles">${roles.map(([co, role, dates]) => `<li><strong>${co}</strong><span>${role}</span><span class="mono">${dates}</span></li>`).join('')}</ul>
  </section>`;
