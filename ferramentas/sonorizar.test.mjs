import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planejarSons, argumentosTrilha, lerLufs, sonorizar } from './sonorizar.mjs';

const meta = { fotos: ['acender-v1.mp4', 'b.jpg', 'c.jpg'], segundos: 4, preco: 'De R$ 10|Por R$ 8|ou 2x de R$ 4' };

test('sonorizar: planeja sopros nos cortes, batida no cartão, tiques no preço e brilho no acender', () => {
  const { segundos, sons } = planejarSons(meta, 16.5);
  assert.equal(segundos, 4);
  const tipos = sons.map((s) => `${s.tipo}@${s.t}`);
  assert.deepEqual(tipos, ['brilho@1.2', 'sopro@3.6', 'sopro@7.6', 'sopro@11.6', 'batida@12.05', 'tique@12.7', 'tique@13', 'tique@13.4']);
  // Sem segundos no .json (vídeos antigos), deduz pela duração.
  assert.equal(planejarSons({ fotos: ['a.jpg', 'b.jpg'] }, 10).segundos, 3.5);
  assert.throws(() => planejarSons({}, 10), /video-promo/);
});

test('sonorizar: argumentos da trilha', () => {
  const { sons } = planejarSons(meta, 16.5);
  const a = argumentosTrilha({ sons, duracao: 16.5, fundo: 'noturno', destino: '/x/t.wav' }).join(' ');
  assert.match(a, /anoisesrc=color=pink:seed=7/);
  assert.match(a, /adelay=3600:all=1/);
  assert.match(a, /sine=frequency=261.63:duration=16.500/);
  assert.match(a, /atrim=0:16.500/);
  assert.match(a, /-n \/x\/t\.wav$/);
  assert.doesNotMatch(argumentosTrilha({ sons, duracao: 16.5, fundo: 'nenhum', destino: 'y' }).join(' '), /\[fundo\]/);
  assert.throws(() => argumentosTrilha({ sons, duracao: 5, fundo: 'jazz', destino: 'y' }), /--fundo/);
  assert.throws(() => argumentosTrilha({ sons: [], duracao: 5, fundo: 'nenhum', destino: 'y' }), /Nada para tocar/);
});

test('sonorizar: lê o volume do ebur128', () => {
  assert.equal(lerLufs('t: 1 I: -40.0 LUFS\n  Summary:\n    I:         -23.5 LUFS'), -23.5);
  assert.throws(() => lerLufs('nada'), /medir/);
});

test('sonorizar: gera trilha e vídeo com metadados, sem sobrescrever', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'creato-som-'));
  const p = join(raiz, 'projetos', 'p');
  mkdirSync(join(p, 'pecas'), { recursive: true }); mkdirSync(join(p, 'saida'));
  writeFileSync(join(p, 'saida', 'promo-1x1-v1.mp4'), 'mp4');
  writeFileSync(join(p, 'saida', 'promo-1x1-v1.json'), JSON.stringify(meta));
  const chamadas = [];
  const rodar = (bin, args) => {
    chamadas.push([bin, args]);
    if (bin === 'ffprobe') return { status: 0, stdout: '16.5\n' };
    if (args.includes('ebur128')) return { status: 0, stderr: '  Summary:\n    I:         -24.0 LUFS' };
    writeFileSync(args[args.length - 1], 'x'); return { status: 0 };
  };
  const r = sonorizar({ projeto: 'p', video: 'promo-1x1-v1.mp4', fundo: 'calmo', raiz, rodar });
  assert.equal(r.arquivo, 'promo-1x1-som-v1.mp4');
  assert.equal(r.trilha, 'sons-promo-1x1-v1.wav');
  assert.ok(chamadas.at(-1)[1].join(' ').includes('volume=8.00dB'));
  const m = JSON.parse(readFileSync(join(p, 'saida', 'promo-1x1-som-v1.json'), 'utf8'));
  assert.equal(m.custo, 0); assert.equal(m.ganhoDb, 8); assert.equal(m.efeitos.length, 8);
  assert.ok(existsSync(join(p, 'pecas', 'sons-promo-1x1-v1.json')));
  assert.equal(sonorizar({ projeto: 'p', video: 'promo-1x1-v1.mp4', semEfeitos: true, raiz, rodar }).arquivo, 'promo-1x1-som-v2.mp4');
  writeFileSync(join(p, 'saida', 'outro-v1.mp4'), 'mp4');
  assert.throws(() => sonorizar({ projeto: 'p', video: 'outro-v1.mp4', raiz, rodar }), /metadados/);
});
