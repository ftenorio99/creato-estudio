#!/usr/bin/env node
// Vídeo curto com o produto recortado flutuando num cenário 3D (Three.js dentro do HyperFrames). Roda no PC, sem custo.
// Uso: node ferramentas/video-produto3d.mjs <projeto> <recorte.png> --frase "..." --chamada "..." [--assinatura "..."]
//        [--formato 9:16|1:1|16:9] [--cor "#5B21B6"] [--cor-suave "#E6DDFB"] [--segundos 6] [--nome produto3d] [--so-montar]
// A imagem deve ser um PNG com fundo transparente: rode antes o recortar-fundo.
import { readFileSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { RAIZ, validarNome, pastaPecas, acharPeca, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { produzirCena, escapar, seg, preencher } from './lib/cena.mjs';
import { dimensoes } from './formatos.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const MODELO = join(AQUI, '..', 'modelos-de-cena', 'produto-3d', 'modelo.html');
const THREE = join(AQUI, '..', 'node_modules', 'three', 'build');
const FORMATOS = ['9:16', '1:1', '16:9'];
const FIM = 3; // segundos do cartão final

// Devolve o HTML da composição. Função pura: tudo o que aparece depende só dos argumentos.
export function montarHtml({ modelo, produto, frase, chamada, assinatura = '', largura, altura, cor = '#5B21B6', corSuave = '#E6DDFB', segundos = 6 }) {
  for (const [t, r] of [[frase, '--frase'], [chamada, '--chamada']]) {
    if (!t?.trim()) throw new Error(`${r} é obrigatória`);
    if (t.trim().length > 60) throw new Error(`${r} longa demais (máximo de 60 caracteres)`);
  }
  if (assinatura.length > 40) throw new Error('--assinatura longa demais (máximo de 40 caracteres)');
  for (const c of [cor, corSuave]) if (!/^#[0-9a-fA-F]{6}$/.test(c)) throw new Error('As cores devem ser hexadecimais como #5B21B6');
  if (!(segundos >= 4 && segundos <= 12)) throw new Error('--segundos deve ficar entre 4 e 12');
  if (!/^[a-z0-9.-]+\.png$/.test(produto)) throw new Error('O produto deve ser um arquivo .png');
  const duracao = seg(segundos + FIM);
  const html = preencher(modelo, { LARGURA: largura, ALTURA: altura, UNIDADE: Math.min(largura, altura) / 100, DURACAO: duracao, DURACAO_CENA: seg(segundos + 0.5), INICIO_FIM: seg(segundos),
    // No quadro deitado o produto fica à direita e o texto ocupa só a metade esquerda.
    LARGURA_TEXTO: largura > altura ? '40%' : '84%', COR: cor, COR_SUAVE: corSuave, PRODUTO: produto, FRASE: escapar(frase.trim()), CHAMADA: escapar(chamada.trim()),
    ASSINATURA: assinatura.trim() ? `<p class="assinatura">${escapar(assinatura.trim())}</p>` : '<p class="assinatura"></p>' });
  return { html, duracao };
}

export async function montarProduto3d({ projeto, arquivo, frase, chamada, assinatura, formato = '9:16', cor, corSuave, segundos, nome = 'produto3d', soMontar = false, raiz = RAIZ, executar }) {
  if (!FORMATOS.includes(formato)) throw new Error(`--formato deve ser um destes: ${FORMATOS.join(', ')}`);
  validarNome(nome, 'Nome do vídeo');
  const peca = acharPeca(pastaPecas(raiz, projeto), arquivo);
  if (extname(peca.nome).toLowerCase() !== '.png') throw new Error('A imagem deve ser um PNG com fundo transparente: rode antes o recortar-fundo');
  if (!(await sharp(peca.caminho).metadata()).hasAlpha) throw new Error(`${peca.nome} não tem fundo transparente: rode antes o recortar-fundo`);
  // Tira a sobra transparente em volta do produto, para a sombra encostar nele, e limita o tamanho da textura.
  const produto = await sharp(peca.caminho).trim().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  const { width: largura, height: altura } = dimensoes(formato, 1080);
  const { html, duracao } = montarHtml({ modelo: readFileSync(MODELO, 'utf8'), produto: 'produto.png', frase, chamada, assinatura, largura, altura, cor, corSuave, segundos });
  return produzirCena({ raiz, projeto, base: `${nome}-${formato.replace(':', 'x')}`, html, duracao, soMontar, executar,
    copias: [{ dados: produto, para: 'produto.png' }],
    bibliotecas: [{ de: join(THREE, 'three.min.js'), para: 'three.min.js' }],
    meta: { operacao: 'video-produto3d', formato, largura, altura, produto: peca.nome, frase, chamada } });
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['so-montar']);
    const r = await montarProduto3d({ projeto: pos[0], arquivo: pos[1], frase: op.frase, chamada: op.chamada, assinatura: op.assinatura, formato: op.formato, cor: op.cor, corSuave: op['cor-suave'],
      segundos: op.segundos ? Number(op.segundos) : undefined, nome: op.nome, soMontar: !!op['so-montar'] });
    console.log(`Cena: ${r.cena}`);
    console.log(r.video ? `Vídeo (${r.duracao} s): ${r.video}` : `Só montada (${r.duracao} s). Para ver: npx hyperframes preview dentro da pasta da cena.`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
