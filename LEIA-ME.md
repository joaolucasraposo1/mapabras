# Mapa BRAS no iPhone

## Versão em construção: primeira entrega (mapa, avatar e marcação)

O app novo chama-se **Mapa BRAS** e tem um identificador próprio. Ele é instalado **ao lado** do app de teste, sem substituí-lo. Depois de instalar o novo, você pode apagar o "Mapa BRAS Teste" do iPhone: segure o ícone e toque em **Remover app**.

**Como instalar:**
1. No GitHub, abra a aba **Actions**, entre na montagem mais recente do ramo `app-completo` e baixe o **MapaBRAS-teste-ipa** em **Artifacts**. O nome do arquivo continua o mesmo, mas o app dentro é o novo.
2. No Sideloadly, escolha o arquivo pelo **botão de selecionar**; arrastar não funciona. Depois clique em **Start**.
3. No iPhone: **Ajustes → Geral → VPN e Gerenciamento de Dispositivo → Confiar**, se ele pedir.

**O que testar nesta entrega:**
| # | Teste | O que deve acontecer |
|---|-------|---------------------|
| 1 | Abrir o app pela primeira vez | Aparecem os 6 avatares para escolher |
| 2 | Andar um pouco | O avatar se move no mapa e a setinha aponta para onde você está virado |
| 3 | Tocar em ◎ | O mapa volta para você. Um segundo toque faz o mapa seguir você (o botão fica azul) |
| 4 | **Marcar loja aqui** com foto e texto | A loja aparece no mapa como um pino laranja |
| 5 | Marcar só com texto, e depois só com foto | As duas salvam. Sem nenhum dos dois, aparece "Tire uma foto ou escreva algo" |
| 6 | Marcar como **Galeria**, com box | O pino fica roxo |
| 7 | Marcar de novo no mesmo lugar | O app pergunta "É a mesma loja?" e lista as lojas dali |
| 8 | Tocar num pino | Aparece um cartão com a loja e o botão **Ir**, que abre o Google Maps |

As telas Lojas, Próxima viagem, Minhas viagens e Ajustes ainda mostram "Em breve". A gravação com a tela apagada vem nas próximas entregas.

---

# Teste do Mapa BRAS no iPhone (app de teste antigo)

Este é um app **de teste, descartável**. Ele só serve para provar que estas três coisas funcionam no seu iPhone, sem pagar a Apple:

1. O mapa do Google aparece dentro do app.
2. O trajeto continua sendo gravado com o celular no bolso e a tela apagada.
3. O iPhone avisa quando você chega perto de um ponto marcado.

Se tudo funcionar, passamos para o app de verdade.

---

## Parte 1: Contas (só uma vez)

### 1.1 GitHub, onde o app é montado
1. Crie uma conta gratuita em https://github.com.
2. Clique em **New repository** e dê o nome `mapa-bras`.
   - **Public (público):** a montagem é gratuita e sem limite. Qualquer pessoa pode ver o código, mas nenhum dado seu fica no código.
   - **Private (privado):** só você vê. O plano gratuito permite cerca de 6 a 8 montagens por mês.
3. Me envie o endereço do repositório (algo como `github.com/seu-usuario/mapa-bras`). Eu envio o código para lá. Quando eu fizer isso, o Windows vai abrir uma janela para você entrar no GitHub; essa parte é com você.

### 1.2 Chave do Google Maps
1. Acesse https://console.cloud.google.com e crie um projeto chamado `Mapa BRAS`.
2. O Google vai pedir um cartão para criar a conta de faturamento. Mostrar o mapa no celular (o "Maps SDK for iOS") não é cobrado.
3. No menu, vá em **APIs e serviços → Biblioteca**, procure **Maps SDK for iOS** e clique em **Ativar**.
4. Vá em **APIs e serviços → Credenciais → Criar credenciais → Chave de API**.
5. Clique na chave criada. Em **Restrições de API**, escolha **Restringir chave** e marque só o **Maps SDK for iOS**. Salve.
   - Por enquanto, não restrinja por app: o programa de instalação pode mudar o identificador do app. Depois do teste, vamos travar a chave também por app.
6. Por segurança, crie um **alerta de orçamento** de R$ 10 em **Faturamento → Orçamentos e alertas**.
7. Copie a chave. **Não me mande a chave pelo chat.** Ela vai direto para o GitHub, no passo 1.3.

### 1.3 Guardar a chave no GitHub
No repositório: **Settings → Secrets and variables → Actions → New repository secret**.
- Name: `GOOGLE_MAPS_API_KEY`
- Secret: cole a chave do Google

---

## Parte 2: Montar o app

1. No repositório, abra a aba **Actions**, escolha **Montar app iPhone** e clique em **Run workflow**.
2. Espere de 20 a 30 minutos, até aparecer um círculo verde.
3. Clique na montagem e, embaixo, em **Artifacts**, baixe `MapaBRAS-teste-ipa`.
4. O download é um `.zip`. Descompacte para tirar o arquivo `MapaBRAS-teste.ipa`.

Se aparecer um X vermelho, me avise. Eu leio o erro e corrijo.

---

## Parte 3: Instalar no iPhone

### No PC (só uma vez)
1. Instale o **iTunes** e o **iCloud** baixados do site da Apple, **não da Microsoft Store**:
   - iTunes (64 bits): https://www.apple.com/itunes/download/win64
   - iCloud: https://updates.cdn-apple.com/2020/windows/001-39935-20200911-1A70AA56-F448-11EA-8CC0-99D41950005E/iCloudSetup.exe
   - Se já tiver as versões da Microsoft Store instaladas, desinstale-as antes.
   - Depois de instalar, reinicie o PC.
2. Instale o **Sideloadly** pelo site oficial, https://sideloadly.io.

### Instalar o app
1. Ligue o iPhone no PC pelo cabo. Desbloqueie o iPhone e toque em **Confiar** neste computador.
2. Abra o Sideloadly e arraste o `MapaBRAS-teste.ipa` para dentro dele.
3. Digite o seu Apple ID e clique em **Start**. Você mesmo digita a senha.
   - Se preferir, crie um Apple ID separado só para isso.

### No iPhone (só na primeira vez)
1. **Ajustes → Privacidade e Segurança → Modo de Desenvolvedor**: ative e reinicie o iPhone.
2. **Ajustes → Geral → VPN e Gerenciamento de Dispositivo**: toque no seu Apple ID e em **Confiar**.

O app vale por **7 dias**. Depois disso, ligue o iPhone no PC e repita o "Instalar o app" com o mesmo arquivo. Leva cerca de 1 minuto.

---

## Parte 4: O que testar

Anote o que acontecer em cada item e me conte.

| # | Teste | O que deve acontecer |
|---|-------|---------------------|
| 1 | Abrir o app | No alto aparece "Mapa: Google", e o mapa do Google mostra o Brás |
| 2 | Tocar em **Começar a gravar trajeto** | O iPhone pede a localização. Escolha **Permitir ao usar o app** e depois **Mudar para "Sempre"** |
| 3 | Bloquear a tela e andar uns 10 minutos com o celular no bolso | Uma barra ou ícone azul de localização aparece no alto do iPhone |
| 4 | Desbloquear e abrir o app | O caminho aparece em roxo no mapa, com os km e os pontos no alto |
| 5 | Tocar em **Criar aviso aqui**, afastar-se uns 200 m com a tela apagada e voltar | Chegam duas notificações: uma ao sair da área e outra ao voltar |
| 6 | Deixar gravando por 1 hora | Anote quanto de bateria gastou |

Também é bom deixar o app fechado (deslizado para cima) durante um trecho e ver se o trajeto continua sendo gravado. Isso nos ajuda a saber como o iPhone se comporta.
