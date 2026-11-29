import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { newId } from './id';

const MAX_SIDE = 1600;

function photoDir(): Directory {
  const dir = new Directory(Paths.document, 'fotos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Reduz a foto (lado maior 1600 px, JPEG 0,7) e guarda na pasta do app. Devolve o nome do arquivo. */
export async function savePhoto(uri: string, width: number, height: number): Promise<string> {
  const resize =
    Math.max(width, height) > MAX_SIDE ? [{ resize: width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE } }] : [];
  const out = await manipulateAsync(uri, resize, { compress: 0.7, format: SaveFormat.JPEG });
  const name = `${newId()}.jpg`;
  await new File(out.uri).copy(new File(photoDir(), name));
  return name;
}

export function photoUri(name: string): string {
  return new File(photoDir(), name).uri;
}

export function photoFile(name: string): File {
  return new File(photoDir(), name);
}

export function deletePhotos(names: string[]): void {
  for (const n of names) {
    const f = new File(photoDir(), n);
    if (f.exists) f.delete();
  }
}
