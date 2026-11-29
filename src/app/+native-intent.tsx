// Quando alguém abre um arquivo .mapabras com "Abrir com… Mapa BRAS", o iPhone entrega o
// caminho do arquivo. Mandamos para a tela de importação.
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (path.startsWith('file://') && path.toLowerCase().endsWith('.mapabras')) {
    return `/importar?uri=${encodeURIComponent(path)}`;
  }
  return path;
}
