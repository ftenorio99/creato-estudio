// O filme aprovado é a fonte única de tempos, cores, tipografia e atuação.
import { carregarFilme } from '../../../ferramentas/filme.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

export const fps = 30;
export const projeto = fileURLToPath(new URL('../', import.meta.url));
export const filme = carregarFilme({
  cliente: 'blackbox-inovacao',
  projeto: 'kairo',
  filme: 'areia-que-escapa',
});
export const total = filme.meta.duracao * fps;

export async function cena(usar) {
  const browser = await puppeteer.launch({
    executablePath: process.env.HYPERFRAMES_BROWSER_PATH || '/usr/bin/google-chrome',
    args: process.env.KAIRO_CPU ? ['--enable-unsafe-swiftshader'] : ['--enable-gpu', '--use-angle=gl'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    // Serve só os bytes locais que a composição referencia.
    const local = new Map(filme.copias.map((c) => ['assets/' + c.para, c.de]));
    local.set(
      'gsap.min.js',
      projeto + '../../node_modules/hyperframes/dist/vendor/npm/gsap@3.15.0/dist/gsap.min.js',
    );
    let html = filme.html.replace(/https:[^"]+gsap.min.js/, 'gsap.min.js');
    for (const [nome, arquivo] of local) {
      const tipo = nome.endsWith('.js') ? 'text/javascript' : 'font/ttf';
      html = html.replaceAll(
        '"' + nome + '"',
        '"data:' + tipo + ';base64,' + readFileSync(arquivo).toString('base64') + '"',
      );
    }
    // Carimba o peso contínuo de cada expressão nos próprios tweens de Mascote.mudar.
    html = html.replace(
      'const tl = gsap.timeline',
      `
      for (const [nome,v] of Object.entries(Mascote.EXPRESSOES)) {
        for (const k of Object.keys(Mascote.EXPRESSOES)) v["exp_"+k]=Number(k===nome);
      }
      const tl = gsap.timeline`,
    );
    await page.setContent(html);
    await page.evaluate(async () => {
      await document.fonts.ready;
      tl.time(0, false);
    });
    if (erros.length) throw Error(erros.join('\n'));
    await usar(page);
    if (erros.length) throw Error(erros.join('\n'));
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await cena(async (page) => {
    const poses = await page.evaluate(
      ({ fps, total }) => {
        const quadros = [];
        for (let i = 0; i <= total; i++) {
          tl.time(i / fps, false);
          const { _gsap, ...valores } = m.v;
          quadros.push(valores);
        }
        return quadros;
      },
      { fps, total },
    );
    writeFileSync(process.argv[2], JSON.stringify({ fps, poses }), { flag: 'wx' });
  });
}
