'use client';
import { Settings, X } from 'lucide-react';
import { useState } from 'react';
import { edges } from '@/data/edges';
import { stations } from '@/data/stations';
import { DEFAULT_PREFS, PENALTY, type Prefs } from '@/lib/prefs';
import { save } from '@/lib/storage';
import DisplayTab from './DisplayTab';

const walked = new Set(edges.filter((e) => e.lineId === 'walk').flatMap((e) => [e.from, e.to]));
const hubs = stations.filter((s) => s.status === 'operational' && (s.isInterchange || walked.has(s.id)));
const name = (id: string) => stations.find((s) => s.id === id)?.name ?? id;

function StationList({ label, ids, onChange }: { label: string; ids: string[]; onChange: (ids: string[]) => void }) {
  const [text, setText] = useState('');
  return (
    <>
      <div className="flex flex-wrap gap-1">
        {ids.map((id) => (
          <button key={id} type="button" className="rounded-full border border-current/30 px-2 py-1 text-xs" aria-label={`Remove ${name(id)}`} onClick={() => onChange(ids.filter((x) => x !== id))}>{name(id)} ×</button>
        ))}
        {!ids.length && <span className="opacity-70">None</span>}
      </div>
      <input className="field" list="hubs" aria-label={label} placeholder={label} value={text}
        onChange={(e) => {
          const hit = hubs.find((s) => s.name.toLowerCase() === e.target.value.toLowerCase());
          if (!hit) return setText(e.target.value);
          if (!ids.includes(hit.id)) onChange([...ids, hit.id]);
          setText('');
        }} />
    </>
  );
}

type Props = { open: boolean; setOpen: (v: boolean) => void; prefs: Prefs; onChange: (p: Prefs) => void; onResetAll: () => void };

export default function SettingsPanel({ open, setOpen, prefs, onChange, onResetAll }: Props) {
  const [tab, setTab] = useState<'crowded' | 'walks' | 'display' | 'data'>('crowded');
  const [note, setNote] = useState('');
  return (
    <>
      <button type="button" className="panel absolute right-[7.5rem] top-3 z-[900] p-2.5" aria-label="Settings" onClick={() => setOpen(true)}><Settings size={20} /></button>
      {open && (
        <div className="fixed inset-0 z-[1300] flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Settings" className="panel settings-box text-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Settings</h2>
              <button type="button" aria-label="Close settings" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-1 sm:grid-cols-4">
              {([['crowded', 'Crowded'], ['walks', 'Long walks'], ['display', 'Display & Access'], ['data', 'Data & reset']] as const).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`flex-1 rounded-full border border-current/30 px-2 py-1 text-xs ${tab === key ? 'bg-blue-600 text-white' : ''}`}>{label}</button>
              ))}
            </div>
            <datalist id="hubs">{hubs.map((s) => <option key={s.id} value={s.name} />)}</datalist>
            {tab === 'crowded' && (
              <>
                <p className="opacity-70">Used when “Avoid crowded interchanges” is ticked in the planner.</p>
                <StationList label="Add a crowded interchange" ids={prefs.crowded} onChange={(crowded) => onChange({ ...prefs, crowded })} />
                <label className="block">Penalty strength
                  <select className="field" value={prefs.strength} onChange={(e) => onChange({ ...prefs, strength: e.target.value as Prefs['strength'] })}>
                    {Object.keys(PENALTY).map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
                  </select>
                </label>
                <button type="button" className="field" onClick={() => onChange({ ...prefs, crowded: DEFAULT_PREFS.crowded, strength: DEFAULT_PREFS.strength })}>Reset to defaults</button>
              </>
            )}
            {tab === 'walks' && (
              <>
                <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.avoidLongWalks} onChange={(e) => onChange({ ...prefs, avoidLongWalks: e.target.checked })} />Avoid long-walk interchanges</label>
                <StationList label="Add a long-walk station" ids={prefs.longWalks} onChange={(longWalks) => onChange({ ...prefs, longWalks })} />
                <button type="button" className="field" onClick={() => onChange({ ...prefs, longWalks: DEFAULT_PREFS.longWalks, avoidLongWalks: false })}>Reset to defaults</button>
              </>
            )}
            {tab === 'display' && <DisplayTab prefs={prefs} onChange={onChange} />}
            {tab === 'data' && (
              <>
                <button type="button" className="field !border-red-500/30 text-red-400 hover:bg-red-500/10" onClick={() => { save('metro-trips', { saved: [], recent: [] }); window.dispatchEvent(new Event('metro-trips-cleared')); setNote('Saved and recent routes cleared.'); }}>Clear saved & recent routes</button>
                <button type="button" className="field" onClick={async () => {
                  try { await caches.delete('metro-tiles-v1'); setNote('Cached map tiles cleared.'); } catch { setNote('This browser would not clear the cache.'); }
                }}>Clear cached map tiles</button>
                <button type="button" className="field !border-red-500/30 text-red-400 hover:bg-red-500/10" onClick={() => { onResetAll(); setNote('All settings reset.'); }}>Reset all settings to default</button>
                <p role="status">{note}</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
