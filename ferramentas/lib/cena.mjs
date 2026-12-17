// Parte comum dos vídeos por código: cria a pasta da cena, checa e renderiza com o HyperFrames e guarda o MP4 em saida/, sem sobrescrever nada.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, copyFileSync, existsSync, renameSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ, validarNome, proximaVersao } from './pecas.mjs';

const FONTE = join(dirname(fileURLToPath(import.meta.url)), '..', 'fontes', 'CreatoTitulo.ttf');
export const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const seg = (n) => Number(n.toFixed(3));
export const preencher = (modelo, campos) => modelo.replace(/\{\{([A-Z_]+)\}\}/g, (tudo, k) => (k in campos ? String(campos[k]) : tudo));

export function rodarHyperframes(args, cwd) {
  const bin = join(RAIZ, 'node_modules', '.bin', 'hyperframes');
  if (!existsSync(bin)) throw new Error('HyperFrames não instalado: rode "npm install" na raiz do estúdio');
  const r = spawnSync(bin, args, { cwd, encoding: 'utf8', env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' } });
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim(), erro: r.error };
}

// copias: [{ de: caminho absoluto (ou dados: Buffer), para: nome dentro de assets/ }]. bibliotecas: o mesmo, dentro de lib/ (código que a cena importa).
// meta: o que vai no .json ao lado do vídeo.
export function produzirCena({ raiz = RAIZ, projeto, base, html, duracao, copias = [], bibliotecas = [], meta = {}, soMontar = false, executar = rodarHyperframes }) {
  validarNome(projeto, 'Nome de projeto');
  const cenasDir = join(raiz, 'projetos', projeto, 'cenas'), saidaDir = join(raiz, 'projetos', projeto, 'saida');
  // A versão vale para a cena e para o vídeo: usa o maior número já existente nas duas pastas.
  const v = Math.max(proximaVersao(cenasDir, base), proximaVersao(saidaDir, base));
  const pasta = join(cenasDir, `${base}-v${v}.cena`);
  mkdirSync(join(pasta, 'assets', 'fonts'), { recursive: true });
  for (const c of copias) c.dados ? writeFileSync(join(pasta, 'assets', c.para), c.dados, { flag: 'wx' }) : copyFileSync(c.de, join(pasta, 'assets', c.para));
  if (bibliotecas.length) mkdirSync(join(pasta, 'lib'), { recursive: true });
  for (const b of bibliotecas) copyFileSync(b.de, join(pasta, 'lib', b.para));
  copyFileSync(FONTE, join(pasta, 'assets', 'fonts', 'CreatoTitulo.ttf'));
  writeFileSync(join(pasta, 'index.html'), html, { flag: 'wx' });
  const cena = `projetos/${projeto}/cenas/${base}-v${v}.cena`;
  if (soMontar) return { cena, video: null, duracao };

  const checagem = executar(['check', '--json'], pasta);
  if (!checagem.ok) throw new Error(`A cena não passou na checagem do HyperFrames (${cena}):\n${checagem.saida.slice(-1500)}`);
  mkdirSync(saidaDir, { recursive: true });
  const video = `${base}-v${v}.mp4`, destino = join(saidaDir, video), temp = join(pasta, 'render.mp4');
  if (existsSync(destino)) throw new Error(`Já existe ${video}: nada foi sobrescrito`);
  const r = executar(['render', '-o', temp, '--quiet'], pasta);
  if (!r.ok || !existsSync(temp)) { rmSync(temp, { force: true }); throw new Error(`O render falhou (${cena}):\n${(r.saida || String(r.erro ?? '')).slice(-1500)}`); }
  renameSync(temp, destino);
  writeFileSync(join(saidaDir, `${base}-v${v}.json`), JSON.stringify({ arquivo: video, versao: v, cena, ...meta, duracao, custo: 0, quando: new Date().toISOString() }, null, 2) + '\n', { flag: 'wx' });
  return { cena, video: `projetos/${projeto}/saida/${video}`, duracao };
}
