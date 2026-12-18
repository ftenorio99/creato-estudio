#!/usr/bin/env node
// Trilha sincronizada com os cortes de um vídeo de saida/. Não gera música: monta o pedido para qualquer provedor
// (ElevenLabs Music, Suno etc.) e confere a música recebida contra os cortes. Grátis; usa só o FFmpeg do PC.
// Uso:
//   node ferramentas/trilha.mjs pedido <projeto> <video-em-saida> [--estilo "..."] [--bpm 120]
//   node ferramentas/trilha.mjs conferir <projeto> <video-em-saida> <musica-em-pecas>
// Depois: node ferramentas/finalizar.mjs <projeto> <video> --musica <musica> (sem narração, a música entra em volume cheio).
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, validarNome, pastaPecas, acharPeca, lerArgs, ehPrincipal } from './lib/pecas.mjs';

const FIM = 3, FIM_COM_PRECO = 4.5; // iguais aos do video-promo
const ESTILO = 'modern minimal product ad, warm felt piano, soft pads, muted bass, brushed percussion, premium and calm';
const r1 = (n) => Math.round(n * 100) / 100;

// Tempos de corte de um vídeo a partir do .json que o video-promo grava ao lado dele.
export function cortesDoMeta(meta) {
  const duracao = Number(meta?.duracao);
  if (!(duracao > 0)) throw new Error('Metadados sem duração: use um vídeo gerado pelo video-promo');
  const cenas = meta.fotos?.length ?? 0;
  if (meta.operacao !== 'video-promo' || !cenas) return { duracao, cortes: [], fim: null, segundos: null };
  const fim = meta.preco ? FIM_COM_PRECO : FIM, segundos = r1((duracao - fim) / cenas);
  const cortes = Array.from({ length: cenas - 1 }, (_, i) => r1((i + 1) * segundos));
  return { duracao, cortes, fim: r1(cenas * segundos), segundos };
}

// Escolhe um andamento em que cada cena dura um número inteiro de compassos de 4 tempos, o mais perto de 110 BPM.
export function escolherBpm(segundos, alvo = 110) {
  if (!(segundos > 0)) return alvo;
  const opcoes = [];
  for (let tempos = 4; tempos <= 32; tempos += 4) {
    const bpm = (60 * tempos) / segundos;
    if (bpm >= 70 && bpm <= 140) opcoes.push(bpm);
  }
  if (!opcoes.length) return alvo;
  return r1(opcoes.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a)));
}

// Texto do pedido em inglês (os modelos de música seguem melhor), com a estrutura presa aos segundos dos cortes.
export function montarPedido({ duracao, cortes, fim, segundos, frases = [], estilo = ESTILO, bpm }) {
  const andamento = bpm ?? escolherBpm(segundos);
  const compassos = segundos ? r1((segundos * andamento) / 60 / 4) : null;
  const marcos = [0, ...cortes, ...(fim != null ? [fim] : [])];
  const partes = [];
  marcos.forEach((ini, i) => {
    const ate = i + 1 < marcos.length ? marcos[i + 1] : duracao;
    const ehFim = fim != null && ini === fim;
    const papel = ehFim ? 'final hit: one strong resolving downbeat exactly here, then let it ring out to silence'
      : i === 0 ? 'intro: soft, sparse, establishes the mood'
      : i === marcos.length - (fim != null ? 2 : 1) ? 'rise: build energy toward the next downbeat'
      : i <= (marcos.length - 1) / 2 ? 'groove: clear downbeat accent exactly at the start of this section'
      : 'build: fuller, clear downbeat accent exactly at the start of this section';
    const cena = !ehFim && frases[i] ? ` (scene: "${frases[i]}")` : '';
    partes.push(`${ini.toFixed(1)}–${ate.toFixed(1)} s: ${papel}${cena}.`);
  });
  const texto = [
    `Instrumental music, ${r1(duracao)} seconds, ${andamento} BPM, 4/4. Style: ${estilo}. No vocals.`,
    compassos ? `Every section is exactly ${compassos} bars long; each section change must land on a downbeat at the exact second given.` : 'Each section change must land on a downbeat at the exact second given.',
    'Structure:', ...partes,
  ].join('\n');
  return { texto, bpm: andamento, duracao: r1(duracao) };
}

// Volume (dB) em janelas de 50 ms de um áudio PCM mono 16 bits.
export function volumes(pcm, taxa = 8000, passo = 0.05) {
  const amostras = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
  const n = Math.round(taxa * passo), db = [];
  for (let i = 0; i + n <= amostras.length; i += n) {
    let s = 0;
    for (let j = i; j < i + n; j++) s += (amostras[j] / 32768) ** 2;
    db.push(10 * Math.log10(s / n + 1e-12));
  }
  return db;
}

// Batidas fortes: o volume salta pelo menos `salto` dB acima do mínimo do último quarto de segundo.
export function acharBatidas(db, passo = 0.05, { salto = 10, piso = -32, intervalo = 0.5 } = {}) {
  const batidas = [], janela = Math.round(0.25 / passo);
  for (let i = 1; i < db.length; i++) {
    const antes = Math.min(...db.slice(Math.max(0, i - janela), i));
    const t = r1(i * passo);
    if (db[i] > piso && db[i] - antes >= salto && (!batidas.length || t - batidas.at(-1) >= intervalo)) batidas.push(t);
  }
  return batidas;
}

// Para cada corte, a batida mais próxima e a diferença em segundos (positiva = música atrasada).
export function compararCortes(marcos, batidas, tolerancia = 0.15) {
  return marcos.map((corte) => {
    const perto = batidas.length ? batidas.reduce((a, b) => (Math.abs(b - corte) < Math.abs(a - corte) ? b : a)) : null;
    const diferenca = perto == null || Math.abs(perto - corte) > 2 ? null : r1(perto - corte);
    return { corte, batida: diferenca == null ? null : perto, diferenca, ok: diferenca != null && Math.abs(diferenca) <= tolerancia };
  });
}

function executar(bin, args) {
  const r = spawnSync(bin, args, { maxBuffer: 64 * 1024 * 1024 });
  if (r.error?.code === 'ENOENT') throw new Error(`${bin} não instalado: instale o FFmpeg (sudo apt install ffmpeg)`);
  return r;
}

function lerVideo(raiz, projeto, video) {
  const saida = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'saida');
  const origem = acharPeca(saida, video?.replace(/^saida\//, ''));
  const metaArq = origem.caminho.replace(/\.[^.]+$/, '.json');
  if (!existsSync(metaArq)) throw new Error(`Sem metadados ao lado do vídeo (${origem.nome.replace(/\.[^.]+$/, '.json')})`);
  return JSON.parse(readFileSync(metaArq, 'utf8'));
}

export function pedido({ projeto, video, estilo, bpm, raiz = RAIZ }) {
  const meta = lerVideo(raiz, projeto, video);
  return { ...montarPedido({ ...cortesDoMeta(meta), frases: meta.frases ?? [], estilo, bpm }), ...cortesDoMeta(meta) };
}

export function conferir({ projeto, video, musica, raiz = RAIZ, rodar = executar }) {
  const meta = lerVideo(raiz, projeto, video);
  const { cortes, fim, duracao } = cortesDoMeta(meta);
  const arq = acharPeca(pastaPecas(raiz, projeto), musica);
  const r = rodar('ffmpeg', ['-v', 'error', '-i', arq.caminho, '-t', String(duracao), '-ac', '1', '-ar', '8000', '-f', 's16le', '-']);
  if (r.status !== 0 || !r.stdout?.length) throw new Error(`O FFmpeg não leu a música: ${String(r.stderr ?? '').trim().slice(-400)}`);
  const batidas = acharBatidas(volumes(r.stdout));
  const marcos = [...cortes, ...(fim != null ? [fim] : [])];
  return { batidas, comparacao: compararCortes(marcos, batidas) };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2));
    const [acao, projeto, video, musica] = pos;
    if (acao === 'pedido') {
      const p = pedido({ projeto, video, estilo: op.estilo, bpm: op.bpm ? Number(op.bpm) : undefined });
      console.log(`Pedido de música (${p.duracao} s, ${p.bpm} BPM). Cole no provedor e salve o resultado em pecas/:\n\n${p.texto}`);
    } else if (acao === 'conferir') {
      const { batidas, comparacao } = conferir({ projeto, video, musica });
      console.log(`Batidas fortes encontradas: ${batidas.join(', ') || 'nenhuma'} s`);
      for (const c of comparacao) console.log(`Corte em ${c.corte} s: ${c.ok ? 'na batida' : c.diferenca == null ? 'sem batida por perto' : `batida ${c.diferenca > 0 ? 'atrasada' : 'adiantada'} ${Math.abs(c.diferenca)} s`}`);
      const certos = comparacao.filter((c) => c.ok).length;
      console.log(`${certos} de ${comparacao.length} cortes na batida.`);
    } else throw new Error('Use: trilha.mjs pedido|conferir <projeto> <video> [musica]');
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
