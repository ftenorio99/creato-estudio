// Regras comuns das peças de um projeto: nomes seguros, versões que nunca se sobrescrevem e metadados ao lado do arquivo.
import { writeFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = process.env.CREATO_RAIZ || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEGURO = /^[a-z0-9][a-z0-9-]*$/;

export function validarNome(valor, rotulo) {
  if (!SEGURO.test(valor ?? '')) throw new Error(`${rotulo} inválido (use letras minúsculas, números e hífen)`);
  return valor;
}

export function pastaPecas(raiz, projeto) {
  const dir = join(raiz, 'projetos', validarNome(projeto, 'Nome de projeto'), 'pecas');
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function proximaVersao(dir, nome) {
  const re = new RegExp(`^${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-v(\\d+)\\.`);
  const usadas = existsSync(dir) ? readdirSync(dir).map((a) => re.exec(a)?.[1]).filter(Boolean).map(Number) : [];
  return Math.max(0, ...usadas) + 1;
}

// Localiza uma peça existente do projeto pelo nome do arquivo (sem sair da pasta de peças).
export function acharPeca(dir, arquivo) {
  const nome = basename(arquivo ?? '');
  if (!nome || nome !== arquivo?.replace(/^pecas\//, '')) throw new Error(`Peça inválida: informe só o nome do arquivo em pecas/ (recebi "${arquivo}")`);
  const caminho = join(dir, nome);
  if (!existsSync(caminho)) throw new Error(`Peça não encontrada: pecas/${nome}`);
  return { nome, caminho };
}

// Nome-base de uma peça sem a versão: "conceito-v3.jpeg" → "conceito".
export const baseDe = (arquivo) => basename(arquivo, extname(arquivo)).replace(/-v\d+$/, '');

// Grava uma peça nova (flag wx: falha em vez de sobrescrever) e o .json de metadados ao lado.
export function salvarPeca(dir, nome, ext, dados, meta, agora = new Date()) {
  validarNome(nome, 'Nome da peça');
  const v = proximaVersao(dir, nome);
  const arquivo = `${nome}-v${v}${ext.startsWith('.') ? ext : '.' + ext}`;
  writeFileSync(join(dir, arquivo), dados, { flag: 'wx' });
  writeFileSync(join(dir, `${nome}-v${v}.json`), JSON.stringify({ arquivo, versao: v, pai: null, ...meta, quando: agora.toISOString() }, null, 2) + '\n', { flag: 'wx' });
  return arquivo;
}

export const lerConfig = (raiz) => JSON.parse(readFileSync(join(raiz, 'config', 'modelos.json'), 'utf8'));

export function lerArgs(argv, booleanos = []) {
  const op = {}, pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) pos.push(argv[i]);
    else if (booleanos.includes(argv[i].slice(2))) op[argv[i].slice(2)] = true;
    else op[argv[i].slice(2)] = argv[++i];
  }
  return { pos, op };
}

export const ehPrincipal = (meta) => process.argv[1] === fileURLToPath(meta.url);
