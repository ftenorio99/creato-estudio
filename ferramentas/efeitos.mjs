#!/usr/bin/env node
// Lista os efeitos prontos do catálogo (config/efeitos.json) com duração e custo estimado em rascunho e final, no provedor padrão. Grátis.
// Uso: node ferramentas/efeitos.mjs [nome | categoria]   (com nome, mostra também o prompt completo; com categoria, só os dela)
import { RAIZ, lerConfig, ehPrincipal } from './lib/pecas.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lerEfeitos } from './video-clipe.mjs';
import { nomeDoProvedor, opcaoDaTarefa } from './lib/pago.mjs';

export const lerCategorias = (raiz = RAIZ) => JSON.parse(readFileSync(join(raiz, 'config', 'efeitos.json'), 'utf8')).categorias ?? {};

export function listarEfeitos({ raiz = RAIZ, nome, categoria, provedor } = {}) {
  const efeitos = lerEfeitos(raiz), config = lerConfig(raiz), prov = nomeDoProvedor(raiz, provedor);
  const preco = (t) => opcaoDaTarefa(config, t, prov).preco ?? 0;
  const nomes = nome ? [nome] : Object.keys(efeitos).filter((n) => !categoria || efeitos[n].categoria === categoria);
  return nomes.map((n) => {
    const ef = efeitos[n];
    if (!ef) throw new Error(`Efeito desconhecido: ${n}`);
    return { nome: n, categoria: ef.categoria, descricao: ef.descricao, segundos: ef.segundos, precisaFim: !!ef.fim, fim: ef.fim ?? null, prompt: ef.prompt,
      rascunho: +(ef.segundos * preco('video_rascunho')).toFixed(2), final: +(ef.segundos * preco('video_final')).toFixed(2) };
  });
}

if (ehPrincipal(import.meta)) {
  try {
    const arg = process.argv[2], cats = lerCategorias();
    const nome = arg && !cats[arg] ? arg : undefined, categoria = arg && cats[arg] ? arg : undefined;
    let atual;
    for (const e of listarEfeitos({ nome, categoria }).sort((a, b) => Object.keys(cats).indexOf(a.categoria) - Object.keys(cats).indexOf(b.categoria))) {
      if (!nome && e.categoria !== atual) { atual = e.categoria; console.log(`\n== ${cats[atual] ?? atual} (${atual}) ==`); }
      console.log(`${e.nome} (${e.segundos} s; rascunho US$ ${e.rascunho.toFixed(2)}, final US$ ${e.final.toFixed(2)})${e.precisaFim ? ' [precisa do último quadro]' : ''}`);
      console.log(`  ${e.descricao}`);
      if (nome) { if (e.fim) console.log(`  Último quadro: ${e.fim}`); console.log(`  Prompt: ${e.prompt}`); }
    }
    if (!nome) console.log('\nUso: npm run clipe -- <projeto> <foto> --efeito <nome> --sujeito "the white sneaker" [--ate fim.jpg]');
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
