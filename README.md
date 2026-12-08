# Time no Vermelho (timenovermelho.com.br) · versão 4

Site de torcedor que mostra quais clubes brasileiros estão proibidos de registrar jogadores
(transfer ban) pela FIFA e pela Anresf, e quanto cada clube das Séries A e B deve.
Tudo se atualiza sozinho, menos `data/anresf.json`.

## Páginas

- `index.html`: página inicial (placar, lista da FIFA, radar de mercado, Anresf, dívidas, histórico, perguntas e a lista de clubes).
- `<clube>/index.html`: uma página por clube (ex.: `/corinthians/`), com a resposta "tem transfer ban?", placar, punições, dívida, mercado, janela e perguntas. **Geradas pelo robô.**
- `<clube>/og.jpg`: imagem do clube que aparece quando o link é mandado no WhatsApp. **Desenhada pelo robô quando o placar muda.**
- `sobre/index.html` (fontes, atualização e privacidade) e `404.html` (página de erro). **Geradas pelo robô.**
- `clube.css`: visual das páginas geradas. `og.png`: imagem da página inicial.

## Dados (`data/`)

- `fifa.json`: punições da FIFA contra clubes do Brasil. Robô.
- `historico.json`: quem entrou e quem saiu da lista. Robô.
- `mercado.json`: radar de mercado dos clubes punidos (Google Notícias, só título e link). Robô.
- `transferencias.json`: lista oficial da Anresf das transferências registradas na janela. Robô.
- `cartoes.json` e `imagens.json`: controle das imagens de compartilhamento. Robô.
- `anresf.json`: dívidas, atrasos, bloqueios e prazos da Anresf. **Manual**, quando a Anresf publicar algo novo. Depois de editar, rode `node scripts/gerar-paginas.mjs` (ou espere o robô).

## Scripts (`scripts/`)

- `atualizar-fifa.mjs`: baixa a lista da FIFA (direto pela API; se falhar, pelo navegador com `--navegador`).
- `atualizar-mercado.mjs`: radar de manchetes e lista de transferências da Anresf.
- `gerar-paginas.mjs`: páginas dos clubes, lista de clubes da inicial, Sobre, 404, `sitemap.xml` e `data/cartoes.json`.
- `gerar-imagens.mjs`: desenha `<clube>/og.jpg` dos clubes que mudaram (precisa do Playwright; `--checar` só confere).
- `clubes.mjs`: nomes, UF e ids dos clubes.

## Robô

`.github/workflows/atualizar-fifa.yml` roda 4 vezes por dia (22h23, 4h23, 10h23 e 16h23 de Brasília) e também pelo botão
**Run workflow** em Actions. Ordem: FIFA → mercado → páginas → imagens → salva no repositório se algo mudou.
O GitHub Pages publica sozinho a cada commit.

## Infraestrutura

- Domínio: `timenovermelho.com.br` no Registro.br, com os servidores DNS da Cloudflare (`dolly.ns.cloudflare.com` e `zac.ns.cloudflare.com`).
- DNS na Cloudflare, tudo "Somente DNS": 4 registros A (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) e CNAME `www` → `mercadoapplebrasil.github.io`.
- Hospedagem: GitHub Pages, conta `mercadoapplebrasil`, repositório público `timenovermelho`, branch `main`, pasta raiz. Domínio no arquivo `CNAME`. Marcar **Enforce HTTPS** em Settings › Pages.
- Google: cadastrar no Search Console (propriedade de domínio, verificação por TXT na Cloudflare) e enviar `sitemap.xml`.
- Se o robô der erro de permissão: Settings › Actions › General › Workflow permissions › "Read and write permissions".

## transferbans.com.br (opcional)

Atalho para o site: na Cloudflare, criar a zona, um registro A `@` → `192.0.2.1` com a nuvem laranja (Proxied) e,
em Rules › Redirect Rules, redirecionar tudo para `https://timenovermelho.com.br` (301).

## Fontes

- FIFA Registration Ban List: https://knowledge.fifa.com/registration-bans
- Anresf, Painel de Solvência: https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso/painel-de-solvencia
- Anresf, monitoramento das transferências: https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso
- Bloqueios e prazos da Anresf: links dentro de `data/anresf.json`.
