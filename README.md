# Time no Vermelho (timenovermelho.com.br) · versão 1.0 (10/12/2026, lançamento público)

Site de torcedor que mostra quais clubes brasileiros estão proibidos de registrar jogadores
(transfer ban) pela FIFA e pela Anresf, e quanto cada clube das Séries A e B deve.
Tudo se atualiza sozinho, menos os arquivos manuais: `data/anresf.json`, `data/passado.json`, `data/series.json` e `data/loja.json`.

## Páginas

- Todas as páginas têm no topo o botão de modo claro/escuro (lembra a escolha no aparelho) e o de atualizar.
- `index.html`: página inicial, nesta ordem: manchete com placar → "E o seu time?" (escolha da divisão e do clube; a ficha só aparece depois da escolha) → "Proibidos agora" (FIFA + Anresf numa lista só, cada linha leva à página do clube; "Na mira da Anresf" e "Quem entrou e quem saiu" dobrados) → radar de mercado (6 manchetes + "ver mais") → dívidas (10 maiores + "ver os outros") → todos os times (abas Série A/B/C/Outras, com situação, dívida e há quanto tempo está sem transfer ban) → perguntas.
- `<clube>/index.html`: uma página por clube (ex.: `/corinthians/`), com a resposta "tem transfer ban?" (selo Sim/Não/Na mira), placar e botões de mandar no WhatsApp no topo; depois punições (3 + "ver as outras"), Anresf, dívida, mercado (3 + "ver mais"), janela, loja e perguntas. **Geradas pelo robô.**
- `<clube>/og.jpg`: imagem do clube que aparece quando o link é mandado no WhatsApp. **Desenhada pelo robô quando o placar muda.**
- `sobre/index.html` (fontes e atualização), `privacidade/index.html` (o que fica no navegador e serviços de terceiros) e `404.html` (página de erro). **Geradas pelo robô** (`gerar-paginas.mjs`: mudar o texto lá, não nas páginas).
- `clube.css`: visual das páginas geradas. `og.png`: imagem da página inicial.

## Cores

- Base neutra (branco/cinza no claro, quase preto no escuro) e manchete escura de placar de estádio.
- Vermelho só para alarme: proibido, atraso, punição. Âmbar para "na mira" e negociação. Verde para "sem punição" e "sem atraso".
- Os tokens ficam no `:root` de `index.html` e de `clube.css` (`--red`, `--red-txt`, `--red-soft`, `--amber`, `--ok`…); a imagem de compartilhamento usa as mesmas cores (`gerar-imagens.mjs`, `VERSAO = 'v2-marca2'`).

## Dados (`data/`)

- `passado.json` (manual, com fonte): punições antigas da FIFA, de antes de o robô começar (07/12/2026). É daqui que sai o "há quanto tempo está sem transfer ban"; as saídas novas da lista o robô anota sozinho em `historico.json`.

- `series.json` (manual, com fonte): divisão de cada clube na temporada atual (2027). Os filtros por série, Todos os times e Seu time usam este arquivo. O painel de dívidas da Anresf continua sendo o dos clubes das Séries A e B de 2026. Trocar quando a CBF fechar a temporada seguinte; clube novo nas Séries A ou B entra também em `scripts/clubes.mjs` para ganhar página.
- `clubes.json`: clubes com página e a série de cada um, para a página inicial. Feito pelo gerador.
- `fifa.json`: punições da FIFA contra clubes do Brasil. Robô.
- `historico.json`: quem entrou e quem saiu da lista. Robô.
- `mercado.json`: radar de mercado dos clubes punidos (Google Notícias, só título e link). Robô.
- `transferencias.json`: lista oficial da Anresf das transferências registradas na janela. Robô.
- `cartoes.json` e `imagens.json`: controle das imagens de compartilhamento. Robô.
- `anresf.json`: dívidas, atrasos, bloqueios e prazos da Anresf. **Manual**, quando a Anresf publicar algo novo. Depois de editar, rode `node scripts/gerar-paginas.mjs` (ou espere o robô).

## Scripts (`scripts/`)

- `atualizar-fifa.mjs`: baixa a lista da FIFA (direto pela API; se falhar, pelo navegador com `--navegador`).
- `atualizar-mercado.mjs`: radar de manchetes e lista de transferências da Anresf.
- `gerar-paginas.mjs`: páginas dos clubes, lista de clubes da inicial, Sobre, Privacidade, 404, `sitemap.xml` e `data/cartoes.json`. Também guarda o bloco de ícones (`ICONES`), o tema (`TEMA_INI`, `TEMA_JS`) e o link de pular.
- `gerar-imagens.mjs`: desenha `<clube>/og.jpg` dos clubes que mudaram (precisa do Playwright; `--checar` só confere).
- `clubes.mjs`: nomes, UF e ids dos clubes.

## Robô

`.github/workflows/atualizar-fifa.yml` é chamado a cada 2 horas, no minuto 23 (o GitHub atrasa e pula parte das execuções agendadas; com 4 chamadas por dia só 2 rodavam), e também pelo botão
**Run workflow** em Actions. Ordem: FIFA → mercado → páginas → imagens → notificação → salva no repositório se algo mudou.
O GitHub Pages publica sozinho a cada commit.

## Infraestrutura

- Domínio: `timenovermelho.com.br` no Registro.br, com os servidores DNS da Cloudflare (`dolly.ns.cloudflare.com` e `zac.ns.cloudflare.com`).
- DNS na Cloudflare, tudo "Somente DNS": 4 registros A (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) e CNAME `www` → `mercadoapplebrasil.github.io`.
- Hospedagem: GitHub Pages, conta `mercadoapplebrasil`, repositório público `timenovermelho`, branch `main`, pasta raiz. Domínio no arquivo `CNAME`. Marcar **Enforce HTTPS** em Settings › Pages.
- Google: o arquivo `google5dd4744fd3b29297.html` na raiz (não apagar) verifica o site no Search Console da conta lucasgvilela@gmail.com; cadastrar no Search Console (propriedade de domínio, verificação por TXT na Cloudflare) e enviar `sitemap.xml`.
- Se o robô der erro de permissão: Settings › Actions › General › Workflow permissions › "Read and write permissions".

## transferbans.com.br (opcional)

Atalho para o site: na Cloudflare, criar a zona, um registro A `@` → `192.0.2.1` com a nuvem laranja (Proxied) e,
em Rules › Redirect Rules, redirecionar tudo para `https://timenovermelho.com.br` (301).

## Fontes

- FIFA Registration Ban List: https://knowledge.fifa.com/registration-bans
- Anresf, Painel de Solvência: https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso/painel-de-solvencia
- Anresf, monitoramento das transferências: https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso
- Bloqueios e prazos da Anresf: links dentro de `data/anresf.json`.

## Notificações (12/12/2026)

- O robô (`scripts/aviso-fifa.mjs`) grava o `aviso.json` quando há o que avisar, um aviso por execução, das 8h às 21h59:
  `lista` (a lista da Fifa mudou), `anresf` (bloqueio novo, bloqueio que caiu, entrou ou saiu da mira; compara com `data/anresf.json`),
  `mercado` (notícia de reforço em clube com punição em vigor; no máximo 2 por dia) e `semana` (resumo, na segunda-feira).
- O campo `clubes` do aviso leva os ids dos clubes citados. Lista vazia = aviso geral.
- No painel (Menu › Notificações) a pessoa liga e desliga cada tipo e escolhe até 5 times em "Seus times" (bloco `<!--ntf-time-->` do `index.html`;
  fica em `ntf-clubes-tnv` no aparelho). Sem time escolhido, recebe de todos.
- O filtro por time é feito no script de notificações (Apps Script "Avisos", versão 9: guarda `c_<inscrito>` e compara com `clubes` do aviso).
  O código fica em `bolaoloteca/fonte/avisos-Codigo.gs.txt`.
- O que já foi avisado fica no próprio `aviso.json` (`estado`, `anresf`, `vistos`, `semana`, `merc`): não apagar esses campos.

## Últimas mudanças no topo (12/12/2026)

- Bloco `<!--ultimas-->` do `index.html`, entre a manchete escura e "E o seu time?": "Últimos transfer bans" (5 clubes punidos por último) e "Últimos que caíram" (5 clubes que pagaram ou tiveram punição retirada por último), um clube por linha, com link para a página dele.
- Sai de `data/historico.json` (o que o robô anota) e, nas que caíram, também de `data/passado.json` (campo `fim`, com motivo e fonte). Atualiza sozinho.
