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
const VERSAO = 'v2-marca2'; // mude quando o desenho mudar, para redesenhar todas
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
const MARCA = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="tnv-b"><circle cx="60" cy="60" r="50"/></clipPath><clipPath id="tnv-n"><path d="M0 68 C 14 61, 26 61, 40 68 S 66 75, 80 68 S 106 61, 120 68 V122 H0 Z"/></clipPath></defs><circle cx="60" cy="60" r="50" fill="#FFFFFF"/><g clip-path="url(#tnv-b)"><path d="M60.00 42.00 L60.00 8.00 M74.27 52.36 L109.45 43.93 M68.82 69.14 L90.56 102.07 M51.18 69.14 L29.44 102.07 M45.73 52.36 L10.55 43.93 " stroke="#1B1517" stroke-width="5.2" stroke-linecap="round" fill="none"/><path d="M60.00 42.00 L74.27 52.36 L68.82 69.14 L51.18 69.14 L45.73 52.36 Z" fill="#1B1517" stroke="#1B1517" stroke-width="2" stroke-linejoin="round"/></g><g clip-path="url(#tnv-b)"><g clip-path="url(#tnv-n)"><rect width="120" height="122" fill="#C8102E"/><path d="M60.00 42.00 L60.00 8.00 M74.27 52.36 L109.45 43.93 M68.82 69.14 L90.56 102.07 M51.18 69.14 L29.44 102.07 M45.73 52.36 L10.55 43.93 " stroke="#8E0F22" stroke-width="5.2" stroke-linecap="round" fill="none"/><path d="M60.00 42.00 L74.27 52.36 L68.82 69.14 L51.18 69.14 L45.73 52.36 Z" fill="#8E0F22" stroke="#8E0F22" stroke-width="2" stroke-linejoin="round"/></g></g><circle cx="60" cy="60" r="50" fill="none" stroke="#1B1517" stroke-width="6.5"/></svg>';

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
