// Uma camada transparente do Eevee substitui o desenho no mesmo ponto da pilha de cartões.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { cena, fps, total } from '../cena.mjs';

const [origem, destino] = process.argv.slice(2);
mkdirSync(destino, {recursive:true});
await cena(async page=>{
  await page.evaluate(()=>{
    const grupo=document.querySelector('#kairo');
    grupo.firstElementChild.style.display='none';
    const img=document.createElement('img');
    img.id='eevee';
    // Câmera ortográfica de 1,62 m a 400 px/m. Solas sobre a linha em y=706.
    img.style.cssText='position:absolute;left:-16px;top:-152px;width:512px;height:648px';
    grupo.append(img);
  });
  await page.addStyleTag({content: `
    #final { left: 906px; top: 294px; width: 600px }
    #marca { font-size: 184px }
    #fio-fim { width: 490px; margin-top: 23px }
    #slogan { width: 490px; font-size: 46px; line-height: 1.22; text-wrap: balance; color: #565650; margin-top: 22px }
  `});
  const cdp=await page.createCDPSession();
  for(let i=0;i<total;i++){
    const nome=String(i).padStart(4,'0')+'.png';
    const png=readFileSync(join(origem,nome)).toString('base64');
    await page.evaluate(async (t,src)=>{
      const img=document.querySelector('#eevee');
      img.src='data:image/png;base64,'+src;
      await img.decode();
      if(img.naturalWidth!==640||img.naturalHeight!==810) throw Error('Tamanho inesperado do quadro');
      window.__timelines.main.time(t||.00001,false);
    },i/fps,png);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true});
    writeFileSync(join(destino,nome),Buffer.from(data,'base64'),{flag:'wx'});
    if(i%30===0)console.log(i/fps,'s');
  }
});
