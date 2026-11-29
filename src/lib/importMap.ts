import type { Db } from '../db/db';
import { mergeShare } from '../db/share';
import { unpackZip } from './backupFormat';
import { writePhotos } from './files';
import { newId } from './id';

/** Importa um arquivo .mapabras (zip) e devolve quantas lojas entraram e quantas já existiam. */
export async function importMapBytes(db: Db, bytes: Uint8Array): Promise<{ added: number; skipped: number }> {
  const { json, photos } = unpackZip(bytes, 'Arquivo de mapa inválido');
  return mergeShare(db, json, photos, async (_name, data) => {
    const stored = `${newId()}.jpg`;
    await writePhotos({ [stored]: data });
    return stored;
  });
}

export const importResultText = (r: { added: number; skipped: number }) =>
  `${r.added} loja(s) adicionada(s), ${r.skipped} já existia(m).`;
