// Notificação automática do Time no Vermelho: quando a lista de punições da Fifa muda para algum clube brasileiro,
// grava um aviso.json novo; o script de notificações (Apps Script) manda para quem ligou as notificações.
// Compara com o estado guardado no próprio aviso.json (campo "estado"), então nada se perde fora do horário.
// Só avisa das 8h às 21h59 (Brasília). Uso: node scripts/aviso-fifa.mjs [--iniciar]
import fs from 'node:fs';
const fifa = JSON.parse(fs.readFileSync('data/fifa.json', 'utf8'));
const estado = {}; const nome = {};
for (const c of fifa.clubes || []) { estado[c.id] = c.punicoes || 0; nome[c.id] = c.nome || c.id; }
let atual = {}; try { atual = JSON.parse(fs.readFileSync('aviso.json', 'utf8')); } catch {}
const grava = o => { fs.writeFileSync('aviso.json', JSON.stringify(o) + '\n'); console.log('aviso.json:', o.id, o.texto || ''); };
const base = { titulo: '🚫 Lista da Fifa mudou', url: '/#proibidos', tipo: 'lista' };
if (process.argv.includes('--iniciar') || !atual.estado) { grava({ id: atual.id || 'inicio', ...base, texto: atual.texto || '', estado, nomes: nome }); process.exit(0); }
const partes = [];
for (const id of Object.keys(estado)) {
  const a = atual.estado[id] || 0, n = estado[id];
  if (!a && n) partes.push(`${nome[id]} entrou na lista (${n} ${n === 1 ? 'punição' : 'punições'})`);
  else if (n > a) partes.push(`${nome[id]}: +${n - a} (agora ${n})`);
  else if (n < a && n) partes.push(`${nome[id]}: ${a - n} a menos (agora ${n})`);
}
for (const id of Object.keys(atual.estado)) if (!estado[id] && atual.estado[id]) partes.push(`${(atual.nomes || {})[id] || id} saiu da lista`);
if (!partes.length) { console.log('Lista igual.'); process.exit(0); }
const hora = new Date(Date.now() - 3 * 3600e3).getUTCHours();
if (hora < 8 || hora >= 22) { console.log('Mudou, mas fora do horário: avisa na próxima.'); process.exit(0); }
let texto = ''; for (const p of partes) { const t = (texto ? texto + ' · ' : '') + p; if (t.length > 160 && texto) { texto += ' · e mais'; break; } texto = t; }
grava({ id: 'fifa-' + Date.now().toString(36), ...base, texto, estado, nomes: nome });
