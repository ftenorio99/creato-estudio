import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const el = (id) => document.getElementById(id);
const tela = el('tela'),
  motor = new T.WebGLRenderer({ canvas: tela, antialias: true });
motor.setPixelRatio(Math.min(2, devicePixelRatio));
const palco = new T.Scene();
palco.background = new T.Color(0xffffff);
palco.environment = new T.PMREMGenerator(motor).fromScene(new RoomEnvironment(), 0.04).texture;
const luz = new T.DirectionalLight(0xffffff, 1.4);
luz.position.set(-3, 2, 5);
const lateral = new T.DirectionalLight(0xfff5f6, 1.25);
lateral.position.set(4, 1, -4);
palco.add(luz, lateral, new T.HemisphereLight(0xffffff, 0xffe4eb, 0.85));
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
camera.position.set(0, 0.78, 3);
const controles = new OrbitControls(camera, tela);
controles.target.set(0, 0.665, 0);
controles.enablePan = false;
controles.maxZoom = 3;
controles.minZoom = 0.65;
controles.update();
controles.saveState();
el('frente').onclick = () => controles.reset();
const bytes = Uint8Array.from(atob(window.modelo), (s) => s.charCodeAt(0));
const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer, '');
palco.add(scene);
const mixer = new T.AnimationMixer(scene);
const acao = mixer.clipAction(animations[0]);
acao.setLoop(T.LoopOnce, 1);
acao.clampWhenFinished = true;
acao.play();

// A sobreposição usa as matrizes da armadura, inclusive nos grãos de areia.
const juntas = [];
scene.traverse((o) => {
  if (o.isBone) juntas.push(o);
});
const painel = new T.Group();
palco.add(painel);
const cor = new T.MeshBasicMaterial({
  color: 0x340c1b,
  depthTest: false,
  depthWrite: false,
  transparent: true,
});
const realce = cor.clone();
realce.color.setHex(0xfff6ed);
const geo = new T.SphereGeometry(0.012, 12, 8);
const osso = new T.CylinderGeometry(0.004, 0.006, 1, 8);
function peca(geometria, material, n) {
  const o = new T.Mesh(geometria, material);
  o.renderOrder = n;
  painel.add(o);
  return o;
}
const pontos = juntas.map((j) => ({
  j,
  bola: peca(geo, cor, 6),
  centro: peca(geo, realce, 7),
  linha: peca(osso, cor, 5),
}));
const vertical = new T.Vector3(0, 1, 0);
function desenhar() {
  painel.visible = el('rig').checked;
  if (painel.visible)
    for (const { j, bola, centro, linha } of pontos) {
      const p = j.getWorldPosition(bola.position);
      centro.position.copy(p);
      centro.scale.setScalar(0.56);
      linha.visible = !!j.parent.isBone && !/^G\d/.test(j.name);
      if (!linha.visible) continue;
      const q = j.parent.getWorldPosition(new T.Vector3());
      linha.position.lerpVectors(p, q, 0.5);
      linha.scale.y = p.distanceTo(q);
      if (linha.scale.y < 0.0001) {
        linha.visible = false;
        continue;
      }
      linha.quaternion.setFromUnitVectors(vertical, q.sub(p).normalize());
    }
  motor.render(palco, camera);
}
function tamanho() {
  const w = tela.clientWidth,
    h = tela.clientHeight;
  motor.setSize(w, h, false);
  const unidade = Math.max(1.78 / h, 1.24 / w);
  camera.right = (w * unidade) / 2;
  camera.left = -camera.right;
  camera.top = (h * unidade) / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  desenhar();
}
el('rig').onchange = desenhar;
window.onresize = tamanho;
controles.addEventListener('change', desenhar);
let rodando = false,
  anterior = 0;
const barra = el('tempo');
function mostrar(f) {
  barra.value = f;
  el('contador').textContent = String(f).padStart(3, '0') + ' / 449';
  mixer.setTime(f / 30);
  desenhar();
}
function tocar(sim) {
  rodando = sim;
  el('play').textContent = sim ? 'Pausar' : 'Reproduzir';
  anterior = performance.now() - (Number(barra.value) * 1000) / 30;
}
function loop() {
  if (rodando) {
    const f = Math.floor((performance.now() - anterior) * 0.03) % 450;
    if (Number(barra.value) !== f) mostrar(f);
  }
  requestAnimationFrame(loop);
}
el('play').onclick = () => tocar(!rodando);
barra.oninput = () => {
  tocar(false);
  mostrar(Number(barra.value));
};
for (const btn of document.querySelectorAll('[data-f]')) {
  btn.onclick = () => {
    tocar(false);
    mostrar(Number(btn.dataset.f));
  };
}
tamanho();
mostrar(0);
loop();
