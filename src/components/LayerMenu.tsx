'use client';
import { Layers as Icon } from 'lucide-react';
import { lines } from '@/data/lines';
import { edges } from '@/data/edges';
import type { LineId, Status } from '@/data/types';

export interface Layers {
  lines: Record<LineId, boolean>;
  status: Record<Status, boolean>;
  labels: { station: boolean; all: boolean; interchange: boolean; planned: boolean };
  dark: boolean;
  basemap: boolean;
}

export const defaultLayers: Layers = {
  lines: Object.fromEntries(lines.map((l) => [l.id, true])) as Record<LineId, boolean>,
  status: { operational: true, under_construction: true, planned: true },
  labels: { station: true, all: false, interchange: true, planned: true },
  dark: false,
  basemap: true,
};

function Check({ on, set, text, color }: { on: boolean; set: (v: boolean) => void; text: string; color?: string }) {
  return (
    <label className="flex items-center gap-2 py-0.5">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      {color && <span className="h-3 w-3 rounded-full" style={{ background: color }} />}
      {text}
    </label>
  );
}

type Props = { value: Layers; onChange: (v: Layers) => void; onReset: () => void; open: boolean; setOpen: (v: boolean) => void };

export default function LayerMenu({ value, onChange, onReset, open, setOpen }: Props) {
  const group = <K extends 'lines' | 'status' | 'labels'>(k: K, id: string, v: boolean) => onChange({ ...value, [k]: { ...value[k], [id]: v } });
  const setLines = (on: (l: (typeof lines)[number]) => boolean) =>
    Object.fromEntries(lines.map((l) => [l.id, on(l)])) as Record<LineId, boolean>;
  const action = 'rounded-md border border-current/30 px-2 py-0.5 text-xs';
  return (
    <div className="absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
      <button onClick={() => setOpen(!open)} className="panel flex items-center gap-2 px-3 py-2"><Icon size={18} /> Layers</button>
      {open && (
        <div className="panel sheet text-sm md:max-h-[75dvh] md:w-64">
          <button className="float-right md:hidden" aria-label="Close layers" onClick={() => setOpen(false)}>✕</button>
          <b>Status</b>
          <Check text="Operational" on={value.status.operational} set={(v) => group('status', 'operational', v)} />
          <Check text="Under construction" on={value.status.under_construction} set={(v) => group('status', 'under_construction', v)} />
          <Check text="Planned" on={value.status.planned} set={(v) => group('status', 'planned', v)} />
          <b>Lines</b>
          <div className="my-1 flex flex-wrap gap-1">
            <button className={action} onClick={() => onChange({ ...value, lines: setLines(() => true) })}>Select all</button>
            <button className={action} onClick={() => onChange({ ...value, lines: setLines(() => false) })}>Deselect all</button>
            <button className={action} onClick={() => onChange({ ...value, lines: setLines((l) => l.status === 'operational'), status: { operational: true, under_construction: false, planned: false } })}>Only operational</button>
          </div>
          {lines.map((l) => <Check key={l.id} color={l.color} on={value.lines[l.id]} set={(v) => group('lines', l.id, v)}
            text={edges.some((e) => e.lineId === l.id) ? l.name : `${l.name} (no data yet)`} />)}
          <b>Labels</b>
          <Check text="Stations" on={value.labels.station} set={(v) => onChange({ ...value, labels: { ...value.labels, station: v, all: v && value.labels.all } })} />
          <Check text="Always show all station labels" on={value.labels.all} set={(v) => onChange({ ...value, labels: { ...value.labels, all: v, station: v || value.labels.station } })} />
          <Check text="Interchanges" on={value.labels.interchange} set={(v) => group('labels', 'interchange', v)} />
          <Check text="Under construction / planned" on={value.labels.planned} set={(v) => group('labels', 'planned', v)} />
          <b>Map</b>
          <Check text="Dark map" on={value.dark} set={(v) => onChange({ ...value, dark: v })} />
          <Check text="Show base map" on={value.basemap} set={(v) => onChange({ ...value, basemap: v })} />
          <button className="field mt-2" onClick={onReset}>Reset defaults</button>
        </div>
      )}
    </div>
  );
}
