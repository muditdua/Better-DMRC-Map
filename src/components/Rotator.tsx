'use client';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

// Leaflet assumes an unrotated container, so while rotated we drag and zoom ourselves.
export default function Rotator({ angle }: { angle: number }) {
  const map = useMap();
  const rotated = angle % 360 !== 0;

  useEffect(() => {
    map.invalidateSize({ animate: false });
    const anchor = rotated ? 'center' : true;
    map.options.scrollWheelZoom = anchor;
    map.options.touchZoom = anchor;
    map.options.doubleClickZoom = anchor;
  }, [map, rotated]);

  useEffect(() => {
    if (!rotated) return;
    map.dragging.disable();
    const el = map.getContainer();
    const rad = (angle * Math.PI) / 180;
    let last: { x: number; y: number; id: number } | null = null;
    let moved = 0;
    const down = (e: PointerEvent) => {
      moved = 0;
      last = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    };
    const move = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      last = { x: e.clientX, y: e.clientY, id: e.pointerId };
      // Turn the screen movement back into the map's own axes.
      map.panBy([-(dx * Math.cos(rad) + dy * Math.sin(rad)), dx * Math.sin(rad) - dy * Math.cos(rad)], { animate: false });
    };
    const up = () => { last = null; };
    // A drag that ends on a station must not open its card.
    const click = (e: MouseEvent) => { if (moved > 5) e.stopPropagation(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('click', click, true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      map.dragging.enable();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('click', click, true);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [map, angle, rotated]);

  return null;
}
