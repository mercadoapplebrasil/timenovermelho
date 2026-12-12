// Notificações automáticas do Time no Vermelho. Grava um aviso.json novo quando há o que avisar; o script de
// notificações (Apps Script) manda para quem ligou aquele tipo e, se a pessoa escolheu times, só quando o aviso é de um deles.
// Tipos (um aviso por execução, nesta ordem de prioridade):
//   lista   · a lista de punições da Fifa mudou para algum clube brasileiro
//   anresf  · bloqueio novo, bloqueio que caiu, clube que entrou na mira ou pagou (data/anresf.json)
//   mercado · clube com punição em vigor anunciou reforço (radar de mercado); no máximo 2 por dia
//   semana  · resumo da semana, na segunda-feira
// O campo "clubes" do aviso leva os ids dos clubes citados (vazio = aviso geral, vai para todos).
// O que já foi avisado fica guardado no próprio aviso.json ("estado", "anresf", "vistos", "semana"), então nada se perde
// fora do horário. Só avisa das 8h às 21h59 (Brasília). Uso: node scripts/aviso-fifa.mjs [--iniciar] [--agora=AAAA-MM-DDTHH:MM]
import fs from 'node:fs';
const ler = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const fifa = ler('data/fifa.json', { clubes: [] }), anresf = ler('data/anresf.json', {}), merc = ler('data/mercado.json', { itens: [] }), hist = ler('data/historico.json', { eventos: [] });
const atual = ler('aviso.json', {});
const arg = (process.argv.find((a) => a.startsWith('--agora=')) || '').slice(8);
const br = arg ? new Date(arg + ':00Z') : new Date(Date.now() - 3 * 3600e3);   // relógio de Brasília lido em UTC
const hora = br.getUTCHours(), hoje = br.toISOString().slice(0, 10);
const pl = (n, s, p) => (n === 1 ? s : p);
const junta = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
const corta = (partes, max = 170) => { let t = ''; for (const p of partes) { const n = (t ? t + ' · ' : '') + p; if (n.length > max && t) return t + ' · e mais'; t = n; } return t; };

// retrato de agora
const estado = {}, nomes = { ...(atual.nomes || {}) };
for (const c of fifa.clubes || []) { estado[c.id] = c.punicoes || 0; nomes[c.id] = c.nome || c.id; }
const anAgora = { bloq: (anresf.punicoes || []).map((p) => p.id).sort(), mira: ((anresf.na_mira || {}).clubes || []).filter((c) => !c.quitou).map((c) => c.id).sort() };
for (const p of anresf.punicoes || []) nomes[p.id] ||= p.nome;
for (const c of (anresf.na_mira || {}).clubes || []) nomes[c.id] ||= c.nome;
const chave = (m) => m.id + '|' + (m.titulo || '').toLowerCase().replace(/[^a-z0-9à-ú]+/g, ' ').trim().slice(0, 60);
// só manchete que fala claramente de contratação fechada (o radar também marca como "chegada" coisas que não são reforço)
const FECHOU = /\b(contrata|contratou|contratação|reforço|reforços|assina com|assinou com|anuncia (o |a )?(atacante|meia|meio-campista|zagueiro|lateral|volante|goleiro|contratação|chegada))\b/i;
const DUVIDA = /\b(candidat|descont|sócio|ingress|alvo|interesse|pode |deve |quer |sonda|negocia|tenta|mira|sonha|proposta|oferta|ex-reforço|kings league)/i;
const reforcos = (merc.itens || []).filter((m) => m.tipo === 'chegada' && m.sujeito && !m.comissao && estado[m.id] && FECHOU.test(m.titulo || '') && !DUVIDA.test(m.titulo || ''));
const semanaDe = (d) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };   // a segunda-feira da semana

const guarda = { estado: atual.estado, nomes, anresf: atual.anresf, vistos: atual.vistos, semana: atual.semana, merc: atual.merc };
const grava = (o) => { fs.writeFileSync('aviso.json', JSON.stringify(o) + '\n'); console.log('aviso.json:', o.id, o.tipo || '', o.texto || ''); };
const manda = (tipo, titulo, texto, url, clubes, muda) => grava({ id: tipo + '-' + Date.now().toString(36), titulo, url, tipo, texto, clubes: [...new Set(clubes)].slice(0, 20), ...guarda, ...muda });
const anota = (muda) => { const n = { ...atual, ...guarda, ...muda }; if (JSON.stringify(n) !== JSON.stringify(atual)) { fs.writeFileSync('aviso.json', JSON.stringify(n) + '\n'); console.log('aviso.json: só anotei o estado.'); } };

// primeira vez (ou campo novo): só anota, sem avisar
const inicio = {};
if (process.argv.includes('--iniciar') || !atual.estado) inicio.estado = estado;
if (!atual.anresf) inicio.anresf = anAgora;
if (!atual.vistos) inicio.vistos = reforcos.map(chave).slice(0, 300);
if (!atual.semana) inicio.semana = semanaDe(br);
if (Object.keys(inicio).length) { anota({ id: atual.id || 'inicio', titulo: atual.titulo || '🚫 Lista da Fifa mudou', url: atual.url || '/#proibidos', tipo: atual.tipo || 'lista', texto: atual.texto || '', ...inicio }); process.exit(0); }

const noHorario = hora >= 8 && hora < 22;
const fora = (o) => { console.log(o + ', mas fora do horário: avisa na próxima.'); process.exit(0); };

// 1) lista da Fifa
{
  const partes = [], ids = [];
  for (const id of Object.keys(estado)) {
    const a = atual.estado[id] || 0, n = estado[id];
    if (!a && n) partes.push(`${nomes[id]} entrou na lista (${n} ${pl(n, 'punição', 'punições')})`);
    else if (n > a) partes.push(`${nomes[id]}: +${n - a} (agora ${n})`);
    else if (n < a && n) partes.push(`${nomes[id]}: ${a - n} a menos (agora ${n})`);
    else continue;
    ids.push(id);
  }
  for (const id of Object.keys(atual.estado)) if (!estado[id] && atual.estado[id]) { partes.push(`${nomes[id] || id} saiu da lista`); ids.push(id); }
  if (partes.length) {
    if (!noHorario) fora('Lista mudou');
    manda('lista', '🚫 Lista da Fifa mudou', corta(partes), ids.length === 1 ? `/${ids[0]}/` : '/#proibidos', ids, { estado });
    process.exit(0);
  }
}

// 2) Anresf
{
  const antes = atual.anresf, partes = [], ids = [];
  const novo = (a, b) => a.filter((x) => !b.includes(x));
  for (const id of novo(anAgora.bloq, antes.bloq || [])) { partes.push(`${nomes[id] || id}: bloqueado pela Anresf`); ids.push(id); }
  for (const id of novo(antes.bloq || [], anAgora.bloq)) { partes.push(`${nomes[id] || id}: bloqueio da Anresf caiu`); ids.push(id); }
  for (const id of novo(anAgora.mira, antes.mira || [])) if (!anAgora.bloq.includes(id)) { partes.push(`${nomes[id] || id} entrou na mira da Anresf`); ids.push(id); }
  for (const id of novo(antes.mira || [], anAgora.mira)) if (!anAgora.bloq.includes(id)) { partes.push(`${nomes[id] || id} saiu da mira da Anresf`); ids.push(id); }
  if (partes.length) {
    if (!noHorario) fora('Anresf mudou');
    manda('anresf', '⚠️ Novidade da Anresf', corta(partes), ids.length === 1 ? `/${ids[0]}/#anresf` : '/#proibidos', ids, { anresf: anAgora });
    process.exit(0);
  }
  if (JSON.stringify(antes) !== JSON.stringify(anAgora)) guarda.anresf = anAgora;
}

// 3) reforço em clube punido (no máximo 2 avisos por dia)
{
  const vistos = new Set(atual.vistos || []), novos = reforcos.filter((m) => !vistos.has(chave(m)) && m.data >= new Date(br - 3 * 864e5).toISOString().slice(0, 10));
  const cota = atual.merc && atual.merc.dia === hoje ? atual.merc.n : 0;
  if (novos.length && noHorario && cota < 2) {
    const ids = [...new Set(novos.map((m) => m.id))];
    const texto = ids.length === 1
      ? `Saiu notícia de reforço no ${nomes[ids[0]]}, que tem ${estado[ids[0]]} ${pl(estado[ids[0]], 'punição', 'punições')} da Fifa: jogador novo só é registrado quando ${pl(estado[ids[0]], 'ela cair', 'todas caírem')}.`
      : `Saiu notícia de reforço em ${junta(ids.map((i) => nomes[i]))}, com punição da Fifa em vigor: jogador novo só é registrado quando elas caírem.`;
    manda('mercado', '🛒 Reforço em clube punido', texto, ids.length === 1 ? `/${ids[0]}/#mercado` : '/#mercado', ids,
      { vistos: [...reforcos.map(chave), ...vistos].filter((v, i, l) => l.indexOf(v) === i).slice(0, 300), merc: { dia: hoje, n: cota + 1 } });
    process.exit(0);
  }
  if (novos.length) console.log(`Reforço novo (${novos.length}), fica para a próxima (${noHorario ? 'cota do dia' : 'fora do horário'}).`);
}

// 4) resumo da semana, na segunda-feira
{
  const seg = semanaDe(br);
  if (br.getUTCDay() === 1 && noHorario && atual.semana !== seg) {
    const de = new Date(br - 7 * 864e5).toISOString().slice(0, 10);
    const ev = (hist.eventos || []).filter((e) => e.data >= de && !String(e.origem || '').startsWith('inicio'));
    const ent = [...new Set(ev.filter((e) => e.tipo === 'entrou').map((e) => e.nome))], sai = [...new Set(ev.filter((e) => e.tipo === 'saiu').map((e) => e.nome))];
    const tot = fifa.total_brasil || Object.values(estado).reduce((a, b) => a + b, 0), nc = Object.keys(estado).length;
    const partes = [`${tot} ${pl(tot, 'punição', 'punições')} da Fifa em ${nc} ${pl(nc, 'clube', 'clubes')} do Brasil`];
    if (ent.length) partes.push(`${pl(ent.length, 'Entrou', 'Entraram')}: ${junta(ent)}`);
    if (sai.length) partes.push(`${pl(sai.length, 'Saiu', 'Saíram')}: ${junta(sai)}`);
    if (!ent.length && !sai.length) partes.push('Ninguém entrou nem saiu na semana');
    manda('semana', '📋 Resumo da semana', corta(partes, 200) + '.', '/#proibidos', [], { semana: seg });
    process.exit(0);
  }
}

console.log('Nada novo para avisar.');
anota({});
