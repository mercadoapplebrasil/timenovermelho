// Radar de mercado do Time no Vermelho.
// 1) Procura no Google Notícias manchetes de contratação, venda e negociação dos clubes punidos
//    (FIFA e Anresf) e grava em data/mercado.json só o título, o veículo, a data e o link.
// 2) Lê a lista oficial de transferências registradas que a Anresf publica por janela
//    e grava em data/transferencias.json.
// Se uma das partes falhar, a outra segue e o arquivo antigo é mantido.
//
// Para teste: MERCADO_ARQUIVO=itens.json (itens já baixados, por clube), ANRESF_ARQUIVO=pagina.html, AGORA=...

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { identificar, semAcento } from './clubes.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARQ_MERCADO = join(RAIZ, 'data', 'mercado.json');
const ARQ_TRANSF = join(RAIZ, 'data', 'transferencias.json');
const PAG_ANRESF = 'https://www.anresf.org.br/pilares-do-ssf/solvencia-e-dividas-em-atraso';
const JANELA_DIAS = 21;
const POR_CLUBE = 6;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// Como procurar cada clube e como reconhecer o nome dele na manchete.
const BUSCA = {
  corinthians: ['"Corinthians"', /corinthians|timao/],
  amazonas: ['"Amazonas FC" OR "Amazonas" futebol', /amazonas/],
  santos: ['"Santos" futebol', /\bsantos\b|\bpeixe\b/],
  gremio: ['"Grêmio"', /gremio(?![- ](prudente|novorizontino|barueri|anapolis|osasco|maringa|sao[- ]carlense|esportivo|desportivo))/],
  internacional: ['"Internacional" OR "Inter" Colorado', /internacional|\binter\b|colorado/],
  fortaleza: ['"Fortaleza" futebol', /fortaleza|leao do pici/],
  sport: ['"Sport" Recife', /\bsport\b/],
  'flamengo-se': ['"Flamengo de Sergipe" OR "Flamengo-SE"', /flamengo-se\b|flamengo de sergipe|flamengo \(se\)/],
  'atletico-go': ['"Atlético-GO" OR "Atlético Goianiense"', /atletico[- ]go\b|atletico goianiense|dragao/],
  retro: ['"Retrô" futebol', /\bretro\b/],
  figueirense: ['"Figueirense"', /figueirense|figueira/],
  'miramar-pb': ['"Miramar" Paraíba futebol', /miramar/],
  nautico: ['"Náutico"', /nautico|timbu/],
  ceara: ['"Ceará" futebol', /\bceara\b|vozao/],
  'atletico-mg': ['"Atlético-MG" OR "Galo"', /atletico[- ]mg|atletico mineiro|\bgalo\b/],
  'sao-paulo': ['"São Paulo" futebol', /sao paulo|tricolor/],
  'ponte-preta': ['"Ponte Preta"', /ponte preta|macaca/],
  botafogo: ['"Botafogo"', /botafogo/],
  vasco: ['"Vasco"', /vasco/],
  cruzeiro: ['"Cruzeiro"', /cruzeiro/],
  flamengo: ['"Flamengo"', /flamengo/],
  palmeiras: ['"Palmeiras"', /palmeiras|verdao/],
  fluminense: ['"Fluminense"', /fluminense/]
};
const TERMOS = '(contrata OR contratação OR reforço OR acerta OR anuncia OR vende OR venda OR negocia OR proposta OR empréstimo OR "transfer ban")';

const norm = (s) => semAcento(String(s || '')).toLowerCase();

function agora() {
  const d = process.env.AGORA ? new Date(process.env.AGORA) : new Date();
  return { d, iso: isoSP(d) };
}
function isoSP(d) {
  const f = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  return `${f.format(d).replace(' ', 'T')}-03:00`;
}

function decodificar(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .trim();
}

// Lê um feed RSS do Google Notícias sem bibliotecas.
export function lerRss(xml) {
  const itens = [];
  for (const m of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const bloco = m[1];
    const pega = (tag) => { const r = bloco.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return r ? decodificar(r[1]) : ''; };
    const fonte = pega('source');
    let titulo = pega('title');
    if (fonte && titulo.endsWith(` - ${fonte}`)) titulo = titulo.slice(0, -(fonte.length + 3)).trim();
    itens.push({ titulo, link: pega('link'), data: pega('pubDate'), fonte });
  }
  return itens;
}

// Diz se a manchete é de contratação, venda, negociação, resumo do mercado ou da punição em si.
const EXCLUI = /patrocin|dirigente|diretor|presidente|eleic|orcament|tiqueteira|estadio|\bct\b|camisa|uniforme|torcedor|ingresso|bilheteria|naming|\bsaf\b|investidor|ferramenta|aplicativo|parceria|loja|\bceo\b|executivo|gerente|cargo|\bvice\b/;
const COMISSAO = /tecnico|treinador|auxiliar|preparador|comissao tecnica/;
export function classificar(titulo) {
  const s = norm(titulo);
  const testes = [
    ['punicao', /transfer ?ban|proibid[oa] de (contratar|registrar)|punicao da fifa|bloqueio (da|de|do) registro/],
    ['resumo', /quem chega|quem sai|vai embora|contratacoes d[oa]s?\b/],
    ['saida', /\b(vende|vendeu|venda|vendido|deixa o|deixa a|se despede|sai do|sai da|emprestado (ao|para|a)|empresta [a-z]+ (ao|para|a)|liberado para|rescinde|rescindir|rescisao|saida|perde [a-z]+ para (20\d\d|o|a)|emprestimo d[eoa] [a-z ]{2,40}? (ao|aos|para o|para a))\b/],
    ['chegada', /\b(anuncia|anunciou|contrata|contratou|acerta|acertou|assina|assinou|fecha com|fechou com|confirma|confirmou|chega ao|chega a|apresenta|apresentou|reforco confirmado|novo reforco)\b/],
    ['negociacao', /\b(negocia|negociacao|negociar|interesse|sonda|sondagem|proposta|quer|mira|avalia|busca|pede|oferece|perto de|encaminha|tenta|monta operacao)\b/]
  ];
  for (const [tipo, re] of testes) {
    const m = s.match(re);
    if (m && !/\bnao\s*$/.test(s.slice(Math.max(0, m.index - 6), m.index))) return { tipo, pos: m.index };
  }
  return null;
}

function dataSP(texto) {
  const d = new Date(texto);
  if (Number.isNaN(d.getTime())) return '';
  return isoSP(d).slice(0, 10);
}

async function baixarFeed(q) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} ${TERMOS} when:${JANELA_DIAS}d`)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`Google Notícias respondeu ${r.status}`);
  return lerRss(await r.text());
}

function clubesMonitorados(fifa, anresf) {
  const mapa = new Map();
  for (const c of fifa?.clubes || []) mapa.set(c.id, { id: c.id, nome: c.nome, motivo: 'FIFA' });
  for (const p of anresf?.punicoes || []) if (!mapa.has(p.id)) mapa.set(p.id, { id: p.id, nome: p.nome, motivo: 'Anresf' });
  return [...mapa.values()];
}

const PARADAS = new Set(['para', 'como', 'mais', 'pelo', 'pela', 'pelos', 'pelas', 'sobre', 'apos', 'ainda', 'veja', 'entenda', 'saiba', 'detalhes', 'confira', 'nesta', 'neste', 'este', 'esta', 'seus', 'suas', 'temporada', 'clube', 'time', 'jogador', 'jogadores', 'contra', 'entre', 'desde', 'quando', 'onde', 'qual', 'quais', 'pode', 'deve', 'fica', 'ficar', 'novo', 'nova', 'tambem', 'muito', 'mesmo', 'depois', 'antes', 'agora', 'hoje', 'segundo', 'afirma']);
function palavras(n, reNome) {
  const sem = n.replace(new RegExp(reNome.source, 'g'), ' ');
  return new Set(sem.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !PARADAS.has(w) && !/^20\d\d$/.test(w)));
}
function parecido(a, b) {
  let comum = 0;
  for (const w of a) if (b.has(w)) comum += 1;
  const uniao = a.size + b.size - comum;
  return comum >= 3 && uniao > 0 && comum / uniao >= 0.4;
}

export function filtrar(clube, itens, limite) {
  const busca = BUSCA[clube.id];
  const reNome = busca ? busca[1] : new RegExp(norm(clube.nome).replace(/[^a-z0-9 ]/g, '').split(' ')[0]);
  const vistos = new Set();
  const saida = [];
  for (const it of itens) {
    const titulo = it.titulo || '';
    const n = norm(titulo);
    const mNome = n.match(reNome);
    if (!mNome) continue;
    // "ex-Amazonas", "ex-jogador do Sport": é sobre quem já saiu, não é negócio do clube agora
    const antes = n.slice(Math.max(0, mNome.index - 25), mNome.index);
    if (/\bex[- ]/.test(antes)) continue;
    // "campeão pelo Corinthians", "adversário do Atlético-GO": o clube só aparece de passagem
    if (/\b(pelo|pela)\s*$|(adversario|rival|vizinho|algoz)s? d[oa]s?\s*$/.test(antes)) continue;
    // "Marquinhos Santos", "Gabriel dos Santos": sobrenome, não o clube
    if (clube.id === 'santos' && (/[A-ZÀ-Ý][a-zà-ÿ]+ Santos\b/.test(titulo) || /\bd[oa]s Santos\b/.test(titulo))) continue;
    const cls = classificar(titulo);
    if (!cls) continue;
    if (cls.tipo !== 'punicao' && EXCLUI.test(n)) continue;
    const data = dataSP(it.data);
    if (!data || data < limite) continue;
    const chave = n.replace(/[^a-z0-9]/g, '').slice(0, 80);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    let tipo = cls.tipo;
    let sujeito = mNome.index < cls.pos || /reforco d[oa]s? $/.test(n.slice(cls.pos, mNome.index));
    // "Vasco acerta com Carlos Vinicius, do Grêmio": para o Grêmio é uma saída (e o contrário com "vende ... para")
    const destino = /\b(ao|aos|para|para o|para a|pro|pra)\s*$/.test(antes) && !/junto (ao|a)\s*$/.test(antes);
    if (!sujeito && tipo === 'chegada') { if (destino) sujeito = true; else tipo = 'saida'; }
    else if (!sujeito && tipo === 'saida' && destino) { tipo = 'chegada'; sujeito = true; }
    // "Fulano acerta com o Corinthians", "deixa a Globo e acerta com o Corinthians": o clube logo depois do verbo é quem contrata
    if (/\b(acerta|acertou|fecha|fechou|assina|assinou)\s+com\s+(o|a)\s*$|\b(chega|chegou)\s+(ao|a)\s*$/.test(antes)) { tipo = 'chegada'; sujeito = true; }
    saida.push({ tk: palavras(n, reNome), item: { id: clube.id, nome: clube.nome, data, titulo, fonte: it.fonte || '', link: String(it.link || '').replace(/\?oc=5$/, ''), tipo, sujeito, comissao: COMISSAO.test(n) } });
  }
  saida.sort((a, b) => b.item.data.localeCompare(a.item.data));
  // Várias manchetes sobre a mesma notícia viram uma só, com "e mais N veículos".
  const grupos = [];
  for (const c of saida) {
    const g = grupos.find((x) => x.membros.some((m) => parecido(m, c.tk)));
    if (g) { g.membros.push(c.tk); g.item.outros += 1; }
    else grupos.push({ membros: [c.tk], item: { ...c.item, outros: 0 } });
  }
  return grupos.slice(0, POR_CLUBE).map((g) => g.item);
}

async function radar() {
  const fifa = JSON.parse(await readFile(join(RAIZ, 'data', 'fifa.json'), 'utf8'));
  const anresf = JSON.parse(await readFile(join(RAIZ, 'data', 'anresf.json'), 'utf8'));
  const { d, iso } = agora();
  const limite = isoSP(new Date(d.getTime() - JANELA_DIAS * 86400000)).slice(0, 10);
  const clubes = clubesMonitorados(fifa, anresf);
  const local = process.env.MERCADO_ARQUIVO ? JSON.parse(await readFile(process.env.MERCADO_ARQUIVO, 'utf8')) : null;
  const itens = [];
  let antes = { itens: [] };
  try { antes = JSON.parse(await readFile(ARQ_MERCADO, 'utf8')); } catch (e) { /* primeira vez */ }
  let falhas = 0;
  for (const c of clubes) {
    const busca = BUSCA[c.id];
    const q = busca ? busca[0] : `"${c.nome}" futebol`;
    try {
      let brutos;
      if (local) brutos = local[c.id] || [];
      else {
        try { brutos = await baixarFeed(q); }
        catch (e1) { await new Promise((ok) => setTimeout(ok, 5000)); brutos = await baixarFeed(q); }
      }
      itens.push(...filtrar(c, brutos, limite));
    } catch (e) {
      falhas += 1;
      // a busca deste clube falhou: ficam as manchetes que já estavam no radar, em vez de "nenhuma manchete"
      itens.push(...(antes.itens || []).filter((m) => m.id === c.id && m.data >= limite));
      console.error(`  ${c.nome}: ${e.message}`);
    }
    if (!local) await new Promise((ok) => setTimeout(ok, 2000));
  }
  if (falhas === clubes.length) throw new Error('Nenhuma busca no Google Notícias funcionou; mantive o radar anterior.');
  itens.sort((a, b) => b.data.localeCompare(a.data) || a.nome.localeCompare(b.nome));
  const saida = { fonte: 'Google Notícias', janela_dias: JANELA_DIAS, atualizado_em: iso, clubes: clubes.map((c) => c.id), itens };
  await writeFile(ARQ_MERCADO, JSON.stringify(saida, null, 2) + '\n');
  console.log(`Radar: ${itens.length} manchetes de ${clubes.length} clubes (${falhas} buscas falharam).`);
}

const titulo = (s) => String(s).toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\b(Da|De|Do|Das|Dos|E)\b/g, (m) => m.toLowerCase());

export function lerTransferencias(html) {
  const txt = String(html);
  const ini = txt.search(/Monitoramento das Transfer/i);
  if (ini < 0) return null;
  const trecho = txt.slice(ini);
  const periodo = (txt.slice(Math.max(0, ini - 3000), ini).match(/(\d+º\s*Período\s*\(\d{4}\))/) || [])[1] || '';
  const datas = (trecho.match(/\(([^()]*?\d{4})\)/) || [])[1] || '';
  const fimTabela = trecho.indexOf('</table>');
  const tabela = fimTabela > 0 ? trecho.slice(0, fimTabela) : trecho;
  const linhas = [];
  for (const m of tabela.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cel = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => decodificar(c[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
    if (cel.length < 4) continue;
    const [jogador, tipo, vend, comp] = cel;
    const v = identificar(vend), c = identificar(comp);
    linhas.push({ jogador: titulo(jogador), tipo, vendedor: { id: v.id, nome: v.nome, cbf: vend }, comprador: { id: c.id, nome: c.nome, cbf: comp } });
  }
  return { periodo, datas, itens: linhas };
}

async function transferencias() {
  const html = process.env.ANRESF_ARQUIVO
    ? await readFile(process.env.ANRESF_ARQUIVO, 'utf8')
    : await (await fetch(PAG_ANRESF, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })).text();
  const lido = lerTransferencias(html);
  const antes = existsSync(ARQ_TRANSF) ? JSON.parse(await readFile(ARQ_TRANSF, 'utf8')) : null;
  if (!lido || lido.itens.length < 5) {
    console.log('Lista da Anresf não encontrada na página; mantive a anterior.');
    return;
  }
  const { iso } = agora();
  const mesmo = antes && JSON.stringify(antes.itens) === JSON.stringify(lido.itens) && antes.periodo === lido.periodo;
  if (mesmo) { console.log('Lista da Anresf sem mudança.'); return; }
  const saida = { fonte: 'Anresf, Monitoramento das Transferências', fonte_url: PAG_ANRESF, periodo: lido.periodo, datas: lido.datas, atualizado_em: iso, itens: lido.itens };
  await writeFile(ARQ_TRANSF, JSON.stringify(saida, null, 2) + '\n');
  console.log(`Anresf: ${lido.itens.length} transferências (${lido.periodo} ${lido.datas}).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let erro = false;
  try { await radar(); } catch (e) { erro = true; console.error('Radar falhou:', e.message); }
  try { await transferencias(); } catch (e) { console.error('Lista da Anresf falhou:', e.message); }
  if (erro) process.exit(1);
}
