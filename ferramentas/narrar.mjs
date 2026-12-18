#!/usr/bin/env node
// Narração em português por duas vias:
// - Piper (padrão): roda no próprio PC, sem custo e sem enviar o texto a ninguém.
// - ElevenLabs pelo Higgsfield (--voz helena, livia ou andre; catálogo em config/modelos.json): paga, 0,003 crédito por
//   caractere, mínimo de 0,15. O texto vai ao provedor. Checa o teto e registra o custo como as outras ferramentas pagas.
// Uso: node ferramentas/narrar.mjs <projeto> --texto "..." [--voz vozes/arquivo.onnx | --voz helena] [--ritmo 1.0] [--nome narracao] [--confirmado]
// A voz é um arquivo .onnx (com o .onnx.json ao lado) guardado em vozes/. Veja o LEIAME de vozes em docs/narracao.md.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, isAbsolute, basename } from 'node:path';
import { RAIZ, pastaPecas, salvarPeca, lerArgs, lerConfig, ehPrincipal } from './lib/pecas.mjs';
import { prepararPago, executarPago, relatar, nomeDoProvedor, obterProvedor, entradaPara } from './lib/pago.mjs';

export function acharVoz(raiz, voz) {
  if (voz) {
    const c = isAbsolute(voz) ? voz : join(raiz, voz);
    if (!existsSync(c)) throw new Error(`Voz não encontrada: ${voz} (vozes pagas pelo Higgsfield: ${Object.keys(vozesPagas(raiz)).join(', ')})`);
    return c;
  }
  const dir = join(raiz, 'vozes');
  const achadas = existsSync(dir) ? readdirSync(dir).filter((a) => a.endsWith('.onnx')).sort() : [];
  if (!achadas.length) throw new Error('Nenhuma voz em vozes/: baixe uma voz do Piper (veja docs/narracao.md)');
  return join(dir, achadas[0]);
}

// Duração de um WAV PCM pelo cabeçalho: bytes de áudio ÷ bytes por segundo.
export function duracaoWav(dados) {
  if (dados.toString('ascii', 0, 4) !== 'RIFF' || dados.toString('ascii', 8, 12) !== 'WAVE') throw new Error('O Piper não devolveu um WAV válido');
  let p = 12, taxa = 0;
  while (p + 8 <= dados.length) {
    const id = dados.toString('ascii', p, p + 4), tam = dados.readUInt32LE(p + 4);
    if (id === 'fmt ') taxa = dados.readUInt32LE(p + 16);
    if (id === 'data') return taxa ? Math.min(tam, dados.length - p - 8) / taxa : 0;
    p += 8 + tam + (tam % 2);
  }
  throw new Error('O Piper não devolveu um WAV válido');
}

export function narrar({ projeto, texto, voz, ritmo = 1, nome = 'narracao', raiz = RAIZ, comando = process.env.PIPER_BIN || 'piper', agora = () => new Date() }) {
  if (!texto?.trim()) throw new Error('--texto é obrigatório');
  if (texto.length > 2000) throw new Error('--texto longo demais (máximo de 2000 caracteres)');
  if (!(ritmo >= 0.6 && ritmo <= 1.6)) throw new Error('--ritmo deve ficar entre 0.6 (rápido) e 1.6 (lento)');
  const dir = pastaPecas(raiz, projeto);
  const modelo = acharVoz(raiz, voz);
  const tmp = mkdtempSync(join(tmpdir(), 'creato-voz-'));
  try {
    const wav = join(tmp, 'fala.wav');
    // O texto vai pela entrada padrão, nunca pela linha de comando.
    const r = spawnSync(comando, ['-m', modelo, '-f', wav, '--length-scale', String(ritmo)], { input: texto.trim().replace(/\s+/g, ' ') + '\n', encoding: 'utf8' });
    if (r.error?.code === 'ENOENT') throw new Error('Piper não instalado: rode "pipx install piper-tts" (veja docs/narracao.md)');
    if (r.status !== 0 || !existsSync(wav)) throw new Error(`O Piper falhou: ${(r.stderr || String(r.error ?? '')).trim().slice(-600)}`);
    const dados = readFileSync(wav);
    const duracao = Number(duracaoWav(dados).toFixed(2));
    const arquivo = salvarPeca(dir, nome, '.wav', dados, { operacao: 'narracao', texto: texto.trim(), voz: basename(modelo), ritmo, duracao, custo: 0 }, agora());
    return { arquivo, duracao };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// Vozes prontas do ElevenLabs no Higgsfield, por nome (config/modelos.json, tarefas.narracao.higgsfield.vozes).
export const vozesPagas = (raiz = RAIZ) => lerConfig(raiz).tarefas.narracao?.higgsfield?.vozes ?? {};

export async function narrarPago({ projeto, texto, voz, nome, confirmado = false, raiz = RAIZ, provedor, agora = () => new Date() }) {
  if (!texto?.trim()) throw new Error('--texto é obrigatório');
  const fala = texto.trim().replace(/\s+/g, ' ');
  if (fala.length > 5000) throw new Error('--texto longo demais (máximo de 5000 caracteres no ElevenLabs)');
  const id = vozesPagas(raiz)[voz];
  if (!id) throw new Error(`Voz desconhecida: ${voz}. Vozes pagas: ${Object.keys(vozesPagas(raiz)).join(', ')}`);
  const nomeProv = nomeDoProvedor(raiz, provedor);
  const plano = prepararPago({ raiz, tarefa: 'narracao', n: 1, unidades: fala.length, confirmado, agora, provedor: nomeProv });
  return executarPago({ raiz, projeto, nome: nome ?? `narracao-${voz}`, tarefa: 'narracao', n: 1, plano, agora, prov: obterProvedor(nomeProv, provedor),
    input: entradaPara(nomeProv, 'fala', { texto: fala, voz: id }), meta: { operacao: 'narracao', texto: fala, voz } });
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado']);
    if (op.voz && vozesPagas()[op.voz]) {
      relatar(pos[0], await narrarPago({ projeto: pos[0], texto: op.texto, voz: op.voz, nome: op.nome, provedor: op.provedor, confirmado: !!op.confirmado }));
    } else {
      const r = narrar({ projeto: pos[0], texto: op.texto, voz: op.voz, ritmo: op.ritmo ? Number(op.ritmo) : undefined, nome: op.nome });
      console.log(`Gerado: projetos/${pos[0]}/pecas/${r.arquivo} (${r.duracao} s)`);
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
