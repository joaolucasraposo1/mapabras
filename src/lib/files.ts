import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { photoFile } from './photos';

/** Grava bytes num arquivo temporário e abre a folha de compartilhamento do iPhone. */
export async function shareBytes(name: string, bytes: Uint8Array | string, mimeType: string): Promise<void> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(bytes);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}

/** Abre o seletor de arquivos e devolve o conteúdo, ou null se a pessoa cancelar. */
export async function pickFileBytes(): Promise<Uint8Array | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (r.canceled || !r.assets[0]) return null;
  return new File(r.assets[0].uri).bytes();
}

/** Lê as fotos indicadas (as que existirem) para colocar no zip. */
export async function readPhotos(names: string[]): Promise<Record<string, Uint8Array>> {
  const out: Record<string, Uint8Array> = {};
  for (const n of new Set(names)) {
    const f = photoFile(n);
    if (f.exists) out[n] = await f.bytes();
  }
  return out;
}

/** Grava fotos vindas de um zip na pasta de fotos do app. */
export async function writePhotos(photos: Record<string, Uint8Array>): Promise<void> {
  for (const [name, bytes] of Object.entries(photos)) {
    const f = photoFile(name);
    if (f.exists) f.delete();
    f.create();
    await f.write(bytes);
  }
}

export const today = () => new Date().toISOString().slice(0, 10);
