// Desenha a imagem de compartilhamento de cada clube (<clube>/og.jpg, 1200×630), a que aparece
// quando alguém manda o link no WhatsApp, Instagram ou X. Lê data/cartoes.json (feito pelo
// gerar-paginas.mjs) e só redesenha os clubes cujo placar mudou (controle em data/imagens.json).
// Uso: node scripts/gerar-imagens.mjs            → desenha as que faltam (precisa do Playwright)
//      node scripts/gerar-imagens.mjs --checar   → sai com erro se alguma precisar ser desenhada

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('../', import.meta.url);
const arq = (p) => new URL(p, RAIZ);
const VERSAO = 'v2'; // mude quando o desenho mudar, para redesenhar todas
const cartoes = JSON.parse(readFileSync(arq('data/cartoes.json'), 'utf8'));
let feitas = {};
try { feitas = JSON.parse(readFileSync(arq('data/imagens.json'), 'utf8')); } catch (e) { feitas = {}; }
const assinatura = (c) => createHash('sha1').update(VERSAO + JSON.stringify(c)).digest('hex').slice(0, 12);
const pendentes = cartoes.filter((c) => /^[a-z0-9-]+$/.test(c.id) && (feitas[c.id] !== assinatura(c) || !existsSync(arq(`${c.id}/og.jpg`))));

if (process.argv.includes('--checar')) {
  console.log(pendentes.length ? `Imagens a desenhar: ${pendentes.length}` : 'Imagens em dia.');
  process.exit(pendentes.length ? 1 : 0);
}
if (!pendentes.length) { console.log('Imagens em dia.'); process.exit(0); }

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const pl = (n, s, p) => (n === 1 ? s : p);
const MARCA = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="nivel"><path d="M0 35 Q8 30 16 35 T32 35 T48 35 T64 35 V64 H0Z"/></clipPath></defs><circle cx="32" cy="32" r="28" fill="#fff"/><path d="M32 18.5l10.3 7.5-3.9 12.1H25.6L21.7 26z" fill="#1d1415"/><path d="M32 4v8.5M55 18.5l-7.6 4.6M9 18.5l7.6 4.6M57.5 42l-8-2.5M6.5 42l8-2.5" stroke="#1d1415" stroke-width="3"/><circle cx="32" cy="32" r="28" fill="#c8102e" clip-path="url(#nivel)"/><circle cx="32" cy="32" r="28" fill="none" stroke="#1d1415" stroke-width="3.2"/></svg>';

function html(c) {
  const [palavra, frase] = c.resposta === 'sim' ? ['SIM', 'Não pode registrar jogadores novos']
    : c.resposta === 'mira' ? ['NÃO', 'Mas está na mira da Anresf']
    : ['NÃO', 'Sem punição da FIFA nem da Anresf'];
  const dv = c.divida
    ? `<div class="led"><small>R$</small>${esc(c.divida.num)}<small>${esc(c.divida.unidade)}</small></div><p>de dívida, a ${c.divida.rank}ª maior das Séries A e B</p>`
    : '<div class="led apagado">--</div><p>dívida fora do painel da Anresf</p>';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=Barlow:wght@500;700&family=Doto:wght@900&display=block">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px}
body{background:radial-gradient(90% 110% at 0% 0%,rgb(200 16 46/.5),transparent 60%),#141012;color:#fff;font-family:Barlow,system-ui,sans-serif;position:relative;overflow:hidden}
body::after{content:"";position:absolute;left:0;right:0;bottom:0;height:10px;background:#c8102e}
.in{position:relative;height:100%;padding:44px 56px 48px;display:flex;flex-direction:column}
.topo{display:flex;align-items:center;justify-content:space-between;gap:20px}
.marca{display:flex;align-items:center;gap:12px;font-family:'Barlow Condensed';font-weight:800;font-size:34px;white-space:nowrap}
.marca svg{width:50px;height:50px}
.marca i{font-style:normal;color:#ff4a5c}
.url{font-weight:700;font-size:26px;color:#bdb1b4;white-space:nowrap}
h1{font-family:'Barlow Condensed';font-weight:800;font-size:78px;line-height:.98;margin-top:26px;letter-spacing:-.01em;max-width:1040px}
.resp{display:flex;align-items:center;gap:16px;margin-top:18px;font-size:30px;font-weight:700}
.resp b{font-family:'Barlow Condensed';font-weight:800;font-size:40px;background:#c8102e;color:#fff;padding:2px 18px;border-radius:12px}
.resp b.nao{background:#1e7a4c}
.resp b.mira{background:#9a5b00}
.placar{margin-top:auto;background:#0b0809;border:1px solid rgb(255 255 255/.08);border-radius:20px;padding:14px;display:grid;grid-template-columns:1fr 1fr 1.6fr;gap:12px}
.cel{background-color:#0d0506;background-image:radial-gradient(rgb(255 255 255/.07) 1px,transparent 1.5px);background-size:8px 8px;border-radius:12px;padding:14px 18px 16px}
.led{font-family:Doto;font-weight:900;font-size:80px;line-height:1;color:#ff4a5c;text-shadow:0 0 18px rgb(255 40 60/.4);white-space:nowrap}
.led small{font-size:.42em;margin:0 .08em}
.led.apagado{color:#6d5458;text-shadow:none}
.cel p{font-size:21px;color:#d8cdcf;margin-top:8px;line-height:1.25}
</style></head><body><div class="in">
<div class="topo"><div class="marca">${MARCA}<span>Time no <i>Vermelho</i></span></div><div class="url">${esc(c.url)}</div></div>
<h1>${esc(c.nome)} tem transfer ban?</h1>
<div class="resp"><b class="${esc(c.resposta)}">${palavra}</b><span>${esc(frase)}</span></div>
<div class="placar">
  <div class="cel"><div class="led${c.fifa ? '' : ' apagado'}">${c.fifa}</div><p>${pl(c.fifa, 'punição', 'punições')} da FIFA em vigor</p></div>
  <div class="cel"><div class="led${c.anresf ? '' : ' apagado'}">${c.anresf}</div><p>${pl(c.anresf, 'bloqueio', 'bloqueios')} da Anresf, a agência da CBF</p></div>
  <div class="cel">${dv}</div>
</div>
</div></body></html>`;
}

// Fontes locais só para testes fora do GitHub (FONTES_DIR aponta para os pacotes fontsource).
function cssLocal(dir) {
  const FAM = { 'Barlow Condensed': ['barlow-condensed', [600, 800]], Barlow: ['barlow', [500, 700]], Doto: ['doto', [900]] };
  return Object.entries(FAM).flatMap(([fam, [nome, pesos]]) => pesos.map((w) =>
    `@font-face{font-family:'${fam}';font-weight:${w};font-display:block;src:url(https://fontes.local/fontsource-${nome}-5.3.1/files/${nome}-latin-${w}-normal.woff2) format('woff2')}`)).join('\n');
}

const { chromium } = await import('playwright');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
if (process.env.FONTES_DIR) {
  const dir = process.env.FONTES_DIR.replace(/\/$/, '');
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: cssLocal(dir) }));
  await page.route('https://fontes.local/**', (r) => r.fulfill({ status: 200, contentType: 'font/woff2', body: readFileSync(`${dir}/${r.request().url().split('https://fontes.local/')[1]}`), headers: { 'Access-Control-Allow-Origin': '*' } }));
}
for (const c of pendentes) {
  await page.setContent(html(c), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(arq(`${c.id}/og.jpg`)), type: 'jpeg', quality: 86 });
  feitas[c.id] = assinatura(c);
}
await browser.close();
writeFileSync(arq('data/imagens.json'), JSON.stringify(feitas, null, 1) + '\n');
console.log(`Imagens desenhadas: ${pendentes.length}.`);
