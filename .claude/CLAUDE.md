# Time no Vermelho (timenovermelho.com.br)

Clubes com transfer ban e dívidas. Site estático no GitHub Pages, branch `main`, pasta raiz. Detalhes: `README.md` e `ROADMAP.md`.

## Aqui
- As páginas dos clubes, `sobre/`, `privacidade/`, `404.html` e `sitemap.xml` são GERADAS por `scripts/gerar-paginas.mjs`: mude o texto lá. Só o `index.html` e o `clube.css` são editados direto.
- À mão, com fonte: `data/anresf.json`, `data/passado.json`, `data/series.json` e `data/loja.json`. O resto de `data/` é do robô `atualizar-fifa.yml`.
- Não apagar os campos `estado`, `anresf`, `vistos`, `semana` e `merc` do `aviso.json`: é a memória do que já foi notificado.
- Sem escudo de clube.

## Regras de todos os sites
- Textos em português do Brasil. Na tela, escreva "notificação", nunca "aviso".
- `git pull --rebase` antes de editar e antes do push: há robôs e tarefas publicando nos repositórios. Nada de comando destrutivo no git.
- Só entra informação com fonte. Nada de segredo, senha ou dado de cliente aqui: o repositório é público.
- Mudou visual ou código: abrir em 375 e 414 px, no claro e no escuro, sem rolagem lateral, sem erro de JavaScript e sem imagem quebrada. Depois do push, conferir se o GitHub Pages publicou.
- Não apagar `CNAME`, `google5dd4744fd3b29297.html` (Search Console) nem os ícones da raiz.
- Padrão completo: `.github/PADRAO-SITES.md` no repositório lotoavenida e `PADRAO.md` no Bolaoloteca (é de lá, em `fonte/`, que sai o `extras.js` de todos).
