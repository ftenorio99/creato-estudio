// Cria uma cópia em uma sessão protegida e separada, sem modificar o .blend de entrada.
const {spawn}=require('node:child_process');
const {readFileSync,existsSync}=require('node:fs');
const {resolve,join}=require('node:path');
const {createInterface}=require('node:readline');
const [modo,origem,destino]=process.argv.slice(2);
if(!['modelo','folha','animacao','abertura','preensao'].includes(modo)||!origem||!destino||existsSync(destino)){
  throw Error('Informe modelo, folha, animacao, abertura ou preensao, o arquivo de entrada e um destino novo.');
}
const bin=process.env.BLENDER_MCP||join(process.env.HOME,'.local/share/rust-blender-mcp/bin/rust-blender-mcp');
const b=spawn(bin,['--exec','guarded','--factory-startup','serve'],{stdio:['pipe','pipe','inherit']});
let id=0;
const pedidos=new Map();
createInterface({input:b.stdout}).on('line',linha=>{
  const r=JSON.parse(linha);
  pedidos.get(r.id)?.(r);
  pedidos.delete(r.id);
});
b.on('exit',()=>{if(pedidos.size)process.exitCode=1});
function rpc(method,params){
  return new Promise((ok,erro)=>{
    pedidos.set(++id,r=>r.error?erro(Error(r.error.message)):ok(r.result));
    b.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
}
async function call(name,args){
  const r=await rpc('tools/call',{name,arguments:args});
  const msg=r.content.map(c=>c.text).join(' ');
  if(r.isError)throw Error(msg);
  return msg;
}
async function executar(){
  await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'creato',version:'1'}});
  b.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  await call('session',{action:'launch',headless:true,file:resolve(origem)});
  await call('exec',{code:readFileSync(join(__dirname,modo+'.py'),'utf8')});
  console.log(await call('file',{action:'save_copy',path:resolve(destino),verify:true,compress:true,no_thumbnail:true}));
}
executar().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>b.stdin.end());
