// Mascote do kairo: a ampulheta do símbolo oficial (marca/simbolo.svg, ampliado 10x) com rosto, braços e pés.
// Desenho plano em SVG. Virar é deslizar o rosto pelo bulbo (a ampulheta é igual de todos os lados), nunca 3D.
// Também: `fluxo` (grossura do fio de areia) e `pilha` (areia embaixo, 0 a 1) para o tempo correr na história.
// Uso numa cena: <div id="kairo"></div> + <script src="mascote.js"></script>; depois
//   const m = Mascote.criar(document.getElementById('kairo'));
//   m.pose({ expressao: 'contente', giro: 0, bracos: 'baixo' });           // estado parado (quadro 0)
//   Mascote.mudar(tl, m, 1.2, { expressao: 'surpreso' });                   // muda com antecipação e assentamento
(function () {
  const COR = { corpo: '#F08A9F', escuro: '#9F1239', suave: '#FBDDE2', claro: '#FFFFFF' };
  const NS = 'http://www.w3.org/2000/svg';

  // Expressões: pálpebras (0 aberta, 1 fechada), tamanho do olho, sobrancelhas (graus; + = ponta de dentro para baixo),
  // boca (arco de cima e de baixo em px: + = curva para baixo) e olhar (deslocamento das pupilas).
  const EXPRESSOES = {
    neutro:     { sup: 0.15, inf: 0,    olho: 1,    sob: 0,   sobY: 0,  cima: 1,  baixo: 6,  largura: 20, olharX: 0,  olharY: 0 },
    curioso:    { sup: 0,    inf: 0,    olho: 1.1,  sob: -14, sobY: -3, cima: 0,  baixo: 3,  largura: 10, olharX: 3,  olharY: -2 },
    surpreso:   { sup: 0,    inf: 0,    olho: 1.3,  sob: -10, sobY: -7, cima: -7, baixo: 9,  largura: 12, olharX: 0,  olharY: 0 },
    contente:   { sup: 0.1,  inf: 0.45, olho: 1,    sob: -6,  sobY: -2, cima: 4,  baixo: 14, largura: 26, olharX: 0,  olharY: 0 },
    orgulhoso:  { sup: 0.5,  inf: 0.3,  olho: 1,    sob: 10,  sobY: 1,  cima: 3,  baixo: 9,  largura: 24, olharX: 0,  olharY: -1 },
    preocupado: { sup: 0.2,  inf: 0,    olho: 1,    sob: -22, sobY: -2, cima: -3, baixo: -1, largura: 16, olharX: -2, olharY: 1 },
    cansado:    { sup: 0.6,  inf: 0.1,  olho: 0.95, sob: -8,  sobY: 2,  cima: 0,  baixo: -2, largura: 16, olharX: 0,  olharY: 2 },
    dormindo:   { sup: 1,    inf: 0,    olho: 1,    sob: 0,   sobY: 3,  cima: 1,  baixo: 2,  largura: 10, olharX: 0,  olharY: 0 },
  };
  // Braços: ângulo (graus, 0 = para o lado, + = para baixo) e dobra do antebraço, por lado.
  const BRACOS = {
    baixo:    { e: 60,  d: 60,  de: 10,  dd: 10 },
    cintura:  { e: 40,  d: 40,  de: 110, dd: 110 },
    alto:     { e: -35, d: -35, de: -25, dd: -25 },
    tchau:    { e: 60,  d: -15, de: 10,  dd: -75 },
    apontar:  { e: 60,  d: -5,  de: 10,  dd: 0 },
  };

  const el = (nome, atrs, pai) => { const e = document.createElementNS(NS, nome); for (const k in atrs) e.setAttribute(k, atrs[k]); if (pai) pai.appendChild(e); return e; };
  const boca = (p) => { const w = p.largura / 2; return `M${-w} 0 Q0 ${p.cima} ${w} 0 Q0 ${p.baixo} ${-w} 0 Z`; };

  function criar(alvo, { id = 'm' } = {}) {
    const svg = el('svg', { viewBox: '0 0 240 250', width: '100%', height: '100%', overflow: 'visible' });
    const defs = el('defs', {}, svg);
    const corpo = el('g', { id: `${id}-corpo` }, svg); // tudo que pula, comprime e estica (origem no pé)
    const pes = el('g', { id: `${id}-pes` }, corpo);
    const peE = el('rect', { x: 78, y: 214, width: 30, height: 14, rx: 7, fill: COR.escuro }, pes);
    const peD = el('rect', { x: 132, y: 214, width: 30, height: 14, rx: 7, fill: COR.escuro }, pes);
    const braco = (lado) => {
      const g = el('g', { id: `${id}-braco-${lado}` }, corpo);
      const sup = el('path', { d: 'M0 0 L26 0', stroke: COR.escuro, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' }, g);
      const ante = el('g', {}, g);
      el('path', { d: 'M0 0 L22 0', stroke: COR.escuro, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' }, ante);
      el('circle', { cx: 24, cy: 0, r: 6.5, fill: COR.escuro }, ante);
      return { g, ante };
    };
    const bE = braco('e'), bD = braco('d');
    el('path', { d: 'M120 120 Q175 145 175 178 H65 Q65 145 120 120 Z', fill: COR.corpo, opacity: 0.45 }, corpo);
    const areia = el('path', { id: `${id}-areia`, d: 'M86 178 Q94 154 120 146 Q146 154 154 178 Z', fill: COR.escuro }, corpo);
    const fio = el('rect', { id: `${id}-fio`, x: 118.5, y: 118, width: 3, height: 30, fill: COR.escuro, opacity: 0.8 }, corpo);
    el('path', { d: 'M65 62 H175 Q175 95 120 120 Q65 95 65 62 Z', fill: COR.corpo }, corpo);
    el('rect', { x: 50, y: 28, width: 140, height: 24, rx: 12, fill: COR.escuro }, corpo);
    el('rect', { x: 50, y: 188, width: 140, height: 24, rx: 12, fill: COR.escuro }, corpo);
    // Rosto: desliza no bulbo de cima para virar.
    el('clipPath', { id: `${id}-bulbo` }, defs).appendChild(el('path', { d: 'M65 62 H175 Q175 95 120 120 Q65 95 65 62 Z' }));
    const rostoClip = el('g', { 'clip-path': `url(#${id}-bulbo)` }, corpo);
    const rosto = el('g', { id: `${id}-rosto` }, rostoClip);
    const olho = (lado, x) => {
      const g = el('g', { id: `${id}-olho-${lado}`, transform: `translate(${x} 88)` }, rosto);
      el('clipPath', { id: `${id}-clip-${lado}` }, defs).appendChild(el('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 10 }));
      const dentro = el('g', { 'clip-path': `url(#${id}-clip-${lado})` }, g);
      const bola = el('g', {}, dentro);
      el('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 10, fill: COR.escuro }, bola);
      el('circle', { cx: -2.5, cy: -4, r: 2.6, fill: COR.claro }, bola);
      const sup = el('rect', { x: -9, y: -11, width: 18, height: 22, fill: COR.corpo }, dentro);
      const inf = el('rect', { x: -9, y: -11, width: 18, height: 22, fill: COR.corpo }, dentro);
      const cilio = el('path', { d: 'M-8 1 Q0 7 8 1', stroke: COR.escuro, 'stroke-width': 3.5, 'stroke-linecap': 'round', fill: 'none', opacity: 0 }, g);
      const sob = el('path', { d: 'M-8 0 L8 0', stroke: COR.escuro, 'stroke-width': 4, 'stroke-linecap': 'round', transform: 'translate(0 -16)' }, g);
      return { g, bola, sup, inf, sob, cilio, x };
    };
    const oE = olho('e', 104), oD = olho('d', 136);
    const bocaG = el('g', { transform: 'translate(120 106)' }, rosto);
    const bocaP = el('path', { d: boca(EXPRESSOES.neutro), fill: COR.escuro }, bocaG);
    alvo.appendChild(svg);

    const estado = { expressao: 'neutro', giro: 0, bracos: 'baixo', piscar: 0 };
    // Valores numéricos que o GSAP anima; `aplicar` desenha a partir deles (um quadro é função só desses números).
    const v = { ...EXPRESSOES.neutro, giro: 0, piscar: 0, ...pesosBraco(BRACOS.baixo), pulo: 0, estica: 0, fluxo: 1, pilha: 1 };
    function pesosBraco(b) { return { be: b.e, bd: b.d, dbe: b.de, dbd: b.dd }; }
    function aplicar() {
      const g = Math.max(-2, Math.min(2, v.giro)), a = Math.min(1, Math.abs(g)); // além de 1: de costas
      rosto.setAttribute('transform', `translate(${(34 * g).toFixed(2)} 0)`);
      for (const [o, longe] of [[oE, g > 0], [oD, g < 0]]) {
        const sx = longe ? Math.max(0, 1 - 1.1 * a) : 1 - 0.15 * a;
        const s = v.olho;
        o.g.setAttribute('transform', `translate(${o.x} 88) scale(${(sx * s).toFixed(3)} ${s.toFixed(3)})`);
        o.bola.setAttribute('transform', `translate(${v.olharX} ${v.olharY})`);
        const fecha = Math.min(1, v.sup + v.piscar);
        o.sup.setAttribute('y', (-11 - 22 + 21 * fecha).toFixed(2));
        o.cilio.setAttribute('opacity', fecha > 0.85 ? 1 : 0);
        o.inf.setAttribute('y', (10.5 - 20 * v.inf * (1 - v.piscar)).toFixed(2));
        const lado = o === oE ? 1 : -1;
        o.sob.setAttribute('transform', `translate(0 ${-15 + v.sobY}) rotate(${(lado * v.sob).toFixed(2)})`);
      }
      bocaG.setAttribute('transform', `translate(120 106) scale(${(1 - 0.35 * a).toFixed(3)} 1)`);
      bocaP.setAttribute('d', boca(v));
      // Braços saem dos ombros do bulbo de cima; atrás do corpo quando virado para o lado.
      bE.g.setAttribute('transform', `translate(${74 + 10 * Math.max(-1, Math.min(1, g))} 100) rotate(${180 - v.be})`);
      bD.g.setAttribute('transform', `translate(${166 + 10 * Math.max(-1, Math.min(1, g))} 100) rotate(${v.bd})`);
      bE.ante.setAttribute('transform', `translate(26 0) rotate(${-v.dbe})`);
      bD.ante.setAttribute('transform', `translate(26 0) rotate(${v.dbd})`);
      // Areia: `fluxo` engrossa o fio (1 = calmo), `pilha` é o tanto de areia embaixo (0 a 1).
      fio.setAttribute('width', (3 * v.fluxo).toFixed(2)); fio.setAttribute('x', (120 - 1.5 * v.fluxo).toFixed(2));
      areia.setAttribute('transform', `translate(120 178) scale(${(0.55 + 0.45 * v.pilha).toFixed(3)} ${Math.max(0.01, v.pilha).toFixed(3)}) translate(-120 -178)`);
      // Pulo e comprime/estica mantendo o volume, com a origem nos pés.
      const sy = 1 + v.estica, sx = 1 / Math.sqrt(sy);
      corpo.setAttribute('transform', `translate(120 ${228 - v.pulo}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-120 -228)`);
    }
    const m = {
      svg, v, aplicar,
      pose(p) { Object.assign(estado, p); if (p.expressao) Object.assign(v, EXPRESSOES[p.expressao]); if (p.bracos) Object.assign(v, pesosBraco(BRACOS[p.bracos])); for (const k of ['giro', 'pulo', 'estica', 'piscar', 'fluxo', 'pilha']) if (p[k] != null) v[k] = p[k]; aplicar(); },
    };
    m.pose({});
    return m;
  }

  // Acrescenta à linha do tempo uma mudança atuada: aperta os olhos (antecipação), muda passando do ponto e assenta.
  function mudar(tl, m, t, { expressao, bracos, giro, dur = 0.45 }) {
    const alvo = {};
    if (expressao) Object.assign(alvo, EXPRESSOES[expressao]);
    if (bracos) { const b = BRACOS[bracos]; Object.assign(alvo, { be: b.e, bd: b.d, dbe: b.de, dbd: b.dd }); }
    if (giro != null) alvo.giro = giro;
    tl.to(m.v, { piscar: 0.5, duration: dur * 0.25, ease: 'power2.in', onUpdate: m.aplicar }, t);
    tl.to(m.v, { piscar: 0, duration: dur * 0.5, ease: 'power2.out', onUpdate: m.aplicar }, t + dur * 0.25);
    tl.to(m.v, { ...alvo, duration: dur * 0.75, ease: 'back.out(2)', onUpdate: m.aplicar }, t + dur * 0.2);
    return t + dur;
  }

  // Piscadas e respiração (o fio de areia pulsa) para nunca ficar parado: momentos fixos, nada aleatório.
  function vivo(tl, m, ini, fim, { piscadas = [] } = {}) {
    for (const t of piscadas) {
      tl.to(m.v, { piscar: 1, duration: 0.07, ease: 'power1.in', onUpdate: m.aplicar }, t);
      tl.to(m.v, { piscar: 0, duration: 0.1, ease: 'power1.out', onUpdate: m.aplicar }, t + 0.09);
    }
    const fio = m.svg.querySelector('[id$="-fio"]');
    tl.fromTo(fio, { opacity: 0.5 }, { opacity: 0.95, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: Math.max(0, Math.floor((fim - ini) / 0.5) - 1), immediateRender: false }, ini);
  }

  window.Mascote = { criar, mudar, vivo, EXPRESSOES, BRACOS, COR };
})();
