// Mascote do opsonia: a cesta do símbolo oficial (marca/simbolo-escuro.svg, ampliado 10x) com rosto, braços e pés.
// Desenho plano em SVG, nas cores do símbolo para fundo escuro (os filmes do opsonia usam o tema escuro do app).
// O rosto mora na ripa do meio, alargada em relação ao símbolo; os vãos entre as ripas ficam vazados como nele.
// Virar: o rosto fica na ripa do meio até três-quartos e passa para a ripa de fora no perfil (troca de vista);
// a alça estreita. Nunca 3D.
// A alça também atua: sobe no contente e no surpreso, cai e pende no cansado (como orelhas).
// `itens` (0 a 3): compras que aparecem acima da borda, para a lista enchendo a cesta na história.
// Uso numa cena: <div id="opsonia"></div> + <script src="mascote.js"></script>; depois
//   const m = Mascote.criar(document.getElementById('opsonia'));
//   m.pose({ expressao: 'contente', giro: 0, bracos: 'baixo' });           // estado parado (quadro 0)
//   Mascote.mudar(tl, m, 1.2, { expressao: 'surpreso' });                   // muda com antecipação e assentamento
// Base: o mascote do kairo (projetos/kairo/marca/mascote/mascote.js), mesma interface.
(function () {
  const COR = { claro: '#D6E6FB', ripa: '#7DA7EE', escuro: '#17234E', branco: '#FFFFFF', item: '#F3F5F8', itemFio: '#989FA7' };
  const NS = 'http://www.w3.org/2000/svg';

  // Expressões: pálpebras (0 aberta, 1 fechada), tamanho do olho, sobrancelhas (graus; + = ponta de dentro para baixo),
  // boca (arco de cima e de baixo em px: + = curva para baixo), olhar (pupilas) e alça (+ sobe, - cai).
  const EXPRESSOES = {
    neutro:     { sup: 0.15, inf: 0,    olho: 1,    sob: 0,   sobY: 0,  cima: 1,  baixo: 5,  largura: 17, olharX: 0,  olharY: 0,  alca: 0 },
    curioso:    { sup: 0,    inf: 0,    olho: 1.1,  sob: -14, sobY: -2, cima: 0,  baixo: 2,  largura: 9,  olharX: 2,  olharY: -1.5, alca: 0.4 },
    surpreso:   { sup: 0,    inf: 0,    olho: 1.3,  sob: -10, sobY: -5, cima: -5, baixo: 7,  largura: 11,  olharX: 0,  olharY: 0,  alca: 1 },
    contente:   { sup: 0.1,  inf: 0.45, olho: 1,    sob: -6,  sobY: -1, cima: 3,  baixo: 10, largura: 22, olharX: 0,  olharY: 0,  alca: 0.6 },
    orgulhoso:  { sup: 0.5,  inf: 0.3,  olho: 1,    sob: 10,  sobY: 1,  cima: 2,  baixo: 7,  largura: 20, olharX: 0,  olharY: -1, alca: 0.8 },
    preocupado: { sup: 0.2,  inf: 0,    olho: 1,    sob: -22, sobY: -1, cima: -2, baixo: -1, largura: 14, olharX: -1.5, olharY: 1, alca: -0.3 },
    cansado:    { sup: 0.6,  inf: 0.1,  olho: 0.95, sob: -8,  sobY: 1.5, cima: 0, baixo: -1.5, largura: 14, olharX: 0, olharY: 1.5, alca: -1 },
    dormindo:   { sup: 1,    inf: 0,    olho: 1,    sob: 0,   sobY: 2,  cima: 1,  baixo: 1.5, largura: 9, olharX: 0,  olharY: 0,  alca: -0.6 },
  };
  // Braços: ângulo (graus, 0 = para o lado, + = para baixo) e dobra do antebraço, por lado.
  const BRACOS = {
    baixo:    { e: 65,  d: 65,  de: 10,  dd: 10 },
    cintura:  { e: 40,  d: 40,  de: 115, dd: 115 },
    alto:     { e: -35, d: -35, de: -25, dd: -25 },
    tchau:    { e: 65,  d: -15, de: 10,  dd: -75 },
    apontar:  { e: 65,  d: -5,  de: 10,  dd: 0 },
    segurar:  { e: 20,  d: 20,  de: 95,  dd: 95 },   // abraça um item (nota, produto) na frente do corpo
  };

  const el = (nome, atrs, pai) => { const e = document.createElementNS(NS, nome); for (const k in atrs) e.setAttribute(k, atrs[k]); if (pai) pai.appendChild(e); return e; };
  const boca = (p) => { const w = p.largura / 2; return `M${-w} 0 Q0 ${p.cima} ${w} 0 Q0 ${p.baixo} ${-w} 0 Z`; };
  // As três ripas do símbolo (x10), com a do meio alargada para o rosto caber: 56 de largura e vãos de 8
  // (no símbolo, 40 e 16). Decisão do Fernando em 19/12/2026. O contorno de fora da cesta é o do símbolo.
  // No fim dos filmes, ao virar o logo, as ripas voltam às medidas oficiais (RIPAS_DO_SIMBOLO).
  const RIPAS = [
    'M46 142 H84 L90 204 H62 Q54 204 53 196 Z',
    'M92 142 H148 L144 204 H96 Z',
    'M156 142 H194 L187 196 Q186 204 178 204 H150 Z',
  ];
  const RIPAS_DO_SIMBOLO = [
    'M46 142 H84 L88 204 H62 Q54 204 53 196 Z',
    'M100 142 H140 L138 204 H102 Z',
    'M156 142 H194 L187 196 Q186 204 178 204 H152 Z',
  ];

  function criar(alvo, { id = 'm' } = {}) {
    const svg = el('svg', { viewBox: '0 0 240 250', width: '100%', height: '100%', overflow: 'visible' });
    const defs = el('defs', {}, svg);
    const corpo = el('g', { id: `${id}-corpo` }, svg); // tudo que pula, comprime e estica (origem nos pés)
    const pes = el('g', { id: `${id}-pes` }, corpo);
    el('rect', { x: 80, y: 212, width: 30, height: 13, rx: 6.5, fill: COR.claro }, pes);
    el('rect', { x: 130, y: 212, width: 30, height: 13, rx: 6.5, fill: COR.claro }, pes);
    const braco = (lado) => {
      const g = el('g', { id: `${id}-braco-${lado}` }, corpo);
      el('path', { d: 'M0 0 L22 0', stroke: COR.claro, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' }, g);
      const ante = el('g', {}, g);
      el('path', { d: 'M0 0 L18 0', stroke: COR.claro, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' }, ante);
      el('circle', { cx: 20, cy: 0, r: 6.5, fill: COR.claro }, ante);
      return { g, ante };
    };
    const bE = braco('e'), bD = braco('d');
    // Compras acima da borda (atrás dela): caixa de leite, maçã, pão. Sobem de dentro da cesta conforme `itens`.
    const itensG = el('g', { id: `${id}-itens` }, corpo);
    const itens = [
      el('g', {}, itensG), el('g', {}, itensG), el('g', {}, itensG),
    ];
    el('rect', { x: 68, y: 72, width: 26, height: 40, rx: 3, fill: COR.item }, itens[0]);
    el('path', { d: 'M68 72 L81 62 L94 72 Z', fill: COR.itemFio }, itens[0]);
    el('circle', { cx: 120, cy: 96, r: 15, fill: COR.ripa }, itens[1]);
    el('path', { d: 'M120 81 Q122 74 127 72', stroke: COR.itemFio, 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, itens[1]);
    el('rect', { x: 140, y: 70, width: 22, height: 50, rx: 11, fill: COR.itemFio, transform: 'rotate(18 151 95)' }, itens[2]);
    const alca = el('path', { id: `${id}-alca`, d: 'M55 110 A65 65 0 0 1 185 110', fill: 'none', stroke: COR.claro, 'stroke-width': 22, 'stroke-linecap': 'round' }, corpo);
    el('rect', { x: 28, y: 104, width: 184, height: 26, rx: 13, fill: COR.claro }, corpo);
    const ripas = el('g', { id: `${id}-ripas` }, corpo);
    for (const d of RIPAS) el('path', { d, fill: COR.ripa }, ripas);
    // Rosto: desliza pelas ripas para virar, recortado por elas (some no vão entre duas ripas).
    const clip = el('clipPath', { id: `${id}-ripas-clip` }, defs);
    for (const d of RIPAS) el('path', { d }, clip);
    // Dois rostos: o de frente, na ripa do meio, e o de perfil, numa ripa de fora. Nunca atravessam um vão entre ripas.
    const rostoClip = el('g', { 'clip-path': `url(#${id}-ripas-clip)` }, corpo);
    const fazerRosto = (nome) => {
      const rosto = el('g', { id: `${id}-rosto-${nome}` }, rostoClip);
      const olho = (lado, x) => {
        const g = el('g', { transform: `translate(${x} 165)` }, rosto);
        el('clipPath', { id: `${id}-clip-${nome}-${lado}` }, defs).appendChild(el('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 10 }));
        const dentro = el('g', { 'clip-path': `url(#${id}-clip-${nome}-${lado})` }, g);
        const bola = el('g', {}, dentro);
        el('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 10, fill: COR.escuro }, bola);
        el('circle', { cx: -2.5, cy: -4, r: 2.6, fill: COR.branco }, bola);
        const sup = el('rect', { x: -9, y: -11, width: 18, height: 22, fill: COR.ripa }, dentro);
        const inf = el('rect', { x: -9, y: -11, width: 18, height: 22, fill: COR.ripa }, dentro);
        const cilio = el('path', { d: 'M-7.5 1 Q0 7 7.5 1', stroke: COR.escuro, 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none', opacity: 0 }, g);
        const sob = el('path', { d: 'M-6.5 0 L6.5 0', stroke: COR.escuro, 'stroke-width': 3.6, 'stroke-linecap': 'round', transform: 'translate(0 -16)' }, g);
        return { g, bola, sup, inf, sob, cilio, x };
      };
      const oE = olho('e', 106), oD = olho('d', 134);
      const bocaG = el('g', { transform: 'translate(120 189)' }, rosto);
      const bocaP = el('path', { d: boca(EXPRESSOES.neutro), fill: COR.escuro }, bocaG);
      return { rosto, oE, oD, bocaG, bocaP };
    };
    const frente = fazerRosto('frente'), perfil = fazerRosto('perfil');
    alvo.appendChild(svg);

    const estado = { expressao: 'neutro', giro: 0, bracos: 'baixo', piscar: 0 };
    // Valores numéricos que o GSAP anima; `aplicar` desenha a partir deles (um quadro é função só desses números).
    const v = { ...EXPRESSOES.neutro, giro: 0, piscar: 0, ...pesosBraco(BRACOS.baixo), pulo: 0, estica: 0, itens: 0, balanco: 0 };
    function pesosBraco(b) { return { be: b.e, bd: b.d, dbe: b.de, dbd: b.dd }; }
    function desenharRosto(r, dx, a, opac, perfilLado) {
      r.rosto.setAttribute('transform', `translate(${dx.toFixed(2)} 0)`);
      r.rosto.setAttribute('opacity', opac.toFixed(3));
      if (opac <= 0) return;
      const g = perfilLado || Math.sign(v.giro);
      for (const o of [r.oE, r.oD]) {
        const longe = (o === r.oE && g > 0) || (o === r.oD && g < 0);
        const sx = perfilLado ? (longe ? 0 : 0.8) : (longe ? Math.max(0.35, 1 - 1.1 * a) : 1 - 0.15 * a);
        // No perfil o olho de perto fica no meio da ripa de fora, puxado para o lado para onde olha.
        const s = v.olho, x = perfilLado ? 120 + 4 * perfilLado : o.x;
        o.g.setAttribute('transform', `translate(${x} 165) scale(${(sx * s).toFixed(3)} ${s.toFixed(3)})`);
        o.bola.setAttribute('transform', `translate(${v.olharX} ${v.olharY})`);
        const fecha = Math.min(1, v.sup + v.piscar);
        o.sup.setAttribute('y', (-11 - 22 + 21 * fecha).toFixed(2));
        o.cilio.setAttribute('opacity', fecha > 0.85 ? 1 : 0);
        o.inf.setAttribute('y', (10.5 - 20 * v.inf * (1 - v.piscar)).toFixed(2));
        const l = o === r.oE ? 1 : -1;
        o.sob.setAttribute('transform', `translate(0 ${-15 + v.sobY}) rotate(${(l * v.sob).toFixed(2)})`);
      }
      const bx = perfilLado ? 120 + 6 * perfilLado : 120, bs = perfilLado ? 0.55 : 1 - 0.3 * a;
      r.bocaG.setAttribute('transform', `translate(${bx} 189) scale(${bs.toFixed(3)} 1)`);
      r.bocaP.setAttribute('d', boca(v));
    }
    function aplicar() {
      const g = Math.max(-1, Math.min(1, v.giro)), a = Math.abs(g);
      // Até três-quartos o rosto fica na ripa do meio (desliza pouco, o olho de longe estreita); perto do perfil passa,
      // numa troca rápida, para a ripa de fora, onde só o olho de perto aparece.
      const lado = g >= 0 ? 1 : -1, k = Math.max(0, Math.min(1, (a - 0.62) / 0.16));
      desenharRosto(frente, 7 * g, a, 1 - k, 0);
      desenharRosto(perfil, 53 * lado, a, k, lado);
      // Alça: afina com o giro (de perfil vira um traço), sobe ou cai com a expressão e balança (`balanco`, graus).
      // De perfil a alça é vista quase de lado: o arco estreita até um terço (um traço só leria como antena).
      const larg = Math.max(0.34, Math.cos((a * Math.PI) / 2));
      const sobe = v.alca > 0 ? 7 * v.alca : 0, alt = 1 + (v.alca > 0 ? 0.06 : 0.16) * v.alca, pende = v.alca < 0 ? -3 * v.alca : 0;
      const t = `translate(120 110) rotate(${(v.balanco + pende).toFixed(2)}) translate(0 ${(-sobe).toFixed(2)}) scale(LARG ${alt.toFixed(3)}) translate(-120 -110)`;
      alca.setAttribute('transform', t.replace('LARG', larg.toFixed(3)));
      // Braços saem das laterais das ripas; o braço do lado de longe vai para trás no giro.
      bE.g.setAttribute('transform', `translate(${52 + 8 * g} 150) rotate(${180 - v.be})`);
      bD.g.setAttribute('transform', `translate(${188 + 8 * g} 150) rotate(${v.bd})`);
      bE.ante.setAttribute('transform', `translate(22 0) rotate(${-v.dbe})`);
      bD.ante.setAttribute('transform', `translate(22 0) rotate(${v.dbd})`);
      // Compras: cada uma sobe de dentro da cesta quando `itens` passa do seu número (0 a 3, contínuo).
      itens.forEach((it, i) => {
        const p = Math.max(0, Math.min(1, v.itens - i));
        it.setAttribute('transform', `translate(0 ${(46 * (1 - p)).toFixed(2)})`);
        it.setAttribute('opacity', p > 0 ? 1 : 0);
      });
      // Pulo e comprime/estica mantendo o volume, com a origem nos pés.
      const sy = 1 + v.estica, sx = 1 / Math.sqrt(sy);
      corpo.setAttribute('transform', `translate(120 ${225 - v.pulo}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-120 -225)`);
    }
    const m = {
      svg, v, aplicar,
      pose(p) { Object.assign(estado, p); if (p.expressao) Object.assign(v, EXPRESSOES[p.expressao]); if (p.bracos) Object.assign(v, pesosBraco(BRACOS[p.bracos])); for (const k of ['giro', 'pulo', 'estica', 'piscar', 'itens', 'balanco']) if (p[k] != null) v[k] = p[k]; aplicar(); },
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

  // Piscadas e a alça balançando de leve, para nunca ficar parado: momentos fixos, nada aleatório.
  function vivo(tl, m, ini, fim, { piscadas = [] } = {}) {
    for (const t of piscadas) {
      tl.to(m.v, { piscar: 1, duration: 0.07, ease: 'power1.in', onUpdate: m.aplicar }, t);
      tl.to(m.v, { piscar: 0, duration: 0.1, ease: 'power1.out', onUpdate: m.aplicar }, t + 0.09);
    }
    const n = Math.max(1, Math.floor((fim - ini) / 1.2));
    tl.fromTo(m.v, { balanco: -2 }, { balanco: 2, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: n - 1, onUpdate: m.aplicar, immediateRender: false }, ini);
  }

  window.Mascote = { criar, mudar, vivo, EXPRESSOES, BRACOS, COR, RIPAS, RIPAS_DO_SIMBOLO };
})();
