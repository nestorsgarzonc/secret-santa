#!/usr/bin/env node
// Renders the static site from src/content/*.json. No dependencies.
//
//   npm run build
//   SITE_URL=https://your-domain.com npm run build     # sets canonical/OG/sitemap URLs
//
// Output goes to public/ (index.html, en/index.html, s/index.html, 404.html, sitemap.xml, robots.txt).
// It is committed too, so any static host works even without running the build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from '../public/assets/js/i18n.js';
import { OCCASIONS } from '../public/assets/js/santa.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.env.SITE_URL || 'https://secret-santa.vercel.app').replace(/\/+$/, '');
const REPO = 'https://github.com/nestorsgarzonc/secret-santa';
const today = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const write = (p, data) => {
  const f = join(root, 'public', p);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, data);
  console.log('wrote public/' + p);
};

const GIFT = `<svg viewBox="0 0 72 72" aria-hidden="true" focusable="false"><rect x="10" y="28" width="52" height="34" rx="4" fill="#b3261e"/><rect x="6" y="20" width="60" height="12" rx="3" fill="#cf3a30"/><rect x="32" y="20" width="8" height="42" fill="#f1c24f"/><path d="M36 20 C26 6, 12 8, 20 18 C24 22, 32 20, 36 20 Z" fill="#f1c24f"/><path d="M36 20 C46 6, 60 8, 52 18 C48 22, 40 20, 36 20 Z" fill="#e3ad32"/></svg>`;

const SANTA = `<svg id="mascot-santa" class="mascot" viewBox="0 0 200 190" focusable="false">
  <path d="M22 190 C22 142 58 124 100 124 C142 124 178 142 178 190Z" fill="#c62f26"/>
  <rect x="90" y="124" width="20" height="66" fill="#f4f1ea"/>
  <circle cx="100" cy="86" r="35" fill="#f3c9a5"/>
  <path d="M60 86 C56 134 82 154 100 154 C118 154 144 134 140 86 C130 102 118 106 100 106 C82 106 70 102 60 86Z" fill="#fbfaf7" stroke="#e6e1d6" stroke-width="2"/>
  <path d="M62 70 C60 28 98 12 128 24 C146 32 146 56 140 72Z" fill="#d6382d"/>
  <path d="M128 24 C146 30 160 44 156 62 C152 54 146 46 138 40Z" fill="#c62f26"/>
  <rect x="56" y="62" width="88" height="19" rx="9.5" fill="#fbfaf7" stroke="#e6e1d6" stroke-width="2"/>
  <circle cx="158" cy="62" r="10" fill="#fbfaf7" stroke="#e6e1d6" stroke-width="2"/>
  <path d="M80 92 q7 -7 14 0" fill="none" stroke="#3b2a20" stroke-width="3" stroke-linecap="round"/>
  <path d="M106 92 q7 -7 14 0" fill="none" stroke="#3b2a20" stroke-width="3" stroke-linecap="round"/>
  <circle cx="76" cy="102" r="6" fill="#f19a93" opacity=".75"/><circle cx="124" cy="102" r="6" fill="#f19a93" opacity=".75"/>
  <circle cx="100" cy="99" r="6.5" fill="#eaa086"/>
  <path d="M78 112 C88 104 96 108 100 112 C104 108 112 104 122 112 C112 120 104 116 100 116 C96 116 88 120 78 112Z" fill="#fbfaf7" stroke="#e6e1d6" stroke-width="2"/>
  <g class="finger">
    <rect x="95.5" y="100" width="9" height="36" rx="4.5" fill="#f3c9a5" stroke="#d9a982" stroke-width="1.5"/>
    <ellipse cx="100" cy="144" rx="15" ry="13" fill="#f3c9a5" stroke="#d9a982" stroke-width="1.5"/>
    <rect x="82" y="150" width="36" height="14" rx="7" fill="#fbfaf7" stroke="#e6e1d6" stroke-width="2"/>
  </g>
</svg>`;

const BOX = `<svg id="mascot-box" class="mascot" viewBox="0 0 200 190" focusable="false" hidden>
  <rect class="m-box" x="40" y="70" width="120" height="120" rx="10"/>
  <rect class="m-band" x="40" y="166" width="120" height="14"/>
  <rect class="m-lid" x="30" y="50" width="140" height="30" rx="8"/>
  <rect class="m-ribbon" x="92" y="50" width="16" height="30"/>
  <path class="m-ribbon" d="M100 50 C84 22 58 28 70 46 C76 54 92 50 100 50Z"/>
  <path class="m-ribbon2" d="M100 50 C116 22 142 28 130 46 C124 54 108 50 100 50Z"/>
  <path d="M78 112 q7 -7 14 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M108 112 q7 -7 14 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="72" cy="124" r="6" fill="#fff" opacity=".35"/><circle cx="128" cy="124" r="6" fill="#fff" opacity=".35"/>
  <g class="finger">
    <rect x="95.5" y="116" width="9" height="34" rx="4.5" fill="#f3c9a5" stroke="#d9a982" stroke-width="1.5"/>
    <ellipse cx="100" cy="158" rx="15" ry="12" fill="#f3c9a5" stroke="#d9a982" stroke-width="1.5"/>
  </g>
</svg>`;

/* ---------- shared <head> pieces ---------- */

const icons = `<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#f7f0e4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17130f" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">`;
const fontPreload = `<link rel="preload" href="/assets/fonts/fraunces-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>`;
const css = `<link rel="stylesheet" href="/assets/css/app.css">`;

/* ---------- landing page ---------- */

function landing(c) {
  const other = c.lang === 'es' ? 'en' : 'es';
  const url = SITE + c.path;
  const ogImage = `${SITE}/assets/img/og-${c.lang}.png`;
  const t = T[c.lang];
  const f = c.form;

  const webApp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: c.siteName,
    url,
    description: c.description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    inLanguage: c.lang,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faq.items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
  };

  const occRadios = OCCASIONS.map(
    (o, i) =>
      `<input type="radio" name="occasion" id="occ-${o}" value="${o}"${i === 0 ? ' checked' : ''}><label for="occ-${o}">${esc(t.occasions[o])}</label>`,
  ).join('\n          ');

  return `<!doctype html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="es" href="${SITE}/">
<link rel="alternate" hreflang="en" href="${SITE}/en/">
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(c.siteName)}">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${c.ogLocale}">
<meta property="og:locale:alternate" content="${other === 'es' ? 'es_LA' : 'en_US'}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(c.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(c.title)}">
<meta name="twitter:description" content="${esc(c.description)}">
<meta name="twitter:image" content="${ogImage}">
${icons}
${fontPreload}
${css}
<script type="application/ld+json">${json(webApp)}</script>
<script type="application/ld+json">${json(faq)}</script>
</head>
<body>
<a class="skip" href="#crear">${esc(c.skip)}</a>
<div class="wrap">
  <header class="top">
    <a class="brand" href="${c.path}">${GIFT}<span>${esc(c.siteName)}</span></a>
    <nav class="nav" aria-label="${esc(c.siteName)}">
      <a href="#como-funciona">${esc(c.nav.how)}</a>
      <a href="#privacidad">${esc(c.nav.privacy)}</a>
      <a href="#preguntas">${esc(c.nav.faq)}</a>
      <a class="lang" href="${c.nav.switchHref}" hreflang="${c.nav.switchLang}" lang="${c.nav.switchLang}">${esc(c.nav.switchLabel)}</a>
    </nav>
  </header>

  <main>
    <section class="hero">
      <h1>${esc(c.h1)}</h1>
      <p class="lead">${esc(c.lead)}</p>
      <ul class="badges">${c.badges.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
    </section>

    <form id="draw-form" class="card" autocomplete="off" novalidate>
      <h2 id="crear">${esc(f.title)}</h2>

      <fieldset>
        <legend>${esc(f.occasion)}</legend>
        <div class="chips">
          ${occRadios}
        </div>
        <div id="custom-row" hidden>
          <label class="lbl" for="custom-title">${esc(f.customTitle)}</label>
          <input type="text" id="custom-title" maxlength="60">
        </div>
      </fieldset>

      <fieldset>
        <label class="lbl" for="names">${esc(f.names)} <span id="count" class="hint" aria-live="polite"></span></label>
        <textarea id="names" rows="8" spellcheck="false" aria-describedby="names-hint" placeholder="${f.namesPlaceholder}"></textarea>
        <p class="hint" id="names-hint">${esc(f.namesHint)}</p>
      </fieldset>

      <fieldset>
        <legend>${esc(f.pairs)}</legend>
        <div class="pair-row">
          <div><label class="lbl" for="pair-a">${esc(f.pairA)}</label><select id="pair-a"></select></div>
          <div><label class="lbl" for="pair-b">${esc(f.pairB)}</label><select id="pair-b"></select></div>
          <button type="button" id="pair-add" class="btn secondary">${esc(f.pairAdd)}</button>
        </div>
        <p class="hint">${esc(f.pairsHint)}</p>
        <ul id="pairs" class="pairs" aria-live="polite"></ul>
        <div class="check">
          <input type="checkbox" id="no-mutual" checked>
          <label for="no-mutual"><strong>${esc(f.noMutual)}</strong><br><span class="hint">${esc(f.noMutualHint)}</span></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>${esc(f.extra)}</legend>
        <div class="grid">
          <div><label class="lbl" for="budget">${esc(f.budget)}</label><input type="text" id="budget" maxlength="200" placeholder="${esc(f.budgetPh)}"></div>
          <div><label class="lbl" for="date">${esc(f.date)}</label><input type="text" id="date" maxlength="200" placeholder="${esc(f.datePh)}"></div>
          <div class="wide"><label class="lbl" for="message">${esc(f.message)}</label><input type="text" id="message" maxlength="200" placeholder="${esc(f.messagePh)}"></div>
        </div>
      </fieldset>

      <button type="submit" class="btn block">${esc(f.submit)}</button>
      <p id="error" class="err" role="alert"></p>
      <noscript><p class="err">${esc(c.noscript)}</p></noscript>
    </form>

    <section id="result" class="card" hidden aria-labelledby="result-title">
      <h2 id="result-title" tabindex="-1">${esc(c.result.title)}</h2>
      <p class="notice">${esc(c.result.notice)}</p>
      <p id="dupes" class="hint" aria-live="polite"></p>
      <ul id="links" class="links"></ul>
      <div class="actions">
        <button type="button" id="redo" class="btn secondary">${esc(c.result.redo)}</button>
        <button type="button" id="edit" class="btn secondary">${esc(c.result.edit)}</button>
      </div>
      <p class="hint">${esc(c.result.redoHint)}</p>
    </section>

    <section id="como-funciona" class="block">
      <h2>${esc(c.how.title)}</h2>
      <ol class="steps">
        ${c.how.steps.map((s) => `<li><h3>${esc(s.h)}</h3><p>${esc(s.p)}</p></li>`).join('\n        ')}
      </ol>
    </section>

    <section id="privacidad" class="block">
      <h2>${esc(c.privacy.title)}</h2>
      ${c.privacy.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
    </section>

    <section id="preguntas" class="block">
      <h2>${esc(c.faq.title)}</h2>
      ${c.faq.items.map((i) => `<details><summary>${esc(i.q)}</summary><p>${esc(i.a)}</p></details>`).join('\n      ')}
    </section>
  </main>
</div>

<footer>
  <div class="wrap">
    <span>${esc(c.siteName)} · ${esc(c.footer.tagline)}</span>
    <a href="${REPO}" rel="noopener">${esc(c.footer.code)}</a>
  </div>
</footer>
<script type="module" src="/assets/js/generator.js"></script>
</body>
</html>
`;
}

/* ---------- reveal page (private, never indexed) ---------- */

function reveal() {
  const desc = 'Abre tu enlace personal para descubrir a tu amigo secreto. · Open your personal link to find your Secret Santa match.';
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tu amigo secreto · Your Secret Santa match</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<meta property="og:type" content="website">
<meta property="og:title" content="🎁 Tu amigo secreto · Your Secret Santa">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/assets/img/og-es.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${icons}
${fontPreload}
${css}
</head>
<body>
<div id="fx" aria-hidden="true"></div>
<main class="stage">
  <div class="reveal-card">
    <div class="gift">${GIFT}</div>

    <section id="loading"><p class="sub">…</p></section>

    <section id="ready" hidden>
      <p class="hello" id="hello"></p>
      <h1 id="title"></h1>
      <p class="sub" id="sub"></p>
      <button type="button" class="btn" id="show"></button>
    </section>

    <section id="shown" hidden aria-live="polite">
      <p class="hello" id="give-to"></p>
      <div class="target" id="target"></div>
      <ul class="facts" id="facts"></ul>
      <p class="sub" id="keep"></p>
      <button type="button" class="btn secondary" id="hide"></button>
    </section>

    <section id="bad" hidden>
      <h1 id="bad-t"></h1>
      <p class="sub" id="bad-p"></p>
      <a class="btn create" href="/"></a>
    </section>
  </div>
</main>
<div class="mascot-wrap" aria-hidden="true">
  <div class="bubble" id="bubble"></div>
  ${SANTA}
  ${BOX}
</div>
<script type="module" src="/assets/js/reveal.js"></script>
</body>
</html>
`;
}

function notFound() {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 · Amigo secreto / Secret Santa</title>
<meta name="robots" content="noindex">
${icons}
${css}
</head>
<body>
<main class="stage">
  <div class="reveal-card">
    <div class="gift">${GIFT}</div>
    <h1>404</h1>
    <p class="sub">Esta página no existe. · This page does not exist.</p>
    <a class="btn" href="/">Amigo secreto</a>
    <p class="again"><a href="/en/">Secret Santa generator</a></p>
  </div>
</main>
</body>
</html>
`;
}

/* ---------- sitemap + robots ---------- */

function sitemap() {
  const alt = `    <xhtml:link rel="alternate" hreflang="es" href="${SITE}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`;
  const entry = (loc, prio) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${prio}</priority>
${alt}
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entry(SITE + '/', '1.0')}
${entry(SITE + '/en/', '0.9')}
</urlset>
`;
}

const robots = () => `User-agent: *
Allow: /
Disallow: /s/

Sitemap: ${SITE}/sitemap.xml
`;

const es = read('src/content/es.json');
const en = read('src/content/en.json');
write('index.html', landing(es));
write('en/index.html', landing(en));
write('s/index.html', reveal());
write('404.html', notFound());
write('sitemap.xml', sitemap());
write('robots.txt', robots());
console.log('site url:', SITE);
