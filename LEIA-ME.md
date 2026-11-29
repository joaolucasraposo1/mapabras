# Mapa BRAS: como instalar e testar no iPhone

O app é montado de graça num computador Mac do GitHub e instalado no seu iPhone pelo **Sideloadly**, com o seu Apple ID. Você não precisa de Mac nem de conta paga da Apple.

---

## 1. Baixar o app

1. Abra https://github.com/joaolucasraposo1/mapabras/actions (você precisa estar logado).
2. Clique na montagem mais recente que tenha o **círculo verde**.
3. Desça até **Artifacts** e baixe **MapaBRAS-teste-ipa**. O nome é antigo, mas o app dentro é o Mapa BRAS completo.
4. Descompacte o `.zip`: clique com o botão direito → **Extrair tudo**. Dentro está o arquivo `MapaBRAS-teste.ipa`.

## 2. Instalar no iPhone

1. Ligue o iPhone no PC pelo cabo, desbloqueie a tela e toque em **Confiar**.
2. Abra o **Sideloadly**.
3. Clique no **botão do ícone de app (IPA)** e escolha o arquivo. **Não arraste o arquivo**, porque não funciona.
4. Confira se o seu iPhone aparece em **iDevice**, digite o seu Apple ID e clique em **Start**.
5. Espere aparecer **Done**.
6. No iPhone, se for a primeira vez: **Ajustes → Geral → VPN e Gerenciamento de Dispositivo** → seu Apple ID → **Confiar**.

Na primeira vez, o **Modo de Desenvolvedor** precisa estar ligado: **Ajustes → Privacidade e Segurança → Modo de Desenvolvedor**.

O app novo se chama **Mapa BRAS**. O antigo, **Mapa BRAS Teste**, pode ser apagado: segure o ícone → **Remover app**.

## 3. A cada 7 dias: renovar

O Apple ID gratuito faz o app parar de abrir depois de 7 dias.

1. **Antes de renovar**, abra o app → ☰ → **Ajustes e backup** → **Exportar backup**, e salve o arquivo no app Arquivos ou mande para você mesmo no WhatsApp.
2. Ligue o iPhone no PC e repita a parte 2 com o mesmo arquivo `.ipa`. As lojas e viagens continuam no app.
3. Se algum dia sumirem, use **Ajustes → Importar backup**.

---

## 4. O que testar

Anote o que acontecer em cada item e me conte, principalmente o que **não** funcionar.

### Em casa
| # | Teste | O que deve acontecer |
|---|-------|---------------------|
| 1 | Abrir o app pela primeira vez | Aparecem os 6 avatares para escolher |
| 2 | Tocar em ◎ (canto de baixo) | O mapa vai até você. Um segundo toque faz o mapa seguir você (o botão fica azul) |
| 3 | **Marcar loja aqui** → foto e/ou texto → **Salvar** | O app pergunta se quer começar a viagem; depois aparece um pino laranja no mapa |
| 4 | Marcar como **Galeria**, com o box | O pino fica roxo. Marcar de novo no mesmo lugar faz o app perguntar "É a mesma loja?" |
| 5 | ☰ → **Lojas** → tocar numa loja | Dá para dar estrelas, criar categorias, "Quero ir aqui", "Excluir dos trajetos" e "Apagar loja" |
| 6 | ☰ → **Próxima viagem** → digitar "Rua Henrique Dias, 150" → **+** | A loja entra na lista "Quero ir" e o iPhone pede a localização **Sempre** e as notificações. Aceite |
| 7 | **Abrir rota no Google Maps** | O Google Maps abre com as lojas da lista, a pé |
| 8 | 🔔 no mapa | Abre a aba lateral com os avisos; dá para desligar o aviso de uma loja |
| 9 | ☰ → **Ajustes e backup** → **Exportar backup** e depois **Importar backup** | O backup é salvo e restaurado |
| 10 | **Ajustes** → **Compartilhar** e **Exportar para Google Maps** | Abre o menu de compartilhar do iPhone com o arquivo |

### Na rua (na próxima saída, não precisa ser no Brás)
| # | Teste | O que deve acontecer |
|---|-------|---------------------|
| 11 | Tocar em **Começar viagem**, bloquear o iPhone e andar 10 minutos | Aparece o ícone azul de localização no alto do iPhone. Ao abrir o app, o caminho aparece tracejado e os km sobem |
| 12 | Planejar uma loja numa rua por onde você vai passar e passar a uns 80 m dela com a tela apagada | Chega a notificação **"Loja por perto"** |
| 13 | Tocar na barra "● Gravando" → **Encerrar** | Aparece o resumo da viagem (tempo, km, paradas) |
| 14 | ☰ → **Minhas viagens** | Km, paradas, ruas onde mais parou e lojas onde mais voltou |
| 15 | Deixar gravando por 1 hora | Anote quanto de bateria gastou |

---

## Para quem for mexer no código

- Testes: `npx jest` · Tipos: `npx tsc --noEmit` · Lint: `npx eslint .`
- O desenho do app está em `docs/2026-11-28-mapa-bras-design.md`, e o plano de construção em `docs/superpowers/plans/`.
- Para ter o mapa do Google dentro do app, cadastre a chave `GOOGLE_MAPS_API_KEY` em Settings → Secrets → Actions do repositório e monte de novo.
