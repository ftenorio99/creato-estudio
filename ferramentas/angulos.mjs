#!/usr/bin/env node
// Gera novos ângulos de uma foto aprovada (mesmo produto, mesma luz, câmera em outro lugar) pelo imagem-editar. Pago: o preço por ângulo aparece na lista.
// Serve para ter várias tomadas no vídeo promo sem pagar clipe e para criar o último quadro dos efeitos de transição.
// Uso: node ferramentas/angulos.mjs                          (lista o catálogo, grátis)
//      node ferramentas/angulos.mjs <projeto> <foto> --angulos tres-quartos,close --sujeito "the white sneaker" [--provedor higgsfield|kie] [--confirmado]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, lerArgs, ehPrincipal, baseDe, lerConfig } from './lib/pecas.mjs';
import { relatar, nomeDoProvedor, opcaoDaTarefa } from './lib/pago.mjs';
import { editarImagem } from './imagem-editar.mjs';

export const lerAngulos = (raiz = RAIZ) => JSON.parse(readFileSync(join(raiz, 'config', 'angulos.json'), 'utf8'));

export function montarAngulo({ raiz = RAIZ, angulo, sujeito }) {
  const cat = lerAngulos(raiz), a = cat.angulos[angulo];
  if (!a) throw new Error(`Ângulo desconhecido: ${angulo}. Veja a lista com npm run angulos`);
  if (!sujeito?.trim()) throw new Error('--sujeito é obrigatório (descrição curta do produto, de preferência em inglês)');
  return [cat.trava, a.camera, cat.luz, cat.acabamento, cat.evitar].join('\n\n').replaceAll('{{sujeito}}', sujeito.trim());
}

// Confere tudo antes de gastar: um ângulo inválido no meio da lista não pode deixar os anteriores pagos e o resto sem fazer.
export async function gerarAngulos({ projeto, arquivo, angulos, sujeito, confirmado = false, raiz = RAIZ, provedor, agora }) {
  const lista = (Array.isArray(angulos) ? angulos : (angulos ?? '').split(',')).map((x) => x.trim()).filter(Boolean);
  if (!lista.length) throw new Error('--angulos é obrigatório (ex.: tres-quartos,close)');
  const prompts = lista.map((angulo) => [angulo, montarAngulo({ raiz, angulo, sujeito })]);
  const feitos = [], falhas = [];
  let estimativa = 0, gasto = 0;
  for (const [angulo, prompt] of prompts) {
    const out = await editarImagem({ projeto, arquivo, prompt, nome: `${baseDe(arquivo)}-${angulo}`, confirmado, raiz, provedor, agora, extraMeta: { angulo } });
    feitos.push(...out.feitos); falhas.push(...(out.falhas ?? []));
    estimativa += out.estimativa ?? 0; gasto += out.gasto ?? 0;
  }
  return { feitos, falhas, estimativa: +estimativa.toFixed(4), gasto: +gasto.toFixed(4) };
}

export function listarAngulos({ raiz = RAIZ, provedor } = {}) {
  const preco = opcaoDaTarefa(lerConfig(raiz), 'imagem_edicao', nomeDoProvedor(raiz, provedor)).preco ?? 0;
  return Object.entries(lerAngulos(raiz).angulos).map(([nome, a]) => ({ nome, descricao: a.descricao, preco }));
}

if (ehPrincipal(import.meta)) {
  try {
    try { process.loadEnvFile(join(RAIZ, '.env')); } catch {}
    const { pos, op } = lerArgs(process.argv.slice(2), ['confirmado']);
    if (!pos.length) {
      for (const a of listarAngulos()) console.log(`${a.nome} (US$ ${a.preco.toFixed(2)})\n  ${a.descricao}`);
      console.log('\nUso: npm run angulos -- <projeto> <foto> --angulos tres-quartos,close --sujeito "the white sneaker"');
    } else relatar(pos[0], await gerarAngulos({ projeto: pos[0], arquivo: pos[1], angulos: op.angulos, sujeito: op.sujeito, provedor: op.provedor, confirmado: !!op.confirmado }));
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
