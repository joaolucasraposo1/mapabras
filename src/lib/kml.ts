import type { StoreSummary } from '../db/types';
import { starsText, storeTitle } from './display';

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Gera um KML para importar no Google My Maps: uma pasta (camada) por categoria. */
export function toKml(stores: StoreSummary[], title: string): string {
  const folders = new Map<string, StoreSummary[]>();
  for (const s of stores) {
    const cat = s.categories[0] ?? 'Sem categoria';
    folders.set(cat, [...(folders.get(cat) ?? []), s]);
  }
  const placemark = (s: StoreSummary) => {
    const desc = [starsText(s.stars), s.categories.join(', '), s.innerLocation, s.lastNote].filter(Boolean).join(' · ');
    return [
      '      <Placemark>',
      `        <name>${esc(storeTitle(s))}</name>`,
      `        <description>${esc(desc)}</description>`,
      `        <Point><coordinates>${s.lng},${s.lat},0</coordinates></Point>`,
      '      </Placemark>',
    ].join('\n');
  };
  const body = [...folders.entries()]
    .map(([cat, list]) => `    <Folder>\n      <name>${esc(cat)}</name>\n${list.map(placemark).join('\n')}\n    </Folder>`)
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    '  <Document>',
    `    <name>${esc(title)}</name>`,
    body,
    '  </Document>',
    '</kml>',
    '',
  ].join('\n');
}
