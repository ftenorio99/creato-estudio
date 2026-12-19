const fs = require('node:fs'), sharp = require('sharp'), pp = require('puppeteer-core');
const grupos = [
  ['a','Ângulos','Frente|45°|Perfil 90°|135°|Costas|225°|Perfil 270°|315°|Topo|Base','Giro em passos de 45°'],
  ['e','Expressões','Neutro|Curioso|Surpreso|Contente|Orgulhoso|Preocupado|Cansado|Dormindo|Atento|Aliviado','Rosto e alça'],
  ['p','Poses e movimento','Repouso|Mãos na cintura|Comemorar|Acenar|Apontar|Segurar|Com compras|Comprimir|Saltar|Andar','Braços, compras e movimento']
];
const fonte = (nome,arquivo,peso) => `@font-face {font-family:${nome};font-weight:${peso};src:url(data:font/ttf;base64,${fs.readFileSync('fontes/'+arquivo+'.ttf').toString('base64')})}`;
const css = fonte('Archivo','Archivo','100 900')+fonte('Mono','JetBrainsMono-Medium',500)+fonte('Mono','JetBrainsMono-Bold',700)+`
@page{size:2000px 1250px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#171b1f;color:#f3f5f8;font:500 17px Mono;print-color-adjust:exact;-webkit-print-color-adjust:exact}
article{width:2000px;height:1250px;padding:0 56px;break-after:page;overflow:hidden}
article:last-child{break-after:auto}
header,footer,h2{display:flex;align-items:center;justify-content:space-between}
header{height:111px;border-bottom:2px solid #292e34;padding-top:8px}
h1{font:800 50px Archivo;letter-spacing:-1.6px}
header span,footer,h2,figcaption{text-transform:uppercase;letter-spacing:.045em}
header span{margin-top:16px;color:#989fa7}
h2{font-size:19px;color:#7da7ee;height:53px}
h2 span{color:#989fa7;font-size:15px;font-weight:500}
section{border-bottom:1px solid #292e34}
.grid{display:grid;grid-template-columns:repeat(10,1fr);gap:10px}
figure{text-align:center;min-width:0}
.pic{background:#0f1215;border-radius:4px;display:flex;align-items:center;justify-content:center;height:257px;overflow:hidden}
.pic img{display:block;max-width:94%;object-fit:contain}
figcaption{font-size:15px;line-height:43px;height:43px;letter-spacing:.012em;color:#d6e6fb}
footer{height:67px;font-size:15px;color:#989fa7}
footer b{color:#7da7ee}
.large .grid{grid-template-columns:repeat(5,1fr);gap:20px 14px}
.large .pic{height:422px}
.large figcaption{font-size:20px;line-height:59px;height:59px}
.large h2{height:85px;font-size:23px}
.large h2 span{font-size:18px}
.large footer{height:71px}
.large .face .pic{background:#10161d;align-items:center}
.large .face img{width:100%;max-width:100%;height:100%!important;object-fit:cover}
`;
async function gerar(){
  fs.mkdirSync('recortes');
  const quadros = {};
  for (const [id,grupo,nomes] of grupos){
    for (const [i,legenda] of nomes.split('|').entries()){
      const chave=id+i;
      const {data,info}=await sharp('artes/p'+String('aep'.indexOf(id)*10+i).padStart(4,'0')+'.png').trim({threshold:1}).png().toBuffer({resolveWithObject:true});
      if(!info.width || info.height<100 || info.height>=959)throw Error(chave);
      const texto=legenda.normalize('NFD').replace(/[\u0300-\u036f°]/g,'').toLowerCase().replaceAll(' ','-');
      const path='recortes/'+id+(i+1).toString().padStart(2,'0')+'-'+texto+'-v1.png';
      fs.writeFileSync(path,data,{flag:'wx'});
      const mini=await sharp(data).resize({height:500,withoutEnlargement:true}).png().toBuffer();
      const grande=id==='e'?await sharp(data).extract({left:Math.round(info.width/2)-167,top:info.height-349,width:334,height:330}).png().toBuffer():data;
      quadros[chave]={mini,grande,legenda};
    }
  }
  const secao=([id,nome,nomes,nota],j,zoom)=>`<section class="${id==='e'?'face':''}"><h2>0${j+1} &nbsp; ${nome}<span>${nota}</span></h2><div class="grid">${nomes.split('|').map((_,i)=>{
    const q=quadros[id+i];
    const h=id==='a'&&i>=8?.43:id==='p'?[.9,.9,.91,.9,.88,.89,.90,.77,1,.92][i]:.9;
    const altura=zoom&&id==='e'?'auto':Math.round(h*(zoom?376:222))+'px';
    return `<figure><div class="pic"><img style="height:${altura}" alt="${q.legenda}" src="data:image/png;base64,${(zoom?q.grande:q.mini).toString('base64')}"></div><figcaption>${q.legenda}</figcaption></figure>`;
  }).join('')}</div></section>`;
  const folha=i=>`<article class="${i?'large':''}"><header><h1>opsonia · mascote 3D</h1><span>Folha de modelo &nbsp; / &nbsp; V6 &nbsp; / &nbsp; 19.12.2026</span></header>${i?secao(grupos[i-1],i-1,true):grupos.map((g,j)=>secao(g,j,false)).join('')}<footer><span>${['Modelo padrão &nbsp; · &nbsp; 19 ossos &nbsp; · &nbsp; 20 ações','Câmera ortográfica &nbsp; · &nbsp; Vista frontal em 0°','A alça acompanha as expressões da cesta.','Leite, maçã e pão podem aparecer separadamente.'][i]}</span><b>${i?'0'+(i+1)+' / 04':'opsonia &nbsp; / &nbsp; 3D'}</b></footer></article>`;
  const browser=await pp.launch({args:['--disable-gpu'],executablePath:'/usr/bin/google-chrome'});
  try{
    const page=await browser.newPage();
    await page.setViewport({width:2000,height:1250,deviceScaleFactor:2.5});
    await page.setContent('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>opsonia · mascote 3D</title><style>'+css+'</style><body>'+[0,1,2,3].map(folha).join('')+'</body></html>');
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));if([...document.querySelectorAll('figcaption')].some(e=>e.scrollHeight>e.offsetHeight))throw Error('Legenda quebrada')});
    await page.screenshot({path:'folha.png'});
    await sharp('folha.png').resize(1600).jpeg({quality:95}).toFile('previa.jpg');
    await page.pdf({path:'folha.pdf',printBackground:true,preferCSSPageSize:true});
  }finally{await browser.close()}
}
gerar().catch(e=>{console.error(e);process.exitCode=1});
