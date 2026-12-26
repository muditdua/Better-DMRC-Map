'use client';
import { ArrowUpDown, LocateFixed } from 'lucide-react';
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { Station } from '@/data/types';
import { useNearest } from './useNearest';
import { load, save } from '@/lib/storage';
import { edges } from '@/data/edges';
import { lines } from '@/data/lines';
import { stations } from '@/data/stations';
import { isChange, type Hop } from '@/lib/dijkstra';
import { estimateFare } from '@/lib/fare';

export interface Query { from: string; to: string; fewest: boolean; planned: boolean }
const name = (id: string) => stations.find((s) => s.id === id)?.name ?? '';

// Follow the track onward from the last hop. A branching line can give two termini.
function termini(hop: Hop, planned: boolean, seen = new Set([hop.from])): string[] {
  seen.add(hop.to);
  const next = edges
    .filter((e) => e.lineId === hop.edge.lineId && !(e.oneWay && e.to === hop.to) && (planned || e.status === 'operational') && (e.from === hop.to || e.to === hop.to))
    .map((edge) => ({ from: hop.to, to: edge.from === hop.to ? edge.to : edge.from, edge }))
    .filter((n) => !seen.has(n.to) && !isChange(hop, n));
  return next.length ? next.flatMap((n) => termini(n, planned, seen)) : [hop.to];
}

function Picker({ label, text, onText }: { label: string; text: string; onText: (text: string, id: string) => void }) {
  return (
    <input list="stations" placeholder={label} aria-label={label} value={text} className="field"
      onChange={(e) => onText(e.target.value, stations.find((s) => s.name.toLowerCase() === e.target.value.toLowerCase())?.id ?? '')} />
  );
}

// Text lives beside the station id so Swap can exchange both, including half-typed text.
function useFields(query: Query) {
  const [fields, setFields] = useState({ from: { id: query.from, text: name(query.from) }, to: { id: query.to, text: name(query.to) } });
  const stale = (k: 'from' | 'to') => query[k] !== fields[k].id;
  if (stale('from') || stale('to')) {
    setFields({
      from: stale('from') ? { id: query.from, text: name(query.from) } : fields.from,
      to: stale('to') ? { id: query.to, text: name(query.to) } : fields.to,
    });
  }
  return [fields, setFields] as const;
}

type Trip = { from: string; to: string };
const same = (a: Trip, b: Trip) => a.from === b.from && a.to === b.to;

function useTrips(query: Query, found: boolean) {
  const [trips, setTrips] = useState<{ saved: Trip[]; recent: Trip[] }>({ saved: [], recent: [] });
  const update = (change: (t: typeof trips) => typeof trips) =>
    setTrips((old) => { const next = change(old); save('metro-trips', next); return next; });
  useEffect(() => { setTrips(load('metro-trips', { saved: [], recent: [] })); }, []);
  useEffect(() => {
    const trip = { from: query.from, to: query.to };
    if (found) update((t) => ({ ...t, recent: [trip, ...t.recent.filter((r) => !same(r, trip))].slice(0, 3) }));
  }, [query.from, query.to, found]);
  const isSaved = trips.saved.some((t) => same(t, query));
  const toggle = () => update((t) => ({ ...t, saved: isSaved ? t.saved.filter((s) => !same(s, query)) : [{ from: query.from, to: query.to }, ...t.saved].slice(0, 3) }));
  const chips = [...trips.saved, ...trips.recent.filter((r) => !trips.saved.some((s) => same(s, r)))]
    .filter((t) => name(t.from) && name(t.to)).slice(0, 3);
  return { chips, isSaved, toggle, starred: (t: Trip) => trips.saved.some((s) => same(s, t)) };
}

type Props = { query: Query; onChange: Dispatch<SetStateAction<Query>>; onLocate: (station: Station) => void; route: Hop[] | null; open: boolean; setOpen: (v: boolean) => void };

export default function RoutePlanner({ query, onChange, onLocate, route, open, setOpen }: Props) {
  const { chips, isSaved, toggle, starred } = useTrips(query, !!route);
  // Functional update: the reply can arrive after other fields have changed.
  const { locate, locating, status } = useNearest((station) => {
    onChange((q) => ({ ...q, from: station.id }));
    onLocate(station);
  });
  const [fields, setFields] = useFields(query);
  const [turns, setTurns] = useState(0);
  const type = (k: 'from' | 'to') => (text: string, id: string) => {
    setFields((f) => ({ ...f, [k]: { id, text } }));
    onChange((q) => ({ ...q, [k]: id }));
  };
  const swap = () => {
    setTurns((n) => n + 1);
    setFields((f) => ({ from: f.to, to: f.from }));
    onChange((q) => ({ ...q, from: q.to, to: q.from }));
  };
  const legs: Hop[][] = [];
  for (const h of route ?? []) {
    const leg = legs.at(-1);
    if (leg && !isChange(leg.at(-1)!, h)) leg.push(h); else legs.push([h]);
  }
  const minutes = Math.round((route ?? []).reduce((t, h) => t + h.edge.timeMinutes, 0));
  // Walks are free; Aqua and Airport Express are ticketed separately.
  const km = (route ?? []).filter((h) => !['walk', 'aqua', 'airport', 'rapid'].includes(h.edge.lineId)).reduce((t, h) => t + h.edge.distanceKm, 0);
  const separate = ['airport', 'aqua', 'rapid'].filter((id) => route?.some((h) => h.edge.lineId === id)).map((id) => lines.find((l) => l.id === id)!.name);
  const rides = legs.filter((leg) => leg[0].edge.lineId !== 'walk').length;
  return (
    !open ? (
      <button className="panel absolute bottom-8 left-3 z-[1000] px-4 py-2 text-sm font-semibold md:bottom-auto md:top-3" onClick={() => setOpen(true)}>Route planner ▸</button>
    ) : (
    <div className="panel sheet text-sm md:absolute md:left-3 md:top-3 md:z-[1000] md:max-h-[90dvh] md:w-80">
      <button className="w-full text-left font-semibold" onClick={() => setOpen(false)}>Route planner ▾</button>
        <div className="mt-2 space-y-2">
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {chips.map((t) => (
                <button key={`${t.from}-${t.to}`} className="rounded-full border border-current/30 px-2 py-0.5 text-xs" onClick={() => onChange({ ...query, ...t })}>
                  {starred(t) ? '★ ' : ''}{name(t.from)} → {name(t.to)}
                </button>
              ))}
            </div>
          )}
          {route && <button className="field" aria-pressed={isSaved} onClick={toggle}>{isSaved ? '★ Saved (tap to remove)' : '☆ Save this route'}</button>}
          {(query.from || query.to) && <button className="field" onClick={() => onChange({ ...query, from: '', to: '' })}>Clear route</button>}
          <datalist id="stations">{stations.map((s) => <option key={s.id} value={s.name} />)}</datalist>
          <Picker label="From" text={fields.from.text} onText={type('from')} />
          <Picker label="To" text={fields.to.text} onText={type('to')} />
          <div className="flex gap-2">
            <button type="button" className="field flex justify-center gap-1" onClick={swap}><ArrowUpDown size={16} className="transition-transform duration-200" style={{ rotate: `${turns * 180}deg` }} />Swap</button>
            <button type="button" className="field flex justify-center gap-1 disabled:opacity-60" onClick={locate} disabled={locating}><LocateFixed size={16} className={locating ? 'animate-pulse' : ''} />{locating ? 'Locating...' : 'Nearest'}</button>
          </div>
          {status && <p role="status" className="text-xs">{status}</p>}
          <select className="field" value={String(query.fewest)} onChange={(e) => onChange({ ...query, fewest: e.target.value === 'true' })}>
            <option value="false">Fastest route</option><option value="true">Minimum interchanges</option>
          </select>
          <select className="field" value={String(query.planned)} onChange={(e) => onChange({ ...query, planned: e.target.value === 'true' })}>
            <option value="false">Operational only</option><option value="true">Include under construction / planned</option>
          </select>
          {query.from && query.to && query.from !== query.to && !route && <p>No route in the data loaded so far.</p>}
          {legs.length > 0 && (
            <>
              <p className="font-semibold">About {minutes} min {km > 0 && ` · about ₹${estimateFare(km)}`} · {Math.max(rides - 1, 0)} interchange(s)</p>
              {separate.length > 0 && <p>Separate ticket for {separate.join(' and ')} (fare not included).</p>}
              {legs.map((leg, i) => {
                if (leg[0].edge.lineId === 'walk') {
                  return <div key={i} className="border-l-4 border-dotted pl-3">Walk from {name(leg[0].from)} to {name(leg.at(-1)!.to)}</div>;
                }
                const line = lines.find((l) => l.id === leg[0].edge.lineId);
                // A ring has no terminus, so name the next stop to show the direction.
                const onRing = leg.some((h) => h.edge.oneWay) || (line?.id === 'pink' && !leg.some((h) => [h.from, h.to].includes('gokulpuri')));
                const towards = onRing ? `${name(leg[0].to)} (loop)` : termini(leg.at(-1)!, query.planned).map(name).join(' / ');
                return (
                  <div key={i} className="border-l-4 pl-3" style={{ borderColor: line?.color }}>
                    <b>{line?.name}</b> towards {towards}
                    <div>Board: {name(leg[0].from)}</div>
                    <div>{leg.length} stop(s)</div>
                    <div>Alight: {name(leg.at(-1)!.to)}</div>
                  </div>
                );
              })}
            </>
          )}
        </div>
    </div>
    )
  );
}
