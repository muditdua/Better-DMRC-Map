import assert from 'node:assert/strict';
import { test } from 'node:test';
import { edges } from '../src/data/edges';
import { stations } from '../src/data/stations';
import { findRoute, type Hop, type RouteOptions } from '../src/lib/dijkstra';
import { tripStats } from '../src/lib/trip';

const live = edges.filter((e) => e.status === 'operational');
const go = (from: string, to: string, options?: RouteOptions, graph = live) => {
  const route = findRoute(graph, from, to, options);
  assert.ok(route, `no route ${from} → ${to}`);
  return route;
};
const via = (route: Hop[]) => [route[0].from, ...route.map((h) => h.to)];

test('every edge joins known stations', () => {
  const ids = new Set(stations.map((s) => s.id));
  assert.deepEqual(edges.filter((e) => !ids.has(e.from) || !ids.has(e.to)), []);
});

test('Magenta Line stays in two sections', () => {
  const [a, b] = ['krishna-park-extension', 'deepali-chowk'];
  assert.ok(!live.some((e) => [e.from, e.to].includes(a) && [e.from, e.to].includes(b)));
  assert.equal(findRoute(live.filter((e) => e.lineId === 'magenta'), a, b), null);
  assert.ok(go(a, b).some((h) => h.edge.lineId !== 'magenta'));
  assert.ok(go(a, b, {}, edges).every((h) => h.edge.lineId === 'magenta'), 'planned mode uses the gap');
});

test('Blue Line branches need a change at Yamuna Bank', () => {
  assert.deepEqual(tripStats(go('vaishali', 'noida-electronic-city')).changes, ['yamuna-bank']);
  assert.deepEqual(tripStats(go('dwarka-sector-21', 'vaishali', { fewest: true })).changes, []);
  assert.deepEqual(tripStats(go('dwarka-sector-21', 'noida-electronic-city', { fewest: true })).changes, []);
});

test('Rapid Metro joins at Sikanderpur and its loop is one-way', () => {
  const route = go('sector-55-56', 'rajiv-chowk');
  assert.deepEqual(tripStats(route).changes, ['sikanderpur']);
  assert.ok(via(go('cyber-city', 'sikanderpur')).includes('dlf-phase-3'));
  assert.ok(!via(go('sikanderpur', 'cyber-city')).includes('dlf-phase-3'));
});

test('Pink Line ring works in both directions', () => {
  const ring = live.filter((e) => e.lineId === 'pink' && ![e.from, e.to].includes('gokulpuri') && !['shiv-vihar', 'johri-enclave'].includes(e.to));
  const first = via(go('majlis-park', 'maujpur-babarpur', {}, ring));
  // Cut the first way round: the other way must still get there.
  const cut = ring.filter((e) => !([e.from, e.to].includes(first[0]) && [e.from, e.to].includes(first[1])));
  const second = via(go('majlis-park', 'maujpur-babarpur', {}, cut));
  assert.notEqual(first[1], second[1]);
});

test('avoiding crowds moves the change away from a hub when it can', () => {
  const normal = tripStats(go('rithala', 'hauz-khas'));
  const calm = tripStats(go('rithala', 'hauz-khas', { avoidCrowds: true }));
  assert.ok(normal.changes.includes('kashmere-gate'));
  assert.ok(!calm.changes.some((id) => ['kashmere-gate', 'rajiv-chowk'].includes(id)), calm.changes.join());
});

test('excluded interchanges are routed around, or give no route', () => {
  const route = go('rithala', 'hauz-khas', { excludedIds: ['kashmere-gate'] });
  assert.ok(!tripStats(route).changes.includes('kashmere-gate'));
  const around = findRoute(live, 'vaishali', 'noida-electronic-city', { excludedIds: ['yamuna-bank'] });
  assert.ok(!around || !tripStats(around).changes.includes('yamuna-bank'));
  assert.equal(findRoute(live, 'rithala', 'depot-station', { excludedIds: ['noida-sector-52'] }), null);
});

test('custom crowded and long-walk penalties change the route', () => {
  const usual = tripStats(go('rithala', 'lajpat-nagar')).changes[0];
  const crowded = go('rithala', 'lajpat-nagar', { avoidCrowds: true, crowdedIds: [usual], crowdedPenalty: 1000 });
  assert.ok(!tripStats(crowded).changes.includes(usual));
  const walked = go('rithala', 'lajpat-nagar', { avoidLongWalks: true, longWalkIds: ['netaji-subhash-place'] });
  assert.equal(usual, 'netaji-subhash-place');
  assert.ok(!tripStats(walked).changes.includes(usual));
});
