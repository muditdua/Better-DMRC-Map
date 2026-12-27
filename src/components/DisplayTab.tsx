'use client';
import { useState } from 'react';
import { stations } from '@/data/stations';
import type { Prefs } from '@/lib/prefs';

const open = stations.filter((s) => s.status === 'operational');
const name = (id: string) => open.find((s) => s.id === id)?.name ?? '';

function StationPick({ label, id, onPick }: { label: string; id: string; onPick: (id: string) => void }) {
  const [text, setText] = useState(name(id));
  return (
    <label className="block">{label} station
      <input className="field" list="all-stations" value={text} placeholder="Type a station name"
        onChange={(e) => {
          setText(e.target.value);
          const hit = open.find((s) => s.name.toLowerCase() === e.target.value.toLowerCase());
          if (hit || !e.target.value) onPick(hit?.id ?? '');
        }} />
    </label>
  );
}

export default function DisplayTab({ prefs, onChange }: { prefs: Prefs; onChange: (p: Prefs) => void }) {
  const check = (key: 'reducedMotion' | 'haptics' | 'wakeLock', label: string) => (
    <label className="flex items-center gap-2"><input type="checkbox" checked={prefs[key]} onChange={(e) => onChange({ ...prefs, [key]: e.target.checked })} />{label}</label>
  );
  const select = (key: 'halo' | 'labelSize' | 'dimming', label: string, options: [string, string][]) => (
    <label className="block">{label}
      <select className="field" value={prefs[key]} onChange={(e) => onChange({ ...prefs, [key]: e.target.value })}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );
  return (
    <>
      {check('reducedMotion', 'Reduce motion')}
      {check('haptics', 'Haptic feedback (supported phones)')}
      {check('wakeLock', 'Keep screen awake while a route is open')}
      {select('halo', 'Route halo thickness', [['standard', 'Standard'], ['thick', 'Thick'], ['extra', 'Extra thick']])}
      {select('labelSize', 'Station label size', [['small', 'Small'], ['default', 'Default'], ['large', 'Large']])}
      {select('dimming', 'Dimming of other lines', [['subtle', 'Subtle'], ['balanced', 'Balanced'], ['focus', 'Focus']])}
      <datalist id="all-stations">{open.map((s) => <option key={s.id} value={s.name} />)}</datalist>
      <StationPick label="Home" id={prefs.home} onPick={(home) => onChange({ ...prefs, home })} />
      <StationPick label="Work" id={prefs.work} onPick={(work) => onChange({ ...prefs, work })} />
    </>
  );
}
