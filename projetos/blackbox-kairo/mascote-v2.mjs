// Filho da folha de modelo V1 e do estudo de materiais do Higgsfield.
// Desenho autônomo para uso estático. A animação aprovada usa o mascote.js original.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const vinho = '#9F1239', rosa = '#F08A9F', suave = '#FBDDE2';
const linha = (d, w, cor = vinho) =>
  `<path d="${d}" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

const bocas = {
  neutro: linha('M-8 0 C-4 4.8 4 4.8 8 0', 3.2),
  curioso: linha('M-4 1 Q0 2 4 0', 2.8),
  surpreso: '<ellipse cy="1" rx="4" ry="4.7"/>',
  contente: '<path d="M-10 -1 Q0 1 10 -1 C8 10 -8 10 -10 -1Z"/><path fill="#FBDDE2" d="M-5 4 Q0 1 5 4 Q0 8 -5 4"/>',
  orgulhoso: linha('M-7 1 Q1 5 8 -2', 3.2),
  preocupado: linha('M-6 3 Q0 -2 6 3', 3),
  cansado: linha('M-5 1 H5', 2.6),
  dormindo: linha('M-4 0 Q0 3 4 0', 2.6),
};
// Inclinação e altura das sobrancelhas, abertura dos olhos e deslocamento do olhar.
const olhos = {
  neutro:     [  7,  7, 0,  0, 1,    0,  0],
  curioso:    [ 16, -6, 3, -4, 1,    4, -1],
  surpreso:   [  6,  5,-4, -4, 1.2,  0,  0],
  contente:   [  9,  9, 0, -1, 0,    0,  0],
  orgulhoso:  [-17,-15, 2,  2, 0.58, 1, -1],
  preocupado: [ 24, 24, 0,  0, 0.92,-1,  1],
  cansado:    [  4,  5, 3,  3, 0.45, 0,  2],
  dormindo:   [  3,  2, 2,  2, 0,    0,  0],
};

function rosto(nome) {
  const [ae, ad, he, hd, abertura, x, y] = olhos[nome];
  const par = [-1, 1].map(lado => {
    const esq = lado < 0, a = esq ? -ae : ad, h = esq ? he : hd;
    const olho = abertura
      ? `<g transform="translate(${x} ${y}) scale(1 ${abertura})">
        <ellipse rx="7.5" ry="10"/><circle cx="-2.5" cy="-4" r="2.6" fill="white"/></g>`
      : linha(`M-7 1 Q0 ${nome === 'contente' ? -8 : 8} 7 1`, 3.6);
    return `<g transform="translate(${lado*17} 82)">
      <g transform="translate(0 ${-17+h}) rotate(${a})">${linha('M-7 1 Q0 -2.8 7 1',4)}</g>
      ${olho}</g>`;
  });
  return `<g id="rosto">${par.join('')}<g transform="translate(0 98)">${bocas[nome]}</g></g>`;
}

const gestos = {
  baixo:   ['M38 86 Q59 105 64 135', 64,135,  13],
  cintura: ['M39 86 Q52 90 62 106 Q65 110 60 114 L45 124',45,124, 51],
  alto:    ['M39 87 Q75 82 87 52', 87,52, 168],
  tchau:   ['M38 86 C68 102 81 86 80 65',80,65, 174],
  apontar: ['M39 86 Q63 91 88 80',88,80, -95],
};
function braco(lado, pose) {
  const [d,x,y,a] = gestos[pose];
  return `<g transform="scale(${lado} 1)">${linha(d,9)}
    <g transform="translate(${x} ${y}) rotate(${a})">
      <ellipse cy="2" rx="7.8" ry="9.8"/>
      ${linha('M-2 -4 Q-7 -3 -8 1',7)}
    </g></g>`;
}

export function mascote(nome = 'neutro', pose = 'baixo') {
  const simetrico = ['cintura','alto'].includes(pose);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-108 10 216 236" fill="${vinho}" role="img">
  <title>kairo · ${nome}</title>
  <g id="pes"><rect x="-43" y="214" width="34" height="14" rx="7"/><rect x="9" y="214" width="34" height="14" rx="7"/></g>
  <g id="bracos">${braco(-1,simetrico ? pose : 'baixo')}${braco(1,pose)}</g>
  <path id="vidro" fill="${suave}" stroke="${rosa}" stroke-width="2" d="M-55 190 C-55 146 -5 140 -5 120 H5 C5 140 55 146 55 190Z"/>
  ${linha('M-46 174 Q-43 162 -34 155',4,'white')}
  <g id="areia">
    ${linha('M0 118 V135 M0 141 v1 M0 147 v1',3)}
    <path d="M-43 190 C-27 186 -10 158 0 158 S27 186 43 190Z"/>
    <circle cx="-3" cy="153" r="1.2"/><circle cx="2" cy="155" r="1"/>
  </g>
  <path id="bulbo" fill="${rosa}" d="M-56 50 H56 C56 99 10 106 5 120 Q0 123 -5 120 C-10 106 -56 99 -56 50Z"/>
  ${linha('M-48 61 Q-47 69 -44 74',3.6,suave)}
  ${rosto(nome)}
  <g id="tampas"><rect x="-70" y="28" width="140" height="24" rx="12"/><rect x="-70" y="188" width="140" height="24" rx="12"/></g>
</svg>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('./pecas/', import.meta.url);
  const salvar = (nome, dados) => writeFileSync(new URL(nome, dir), dados, { flag: 'wx' });
  for (const expressao of Object.keys(olhos)) {
    const pose = { curioso:'apontar', contente:'tchau', orgulhoso:'cintura', surpreso:'alto' }[expressao];
    const svg = mascote(expressao, pose);
    salvar(`kairo-${expressao}-v2.svg`, svg);
    const png = await sharp(Buffer.from(svg), {density: 720}).resize(1080).png().toBuffer();
    salvar(`kairo-${expressao}-v2.png`, png);
  }
}
