import { readZipStream, writeZipStream } from '../src/lib/zipStream';

const photo = (seed: number, size: number) => {
  const b = new Uint8Array(size);
  for (let i = 0; i < size; i++) b[i] = (i * seed) % 251;
  return b;
};

/** Lê de um buffer em pedaços, como o arquivo no iPhone. */
const chunkReader = (bytes: Uint8Array, size: number) => {
  let off = 0;
  return async () => {
    if (off >= bytes.length) return null;
    const c = bytes.slice(off, off + size);
    off += size;
    return c;
  };
};

test('grava fotos uma a uma, em pedaços, e lê de volta igual', async () => {
  const N = 40;
  const chunks: Uint8Array[] = [];
  let reading = 0;
  let maxReadingAtOnce = 0;
  const entries = Array.from({ length: N }, (_, i) => ({
    name: `fotos/f${i}.jpg`,
    read: async () => {
      reading++;
      maxReadingAtOnce = Math.max(maxReadingAtOnce, reading);
      const b = photo(i + 1, 50_000);
      reading--;
      return b;
    },
  }));
  await writeZipStream([{ name: 'dados.json', read: async () => new TextEncoder().encode('{"a":1}') }, ...entries], (c) =>
    chunks.push(c),
  );
  expect(maxReadingAtOnce).toBe(1);
  expect(chunks.length).toBeGreaterThan(N);

  const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }

  const got: Record<string, Uint8Array> = {};
  await readZipStream(chunkReader(all, 64 * 1024), async (name, data) => {
    got[name] = data;
  });
  expect(Object.keys(got)).toHaveLength(N + 1);
  expect(new TextDecoder().decode(got['dados.json'])).toBe('{"a":1}');
  expect(got['fotos/f7.jpg']).toEqual(photo(8, 50_000));
});

test('bytes que não são zip dão erro', async () => {
  await expect(
    readZipStream(chunkReader(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 4), async () => {}),
  ).rejects.toThrow();
});
