import type { Db } from '../db/db';
import { mergeShare } from '../db/share';
import { readDataZipFile, writePhoto } from './files';
import { newId } from './id';

/**
 * Importa um arquivo .mapabras. As fotos vão sendo gravadas na pasta do app com nomes novos
 * enquanto o arquivo é lido; só as lojas novas ficam ligadas a elas.
 */
export async function importMapFile(db: Db, uri: string): Promise<{ added: number; skipped: number }> {
  const stored = new Map<string, string>();
  const json = await readDataZipFile(
    uri,
    async (name, data) => {
      const local = `${newId()}.jpg`;
      await writePhoto(local, data);
      stored.set(name, local);
    },
    'Arquivo de mapa inválido',
  );
  return mergeShare(db, json, new Set(stored.keys()), async (name) => stored.get(name)!);
}

export const importResultText = (r: { added: number; skipped: number }) =>
  `${r.added} loja(s) adicionada(s), ${r.skipped} já existia(m).`;
