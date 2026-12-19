// Empacota a montagem local sem som e confere os fluxos antes da entrega.
import {copyFileSync,constants,existsSync,writeFileSync} from 'node:fs';
import {join,resolve,basename} from 'node:path';
import {execFileSync as run} from 'node:child_process';
const [origem,formato,versao,pai='mascote-o-leite-mais-caro-16x9-v3.mp4',cena='opsonia-leite-anim-v2.blend']=process.argv.slice(2);
const horizontal=formato==='16x9';
if(!['16x9','9x16'].includes(formato)||!/^\d+$/.test(versao))throw Error('Informe pasta de quadros, formato e versão.');
const nome='mascote-o-leite-mais-caro-'+formato;
const dir=resolve('projetos/blackbox-opsonia/saida');
const arquivo=join(dir,nome+'-v'+versao+'.mp4');
const capa=join(dir,nome+'-capa-v'+versao+'.png');
const json=arq=>arq.replace(/\.[^.]+$/,'.json');
if([arquivo,capa,json(arquivo),json(capa)].some(existsSync))throw Error('Essa versão já existe.');
const meta=(arq,dados)=>writeFileSync(json(arq),JSON.stringify({
  arquivo:basename(arq),versao:Number(versao),custo:0,quando:new Date().toISOString(),...dados
},null,2)+'\n',{flag:'wx'});
for(let i=0;i<420;i++){
  if(!existsSync(join(origem,'q'+String(i).padStart(4,'0')+'.png')))throw Error('Falta o quadro '+i);
}
run('ffmpeg',['-v','error','-nostdin','-n','-framerate','30','-i',join(origem,'q%04d.png'),'-frames:v','420','-an',
  '-vf','scale=out_color_matrix=bt709,format=yuv420p,setsar=1','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
  '-c:v','libx264','-crf','14','-preset','medium','-threads','5','-movflags','+faststart',arquivo]);
const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',arquivo]));
const [v]=streams;
if(streams.length!==1||v.nb_frames!=='420'||v.r_frame_rate!=='30/1'||Number(v.duration)!==14||
   v.width!==(horizontal?1920:1080)||v.height!==(horizontal?1080:1920))throw Error('Confira os fluxos.');
run('ffmpeg',['-v','error','-xerror','-i',arquivo,'-f','null','-']);
meta(arquivo,{pai,cena,formato,
  filme:'mascote-o-leite-mais-caro',operacao:'Montagem do mascote 3D',cortes:[10],fim:10,duracao:14,fps:30,audio:false});
copyFileSync(join(origem,'q0114.png'),capa,constants.COPYFILE_EXCL);
meta(capa,{pai:basename(arquivo),quadro:114});
console.log(arquivo);
