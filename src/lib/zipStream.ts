import { Unzip, UnzipInflate, Zip, ZipPassThrough } from 'fflate';

export type ZipEntry = { name: string; read: () => Promise<Uint8Array> };

/**
 * Monta um zip lendo um arquivo por vez e entregando os pedaços a `write` conforme ficam prontos.
 * Assim um backup com centenas de fotos nunca fica inteiro na memória do iPhone.
 * (Sem compressão: as fotos já são JPEG.)
 */
export async function writeZipStream(entries: ZipEntry[], write: (chunk: Uint8Array) => void): Promise<void> {
  let failure: Error | null = null;
  const zip = new Zip((err, data) => {
    if (err) failure = err;
    else write(data);
  });
  for (const e of entries) {
    const f = new ZipPassThrough(e.name);
    zip.add(f);
    f.push(await e.read(), true);
    if (failure) throw failure;
  }
  zip.end();
  if (failure) throw failure;
}

/**
 * Lê um zip em pedaços (`readChunk` devolve null no fim) e entrega cada arquivo a `onFile`
 * assim que ele termina, sem guardar o zip inteiro.
 */
export async function readZipStream(
  readChunk: () => Promise<Uint8Array | null>,
  onFile: (name: string, data: Uint8Array) => Promise<void>,
): Promise<void> {
  const done: { name: string; data: Uint8Array }[] = [];
  let failure: Error | null = null;
  let files = 0;
  const unzip = new Unzip((file) => {
    files++;
    const parts: Uint8Array[] = [];
    file.ondata = (err, chunk, final) => {
      if (err) {
        failure = err;
        return;
      }
      parts.push(chunk);
      if (final) {
        const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        let o = 0;
        for (const p of parts) {
          out.set(p, o);
          o += p.length;
        }
        done.push({ name: file.name, data: out });
      }
    };
    file.start();
  });
  unzip.register(UnzipInflate);

  const flush = async () => {
    if (failure) throw failure;
    while (done.length) {
      const f = done.shift()!;
      await onFile(f.name, f.data);
    }
  };

  for (let chunk = await readChunk(); chunk; chunk = await readChunk()) {
    unzip.push(chunk);
    await flush();
  }
  unzip.push(new Uint8Array(0), true);
  await flush();
  if (!files) throw new Error('Arquivo inválido');
}
