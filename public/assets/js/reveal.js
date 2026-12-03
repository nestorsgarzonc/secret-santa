import { open } from './santa.js';
import { T } from './i18n.js';

const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

let current = null;
let t = T[navigator.language && navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es'];

function view(id) {
  for (const s of ['loading', 'ready', 'shown', 'bad']) $(s).hidden = s !== id;
}

function setMascot(occasion) {
  const santa = occasion === 'christmas' || occasion === 'newyear';
  // SVG elements have no .hidden property, so toggle the attribute directly
  $('mascot-santa').toggleAttribute('hidden', !santa);
  $('mascot-box').toggleAttribute('hidden', santa);
  $('bubble').textContent = t.reveal.shh;
  if (santa) snow();
}

function snow() {
  if (reduce || $('fx').childElementCount) return;
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  for (let i = 0; i < 26; i++) {
    const f = document.createElement('div');
    const s = 3 + Math.random() * 5;
    f.className = 'fx' + (dark ? '' : ' dark');
    f.style.left = Math.random() * 100 + 'vw';
    f.style.width = f.style.height = s + 'px';
    f.style.setProperty('--dx', (Math.random() - 0.5) * 80 + 'px');
    f.style.animationDuration = 8 + Math.random() * 10 + 's';
    f.style.animationDelay = -Math.random() * 14 + 's';
    $('fx').appendChild(f);
  }
}

function confetti() {
  if (reduce) return;
  const cs = getComputedStyle(root);
  const colors = [cs.getPropertyValue('--accent').trim(), cs.getPropertyValue('--accent2').trim(), '#f1c24f', '#e3ad32', '#ffffff'];
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = 10 + Math.random() * 80 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', (Math.random() - 0.5) * 160 + 'px');
    c.style.setProperty('--rot', (Math.random() - 0.5) * 900 + 'deg');
    c.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
    c.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5000);
  }
}

function showName(name) {
  const el = $('target');
  el.textContent = '';
  Array.from(name).forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch === ' ' ? ' ' : ch;
    s.style.animationDelay = i * 80 + 'ms';
    el.appendChild(s);
  });
}

function facts(p) {
  const ul = $('facts');
  ul.textContent = '';
  for (const [key, label] of [['b', t.reveal.budget], ['d', t.reveal.date], ['m', t.reveal.message]]) {
    if (!p[key]) continue;
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = label + ':';
    li.append(b, document.createTextNode(p[key]));
    ul.appendChild(li);
  }
  ul.hidden = !ul.childElementCount;
}

function applyStatic() {
  const r = t.reveal;
  root.lang = t === T.en ? 'en' : 'es';
  document.title = r.htmlTitle;
  $('sub').textContent = r.sub;
  $('show').textContent = r.show;
  $('give-to').textContent = r.giveTo;
  $('hide').textContent = r.hide;
  $('keep').textContent = r.keep;
  $('bad-t').textContent = r.bad;
  $('bad-p').textContent = r.badText;
  for (const a of document.querySelectorAll('a.create')) {
    a.textContent = r.create;
    a.href = t === T.en ? '/en/' : '/';
  }
}

async function route() {
  current = null;
  view('loading');
  const p = await open(location.hash);
  if (!p) {
    applyStatic();
    view('bad');
    return;
  }
  current = p;
  t = T[p.l];
  root.dataset.occasion = p.o;
  applyStatic();
  setMascot(p.o);
  $('hello').textContent = t.reveal.hello(p.g);
  $('title').textContent = p.o === 'custom' && p.t ? t.reveal.custom(p.t) : t.reveal.title[p.o] || t.reveal.title.christmas;
  facts(p);
  view('ready');
}

$('show').addEventListener('click', () => {
  if (!current) return;
  showName(current.r);
  view('shown');
  confetti();
});
$('hide').addEventListener('click', () => current && view('ready'));
addEventListener('hashchange', route);
applyStatic();
route();
