'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { edges } from '@/data/edges';
import { lines } from '@/data/lines';
import { stations } from '@/data/stations';
import { findRoute } from '@/lib/dijkstra';
import { load, save } from '@/lib/storage';
import { DEFAULT_PREFS, PENALTY, type Prefs } from '@/lib/prefs';
import SettingsPanel from './SettingsPanel';
import LayerMenu, { defaultLayers } from './LayerMenu';
import RoutePlanner, { type Query } from './RoutePlanner';

const MetroMap = dynamic(() => import('./MetroMap'), { ssr: false, loading: () => <p className="p-6">Loading map…</p> });

export default function MetroApp() {
  const [layers, setLayers] = useState(defaultLayers);
  const [query, setQuery] = useState<Query>({ from: '', to: '', fewest: false, planned: false, avoid: false });
  const [selected, setSelected] = useState('');
  const [settings, setSettings] = useState(false);
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);
  const [open, setOpen] = useState({ layers: false, route: false });
  const [ready, setReady] = useState(false);
  // On phones only one drawer is open at a time.
  const show = (which: 'layers' | 'route', value: boolean) =>
    setOpen((o) => (value && window.innerWidth < 768 ? { layers: false, route: false, [which]: true } : { ...o, [which]: value }));

  // Read saved settings and the shared URL only after mount, so server and client HTML match.
  useEffect(() => {
    const saved = load<{ layers?: Partial<typeof defaultLayers>; fewest?: boolean; planned?: boolean; avoid?: boolean }>('metro-settings', {});
    const l = saved.layers ?? {};
    setLayers({ ...defaultLayers, ...l, lines: { ...defaultLayers.lines, ...l.lines }, status: { ...defaultLayers.status, ...l.status }, labels: { ...defaultLayers.labels, ...l.labels } });
    const url = new URLSearchParams(location.search);
    const valid = (id: string | null) => stations.some((s) => s.id === id);
    const from = url.get('from'), to = url.get('to');
    const shared = valid(from) && valid(to);
    setQuery({
      from: shared ? from! : '', to: shared ? to! : '',
      fewest: shared ? url.get('mode') === 'minInterchanges' : !!saved.fewest,
      planned: shared ? url.get('planned') === '1' : !!saved.planned,
      avoid: shared ? url.get('avoid') === '1' : !!saved.avoid,
    });
    if (window.innerWidth >= 768 || shared) setOpen({ layers: false, route: true });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    save('metro-settings', { layers, fewest: query.fewest, planned: query.planned, avoid: query.avoid });
    const params = query.from && query.to
      ? `?from=${query.from}&to=${query.to}&mode=${query.fewest ? 'minInterchanges' : 'fastest'}&planned=${query.planned ? 1 : 0}${query.avoid ? '&avoid=1' : ''}`
      : '';
    window.history.replaceState(null, '', location.pathname + params);
  }, [ready, layers, query]);

  useEffect(() => {
    document.documentElement.style.colorScheme = layers.dark ? 'dark' : 'light';
  }, [layers.dark]);

  // Escape closes the top-most thing: station card, then drawer, then route.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (settings) setSettings(false);
      else if (selected) setSelected('');
      else if (open.layers || open.route) setOpen({ layers: false, route: false });
      else setQuery((q) => ({ ...q, from: '', to: '' }));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [selected, open, settings]);

  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [excluded, setExcluded] = useState<string[]>([]);
  useEffect(() => { setPrefs({ ...DEFAULT_PREFS, ...load<Partial<Prefs>>('metro-prefs', {}) }); }, []);
  const changePrefs = (next: Prefs) => { setPrefs(next); save('metro-prefs', next); };
  // Exclusions belong to one trip.
  useEffect(() => { setExcluded([]); }, [query.from, query.to]);
  const resetAll = () => { changePrefs(DEFAULT_PREFS); setLayers(defaultLayers); setExcluded([]); setQuery((q) => ({ ...q, fewest: false, planned: false, avoid: false })); };
  const avoidance = {
    excluded,
    exclude: (id: string) => { setExcluded((x) => (x.includes(id) ? x : [...x, id])); setSelected(''); },
    include: (id: string) => setExcluded((x) => x.filter((v) => v !== id)),
    reset: () => setExcluded([]),
    markCrowded: (id: string) => {
      if (!prefs.crowded.includes(id)) changePrefs({ ...prefs, crowded: [...prefs.crowded, id] });
      setQuery((q) => ({ ...q, avoid: true })); setSelected('');
    },
  };
  // Both variants are computed so they can be compared; switching tabs reuses them.
  const options = useMemo(() => {
    if (!query.from || !query.to || query.from === query.to) return null;
    const usable = query.planned ? edges : edges.filter((e) => e.status === 'operational');
    const find = (fewest: boolean) => findRoute(usable, query.from, query.to, {
      fewest, avoidCrowds: query.avoid, crowdedIds: prefs.crowded, crowdedPenalty: PENALTY[prefs.strength],
      longWalkIds: prefs.longWalks, avoidLongWalks: prefs.avoidLongWalks, excludedIds: excluded,
    });
    return { fastest: find(false), fewest: find(true) };
  }, [query.from, query.to, query.planned, query.avoid, prefs, excluded]);
  const route = (query.fewest ? options?.fewest : options?.fastest) ?? null;
  // The card closes itself if its station is hidden by the layer toggles.
  const s = stations.find((x) => x.id === selected && x.lineIds.some((l) => layers.lines[l]) && layers.status[x.status]);
  return (
    <main className={`relative h-dvh w-full ${layers.dark ? 'dark-ui' : ''}`}>
      <MetroMap focus={focus} layers={layers} route={route} onSelect={setSelected} />
      <RoutePlanner open={open.route} setOpen={(v) => show('route', v)} query={query} onChange={setQuery} route={route} options={options} avoidance={avoidance}
        onLocate={({ lat, lng }) => { if (!query.to) setFocus({ lat, lng }); }} />
      {route && (
        <button className="panel absolute left-3 top-3 z-[900] px-4 py-2 text-sm font-semibold md:left-1/2 md:-translate-x-1/2"
          onClick={() => setQuery((q) => ({ ...q, from: '', to: '' }))}>✕ Clear route</button>
      )}
      <SettingsPanel open={settings} setOpen={setSettings} prefs={prefs} onChange={changePrefs} onResetAll={resetAll} />
      <LayerMenu open={open.layers} setOpen={(v) => show('layers', v)} value={layers} onChange={setLayers}
        onReset={() => { setLayers(defaultLayers); setQuery((q) => ({ ...q, fewest: false, planned: false, avoid: false })); }} />
      {s && (
        <div className="panel absolute left-1/2 top-16 z-[1100] w-72 -translate-x-1/2 p-3 text-sm">
          <button className="float-right" aria-label="Close" onClick={() => setSelected('')}>✕</button>
          <b>{s.name}</b>
          <p>{s.lineIds.map((id) => lines.find((l) => l.id === id)?.name).join(', ')}</p>
          <p>{s.status.replace('_', ' ')} · Phase {s.phase}</p>
          {s.openedDate && <p>Opened {s.openedDate}</p>}
          {s.notes && <p>{s.notes}</p>}
          {route && s.isInterchange && s.id !== query.from && s.id !== query.to && (
            <div className="mt-2 space-y-1">
              <button className="field" onClick={() => avoidance.exclude(s.id)}>Avoid {s.name} for this route</button>
              <button className="field" onClick={() => avoidance.markCrowded(s.id)}>Always mark as crowded</button>
            </div>
          )}
          <div className="mt-2 flex gap-2">
            <button className="field" onClick={() => { setQuery({ ...query, from: s.id }); setSelected(''); }}>Start here</button>
            <button className="field" onClick={() => { setQuery({ ...query, to: s.id }); setSelected(''); }}>End here</button>
          </div>
        </div>
      )}
    </main>
  );
}
