'use client';
import { Info, Star, X } from 'lucide-react';
import { Fragment, useState } from 'react';
import { edges } from '@/data/edges';
import { lines } from '@/data/lines';
import { stations } from '@/data/stations';
import { isChange, type Hop } from '@/lib/dijkstra';
import { fareBreakdown, rupees, type Ticket } from '@/lib/fare';
import { CROWDED, transferAt } from '@/lib/transfers';
import { changeCount, summaryText, tripStats } from '@/lib/trip';
import type { Query } from './RoutePlanner';
import ShareButton from './ShareButton';

const name = (id: string) => stations.find((s) => s.id === id)?.name ?? '';
const TICKETS = [['token', 'Token'], ['card', 'Smart Card'], ['offPeak', 'Off-peak']] as const;

// Follow the track onward from the last hop. A branching line can give two termini.
function termini(hop: Hop, planned: boolean, seen = new Set([hop.from])): string[] {
  seen.add(hop.to);
  const next = edges
    .filter((e) => e.lineId === hop.edge.lineId && !(e.oneWay && e.to === hop.to) && (planned || e.status === 'operational') && (e.from === hop.to || e.to === hop.to))
    .map((edge) => ({ from: hop.to, to: edge.from === hop.to ? edge.to : edge.from, edge }))
    .filter((n) => !seen.has(n.to) && !isChange(hop, n));
  return next.length ? next.flatMap((n) => termini(n, planned, seen)) : [hop.to];
}

<<<<<<< HEAD
export interface Avoidance {
  excluded: string[];
  exclude: (id: string) => void;
  include: (id: string) => void;
  reset: () => void;
  markCrowded: (id: string) => void;
}

export interface RouteCardProps {
  avoidance: Avoidance;
=======
export interface RouteCardProps {
>>>>>>> 7cd7144c439a11ad155b9d44e425d8915df83f26
  query: Query;
  onChange: (q: Query) => void;
  route: Hop[];
  options: { fastest: Hop[] | null; fewest: Hop[] | null } | null;
  isSaved: boolean;
  onToggleSaved: () => void;
}

/** Header stays put; fares and legs scroll beneath it. */
<<<<<<< HEAD
export default function RouteCard({ query, onChange, route, options, avoidance, isSaved, onToggleSaved }: RouteCardProps) {
  const [ticket, setTicket] = useState<Ticket>('token');
  const [info, setInfo] = useState(false);
  const [menu, setMenu] = useState('');
  const avoidMenu = (id: string) => (
    <span className="block">
      <button type="button" aria-expanded={menu === id} className="rounded-full border border-current/30 px-2 text-xs" onClick={() => setMenu(menu === id ? '' : id)}>Avoid</button>
      {menu === id && (
        <span className="mt-1 block space-y-1">
          <button type="button" className="field text-xs" onClick={() => { setMenu(''); avoidance.exclude(id); }}>Avoid {name(id)} for this route</button>
          <button type="button" className="field text-xs" onClick={() => { setMenu(''); avoidance.markCrowded(id); }}>Always mark as crowded</button>
        </span>
      )}
    </span>
  );
=======
export default function RouteCard({ query, onChange, route, options, isSaved, onToggleSaved }: RouteCardProps) {
  const [ticket, setTicket] = useState<Ticket>('token');
  const [info, setInfo] = useState(false);
>>>>>>> 7cd7144c439a11ad155b9d44e425d8915df83f26
  const stats = tripStats(route);
  const fare = stats.km > 0 ? fareBreakdown(stats.km) : null;
  const { fastest, fewest } = options ?? {};
  const differ = !!fastest && !!fewest && fastest.map((h) => h.to).join() !== fewest.map((h) => h.to).join();
  const crowded = stats.changes.filter((id) => CROWDED.has(id));

  return (
    <div className="flex min-h-0 flex-col">
      <div className="shrink-0 space-y-2 border-b border-current/15 pb-2">
<<<<<<< HEAD
        {avoidance.excluded.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {avoidance.excluded.map((id) => <button key={id} type="button" className="rounded-full border border-amber-500 px-2" onClick={() => avoidance.include(id)}>Avoiding: {name(id)} ×</button>)}
            <button type="button" className="underline" onClick={avoidance.reset}>Reset exclusions</button>
          </div>
        )}
=======
>>>>>>> 7cd7144c439a11ad155b9d44e425d8915df83f26
        <div>
          <h2 className="text-base font-semibold leading-tight">{name(query.from)} → {name(query.to)}</h2>
          <p className="opacity-80">About {stats.minutes} min · {changeCount(stats.changes.length)}</p>
        </div>
        <div className="flex flex-wrap gap-1 [&>button]:w-auto [&>button]:flex-1 [&>button]:items-center [&>button]:whitespace-nowrap [&>button]:text-xs">
          <button type="button" className="field flex justify-center gap-1" aria-pressed={isSaved} onClick={onToggleSaved}>
            <Star size={16} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save'}
          </button>
          <ShareButton text={summaryText(query.from, query.to, stats, fare, name)} />
          <button type="button" className="field flex justify-center gap-1" onClick={() => onChange({ ...query, from: '', to: '' })}>
            <X size={16} />Clear route
          </button>
        </div>
        {differ && (
          <div className="flex gap-1">
            {([[false, 'Fastest', fastest], [true, 'Fewest changes', fewest]] as const).map(([value, label, path]) => {
              const s = tripStats(path!);
              const on = query.fewest === value;
              return (
                <button key={label} type="button" aria-pressed={on} onClick={() => onChange({ ...query, fewest: value })}
                  className={`flex-1 rounded-full border px-2 py-1 text-xs ${on ? 'border-blue-500 font-semibold text-blue-500' : 'border-current/30'}`}>
                  {label}<br />{s.minutes} min · {changeCount(s.changes.length)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="scroll-thin min-h-0 space-y-2 overflow-y-auto pt-2">
        {fare && (
          <div>
            <div className="flex items-center gap-1">
              <div className="flex flex-1 rounded-full border border-current/30 p-0.5" role="group" aria-label="Ticket type">
                {TICKETS.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={ticket === key} onClick={() => setTicket(key)}
                    className={`flex-1 whitespace-nowrap rounded-full px-1 py-1 text-xs ${ticket === key ? 'bg-blue-600 font-semibold text-white' : ''}`}>
                    {label}{ticket === key && ` ${rupees(fare[key])}`}
                  </button>
                ))}
              </div>
              <button type="button" className="rounded-full p-1" aria-label="Fare rules" title="Fare rules" aria-expanded={info} onClick={() => setInfo(!info)}><Info size={16} /></button>
            </div>
            {info && <p className="mt-1 text-xs opacity-70">Estimated from distance. Off-peak: Smart Card before 8 am, 12–5 pm and after 9 pm, Mon–Sat. Sunday fares apply automatically; national holidays are not detected.</p>}
          </div>
        )}
        {stats.separate.length > 0 && <p className="text-xs">Separate ticket for {stats.separate.join(' and ')} (fare not included).</p>}
        {query.avoid && crowded.length > 0 && <p className="text-xs">No sensible way round {crowded.map(name).join(' and ')} for this trip.</p>}
        {stats.legs.map((leg, i) => {
          if (leg[0].edge.lineId === 'walk') {
            const walk = Math.round(leg.reduce((t, h) => t + h.edge.timeMinutes, 0));
<<<<<<< HEAD
            return <div key={i} className="border-l-4 border-dotted border-amber-500 pl-3"><b className="text-amber-600">Long transfer · walk ~{walk} min</b><div>{name(leg[0].from)} to {name(leg.at(-1)!.to)}</div>{avoidMenu(leg[0].from)}</div>;
=======
            return <div key={i} className="border-l-4 border-dotted border-amber-500 pl-3"><b className="text-amber-600">Long transfer · walk ~{walk} min</b><div>{name(leg[0].from)} to {name(leg.at(-1)!.to)}</div></div>;
>>>>>>> 7cd7144c439a11ad155b9d44e425d8915df83f26
          }
          const before = stats.legs[i - 1];
          const change = before && before[0].edge.lineId !== 'walk' ? transferAt(leg[0].from) : null;
          const line = lines.find((l) => l.id === leg[0].edge.lineId);
          // A ring has no terminus, so name the next stop to show the direction.
          const onRing = leg.some((h) => h.edge.oneWay) || (line?.id === 'pink' && !leg.some((h) => [h.from, h.to].includes('gokulpuri')));
          const towards = onRing ? `${name(leg[0].to)} (loop)` : termini(leg.at(-1)!, query.planned).map(name).join(' / ');
          return (
            <Fragment key={i}>
<<<<<<< HEAD
              {change && <div className={`pl-3 text-xs ${change.note ? 'font-semibold text-amber-600' : ''}`}>Change at {name(leg[0].from)}: walk ~{change.minutes} min{change.note && ` · ${change.note}`} {avoidMenu(leg[0].from)}</div>}
=======
              {change && <p className={`pl-3 text-xs ${change.note ? 'font-semibold text-amber-600' : 'opacity-70'}`}>Change at {name(leg[0].from)}: walk ~{change.minutes} min{change.note && ` · ${change.note}`}</p>}
>>>>>>> 7cd7144c439a11ad155b9d44e425d8915df83f26
              <div className="rounded-r-lg border-l-4 bg-current/5 py-1 pl-3 pr-2" style={{ borderColor: line?.color }}>
                <b>{line?.name}</b> <span className="text-xs opacity-70">· {leg.length} stop{leg.length === 1 ? '' : 's'}</span>
                <div className="text-xs opacity-70">towards {towards}</div>
                <div>Board: {name(leg[0].from)}</div>
                <div>Alight: {name(leg.at(-1)!.to)}</div>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
