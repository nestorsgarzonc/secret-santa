import { parseNames, draw, seal, MIN_PEOPLE, MAX_PEOPLE } from './santa.js';
import { T, langOf } from './i18n.js';

const lang = langOf();
const t = T[lang];
const $ = (id) => document.getElementById(id);

const form = $('draw-form');
const namesEl = $('names');
const countEl = $('count');
const errorEl = $('error');
const pairA = $('pair-a');
const pairB = $('pair-b');
const pairsEl = $('pairs');
const customRow = $('custom-row');
const resultEl = $('result');
const linksEl = $('links');

let pairs = []; // [[a, b], ...]
let leaveGuard = null;

const occasion = () => form.querySelector('input[name="occasion"]:checked').value;

/* ---------- names + pairs ---------- */

function currentNames() {
  return parseNames(namesEl.value).names;
}

function fillSelect(select, names) {
  const keep = select.value;
  select.textContent = '';
  const ph = document.createElement('option');
  ph.value = '';
  ph.textContent = t.pairPlaceholder;
  select.appendChild(ph);
  for (const n of names) {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = n;
    select.appendChild(o);
  }
  select.value = names.includes(keep) ? keep : '';
}

function renderPairs() {
  pairsEl.textContent = '';
  pairs.forEach(([a, b], i) => {
    const li = document.createElement('li');
    li.append(document.createTextNode(`${a} ↔ ${b}`));
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.setAttribute('aria-label', `${t.remove}: ${a} ↔ ${b}`);
    rm.textContent = '×';
    rm.addEventListener('click', () => {
      pairs.splice(i, 1);
      renderPairs();
    });
    li.appendChild(rm);
    pairsEl.appendChild(li);
  });
}

function onNamesChange() {
  const names = currentNames();
  countEl.textContent = t.people(names.length);
  fillSelect(pairA, names);
  fillSelect(pairB, names);
  const before = pairs.length;
  pairs = pairs.filter(([a, b]) => names.includes(a) && names.includes(b));
  if (pairs.length !== before) renderPairs();
}

namesEl.addEventListener('input', onNamesChange);

$('pair-add').addEventListener('click', () => {
  errorEl.textContent = '';
  const a = pairA.value;
  const b = pairB.value;
  if (!a || !b || a === b) {
    errorEl.textContent = t.pairNeedTwo;
    return;
  }
  if (pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
    errorEl.textContent = t.pairExists;
    return;
  }
  pairs.push([a, b]);
  pairA.value = '';
  pairB.value = '';
  renderPairs();
});

form.addEventListener('change', (e) => {
  if (e.target.name === 'occasion') customRow.hidden = e.target.value !== 'custom';
});

/* ---------- sharing ---------- */

async function copyText(text, btn, row) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = t.copied;
    setTimeout(() => (btn.textContent = t.copy), 1800);
  } catch {
    let box = row.querySelector('input.fallback');
    if (!box) {
      box = document.createElement('input');
      box.type = 'text';
      box.readOnly = true;
      box.className = 'fallback';
      box.value = text;
      box.setAttribute('aria-label', t.copyFail);
      row.appendChild(box);
    }
    box.focus();
    box.select();
    btn.textContent = t.copyFail;
  }
}

function titleFor(occ, custom) {
  return occ === 'custom' && custom ? custom : t.occasions[occ];
}

async function render(assignments, opts) {
  linksEl.textContent = '';
  for (const { giver, receiver } of assignments) {
    const frag = await seal({
      g: giver,
      r: receiver,
      l: lang,
      o: opts.occ,
      t: opts.occ === 'custom' ? opts.custom : '',
      b: opts.budget,
      d: opts.date,
      m: opts.message,
    });
    const link = `${location.origin}/s/#${frag}`;

    const li = document.createElement('li');
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = giver;

    const acts = document.createElement('span');
    acts.className = 'acts';

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn small';
    copy.textContent = t.copy;
    copy.addEventListener('click', () => copyText(link, copy, li));

    const wa = document.createElement('a');
    wa.className = 'btn small secondary';
    wa.textContent = t.whatsapp;
    wa.target = '_blank';
    wa.rel = 'noopener noreferrer';
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(t.waText(giver, titleFor(opts.occ, opts.custom), link));

    acts.append(copy, wa);
    li.append(who, acts);
    linksEl.appendChild(li);
  }
}

/* ---------- submit ---------- */

async function run() {
  errorEl.textContent = '';
  const { names, duplicates } = parseNames(namesEl.value);
  if (names.length < MIN_PEOPLE) {
    errorEl.textContent = t.errTooFew;
    return;
  }
  if (names.length > MAX_PEOPLE) {
    errorEl.textContent = t.errTooMany;
    return;
  }
  const assignments = draw(names, { exclusions: pairs, noMutual: $('no-mutual').checked });
  if (!assignments) {
    errorEl.textContent = t.errImpossible;
    return;
  }
  const occ = occasion();
  await render(assignments, {
    occ,
    custom: $('custom-title').value.trim(),
    budget: $('budget').value.trim(),
    date: $('date').value.trim(),
    message: $('message').value.trim(),
  });
  $('dupes').textContent = duplicates.length ? t.dupes(duplicates.join(', ')) : '';
  resultEl.hidden = false;
  resultEl.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  $('result-title').focus();

  if (!leaveGuard) {
    leaveGuard = (e) => {
      e.preventDefault();
      e.returnValue = t.leave;
    };
    window.addEventListener('beforeunload', leaveGuard);
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  run();
});

$('redo').addEventListener('click', run);
$('edit').addEventListener('click', () => {
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  namesEl.focus();
});

onNamesChange();
