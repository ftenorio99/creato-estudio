#!/usr/bin/env node
// Anima uma imagem aprovada num clipe curto (imagem para vídeo). É a chamada mais cara do estúdio: cobra por segundo.
// Atenção: a imagem é enviada ao provedor (Higgsfield ou Kie).
// Uso: node ferramentas/video-clipe.mjs <projeto> <arquivo-em-pecas> --prompt "movimento desejado" [--segundos 5] [--final] [--formato adaptive] [--ate outra.jpg] [--provedor higgsfield|kie] [--confirmado]
//   Ou com um efeito pronto de config/efeitos.json: --efeito orbita --sujeito "the white sneaker" [--prompt "detalhe extra"]. Lista: npm run efeitos.
//   Sem --final: rascunho em 480p sem áudio. Com --final: 720p com áudio. Preço por segundo de cada provedor em config/modelos.json.
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';
import { RAIZ, pastaPecas, acharPeca, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { prepararPago, executarPago, relatar, nomeDoProvedor, obterProvedor, entradaPara } from './lib/pago.mjs';

const FORMATOS = ['adaptive', '16:9', '4:3', '1:1', '3:4', '9:16'];
const TIPOS = ['.jpg', '.jpeg', '.png', '.bmp', '.webp'];

// Limites de entrada do modelo, conforme docs.kie.ai/market/wan/3-0-video: conferidos aqui para não pagar por uma tarefa que vai falhar.
async function conferirImagem(peca) {
  if (!TIPOS.includes(extname(peca.nome).toLowerCase())) throw new Error(`${peca.nome}: o modelo aceita JPEG, PNG, BMP ou WEBP`);
  const dados = readFileSync(peca.caminho);
  if (dados.length > 20 * 1024 * 1024) throw new Error(`${peca.nome}: passa de 20 MB`);
  const m = await sharp(dados).metadata();
  if (Math.min(m.width, m.height) < 240 || Math.max(m.width, m.height) > 8000) throw new Error(`${peca.nome}: os lados devem ter de 240 a 8000 px`);
  if (m.hasAlpha) throw new Error(`${peca.nome}: o modelo não aceita transparência. Use a imagem com fundo, não o recorte.`);
  return dados;
}

export const lerEfeitos = (raiz = RAIZ) => JSON.parse(readFileSync(join(raiz, 'config', 'efeitos.json'), 'utf8')).efeitos;

// Monta o prompt de um efeito do catálogo. Falha antes de gastar se faltar o sujeito ou o último quadro.
export function montarEfeito({ raiz = RAIZ, efeito, sujeito, extra, ate }) {
  const ef = lerEfeitos(raiz)[efeito];
  if (!ef) throw new Error(`Efeito desconhecido: ${efeito}. Veja a lista com npm run efeitos`);
  if (ef.prompt.includes('{{sujeito}}') && !sujeito?.trim()) throw new Error(`O efeito ${efeito} precisa de --sujeito (descrição curta do que está na imagem, de preferência em inglês)`);
  if (ef.fim && !ate) throw new Error(`O efeito ${efeito} precisa do último quadro (--ate). ${ef.fim}`);
  let prompt = ef.prompt.replaceAll('{{sujeito}}', sujeito?.trim() ?? '');
  if (extra?.trim()) prompt += ' ' + extra.trim();
  return { prompt, segundos: ef.segundos };
}

export async function gerarClipe({ projeto, arquivo, prompt, efeito, sujeito, segundos, final = false, formato = 'adaptive', ate, confirmado = false,
  raiz = RAIZ, provedor, agora = () => new Date() }) {
  if (efeito) {
    const ef = montarEfeito({ raiz, efeito, sujeito, extra: prompt, ate });
    prompt = ef.prompt; segundos ??= ef.segundos;
  }
  segundos ??= 5;
  if (!prompt?.trim()) throw new Error('--prompt é obrigatório (descreva o movimento) ou use --efeito');
  if (!(Number.isInteger(segundos) && segundos >= 2 && segundos <= 30)) throw new Error('--segundos deve ser um número inteiro de 2 a 30');
  if (!FORMATOS.includes(formato)) throw new Error(`--formato deve ser um destes: ${FORMATOS.join(', ')}`);
  const dir = pastaPecas(raiz, projeto);
  const pecas = [arquivo, ...(ate ? [ate] : [])].map((a) => acharPeca(dir, a));
  const dados = [];
  for (const p of pecas) dados.push(await conferirImagem(p));
  const tarefa = final ? 'video_final' : 'video_rascunho';
  // Checa o teto antes de enviar qualquer arquivo para fora. O preço é por segundo.
  const nomeProv = nomeDoProvedor(raiz, provedor);
  const plano = prepararPago({ raiz, tarefa, n: 1, unidades: segundos, confirmado, agora, provedor: nomeProv });
  const prov = obterProvedor(nomeProv, provedor);
  const refs = [];
  for (let i = 0; i < pecas.length; i++) refs.push(await prov.enviar(dados[i], pecas[i].nome, `creato/${projeto}`, pecas[i].caminho));
  const input = entradaPara(nomeProv, 'clipe', { prompt: prompt.trim(), inicio: refs[0], fim: refs[1], formato, segundos });
  // Vídeo demora mais que imagem: espera até 10 minutos antes de desistir.
  return executarPago({ raiz, projeto, nome: `${baseDe(pecas[0].nome)}-clipe`, tarefa, n: 1, plano, agora, prov, input, espera: { limiteMs: 600000, intervaloMs: 8000 },
    meta: { pai: pecas[0].nome, ate: pecas[1]?.nome ?? null, operacao: 'clipe', efeito: efeito ?? null, prompt: prompt.trim(), segundos, formato, qualidade: final ? 'final' : 'rascunho' } });
}

if (ehPrincipal(import.meta)) {
  try {
    try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado', 'final']);
    relatar(pos[0], await gerarClipe({ projeto: pos[0], arquivo: pos[1], prompt: op.prompt, efeito: op.efeito, sujeito: op.sujeito, segundos: op.segundos ? Number(op.segundos) : undefined, final: !!op.final, formato: op.formato, ate: op.ate, provedor: op.provedor, confirmado: !!op.confirmado }));
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
