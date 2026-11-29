import { strFromU8, strToU8 } from 'fflate';
import { readZipStream, writeZipStream } from './zipStream';

export type BackupData = {
  format: 'mapabras-backup';
  version: 1;
  exportedAt: number;
  tables: Record<string, Record<string, unknown>[]>;
};

const REMIND_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/** Lembrar de fazer backup quando há lojas e o último backup não existe ou tem mais de 7 dias. */
export function shouldRemindBackup(lastBackupAt: number | null, storeCount: number, now: number): boolean {
  if (storeCount === 0) return false;
  return lastBackupAt == null || now - lastBackupAt > REMIND_AFTER_MS;
}

const DATA_FILE = 'dados.json';
const PHOTO_DIR = 'fotos/';

/**
 * Grava um zip com os dados (dados.json) e as fotos (pasta fotos/), lendo uma foto por vez
 * e entregando os pedaços a `write`. Usado pelo backup e pelo compartilhamento.
 */
export async function writeDataZip(
  json: unknown,
  photoNames: string[],
  readPhoto: (name: string) => Promise<Uint8Array>,
  write: (chunk: Uint8Array) => void,
): Promise<void> {
  await writeZipStream(
    [
      { name: DATA_FILE, read: async () => strToU8(JSON.stringify(json)) },
      ...[...new Set(photoNames)].map((n) => ({ name: PHOTO_DIR + n, read: () => readPhoto(n) })),
    ],
    write,
  );
}

/**
 * Lê um zip em pedaços: entrega cada foto a `onPhoto` assim que chega e devolve o conteúdo de dados.json.
 * Fotos com nomes estranhos (subpastas, "..") são ignoradas.
 */
export async function readDataZip(
  readChunk: () => Promise<Uint8Array | null>,
  onPhoto: (name: string, data: Uint8Array) => Promise<void>,
  invalidMessage: string,
): Promise<unknown> {
  let json: unknown = undefined;
  let found = false;
  try {
    await readZipStream(readChunk, async (path, data) => {
      if (path === DATA_FILE) {
        found = true;
        json = JSON.parse(strFromU8(data));
        return;
      }
      const name = path.slice(PHOTO_DIR.length);
      if (path.startsWith(PHOTO_DIR) && name && !name.includes('/') && !name.includes('..')) {
        await onPhoto(name, data);
      }
    });
  } catch {
    throw new Error(invalidMessage);
  }
  if (!found) throw new Error(invalidMessage);
  return json;
}
