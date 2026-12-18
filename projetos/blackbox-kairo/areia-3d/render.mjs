import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { cena, total, fps, projeto } from './cena.mjs';

const [arquivo, pasta, selecao] = process.argv.slice(2);
const imagens = selecao
  ? selecao.split(',').map((t) => Math.round(Number(t) * fps))
  : Array.from({ length: total }, (_, i) => i);
const pacote = await build({
  entryPoints: [projeto + 'areia-3d/palco.js'],
  bundle: true,
  minify: true,
  write: false,
});
mkdirSync(pasta, { recursive: true });
await cena(async (page) => {
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200));
  });
  await page.addScriptTag({ content: pacote.outputFiles[0].text });
  await page.evaluate((bytes) => window.preparar(bytes), readFileSync(arquivo).toString('base64'));
  const cdp = await page.createCDPSession();
  for (const i of imagens) {
    await page.evaluate((t) => window.quadro(t), i / fps);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    writeFileSync(pasta + '/' + String(i).padStart(4, '0') + '.png', Buffer.from(data, 'base64'), {
      flag: 'wx',
    });
    if (i % 30 === 0) console.log(i / fps, 's');
  }
});
