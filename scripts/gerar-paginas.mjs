// Gera as páginas de cada clube (timenovermelho.com.br/<clube>/), a lista de clubes da
// página inicial e o sitemap.xml, a partir dos arquivos em data/.
// O robô roda este script depois de atualizar os dados. Uso: node scripts/gerar-paginas.mjs
// Nunca apaga página: um clube que sai da lista continua com a página dele ("Não tem transfer ban").

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { CANON, NOTAS } from './clubes.mjs';

const RAIZ = new URL('../', import.meta.url);
const arq = (p) => new URL(p, RAIZ);
const ler = (p, padrao) => { try { return JSON.parse(readFileSync(arq(p), 'utf8')); } catch (e) { return padrao; } };
const lerTexto = (p) => { try { return readFileSync(arq(p), 'utf8'); } catch (e) { return null; } };
// menu ☰ das páginas de clube e do Sobre (gerado pelo menu_lateral.py, site tnv-clube; 10/12/2026)
const MENU = lerTexto('scripts/menu-clube.html') || '';
const gravar = (p, txt) => { if (lerTexto(p) === txt) return false; writeFileSync(arq(p), txt); return true; };

const SITE = 'https://timenovermelho.com.br/';
const DIVISOES = [['A', 'Série A'], ['B', 'Série B'], ['C', 'Série C'], ['O', 'Outras divisões']];
const ATR = { a: 'em atraso', p: 'em plano de pagamento', s: 'sem atraso' };
const REC = { RJ: 'Recuperação judicial', PC: 'Plano de credores' };
const BOTAO_TEMA = '<button class="btn icone tema" id="tema" type="button" aria-label="Mudar o tema"><svg class="lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>';
const TEMA_INI = "try{var t=localStorage.getItem('tnv-tema'),e=t==='escuro';document.documentElement.dataset.tema=e?'escuro':'claro';var m=document.querySelector('meta[name=\\\"theme-color\\\"]');if(m)m.content=e?'#0f0c0d':'#ffffff'}catch(x){document.documentElement.dataset.tema='claro'}";
const TEMA_JS = "(function(){var b=document.getElementById('tema');if(!b)return;var r=document.documentElement,m=document.querySelector('meta[name=\\\"theme-color\\\"]');function escuro(){return r.dataset.tema==='escuro'}function rot(){var e=escuro();b.setAttribute('aria-label',e?'Mudar para o modo claro':'Mudar para o modo escuro');b.setAttribute('aria-pressed',e?'true':'false');if(m)m.content=e?'#0f0c0d':'#ffffff'}b.addEventListener('click',function(){var n=escuro()?'claro':'escuro';r.dataset.tema=n;try{localStorage.setItem('tnv-tema',n)}catch(e){}rot()});rot()})();";
// Ícones (ico, svg, png, Tela de Início) e meta de app: o mesmo bloco em todas as páginas geradas.
const ICONES = (b) => `<link rel="icon" href="${b}favicon.ico" sizes="any">
<link rel="icon" href="${b}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${b}favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${b}apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="${b}manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="No Vermelho">`;
const ROT = { chegada: 'Contratação', saida: 'Saída', negociacao: 'Negociação', punicao: 'Transfer ban', resumo: 'Resumo do mercado' };

const fifa = ler('data/fifa.json', null);
const anresf = ler('data/anresf.json', null);
const hist = ler('data/historico.json', { eventos: [] });
const merc = ler('data/mercado.json', { itens: [] });
const transf = ler('data/transferencias.json', null);
// Divisão de cada clube na temporada atual (data/series.json). O painel de dívidas da Anresf é de outra temporada.
const series = ler('data/series.json', null);
const SERIE = new Map();
if (series) for (const d of ['A', 'B', 'C']) for (const id of series[d] || []) SERIE.set(id, d);
const TEMPORADA = series?.temporada || '';
const loja = ler('data/loja.json', { netshoes_rakuten: {}, mercadolivre_links: {} });
if (!fifa || !anresf) { console.error('Faltam data/fifa.json ou data/anresf.json.'); process.exit(1); }

const agora = process.env.AGORA ? new Date(process.env.AGORA) : new Date();
const hoje = agora.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
// O painel de dívidas usa o balanço de um ano e cobre os clubes das Séries A e B do ano seguinte.
const ANO_PAINEL = Number(String(anresf.dividas?.data_balanco || '2025').slice(0, 4)) + 1;

// ---------- ajudantes de texto ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtData = (iso) => { if (!iso) return ''; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const hora = (iso) => (iso ? `${fmtData(iso)} às ${String(iso).slice(11, 16)}` : '');
const pl = (n, s, p) => (n === 1 ? s : p);
const fmtValor = (v) => (v >= 1000 ? `R$ ${(v / 1000).toFixed(2).replace('.', ',')} bi` : `R$ ${v >= 10 ? Math.round(v) : v.toFixed(1).replace('.', ',')} mi`);
const somaDias = (iso, n) => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const semVolatil = (s) => String(s || '').replace(/<!--v-->[\s\S]*?<!--\/v-->/g, '');

// ---------- índice de clubes ----------
const IDX = new Map();
const pega = (id, nome, uf) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id || ''))) return null;
  if (!IDX.has(id)) IDX.set(id, { id, nome, uf });
  return IDX.get(id);
};
for (const c of CANON) pega(c.id, c.nome, c.uf);
for (const e of hist.eventos || []) pega(e.id, e.nome, e.uf);
for (const c of fifa.clubes || []) { const x = pega(c.id, c.nome, c.uf); if (x) x.fifa = c; }
const ordem = [...(anresf.dividas?.clubes || [])].sort((a, b) => b.valor - a.valor);
for (const c of ordem) { const x = pega(c.id, c.nome, c.uf); if (x) { x.divida = c; x.rank = 1 + ordem.filter((o) => o.valor > c.valor).length; } }
for (const p of anresf.punicoes || []) { const x = pega(p.id, p.nome, p.uf); if (x) (x.anresf ||= []).push(p); }
for (const c of anresf.na_mira?.clubes || []) { const x = pega(c.id, c.nome, c.uf); if (x) { if (c.quitou) x.miraPaga = c; else x.mira = c; } }

// Punições antigas da FIFA (data/passado.json, com fonte) e saídas da lista que o robô viu.
const passado = ler('data/passado.json', { clubes: {} });
for (const [id, lista] of Object.entries(passado.clubes || {})) { const x = IDX.get(id); if (x) x.passado = lista.map((p) => ({ ...p })); }
for (const e of hist.eventos || []) if (e.tipo === 'saiu') { const x = IDX.get(e.id); if (x) (x.passado ||= []).push({ fim: e.data, motivo: 'saiu da lista da FIFA', fonte: 'robô do Time no Vermelho' }); }
for (const x of IDX.values()) if (x.passado) x.passado.sort((a, b) => String(b.fim || b.inicio || b.ano).localeCompare(String(a.fim || a.inicio || a.ano)));
const diaUTC = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d); };
const diasDesde = (iso) => Math.max(0, Math.round((diaUTC(hoje) - diaUTC(iso)) / 86400000));
const ultimoFim = (x) => (x.passado || []).map((p) => p.fim).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '')).sort().pop() || null;
// Só manchete que fala claramente de contratação fechada acende o alerta "Contratou, mas não pode registrar"
// (as mesmas duas regras em scripts/aviso-fifa.mjs, scripts/gerar-paginas.mjs e index.html).
const FECHOU = /\b(contrata|contratou|contratação|reforço|reforços|assina com|assinou com|anuncia (o |a )?(atacante|meia|meio-campista|zagueiro|lateral|volante|goleiro|contratação|chegada))\b/i;
const DUVIDA = /\b(candidat|descont|sócio|ingress|alvo|interesse|pode |deve |quer |sonda|negocia|tenta|mira|sonha|proposta|oferta|ex-reforço|kings league)/i;
const duracao = (d) => {
  if (d < 61) return `${d} ${pl(d, 'dia', 'dias')}`;
  const m = Math.floor(d / 30.44);
  if (d < 365) return `${Math.min(m, 11)} meses`;
  const a = Math.max(1, Math.floor(d / 365.25)), r = Math.max(0, m - a * 12) % 12;
  return `${a} ${pl(a, 'ano', 'anos')}${r ? ` e ${r} ${pl(r, 'mês', 'meses')}` : ''}`;
};
// Lista das punições anteriores, com fonte.
const punicoesAntigas = (x) => {
  const l = x.passado || [];
  if (!l.length) return '';
  const quando = (p) => (p.inicio && p.fim && p.inicio !== p.fim ? `De ${fmtData(p.inicio)} a ${fmtData(p.fim)}`
    : p.fim ? `Caiu em ${fmtData(p.fim)}` : p.inicio ? `Começou em ${fmtData(p.inicio)}` : `Em ${p.ano}`);
  const fonte = (p) => (p.link ? ` <a href="${esc(p.link)}" rel="nofollow noopener" target="_blank">${esc(p.fonte)}</a>` : p.fonte ? ` (${esc(p.fonte)})` : '');
  return `<p class="sub-h">Punições anteriores que o site registrou</p>
    <ul class="ant">${l.map((p) => `<li>${quando(p)}${p.motivo ? `: ${esc(p.motivo)}` : ''}.${fonte(p)}</li>`).join('')}</ul>`;
};

const divisao = (x) => (series ? SERIE.get(x.id) || 'O' : (x.divida && x.divida.serie) || 'O');
const proibido = (x) => !!(x.fifa || (x.anresf && x.anresf.length));
const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
const todos = [...IDX.values()].sort(porNome);

// Lista de clubes por divisão. base = caminho até a raiz do site ('' na inicial, '../' nas páginas).
function listaClubes(base, atual) {
  return DIVISOES.map(([d, nome]) => {
    const lista = todos.filter((x) => divisao(x) === d);
    if (!lista.length) return '';
    const itens = lista.map((x) => `<li><a href="${base}${x.id}/"${proibido(x) ? ' class="punido"' : ''}${x.id === atual ? ' aria-current="page"' : ''}>${esc(x.nome)}</a></li>`).join('');
    return `<div class="grupo"><h3>${nome}</h3><ul class="times">${itens}</ul></div>`;
  }).join('\n');
}

const MARCA = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="tnv-b"><circle cx="60" cy="60" r="50"/></clipPath><clipPath id="tnv-n"><path d="M0 68 C 14 61, 26 61, 40 68 S 66 75, 80 68 S 106 61, 120 68 V122 H0 Z"/></clipPath></defs><circle cx="60" cy="60" r="50" fill="#FFFFFF"/><g clip-path="url(#tnv-b)"><path d="M60.00 42.00 L60.00 8.00 M74.27 52.36 L109.45 43.93 M68.82 69.14 L90.56 102.07 M51.18 69.14 L29.44 102.07 M45.73 52.36 L10.55 43.93 " stroke="#1B1517" stroke-width="5.2" stroke-linecap="round" fill="none"/><path d="M60.00 42.00 L74.27 52.36 L68.82 69.14 L51.18 69.14 L45.73 52.36 Z" fill="#1B1517" stroke="#1B1517" stroke-width="2" stroke-linejoin="round"/></g><g clip-path="url(#tnv-b)"><g clip-path="url(#tnv-n)"><rect width="120" height="122" fill="#C8102E"/><path d="M60.00 42.00 L60.00 8.00 M74.27 52.36 L109.45 43.93 M68.82 69.14 L90.56 102.07 M51.18 69.14 L29.44 102.07 M45.73 52.36 L10.55 43.93 " stroke="#8E0F22" stroke-width="5.2" stroke-linecap="round" fill="none"/><path d="M60.00 42.00 L74.27 52.36 L68.82 69.14 L51.18 69.14 L45.73 52.36 Z" fill="#8E0F22" stroke="#8E0F22" stroke-width="2" stroke-linejoin="round"/></g></g><circle cx="60" cy="60" r="50" fill="none" stroke="#1B1517" stroke-width="6.5"/></svg>';

// ---------- Loja do Torcedor (links de compra; viram afiliados quando data/loja.json tiver os ids) ----------
const TERMO = {
  'amazonas': 'camisa amazonas fc', 'america-mg': 'camisa america mineiro', 'athletic-club': 'camisa athletic club sao joao del rei',
  'athletico-pr': 'camisa athletico paranaense', 'atletico-go': 'camisa atletico goianiense', 'atletico-mg': 'camisa atletico mineiro',
  'botafogo-sp': 'camisa botafogo ribeirao preto', 'ceara': 'camisa ceara sporting', 'crb': 'camisa crb alagoas',
  'fortaleza': 'camisa fortaleza ec', 'guarani': 'camisa guarani campinas', 'juventude': 'camisa juventude caxias',
  'operario-pr': 'camisa operario ferroviario', 'rb-bragantino': 'camisa red bull bragantino', 'remo': 'camisa clube do remo',
  'santos': 'camisa santos fc', 'sao-bernardo': 'camisa sao bernardo fc', 'sao-paulo': 'camisa sao paulo fc',
  'sport': 'camisa sport recife', 'vasco': 'camisa vasco da gama', 'vila-nova': 'camisa vila nova goiania', 'vitoria': 'camisa ec vitoria',
  'maringa': 'camisa maringa fc', 'ferroviaria': 'camisa ferroviaria araraquara', 'santa-cruz': 'camisa santa cruz recife', 'inter-de-limeira': 'camisa inter de limeira'
};
const semAcentoTexto = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function blocoLoja(x) {
  const d = divisao(x);
  if (d === 'O') return ''; // divisões menores e nomes ambíguos ficam sem loja
  const termo = TERMO[x.id] || `camisa ${semAcentoTexto(x.nome).toLowerCase()}`;
  const links = [];
  if (d === 'A') {
    const ns = `https://www.netshoes.com.br/busca?q=${encodeURIComponent(termo)}`;
    const rk = loja.netshoes_rakuten || {};
    const af = !!(rk.id && rk.mid);
    links.push({ rotulo: 'Ver na Netshoes', url: af ? `https://click.linksynergy.com/deeplink?id=${encodeURIComponent(rk.id)}&mid=${encodeURIComponent(rk.mid)}&murl=${encodeURIComponent(ns)}` : ns, af });
  }
  const mlAf = (loja.mercadolivre_links || {})[x.id];
  links.push({ rotulo: mlAf ? 'Camisa no Mercado Livre' : 'Ver no Mercado Livre', url: mlAf || `https://lista.mercadolivre.com.br/${termo.replace(/\s+/g, '-')}`, af: !!mlAf });
  links.sort((a, b) => Number(b.af) - Number(a.af));   // link de afiliado vem primeiro (botão cheio)
  const algumAf = links.some((l) => l.af);
  return `<section class="bloco" id="loja" aria-labelledby="t-loja"><h2 id="t-loja">Loja do torcedor</h2>
    <p>Camisa e produtos do ${esc(x.nome)} para comprar online.</p>
    <div class="acoes">${links.map((l, i) => `<a class="btn${i === 0 ? ' cheio' : ''}" href="${esc(l.url)}" target="_blank" rel="${l.af ? 'sponsored nofollow noopener' : 'nofollow noopener'}">${l.rotulo}</a>`).join('')}</div>
    ${algumAf ? '<p class="miudo">Links de afiliado: o site ganha uma comissão se você comprar, sem custo a mais para você.</p>' : ''}
  </section>`;
}

// ---------- dados do cartão de compartilhamento (imagem de cada clube) ----------
function cartao(x) {
  const f = x.fifa, an = x.anresf || [], dv = x.divida;
  const resposta = proibido(x) ? 'sim' : x.mira ? 'mira' : 'nao';
  let divida = null;
  if (dv) {
    const bi = dv.valor >= 1000;
    divida = { num: bi ? (dv.valor / 1000).toFixed(2).replace('.', ',') : (dv.valor >= 10 ? String(Math.round(dv.valor)) : dv.valor.toFixed(1).replace('.', ',')), unidade: bi ? 'bi' : 'mi', rank: x.rank };
  }
  return { id: x.id, nome: x.nome, resposta, fifa: f ? f.punicoes : 0, anresf: an.length, divida, url: `timenovermelho.com.br/${x.id}` };
}
const imagemDe = (x) => (existsSync(arq(`${x.id}/og.jpg`)) ? `${SITE}${x.id}/og.jpg` : `${SITE}og.png`);

// ---------- página de um clube ----------
function pagina(x) {
  const f = x.fifa, an = x.anresf || [], mi = x.mira, dv = x.divida;
  const nome = x.nome, N = esc(nome);
  const ban = proibido(x);
  const n = f ? f.punicoes : 0;
  const url = `${SITE}${x.id}/`;
  const nota = NOTAS[x.id] || (f && f.nota) || '';

  // Resposta curta (manchete) e descrição para o Google.
  let resposta, descricao;
  if (ban) {
    const partes = [];
    if (f) partes.push(`${n} ${pl(n, 'punição', 'punições')} da FIFA em vigor`);
    if (an.length) partes.push('bloqueio da Anresf, a agência de fair play financeiro da CBF');
    resposta = `<b class="sim">Sim</b> ${N} não pode registrar jogadores novos: tem ${partes.join(' e ')}.`;
    descricao = `Sim: ${nome} tem ${partes.join(' e ').replace(', a agência de fair play financeiro da CBF', '')} e não pode registrar jogadores novos.${dv ? ` Dívida de ${fmtValor(dv.valor)}.` : ''} Veja datas, mercado e dívida.`;
  } else if (mi) {
    resposta = `<b class="mira">Não, mas está na mira</b> ${N} não tem punição em vigor, mas recebeu da Anresf, em ${fmtData(anresf.na_mira.notificados_em)}, prazo de ${anresf.na_mira.prazo_dias} dias, até ${fmtData(somaDias(anresf.na_mira.notificados_em, anresf.na_mira.prazo_dias))}, para pagar dívida com ${esc(mi.credores)}.`;
    descricao = `${nome} não tem transfer ban em vigor, mas está na mira da Anresf por dívida com ${mi.credores}. Veja dívida, prazo e mercado.`;
  } else {
    const fimR = ultimoFim(x);
    resposta = `<b class="nao">Não</b> ${N} não aparece na lista de punições da FIFA e não tem bloqueio da Anresf.${fimR ? ` Está há <!--v-->${duracao(diasDesde(fimR))}<!--/v--> sem transfer ban.` : ''}`;
    descricao = `${nome} não tem transfer ban da FIFA nem da Anresf. Veja a situação${dv ? ' e a dívida' : ''} do clube, atualizada todo dia.`;
  }

  // Placar de LED.
  const semDias = !f && !an.length && ultimoFim(x) ? diasDesde(ultimoFim(x)) : null;
  const ledFifa = semDias !== null
    ? `<div class="cel"><div class="led verde"><!--v-->${semDias}<!--/v--></div><p>${pl(semDias, 'dia', 'dias')} sem transfer ban da FIFA</p></div>`
    : `<div class="cel"><div class="led${n ? '' : ' apagado'}">${n}</div><p>${pl(n, 'punição', 'punições')} da FIFA em vigor</p></div>`;
  const ledAn = `<div class="cel"><div class="led${an.length ? '' : ' apagado'}">${an.length}</div><p>${pl(an.length, 'bloqueio', 'bloqueios')} da Anresf, a agência da CBF${!an.length && mi ? ' · na mira' : ''}</p></div>`;
  let ledDv;
  if (dv) {
    const bi = dv.valor >= 1000;
    const num = bi ? (dv.valor / 1000).toFixed(2).replace('.', ',') : (dv.valor >= 10 ? String(Math.round(dv.valor)) : dv.valor.toFixed(1).replace('.', ','));
    ledDv = `<div class="cel"><div class="led"><small>R$</small>${num}<small>${bi ? 'bi' : 'mi'}</small></div><p>de dívida no balanço de 2025, a ${x.rank}ª maior das Séries A e B de ${ANO_PAINEL}</p></div>`;
  } else {
    ledDv = `<div class="cel"><div class="led apagado">--</div><p>dívida fora do painel da Anresf, que cobre os clubes das Séries A e B de ${ANO_PAINEL}</p></div>`;
  }

  // FIFA
  let blocoFifa;
  if (f) {
    const itensF = (f.lista || []).map((l) => `<li><span>${fmtData(l.inicio)}</span><span>${l.periodos === 'ate-quitar' ? 'Só cai quando a dívida for paga' : `Dura até ${esc(l.periodos)} janelas, ou menos se a dívida for paga`}${l.publico && l.publico !== 'Masculino' ? ` · futebol ${esc(l.publico.toLowerCase())}` : ''}</span></li>`);
    const restoF = itensF.slice(3);
    blocoFifa = `<p>${N} aparece com <b>${n} ${pl(n, 'punição', 'punições')}</b> na lista oficial da FIFA de clubes proibidos de registrar jogadores. A mais antiga começou em ${fmtData(f.desde)}.</p>
    <ul class="pun">${itensF.slice(0, 3).join('')}</ul>
    ${restoF.length ? `<details class="mais"><summary>${restoF.length === 1 ? 'Ver a outra punição' : `Ver as outras ${restoF.length} punições`}</summary><ul class="pun">${restoF.join('')}</ul></details>` : ''}
    ${punicoesAntigas(x)}
    <p class="miudo">A FIFA não divulga quem está cobrando. Cada cobrança vira uma punição separada, e o clube só volta a registrar quando resolver todas. <a href="https://knowledge.fifa.com/registration-bans" rel="nofollow">Lista oficial da FIFA</a></p>`;
  } else {
    const fimF = ultimoFim(x), conhecido = (x.passado || [])[0];
    const frase = fimF && !an.length ? `<p><b>Está há <!--v-->${duracao(diasDesde(fimF))}<!--/v--> sem transfer ban da FIFA.</b> A última punição caiu em ${fmtData(fimF)}.</p>`
      : fimF ? `<p>A última punição da FIFA caiu em ${fmtData(fimF)}.</p>`
      : conhecido ? `<p>O último transfer ban da FIFA que o site conhece é de ${conhecido.ano || fmtData(conhecido.inicio).slice(3)}.</p>`
      : passado.sem_registro?.[x.id] ? `<p>O site procurou no noticiário e não achou transfer ban da FIFA contra este clube (busca de ${fmtData(passado.sem_registro[x.id])}).</p>`
      : '<p>O site não tem registro de transfer ban da FIFA contra este clube.</p>';
    blocoFifa = `<p>${N} não aparece na lista oficial da FIFA de clubes proibidos de registrar jogadores.</p>
    ${frase}
    ${punicoesAntigas(x)}
    <p class="miudo">O robô do site confere a lista várias vezes por dia. <a href="https://knowledge.fifa.com/registration-bans" rel="nofollow">Lista oficial da FIFA</a></p>`;
  }

  // Anresf
  const pAn = [];
  for (const p of an) {
    pAn.push(`<p><b>Bloqueio em vigor</b> desde ${fmtData(p.anunciado)}, por dívida com ${esc(p.credor)}${p.motivo ? `: ${esc(p.motivo)}` : ''}.</p>${p.obs ? `<p class="miudo">${esc(p.obs)}</p>` : ''}${p.fonte_url ? `<p class="miudo">Fonte: <a href="${esc(p.fonte_url)}" rel="nofollow noopener" target="_blank">${esc(p.fonte || 'notícia')}</a></p>` : ''}`);
  }
  if (mi) {
    const nm = anresf.na_mira;
    pAn.push(`<p>${an.length ? 'Também recebeu' : 'Recebeu'} da Anresf, em ${fmtData(nm.notificados_em)}, advertência pública e prazo de ${nm.prazo_dias} dias, até ${fmtData(somaDias(nm.notificados_em, nm.prazo_dias))}, para pagar dívida com ${esc(mi.credores)}, sob risco de transfer ban.</p>${nm.fonte_url ? `<p class="miudo">Fonte: <a href="${esc(nm.fonte_url)}" rel="nofollow noopener" target="_blank">${esc(nm.fonte || 'notícia')}</a></p>` : ''}`);
  }
  if (x.miraPaga) {
    const pg = x.miraPaga;
    pAn.push(`<p>Recebeu da Anresf, em ${fmtData(anresf.na_mira.notificados_em)}, prazo para pagar dívida com ${esc(pg.credores)} e pagou em ${fmtData(pg.quitou)}.</p>${pg.quitou_url ? `<p class="miudo">Fonte: <a href="${esc(pg.quitou_url)}" rel="nofollow noopener" target="_blank">${esc(pg.quitou_fonte || 'notícia')}</a></p>` : ''}`);
  }
  if (!pAn.length) pAn.push('<p>Sem bloqueio nem prazo publicado pela Anresf, a agência de fair play financeiro da CBF.</p>');

  // Dívida
  let blocoDv = '';
  if (dv) {
    const chips = [['Salários', dv.sal], ['Transferências', dv.tra], ['Impostos', dv.imp]].map(([k, v]) => `<span class="chip ${esc(v)}">${k}: ${ATR[v] || esc(v)}</span>`).join('') + (dv.rec || []).map((r) => `<span class="chip">${esc(REC[r] || r)}</span>`).join('');
    blocoDv = `<section class="bloco" id="divida" aria-labelledby="t-divida"><h2 id="t-divida">Dívida</h2>
    <p><b>${fmtValor(dv.valor)}</b> no balanço de ${fmtData(anresf.dividas.data_balanco)}, a ${x.rank}ª maior entre os ${ordem.length} clubes das Séries A e B de ${ANO_PAINEL}.</p>
    <p>Contas vencidas declaradas à Anresf (situação em 30/06/2026):</p>
    <div class="chips">${chips}</div>
    <p class="miudo">Dívida não é o mesmo que atraso: o balanço soma também o que ainda vai vencer nos próximos anos. Fonte: <a href="${esc(anresf.dividas.fonte_url)}" rel="nofollow">Painel de Solvência da Anresf</a>.</p>
  </section>`;
  }

  // Mercado (só existe para os clubes que o radar acompanha)
  let blocoMerc = '';
  const acompanhado = (merc.clubes || []).includes(x.id);
  const noticias = (merc.itens || []).filter((m) => m.id === x.id);
  if (noticias.length || acompanhado) {
    const reforco = ban && noticias.some((m) => m.tipo === 'chegada' && m.sujeito && !m.comissao && FECHOU.test(m.titulo || '') && !DUVIDA.test(m.titulo || ''));
    const lisM = noticias.slice(0, 10).map((m) => `<li><span><span class="tag ${esc(m.tipo)}">${esc(ROT[m.tipo] || m.tipo)}</span></span><a class="tit" href="${esc(m.link)}" rel="nofollow noopener" target="_blank">${esc(m.titulo)}</a><small>${esc(m.fonte)} · ${fmtData(m.data)}${m.outros ? ` · e mais ${m.outros} ${pl(m.outros, 'veículo', 'veículos')}` : ''}</small></li>`);
    const restoM = lisM.slice(3);
    blocoMerc = `<section class="bloco" id="mercado" aria-labelledby="t-mercado"><h2 id="t-mercado">Mercado</h2>
    ${reforco ? '<p class="alerta"><b>Contratou, mas não pode registrar.</b> Com punição em vigor, reforço novo só é inscrito depois que todas caírem.</p>' : ''}
    ${lisM.length ? `<ul class="feed">${lisM.slice(0, 3).join('')}</ul>${restoM.length ? `<details class="mais"><summary>Ver mais ${restoM.length} ${pl(restoM.length, 'manchete', 'manchetes')}</summary><ul class="feed">${restoM.join('')}</ul></details>` : ''}` : `<p>Nenhuma manchete de contratação ou venda nos últimos ${merc.janela_dias || 21} dias.</p>`}
    <p class="miudo">Manchetes do Google Notícias dos últimos ${merc.janela_dias || 21} dias, com link para o veículo que publicou.</p>
  </section>`;
  }

  // Janela de transferências (lista oficial da Anresf)
  let blocoJanela = '';
  if (transf && transf.itens) {
    const chegou = transf.itens.filter((t) => t.comprador && t.comprador.id === x.id);
    const saiu = transf.itens.filter((t) => t.vendedor && t.vendedor.id === x.id);
    if (chegou.length || saiu.length) {
      const li = (t, chegada) => `<li>${esc(t.jogador)} <small>${chegada ? 'chegou' : 'saiu'} · ${esc(String(t.tipo || '').toLowerCase())} · ${chegada ? 'de' : 'para'} ${esc(chegada ? t.vendedor.nome : t.comprador.nome)}</small></li>`;
      const movs = [...chegou.map((t) => li(t, true)), ...saiu.map((t) => li(t, false))];
      blocoJanela = `<section class="bloco" id="janela" aria-labelledby="t-janela"><h2 id="t-janela">Janela de transferências</h2>
    <p>Na janela de ${esc(transf.datas || transf.periodo)}, ${N} registrou na CBF ${chegou.length} ${pl(chegou.length, 'chegada', 'chegadas')} e ${saiu.length} ${pl(saiu.length, 'saída', 'saídas')}.</p>
    <ul class="nomes">${movs.slice(0, 6).join('')}</ul>
    ${movs.length > 6 ? `<details class="mais"><summary>${movs.length === 7 ? 'Ver a outra transferência' : `Ver as outras ${movs.length - 6} transferências`}</summary><ul class="nomes">${movs.slice(6).join('')}</ul></details>` : ''}
    <p class="miudo">Lista oficial de monitoramento da Anresf, sem valores. <a href="${esc(transf.fonte_url)}" rel="nofollow">Ver na Anresf</a></p>
  </section>`;
    }
  }

  // Perguntas (aparecem na página e no dado estruturado para o Google)
  const faq = [];
  if (ban) {
    faq.push([`${nome} pode contratar?`, 'Pode negociar e assinar contrato, mas o jogador novo só é registrado quando todas as punições caírem. Vender e emprestar jogadores continua permitido.']);
    const quando = [];
    if (f) {
      const q = f.ate_quitar || 0, tres = n - q;
      if (q === n) quando.push(`${n === 1 ? 'A punição da FIFA só cai' : `As ${n} punições da FIFA só caem`} quando ${nome} pagar ou fizer acordo com quem está cobrando.`);
      else if (q === 0) quando.push(`${n === 1 ? 'A punição da FIFA dura' : `Cada uma das ${n} punições da FIFA dura`} até 3 janelas de transferência e cai antes se ${nome} pagar ou fizer acordo com quem está cobrando.`);
      else quando.push(`${q} das ${n} punições da FIFA só ${pl(q, 'cai', 'caem')} com o pagamento ou um acordo. ${tres === 1 ? 'A outra dura' : `As outras ${tres} duram`} até 3 janelas e também caem antes se a dívida for paga.`);
    }
    for (const p of an) quando.push(`O bloqueio da Anresf cai quando ${nome} quitar a dívida com ${p.credor}.`);
    quando.push('O registro de reforços só volta quando todas as punições caírem.');
    faq.push(['Quando acaba a punição?', quando.join(' ')]);
  } else {
    faq.push([`${nome} pode contratar?`, `Sim. Sem punição em vigor, ${nome} registra reforços normalmente na janela de transferências.${mi ? ' Se não pagar a dívida cobrada pela Anresf, pode ser bloqueado.' : ''}`]);
    const fimQ = ultimoFim(x), ult = (x.passado || [])[0];
    if (fimQ) faq.push([`Há quanto tempo ${nome} está sem transfer ban?`, `Desde ${fmtData(fimQ)}, quando a FIFA tirou a última punição${ult && ult.fim === fimQ && ult.motivo && ult.fonte !== 'robô do Time no Vermelho' ? ` (${ult.motivo})` : ''}. O site confere a lista da FIFA várias vezes por dia.`]);
    else if (ult) faq.push([`${nome} já teve transfer ban?`, `Sim. O último transfer ban da FIFA que o site conhece é de ${ult.ano || fmtData(ult.inicio).slice(3)}${ult.motivo ? `, por ${ult.motivo}` : ''}. Hoje ${nome} não aparece na lista.`]);
    else faq.push([`${nome} já teve transfer ban?`, `${passado.sem_registro?.[x.id] ? 'O site procurou no noticiário e não achou' : 'O site não tem registro de'} transfer ban da FIFA contra ${nome}. O robô confere a lista oficial várias vezes por dia e anota qualquer punição nova.`]);
  }
  faq.push(['O que é transfer ban?', 'É a punição que impede o clube de registrar jogadores novos. A FIFA aplica quando o clube deixa de pagar outro clube ou um jogador em negócio com o exterior. No Brasil, a Anresf, agência de fair play financeiro da CBF, também pode bloquear o registro.']);
  const blocoFaq = `<section class="bloco faq" id="perguntas" aria-labelledby="t-perguntas"><h2 id="t-perguntas">Perguntas</h2>
    ${faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>`;

  // Texto para mandar no WhatsApp
  const partesMsg = [];
  if (f) partesMsg.push(`${n} ${pl(n, 'punição', 'punições')} da FIFA em vigor`);
  if (an.length) partesMsg.push('bloqueio da Anresf');
  if (dv) partesMsg.push(`dívida de ${fmtValor(dv.valor)} no fim de ${ANO_PAINEL - 1}, a ${x.rank}ª maior das Séries A e B de ${ANO_PAINEL}`);
  const msg = partesMsg.length
    ? `${nome} no Time no Vermelho: ${partesMsg.join(', ')}. E o seu time? ${url}`
    : `${nome} está fora das listas de punição da FIFA e da Anresf. E o seu time? ${url}`;

  const titulo = `${nome} tem transfer ban? Punições da FIFA e dívida | Time no Vermelho`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Time no Vermelho', item: SITE },
      { '@type': 'ListItem', position: 2, name: nome, item: url }
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ];

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Time no Vermelho">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(`${nome} tem transfer ban?`)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${imagemDe(x)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`Placar de ${nome} no Time no Vermelho`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
${ICONES('../')}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=Barlow:wght@400;500;600;700&family=Doto:wght@900&display=swap">
<link rel="stylesheet" href="../clube.css">
<script>${TEMA_INI}</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top"><div class="wrap">
  <a class="brand" href="../" aria-label="Time no Vermelho, início">${MARCA}<b>Time no <span>Vermelho</span></b></a>
  <a class="btn so-largo" href="#clubes">Clubes</a>
  ${BOTAO_TEMA}
  <button class="btn icone" type="button" aria-label="Atualizar a página" onclick="location.reload()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>
</div></header>
<section class="hero" aria-labelledby="manchete"><div class="wrap">
  <nav class="trilha" aria-label="Você está em"><a href="../">Início</a> › <a href="../#clubes">Clubes</a> › ${divisao(x) === 'O' ? 'Outras divisões' : `Série ${divisao(x)}${TEMPORADA ? ` ${TEMPORADA}` : ''}`} › ${N}</nav>
  <h1 id="manchete">${N} tem transfer ban?</h1>
  <p class="resposta">${resposta}</p>
  ${nota ? `<p class="homonimo">${esc(nota)}</p>` : ''}
  <div class="placar" role="group" aria-label="Placar de ${N}">${ledFifa}${ledAn}${ledDv}</div>
  <p class="carimbo"><!--v-->Lista da FIFA conferida em ${hora(fifa.verificado_em)}.<!--/v--> Dados da Anresf revisados em ${fmtData(anresf.atualizado_em)}.</p>
  <div class="acoes partilha"><a class="btn cheio" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Mandar no WhatsApp</a><button class="btn" id="copiar" type="button" data-texto="${esc(msg)}">Copiar texto</button><span class="aviso" id="copiado" role="status"></span></div>
</div></section>
<main class="wrap pag" id="conteudo">
  <section class="bloco" id="fifa" aria-labelledby="t-fifa"><h2 id="t-fifa">Na FIFA</h2>
    ${blocoFifa}
  </section>
  <section class="bloco" id="anresf" aria-labelledby="t-anresf"><h2 id="t-anresf">Na Anresf (CBF)</h2>
    ${pAn.join('\n    ')}
  </section>
  ${blocoDv}
  ${blocoMerc}
  ${blocoJanela}
  ${blocoLoja(x)}
  ${blocoFaq}
  <section class="bloco" id="clubes" aria-labelledby="t-clubes"><h2 id="t-clubes">Outros clubes</h2>
    <p class="miudo">Com bolinha vermelha, quem está proibido de registrar jogadores.</p>
    ${listaClubes('../', x.id)}
  </section>
</main>
<footer class="rod"><div class="wrap">
  <p><b>Time no Vermelho</b> · site independente de torcedor, sem ligação com FIFA, CBF ou Anresf. Os dados são públicos e vêm da <a href="https://knowledge.fifa.com/registration-bans" rel="nofollow">lista de punições da FIFA</a>, do <a href="${esc(anresf.dividas.fonte_url)}" rel="nofollow">painel de solvência da Anresf</a> e de manchetes do Google Notícias, sempre com link para o veículo que publicou.</p>
  <p><a href="../">Todos os clubes punidos</a> · <a href="../sobre/">Sobre o site</a> · <a href="../privacidade/">Privacidade</a> · Site feito pela <a href="https://jcledmidia.com.br/" rel="noopener">JC Mídia</a> · Versão 1.0 · 10/12/2026 · Do mesmo criador: <a href="https://goldopeixe.com.br">Gol do Peixe</a> · <a href="https://bolaoloteca.com.br">Bolão Loteca</a> · <a href="https://folhinhadobrasil.com.br/">Folhinha do Brasil</a> · <a href="https://betrack.com.br/">BetTrack</a></p>
</div></footer>
<script>
(function () {
  var b = document.getElementById('copiar'); if (!b) return;
  var t = b.getAttribute('data-texto'), s = document.getElementById('copiado');
  if (navigator.share) b.textContent = 'Compartilhar';
  function copiar() { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { s.textContent = 'Texto copiado.'; }, function () { s.textContent = t; }); else s.textContent = t; }
  b.addEventListener('click', function () { if (navigator.share) navigator.share({ title: document.title, text: t }).catch(function (e) { if (e && e.name !== 'AbortError') copiar(); }); else copiar(); });
})();
</script>
<script>${TEMA_JS}</script>
<script src="/secoes.js" defer data-chave="clube" data-secoes="#fifa,#anresf,#divida,#mercado,#janela:fechada,#loja:fechada,#perguntas:fechada,#clubes:fechada"></script>
${MENU}</body>
</html>
`;
}

// ---------- gerar tudo ----------
const anteriores = new Map();
for (const m of (lerTexto('sitemap.xml') || '').matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)) anteriores.set(m[1], m[2]);

let novas = 0, mudaram = 0;
const urls = [];
for (const x of todos) {
  const html = pagina(x);
  const caminho = `${x.id}/index.html`;
  const antes = lerTexto(caminho);
  const url = `${SITE}${x.id}/`;
  const mesmoConteudo = antes !== null && semVolatil(antes) === semVolatil(html);
  if (!existsSync(arq(`${x.id}/`))) mkdirSync(arq(`${x.id}/`), { recursive: true });
  if (gravar(caminho, html)) { if (antes === null) novas++; else if (!mesmoConteudo) mudaram++; }
  urls.push([url, mesmoConteudo && anteriores.get(url) ? anteriores.get(url) : hoje]);
}

// Dados das imagens de compartilhamento (o script gerar-imagens.mjs desenha as que mudaram).
gravar('data/cartoes.json', JSON.stringify(todos.map(cartao), null, 1) + '\n');
// Clubes com página e a divisão de cada um, para a página inicial (Seu time e filtros por série).
gravar('data/clubes.json', JSON.stringify({ temporada: TEMPORADA || null, painel_dividas: ANO_PAINEL, clubes: todos.map((x) => ({ id: x.id, nome: x.nome, uf: x.uf, serie: divisao(x) })) }, null, 1) + '\n');

// Página de erro (404) e página Sobre, com o mesmo visual das páginas de clube.
const casca = (titulo, descricao, canonico, base, corpo) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${canonico ? `<link rel="canonical" href="${canonico}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Time no Vermelho">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${canonico}">
<meta property="og:image" content="${SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Time no Vermelho: os clubes brasileiros proibidos de registrar jogadores">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descricao)}">
<meta name="twitter:image" content="${SITE}og.png">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#ffffff">
${ICONES(base)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=Barlow:wght@400;500;600;700&family=Doto:wght@900&display=swap">
<link rel="stylesheet" href="${base}clube.css">
<script>${TEMA_INI}</script>
${canonico ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: titulo, description: descricao, url: canonico, isPartOf: { '@type': 'WebSite', name: 'Time no Vermelho', url: SITE }, inLanguage: 'pt-BR' }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top"><div class="wrap">
  <a class="brand" href="${base}" aria-label="Time no Vermelho, início">${MARCA}<b>Time no <span>Vermelho</span></b></a>
  <a class="btn so-largo" href="${base}#clubes">Times</a>
  ${BOTAO_TEMA}
  <button class="btn icone" type="button" aria-label="Atualizar a página" onclick="location.reload()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>
</div></header>
${corpo}
<footer class="rod"><div class="wrap">
  <p><b>Time no Vermelho</b> · site independente de torcedor, sem ligação com FIFA, CBF, Anresf ou clubes.</p>
  <p><a href="${base}">Página inicial</a> · <a href="${base}sobre/">Sobre o site</a> · <a href="${base}privacidade/">Privacidade</a> · Site feito pela <a href="https://jcledmidia.com.br/" rel="noopener">JC Mídia</a> · Versão 1.0 · 10/12/2026</p>
</div></footer>
<script>${TEMA_JS}</script>
${MENU}</body>
</html>
`;

gravar('404.html', casca('Página não encontrada | Time no Vermelho', 'Página não encontrada no Time no Vermelho.', null, '/', `<section class="hero" aria-labelledby="manchete"><div class="wrap">
  <h1 id="manchete">Página não encontrada</h1>
  <p class="resposta">O endereço pode ter mudado. Escolha o clube abaixo ou volte para a <a href="/" style="color:#fff">página inicial</a>.</p>
</div></section>
<main class="wrap pag" id="conteudo">
  <section class="bloco" id="clubes" aria-labelledby="t-clubes"><h2 id="t-clubes">Clubes</h2>
    <p class="miudo">Com bolinha vermelha, quem está proibido de registrar jogadores.</p>
    ${listaClubes('/', null)}
  </section>
</main>`));

if (!existsSync(arq('sobre/'))) mkdirSync(arq('sobre/'), { recursive: true });
const mudouSobre = gravar('sobre/index.html', casca('Sobre o Time no Vermelho: fontes, atualização e privacidade', 'De onde vêm os dados do Time no Vermelho, como o site se atualiza sozinho e o que ele guarda no seu navegador.', `${SITE}sobre/`, '../', `<section class="hero" aria-labelledby="manchete"><div class="wrap">
  <nav class="trilha" aria-label="Você está em"><a href="../">Início</a> › Sobre</nav>
  <h1 id="manchete">Sobre o Time no Vermelho</h1>
  <p class="resposta">Site independente de torcedor que mostra quais clubes brasileiros estão proibidos de registrar jogadores e quanto cada um deve.</p>
</div></section>
<main class="wrap pag" id="conteudo">
  <section class="bloco" aria-labelledby="t-fontes"><h2 id="t-fontes">De onde vêm os dados</h2>
    <ul class="fontes">
      <li><b>Punições da FIFA:</b> a <a href="https://knowledge.fifa.com/registration-bans" rel="nofollow">lista oficial de clubes proibidos de registrar jogadores</a>, conferida por um robô várias vezes por dia.</li>
      <li><b>Dívidas e atrasos:</b> o <a href="${esc(anresf.dividas.fonte_url)}" rel="nofollow">painel de solvência da Anresf</a>, a agência de fair play financeiro da CBF, revisado a cada nova publicação.</li>
      <li><b>Punições da Anresf:</b> decisões publicadas pela agência e noticiadas pela imprensa, com link para a fonte.</li>
      <li><b>Mercado:</b> manchetes do Google Notícias sobre os clubes punidos, sempre com link para o veículo que publicou.</li>
      <li><b>Janela de transferências:</b> a lista oficial de monitoramento da Anresf, sem valores.</li>
    </ul>
  </section>
  <section class="bloco" aria-labelledby="t-atual"><h2 id="t-atual">Como o site se atualiza</h2>
    <p>Um robô baixa as listas, compara com a versão anterior e anota cada mudança no dia em que ela aparece. Cada página mostra quando a lista da FIFA foi conferida pela última vez.</p>
    <p>A FIFA não divulga quem está cobrando cada punição. Quando a imprensa revela o credor, o site mostra com link para a notícia.</p>
  </section>
  <section class="bloco" aria-labelledby="t-priv"><h2 id="t-priv">Privacidade</h2>
    <p>O site não pede cadastro e não usa cookies de rastreamento. Só guarda, no seu navegador, o tema, o time que você escolheu, as seções que você deixou abertas ou fechadas e, se você ativar, a sua escolha de notificações. Veja o texto completo em <a href="../privacidade/">Privacidade</a>.</p>
  </section>
  <section class="bloco" aria-labelledby="t-indep"><h2 id="t-indep">Independência</h2>
    <p>O Time no Vermelho não tem ligação com FIFA, CBF, Anresf ou clubes. Os dados são públicos e cada página indica a fonte.</p>
  </section>
</main>`));

// Página de Privacidade: texto único, com o mesmo visual das outras.
if (!existsSync(arq('privacidade/'))) mkdirSync(arq('privacidade/'), { recursive: true });
const mudouPriv = gravar('privacidade/index.html', casca('Privacidade | Time no Vermelho', 'O que o Time no Vermelho guarda no seu navegador, quais serviços de terceiros ele usa e o que muda para você.', `${SITE}privacidade/`, '../', `<section class="hero" aria-labelledby="manchete"><div class="wrap">
  <nav class="trilha" aria-label="Você está em"><a href="../">Início</a> › Privacidade</nav>
  <h1 id="manchete">Privacidade</h1>
  <p class="resposta">O Time no Vermelho não pede cadastro, não tem formulário, não usa cookies de rastreamento nem anúncios.</p>
</div></section>
<main class="wrap pag" id="conteudo">
  <section class="bloco" aria-labelledby="t-nav"><h2 id="t-nav">O que fica no seu navegador</h2>
    <p>Só preferências, guardadas no seu aparelho: o tema (claro ou escuro), o time que você escolheu, para abrir direto nele na próxima visita, e quais seções você deixou abertas ou fechadas. Se você ativar as notificações, fica também a sua escolha de assuntos e de clubes. O tema, o time e as seções não são enviados para ninguém. Para apagar, limpe os dados do site nas configurações do navegador.</p>
  </section>
  <section class="bloco" aria-labelledby="t-ntf"><h2 id="t-ntf">Notificações (opcional)</h2>
    <p>Só começam se você tocar em ativar, em Menu › Notificações. Elas avisam quando a lista da Fifa muda, quando a Anresf bloqueia ou libera um clube, quando sai notícia de reforço em clube punido e, na segunda-feira, trazem o resumo da semana. Você pode escolher os tipos e até 5 times para acompanhar. Para entregar, o seu navegador manda ao serviço do site (um script do Google Apps Script) o endereço de entrega do aparelho, os tipos e os times que você escolheu; as escolhas ficam guardadas também no seu aparelho. Não guardamos nome, telefone, e-mail nem localização. Para parar, toque em Desligar neste aparelho, no mesmo lugar.</p>
  </section>
  <section class="bloco" aria-labelledby="t-terc"><h2 id="t-terc">Serviços de terceiros</h2>
    <ul class="fontes">
      <li><b>Hospedagem:</b> o site fica no GitHub Pages. Como em qualquer hospedagem, o GitHub recebe seu endereço IP e dados técnicos do acesso (a página pedida e o navegador).</li><li><b>Contagem de visitas:</b> o site usa o Cloudflare Web Analytics para contar visitas, páginas abertas e de onde o acesso veio. Ele não usa cookies e não identifica quem você é; a Cloudflare recebe seu endereço IP e dados técnicos do acesso.</li>
      <li><b>Fontes de letra:</b> vêm do Google Fonts, então o Google recebe seu endereço IP quando a fonte é carregada.</li>
      <li><b>Links:</b> notícias, fontes e lojas levam a outros sites, que têm regras próprias. Quando um link é de afiliado, a página avisa: o site ganha uma comissão se você comprar, sem custo a mais para você.</li>
    </ul>
  </section>
  <section class="bloco" aria-labelledby="t-dir"><h2 id="t-dir">Seus dados</h2>
    <p>Como o site não coleta dados pessoais, não há dados seus guardados aqui para consultar, corrigir ou apagar. O que existe fica no seu navegador, e você controla.</p>
    <p>Texto atualizado em dezembro de 2026.</p>
  </section>
</main>`));

// Lista de clubes na página inicial, entre <!--clubes--> e <!--/clubes-->.
const inicial = lerTexto('index.html');
// Situação de cada clube para a lista "Todos os times" da página inicial.
function situacao(x) {
  if (proibido(x)) {
    const f = x.fifa, an = x.anresf || [];
    return ['proibido', 'Proibido', f ? `FIFA: ${f.punicoes} ${pl(f.punicoes, 'punição', 'punições')} desde ${fmtData(f.desde)}` : `Anresf: bloqueado desde ${fmtData(an[0].anunciado)}`];
  }
  if (x.mira) return ['mira', 'Na mira', `Prazo da Anresf para pagar ${somaDias(anresf.na_mira.notificados_em, anresf.na_mira.prazo_dias) < hoje ? 'venceu' : 'vence'} em ${fmtData(somaDias(anresf.na_mira.notificados_em, anresf.na_mira.prazo_dias))}`];
  const fim = ultimoFim(x);
  if (fim) return ['livre', 'Livre', `Há <!--v-->${duracao(diasDesde(fim))}<!--/v--> sem transfer ban`];
  const ult = (x.passado || [])[0];
  if (ult) return ['livre', 'Livre', `Último transfer ban conhecido: ${ult.ano || fmtData(ult.inicio).slice(3)}`];
  if (passado.sem_registro?.[x.id]) return ['livre', 'Livre', 'Nenhum transfer ban encontrado'];
  return ['livre', 'Livre', 'Sem transfer ban registrado'];
}
function tabelaTimes() {
  const usadas = DIVISOES.filter(([d]) => todos.some((x) => divisao(x) === d));
  const botoes = usadas.map(([d, rot], i) => `<button type="button" data-g="${d}" aria-pressed="${i === 0}">${rot === 'Outras divisões' ? 'Outras' : rot}</button>`).join('');
  const grupos = usadas.map(([d, rot]) => `<div class="grupo" data-g="${d}"><h3>${rot}</h3><ul class="times-st">${todos.filter((x) => divisao(x) === d).map((x) => {
    const [c, r, tx] = situacao(x);
    return `<li><a href="${x.id}/"><span class="tn">${esc(x.nome)}</span><span class="pill p-${c}">${r}</span>${x.divida ? `<span class="vl">${fmtValor(x.divida.valor)}</span>` : '<span></span>'}<span class="tx">${tx}</span></a></li>`;
  }).join('')}</ul></div>`).join('\n');
  const intro = `<p class="sec-p">A situação de cada clube das Séries A e B${TEMPORADA ? ` de ${TEMPORADA}` : ''} e dos outros que já apareceram nas listas. Toque no time para abrir a página dele, com punições, dívida, mercado e quanto tempo está sem transfer ban.</p>`;
  return `${intro}\n<div class="seg" id="seg-times" role="group" aria-label="Divisão">${botoes}</div>\n${grupos}`;
}
if (inicial && inicial.includes('<!--clubes-->') && inicial.includes('<!--/clubes-->')) {
  const nova = inicial.replace(/<!--clubes-->[\s\S]*?<!--\/clubes-->/, `<!--clubes-->\n${tabelaTimes()}\n<!--/clubes-->`);
  if (gravar('index.html', nova)) console.log('Página inicial: lista de clubes atualizada.');
}

const ultima = urls.reduce((m, [, d]) => (d > m ? d : m), anteriores.get(SITE) || '2026-12-07');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${ultima}</lastmod></url>
  <url><loc>${SITE}sobre/</loc><lastmod>${(!mudouSobre && anteriores.get(`${SITE}sobre/`)) || hoje}</lastmod></url>
  <url><loc>${SITE}privacidade/</loc><lastmod>${(!mudouPriv && anteriores.get(`${SITE}privacidade/`)) || hoje}</lastmod></url>
${urls.map(([u, d]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}
</urlset>
`;
gravar('sitemap.xml', sitemap);
console.log(`Páginas de clube: ${todos.length} (${novas} novas, ${mudaram} com conteúdo novo).`);
