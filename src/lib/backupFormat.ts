import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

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

/** Junta os dados (dados.json) e as fotos (pasta fotos/) num único zip. */
export function packZip(json: unknown, photos: Record<string, Uint8Array>): Uint8Array {
  const files: Record<string, Uint8Array> = { [DATA_FILE]: strToU8(JSON.stringify(json)) };
  for (const [name, bytes] of Object.entries(photos)) files[PHOTO_DIR + name] = bytes;
  return zipSync(files, { level: 0 });
}

export function unpackZip(
  bytes: Uint8Array,
  invalidMessage = 'Arquivo de backup inválido',
): { json: unknown; photos: Record<string, Uint8Array> } {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error(invalidMessage);
  }
  if (!files[DATA_FILE]) throw new Error(invalidMessage);
  let json: unknown;
  try {
    json = JSON.parse(strFromU8(files[DATA_FILE]));
  } catch {
    throw new Error(invalidMessage);
  }
  const photos: Record<string, Uint8Array> = {};
  for (const [path, data] of Object.entries(files)) {
    const name = path.slice(PHOTO_DIR.length);
    if (path.startsWith(PHOTO_DIR) && name && !name.includes('/') && !name.includes('..')) photos[name] = data;
  }
  return { json, photos };
}
