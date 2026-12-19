#!/usr/bin/env node
// Renderiza um filme guardado em clientes/<cliente>/projetos/<projeto>/filmes/<filme>/ (index.html + filme.json), grátis.
// A cena e o vídeo vão para a pasta de trabalho do projeto (projetos/<cliente-curto>-<projeto>/), como nas outras ferramentas.
// Uso: node ferramentas/filme.mjs                       lista clientes, projetos e filmes
//      node ferramentas/filme.mjs <cliente> <projeto> <filme> [--so-montar]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, validarNome, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { produzirCena } from './lib/cena.mjs';

const lerJson = (arq) => JSON.parse(readFileSync(arq, 'utf8'));
const pastas = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : []);

export function listar(raiz = RAIZ) {
  const base = join(raiz, 'clientes');
  return pastas(base).map((c) => ({
    cliente: c,
    projetos: pastas(join(base, c, 'projetos')).map((p) => ({ projeto: p, filmes: pastas(join(base, c, 'projetos', p, 'filmes')) })),
  }));
}

export function carregarFilme({ cliente, projeto, filme, raiz = RAIZ }) {
  for (const [v, r] of [[cliente, 'Cliente'], [projeto, 'Projeto'], [filme, 'Filme']]) validarNome(v, r);
  const dirCliente = join(raiz, 'clientes', cliente), dirProjeto = join(dirCliente, 'projetos', projeto), dir = join(dirProjeto, 'filmes', filme);
  if (!existsSync(join(dir, 'filme.json')) || !existsSync(join(dir, 'index.html'))) throw new Error(`Filme não encontrado: clientes/${cliente}/projetos/${projeto}/filmes/${filme}/ (precisa de index.html e filme.json)`);
  const meta = lerJson(join(dir, 'filme.json'));
  const ficha = existsSync(join(dirProjeto, 'projeto.json')) ? lerJson(join(dirProjeto, 'projeto.json')) : {};
  const trabalho = (ficha.pasta_de_trabalho ?? `projetos/${cliente.split('-')[0]}-${projeto}`).replace(/^projetos\//, '');
  validarNome(trabalho, 'Pasta de trabalho');
  const copias = [];
  for (const f of meta.fontes ?? []) {
    const de = join(dirCliente, 'fontes', f);
    if (!existsSync(de)) throw new Error(`Fonte não encontrada: clientes/${cliente}/fontes/${f}`);
    copias.push({ de, para: `fonts/${f}` });
  }
  for (const [para, rel] of Object.entries(meta.arquivos ?? {})) {
    const de = join(dirProjeto, rel);
    if (!existsSync(de) || rel.includes('..')) throw new Error(`Arquivo do filme não encontrado: ${rel}`);
    copias.push({ de, para });
  }
  // Peças pesadas (vídeo do Blender, por exemplo) ficam fora do Git, em projetos/<trabalho>/pecas/.
  for (const [para, rel] of Object.entries(meta.pecas ?? {})) {
    const de = join(raiz, 'projetos', trabalho, 'pecas', rel);
    if (rel.includes('..') || !existsSync(de)) throw new Error(`Peça do filme não encontrada: projetos/${trabalho}/pecas/${rel}`);
    copias.push({ de, para });
  }
  if (!(meta.duracao > 0)) throw new Error('filme.json precisa de "duracao" em segundos');
  return { html: readFileSync(join(dir, 'index.html'), 'utf8'), meta, copias, trabalho };
}

export function renderizarFilme({ cliente, projeto, filme, soMontar = false, raiz = RAIZ, executar }) {
  const { html, meta, copias, trabalho } = carregarFilme({ cliente, projeto, filme, raiz });
  const base = `${filme}-${(meta.formato ?? '16:9').replace(':', 'x')}`;
  return produzirCena({ raiz, projeto: trabalho, base, html, duracao: meta.duracao, copias, soMontar, executar,
    meta: { operacao: 'filme', cliente, projeto, filme, cortes: meta.cortes ?? [], fim: meta.fim ?? null } });
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['so-montar']);
    if (!pos.length) {
      for (const c of listar()) {
        console.log(c.cliente);
        for (const p of c.projetos) console.log(`  ${p.projeto}: ${p.filmes.join(', ') || '(sem filmes)'}`);
      }
    } else {
      const r = renderizarFilme({ cliente: pos[0], projeto: pos[1], filme: pos[2], soMontar: !!op['so-montar'] });
      console.log(r.video ? `Vídeo (${r.duracao} s): ${r.video}` : `Só montada: ${r.cena}`);
    }
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
