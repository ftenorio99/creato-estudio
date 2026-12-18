import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { projeto } from './cena.mjs';
const script = await build({
  entryPoints: [projeto + 'areia-3d/inspecionar.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
});
const bytes = (arquivo) => readFileSync(arquivo).toString('base64');
const fontes = ['Archivo', 'JetBrainsMono-Medium']
  .map(
    (f, i) =>
      `@font-face{font-family:${i ? 'Mono' : 'Archivo'};src:url(data:font/ttf;base64,${bytes(projeto + '../../clientes/blackbox-inovacao/fontes/' + f + '.ttf')})}`,
  )
  .join('');
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>kairo · Areia que escapa</title>
<style>
${fontes}
*{box-sizing:border-box}body{font:14px Mono,monospace;color:#121212;background:white;display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100dvh;margin:0}
header,footer{padding:18px 4%}header,section,nav,label{display:flex;align-items:center;gap:12px}
header{border-bottom:2px solid;justify-content:space-between}h1{margin:0;font:800 30px Archivo,sans-serif;letter-spacing:-1px}
button{font:inherit;background:white;color:#121212;border:1px solid #c9c9c2;border-radius:4px;padding:9px 14px;cursor:pointer}
button:hover,button:focus-visible{background:#fbdde2;border-color:#9f1239}
input{accent-color:#9f1239;cursor:pointer}
#play{color:white;background:#9f1239;min-width:120px}
canvas{cursor:grab;width:100%;height:100%;min-height:0}canvas:active{cursor:grabbing}
footer{border-top:1px solid #c9c9c2}nav{justify-content:center;flex-wrap:wrap;margin-bottom:16px}
#tempo{flex:1;min-width:0}output{color:#9f1239}label{gap:6px}
@media(max-width:760px){body{font-size:12px}h1{font-size:23px}header{flex-direction:column}button{padding:7px 9px}#play{min-width:96px}nav,section{gap:6px}}
</style>
<header><h1>kairo · Areia que escapa</h1>
<section><label><input type="checkbox" id="rig">Esqueleto</label><button id="frente">Vista frontal</button></section></header>
<canvas id="tela" aria-label="Arraste para girar o mascote 3D"></canvas>
<footer>
<nav aria-label="Poses">
<button data-f="27">Espreguiçar</button><button data-f="102">Susto</button><button data-f="162">Preocupação</button><button data-f="225">Apontar</button><button data-f="341">Orgulho</button><button data-f="372">Giro</button><button data-f="420">Aceno</button>
</nav>
<section><button id="play">Reproduzir</button><input id="tempo" aria-label="Quadro" type="range" min="0" max="449" value="0"><output id="contador"></output></section>
</footer>
<!-- ${readFileSync(projeto + '../../node_modules/three/LICENSE', 'utf8')} -->
<script>window.modelo="${bytes(process.argv[2])}"</script>
<script type="module">${script.outputFiles[0].text}</script></html>`;
writeFileSync(process.argv[3], html, { flag: 'wx' });
