// Monta a folha de modelo: as mesmas poses no navegador (folha-de-modelo.html) e na foto (folha-de-modelo.jpg).
(function () {
  const POSES = {
    expressoes: Object.keys(Mascote.EXPRESSOES).map((e) => [e, { expressao: e }]),
    giros: [[-1, 'perfil'], [-0.5, 'tres-quartos'], [0, 'frente'], [0.5, 'tres-quartos'], [1, 'perfil']]
      .map(([g, nome]) => [`${nome} ${g}`, { expressao: 'neutro', giro: g }]),
    poses: [
      ...Object.keys(Mascote.BRACOS).map((b) => [b, { expressao: b === 'tchau' ? 'contente' : b === 'apontar' ? 'curioso' : 'neutro', bracos: b }]),
      ['com compras', { expressao: 'orgulhoso', bracos: 'cintura', itens: 3 }],
      ['comprime', { expressao: 'contente', estica: -0.22 }],
      ['estica', { expressao: 'surpreso', estica: 0.22, pulo: 20, bracos: 'alto' }],
    ],
  };
  window.FOLHA = POSES;
  if (typeof document === 'undefined' || !document.getElementById || !document.getElementById('expressoes')) return;
  let n = 0;
  for (const [onde, lista] of Object.entries(POSES)) for (const [legenda, pose] of lista) {
    const f = document.createElement('figure'), d = document.createElement('div'), c = document.createElement('figcaption');
    c.textContent = legenda; f.append(d, c); document.getElementById(onde).append(f);
    Mascote.criar(d, { id: 'm' + n++ }).pose(pose);
  }
})();
