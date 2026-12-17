#!/usr/bin/env node
// Monta um vídeo promocional por código (HyperFrames): uma foto ou um clipe por cena com uma frase, e um cartão final.
// Roda no próprio PC, sem custo. Precisa de FFmpeg e Chrome (o HyperFrames usa os dois).
// Uso: node ferramentas/video-promo.mjs <projeto> --fotos a-v1.jpg,b-clipe-v1.mp4 --frases "Frase 1|Frase 2" --chamada "Peça já"
//        [--assinatura "creato"] [--formato 9:16|1:1|16:9] [--cor "#5B21B6"] [--cor-suave "#E6DDFB"]
//        [--segundos 3.5] [--nome promo] [--so-montar]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, renameSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ, validarNome, pastaPecas, acharPeca, proximaVersao, lerArgs, ehPrincipal } from './lib/pecas.mjs';
import { dimensoes } from './formatos.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const MODELO = join(AQUI, '..', 'modelos-de-cena', 'promo', 'modelo.html');
const FONTE = join(AQUI, 'fontes', 'CreatoTitulo.ttf');
const FORMATOS = ['9:16', '1:1', '16:9'];
const FIM = 3; // segundos do cartão final
const SOBRE = 0.5; // quanto cada cena fica por baixo da seguinte, para a troca não piscar
const escapar = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const seg = (n) => Number(n.toFixed(3));

// Devolve o HTML da composição. Função pura: tudo o que aparece depende só dos argumentos.
export function montarHtml({ modelo, fotos, frases, chamada, assinatura = '', largura, altura, cor = '#5B21B6', corSuave = '#E6DDFB', segundos = 3.5 }) {
  if (!fotos?.length || fotos.length > 6) throw new Error('Informe de 1 a 6 fotos');
  if (frases.length !== fotos.length) throw new Error(`São ${fotos.length} foto(s) e ${frases.length} frase(s): informe uma frase por foto`);
  if (!chamada?.trim()) throw new Error('--chamada é obrigatória (o texto do cartão final)');
  for (const t of [...frases, chamada]) if (t.length > 70) throw new Error(`Frase longa demais (máximo de 70 caracteres): "${t}"`);
  for (const c of [cor, corSuave]) if (!/^#[0-9a-fA-F]{6}$/.test(c)) throw new Error('As cores devem ser hexadecimais como #5B21B6');
  if (!(segundos >= 2 && segundos <= 8)) throw new Error('--segundos deve ficar entre 2 e 8');
  const duracao = seg(fotos.length * segundos + FIM);
  const cenas = [], tempos = [];
  fotos.forEach((foto, i) => {
    const ini = seg(i * segundos), id = `cena${i + 1}`;
    const ehVideo = /\.(mp4|mov|webm)$/i.test(foto), z = (i + 1) * 2, dur = seg(segundos + SOBRE);
    // Um clipe entra como <video> com tempo próprio (regra do HyperFrames), logo abaixo da cena que leva o texto.
    if (ehVideo) cenas.push(`      <video id="video${i + 1}" class="filme clip" muted playsinline data-start="${ini}" data-duration="${dur}" data-track-index="${2 + (i % 2)}" style="z-index:${z - 1}" src="assets/${foto}"></video>`);
    cenas.push(`      <div id="${id}" class="cena clip" data-start="${ini}" data-duration="${dur}" data-track-index="${i % 2}" style="z-index:${z}">
        <div class="quadro">${ehVideo ? '' : `
          <img class="foto" src="assets/${foto}" alt="" />`}
          <div class="sombra"></div>
          <div class="texto"><div class="fio"></div><p class="frase">${escapar(frases[i].trim())}</p></div>
        </div>
      </div>`);
    // A foto se aproxima devagar a cena toda; o texto entra depois dela. Sentido do zoom alterna a cada cena.
    const [de, para] = i % 2 === 0 ? [1.12, 1] : [1, 1.12];
    if (i > 0) tempos.push(`      tl.fromTo("${ehVideo ? `#video${i + 1}, ` : ''}#${id} .quadro", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, ${ini});`);
    if (!ehVideo) tempos.push(`      tl.fromTo("#${id} .foto", { scale: ${de} }, { scale: ${para}, duration: ${dur}, ease: "none" }, ${ini});`);
    tempos.push(`      tl.fromTo("#${id} .fio", { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power3.out" }, ${seg(ini + 0.35)});`);
    tempos.push(`      tl.fromTo("#${id} .frase", { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, ${seg(ini + 0.45)});`);
  });
  const iniFim = seg(fotos.length * segundos);
  cenas.push(`      <div id="fim" class="cena clip" data-start="${iniFim}" data-duration="${FIM}" data-track-index="${fotos.length % 2}" style="z-index:${fotos.length * 2 + 2}">
        <div class="quadro">
          <p class="frase">${escapar(chamada.trim())}</p>${assinatura ? `\n          <p class="assinatura">${escapar(assinatura.trim())}</p>` : ''}
        </div>
      </div>`);
  tempos.push(`      tl.fromTo("#fim .quadro", { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: "power4.out" }, ${iniFim});`);
  tempos.push(`      tl.fromTo("#fim .frase", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, ${seg(iniFim + 0.3)});`);
  if (assinatura) tempos.push(`      tl.fromTo("#fim .assinatura", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${seg(iniFim + 0.7)});`);
  const campos = { LARGURA: largura, ALTURA: altura, UNIDADE: Math.min(largura, altura) / 100, DURACAO: duracao, COR: cor, COR_SUAVE: corSuave, CENAS: cenas.join('\n'), TEMPOS: tempos.join('\n') };
  const html = modelo.replace(/\{\{([A-Z_]+)\}\}/g, (tudo, k) => (k in campos ? String(campos[k]) : tudo));
  return { html, duracao };
}

function rodar(args, cwd) {
  const bin = join(RAIZ, 'node_modules', '.bin', 'hyperframes');
  if (!existsSync(bin)) throw new Error('HyperFrames não instalado: rode "npm install" na raiz do estúdio');
  const r = spawnSync(bin, args, { cwd, encoding: 'utf8', env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' } });
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim(), erro: r.error };
}

export function montarPromo({ projeto, fotos, frases, chamada, assinatura, formato = '9:16', cor, corSuave, segundos, nome = 'promo', soMontar = false, raiz = RAIZ, executar = rodar }) {
  if (!FORMATOS.includes(formato)) throw new Error(`--formato deve ser um destes: ${FORMATOS.join(', ')}`);
  validarNome(nome, 'Nome do vídeo');
  const pecas = pastaPecas(raiz, projeto);
  const achadas = (fotos ?? []).map((f) => acharPeca(pecas, f));
  const { width: largura, height: altura } = dimensoes(formato, 1080);
  const base = `${nome}-${formato.replace(':', 'x')}`;
  const cenasDir = join(raiz, 'projetos', projeto, 'cenas'), saidaDir = join(raiz, 'projetos', projeto, 'saida');
  // A versão vale para a cena e para o vídeo: usa o maior número já existente nas duas pastas.
  const v = Math.max(proximaVersao(cenasDir, base), proximaVersao(saidaDir, base));
  const pasta = join(cenasDir, `${base}-v${v}.cena`);
  const nomes = achadas.map((p, i) => `foto${i + 1}${extname(p.nome).toLowerCase()}`);
  const { html, duracao } = montarHtml({ modelo: readFileSync(MODELO, 'utf8'), fotos: nomes, frases: frases ?? [], chamada, assinatura, largura, altura, cor, corSuave, segundos });
  mkdirSync(join(pasta, 'assets', 'fonts'), { recursive: true });
  achadas.forEach((p, i) => copyFileSync(p.caminho, join(pasta, 'assets', nomes[i])));
  copyFileSync(FONTE, join(pasta, 'assets', 'fonts', 'CreatoTitulo.ttf'));
  writeFileSync(join(pasta, 'index.html'), html, { flag: 'wx' });
  const cena = `projetos/${projeto}/cenas/${base}-v${v}.cena`;
  if (soMontar) return { cena, video: null, duracao };

  const checagem = executar(['check', '--json'], pasta);
  if (!checagem.ok) throw new Error(`A cena não passou na checagem do HyperFrames (${cena}):\n${checagem.saida.slice(-1500)}`);
  mkdirSync(saidaDir, { recursive: true });
  const video = `${base}-v${v}.mp4`, destino = join(saidaDir, video), temp = join(pasta, 'render.mp4');
  if (existsSync(destino)) throw new Error(`Já existe ${video}: nada foi sobrescrito`);
  const r = executar(['render', '-o', temp, '--quiet'], pasta);
  if (!r.ok || !existsSync(temp)) { rmSync(temp, { force: true }); throw new Error(`O render falhou (${cena}):\n${(r.saida || String(r.erro ?? '')).slice(-1500)}`); }
  renameSync(temp, destino);
  writeFileSync(join(saidaDir, `${base}-v${v}.json`), JSON.stringify({ arquivo: video, versao: v, cena, operacao: 'video-promo', formato, largura, altura, duracao, fotos: achadas.map((p) => p.nome), frases, chamada, custo: 0, quando: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
  return { cena, video: `projetos/${projeto}/saida/${video}`, duracao };
}

if (ehPrincipal(import.meta)) {
  try {
    const { pos, op } = lerArgs(process.argv.slice(2), ['so-montar']);
    const r = montarPromo({ projeto: pos[0], fotos: op.fotos?.split(',').map((s) => s.trim()), frases: op.frases?.split('|').map((s) => s.trim()), chamada: op.chamada, assinatura: op.assinatura,
      formato: op.formato, cor: op.cor, corSuave: op['cor-suave'], segundos: op.segundos ? Number(op.segundos) : undefined, nome: op.nome, soMontar: !!op['so-montar'] });
    console.log(`Cena: ${r.cena}`);
    console.log(r.video ? `Vídeo (${r.duracao} s): ${r.video}` : `Só montada (${r.duracao} s). Para ver: npx hyperframes preview dentro da pasta da cena.`);
  } catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
}
