const fs = require('node:fs'), sharp = require('sharp'), pp = require('puppeteer-core');
const grupos = [
  ['a','Ângulos','Frente|45°|Perfil 90°|135°|Costas|225°|Perfil 270°|315°|Topo|Base','Giro em passos de 45°'],
  ['e','Expressões','Neutro|Curioso|Surpreso|Contente|Orgulhoso|Preocupado|Cansado|Dormindo|Apertar os olhos|Olhar baixo','Rosto e direção do olhar'],
  ['p','Poses e movimento','Repouso|Mãos na cintura|Comemorar|Acenar|Apontar|Andar|Comprimir|Saltar|Girar|Pousar','Braços, passada e salto']
];
const fonte = (nome,arquivo,peso) => `@font-face {font-family:${nome};font-weight:${peso};src:url(data:font/ttf;base64,${fs.readFileSync('fontes/'+arquivo+'.ttf').toString('base64')})}`;
const css = fonte('Archivo','Archivo','100 900')+fonte('Mono','JetBrainsMono-Medium',500)+fonte('Mono','JetBrainsMono-Bold',700)+`
@page{size:2000px 1250px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{background:white;color:#121212;font:500 17px Mono;print-color-adjust:exact;-webkit-print-color-adjust:exact}
article{width:2000px;height:1250px;padding:0 56px;break-after:page;overflow:hidden}
article:last-child{break-after:auto}
header,footer,h2{display:flex;align-items:center;justify-content:space-between}
header{height:111px;border-bottom:3px solid;padding-top:8px}
h1{font:800 50px Archivo;letter-spacing:-1.6px}
header span,footer,h2,figcaption{text-transform:uppercase;letter-spacing:.045em}
header span{margin-top:16px;color:#585853}
h2{font-size:19px;color:#9f1239;height:53px}
h2 span{color:#62625d;font-size:15px;font-weight:500}
section{border-bottom:1px solid #c9c9c2}
.grid{display:grid;grid-template-columns:repeat(10,1fr);gap:10px}
figure{text-align:center;min-width:0}
.pic{background:#f4f4f1;border-radius:4px;display:flex;align-items:center;justify-content:center;height:257px;overflow:hidden}
.pic img{display:block;max-width:94%;object-fit:contain}
figcaption{font-size:15px;line-height:43px;height:43px;letter-spacing:.012em;color:#42423f}
footer{height:67px;font-size:15px;color:#62625d}
footer b{color:#9f1239}
.large .grid{grid-template-columns:repeat(5,1fr);gap:20px 14px}
.large .pic{height:422px}
.large figcaption{font-size:20px;line-height:59px;height:59px}
.large h2{height:85px;font-size:23px}
.large h2 span{font-size:18px}
.large footer{height:71px}
.large .face .pic{background:#fbdde2;align-items:flex-end}
.large .face img{width:100%;max-width:100%;height:auto}
`;
async function gerar(){
  fs.mkdirSync('recortes');
  const quadros = {};
  for (const [id,grupo,nomes] of grupos){
    for (const [i,legenda] of nomes.split('|').entries()){
      const chave=id+i;
      const {data,info}=await sharp('artes/'+chave+'.png').trim({threshold:1}).png().toBuffer({resolveWithObject:true});
      if(!info.width || info.height<400 || info.height>=959)throw Error(chave);
      const texto=legenda.normalize('NFD').replace(/[\u0300-\u036f°]/g,'').toLowerCase().replaceAll(' ','-');
      const path='recortes/'+id+(i+1).toString().padStart(2,'0')+'-'+texto+'-v1.png';
      fs.writeFileSync(path,data,{flag:'wx'});
      const mini=await sharp(data).resize({height:500,withoutEnlargement:true}).png().toBuffer();
      const grande=id==='e'?await sharp(data).extract({left:0,top:0,width:info.width,height:550}).png().toBuffer():data;
      quadros[chave]={mini,grande,legenda};
    }
  }
  const secao=([id,nome,nomes,nota],j,zoom)=>`<section class="${id==='e'?'face':''}"><h2>0${j+1} &nbsp; ${nome}<span>${nota}</span></h2><div class="grid">${nomes.split('|').map((_,i)=>{
    const q=quadros[id+i];
    const h=id==='a'&&i>=8?.71:id==='p'?[.91,.88,1,.94,.93,.92,.79,1,.98,.81][i]:1;
    const altura=zoom&&id==='e'?'auto':Math.round(h*(zoom?376:222))+'px';
    return `<figure><div class="pic"><img style="height:${altura}" alt="${q.legenda}" src="data:image/png;base64,${(zoom?q.grande:q.mini).toString('base64')}"></div><figcaption>${q.legenda}</figcaption></figure>`;
  }).join('')}</div></section>`;
  const folha=i=>`<article class="${i?'large':''}"><header><h1>kairo · mascote 3D</h1><span>Folha de modelo &nbsp; / &nbsp; V2 &nbsp; / &nbsp; 18.12.2026</span></header>${i?secao(grupos[i-1],i-1,true):grupos.map((g,j)=>secao(g,j,false)).join('')}<footer><span>${['Modelo padrão &nbsp; · &nbsp; 26 ossos &nbsp; · &nbsp; 18.000 grãos','Câmera ortográfica &nbsp; · &nbsp; Vista frontal em 0°','Cansado e dormindo combinam os controles faciais do modelo.','Andar usa a ação do modelo. As demais poses vêm de “Areia que escapa”.'][i]}</span><b>${i?'0'+(i+1)+' / 04':'kairo &nbsp; / &nbsp; 3D'}</b></footer></article>`;
  const browser=await pp.launch({executablePath:'/usr/bin/google-chrome'});
  try{
    const page=await browser.newPage();
    await page.setViewport({width:2000,height:1250,deviceScaleFactor:2.5});
    await page.setContent('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>kairo · mascote 3D</title><style>'+css+'</style><body>'+[0,1,2,3].map(folha).join('')+'</body></html>');
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));if([...document.querySelectorAll('figcaption')].some(e=>e.scrollHeight>e.offsetHeight))throw Error('Legenda quebrada')});
    await page.screenshot({path:'folha.png'});
    await page.pdf({path:'folha.pdf',printBackground:true,preferCSSPageSize:true});
  }finally{await browser.close()}
}
gerar().catch(e=>{console.error(e);process.exitCode=1});
