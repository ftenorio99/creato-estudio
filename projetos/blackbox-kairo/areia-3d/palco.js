import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

window.preparar = async (bytes) => {
  const tela = document.createElement('canvas');
  const alvo = document.querySelector('#kairo');
  alvo.firstElementChild.style.display = 'none';
  alvo.append(tela);
  // A área sobe 200 px acima do quadro de repouso para acomodar o salto.
  tela.style.cssText = 'position:absolute;left:0;top:-200px;width:480px;height:700px';
  const motor = new T.WebGLRenderer({
    canvas: tela,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  motor.setSize(720, 1050, false);
  const palco = new T.Scene();
  const mapa = new T.PMREMGenerator(motor);
  palco.environment = mapa.fromScene(new RoomEnvironment(), 0.04).texture;
  const luz = new T.DirectionalLight(0xffffff, 1.4);
  luz.position.set(-3, 2, 5);
  const lateral = new T.DirectionalLight(0xfff5f6, 1.25);
  lateral.position.set(4, 1, -4);
  palco.add(luz, lateral, new T.HemisphereLight(0xffffff, 0xffe4eb, 0.85));
  const camera = new T.OrthographicCamera(-0.6, 0.6, 1.6425, -0.1075, 0.01, 10);
  camera.position.set(0, 0.12, 3);
  camera.lookAt(0, 0, 0);
  const glb = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)).buffer,
    '',
  );
  palco.add(glb.scene);
  const vidro = glb.scene.getObjectByName('Bulbo_inferior');
  vidro.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float borda = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.,1.), 2.0);
      diffuseColor.a += .32 * borda;
      outgoingLight += vec3(.28,.15,.19) * borda;
      #include <opaque_fragment>`,
    );
  };
  const mixer = new T.AnimationMixer(glb.scene);
  const clip = glb.animations[0];
  const acao = mixer.clipAction(clip);
  acao.setLoop(T.LoopOnce, 1);
  acao.clampWhenFinished = true;
  acao.play();
  const inicio = clip.tracks[0].times[0];
  window.quadro = (t) => {
    window.__timelines.main.time(t || 0.00001, false);
    mixer.setTime(t + inicio);
    motor.render(palco, camera);
  };
  window.quadro(0);
};
