# Roadmap · Time no Vermelho · timenovermelho.com.br

Transfer bans da FIFA e da Anresf e dívidas dos clubes brasileiros, atualizados sozinhos. Detalhes técnicos e robô: README.md. Padrões dos sites: PADRAO.md no repositório Bolaoloteca.

Atualizado em 09/12/2026.

## Feito
- [x] Notificações (10/12): sino no topo; mudança na lista da Fifa vira notificação sozinha (passo no atualizar-fifa, 8h às 22h)
- [x] Página por clube (54), com selo "tem transfer ban?", placar, botões de WhatsApp e imagem de compartilhamento própria
- [x] Robô 4 vezes por dia: lista da FIFA, radar de mercado, transferências da Anresf, páginas e imagens
- [x] Filtro por série (A, B e C) e escolha do clube
- [x] Modo claro como padrão e escuro por botão; botão de atualizar
- [x] SEO: sitemap, robots, dados estruturados, imagem de compartilhamento
- [x] Padrão dos sites (09/12): ícones completos (ico, svg, png e Tela de Início), manifest completo, link de pular para o conteúdo, cor da barra do navegador por tema, 404 padronizada, página de Privacidade
- [x] Acessibilidade conferida (axe) nos dois modos de cor, em celular e computador, sem violação
- [x] Search Console verificado pelo arquivo HTML e sitemap processado, 57 páginas (09/12)
- [x] Identidade visual (09/12): símbolo redesenhado (bola afundando no vermelho) no topo de todas as páginas e nos ícones; logo, guia em PDF e arquivos no Drive › DESENVOLVEDOR › SITES › Time no Vermelho. As imagens de compartilhamento dos clubes são redesenhadas com o símbolo novo na próxima atualização automática (VERSAO v2-marca2)
- [x] Rodapé menor (09/12) na página inicial, nas páginas de clube e nas de apoio
- [x] **Versão 1.0 (10/12/2026): lançamento público.** O número da versão fica no rodapé; mudança grande daqui pra frente vira 1.1, 1.2…

## Próximos (em ordem)
- [ ] Atualizar data/anresf.json quando a Anresf publicar algo novo (manual)
- [ ] Conferir data/series.json sempre que as divisões de 2027 mudarem
- [ ] Links de afiliado do Mercado Livre na Loja do Torcedor, pela conta da loja (decidido em 08/12)
  - [x] Palmeiras: link da camisa 26/27 (12/12/2026). Faltam os outros clubes: colar o link de cada um em `data/loja.json`.
- [ ] Hospedar as fontes no próprio site (hoje vêm do Google Fonts): mais rápido e sem enviar o IP do visitante ao Google

## Depois
- [ ] Medição de acessos sem cookies
- [ ] Instagram do site e AdSense (o Vila ainda decide)
- [ ] transferbans.com.br como atalho que redireciona para cá (README, última seção; depende do Vila registrar)

## Checklist de toda mudança
- git pull --rebase antes de editar e antes de publicar (o robô também grava no repositório).
- Mudou texto ou estrutura de página: editar scripts/gerar-paginas.mjs, rodar `node scripts/gerar-paginas.mjs` e publicar o gerado.
- Conferir em tela de celular, nos dois modos de cor, e sem erro no console.
- Marcar aqui o que foi feito.
