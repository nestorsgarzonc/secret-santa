import test from 'node:test';
import assert from 'node:assert/strict';
import { draw, parseNames, seal, open, b64urlEncode, b64urlDecode, randInt } from '../public/assets/js/santa.js';

const people = ['Ana', 'Luis', 'Paula', 'Nestor', 'Isabel', 'John', 'Viviana', 'Yesid'];

function assertValid(result, names) {
  assert.equal(result.length, names.length);
  assert.deepEqual(result.map((r) => r.giver), names);
  assert.equal(new Set(result.map((r) => r.receiver)).size, names.length, 'everyone receives exactly one gift');
  assert.deepEqual([...result.map((r) => r.receiver)].sort(), [...names].sort());
  for (const { giver, receiver } of result) assert.notEqual(giver, receiver, 'nobody draws themselves');
}

test('draw: always a valid permutation without self-assignment (500 runs)', () => {
  for (let i = 0; i < 500; i++) assertValid(draw(people), people);
});

test('draw: minimum group of 3 works; fewer is rejected', () => {
  assertValid(draw(['a', 'b', 'c']), ['a', 'b', 'c']);
  assert.equal(draw(['a', 'b']), null);
});

test('draw: exclusions are respected in both directions', () => {
  for (let i = 0; i < 300; i++) {
    const r = draw(people, { exclusions: [['Ana', 'Luis'], ['Paula', 'Nestor']] });
    assertValid(r, people);
    const to = Object.fromEntries(r.map((x) => [x.giver, x.receiver]));
    assert.notEqual(to.Ana, 'Luis');
    assert.notEqual(to.Luis, 'Ana');
    assert.notEqual(to.Paula, 'Nestor');
    assert.notEqual(to.Nestor, 'Paula');
  }
});

test('draw: noMutual forbids A->B together with B->A', () => {
  for (let i = 0; i < 300; i++) {
    const r = draw(people, { noMutual: true });
    assertValid(r, people);
    const to = Object.fromEntries(r.map((x) => [x.giver, x.receiver]));
    for (const g of people) assert.notEqual(to[to[g]], g, `${g} and ${to[g]} swapped`);
  }
});

test('draw: a heavily constrained but feasible group still resolves', () => {
  const n = ['a', 'b', 'c', 'd', 'e', 'f'];
  // a,b,c may only give to d,e,f and vice versa
  const exclusions = [];
  for (const x of ['a', 'b', 'c']) for (const y of ['a', 'b', 'c']) if (x < y) exclusions.push([x, y]);
  for (const x of ['d', 'e', 'f']) for (const y of ['d', 'e', 'f']) if (x < y) exclusions.push([x, y]);
  for (let i = 0; i < 50; i++) assertValid(draw(n, { exclusions }), n);
});

test('draw: impossible constraints return null', () => {
  assert.equal(draw(['a', 'b', 'c'], { exclusions: [['a', 'b'], ['a', 'c']] }), null);
});

test('draw: roughly uniform (no giver is stuck with one receiver)', () => {
  const counts = {};
  for (let i = 0; i < 3000; i++) {
    const r = draw(['a', 'b', 'c', 'd']);
    counts[r[0].receiver] = (counts[r[0].receiver] || 0) + 1;
  }
  for (const k of ['b', 'c', 'd']) assert.ok(counts[k] > 800 && counts[k] < 1200, `${k}: ${counts[k]}`);
  assert.equal(counts.a, undefined);
});

test('randInt stays in range', () => {
  for (let i = 0; i < 2000; i++) {
    const v = randInt(7);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 7);
  }
});

test('parseNames: trims, splits lines/commas, de-duplicates case-insensitively', () => {
  const { names, duplicates } = parseNames('  Ana \nluis, ANA\n\nJosé  María;Paula');
  assert.deepEqual(names, ['Ana', 'luis', 'José María', 'Paula']);
  assert.deepEqual(duplicates, ['ANA']);
});

test('seal/open round-trip keeps accents, emoji and optional fields', async () => {
  const p = { g: 'Sebastián', r: 'Mª José 🎄', l: 'es', o: 'birthday', b: '$50.000', d: '24 dic', m: 'Sin gastar de más' };
  const frag = await seal(p);
  assert.match(frag, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await open(frag), p);
  assert.deepEqual(await open('#' + frag), p);
});

test('links are opaque: names do not appear in the fragment', async () => {
  const frag = await seal({ g: 'Sebastian', r: 'Paula', l: 'en', o: 'christmas' });
  assert.ok(!frag.includes('Sebastian') && !frag.includes('Paula'));
  assert.ok(!atob(frag.replace(/-/g, '+').replace(/_/g, '/')).includes('Paula'));
});

test('two links for the same payload differ (fresh key and iv)', async () => {
  const p = { g: 'A', r: 'B', l: 'es', o: 'christmas' };
  assert.notEqual(await seal(p), await seal(p));
});

test('tampered, truncated, wrong-version and junk fragments open as null', async () => {
  const frag = await seal({ g: 'A', r: 'B', l: 'es', o: 'christmas' });
  const raw = b64urlDecode(frag);
  const flip = raw.slice();
  flip[flip.length - 1] ^= 1;
  assert.equal(await open(b64urlEncode(flip)), null);
  assert.equal(await open(frag.slice(0, 20)), null);
  const v2 = raw.slice();
  v2[0] = 2;
  assert.equal(await open(b64urlEncode(v2)), null);
  for (const junk of ['', '#', 'hola', 'sebastian-abc12345', '%%%', '<script>', 'A'.repeat(500)]) {
    assert.equal(await open(junk), null, junk);
  }
});

test('unknown occasion/language fall back safely; oversized text is clipped', async () => {
  const f = await seal({ g: 'A'.repeat(200), r: 'B', l: 'xx', o: 'hack', m: 'x'.repeat(999) });
  const p = await open(f);
  assert.equal(p.l, 'es');
  assert.equal(p.o, 'christmas');
  assert.equal(p.g.length, 60);
  assert.equal(p.m.length, 200);
});
