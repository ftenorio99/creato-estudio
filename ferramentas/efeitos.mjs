#!/usr/bin/env node
// Lista os efeitos prontos do catálogo (config/efeitos.json) com duração e custo estimado em rascunho e final. Grátis.
// Uso: node ferramentas/efeitos.mjs [nome]   (com nome, mostra também o prompt completo)
import { RAIZ, lerConfig, ehPrincipal } from './lib/pecas.mjs';
import { lerEfeitos } from './video-clipe.mjs';

export function listarEfeitos({ raiz = RAIZ, nome } = {}) {
  const efeitos = lerEfeitos(raiz), tarefas = lerConfig(raiz).tarefas;
  const preco = (t) => tarefas[t]?.preco_estimado ?? 0;
  const nomes = nome ? [nome] : Object.keys(efeitos);
  return nomes.map((n) => {
    const ef = efeitos[n];
    if (!ef) throw new Error(`Efeito desconhecido: ${n}`);
    return { nome: n, descricao: ef.descricao, segundos: ef.segundos, precisaFim: !!ef.fim, fim: ef.fim ?? null, prompt: ef.prompt,
      rascunho: +(ef.segundos * preco('video_rascunho')).toFixed(2), final: +(ef.segundos * preco('video_final')).toFixed(2) };
  });
}

if (ehPrincipal(import.meta)) {
  try {
    const nome = process.argv[2];
    for (const e of listarEfeitos({ nome })) {
      console.log(`${e.nome} (${e.segundos} s; rascunho US$ ${e.rascunho.toFixed(2)}, final US$ ${e.final.toFixed(2)})${e.precisaFim ? ' [precisa do último quadro]' : ''}`);
      console.log(`  ${e.descricao}`);
      if (nome) { if (e.fim) console.log(`  Último quadro: ${e.fim}`); console.log(`  Prompt: ${e.prompt}`); }
    }
    if (!nome) console.log('\nUso: npm run clipe -- <projeto> <foto> --efeito <nome> --sujeito "the white sneaker" [--ate fim.jpg]');
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
