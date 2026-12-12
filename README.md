<div align="center">

<img src="docs/img/capa.webp" alt="Meraki Awards: painel do operador, telão com o resultado de um sorteio e a votação no celular" width="100%">

# Meraki Awards

**Sorteios, bingo e votação ao vivo para eventos de gala, em preto e dourado.**

[![Demonstração online](https://img.shields.io/badge/Demonstra%C3%A7%C3%A3o-ver%20online-d6b046?style=for-the-badge&labelColor=0b0b0d)](https://meraki-awards.vercel.app/)

![React](https://img.shields.io/badge/React-19-0b0b0d?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-8-0b0b0d?style=flat-square&logo=vite&logoColor=ffd62e)
![GSAP](https://img.shields.io/badge/GSAP-3-0b0b0d?style=flat-square&logo=greensock&logoColor=88ce02)
![Zustand](https://img.shields.io/badge/Zustand-5-0b0b0d?style=flat-square&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-0b0b0d?style=flat-square&logo=supabase&logoColor=3ecf8e)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-0b0b0d?style=flat-square&logo=vercel&logoColor=white)

</div>

## Sobre o projeto

O Meraki Awards nasceu para um evento de gala entre amigos. A organização queria uma experiência mais sofisticada do que os sites comuns de sorteio, com um visual coerente com a noite. O sistema reúne o que o evento precisava em um só lugar: sorteio de nomes, números e equipes, bingo, cronômetro e uma votação em que os convidados escolhem os vencedores de quesitos como "melhor look da noite" pelo próprio celular.

A estrutura segue a forma como o evento acontece. O operador conduz tudo pelo **painel** no notebook, e o público acompanha o **telão** em tela cheia no projetor, com animações de suspense, sons e confete dourado. Na votação, cada convidado entra por um QR Code e vota no **celular**, sem criar conta.

Sorteio, bingo, equipes e cronômetro funcionam inteiramente no navegador, sem servidor e sem internet. Só a votação depende de um banco online.

## Funcionalidades

### Sorteios

<img src="docs/img/painel-sorteio.webp" alt="Painel do operador na tela Novo sorteio" width="100%">

- **Três tipos:** nomes, números (dentro de um intervalo) e equipes (por quantidade de equipes ou por tamanho).
- **Prêmios em ordem:** cadastre os prêmios e sorteie um a um, com mais de um vencedor por rodada se quiser.
- **Opções por sorteio:** não repetir ganhador, sons e efeitos, confete dourado e duração do suspense.
- **Sorteio de teste:** ensaie no telão sem registrar nada no histórico.
- **Convidados:** cole a lista de nomes (um por linha) ou importe um CSV.
- **Histórico e backup:** exporte os resultados em TXT ou CSV e salve ou restaure um backup completo.
- **Sorteio justo:** o resultado vem da Web Crypto API (`crypto.getRandomValues`) com rejeição de amostras, o que evita viés. Os nomes que passam rápido na animação são só visuais, porque o vencedor já foi definido antes dela começar.

<p>
  <img src="docs/img/telao-sorteio.webp" alt="Telão revelando o ganhador de um prêmio" width="49%">
  <img src="docs/img/telao-equipes.webp" alt="Telão mostrando três equipes formadas" width="49%">
</p>

### Bingo

As cartelas são físicas, então o sistema chama as bolas com animação própria.

- Bingo de **75 ou 90 bolas**, com globo girando em canvas e a bola saindo com o número.
- Quadro com todos os números e destaque para os já sorteados, no painel e no telão.
- Letras **B I N G O** opcionais (bingo de 75), **desfazer última bola**, **nova rodada** e atalho de teclado (barra de espaço).
- As bolas são gravadas no instante em que saem, então um recarregamento não perde a rodada.

<img src="docs/img/telao-bingo.webp" alt="Telão do bingo com a bola 43 e o quadro de números sorteados" width="100%">

### Cronômetro

Contagem regressiva em tela cheia no telão, com atalhos de 1, 3, 5, 10 e 15 minutos, pausa, ajuste de 30 segundos e destaque visual nos últimos 10 segundos.

<img src="docs/img/telao-cronometro.webp" alt="Telão com o cronômetro em contagem regressiva" width="100%">

### Votação pelo celular

Os convidados votam em quesitos criados pelo operador, e o resultado é revelado no telão, um quesito por vez.

1. O operador cria, edita, reordena e exclui **quesitos** e escolhe, **para cada quesito**, quem pode ser **candidato**. Todos os presentes votam em todos os quesitos.
2. O painel gera um **QR Code** e o exibe no telão, com o total de votos chegando em tempo real.
3. Cada convidado abre a página no celular, sem login, e vota **uma vez por quesito**.
4. O operador **encerra a votação** e conduz a **revelação** com suspense, avançando e voltando entre os quesitos. O telão mostra o vencedor e, se quiser, o 2º e o 3º lugar.
5. Em caso de **empate**, o painel oferece três caminhos: sortear entre os empatados, abrir uma nova votação só entre eles ou revelar todos como vencedores.

<p>
  <img src="docs/img/painel-votacao-config.webp" alt="Painel de configuração da votação com quesitos e candidatos" width="49%">
  <img src="docs/img/painel-votacao-aberta.webp" alt="Painel com a votação aberta, contagem de votos e QR Code" width="49%">
</p>
<p>
  <img src="docs/img/telao-votacao-qr.webp" alt="Telão com o QR Code da votação" width="49%">
  <img src="docs/img/telao-votacao-vencedor.webp" alt="Telão revelando o vencedor de um quesito" width="49%">
</p>
<p align="center">
  <img src="docs/img/celular-lista.webp" alt="Celular: lista de quesitos" width="24%">
  <img src="docs/img/celular-escolha.webp" alt="Celular: escolha do candidato" width="24%">
  <img src="docs/img/celular-concluido.webp" alt="Celular: votos registrados" width="24%">
</p>

### Painel e telão

- O **telão** é uma janela separada, feita para o projetor, que recebe tudo do painel em tempo real.
- Durante uma animação, os botões que trocam a tela ficam bloqueados, para ninguém interromper a revelação por engano.
- Se o telão for recarregado (F5) ou aberto depois, ele volta direto ao resultado atual, sem repetir o suspense, o som e o confete.

## Como funciona

```mermaid
flowchart LR
  subgraph PC["Computador do operador (navegador)"]
    P["Painel<br/>/"]
    T["Telão<br/>/#/telao"]
    D[("Dados no<br/>navegador")]
    P -- BroadcastChannel --> T
    P --- D
  end
  C["Celulares dos convidados<br/>/#/votar"] -- "voto (HTTPS)" --> S[("Supabase<br/>PostgreSQL + funções RPC")]
  P -- "abrir, encerrar e apurar<br/>(senha do operador)" --> S
```

Algumas decisões de projeto:

- **Sem servidor para o que roda no evento.** Painel e telão conversam pelo `BroadcastChannel` do navegador e guardam o estado no `localStorage`. Se a internet cair, sorteio, bingo e cronômetro continuam funcionando.
- **Banco só para a votação.** Os celulares precisam enviar votos de aparelhos diferentes para um mesmo lugar, e para isso o projeto usa o Supabase, acessado direto por `fetch`, sem biblioteca cliente.
- **Banco fechado por padrão.** As tabelas têm RLS ligada e nenhum acesso direto para o público. Tudo passa por funções `SECURITY DEFINER` que validam o que entra: voto duplicado do mesmo aparelho, quesito inexistente, votação encerrada.
- **Senha do operador fora do site.** Ela fica no banco como hash SHA-256 e no navegador do operador, e não entra no código nem nas variáveis de build. Cada tentativa errada espera meio segundo antes de responder.
- **Votação sem login.** Cada celular recebe um identificador aleatório e o banco recusa um segundo voto do mesmo identificador no mesmo quesito. Essa trava vale por aparelho, e o combinado de bom senso entre os convidados cobre o resto.
- **Plano B offline.** A versão anterior do projeto, sem votação, roda 100% local e serve de reserva para o bingo caso a internet do local falhe.

## Tecnologias

| Tecnologia | Para que serve no projeto |
| --- | --- |
| [React 19](https://react.dev) | Interface do painel, do telão e da página de votação. |
| [Vite 8](https://vite.dev) | Servidor de desenvolvimento e build. Com `base: './'`, o site funciona em qualquer endereço de hospedagem. |
| [Zustand 5](https://zustand.docs.pmnd.rs) | Estado global com persistência no `localStorage` (convidados, prêmios, histórico, bingo e votação). |
| [GSAP](https://gsap.com) | Animações do telão: suspense, revelação de ganhadores, bola do bingo e pódio. |
| Web Audio API | Sons de suspense e fanfarra, gerados no próprio navegador, sem arquivos de áudio. |
| Canvas | Globo do bingo e confete dourado. |
| BroadcastChannel | Comunicação em tempo real entre o painel e o telão, sem servidor. |
| Web Crypto API | Sorteio com números aleatórios criptograficamente seguros. |
| [Supabase](https://supabase.com) | Banco PostgreSQL da votação, com RLS e funções RPC. |
| [qrcode](https://github.com/soldair/node-qrcode) | QR Code gerado localmente, então o telão não precisa de internet para mostrá-lo. |
| [Oxlint](https://oxc.rs/docs/guide/usage/linter) | Análise estática do código (`npm run lint`). |
| [Playfair Display](https://fontsource.org/fonts/playfair-display) e [Inter](https://fontsource.org/fonts/inter) | Tipografia do tema, instalada via Fontsource (sem depender de CDN). |
| [Vercel](https://vercel.com) | Hospedagem do site, com deploy automático a cada `git push`. |

## Estrutura de pastas

```
meraki-awards/
├── docs/
│   ├── GUIA-DE-USO.md        guia de operação no evento e configuração da votação
│   └── img/                  imagens do README
├── supabase/
│   └── schema.sql            tabelas, regras de acesso e funções do banco da votação
├── src/
│   ├── main.jsx              entrada e rotas: painel (/), telão (#/telao) e celular (#/votar)
│   ├── config.js             nome do evento e opções padrão
│   ├── theme.css             cores e fontes (preto e dourado)
│   ├── panel.css  screen.css  bingo.css  vote.css
│   ├── core/                 regras e estado, sem interface
│   │   ├── draw.js           sorteio de nomes, números e equipes (Web Crypto)
│   │   ├── bingo.js          sorteio de bolas e estado enviado ao telão
│   │   ├── timer.js          cronômetro regressivo
│   │   ├── store.js          estado global (Zustand) salvo no navegador
│   │   ├── channel.js        comunicação painel e telão (BroadcastChannel)
│   │   ├── screenLock.js     trava do telão durante as animações
│   │   ├── sound.js          sons pela Web Audio API
│   │   ├── confetti.js       confete dourado em canvas
│   │   ├── export.js         exportação de histórico em TXT e CSV
│   │   ├── vote.js           ranking, empate e estados do telão na votação
│   │   ├── voteApi.js        chamadas ao Supabase
│   │   ├── voteStore.js      estado da votação
│   │   └── voteActions.js    abrir, encerrar, desempate e revelação
│   ├── panel/                telas do operador (sorteio, bingo, votação, convidados, prêmios...)
│   ├── screen/               telão: palcos de sorteio, bingo, votação e cronômetro
│   ├── shared/               componentes usados no painel e no telão
│   └── vote/                 página de votação do celular
├── .env.example              modelo das variáveis do Supabase
├── index.html
├── vite.config.js
└── package.json
```

## Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20.19 ou superior (ou 22.12 ou superior)
- Uma conta gratuita no [Supabase](https://supabase.com), só se quiser usar a votação

### Rodando o sistema

```bash
git clone https://github.com/andreluiz-systems/meraki-awards.git
cd meraki-awards
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente http://localhost:5173). Esse é o **painel do operador**. Para o telão, clique em **Abrir telão** no painel ou abra `http://localhost:5173/#/telao` em outra janela.

Sorteio, bingo, equipes e cronômetro já funcionam assim, sem nenhuma configuração extra.

### Ativando a votação (Supabase)

1. Crie um projeto no Supabase.
2. Abra `supabase/schema.sql`, troque `TROQUE-ESTA-SENHA` pela senha do operador e salve **somente a sua cópia local**. Não envie a senha real para o GitHub.
3. No Supabase, em **SQL Editor**, cole o conteúdo do arquivo e clique em **Run**.
4. Em **Project Settings > API**, copie o endereço do projeto e a chave pública (`anon` ou `publishable`). Nunca use a chave `service_role` ou `secret`.
5. Copie `.env.example` para `.env` e preencha:

   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_KEY=sua-chave-publica
   ```

6. Reinicie o `npm run dev`. No painel, em **Votação > Conexão**, informe o endereço do site e a senha do operador e clique em **Testar conexão**.

As variáveis do `.env` entram no site na hora do build, então qualquer mudança nelas pede um novo build. O passo a passo completo está no [guia de uso](docs/GUIA-DE-USO.md).

### Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera a versão final na pasta `dist` |
| `npm run preview` | Serve a versão final localmente |
| `npm run lint` | Verifica o código com o Oxlint |

### Hospedando na Vercel

1. Envie o projeto para o GitHub.
2. Na Vercel, clique em **Add New > Project** e importe o repositório. O preset **Vite** é reconhecido sozinho.
3. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`.
4. Clique em **Deploy**. A cada `git push`, a Vercel publica a versão nova.

O endereço gerado é o que você informa no campo **Endereço do site hospedado** do painel, e o QR Code abre esse endereço na página de votação. As rotas usam `#`, então a hospedagem não precisa de configuração de redirecionamento.

## Limitações conhecidas

- **Voto repetido:** a trava é por aparelho. Quem limpar os dados do navegador ou usar outro aparelho consegue votar de novo, e o contador do painel mostra se o total passar do esperado.
- **Dados por endereço:** o painel guarda tudo no navegador, separado por endereço. Configure e use sempre o mesmo navegador e o mesmo endereço no evento, ou leve os dados pelo backup da aba Configurações.
- **Votação aberta:** a lista de quesitos fica travada. Para mudar algo, use **Reiniciar votação**, que apaga os votos.
- **Recarregar o painel durante a revelação:** o telão volta para a tela de espera, e basta clicar de novo nos botões de revelação.
- **Nomes muito longos:** o layout do telão foi pensado para primeiro e segundo nome.
- **Supabase gratuito:** projetos sem atividade por cerca de 7 dias são pausados. Reative ou teste a conexão perto do evento.
- **Sem testes automatizados no repositório.** Os fluxos foram validados com testes de ponta a ponta fora do projeto, e incluí-los aqui é um próximo passo natural.

## Documentação adicional

O [guia de uso](docs/GUIA-DE-USO.md) detalha a operação no evento, o bingo, a votação, a configuração do Supabase e os cuidados no dia.

## Autor

Feito por **André Luiz** ([@andreluiz-systems](https://github.com/andreluiz-systems)), estudante de Engenharia de Software.
