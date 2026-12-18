// Provedores com adaptador pronto. A ordem de preferência fica em config/modelos.json (ordem_de_provedores).
import { criarKie } from './kie.mjs';
import { criarHiggsfield } from './higgsfield.mjs';

export const ADAPTADORES = { higgsfield: criarHiggsfield, kie: criarKie };
export const ROTULOS = { higgsfield: 'Higgsfield', kie: 'Kie' };

export function criarProvedor(nome, opcoes) {
  const criar = ADAPTADORES[nome];
  if (!criar) throw new Error(`Provedor sem adaptador: ${nome}. Disponíveis: ${Object.keys(ADAPTADORES).join(', ')}`);
  return criar(opcoes);
}
