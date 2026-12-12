// Robô do Time no Vermelho: baixa a lista de punições (registration bans) da FIFA,
// separa os clubes brasileiros, compara com a última versão e registra quem entrou e quem saiu.
//
// Uso:
//   node scripts/atualizar-fifa.mjs              -> baixa direto da FIFA
//   node scripts/atualizar-fifa.mjs --navegador  -> baixa abrindo a página da FIFA num Chrome (Playwright)
// Variáveis para teste:
//   FIFA_ARQUIVO=caminho.json  lê a lista de um arquivo em vez da internet
//   AGORA=2026-12-07T19:00:00-03:00  finge outra data/hora
//   TOTAL_MUNDO=1428  informa o total mundial quando o arquivo de teste só tem o Brasil
//   FORCAR=1  grava mesmo se a lista do Brasil vier vazia

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARQ_FIFA = join(RAIZ, 'data', 'fifa.json');
const ARQ_HIST = join(RAIZ, 'data', 'historico.json');
const API = 'https://jurisprudence.fifa.com/api/fkmpdatahub/fifadatahubtransfer/registrationBans';
const PAGINA = 'https://knowledge.fifa.com/registration-bans';
const MAX_EVENTOS = 600;

import { NOTAS, identificar } from './clubes.mjs';

function agora() {
  const d = process.env.AGORA ? new Date(process.env.AGORA) : new Date();
  const f = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const local = f.format(d).replace(' ', 'T');
  return { iso: `${local}-03:00`, dia: local.slice(0, 10) };
}

async function baixarDireto() {
  const r = await fetch(API, {
    headers: {
      Accept: 'application/json, text/plain, */*',
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      Origin: 'https://knowledge.fifa.com',
      Referer: 'https://knowledge.fifa.com/'
    },
    signal: AbortSignal.timeout(60000)
  });
  if (!r.ok) throw new Error(`FIFA respondeu ${r.status}`);
  return r.json();
}

async function baixarPeloNavegador() {
  const { chromium } = await import('playwright');
  const navegador = await chromium.launch();
  try {
    const pagina = await navegador.newPage();
    await pagina.goto(PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
    return await pagina.evaluate(async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error('FIFA respondeu ' + r.status);
      return r.json();
    }, API);
  } finally {
    await navegador.close();
  }
}

async function lerJson(caminho, padrao) {
  if (!existsSync(caminho)) return padrao;
  return JSON.parse(await readFile(caminho, 'utf8'));
}

const chave = (p) => `${p.inicio}|${p.periodos}|${p.publico}`;

function contar(lista) {
  const m = new Map();
  for (const p of lista) m.set(chave(p), (m.get(chave(p)) || 0) + 1);
  return m;
}

function diferenca(a, b) {
  // quantos itens de a não estão em b (multiconjunto)
  const mb = contar(b);
  let n = 0;
  for (const [k, v] of contar(a)) n += Math.max(0, v - (mb.get(k) || 0));
  return n;
}

function montarClubes(brasil) {
  const porId = new Map();
  for (const x of brasil) {
    const { id, nome, uf } = identificar(x.club_in);
    const inicio = String(x.start_of_registration_ban || '').slice(0, 10);
    const per = String(x.number_of_registration_periods || '').trim();
    const periodos = /until/i.test(per) ? 'ate-quitar' : (per.match(/\d+/) || ['?'])[0];
    const publico = /female/i.test(x.applicable_to || '') ? 'Feminino' : 'Masculino';
    if (!porId.has(id)) {
      porId.set(id, {
        id, nome, uf,
        nome_fifa: String(x.club_in || '').trim(),
        nome_local: String(x.club_ln || '').trim(),
        nota: NOTAS[id] || '',
        lista: []
      });
    }
    porId.get(id).lista.push({ inicio, periodos, publico });
  }
  const clubes = [...porId.values()].map((c) => {
    c.lista.sort((a, b) => b.inicio.localeCompare(a.inicio));
    const datas = c.lista.map((p) => p.inicio).filter(Boolean).sort();
    return {
      id: c.id, nome: c.nome, uf: c.uf, nome_fifa: c.nome_fifa, nome_local: c.nome_local, nota: c.nota,
      punicoes: c.lista.length,
      ate_quitar: c.lista.filter((p) => p.periodos === 'ate-quitar').length,
      feminino: c.lista.filter((p) => p.publico === 'Feminino').length,
      desde: datas[0] || '',
      ultima: datas[datas.length - 1] || '',
      lista: c.lista
    };
  });
  clubes.sort((a, b) => b.punicoes - a.punicoes || b.ultima.localeCompare(a.ultima) || a.nome.localeCompare(b.nome));
  return clubes;
}

function eventosIniciais(clubes) {
  // Primeira execução: o histórico nasce das datas de início informadas pela FIFA.
  const ev = [];
  for (const c of clubes) {
    const porData = new Map();
    for (const p of c.lista) porData.set(p.inicio, (porData.get(p.inicio) || 0) + 1);
    for (const [data, qtd] of porData) {
      ev.push({ data, tipo: data === c.desde ? 'entrou' : 'nova', id: c.id, nome: c.nome, uf: c.uf, qtd, origem: 'inicio-fifa' });
    }
  }
  return ev;
}

function compararEventos(anteriores, atuais, dia) {
  const ev = [];
  const antes = new Map(anteriores.map((c) => [c.id, c]));
  const depois = new Map(atuais.map((c) => [c.id, c]));
  for (const c of atuais) {
    const a = antes.get(c.id);
    if (!a) { ev.push({ data: dia, tipo: 'entrou', id: c.id, nome: c.nome, uf: c.uf, qtd: c.punicoes, origem: 'robo' }); continue; }
    const novas = diferenca(c.lista, a.lista);
    const caidas = diferenca(a.lista, c.lista);
    if (novas) ev.push({ data: dia, tipo: 'nova', id: c.id, nome: c.nome, uf: c.uf, qtd: novas, origem: 'robo' });
    if (caidas) ev.push({ data: dia, tipo: 'caiu', id: c.id, nome: c.nome, uf: c.uf, qtd: caidas, origem: 'robo' });
  }
  for (const a of anteriores) {
    if (!depois.has(a.id)) ev.push({ data: dia, tipo: 'saiu', id: a.id, nome: a.nome, uf: a.uf, qtd: a.punicoes, origem: 'robo' });
  }
  return ev;
}

async function main() {
  const usarNavegador = process.argv.includes('--navegador');
  let todos;
  if (process.env.FIFA_ARQUIVO) todos = JSON.parse(await readFile(process.env.FIFA_ARQUIVO, 'utf8'));
  else todos = usarNavegador ? await baixarPeloNavegador() : await baixarDireto();

  if (!Array.isArray(todos)) throw new Error('A FIFA não devolveu uma lista.');
  if (!process.env.FIFA_ARQUIVO && todos.length < 200) throw new Error(`Lista da FIFA curta demais (${todos.length} itens). Nada foi gravado.`);

  const brasil = todos.filter((x) => String(x.association || '').trim().toLowerCase() === 'brazil');
  const anterior = await lerJson(ARQ_FIFA, null);
  const historico = await lerJson(ARQ_HIST, { desde: '', eventos: [] });

  if (brasil.length === 0 && anterior && anterior.total_brasil >= 5 && !process.env.FORCAR) {
    throw new Error('A lista veio sem nenhum clube do Brasil. Parece erro da FIFA; nada foi gravado.');
  }

  // Lista que encolhe demais de uma leitura para a outra é resposta parcial da FIFA, não perdão em massa.
  if (!process.env.FIFA_ARQUIVO && !process.env.FORCAR && anterior && anterior.total_mundo > 0
    && (todos.length < anterior.total_mundo * 0.7 || brasil.length < (anterior.total_brasil || 0) * 0.5)) {
    throw new Error(`Lista da FIFA encolheu demais (${todos.length} itens, ${brasil.length} do Brasil; antes ${anterior.total_mundo} e ${anterior.total_brasil}). Nada foi gravado. Se for verdade, rode com FORCAR=1.`);
  }

  const { iso, dia } = agora();
  const clubes = montarClubes(brasil);
  const mudou = !anterior || JSON.stringify(anterior.clubes) !== JSON.stringify(clubes);

  let novos = [];
  if (!anterior) {
    novos = eventosIniciais(clubes);
    historico.desde = dia;
  } else if (mudou) {
    novos = compararEventos(anterior.clubes || [], clubes, dia);
  }
  if (novos.length) {
    historico.eventos = [...novos, ...historico.eventos]
      .sort((a, b) => b.data.localeCompare(a.data) || a.nome.localeCompare(b.nome))
      .slice(0, MAX_EVENTOS);
  }

  const saida = {
    fonte: 'FIFA Registration Ban List',
    fonte_url: PAGINA,
    verificado_em: iso,
    mudou_em: mudou ? iso : (anterior.mudou_em || iso),
    total_mundo: process.env.TOTAL_MUNDO ? Number(process.env.TOTAL_MUNDO) : todos.length,
    total_brasil: brasil.length,
    clubes
  };

  await mkdir(dirname(ARQ_FIFA), { recursive: true });
  await writeFile(ARQ_FIFA, JSON.stringify(saida, null, 2) + '\n');
  if (novos.length || !existsSync(ARQ_HIST)) await writeFile(ARQ_HIST, JSON.stringify(historico, null, 2) + '\n');

  console.log(`Brasil: ${brasil.length} punições em ${clubes.length} clubes (mundo: ${saida.total_mundo}).`);
  console.log(mudou ? `Mudou. Eventos novos: ${novos.length}.` : 'Sem mudança na lista do Brasil.');
  for (const e of novos.slice(0, 20)) console.log(`  ${e.data} ${e.tipo} ${e.nome} (${e.qtd})`);
}

main().catch((erro) => {
  console.error('Falhou:', erro.message);
  process.exit(1);
});
