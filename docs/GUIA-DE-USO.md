# Meraki Awards | Guia de uso e configuração

Guia completo para operar o sistema no evento e configurar a votação. Para a visão geral do projeto, volte ao [README](../README.md).

Sistema de sorteio com visual de gala (preto e dourado) para o evento Meraki Awards.
Sorteio, bingo, equipes e cronômetro rodam 100% no navegador, sem servidor e sem internet.
Só a **votação** usa a internet (os celulares dos convidados enviam os votos para um banco no Supabase).

## Como rodar

Precisa do Node instalado.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente http://localhost:5173).

Para o dia do evento, o ideal é gerar a versão final e servir localmente:

```bash
npm run build
npm run preview
```

## Como usar no evento

1. Abra o painel do operador no notebook.
2. Clique em **Abrir telão**. Arraste a janela nova para o projetor e clique dentro dela uma vez. Isso libera o som e coloca em tela cheia.
3. Em **Convidados**, cole os nomes (um por linha) ou importe um CSV.
4. Em **Prêmios**, cadastre os prêmios na ordem em que serão sorteados.
5. Em **Sorteio**, escolha o tipo (nomes, números ou equipes), ajuste as opções e clique em **SORTEAR**.
6. Use **Sorteio de teste** para ensaiar. Ele aparece no telão, mas não entra no histórico.
7. No fim da noite, em **Histórico**, exporte em TXT ou CSV e, em **Configurações**, baixe um backup.

### Durante a animação do sorteio

- Enquanto um sorteio ou uma bola do bingo está saindo no telão, os botões que trocam a tela (tela de espera, cronômetro, histórico, outro sorteio) ficam bloqueados e voltam sozinhos quando a animação termina. Assim ninguém interrompe a revelação por engano.
- Se o telão for recarregado (F5) ou aberto depois, ele volta direto ao resultado atual, sem repetir o suspense, o som e o confete. Se for recarregado no meio do suspense, só roda o tempo que faltava.
- No cronômetro, o tempo só pode ser mudado com ele parado ou pausado. Clicar nos campos e sair sem mudar o valor não zera mais a contagem.

### Bingo

As cartelas são físicas. O sistema só chama as bolas.

1. Na aba **Bingo**, escolha 75 ou 90 bolas (só muda no começo de uma rodada).
2. Clique em **SORTEAR BOLA** (ou aperte a barra de espaço). O telão mostra o globo girando, a bola sai com o número e o quadro acende o número sorteado.
3. **Desfazer última bola** corrige um engano. **Nova rodada** apaga as bolas para começar outra.
4. Se as cartelas tiverem as letras B I N G O, ligue **Mostrar letra** (só no bingo de 75).
5. **Mostrar no telão** reexibe o bingo (sem animação) depois de usar o cronômetro ou a tela de espera.

As bolas ficam salvas na hora em que saem e entram no backup. Se o telão for recarregado, ele volta ao estado atual sem repetir a animação.

Os dados ficam salvos no navegador deste computador. Use sempre o mesmo navegador e o mesmo endereço (a porta também conta), senão a lista parece vazia.

## Votação (usa internet)

Todos os convidados votam pelo celular, sem login. Cada quesito tem a sua própria lista de candidatos: só quem você selecionar naquele quesito aparece para ser votado.

**Como usar no evento**

1. Aba **Votação**: crie os quesitos (pode reordenar e excluir antes de abrir), clique em um quesito e marque os candidatos dele (um quesito novo começa com uma cópia da lista do quesito aberto, e o botão "Copiar esta lista para todos os quesitos" repete a lista nos demais). Cada quesito precisa de pelo menos 2 candidatos. Depois ajuste as opções.
2. Em **Conexão**, informe o endereço onde o site está hospedado e a senha do operador. Clique em **Testar conexão**.
3. **Gerar QR Code e abrir votação**. O QR aparece no painel e vai para o telão (botão **QR no telão**). O telão mostra o total de votos chegando.
4. **Encerrar votação** quando acabar. Ninguém mais consegue votar.
5. Revelação: um quesito por vez, com **Revelar vencedor**, **← Voltar** e **Avançar →**. No fim, **Mostrar resumo no telão**.
6. Empate no 1º lugar: o painel avisa e você escolhe entre sortear entre os empatados, abrir uma **nova votação só entre eles** ou revelar todos como vencedores.

Detalhes:

- Cada celular vota **uma vez por quesito**. O celular guarda em quais já votou e o banco também recusa o segundo voto do mesmo aparelho. Quem apagar os dados do navegador ou usar outro aparelho consegue votar de novo: o aviso de bom senso na festa cobre isso. O contador do painel mostra se o total passar do esperado.
- Depois que a votação abre, a lista de quesitos fica travada. Para mudar algo, use **Reiniciar votação** (apaga os votos).
- Os nomes dos candidatos vêm da aba **Convidados**. Cadastre todo mundo lá antes.
- Depois de encerrar, os resultados ficam guardados no painel. Revelar, voltar e recarregar o telão não precisam de internet.
- O telão recarregado (F5) mostra o resultado já pronto, sem repetir o suspense. Se o painel for recarregado, o telão volta para a tela de espera: clique em **QR no telão** ou nos botões de revelação de novo.

### Configurar o Supabase (uma vez)

1. Crie uma conta e um projeto em https://supabase.com (o plano gratuito basta). Projetos gratuitos são pausados depois de 7 dias com pouca atividade: crie ou reative o projeto perto do evento.
2. Abra o arquivo `supabase/schema.sql`, troque a senha de exemplo (procure por `SENHA DO OPERADOR`) e salve.
3. No Supabase, vá em **SQL Editor > New query**, cole o conteúdo do arquivo e clique em **Run**. Isso cria as tabelas e as funções.
4. Em **Project Settings > API** copie o endereço do projeto (Project URL) e a chave pública (`anon` / `publishable`). Nunca use a chave `service_role` ou `secret`.
5. Na pasta do projeto, copie `.env.example` para `.env` e preencha:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_KEY=sua-chave-publica
```

6. Rode `npm run dev` ou faça o build (`npm run build`). **O arquivo `.env` é lido na hora do build**: se mudar a chave, gere o build de novo.

A senha do operador **não** vai para o `.env` nem para o site. Ela só existe no banco (guardada como hash) e no campo "Senha do operador" do painel, neste navegador.

### Hospedar o site

O projeto vira arquivos estáticos: rode `npm run build` (com o `.env` preenchido) e publique a pasta `dist` em qualquer hospedagem de site estático (GitHub Pages, Netlify, Cloudflare Pages, Vercel). O endereço final é o que você coloca no campo **Endereço do site hospedado** do painel; o QR Code abre esse endereço com `#/votar`.

Para testar em casa sem hospedar, rode `npm run dev -- --host`, abra o painel pelo endereço de rede que aparecer (por exemplo `http://192.168.0.10:5173/`), use esse mesmo endereço no campo de endereço e escaneie o QR com um celular na mesma rede Wi-Fi.

Cuidados no dia:

- Abra o painel e o telão com internet, antes de começar, e **não recarregue** as janelas durante o evento. Se a internet cair, sorteio, bingo e cronômetro continuam funcionando; só a votação para.
- O navegador guarda os dados por endereço. Configure e use sempre o mesmo endereço (ou leve tudo pelo exportar e importar da aba Configurações).
- Se a internet do local não for confiável, o plano B é a versão 2 do projeto (sem votação) rodando localmente.

## Onde mudar as coisas

| O que | Onde |
| --- | --- |
| Nome do evento, frase da tela de espera | `src/config.js` |
| Cores | `src/theme.css` (bloco `:root`) |
| Opções padrão (suspense, som, confete) | `src/config.js` |
| Visual do painel | `src/panel.css` |
| Visual do telão | `src/screen.css` |

## Estrutura

```
src/
  config.js          identidade do evento e padrões
  theme.css          cores e fontes em variáveis
  core/
    draw.js          sorteio com Web Crypto, números, equipes
    bingo.js         sorteio de bolas, letras B I N G O, estado enviado ao telão
    screenLock.js    trava do telão durante as animações
    store.js         estado (Zustand) salvo no localStorage
    channel.js       comunicação painel e telão (BroadcastChannel)
    vote.js          regras da votação: ranking, empate, estados do telão
    voteApi.js       chamadas ao Supabase (fetch)
    voteStore.js     estado da votação (salvo no localStorage)
    voteActions.js   abrir, encerrar, desempate, revelação
    timer.js         cronômetro regressivo
    sound.js         sons pela Web Audio API
    confetti.js      confete dourado em canvas
  panel/             telas do operador (BingoView.jsx é a aba do bingo)
  screen/Screen.jsx  tela do telão (animações com GSAP)
  screen/BingoStage.jsx, BingoGlobe.jsx   telão do bingo (globo em canvas, bola com GSAP)
  shared/BingoBoard.jsx   quadro de números, usado no painel e no telão
  bingo.css          estilos do bingo (telão e painel)
  panel/VoteView.jsx aba Votação do painel
  vote/VotePage.jsx  página do celular do convidado (#/votar)
  screen/VoteStages.jsx   telão: QR Code e revelação
  vote.css           estilos da votação (celular, painel e telão)
supabase/schema.sql  tabelas e funções do banco da votação
.env.example         modelo das chaves do Supabase
```

## Como o sorteio é feito

O resultado sai de `crypto.getRandomValues` com rejeição de amostras, o que evita viés de módulo.
Os nomes ou números que passam rápido na animação são só visuais. O vencedor já foi definido antes da animação começar.
