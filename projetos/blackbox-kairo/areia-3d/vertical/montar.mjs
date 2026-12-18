// Composição 9:16. A sequência da câmera, as poses, os cartões e o som vêm do filme 16:9.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cena, fps, total } from '../cena.mjs';

const [base, ampliado, saida, amostra] = process.argv.slice(2);
const quadros = amostra ? amostra.split(',').map(Number) : Array.from({ length: total }, (_, i) => i);
mkdirSync(saida, { recursive: true });

function preparar() {
  const el = (id) => document.querySelector(id);
  const linha = window.__timelines.main;
  const movimento = gsap.timeline({ paused: true });
  const palco = { x: 540, piso: 1280, tamanho: 1.44 };
  const img = new Image();
  img.id = 'eevee';
  el('#kairo').replaceChildren(img);
  el('#iris').setAttribute('viewBox', '0 0 1080 1920');
  el('#root').dataset.width = 1080;
  el('#root').dataset.height = 1920;

  // Posições em pixels. O centro das solas é a origem do personagem em ambos os renders.
  movimento.set(palco, { tamanho: 1, piso: 1280 }, 4);
  movimento.to(palco, { x: 225, tamanho: 0.88, duration: 0.75, ease: 'power2.inOut' }, 6.92);
  movimento.to(palco, { x: 540, duration: 0.7, ease: 'power2.inOut' }, 12);
  movimento.to(palco, { piso: 1020, duration: 0.55, ease: 'power2.inOut' }, 12.2);
  movimento.to(palco, { tamanho: 1.24, duration: 0.55, ease: 'power2.inOut' }, 12.32);

  // Só os caminhos mudam. Os tempos de queda, encaixe e recolhimento vêm da cena aprovada.
  const soltos = [[104, 615], [486, 511], [96, 446], [506, 372], [82, 293]];
  const cartoes = caida.map(([id, , , , queda], i) => {
    const [x, y] = soltos[i];
    const p = { x, y: -240 };
    const encaixe = vagas[i][1];
    const destino = 676 + 120 * i;
    movimento.to(p, { y, duration: 0.42, ease: 'power2.in' }, queda);
    movimento.to(p, { y: y - 14, duration: 0.12, ease: 'power1.out', yoyo: true, repeat: 1 }, queda + 0.42);
    movimento.to(p, { x: 496, duration: 0.42, ease: 'power1.inOut' }, encaixe - 0.42);
    movimento.to(p, { y: y - 60, duration: 0.21, ease: 'power2.out' }, encaixe - 0.42);
    movimento.to(p, { y: destino, duration: 0.21, ease: 'power2.in' }, encaixe - 0.21);
    movimento.to(p, { x: 20, y: 975, duration: 0.4, ease: 'power2.in' }, 11.8 + (4 - i) * 0.03);
    return [el(id), p];
  });

  window.compor = async (t, src, largura) => {
    img.src = 'data:image/png;base64,' + src;
    await img.decode();
    if (img.naturalWidth !== largura || img.naturalHeight !== largura * 81 / 64) {
      throw Error('Dimensões inesperadas no render do Blender');
    }
    linha.time(t || 0.00001, false);
    movimento.time(t, false);
    const { x, piso, tamanho } = palco;
    el('#kairo').style.transform = 'translate(' + x + 'px,' + piso + 'px) scale(' + tamanho + ')';
    el('#chao').style.top = piso + 'px';
    el('#piso').style.top = piso + 2 + 'px';
    for (const [cartao, p] of cartoes) {
      // translate separado conserva o giro, a escala e a opacidade originais.
      const dx = p.x - gsap.getProperty(cartao, 'x');
      const dy = p.y - gsap.getProperty(cartao, 'y');
      cartao.style.translate = dx + 'px ' + dy + 'px';
    }
    const coluna = el('#coluna');
    const recolher = -gsap.getProperty(coluna, 'x') / 650;
    coluna.style.translate = 170 * recolher + 'px ' + 300 * recolher + 'px';
    const r = 496 + (iris.r - 330) * 0.88;
    el('#iris-p').setAttribute('d', 'M0 0H1080V1920H0Z M' + (540 - r) + ' 890a' + r + ' ' + r +
      ' 0 1 0 ' + (2*r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2*r) + ' 0Z');
  };
}

await cena(async (page) => {
  await page.setViewport({ width: 1080, height: 1920 });
  await page.addStyleTag({ content: `
    html,body,#root,#iris { width:1080px; height:1920px }
    #camera { transform-origin:540px 890px !important }
    #kairo { left:0; top:0; width:0; height:0; transform-origin:0 0 }
    #eevee { position:absolute; left:-320px; top:-760px; width:640px; height:810px }
    #piso,#chao { width:1080px }
    #piso { height:1100px }
    .cartao { width:432px; height:100px; gap:17px; padding:0 20px }
    .cartao .hora { font-size:38px; width:118px }
    #coluna { left:468px; top:600px; width:488px; height:682px }
    #coluna-cab { height:52px }
    #coluna-cab span { left:26px; top:20px }
    #final { left:0; top:1052px; width:1080px; text-align:center }
    #marca { font-size:184px }
    #fio-fim { margin:25px auto 0; width:740px; transform-origin:center !important }
    #slogan { margin:28px auto 0; width:570px; font-size:51px; line-height:1.2; text-wrap:balance; color:#565650 }
  ` });
  await page.evaluate(preparar);
  const cdp = await page.createCDPSession();
  for (const i of quadros) {
    const nome = String(i).padStart(4, '0') + '.png';
    const hd = i < 4 * fps || i >= 12 * fps;
    const png = readFileSync(join(hd ? ampliado : base, nome)).toString('base64');
    await page.evaluate((...args) => window.compor(...args), i / fps, png, hd ? 1280 : 640);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    writeFileSync(join(saida, nome), Buffer.from(data, 'base64'), { flag: 'wx' });
    if (i % fps === 0) console.log(i / fps, 's');
  }
});
