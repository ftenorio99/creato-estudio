// Composição da cena aprovada com os quadros sem compressão do Eevee.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import puppeteer from 'puppeteer-core';
const [dir,saida,formato,amostra]=process.argv.slice(2);
const vertical=formato==='9x16';
const ids=amostra?amostra.split(',').map(Number):Array.from({length:420},(_,i)=>i);
const base=resolve('clientes/blackbox-inovacao');
const embed=(arquivo,tipo)=>'data:'+tipo+';base64,'+readFileSync(arquivo).toString('base64');
let html=readFileSync(join(base,'projetos/opsonia/filmes/mascote-o-leite-mais-caro/index.html'),'utf8')
  .replace(/<video .*?<\/video>/,'<canvas id="mascote"></canvas>')
  .replace(/https:[^"]+gsap.min.js/,embed('node_modules/hyperframes/dist/vendor/npm/gsap@3.15.0/dist/gsap.min.js','text/javascript'));
for(const nome of ['Archivo','JetBrainsMono-Medium','JetBrainsMono-Bold']){
  html=html.replaceAll('assets/fonts/'+nome+'.ttf',embed(join(base,'fontes',nome+'.ttf'),'font/ttf'));
}
const css=`
.vista {border-radius:8px;box-shadow:none;z-index:1}
#final {z-index:2}
#slogan {font-size:52px}
#historico .n,#etiqueta .n {font-size:37px}
.rot,.li .r,#historico .meses{font-size:23px}
.li .n{font-size:29px}
#etiqueta .antes{font-size:26px}
#etiqueta,#historico,#lista {left:1180px}
#lista{top:200px}
#historico{top:230px}
#preco{font-size:75px}
#selo{font-size:35px}
`;
const retrato=`
html,body,#root,#mascote {width:1080px;height:1920px}
#root .vista{left:105px;width:870px;padding:27px 36px 30px}
#etiqueta {top:315px}
#historico {top:215px}
#lista {top:189px}
#etiqueta .n,#historico .n {font-size:45px}
#etiqueta .antes,.rot,#historico .meses {font-size:28px}
#etiqueta .linha{margin-top:15px}
#preco {font-size:94px}
#selo {font-size:42px}
#historico svg{width:100%;height:158px;margin:14px 0 0}
#historico .meses {margin-top:4px}
#estat{margin-top:15px}
#estat .valor{font-size:38px}
#lista .rot{margin-top:4px}
#lista h2 {font-size:43px}
.li{height:86px;gap:20px}
.li .n,.li .valor{font-size:34px}
.li .r{font-size:25px;margin-top:1px}
#total{margin-top:12px}
#total .valor{font-size:43px}
#simbolo{width:314px;height:314px}
#marca{font-size:182px}
#fio-fim{width:723px}
#slogan{font-size:62px;max-width:750px;text-align:center;text-wrap:balance;line-height:1.16}
`;
function palco(vertical){
  const canvas=document.querySelector('#mascote');
  const ctx=canvas.getContext('2d',{alpha:false});
  canvas.width=vertical?1080:1920;
  canvas.height=vertical?1920:1080;
  const foto=new Image();
  // Recolher o cartão antes de desenhar a alça oficial no retrato.
  if(vertical) document.querySelector('#lista').style.transformOrigin='50% 50%';
  const suavizar=(i,a,b)=>{const k=Math.min(1,Math.max(0,(i-a)/(b-a)));return k*k*(3-2*k)};
  if(vertical)document.querySelector('#historico svg').setAttribute('preserveAspectRatio','none');
  window.compor=async(i,src)=>{
    if(src){
      foto.src=src;
      await foto.decode();
      if(foto.naturalWidth!==1920)throw Error('Render com dimensões incorretas');
    }
    if(i<330){
      if(!vertical)ctx.drawImage(foto,0,0);
      else{
        const caminhar=suavizar(i,0,59), pegar=suavizar(i,71,106);
        const perto=suavizar(i,116,180), levantar=suavizar(i,73,100);
        const escala=1.20-.39*suavizar(i,8,61)+.18*pegar-.085*perto;
        const centro=450+603*caminhar-215*pegar-289*perto+136*suavizar(i,294,319);
        const x=Math.min(0,Math.max(1080-Math.round(1920*escala),Math.round(540-centro*escala)));
        const y=Math.round(307+228*caminhar+131*levantar+137*perto);
        const w=Math.round(1920*escala),h=Math.round(1080*escala);
        // Continuação da estante acima do plano. O piso conserva a cor de cada coluna.
        ctx.fillStyle='#0f1215';ctx.fillRect(0,0,1080,1920);
        const passo=125*escala;
        for(let linha=0;linha<5;linha++){
          const prateleira=y-18-linha*258*escala;
          for(let j=-1;j<21;j++){
            const pos=j*passo+x*.73+.05*passo;
            const altura=passo*(1.08+.14*((j*3+linha+4)%4));
            ctx.fillStyle=['#181c20','#1c2025','#161b20','#20262c'][(j+linha+4)%4];
            ctx.fillRect(pos,prateleira-altura,passo*.82,altura);
          }
          ctx.fillStyle='#292e34';ctx.fillRect(0,prateleira,1080,18);
        }
        ctx.drawImage(foto,x,y,w,h);
        ctx.drawImage(foto,0,1079,1920,1,x,y+h,w,1920-y-h);
      }
    }
    window.__timelines.main.time(i/30||.00001,false);
    if (vertical && i>303) document.querySelector('#lista').style.opacity=1-suavizar(i,303,314);
  };
}
mkdirSync(saida,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.HYPERFRAMES_BROWSER_PATH||'/usr/bin/google-chrome',args:['--disable-gpu','--disable-background-networking']});
try{
  const page=await browser.newPage();
  await page.setViewport(vertical?{width:1080,height:1920}:{width:1920,height:1080});
  await page.setContent(html);
  await page.addStyleTag({content:css+(vertical?retrato:'')});
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(palco,vertical);
  const cdp=await page.createCDPSession();
  for(const i of ids){
    let nome='q'+String(i).padStart(4,'0')+'.png';
    const dest=join(saida,nome);
    if(existsSync(dest))continue;
    let arquivo=join(dir,nome);
    // Use somente os quadros da tomada atual.
    if(i<330&&!existsSync(arquivo))throw Error('Quadro ausente '+nome);
    await page.evaluate((i,src)=>window.compor(i,src),i,i<330?embed(arquivo,'image/png'):null);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true});
    writeFileSync(dest,Buffer.from(data,'base64'),{flag:'wx'});
    if(i%30===0)console.log(i);
  }
}finally{await browser.close()}
