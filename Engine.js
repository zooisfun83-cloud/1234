import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** High-quality isometric engine — soft shadows, bloom, SMAA */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.clock = new THREE.Clock();
    this.time = 0;
    this.shake = 0;
    this.shakeDecay = 5;

    const isMobile = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 900;
    this.isMobile = isMobile;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.75 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = isMobile ? THREE.PCFSoftShadowMap : THREE.VSMShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xa8d4f0);
    this.scene.fog = new THREE.Fog(0xb8dce8, 90, 180);
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._groundHit = new THREE.Vector3();

    const aspect = window.innerWidth / window.innerHeight;
    const frustum = 13;
    this.frustumSize = frustum;
    this.camera = new THREE.OrthographicCamera(
      -frustum * aspect, frustum * aspect,
      frustum, -frustum,
      0.1, 200
    );
    this.camera.position.set(22, 26, 22);
    this.camera.lookAt(0, 0, 0);
    this.cameraTarget = new THREE.Vector3();

    // Balanced lighting so directional shadows read clearly
    this.ambient = new THREE.AmbientLight(0xdde8f8, 0.42);
    this.scene.add(this.ambient);

    this.hemisphere = new THREE.HemisphereLight(0xfff5ea, 0x6a9058, 0.55);
    this.scene.add(this.hemisphere);

    // Key sun — casts soft high-res shadows
    const shadowRes = isMobile ? 1024 : 2048;
    this.sun = new THREE.DirectionalLight(0xfff2d8, 1.85);
    this.sun.position.set(28, 45, 18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 90;
    this.sun.shadow.camera.left = -22;
    this.sun.shadow.camera.right = 22;
    this.sun.shadow.camera.top = 22;
    this.sun.shadow.camera.bottom = -22;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = isMobile ? 2 : 3.5;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Warm fill (no shadow) — lifts dark sides without killing contrast
    this.fill = new THREE.DirectionalLight(0xb8d4ff, 0.35);
    this.fill.position.set(-20, 25, -10);
    this.scene.add(this.fill);

    // Cool rim for silhouette pop
    this.rim = new THREE.DirectionalLight(0xa0c8ff, 0.22);
    this.rim.position.set(-15, 12, 25);
    this.scene.add(this.rim);

    // Post-processing
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.28, 0.55, 0.82
    );
    this.composer.addPass(this.bloomPass);

    if (!isMobile) {
      const smaa = new SMAAPass(window.innerWidth, window.innerHeight);
      this.composer.addPass(smaa);
      this.smaaPass = smaa;
    }

    this.composer.addPass(new OutputPass());

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const f = this.frustumSize;
    this.camera.left = -f * aspect;
    this.camera.right = f * aspect;
    this.camera.top = f;
    this.camera.bottom = -f;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    if (this.smaaPass) {
      this.smaaPass.setSize(w, h);
    }
  }

  setTheme(theme) {
    const sky = theme.sky ?? 0xa8d4f0;
    const fogCol = theme.fog ?? sky;
    const ambient = theme.ambient ?? 0xdde8f0;
    const sun = theme.sun ?? 0xfff2d8;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(fogCol, 95, 190);
    this.ambient.color.setHex(ambient);
    this.ambient.intensity = 0.42;
    this.hemisphere.intensity = 0.55;
    this.sun.color.setHex(sun);
    this.sun.intensity = 1.85;
    this.renderer.toneMappingExposure = 1.35;
  }

  screenToGround(clientX, clientY, target = this._groundHit) {
    this._ndc.x = (clientX / window.innerWidth) * 2 - 1;
    this._ndc.y = -(clientY / window.innerHeight) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._groundPlane, target);
    return hit ? target : null;
  }

  follow(target, dt) {
    if (!target) return;
    this.cameraTarget.lerp(target, 1 - Math.pow(0.0008, dt));
    const offset = new THREE.Vector3(22, 26, 22);
    let shakeX = 0;
    let shakeY = 0;
    if (this.shake > 0.01) {
      shakeX = (Math.random() - 0.5) * this.shake;
      shakeY = (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - this.shakeDecay * dt);
    }
    this.camera.position.set(
      this.cameraTarget.x + offset.x + shakeX,
      this.cameraTarget.y + offset.y,
      this.cameraTarget.z + offset.z + shakeY
    );
    this.camera.lookAt(this.cameraTarget.x, 0.6, this.cameraTarget.z);

    // Keep high-res shadow frustum locked on player
    this.sun.target.position.copy(this.cameraTarget);
    this.sun.position.set(
      this.cameraTarget.x + 28,
      45,
      this.cameraTarget.z + 18
    );
    this.fill.position.set(this.cameraTarget.x - 20, 25, this.cameraTarget.z - 10);
    this.rim.position.set(this.cameraTarget.x - 15, 12, this.cameraTarget.z + 25);
  }

  addShake(amount) {
    this.shake = Math.min(2.5, this.shake + amount);
  }

  clearScene() {
    const keep = new Set([
      this.ambient, this.hemisphere, this.sun, this.sun.target, this.fill, this.rim,
    ]);
    const toRemove = [];
    for (const obj of [...this.scene.children]) {
      if (keep.has(obj)) continue;
      toRemove.push(obj);
    }
    for (const obj of toRemove) this.scene.remove(obj);
  }

  render() {
    this.composer.render();
  }

  worldToScreen(pos) {
    const v = new THREE.Vector3(pos.x, pos.y ?? 1.8, pos.z).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
