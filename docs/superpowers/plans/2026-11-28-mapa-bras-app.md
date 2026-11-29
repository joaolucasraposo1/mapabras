# Mapa BRAS: plano de construção

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas de seleção (`- [ ]`) para acompanhar o andamento.

**Objetivo:** transformar o app de teste no app Mapa BRAS completo, para iPhone. O app grava o trajeto, marca lojas com foto e/ou texto, planeja a viagem com avisos de proximidade, abre rotas no Google Maps, mostra o histórico, faz backup e compartilha o mapa.

**Arquitetura:**
- App Expo (SDK 58), com Expo Router e TypeScript.
- Os dados ficam no próprio iPhone, num banco SQLite (expo-sqlite), acessado por uma interface `Db` fina.
  - No app, a interface usa o expo-sqlite.
  - Nos testes, usa o sql.js.
- Toda a lógica (geografia, rotas, estatísticas, mesclagem, KML, backup) fica em funções puras, cobertas por testes Jest.
- As telas só ligam essas funções aos componentes.
- A gravação em segundo plano e os avisos ficam isolados em `src/tracking/` e são construídos por último.
- A montagem continua sendo um .ipa sem assinatura, gerado no GitHub Actions e instalado pelo dono com o Sideloadly.

**Tecnologias:**
- Base: Expo SDK 58, React Native 0.88, expo-router.
- Mapa e localização: react-native-maps (mapa da Apple), expo-location, expo-task-manager.
- Dados: expo-sqlite, expo-crypto.
- Avisos: expo-notifications (só notificações locais).
- Fotos: expo-image-picker, expo-image-manipulator.
- Arquivos: expo-file-system, expo-sharing, expo-document-picker, fflate (zip).
- Interface: react-native-svg, react-native-gesture-handler, react-native-reanimated.
- Testes: jest-expo, sql.js.

**Desenho:** `docs/2026-11-28-mapa-bras-design.md`. Leia junto com este plano. As seções citadas como "§" são desse documento.

## Regras gerais

- **Idioma:** toda a interface em português do Brasil, com textos curtos e botões grandes na parte de baixo da tela (§6.12).
- **Identificador e nome:**
  - `ios.bundleIdentifier` = `br.mapabras.app`;
  - nome do app "Mapa BRAS";
  - `slug` = `mapa-bras`.
- **Mapa:** o da Apple por padrão. Continuar aceitando a chave `GOOGLE_MAPS_API_KEY` por variável de ambiente, como no `app.config.js` atual (§6.16).
- **Notificações:** o plugin `expo-notifications` deve ficar com `enableRemoteNotifications: false`, porque o Apple ID gratuito não permite notificações enviadas pela internet.
- **Localização em segundo plano:** o plugin `expo-location` deve ficar com `isIosBackgroundLocationEnabled: true`, mantendo os textos de permissão atuais.
- **Instalar pacotes:** neste PC, `npx expo install` falha.
  1. Pegue a versão compatível com `node -p "require('expo/bundledNativeModules.json')['<pacote>']"`.
  2. Instale com `"/c/Program Files/nodejs/npm" install <pacote>@<versão>`.
  - Versões já conferidas para o SDK 58: expo-router ~58.0.33, expo-sqlite ~58.0.18, expo-image-picker ~58.0.10, expo-image-manipulator ~58.0.16, expo-file-system ~58.0.15, expo-sharing ~58.0.24, expo-document-picker ~58.0.5, expo-crypto ~58.0.9, react-native-svg 15.16.0, react-native-gesture-handler ~3.3.0, react-native-reanimated 4.7.1, react-native-safe-area-context ~5.11.1, react-native-screens ~4.30.1, expo-linking ~58.0.17, jest-expo ~58.0.16.
- **Documentação do Expo:** antes de usar qualquer API do Expo, leia a documentação da versão 58 (`https://docs.expo.dev/versions/v58.0.0/`), como pede o `AGENTS.md`.
- **Pastas geradas:** não editar `ios/` nem `android/`. São geradas na montagem.
- **Ao fim de cada tarefa:** `npx jest`, `npx tsc --noEmit` e `npx expo lint` precisam passar.
- **Testes no iPhone:** só o dono consegue testar no aparelho. As tarefas que pedem isso terminam com um item na lista de testes do `LEIA-ME.md`.
- **Números fixados pelo desenho:**

  | O quê | Valor | Onde |
  |---|---|---|
  | Raio de "é a mesma loja?" | 25 m | §6.2 |
  | Raio do aviso | 80 m | §6.4 |
  | Avisos vigiados ao mesmo tempo | 20 | §6.5 |
  | Pontos por rota do Google Maps | até 9 paradas intermediárias por parte | §6.6 |
  | Lado maior das fotos | 1600 px | §6.9 |
  | Lembrete de backup | 7 dias | §6.10 |
  | Intervalo de gravação | 10 a 15 m (usar 12 m) | §6.11 |
  | Viagens nas estatísticas | últimas 5 | §5.6 |

## Pontos de atenção na revisão

1. **Atualizar ou reinstalar o app não pode perder dados.** As migrações do banco rodam de novo sem apagar nada. Teste na Tarefa 3.
2. **Marcar sem sinal de GPS** usa a última posição conhecida. Se não houver nenhuma, mostra "Sem sinal de GPS. Tente de novo perto da porta." e não salva nada pela metade. Teste na Tarefa 6.
3. **Várias lojas no mesmo ponto** (galeria) viram um único pino com contagem, e "É a mesma loja?" lista todas. Teste nas Tarefas 2 e 6.
4. **Arquivo de backup ou de compartilhamento corrompido ou de outro formato** mostra um erro e não muda nada no banco (tudo numa transação). Teste nas Tarefas 10 e 11.
5. **Rota com 0, 1 ou mais de 9 lojas:**
   - com 0 lojas, o botão fica escondido;
   - com 1 loja, gera um link só com o destino;
   - com mais de 9, divide em partes sem repetir nem perder nenhuma loja.

   Teste na Tarefa 2.

---

## Estrutura de arquivos

```
src/
  app/                      telas (Expo Router)
    _layout.tsx             raiz: importa src/tracking/tasks, abre o banco, escolhe o avatar na primeira vez
    index.tsx               mapa principal
    marcar.tsx              marcação rápida (modal)
    lojas/index.tsx         aba Lojas
    lojas/[id].tsx          detalhe da loja
    planejar.tsx            próxima viagem / Quero ir
    historico.tsx           últimas viagens
    viagem/[id].tsx         resumo de uma viagem
    ajustes.tsx             avatar, backup, compartilhar, importar
  components/               Avatar.tsx, MapPins.tsx, AvisosDrawer.tsx, StarRating.tsx, CategoryPicker.tsx
  lib/                      lógica pura (com testes)
    geo.ts  route.ts  stats.ts  sameStore.ts  storeFilter.ts  kml.ts  shareFormat.ts  backupFormat.ts  id.ts  display.ts
  db/
    types.ts  db.ts  expoDb.ts  migrate.ts  stores.ts  visits.ts  trips.ts  settings.ts  transfer.ts
  tracking/
    tasks.ts  trip.ts  alerts.ts  regions.ts
tests/                      um arquivo *.test.ts por módulo, mais tests/helpers/sqljsDb.ts
```

## Tipos compartilhados (`src/db/types.ts`, criados na Tarefa 3)

```ts
export type LatLng = { lat: number; lng: number };
export type StoreKind = 'loja' | 'galeria';
export type Store = {
  id: string; name: string | null; lat: number; lng: number; street: string | null;
  kind: StoreKind; innerLocation: string | null; stars: number | null;
  excluded: boolean; wantToGo: boolean; wishOrder: number | null; alertOn: boolean;
  silencedTripId: string | null; sharedFrom: string | null; originId: string | null; createdAt: number;
};
export type Visit = { id: string; storeId: string; tripId: string | null; at: number;
  note: string | null; photo: string | null; lat: number; lng: number };
export type StoreSummary = Store & { categories: string[]; visitCount: number;
  lastVisitAt: number | null; lastNote: string | null; lastPhoto: string | null };
export type Trip = { id: string; startedAt: number; endedAt: number | null };
export type TripPoint = LatLng & { t: number };
```

---

### Tarefa 1: Base do app (Expo Router, testes, novo identificador)

**Arquivos:**
- Apagar: `App.tsx`, `tarefas.ts`.
- Mudar: `index.ts` (passa a ser só `import 'expo-router/entry';`), `app.json` (nome, slug, `br.mapabras.app`, `scheme: "mapabras"`, plugin `expo-router`), `package.json` (scripts `test: jest`, preset `jest-expo`).
- Criar: `src/app/_layout.tsx` (Stack com as telas da estrutura acima, mostrando por enquanto só "Mapa BRAS"), `src/lib/id.ts`, `jest.config.js`, `tests/id.test.ts`.

**Interfaces:**
- Produz: `newId(): string` (UUID v4 via `expo-crypto` `randomUUID`; no Jest, o `moduleNameMapper` aponta `expo-crypto` para um mock que usa `crypto.randomUUID` do Node).

- [ ] Instalar expo-router e as dependências dele, expo-crypto, jest-expo, jest, @types/jest, sql.js e @types/sql.js, seguindo as Regras gerais.
- [ ] Escrever `tests/id.test.ts`: `newId()` devolve um texto que casa com `/^[0-9a-f-]{36}$/`, e duas chamadas dão valores diferentes.
- [ ] Rodar `npx jest tests/id.test.ts` → FALHA (o módulo não existe).
- [ ] Implementar `src/lib/id.ts` e a configuração do Jest.
- [ ] Rodar `npx jest`, `npx tsc --noEmit` e `npx expo lint` → tudo passa.
- [ ] Rodar `npx expo config --type public` → mostra `bundleIdentifier: 'br.mapabras.app'` e o plugin `expo-router`.
- [ ] Commit `feat: base do app Mapa BRAS com Expo Router e testes`.

### Tarefa 2: Geografia e rotas (lógica pura)

**Arquivos:** criar `src/lib/geo.ts`, `src/lib/route.ts`, `tests/geo.test.ts`, `tests/route.test.ts`.

**Interfaces (produz):**
- `distanceM(a: LatLng, b: LatLng): number`: distância em metros (haversine, raio 6 371 000).
- `pathKm(points: LatLng[]): number`.
- `nearestN<T extends LatLng>(items: T[], from: LatLng, n: number): T[]`: ordena pela distância e fica com os n primeiros.
- `clusterByDistance<T extends LatLng & { id: string }>(items: T[], radiusM: number): { center: LatLng; items: T[] }[]`: agrupamento guloso; cada item entra no primeiro grupo cujo centro esteja a até `radiusM`. Usar 15 m no mapa.
- `nearestNeighborOrder<T extends LatLng>(stops: T[], start: LatLng): T[]`.
- `googlePlaceUrl(p: LatLng): string` → `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG&travelmode=walking`.
- `googleRouteUrls(origin: LatLng | null, stops: LatLng[]): string[]`:
  - parte as paradas em blocos de até 10 (9 intermediárias e 1 destino);
  - a origem de cada parte seguinte é o destino da parte anterior;
  - sem paradas, devolve `[]`;
  - coordenadas com 6 casas decimais;
  - as intermediárias vão separadas por `|`, codificado como `%7C`.

- [ ] Escrever os testes:
  - `distanceM` entre (-23.5432,-46.6205) e (-23.5441,-46.6205) fica entre 99 e 101.
  - `pathKm([])` é 0.
  - `clusterByDistance` com 3 lojas a 5 m umas das outras e 1 a 200 m dá 2 grupos (tamanhos 3 e 1).
  - `nearestNeighborOrder` com 3 pontos em linha, começando no extremo, dá a ordem da linha.
  - `googleRouteUrls(null, [])` é `[]`.
  - Com 1 parada: 1 link, sem `waypoints=`.
  - Com 12 paradas: 2 links. O primeiro tem 9 intermediárias. O segundo começa (`origin=`) no destino do primeiro. Todas as 12 coordenadas aparecem exatamente uma vez como destino ou intermediária.
- [ ] Rodar → FALHA. Implementar. Rodar `npx jest tests/geo.test.ts tests/route.test.ts` → PASSA.
- [ ] Commit `feat: funções de geografia e links de rota do Google Maps`.

### Tarefa 3: Banco de dados, lojas, visitas e categorias

**Arquivos:**
- Criar: `src/db/types.ts` (acima), `src/db/db.ts`, `src/db/expoDb.ts`, `src/db/migrate.ts`, `src/db/stores.ts`, `src/db/visits.ts`, `src/db/settings.ts`, `src/lib/display.ts`.
- Testes: `tests/helpers/sqljsDb.ts`, `tests/db.stores.test.ts`.

**Interfaces (produz):**
- `interface Db { run(sql: string, params?: unknown[]): Promise<void>; all<T>(sql: string, params?: unknown[]): Promise<T[]>; get<T>(sql: string, params?: unknown[]): Promise<T | null>; tx(fn: () => Promise<void>): Promise<void> }`
- `openAppDb(): Promise<Db>` (expoDb, arquivo `mapabras.db`) e `openTestDb(): Promise<Db>` (helper com sql.js).
- `migrate(db: Db): Promise<void>`:
  - versão guardada em `PRAGMA user_version`;
  - a versão 1 cria as tabelas `stores`, `categories(id, name UNIQUE COLLATE NOCASE)`, `store_categories(store_id, category_id)`, `visits`, `trips`, `trip_points(trip_id, lat, lng, t)` e `settings(key PRIMARY KEY, value)`;
  - as colunas espelham os tipos, em snake_case.
- Em `stores.ts`:
  - `createStore(db, s: Omit<Store, 'id'|'createdAt'|'excluded'|'wantToGo'|'wishOrder'|'alertOn'|'silencedTripId'> & Partial<Store>): Promise<Store>`
  - `updateStore(db, id: string, patch: Partial<Store>): Promise<void>`
  - `deleteStore(db, id: string): Promise<string[]>`: apaga as visitas e as categorias da loja e devolve os caminhos das fotos, para a tela apagar os arquivos.
  - `getStore(db, id)` e `listStores(db): Promise<StoreSummary[]>`
  - `setCategories(db, storeId: string, names: string[]): Promise<void>` e `listCategoryNames(db): Promise<string[]>` (ordenadas pela quantidade de uso, decrescente).
  - Lista "Quero ir": `setWantToGo(db, id, on: boolean)` (ao ligar, `wishOrder` = maior + 1), `reorderWishlist(db, ids: string[])`, `listWishlist(db): Promise<StoreSummary[]>` (sem as excluídas, ordenada por `wishOrder`).
- Em `visits.ts`: `addVisit(db, v: Omit<Visit,'id'>): Promise<Visit>`. Se a loja está em "Quero ir" e `v.tripId` não é nulo, grava `silenced_trip_id = v.tripId` na loja (§5.3).
- Em `settings.ts`: `getSetting(db, key): Promise<string|null>` e `setSetting(db, key, value): Promise<void>`.
- Em `display.ts`: `storeTitle(s: StoreSummary): string` → `name`; senão os primeiros 40 caracteres de `lastNote`; senão `Loja na ${street}`; senão "Loja sem nome".

- [ ] Escrever `tests/db.stores.test.ts`:
  - `migrate` rodado 2 vezes num banco com 1 loja mantém a loja (ponto de atenção 1).
  - Criar uma loja e 2 visitas faz `listStores` devolver `visitCount` 2 e `lastNote` igual ao da visita mais recente.
  - `setCategories(['Blusas','blusas','Jeans'])` grava 2 categorias.
  - `excluded = true` tira a loja de `listWishlist`.
  - `addVisit` com tripId 'T1' numa loja da lista "Quero ir" grava `silencedTripId` 'T1'.
  - `deleteStore` devolve as fotos das visitas e não deixa visitas órfãs.
  - `storeTitle` cobre os 4 casos.
- [ ] FALHA → implementar → `npx jest tests/db.stores.test.ts` PASSA.
- [ ] Commit `feat: banco local com lojas, visitas, categorias e lista Quero ir`.

### Tarefa 4: Viagens, pontos e estatísticas

**Arquivos:** criar `src/db/trips.ts`, `src/lib/stats.ts`, `tests/db.trips.test.ts`, `tests/stats.test.ts`.

**Interfaces (produz):**
- `startTrip(db): Promise<Trip>`: se já existe uma viagem aberta, devolve essa mesma.
- `endTrip(db, id): Promise<void>`.
- `getActiveTrip(db): Promise<Trip|null>`.
- `addTripPoints(db, tripId, pts: TripPoint[]): Promise<void>`: uma transação só.
- `listTripPoints(db, tripId): Promise<TripPoint[]>`.
- `listTrips(db, limit: number): Promise<Trip[]>`: as mais recentes primeiro.
- `tripSummary(points: TripPoint[], visits: Visit[], trip: Trip): { km: number; durationMin: number; stops: number }`. Uma parada é uma visita (§6.14).
- `lastTripsStats(input: { trips: Trip[]; pointsByTrip: Record<string, TripPoint[]>; visits: Visit[]; stores: StoreSummary[] }): { km: number; stops: number; topStreets: { street: string; count: number }[]; topStores: { storeId: string; title: string; count: number }[] }`:
  - as listas "top" têm até 5 itens e são contadas pelas visitas das viagens recebidas;
  - lojas sem rua contam como "Rua desconhecida".

- [ ] Escrever os testes:
  - Chamar `startTrip` 2 vezes dá o mesmo id.
  - `addTripPoints` de 10 000 pontos termina em menos de 3 s no sql.js.
  - `tripSummary` com 2 pontos a 100 m e 3 visitas dá km ≈ 0,1 e 3 paradas.
  - `lastTripsStats` com 5 visitas na R. São Caetano e 2 na R. Oriente põe São Caetano em primeiro, com 5.
- [ ] FALHA → implementar → PASSA.
- [ ] Commit `feat: viagens, pontos do trajeto e estatísticas`.

### Tarefa 5: Mapa principal, avatar e recentralizar

**Arquivos:**
- Criar: `src/components/Avatar.tsx`, `src/components/MapPins.tsx`, `src/app/index.tsx`.
- Mudar: `src/app/_layout.tsx`, que abre o banco, roda `migrate` e, se `getSetting('avatar')` for nulo, mostra a escolha de avatar.

**Interfaces:**
- Consome: `listStores`, `listWishlist`, `getActiveTrip`, `listTripPoints`, `clusterByDistance`, `pathKm` e `get/setSetting`.
- Produz: `<Avatar id: AvatarId; size?: number; heading?: number | null />`, com `type AvatarId = 1|2|5|6|7|8`, e o contexto `useDb(): Db` (exportado por `_layout.tsx`).

- [ ] Instalar react-native-svg. Passar os 6 desenhos de `docs/avatares-aprovados.svg` para `Avatar.tsx`, com as mesmas formas e cores. Quando `heading` existir, desenhar uma setinha girada fora do círculo.
- [ ] Montar `index.tsx`:
  - MapView em tela cheia, centrado no Shopping Albrás (-23.5432, -46.6205), com `showsUserLocation={false}`;
  - um `Marker` com o Avatar na posição de `Location.watchPositionAsync`, girado pelo `heading` de `watchHeadingAsync`;
  - botão redondo de recentralizar: o 1º toque centra no avatar, o 2º liga o modo seguir, e arrastar o mapa desliga esse modo;
  - pinos: lojas visitadas, lojas da lista "Quero ir" (com outra cor) e grupos de `clusterByDistance(…, 15)` com o número de lojas (tocar abre a lista do grupo);
  - linha (Polyline) da viagem ativa;
  - no alto: "● Gravando · 5h12 · 4,2 km", ou "Sem viagem" com o botão "Começar viagem";
  - embaixo: o botão grande "Marcar loja aqui", que abre `/marcar`;
  - um botão de menu que leva às telas Lojas, Planejar, Histórico e Ajustes.
- [ ] Rodar `npx tsc --noEmit` e `npx expo lint` → passam.
- [ ] Commit `feat: mapa principal com avatar, pinos e recentralizar`.

### Tarefa 6: Marcação rápida

**Arquivos:** criar `src/lib/sameStore.ts`, `src/app/marcar.tsx`, `tests/sameStore.test.ts`.

**Interfaces (produz):**
- `sameStoreCandidates(stores: StoreSummary[], at: LatLng): StoreSummary[]`: lojas a até 25 m, da mais próxima para a mais distante.
- `resolveMarkPosition(current: LatLng | null, lastKnown: LatLng | null): { ok: true; pos: LatLng } | { ok: false; message: string }`. Quando não há nenhuma das duas, a mensagem é "Sem sinal de GPS. Tente de novo perto da porta."
- `validateMark(m: { note: string; photo: string | null }): string | null`. Com nota vazia (depois de tirar espaços) e sem foto, devolve "Tire uma foto ou escreva algo".

- [ ] Escrever os testes:
  - Com lojas a 10 m, 24 m e 30 m, `sameStoreCandidates` devolve as 2 primeiras, na ordem.
  - Com 3 lojas no mesmo ponto, devolve as 3 (ponto de atenção 3).
  - Os dois casos de `resolveMarkPosition` (ponto de atenção 2).
  - Os três casos de `validateMark`.
- [ ] FALHA → implementar → PASSA.
- [ ] Instalar expo-image-picker e expo-image-manipulator. Montar `marcar.tsx`:
  - posição por `resolveMarkPosition`;
  - rua preenchida sozinha por `Location.reverseGeocodeAsync` (campo `street`);
  - área de foto: `launchCameraAsync`, depois redimensionar o lado maior para 1600 px em JPEG com qualidade 0,7, e copiar para `documentDirectory/fotos/<id>.jpg`;
  - campo de texto, botões "Loja" e "Galeria" (galeria mostra o campo "Galeria, andar, box"), e botão "Salvar".
- [ ] Ao salvar:
  - se `sameStoreCandidates` não estiver vazia, perguntar "É a mesma loja?", listando os títulos (`storeTitle`) com a opção "Não, é outra loja";
  - se for a mesma, só `addVisit`; se for outra, `createStore` + `addVisit`;
  - se não houver viagem ativa, oferecer "Começar viagem agora?" antes de salvar;
  - o caminho até salvar não pode passar de 3 toques quando não há candidatas.
- [ ] Rodar `npx tsc --noEmit` e `npx expo lint`. Commit `feat: marcação rápida com foto, texto e galeria`.
- [ ] **Entrega intermediária:** fazer push (a montagem roda no GitHub, e o círculo verde precisa aparecer em Actions). Atualizar o `LEIA-ME.md`:
  - o app novo tem outro identificador e fica instalado ao lado do teste, que pode ser apagado;
  - testes para o dono: escolher o avatar, ver o avatar se mover, recentralizar, marcar com foto, só com texto e como galeria, e marcar de novo no mesmo lugar para ver "É a mesma loja?".

### Tarefa 7: Aba Lojas e detalhe da loja

**Arquivos:** criar `src/lib/storeFilter.ts`, `src/app/lojas/index.tsx`, `src/app/lojas/[id].tsx`, `src/components/StarRating.tsx`, `src/components/CategoryPicker.tsx`, `tests/storeFilter.test.ts`.

**Interfaces (produz):**
- `filterSortStores(stores: StoreSummary[], f: { categories: string[]; minStars: number | null; shared: 'all'|'mine'|'shared'; showExcluded: boolean }, sort: 'stars'|'visits'|'recent'): StoreSummary[]`.
  - Filtrar por categoria pega lojas com qualquer uma das categorias escolhidas.
  - Lojas sem nota ficam por último na ordenação por estrelas.

- [ ] Escrever os testes:
  - filtro "calcinhas" com 4 estrelas ou mais;
  - lojas excluídas escondidas por padrão;
  - empate de estrelas desempatado pelo número de visitas;
  - lojas sem nota no fim.
- [ ] FALHA → implementar → PASSA.
- [ ] Montar as telas.
  - **Lista:** foto, título, estrelas, categorias, "Nx" de visitas e a etiqueta "Compartilhada", se for o caso.
  - **Detalhe:**
    - estrelas de 1 a 5 (tocar na estrela atual apaga a nota);
    - categorias: `CategoryPicker` com as sugestões de `listCategoryNames` e um campo para criar uma nova;
    - nome opcional;
    - visitas com foto e texto;
    - botão "Quero ir aqui";
    - botão "Excluir dos trajetos futuros", que faz `excluded = true` e `wantToGo = false`;
    - botão "Ir com Google Maps", que abre `googlePlaceUrl` com `Linking.openURL`;
    - botão "Apagar loja", com confirmação "Apagar esta loja e todas as visitas? Não dá para desfazer.", que apaga também as fotos devolvidas por `deleteStore`.
- [ ] Commit `feat: aba Lojas com estrelas, categorias, filtros e exclusão`.

### Tarefa 8: Planejar a próxima viagem e a aba de avisos

**Arquivos:** criar `src/app/planejar.tsx`, `src/components/AvisosDrawer.tsx`; mudar `src/app/index.tsx` (botão que abre a aba lateral).

**Interfaces:**
- Consome: `listWishlist`, `setWantToGo`, `reorderWishlist`, `updateStore` (alertOn), `filterSortStores`, `nearestNeighborOrder`, `googleRouteUrls`, `googlePlaceUrl`.

- [ ] Instalar react-native-gesture-handler e react-native-reanimated. Montar `planejar.tsx`:
  - campo de endereço: `Location.geocodeAsync`. Sem resultado, mostrar "Endereço não encontrado. Confira o número e a rua." Com resultado, `createStore` (kind 'loja', `street` = o texto digitado) + `setWantToGo(true)`;
  - "Adicionar de Lojas": abre os filtros da Tarefa 7 e adiciona todas as lojas filtradas;
  - lista "Quero ir" reordenável arrastando (react-native-draggable-flatlist, se for compatível com RN 0.88; se não, setas de subir e descer, registrando a troca no commit);
  - botão "Ordem sugerida", que aplica `nearestNeighborOrder` a partir da posição atual;
  - botões "Abrir rota no Google Maps", um por parte ("Parte 1", "Parte 2"…), gerados por `googleRouteUrls`. Escondidos com 0 lojas (ponto de atenção 5).
- [ ] `AvisosDrawer`:
  - painel que desliza da direita com a lista "Quero ir";
  - tocar numa loja centra o mapa nela;
  - interruptor de aviso (`alertOn`);
  - botão "Ir com Google Maps".
- [ ] Commit `feat: planejar viagem, rota no Google Maps e aba de avisos`.

### Tarefa 9: Histórico e resumo da viagem

**Arquivos:** criar `src/app/historico.tsx`, `src/app/viagem/[id].tsx`; mudar `src/app/index.tsx` ("Encerrar viagem" leva ao resumo).

- [ ] Montar `historico.tsx` com `lastTripsStats` das últimas 5 viagens:
  - cartões com km e paradas;
  - "Ruas onde mais parei" e "Lojas onde mais voltei";
  - lista das viagens: data, duração, km e paradas.
- [ ] Montar `viagem/[id].tsx`: mapa com a linha e os pinos das visitas daquela viagem, mais `tripSummary`.
- [ ] Commit `feat: histórico das últimas viagens e resumo da viagem`.

### Tarefa 10: Backup (exportar e importar)

**Arquivos:** criar `src/lib/backupFormat.ts`, `src/db/transfer.ts`, `src/app/ajustes.tsx`, `tests/backup.test.ts`.

**Interfaces (produz):**
- `exportAll(db): Promise<BackupData>`, com `BackupData = { format: 'mapabras-backup'; version: 1; exportedAt: number; tables: Record<string, unknown[]> }`, que inclui todas as tabelas.
- `importAll(db, data: unknown): Promise<void>`:
  - valida `format` e `version`; fora disso, lança `new Error('Arquivo de backup inválido')`;
  - dentro de `db.tx`, apaga e regrava todas as tabelas, então se algo falhar nada muda.
- `packZip(json: object, photos: Record<string, Uint8Array>): Uint8Array` e `unpackZip(bytes: Uint8Array): { json: unknown; photos: Record<string, Uint8Array> }`, com fflate.
  - O zip contém `dados.json` e a pasta `fotos/`.
  - Um zip sem `dados.json` lança "Arquivo de backup inválido".

- [ ] Escrever os testes:
  - ida e volta com sql.js: 2 lojas, 3 visitas, 1 viagem com pontos e categorias. Depois de `exportAll` → `packZip` → `unpackZip` → `importAll` num banco novo, o resultado é igual ao original;
  - `importAll` com `{format:'x'}` lança o erro e mantém os dados que já existiam (ponto de atenção 4);
  - `unpackZip` de bytes aleatórios lança "Arquivo de backup inválido".
- [ ] FALHA → implementar → PASSA.
- [ ] Instalar expo-file-system, expo-sharing e expo-document-picker. Montar `ajustes.tsx`:
  - "Trocar avatar";
  - "Exportar backup": grava `MapaBRAS-backup-AAAA-MM-DD.zip` e chama `Sharing.shareAsync`, depois `setSetting('lastBackupAt')`;
  - "Importar backup": DocumentPicker, confirmação "Isso substitui todos os dados do app pelos do arquivo.", depois importação e recarga.
- [ ] Lembrete no mapa principal: se `lastBackupAt` for nulo ou tiver mais de 7 dias e houver pelo menos 1 loja, mostrar a faixa "Faça um backup das suas lojas" com um botão que leva a Ajustes.
- [ ] Commit `feat: backup e restauração das lojas, viagens e fotos`.

### Tarefa 11: Compartilhar o mapa (arquivo do app e KML)

**Arquivos:** criar `src/lib/shareFormat.ts`, `src/lib/kml.ts`, `tests/share.test.ts`, `tests/kml.test.ts`; mudar `src/db/transfer.ts`, `src/app/ajustes.tsx` e `app.json` (tipo de documento `.mapabras`).

**Interfaces (produz):**
- `buildShare(stores: StoreSummary[], from: string, includePhotos: boolean): ShareData`.
  - `ShareData = { format: 'mapabras-share'; version: 1; from: string; stores: { originId: string; name; lat; lng; street; kind; innerLocation; stars; categories: string[]; note: string | null; photo: string | null }[] }`.
  - `originId` = `store.originId ?? store.id`.
  - `note` = `lastNote`. `photo` = nome do arquivo da última foto, ou null quando `includePhotos` é falso.
  - Não leva viagens nem visitas.
- `mergeShare(db, data: unknown, photos: Record<string, Uint8Array>, savePhoto: (name: string, bytes: Uint8Array) => Promise<string>): Promise<{ added: number; skipped: number }>`:
  - valida o formato (senão lança "Arquivo de mapa inválido");
  - tudo numa transação;
  - pula a loja se existir alguma com `id` ou `originId` igual ao `originId` recebido;
  - pula também se houver uma loja a até 25 m cujo `storeTitle` normalizado (minúsculas, sem acentos, sem espaços nas pontas) seja igual ou contenha o recebido, ou vice-versa;
  - caso contrário, cria a loja com `sharedFrom = from` e `originId`, as categorias e as estrelas recebidas, e uma visita com `tripId` nulo, a nota e a foto.
- `toKml(stores: StoreSummary[], title: string): string`:
  - um `<Folder>` por categoria, usando a primeira categoria da loja, ou "Sem categoria";
  - cada `<Placemark>` com `<name>` = `storeTitle` e `<description>` = estrelas como "★★★★☆", categorias, `innerLocation` e `lastNote`, separados por " · ";
  - coordenadas no formato `lng,lat,0`;
  - escapar `& < > " '` em todo texto.

- [ ] Escrever os testes:
  - `buildShare` não contém as chaves `trips`, `visits` nem `tripId`;
  - importar o mesmo arquivo 2 vezes dá `added` N e depois 0;
  - uma loja recebida a 10 m de outra com o mesmo nome (com acento diferente) é pulada, e a nota local continua a mesma;
  - `mergeShare` com formato errado lança o erro e não muda nada;
  - `toKml` com o nome `Loja "A & B"` gera XML que o `DOMParser` de `@xmldom/xmldom` (devDependency) lê sem erro, e com 2 categorias distintas gera 2 `<Folder>`.
- [ ] FALHA → implementar → PASSA.
- [ ] Em Ajustes, adicionar:
  - "Compartilhar meu mapa": escolher as lojas (todas ou um filtro da Tarefa 7), "Incluir fotos" (sim/não) e o nome de quem envia (guardado em settings). Gera `MapaBRAS-mapa.mapabras` (zip) e abre o compartilhamento;
  - "Exportar para Google Maps": gera `MapaBRAS.kml`, abre o compartilhamento e mostra o passo a passo: "Abra mymaps.google.com no computador → Criar mapa → Importar → escolha o arquivo";
  - "Importar mapa": DocumentPicker, depois `mergeShare` e o aviso "N lojas adicionadas, M já existiam".
- [ ] Declarar `.mapabras` em `ios.infoPlist` (`CFBundleDocumentTypes` + `UTExportedTypeDeclarations`, UTI `br.mapabras.mapa`, conforme zip) e tratar a abertura do arquivo pelo Expo Router (`+native-intent`). Se não funcionar na montagem, manter só o botão "Importar mapa" e registrar isso no commit.
- [ ] Commit `feat: compartilhar mapa por arquivo e exportar KML para o Google Maps`.

### Tarefa 12: Gravação do trajeto em segundo plano

**Arquivos:** criar `src/tracking/tasks.ts`, `src/tracking/trip.ts`; mudar `src/app/_layout.tsx` (importar `../tracking/tasks` no topo) e `src/app/index.tsx` (botões Começar e Encerrar viagem).

**Interfaces (produz):**
- `TRIP_TASK = 'mapabras-viagem'`.
- `beginTrip(db): Promise<Trip>`:
  1. pede a permissão de primeiro plano e depois a de segundo plano. Se não vier "Sempre", mostra "Para gravar com a tela apagada: Ajustes > Mapa BRAS > Localização > Sempre" e não inicia;
  2. chama `startTrip`;
  3. chama `Location.startLocationUpdatesAsync(TRIP_TASK, { accuracy: High, distanceInterval: 12, activityType: Fitness, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true })`.
- `finishTrip(db): Promise<string>`: para a tarefa, chama `endTrip` e devolve o id da viagem.
- Em `tasks.ts` (escopo global):
  - `defineTask(TRIP_TASK)` abre o banco com `openAppDb`, roda `migrate`, chama `getActiveTrip`, grava os pontos com `addTripPoints` e chama `refreshRegionsIfMoved` (da Tarefa 13; até lá, uma função vazia).

- [ ] Ao abrir o app, se `getActiveTrip` existir mas a tarefa não estiver rodando (por exemplo, depois que o iPhone reiniciou), mostrar "Sua viagem estava em andamento. Continuar gravando?".
- [ ] Rodar `npx tsc --noEmit` e `npx expo lint`. Commit `feat: gravação do trajeto em segundo plano`.

### Tarefa 13: Avisos de lojas por perto

**Arquivos:** criar `src/tracking/regions.ts`, `src/tracking/alerts.ts`, `tests/regions.test.ts`; mudar `src/tracking/tasks.ts` e `src/app/_layout.tsx`.

**Interfaces (produz):**
- `selectRegions(stores: StoreSummary[], at: LatLng, activeTripId: string | null): { identifier: string; latitude: number; longitude: number; radius: 80; notifyOnEnter: true; notifyOnExit: false }[]`:
  - só lojas com `wantToGo`, `alertOn` e sem `excluded`;
  - fora as silenciadas na viagem atual (`silencedTripId === activeTripId`, quando `activeTripId` não é nulo);
  - as 20 mais próximas (`nearestN`).
- `ALERT_TASK = 'mapabras-avisos'` (geofencing) e `WATCH_TASK = 'mapabras-vigia'`:
  - fora de viagem, atualizações com `accuracy: Low`, `distanceInterval: 300`;
  - ligada só quando há pelo menos 1 loja com aviso e nenhuma viagem ativa.
- `refreshRegions(db, at: LatLng): Promise<void>`: chama `Location.startGeofencingAsync(ALERT_TASK, regions)`, ou `stopGeofencingAsync` se a lista vier vazia.
- `refreshRegionsIfMoved(db, at)`: só atualiza se a posição andou 200 m ou mais desde a última atualização (guardada em settings como `regionsAt`).
- `syncAlertWatcher(db): Promise<void>`: liga ou desliga a `WATCH_TASK` conforme a regra acima. Chamar ao abrir o app, ao mudar a lista "Quero ir" ou os avisos, e ao começar ou encerrar uma viagem.
- Ao receber Enter na `ALERT_TASK`:
  - buscar a loja pelo identifier;
  - se estiver silenciada na viagem ativa, ignorar;
  - senão, notificar com `{ title: 'Loja por perto', body: storeTitle + (innerLocation ? ' · ' + innerLocation : '') }` e `trigger: null`.
- `setNotificationHandler` com `shouldShowBanner`, `shouldShowList` e `shouldPlaySound` = true.

- [ ] Escrever os testes de `selectRegions`:
  - 25 lojas válidas → 20, as mais próximas;
  - uma loja excluída, uma com aviso desligado e uma silenciada na viagem 'T1' (com `activeTripId` 'T1') ficam de fora;
  - a mesma silenciada entra de volta quando `activeTripId` é null;
  - todas as regiões têm `radius` 80.
- [ ] FALHA → implementar → PASSA.
- [ ] Commit `feat: avisos de lojas por perto com troca automática das 20 mais próximas`.

### Tarefa 14: Entrega para o dono

**Arquivos:** mudar `LEIA-ME.md` e `README` (se existir); apagar as referências ao app de teste.

- [ ] Rodar `npx jest`, `npx tsc --noEmit`, `npx expo lint` e `npx expo-doctor` → tudo passa.
- [ ] Fazer push e conferir em `https://api.github.com/repos/joaolucasraposo1/mapabras/actions/runs?per_page=1` que a montagem terminou com `conclusion: success`.
- [ ] Reescrever o `LEIA-ME.md` em português simples:
  - como baixar e instalar pelo Sideloadly (sem arrastar: use o botão de escolher o arquivo);
  - renovação a cada 7 dias;
  - como fazer backup antes de renovar;
  - lista de testes do dono:
    1. começar uma viagem e andar 10 minutos com a tela apagada → a linha aparece;
    2. marcar uma loja, uma galeria e uma nova visita;
    3. classificar com estrelas e categorias;
    4. planejar por endereço → passar a uns 80 m da loja → chega a notificação "Loja por perto";
    5. abrir a rota no Google Maps;
    6. histórico;
    7. exportar e importar backup;
    8. compartilhar o mapa e exportar o KML;
    9. bateria depois de 1 hora gravando.
- [ ] Commit `docs: instruções de instalação e testes do app completo`.
