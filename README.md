# Time no Vermelho (timenovermelho.com.br) · v3 (versão final)

Site de torcedor que mostra quais clubes brasileiros estão proibidos de registrar jogadores
(transfer ban) pela FIFA e pela Anresf, e quanto cada clube das Séries A e B deve.

## O que tem aqui

- `index.html`: o site inteiro (uma página).
- `data/fifa.json`: punições da FIFA contra clubes do Brasil. **O robô atualiza sozinho.**
- `data/historico.json`: quem entrou e quem saiu da lista. **O robô atualiza sozinho.**
- `data/mercado.json`: radar de mercado, manchetes de contratação, venda e negociação dos clubes punidos (Google Notícias, só título e link). **O robô atualiza sozinho.**
- `data/transferencias.json`: lista oficial da Anresf das transferências registradas na janela. **O robô atualiza sozinho.**
- `data/anresf.json`: dívidas, atrasos, bloqueios e prazos da Anresf. Atualização manual, quando a Anresf publicar algo novo.
- `scripts/atualizar-fifa.mjs` e `scripts/atualizar-mercado.mjs`: os robôs. `scripts/clubes.mjs`: nomes dos clubes.
- `.github/workflows/atualizar-fifa.yml`: agenda o robô 4 vezes por dia (22h23, 4h23, 10h23 e 16h23 de Brasília).
- `CNAME`, `robots.txt`, `sitemap.xml`, `favicon.svg`, `apple-touch-icon.png`, `og.png` (imagem que aparece quando o link é mandado no WhatsApp).

## Como colocar no ar (mesmo esquema dos outros sites)

1. Registro.br: pagar a fatura do `timenovermelho.com.br` quando chegar.
2. GitHub (conta mercadoapplebrasil): criar o repositório **público** `timenovermelho` e subir todos os arquivos.
   - A pasta `.github` é escondida no Mac. No Finder, aperte Cmd + Shift + . (ponto) para ela aparecer antes de arrastar.
   - Se preferir, crie o arquivo pelo GitHub: Add file › Create new file, nome `.github/workflows/atualizar-fifa.yml`, e cole o conteúdo.
3. GitHub › Settings › Pages: Deploy from a branch, `main`, pasta `/ (root)`. Custom domain: `timenovermelho.com.br`.
4. Cloudflare: zona `timenovermelho.com.br` com 4 registros A (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) e CNAME `www` → `mercadoapplebrasil.github.io`, tudo "Somente DNS". No Registro.br, trocar os servidores DNS para os da Cloudflare.
5. Depois que o GitHub confirmar o DNS: marcar **Enforce HTTPS**.
6. GitHub › Actions › "Atualizar lista da FIFA" › **Run workflow** para rodar o robô a primeira vez. Se der certo, aparece um commit "Lista da FIFA conferida em …".
   - Se der erro de permissão: Settings › Actions › General › Workflow permissions › "Read and write permissions".

## transferbans.com.br

Serve como atalho: quem digitar `transferbans.com.br` cai no Time no Vermelho.
Na Cloudflare: criar a zona, um registro A `@` → `192.0.2.1` com a nuvem laranja (Proxied) e,
em Rules › Redirect Rules, redirecionar tudo para `https://timenovermelho.com.br` (301).

## Fontes

- FIFA Registration Ban List: https://knowledge.fifa.com/registration-bans
- Anresf, Painel de Solvência: https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso/painel-de-solvencia
- Bloqueios e prazos da Anresf: links dentro de `data/anresf.json`.
