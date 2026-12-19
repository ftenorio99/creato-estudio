// Foto da folha de modelo sem navegador (o Chrome não roda na sandbox do Claude Code): roda mascote.js e folha.js com
// um DOM mínimo e rasteriza o SVG com o sharp do estúdio, nas fontes da marca. Grátis.
// Uso, na raiz do estúdio: node clientes/blackbox-inovacao/projetos/opsonia/marca/mascote/foto.mjs [destino.jpg]
// Sem destino, grava folha-de-modelo-v2.jpg ao lado (recusa sobrescrever: apague ou dê outro nome de propósito).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const pasta = dirname(fileURLToPath(import.meta.url)), raiz = resolve(pasta, '../../../../../..');
const destino = process.argv[2] ?? join(pasta, 'folha-de-modelo-v2.jpg');
if (existsSync(destino)) { console.error(`Erro: ${destino} já existe`); process.exit(1); }
// As fontes da marca (Archivo e JetBrains Mono) entram por um fontconfig temporário; precisa valer antes do sharp.
const fc = join(tmpdir(), 'creato-fontes'); mkdirSync(join(fc, 'cache'), { recursive: true });
writeFileSync(join(fc, 'fonts.conf'), `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>${join(raiz, 'clientes/blackbox-inovacao/fontes')}</dir><cachedir>${join(fc, 'cache')}</cachedir></fontconfig>`);
process.env.FONTCONFIG_FILE = join(fc, 'fonts.conf');
const sharp = createRequire(join(raiz, 'package.json'))('sharp');
class No {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.filhos = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); } appendChild(c) { this.filhos.push(c); return c; }
  querySelector() { return null; }
  get outerHTML() { const a = Object.entries(this.attrs).map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;')}"`).join(''); return `<${this.tag}${a}>${this.filhos.map((f) => f.outerHTML).join('')}</${this.tag}>`; }
}
const ctx = { document: { createElementNS: (_ns, t) => new No(t) }, window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(`${pasta}/mascote.js`, 'utf8'), ctx);
ctx.Mascote = ctx.window.Mascote;
vm.runInContext(readFileSync(`${pasta}/folha.js`, 'utf8'), ctx);
const { Mascote, FOLHA } = { Mascote: ctx.window.Mascote, FOLHA: ctx.window.FOLHA };
const W = 1600, FW = 160, FH = 170, GAP = 8, X0 = 48;
const TIT = { expressoes: 'EXPRESSÕES (A ALÇA TAMBÉM ATUA)', giros: 'VIRAR (NO PERFIL O ROSTO PASSA PARA A RIPA DE FORA; A ALÇA ESTREITA)', poses: 'BRAÇOS, COMPRAS, PULO E VOLUME' };
let y = 110, partes = [], n = 0;
partes.push(`<text x="48" y="70" font-family="Archivo" font-weight="800" font-size="34" fill="#F3F5F8">opsonia · mascote</text>`);
partes.push(`<text x="1552" y="70" font-family="JetBrains Mono" font-size="13" fill="#989FA7" text-anchor="end">FOLHA DE MODELO · V2 · 19/12/2026</text>`);
partes.push(`<rect x="0" y="86" width="${W}" height="1" fill="#292E34"/>`);
for (const [secao, lista] of Object.entries(FOLHA)) {
  partes.push(`<text x="${X0}" y="${y + 18}" font-family="JetBrains Mono" font-size="13" fill="#7DA7EE" letter-spacing="0.8">${TIT[secao]}</text>`);
  const yq = y + 30;
  lista.forEach(([legenda, pose], i) => {
    const x = X0 + i * (FW + GAP), alvo = new No('div');
    Mascote.criar(alvo, { id: 'm' + n++ }).pose(pose);
    const s = alvo.filhos[0];
    s.attrs.x = x; s.attrs.y = yq; s.attrs.width = FW; s.attrs.height = FH; delete s.attrs.overflow; s.attrs.viewBox = '-14 -52 268 306';
    partes.push(`<rect x="${x}" y="${yq}" width="${FW}" height="${FH}" rx="4" fill="#0F1215"/>`, s.outerHTML,
      `<text x="${x + FW / 2}" y="${yq + FH + 20}" font-family="JetBrains Mono" font-size="12" fill="#989FA7" text-anchor="middle">${legenda.toUpperCase()}</text>`);
  });
  y = yq + FH + 40;
  partes.push(`<rect x="0" y="${y - 6}" width="${W}" height="1" fill="#292E34"/>`);
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + 10}"><rect width="${W}" height="${y + 10}" fill="#171B1F"/>${partes.join('')}</svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toFile(destino);
console.log(destino, W, y + 10);
