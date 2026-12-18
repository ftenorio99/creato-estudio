import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { montarHtml, montarPromo, lerPreco, resolverMovimento, SIMULACOES } from './video-promo.mjs';
import { narrar, duracaoWav, acharVoz } from './narrar.mjs';
import { argumentos, finalizar, lerLufs } from './finalizar.mjs';

const MODELO = '<meta content="width={{LARGURA}}, height={{ALTURA}}"><div data-duration="{{DURACAO}}">\n{{CENAS}}\n</div><script>\n{{TEMPOS}}\n</script>{{COR}}{{COR_SUAVE}}{{UNIDADE}}';
const base = { modelo: MODELO, fotos: ['foto1.jpg', 'foto2.jpg'], frases: ['Um', 'Dois & "três"'], chamada: 'Venha <ver>', largura: 1080, altura: 1920 };

function raizComPecas(arquivos = ['a-v1.jpg', 'b-v1.jpg']) {
  const raiz = mkdtempSync(join(tmpdir(), 'creato-video-'));
  mkdirSync(join(raiz, 'projetos', 'p', 'pecas'), { recursive: true });
  for (const a of arquivos) writeFileSync(join(raiz, 'projetos', 'p', 'pecas', a), 'x');
  return raiz;
}

// WAV PCM mono de 16 bits, 22050 Hz, com a duração pedida.
function wav(segundos) {
  const dados = Buffer.alloc(Math.round(22050 * 2 * segundos)), c = Buffer.alloc(44);
  c.write('RIFF', 0); c.writeUInt32LE(36 + dados.length, 4); c.write('WAVEfmt ', 8); c.writeUInt32LE(16, 16); c.writeUInt16LE(1, 20); c.writeUInt16LE(1, 22);
  c.writeUInt32LE(22050, 24); c.writeUInt32LE(44100, 28); c.writeUInt16LE(2, 32); c.writeUInt16LE(16, 34); c.write('data', 36); c.writeUInt32LE(dados.length, 40);
  return Buffer.concat([c, dados]);
}

test('promo: duração, cenas e texto escapado', () => {
  const { html, duracao } = montarHtml(base);
  assert.equal(duracao, 10); // 2 cenas de 3,5 s + cartão final de 3 s
  assert.match(html, /data-duration="10"/);
  assert.match(html, /id="cena2" class="cena clip" data-start="3.5" data-duration="4"/);
  assert.match(html, /id="fim" class="cena clip" data-start="7" data-duration="3"/);
  assert.match(html, /Dois &#38; &#34;três&#34;/);
  assert.match(html, /Venha &#60;ver&#62;/);
  assert.doesNotMatch(html, /\{\{/);
  assert.doesNotMatch(html, /gsap\.from\(|Math\.random|Date\.now/); // regras do HyperFrames
});

test('promo: cartão final com preço', () => {
  assert.equal(lerPreco(''), null);
  assert.deepEqual(lerPreco('R$ 8'), { antigo: '', atual: 'R$ 8', parcelas: '' });
  assert.deepEqual(lerPreco('De R$ 10|Por R$ 8|ou 2x de R$ 4'), { antigo: 'De R$ 10', atual: 'Por R$ 8', parcelas: 'ou 2x de R$ 4' });
  assert.throws(() => lerPreco('De R$ 10||x'), /preço atual/);
  assert.throws(() => lerPreco('a|b|c|d'), /até 3 partes/);
  const { html, duracao } = montarHtml({ ...base, preco: lerPreco('De R$ 10|Por R$ 8|ou 2x de R$ 4') });
  assert.equal(duracao, 11.5); // cartão final cresce para 4,5 s
  assert.match(html, /id="fim" class="cena clip" data-start="7" data-duration="4.5"/);
  assert.match(html, /<p class="antigo">De R\$ 10<\/p>/);
  assert.match(html, /tl\.fromTo\("#fim \.atual"/);
  assert.doesNotMatch(html, /\{\{/);
});

test('promo: movimentos simulados e animatic', () => {
  assert.deepEqual(resolverMovimento('-'), { nome: '', simulacao: 'zoom-lento' });
  assert.deepEqual(resolverMovimento('orbita'), { nome: 'orbita', simulacao: 'panoramica' });
  assert.deepEqual(resolverMovimento('subir'), { nome: 'subir', simulacao: 'subir' });
  assert.equal(resolverMovimento('efeito-sem-mapa').simulacao, 'aproximar');
  for (const s of Object.values(SIMULACOES)) assert.equal(s.foto.length, 2);
  const { html } = montarHtml({ ...base, movimentos: ['acender', 'orbita'], animatic: true });
  assert.match(html, /<div class="luz"><\/div>/);
  assert.match(html, /tl\.fromTo\("#cena1 \.luz"/);
  assert.match(html, /"xPercent":6/);
  assert.match(html, /Animatic · clipe: acender/);
  assert.match(html, /Animatic · clipe: orbita/);
  const normal = montarHtml(base).html;
  assert.doesNotMatch(normal, /etiqueta|class="luz"/);
  assert.throws(() => montarHtml({ ...base, movimentos: ['orbita'] }), /um por foto/);
  const raiz = raizComPecas();
  const op = { projeto: 'p', fotos: ['a-v1.jpg', 'b-v1.jpg'], frases: ['Um', 'Dois'], chamada: 'Fim', soMontar: true, raiz };
  assert.equal(montarPromo({ ...op, animatic: true, movimentos: ['aproximar', '-'] }).cena, 'projetos/p/cenas/animatic-9x16-v1.cena');
  assert.throws(() => montarPromo({ ...op, movimentos: ['voar-alto', '-'] }), /Movimento desconhecido/);
});

test('promo: recusa entradas erradas', () => {
  assert.throws(() => montarHtml({ ...base, frases: ['só uma'] }), /uma frase por foto/);
  assert.throws(() => montarHtml({ ...base, chamada: ' ' }), /chamada/);
  assert.throws(() => montarHtml({ ...base, cor: 'red' }), /hexadecimais/);
  assert.throws(() => montarHtml({ ...base, segundos: 20 }), /segundos/);
  assert.throws(() => montarHtml({ ...base, frases: ['x'.repeat(71), 'ok'] }), /longa demais/);
});

test('promo: monta a pasta da cena, versiona e não sobrescreve', () => {
  const raiz = raizComPecas();
  const op = { projeto: 'p', fotos: ['a-v1.jpg', 'b-v1.jpg'], frases: ['Um', 'Dois'], chamada: 'Fim', formato: '1:1', soMontar: true, raiz };
  const r1 = montarPromo(op), r2 = montarPromo(op);
  assert.equal(r1.cena, 'projetos/p/cenas/promo-1x1-v1.cena');
  assert.equal(r2.cena, 'projetos/p/cenas/promo-1x1-v2.cena');
  const html = readFileSync(join(raiz, r1.cena, 'index.html'), 'utf8');
  assert.match(html, /width=1080, height=1080/);
  assert.ok(existsSync(join(raiz, r1.cena, 'assets', 'foto2.jpg')));
  assert.ok(existsSync(join(raiz, r1.cena, 'assets', 'fonts', 'CreatoTitulo.ttf')));
  assert.throws(() => montarPromo({ ...op, formato: '4:5' }), /formato/);
  assert.throws(() => montarPromo({ ...op, fotos: ['../x.jpg', 'b-v1.jpg'] }), /Peça inválida/);
});

test('promo: checa, renderiza e guarda o vídeo em saida/ com metadados', () => {
  const raiz = raizComPecas();
  const chamadas = [];
  const executar = (args, cwd) => { chamadas.push(args[0]); if (args[0] === 'render') writeFileSync(args[2], 'mp4'); return { ok: true, saida: '' }; };
  const r = montarPromo({ projeto: 'p', fotos: ['a-v1.jpg'], frases: ['Um'], chamada: 'Fim', raiz, executar });
  assert.deepEqual(chamadas, ['check', 'render']);
  assert.equal(r.video, 'projetos/p/saida/promo-9x16-v1.mp4');
  assert.equal(JSON.parse(readFileSync(join(raiz, 'projetos/p/saida/promo-9x16-v1.json'), 'utf8')).custo, 0);
  assert.throws(() => montarPromo({ projeto: 'p', fotos: ['a-v1.jpg'], frases: ['Um'], chamada: 'Fim', raiz, executar: () => ({ ok: false, saida: 'erro x' }) }), /checagem/);
});

test('narração: lê a duração do WAV e grava a peça com um Piper simulado', () => {
  assert.equal(duracaoWav(wav(2)), 2);
  assert.throws(() => duracaoWav(Buffer.from('nada disso aqui')), /WAV válido/);
  const raiz = raizComPecas([]);
  assert.throws(() => acharVoz(raiz), /Nenhuma voz/);
  mkdirSync(join(raiz, 'vozes')); writeFileSync(join(raiz, 'vozes', 'voz.onnx'), 'x');
  writeFileSync(join(raiz, 'fala.wav'), wav(1.5));
  const falso = join(raiz, 'piper-falso.sh'); // copia um WAV pronto para o caminho pedido em -f
  writeFileSync(falso, `#!/bin/sh\ncat > /dev/null\ncp "${join(raiz, 'fala.wav')}" "$4"\n`); chmodSync(falso, 0o755);
  const r = narrar({ projeto: 'p', texto: 'Olá', raiz, comando: falso });
  assert.deepEqual(r, { arquivo: 'narracao-v1.wav', duracao: 1.5 });
  assert.equal(JSON.parse(readFileSync(join(raiz, 'projetos/p/pecas/narracao-v1.json'), 'utf8')).voz, 'voz.onnx');
  assert.throws(() => narrar({ projeto: 'p', texto: 'Olá', raiz, comando: join(raiz, 'nao-existe') }), /Piper não instalado/);
  assert.throws(() => narrar({ projeto: 'p', texto: '', raiz }), /texto/);
});

test('finalizar: argumentos do FFmpeg com voz e música', () => {
  const a = argumentos({ video: 'v.mp4', narracao: 'n.wav', musica: 'm.mp3', duracao: 13.5, destino: 'd.mp4', ganho: 2.5 });
  const filtro = a[a.indexOf('-filter_complex') + 1];
  assert.match(filtro, /\[1:a\]adelay=400:all=1,apad,aformat=channel_layouts=stereo,asplit=2\[voz\]\[chave\]/);
  assert.match(filtro, /\[2:a\]volume=0\.2,.*afade=t=out:st=12\.50:d=1\[cheia\]/);
  assert.match(filtro, /\[cheia\]\[chave\]sidechaincompress=[^;]*\[trilha\]/); // a música abaixa só sob a voz
  assert.match(filtro, /amix=inputs=2.*atrim=0:13\.500,volume=2\.50dB,alimiter/);
  assert.doesNotMatch(filtro, /loudnorm/); // loudnorm de uma passada bombeia o volume
  const medir = argumentos({ video: 'v.mp4', narracao: 'n.wav', duracao: 13.5, destino: 'd.mp4' });
  assert.match(medir[medir.indexOf('-filter_complex') + 1], /ebur128\[som\]$/);
  assert.match(medir[medir.indexOf('-filter_complex') + 1], /apad,aformat=channel_layouts=stereo\[voz\]/); // só voz: sem chave
  assert.deepEqual(medir.slice(-3), ['-f', 'null', '-']);
  assert.ok(a.includes('-n') && !a.includes('-y')); // nunca sobrescreve
  assert.deepEqual(a.slice(a.indexOf('-c:v'), a.indexOf('-c:v') + 2), ['-c:v', 'copy']);
  const so = argumentos({ video: 'v.mp4', musica: 'm.mp3', duracao: 5, destino: 'd.mp4', ganho: 0 });
  assert.doesNotMatch(so[so.indexOf('-filter_complex') + 1], /amix|voz/);
  assert.match(so[so.indexOf('-filter_complex') + 1], /\[1:a\]volume=1,/); // sem narração, música cheia
  assert.equal(lerLufs('Integrated loudness:\n    I:         -17.6 LUFS\n'), -17.6);
});

test('finalizar: versiona a saída e avisa quando a narração não cabe', () => {
  const raiz = raizComPecas(['narracao-v1.wav']);
  mkdirSync(join(raiz, 'projetos/p/saida')); writeFileSync(join(raiz, 'projetos/p/saida/promo-9x16-v1.mp4'), 'x');
  const rodar = (bin, args) => {
    if (bin === 'ffprobe') return { status: 0, stdout: args.at(-1).endsWith('.wav') ? '12.0\n' : '10.0\n' };
    if (args.at(-1) === '-') return { status: 0, stderr: 'Integrated loudness:\n    I:   -20.0 LUFS\n' };
    writeFileSync(args.at(-1), 'mp4'); return { status: 0, stderr: '' };
  };
  const r = finalizar({ projeto: 'p', video: 'promo-9x16-v1.mp4', narracao: 'narracao-v1.wav', raiz, rodar });
  assert.equal(r.arquivo, 'promo-9x16-final-v1.mp4');
  assert.match(r.aviso, /mais longa/);
  assert.equal(finalizar({ projeto: 'p', video: 'promo-9x16-v1.mp4', narracao: 'narracao-v1.wav', raiz, rodar }).arquivo, 'promo-9x16-final-v2.mp4');
  assert.throws(() => finalizar({ projeto: 'p', video: 'promo-9x16-v1.mp4', raiz, rodar }), /narracao/);
  assert.throws(() => finalizar({ projeto: 'p', video: 'nao-tem.mp4', narracao: 'narracao-v1.wav', raiz, rodar }), /não encontrada/);
});

test('promo: um clipe vira <video> com tempo próprio e sem zoom', () => {
  const { html } = montarHtml({ ...base, fotos: ['foto1.jpg', 'foto2.mp4'] });
  assert.match(html, /<video id="video2" class="filme clip" muted playsinline data-start="3.5" data-duration="4"[^>]*src="assets\/foto2.mp4">/);
  assert.doesNotMatch(html, /<img class="foto" src="assets\/foto2/);
  assert.match(html, /tl\.fromTo\("#video2, #cena2 \.quadro", \{ opacity: 0 \}/);
  assert.doesNotMatch(html, /#cena2 \.foto/);
  assert.match(html, /#cena1 \.foto/);
});
