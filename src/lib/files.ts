import { File, FileMode, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { photoFile } from './photos';
import { readDataZip, writeDataZip } from './backupFormat';

const CHUNK = 256 * 1024;

function freshCacheFile(name: string): File {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  return f;
}

/** Grava texto num arquivo temporário e abre a folha de compartilhamento do iPhone. */
export async function shareText(name: string, text: string, mimeType: string): Promise<void> {
  const f = freshCacheFile(name);
  await f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}

/**
 * Monta um zip (dados + fotos) direto num arquivo, uma foto por vez, e abre o compartilhamento.
 * Fotos que não existem mais no aparelho ficam de fora.
 */
export async function shareDataZip(name: string, json: unknown, photoNames: string[]): Promise<void> {
  const f = freshCacheFile(name);
  const existing = [...new Set(photoNames)].filter((n) => photoFile(n).exists);
  const h = f.open(FileMode.WriteOnly);
  try {
    await writeDataZip(json, existing, (n) => photoFile(n).bytes(), (c) => h.writeBytesSync(c));
  } finally {
    h.close();
  }
  await Sharing.shareAsync(f.uri, { mimeType: 'application/zip', dialogTitle: name });
}

/** Abre o seletor de arquivos e devolve o endereço do arquivo, ou null se a pessoa cancelar. */
export async function pickFileUri(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (r.canceled || !r.assets[0]) return null;
  return r.assets[0].uri;
}

/** Lê um zip do app em pedaços, entregando cada foto a `onPhoto`, e devolve dados.json. */
export async function readDataZipFile(
  uri: string,
  onPhoto: (name: string, data: Uint8Array) => Promise<void>,
  invalidMessage: string,
): Promise<unknown> {
  let h;
  try {
    h = new File(uri).open(FileMode.ReadOnly);
  } catch {
    throw new Error(invalidMessage);
  }
  try {
    return await readDataZip(
      async () => {
        const b = await h.readBytes(CHUNK);
        return b.length ? b : null;
      },
      onPhoto,
      invalidMessage,
    );
  } finally {
    h.close();
  }
}

/** Grava uma foto na pasta de fotos do app. */
export async function writePhoto(name: string, bytes: Uint8Array): Promise<void> {
  const f = photoFile(name);
  if (f.exists) f.delete();
  f.create();
  await f.write(bytes);
}

export const today = () => new Date().toISOString().slice(0, 10);
