#!/usr/bin/env node
// Edita uma peça existente com uma instrução em texto (trocar fundo, remover objeto, mudar cor...). Gera versão nova, com o "pai" registrado.
// Atenção: a imagem é enviada ao provedor (Higgsfield ou Kie).
// Uso: node ferramentas/imagem-editar.mjs <projeto> <arquivo-em-pecas> --prompt "..." [--com outra.png,mais.png] [--n 1] [--formato auto] [--provedor higgsfield|kie] [--confirmado]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, pastaPecas, acharPeca, baseDe, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { prepararPago, executarPago, relatar, nomeDoProvedor, obterProvedor, entradaPara } from './lib/pago.mjs';

export async function editarImagem({ projeto, arquivo, prompt, nome, com = [], n = 1, formato = 'auto', tarefa = 'imagem_edicao', confirmado = false, extraMeta = {},
  raiz = RAIZ, provedor, agora = () => new Date() }) {
  if (!prompt?.trim()) throw new Error('--prompt é obrigatório');
  const dir = pastaPecas(raiz, projeto);
  const pecas = [arquivo, ...com].map((a) => acharPeca(dir, a));
  if (pecas.length > 10) throw new Error('No máximo 10 imagens de entrada');
  // Checa o teto antes de enviar qualquer arquivo para fora.
  const nomeProv = nomeDoProvedor(raiz, provedor);
  const plano = prepararPago({ raiz, tarefa, n, confirmado, agora, provedor: nomeProv });
  const prov = obterProvedor(nomeProv, provedor);
  const refs = [];
  for (const p of pecas) refs.push(await prov.enviar(readFileSync(p.caminho), p.nome, `creato/${projeto}`, p.caminho));
  return executarPago({ raiz, projeto, nome: nome ?? `${baseDe(pecas[0].nome)}-edit`, tarefa, n, plano, agora, prov,
    input: entradaPara(nomeProv, 'edicao', { prompt, refs, formato }), meta: { pai: pecas[0].nome, referencias: pecas.slice(1).map((p) => p.nome), operacao: 'editar', prompt, formato, ...extraMeta } });
}

if (ehPrincipal(import.meta)) {
  try {
    try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado']);
    relatar(pos[0], await editarImagem({ projeto: pos[0], arquivo: pos[1], prompt: op.prompt, com: op.com?.split(',') ?? [], n: op.n ? Number(op.n) : 1, formato: op.formato, provedor: op.provedor, confirmado: !!op.confirmado }));
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
