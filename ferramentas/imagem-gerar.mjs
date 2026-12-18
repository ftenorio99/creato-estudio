#!/usr/bin/env node
// Gera N conceitos de imagem a partir de um texto. Nunca sobrescreve: cada saída é uma versão nova.
// Uso: node ferramentas/imagem-gerar.mjs <projeto> --prompt "..." [--nome conceito] [--n 4] [--formato 1:1] [--tarefa imagem_volume] [--provedor higgsfield|kie] [--confirmado]
import { join } from 'node:path';
import { RAIZ, validarNome, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { prepararPago, executarPago, relatar, nomeDoProvedor, obterProvedor, entradaPara } from './lib/pago.mjs';
export { proximaVersao } from './lib/pecas.mjs';

export async function gerarImagens({ projeto, prompt, nome = 'conceito', n = 1, formato = '1:1', tarefa = 'imagem_volume', confirmado = false,
  raiz = RAIZ, provedor, agora = () => new Date() }) {
  validarNome(projeto, 'Nome de projeto'); validarNome(nome, '--nome');
  if (!prompt?.trim()) throw new Error('--prompt é obrigatório');
  const nomeProv = nomeDoProvedor(raiz, provedor);
  const plano = prepararPago({ raiz, tarefa, n, confirmado, agora, provedor: nomeProv });
  return executarPago({ raiz, projeto, nome, tarefa, n, plano, agora, prov: obterProvedor(nomeProv, provedor),
    input: entradaPara(nomeProv, 'imagem', { prompt, formato }), meta: { prompt, formato } });
}

if (ehPrincipal(import.meta)) {
  try {
    try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado']);
    relatar(pos[0], await gerarImagens({ projeto: pos[0], prompt: op.prompt, nome: op.nome, n: op.n ? Number(op.n) : 1, formato: op.formato, tarefa: op.tarefa, provedor: op.provedor, confirmado: !!op.confirmado }));
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
