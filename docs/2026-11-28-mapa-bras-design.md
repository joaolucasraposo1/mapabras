# Mapa BRAS: desenho do app

Data: 28/11/2026. Situação: aprovado pelo dono.

## 1. Para que serve

O dono do app compra roupas no Brás (São Paulo) em viagens que duram de 13 a 14 horas, andando a pé por várias ruas e galerias. Tudo acontece muito rápido. Hoje não há um jeito prático de lembrar onde comprou o quê: salvar lojas no Google Maps é confuso.

O Mapa BRAS é um app pessoal de iPhone para:

1. **Durante a viagem:** gravar o caminho do dia e marcar cada loja ou galeria onde parar, com foto, texto ou os dois, em poucos segundos.
2. **Antes da próxima viagem:** planejar as lojas a visitar (digitando o endereço ou escolhendo lojas já marcadas), receber um aviso ao passar perto delas e abrir a rota no Google Maps.
3. **Depois:** ver o histórico das últimas viagens (ruas e lojas onde mais parou, quilômetros andados) para comprar melhor e se cansar menos.

**O critério de sucesso** é este: na próxima viagem ao Brás, o dono usa o app o dia todo sem atrapalhar as compras, e na viagem seguinte usa o que marcou para planejar o caminho.

## 2. Objetivos, o que não faz e o que seria fracasso

**Objetivos**
- Marcar uma loja em até cerca de 5 segundos: um toque para abrir, foto e/ou texto, um toque para salvar.
- Gravar o trajeto com o celular no bolso e a tela apagada durante o dia inteiro.
- Avisar quando o dono passa perto de uma loja planejada.
- Levar uma loja ou uma rota para o Google Maps com um toque, sem copiar endereço.
- Mostrar estatísticas simples das últimas viagens.

**Não faz (fora desta versão)**
- Conta, login, nuvem ou sincronização entre aparelhos. Os dados ficam só no iPhone, com backup manual.
- Mapa compartilhado ao vivo entre pessoas, com servidor e login. Compartilhar por arquivo está incluído (seção 5.7).
- Android.
- Controle financeiro (somar gastos, notas fiscais). Os preços ficam só no texto livre da marcação.
- Mapa do Google dentro do app (veja a seção 4). O código fica preparado para isso.

**Seria fracasso, mesmo funcionando**
- Marcar uma loja demorar ou exigir muitos toques. Nesse caso o dono deixa de marcar.
- Perder as marcações, seja num travamento ou quando o app expira e precisa ser renovado.
- A bateria acabar antes do fim do dia por causa do app, mesmo com o carregador portátil que o dono leva.
- Ficar confuso como o Google Maps, que é justamente o problema de hoje.

## 3. Limitações

- **iPhone**, e o dono não tem Mac (usa Windows).
- **Sem custo:** a conta paga de desenvolvedor da Apple (US$ 99 por ano) não cabe no orçamento agora.
  - O app é montado sem assinatura num Mac do GitHub (GitHub Actions) e instalado com o Sideloadly usando o Apple ID gratuito do dono.
  - **A instalação vale por 7 dias** e precisa ser renovada pelo cabo. Os dados precisam continuar no celular depois da renovação.
- **O Apple ID gratuito não permite notificações enviadas pela internet** (o recurso de push). Os avisos do app precisam ser gerados no próprio celular.
- **O iPhone vigia no máximo 20 áreas de aviso ao mesmo tempo.**
- **Dentro das galerias o GPS erra muito.** Várias lojas acabam caindo no mesmo ponto do mapa.
- O dono não é programador. Tudo fica em português do Brasil, com instruções passo a passo.

## 4. Formas de construir que consideramos

| Opção | Como funciona | Prós e contras | Decisão |
|---|---|---|---|
| A. App instalado, com conta paga da Apple | Expo, instalado pelo TestFlight | Faz tudo e a instalação não expira, mas custa cerca de R$ 550 por ano | Descartada por causa do custo |
| **B. App instalado, sem conta paga** | Expo, montado no GitHub, instalado pelo Sideloadly | Faz tudo, mas precisa renovar a cada 7 dias pelo cabo | **Escolhida** |
| C. Site que funciona como app | Página aberta no Safari | Grátis, mas o iPhone para o GPS quando a tela apaga: não grava o trajeto e não dá avisos | Descartada |

**Mapa:** começamos com o mapa do Google dentro do app. O Google Cloud pediu um pré-pagamento para ativar a conta, então o dono escolheu o **mapa da Apple** (grátis) dentro do app, com botões que abrem a loja ou a rota **no Google Maps**.

**Situação do teste:** o app de teste foi montado no GitHub, instalado com o Sideloadly e abriu no iPhone. **Ainda faltam** os testes de gravação com a tela apagada, de aviso ao chegar perto e de consumo de bateria. Se algum desses falhar, o desenho precisa ser revisto (veja a seção 7).

## 5. O que o dono decidiu

### 5.1 Tela principal: o mapa
- O mapa da Apple ocupa a tela toda.
- **Avatar** no lugar do ponto azul, acompanhando a posição do dono, com uma setinha mostrando a direção.
  - Avatares aprovados: femininos 1 (cabelo longo), 2 (coque) e 5 (chanel e óculos); masculinos 6 (cabelo curto), 7 (barba) e 8 (boné). Os desenhos estão em `docs/avatares-aprovados.svg`.
  - O dono escolhe o avatar na primeira vez que abre o app e pode trocar depois.
- **Botão de recentralizar:** volta o mapa para a posição do dono.
- **Pinos no mapa:**
  - lojas onde já parou;
  - lojas planejadas, com aviso;
  - galerias.
- **Trajeto do dia** desenhado como uma linha.
- **No alto:** se está gravando, o tempo de viagem e os quilômetros.
- **Embaixo:** um botão grande **"Marcar loja aqui"**.

### 5.2 Marcação rápida
- Usa o ponto do GPS na hora. A rua é preenchida sozinha pelo endereço daquele ponto.
- **Foto e/ou texto.** As duas coisas são opcionais, mas é preciso pelo menos uma. Exemplo de texto: "Blusas a R$10".
- Escolha entre **Loja** e **Galeria**. Para galeria, um campo de texto para nome, andar e box. Exemplo: "Galeria Pagé, 2º andar, box 45".
  - **"Galeria" marca uma loja que fica dentro de uma galeria.** Não existe um cadastro separado de galerias. O dono já disse que, dentro da galeria, basta descrever e marcar como galeria para saber que a loja está ali.
  - Os dados: uma loja tem um tipo (`loja` ou `galeria`) e um campo opcional de localização interna.
  - No mapa, lojas do tipo galeria usam um pino diferente. Quando várias ficam no mesmo ponto, aparecem agrupadas num pino com um número e, ao tocar, a lista abre.
- Um toque em **Salvar**.

### 5.3 Planejar a próxima viagem
- Adicionar uma loja **digitando o endereço**. Exemplo: "Rua Henrique Dias, 150".
- Adicionar uma loja **escolhendo entre as já marcadas** (opção "Quero voltar aqui").
- Cada loja planejada tem o **aviso de passar perto** ligado.
- Botão **"Abrir rota no Google Maps"** com as lojas planejadas, no modo a pé.

- **Endereço digitado vira loja salva na hora.** Ela entra na aba Lojas, ainda sem visitas, e já fica na lista "Quero ir", com aviso.
- **A lista "Quero ir" é uma só e contínua**, e não uma por viagem. (Sugestão minha, que o dono não contestou.)
  - Depois que o dono marca uma visita numa loja da lista, o aviso dela fica em silêncio até o fim daquela viagem.
  - A loja continua na lista até o dono tirar.
- **O dono planeja mais de 20 lojas.** Por isso o app troca sozinho quais 20 estão sendo vigiadas, conforme a posição (veja a seção 6, item 5).

### 5.3.1 Aba "Lojas"
- Lista de **todas as lojas**: visitadas e salvas por endereço.
- Cada loja pode ser **classificada** com:
  - **estrelas de 1 a 5**, a nota do dono para aquela loja;
  - **categorias**, que dizem o que a loja vende: blusas, calcinhas, jeans e outras.
    - Uma loja pode ter várias categorias.
    - O dono cria categorias novas digitando o nome. As que ele já usou aparecem como sugestão, para tocar e marcar rápido.
- A lista pode ser **filtrada** por categoria e por estrelas, e **ordenada** por nota, por número de visitas ou pela última visita.
- Na tela de planejar, o dono pode adicionar lojas à lista "Quero ir" a partir desses filtros. Exemplo: todas as de "calcinhas" com 4 estrelas ou mais.
- A classificação pode ser feita depois da viagem, para não atrasar a marcação na hora.
- Cada loja pode ser **excluída dos trajetos futuros**: deixa de ser sugerida, sai da lista "Quero ir" e não gera aviso. O histórico dela é mantido.
- Cada loja pode ser **apagada de vez**, com confirmação.

### 5.4 Aba lateral de avisos
- Um botão abre uma aba deslizando da lateral, com a lista das lojas planejadas e seus avisos.
- Tocar numa loja leva o mapa até ela.
- Para cada loja: ligar ou desligar o aviso, e o botão **"Ir com Google Maps"**.

### 5.5 Gravar a viagem
- Gravar o caminho do dia (13 a 14 horas) com o celular no bolso e a tela apagada.
- No fim do dia: o caminho, os pontos onde parou e os quilômetros andados.

### 5.6 Histórico
- **Últimas 5 viagens:** quilômetros, número de paradas, ruas onde mais parou e lojas onde mais voltou.

### 5.7 Compartilhar o mapa com outra pessoa
O dono quer poder passar o seu mapa, com as lojas já marcadas e classificadas, para outro usuário no futuro. Há dois formatos, os dois por arquivo e sem servidor:

**A. Arquivo do Mapa BRAS (para quem tem o app)**
- Em "Compartilhar meu mapa", o dono escolhe:
  - **quais lojas vão:** todas, por categoria ou por estrelas;
  - **se as fotos vão junto.**
- O app gera um único arquivo para mandar pelo WhatsApp, por e-mail ou pelo app Arquivos.
- Vão junto: as lojas, a posição, o tipo (loja ou galeria) e a localização interna, os textos, as estrelas e as categorias. **Trajetos, viagens e histórico de visitas não vão**, porque são pessoais.
- A outra pessoa abre o arquivo no app dela, pelo "Abrir com…" do iPhone ou pelo botão "Importar mapa", e as lojas entram no mapa dela.

**B. Arquivo para o Google Maps (para quem não tem o app, inclusive Android)**
- O app gera um arquivo KML com as lojas escolhidas, para importar no Google My Maps, que é grátis.
- Cada loja aparece com nome, estrelas, categorias e texto. As categorias viram camadas no My Maps.
- Fotos não vão nesse formato.
- O app mostra um passo a passo curto de como importar no My Maps.

**Minhas decisões para a importação (A):**
- Lojas importadas ficam marcadas como **"Compartilhada por [nome do arquivo ou de quem enviou]"**, e a aba Lojas tem um filtro para elas.
- Se a loja já existe no app de quem recebe (mesmo identificador de origem, ou a menos de 25 m e com nome ou texto parecido), **os dados de quem recebe têm prioridade**. Assim, importar nunca apaga nem muda uma nota já dada.
- As lojas importadas chegam com as estrelas e categorias de quem enviou, e quem recebe pode mudar depois.
- Cada loja tem um identificador único desde a criação, para que importar o mesmo arquivo duas vezes não duplique nada.

## 6. Minhas decisões (o dono pode corrigir)

1. **Começar e encerrar a viagem.**
   - O trajeto só é gravado depois que o dono toca em **"Começar viagem"**. Isso economiza bateria fora do Brás.
   - **"Encerrar viagem"** fecha a viagem e mostra um resumo.
   - Se o dono marcar uma loja sem ter começado a viagem, o app oferece começar.
   - Os avisos de lojas planejadas funcionam mesmo sem viagem em andamento, porque o dono pode estar chegando ao Brás.
2. **Mesma loja, nova visita.**
   - Ao marcar a menos de cerca de 25 m de uma loja que já existe, o app pergunta "É a mesma loja?" e mostra as lojas daquele ponto. Isso cobre as galerias, onde várias lojas ficam juntas.
   - Se for a mesma, a marcação vira uma nova **visita** daquela loja. É isso que alimenta "lojas onde mais voltei".
   - Se não for, vira uma loja nova.
3. **Nome da loja:** opcional. Se o dono não der nome, o app mostra o começo do texto ou "Loja na R. São Caetano".
4. **Raio do aviso:** cerca de 80 m, o suficiente para avisar na esquina, antes de passar da loja.
5. **Mais de 20 avisos:** o app mantém ativos sozinho os 20 mais próximos da posição atual e troca conforme o dono anda.
6. **Ordem da rota:**
   - O app sugere uma ordem que começa na posição atual e vai sempre para a loja mais próxima ainda não visitada. O dono pode reordenar arrastando.
   - Como o Google Maps aceita uns 9 a 10 pontos por rota, rotas maiores são divididas em partes, como "Parte 1" e "Parte 2".
7. **Abrir no Google Maps:** usa o link oficial de rotas do Google (`https://www.google.com/maps/dir/?api=1&...&travelmode=walking`). Ele abre o app do Google Maps se estiver instalado e, se não, o navegador. Não precisa de chave nem custa nada.
8. **Endereço digitado para pino no mapa:** usa o serviço de endereços da própria Apple, que é grátis e não precisa de chave.
9. **Onde os dados ficam:**
   - Banco de dados no próprio iPhone (SQLite).
   - Fotos reduzidas para algo em torno de 1600 px, guardadas na pasta do app.
10. **Backup:**
    - Ajustes → **Exportar backup** gera um único arquivo com as lojas, as viagens e as fotos, para salvar no app Arquivos ou mandar por WhatsApp.
    - **Importar backup** restaura esse arquivo.
    - O app lembra de fazer backup quando o último tiver mais de 7 dias.
11. **Bateria:**
    - Durante a viagem, o GPS grava um ponto a cada cerca de 10 a 15 m, sem pausa automática.
    - O indicador azul de localização do iPhone fica ligado, para o dono saber que está gravando.
12. **Uso com uma mão:** botões grandes na parte de baixo da tela e textos curtos, em português.
13. **Projeto:** o app de verdade substitui o teste no mesmo repositório do GitHub (`joaolucasraposo1/mapabras`), mantendo o mesmo sistema de montagem. O identificador do app passa a ser `br.mapabras.app`. O teste pode ser apagado do iPhone depois.
14. **O que é uma "parada":** cada marcação, seja de loja nova ou de nova visita. O app não tenta descobrir paradas pelo GPS, porque com um ponto a cada 10 a 15 m ficar parado quase não deixa rastro.
15. **Ordem da construção:**
    - Primeiro as partes que não dependem dos testes pendentes: mapa, avatar, marcação, lojas, planejamento, histórico e backup.
    - A gravação com a tela apagada e os avisos ficam isolados num módulo próprio e são construídos por último. Assim, se o teste mostrar um problema, só esse módulo muda.
16. **Mapa do Google no futuro:** o código continua aceitando a chave `GOOGLE_MAPS_API_KEY`, como no teste. Se ela for cadastrada, o mapa troca sem mudar o código.

## 7. Riscos e o que ainda depende do teste no iPhone

- **Gravação com a tela apagada (ainda não testada).** Se o iPhone interromper a gravação, a alternativa é o modo "mudanças significativas de localização", que é menos preciso e grava menos pontos. Nesse caso, avisar o dono e rever o critério de sucesso.
- **Avisos por área (ainda não testados).** Se não chegarem com a tela apagada, rever o raio e o tipo de aviso.
- **Bateria em 14 horas (ainda não medida).** Se gastar demais, gravar menos pontos (por exemplo, a cada 25 m) e usar o GPS com menos precisão.
- **Renovação a cada 7 dias.** Se a renovação falhar, o app pode precisar ser reinstalado, e os dados se perderiam. Por isso o backup é obrigatório, e não um extra.

## 8. Fica a critério de quem construir

- A organização das telas no código, os nomes e as bibliotecas compatíveis com o Expo SDK 58.
- O desenho exato dos pinos, das cores e da aba lateral, seguindo o esboço de 28/11/2026: mapa em tela cheia, botão grande embaixo e informações no alto.
- O formato do arquivo de backup.
- Como desenhar os 6 avatares no app (imagens ou SVG), mantendo a aparência aprovada.
