#!/usr/bin/env node
// Monta um vídeo explicativo só com texto e formas animadas (HyperFrames), a partir de um roteiro em JSON. Roda no PC, sem custo.
// Uso: node ferramentas/video-explicativo.mjs <projeto> [--roteiro roteiro.json] [--formato 16:9|9:16|1:1] [--nome explicativo] [--so-montar]
// O roteiro fica em projetos/<projeto>/roteiro.json. Formato e exemplo em receitas/explicativo/SKILL.md.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ, validarNome, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { produzirCena, escapar, seg, preencher } from './lib/cena.mjs';
import { dimensoes } from './formatos.mjs';

const MODELO = join(dirname(fileURLToPath(import.meta.url)), '..', 'modelos-de-cena', 'explicativo', 'modelo.html');
const FORMATOS = ['16:9', '9:16', '1:1'];
const SOBRE = 0.5; // quanto cada cena fica por baixo da seguinte, para a troca não piscar
const LIMITES = { texto: 60, apoio: 110, item: 48, valor: 12 };

function texto(v, rotulo, max, obrigatorio = true) {
  if (v == null || v === '') { if (obrigatorio) throw new Error(`${rotulo}: falta o texto`); return ''; }
  if (typeof v !== 'string') throw new Error(`${rotulo}: deve ser texto`);
  if (v.trim().length > max) throw new Error(`${rotulo}: passa de ${max} caracteres`);
  return v.trim();
}

// Tempo padrão de cada cena: o bastante para ler. Tópicos ganham tempo por item.
const padrao = (c) => (c.tipo === 'topicos' ? 2.5 + 1.3 * c.itens.length : c.tipo === 'fim' ? 3 : 3.5);

// Confere o roteiro inteiro antes de montar qualquer coisa e devolve as cenas já limpas.
export function lerRoteiro(roteiro) {
  if (!Array.isArray(roteiro?.cenas) || roteiro.cenas.length < 1 || roteiro.cenas.length > 12) throw new Error('O roteiro precisa de 1 a 12 cenas em "cenas"');
  for (const c of [roteiro.cor ?? '#5B21B6', roteiro.cor_suave ?? '#E6DDFB']) if (!/^#[0-9a-fA-F]{6}$/.test(c)) throw new Error('As cores devem ser hexadecimais como #5B21B6');
  const cenas = roteiro.cenas.map((c, i) => {
    const r = `Cena ${i + 1}`;
    let limpa;
    if (c?.tipo === 'titulo' || c?.tipo === 'fim') limpa = { tipo: c.tipo, texto: texto(c.texto, r, LIMITES.texto), apoio: texto(c.apoio, `${r} (apoio)`, LIMITES.apoio, false) };
    else if (c?.tipo === 'frase') limpa = { tipo: 'frase', texto: texto(c.texto, r, LIMITES.apoio) };
    else if (c?.tipo === 'numero') limpa = { tipo: 'numero', valor: texto(c.valor, `${r} (valor)`, LIMITES.valor), legenda: texto(c.legenda, `${r} (legenda)`, LIMITES.apoio) };
    else if (c?.tipo === 'topicos') {
      if (!Array.isArray(c.itens) || c.itens.length < 2 || c.itens.length > 5) throw new Error(`${r}: "itens" precisa de 2 a 5 tópicos`);
      limpa = { tipo: 'topicos', titulo: texto(c.titulo, `${r} (titulo)`, LIMITES.texto), itens: c.itens.map((t, k) => texto(t, `${r}, tópico ${k + 1}`, LIMITES.item)) };
    } else throw new Error(`${r}: tipo "${c?.tipo}" não existe (use titulo, topicos, numero, frase ou fim)`);
    const s = c.segundos ?? padrao(limpa);
    if (!(typeof s === 'number' && s >= 2 && s <= 15)) throw new Error(`${r}: "segundos" deve ficar entre 2 e 15`);
    return { ...limpa, segundos: s };
  });
  return { cenas, cor: roteiro.cor ?? '#5B21B6', corSuave: roteiro.cor_suave ?? '#E6DDFB' };
}

// Devolve o HTML da composição. Função pura: tudo o que aparece depende só dos argumentos.
export function montarHtml({ modelo, roteiro, largura, altura }) {
  const { cenas, cor, corSuave } = lerRoteiro(roteiro);
  const blocos = [], tempos = [];
  let ini = 0;
  cenas.forEach((c, i) => {
    const id = `cena${i + 1}`, ultima = i === cenas.length - 1, dur = seg(c.segundos + (ultima ? 0 : SOBRE));
    const rotulo = `<span class="rotulo">${String(i + 1).padStart(2, '0')} / ${String(cenas.length).padStart(2, '0')}</span>`;
    let miolo;
    if (c.tipo === 'titulo' || c.tipo === 'fim') miolo = `<div class="fio"></div><h1 class="grande entra">${escapar(c.texto)}</h1>${c.apoio ? `<p class="apoio entra">${escapar(c.apoio)}</p>` : ''}`;
    else if (c.tipo === 'frase') miolo = `<div class="fio"></div><p class="medio entra">${escapar(c.texto)}</p>`;
    else if (c.tipo === 'numero') miolo = `<p class="valor entra">${escapar(c.valor)}</p><div class="fio"></div><p class="apoio entra">${escapar(c.legenda)}</p>`;
    else miolo = `<h2 class="medio entra">${escapar(c.titulo)}</h2><div class="fio"></div><ul class="lista">${c.itens.map((t) => `<li class="item entra"><span class="marca-item"></span><span>${escapar(t)}</span></li>`).join('')}</ul>`;
    // Cena com muito texto usa letras menores, para caber no quadro em qualquer formato.
    const letras = [c.texto, c.apoio, c.titulo, ...(c.itens ?? [])].join('').length;
    const compacta = c.tipo === 'topicos' ? letras > 150 : (c.texto ?? '').length > 40;
    blocos.push(`      <div id="${id}" class="cena clip${c.tipo === 'fim' ? ' escura' : ''}${compacta ? ' compacta' : ''}" data-start="${seg(ini)}" data-duration="${dur}" data-track-index="${i % 2}" style="z-index:${i + 1}">
        <div class="quadro">${rotulo}${miolo}</div>
      </div>`);
    // A cena sobe por cima da anterior; depois o fio cresce e os textos entram um a um.
    if (i > 0) tempos.push(`      tl.fromTo("#${id} .quadro", { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: "power4.out" }, ${seg(ini)});`);
    tempos.push(`      tl.fromTo("#${id} .fio", { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power3.out" }, ${seg(ini + 0.35)});`);
    // Nos tópicos, cada item espera mais, para acompanhar a leitura.
    const passo = c.tipo === 'topicos' ? Math.min(1.1, (c.segundos - 1.8) / (c.itens.length + 1)) : 0.18;
    tempos.push(`      tl.fromTo("#${id} .entra", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", stagger: ${seg(passo)} }, ${seg(ini + 0.4)});`);
    ini += c.segundos;
  });
  const duracao = seg(ini);
  const html = preencher(modelo, { LARGURA: largura, ALTURA: altura, // No quadro deitado sobra largura: tudo cresce 15% para o texto não ficar pequeno; no quadrado falta altura e tudo encolhe 10%.
    UNIDADE: (Math.min(largura, altura) / 100) * (largura > altura ? 1.15 : largura === altura ? 0.9 : 1), DURACAO: duracao, COR: cor, COR_SUAVE: corSuave, CENAS: blocos.join('\n'), TEMPOS: tempos.join('\n') });
  return { html, duracao };
}

export function montarExplicativo({ projeto, roteiro = 'roteiro.json', formato = '16:9', nome = 'explicativo', soMontar = false, raiz = RAIZ, executar }) {
  if (!FORMATOS.includes(formato)) throw new Error(`--formato deve ser um destes: ${FORMATOS.join(', ')}`);
  validarNome(nome, 'Nome do vídeo'); validarNome(projeto, 'Nome de projeto');
  if (basename(roteiro) !== roteiro || !roteiro.endsWith('.json')) throw new Error('--roteiro deve ser o nome de um arquivo .json na pasta do projeto');
  const caminho = join(raiz, 'projetos', projeto, roteiro);
  if (!existsSync(caminho)) throw new Error(`Roteiro não encontrado: projetos/${projeto}/${roteiro}`);
  let dados; try { dados = JSON.parse(readFileSync(caminho, 'utf8')); } catch (e) { throw new Error(`O roteiro não é um JSON válido: ${e.message}`); }
  const { width: largura, height: altura } = dimensoes(formato, 1080);
  const { html, duracao } = montarHtml({ modelo: readFileSync(MODELO, 'utf8'), roteiro: dados, largura, altura });
  return produzirCena({ raiz, projeto, base: `${nome}-${formato.replace(':', 'x')}`, html, duracao, soMontar, executar,
    meta: { operacao: 'video-explicativo', formato, largura, altura, roteiro, cenas: dados.cenas.length } });
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['so-montar']);
    const r = montarExplicativo({ projeto: pos[0], roteiro: op.roteiro, formato: op.formato, nome: op.nome, soMontar: !!op['so-montar'] });
    console.log(`Cena: ${r.cena}`);
    console.log(r.video ? `Vídeo (${r.duracao} s): ${r.video}` : `Só montada (${r.duracao} s). Para ver: npx hyperframes preview dentro da pasta da cena.`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
