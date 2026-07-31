import * as THREE from 'three';
import { createHumanoid, createTree, animateCharacter, animateEnvironment } from '../core/MeshFactory.js';

/** Animated main-menu background: clouds, birds, walking soldiers */
export class MenuScene {
  constructor(engine) {
    this.engine = engine;
    this.objects = [];
    this.soldiers = [];
    this.birds = [];
    this.clouds = [];
    this.active = false;
  }

  build() {
    const scene = this.engine.scene;
    this.engine.setTheme({
      ground: 0x5a9a55, groundAlt: 0x4a8a48, fog: 0xc8e8f0,
      ambient: 0xe0f4e8, sky: 0xb0daf5, sun: 0xfff8e8,
    });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x5aaa58, flatShading: false, roughness: 0.9 })
    );
    // gentle hills
    const gp = ground.geometry.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      gp.setZ(i, Math.sin(gp.getX(i) * 0.15) * Math.cos(gp.getY(i) * 0.12) * 0.4);
    }
    ground.geometry.computeVertexNormals();
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    this.objects.push(ground);

    const catcher = new THREE.Mesh(
      new THREE.CircleGeometry(35, 40),
      new THREE.ShadowMaterial({ opacity: 0.3 })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = 0.05;
    catcher.receiveShadow = true;
    scene.add(catcher);
    this.objects.push(catcher);

    for (let i = 0; i < 25; i++) {
      const tree = createTree(i % 3 === 0);
      tree.position.set((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60);
      if (Math.hypot(tree.position.x, tree.position.z) < 8) tree.position.x += 12;
      tree.scale.setScalar(0.7 + Math.random() * 0.8);
      scene.add(tree);
      this.objects.push(tree);
    }

    // Walking soldiers
    for (let i = 0; i < 5; i++) {
      const colors = [0x4a90d9, 0x5a8a3a, 0xc0c0d0, 0x8b5cf6, 0x4ecdc4];
      const s = createHumanoid(colors[i], 1, { accent: 0x333344, helmet: i === 2 });
      s.position.set(-15 + i * 4, 0, 4 + (i % 2) * 2);
      scene.add(s);
      this.soldiers.push({ mesh: s, speed: 1.2 + Math.random() * 0.5, phase: i });
      this.objects.push(s);
    }

    // Clouds
    for (let i = 0; i < 8; i++) {
      const cloud = this._cloud();
      cloud.position.set((Math.random() - 0.5) * 50, 12 + Math.random() * 6, (Math.random() - 0.5) * 40 - 10);
      scene.add(cloud);
      this.clouds.push({ mesh: cloud, speed: 0.8 + Math.random() * 1.2 });
      this.objects.push(cloud);
    }

    // Birds
    for (let i = 0; i < 6; i++) {
      const bird = this._bird();
      bird.position.set((Math.random() - 0.5) * 40, 8 + Math.random() * 5, (Math.random() - 0.5) * 30);
      scene.add(bird);
      this.birds.push({
        mesh: bird,
        angle: Math.random() * Math.PI * 2,
        radius: 12 + Math.random() * 15,
        height: 8 + Math.random() * 5,
        speed: 0.4 + Math.random() * 0.4,
      });
      this.objects.push(bird);
    }

    this.engine.cameraTarget.set(0, 0, 0);
    this.engine.camera.position.set(18, 16, 22);
    this.engine.camera.lookAt(0, 1, 0);
    this.active = true;
  }

  _cloud() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1 + Math.random(), 6, 6), mat);
      m.position.set(i * 1.2 - 1.5, Math.random() * 0.5, (Math.random() - 0.5) * 1.5);
      g.add(m);
    }
    g.scale.setScalar(1.5 + Math.random());
    return g;
  }

  _bird() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x222230, flatShading: true });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 4), mat);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.2), mat);
    wingL.position.set(-0.3, 0, 0);
    wingL.name = 'wingL';
    g.add(wingL);
    const wingR = wingL.clone();
    wingR.position.x = 0.3;
    wingR.name = 'wingR';
    g.add(wingR);
    return g;
  }

  update(dt, time) {
    if (!this.active) return;
    for (const s of this.soldiers) {
      s.mesh.position.x += s.speed * dt;
      if (s.mesh.position.x > 20) s.mesh.position.x = -20;
      s.mesh.rotation.y = Math.PI / 2;
      animateCharacter(s.mesh, time + s.phase, true, false);
    }
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 40) c.mesh.position.x = -40;
    }
    for (const b of this.birds) {
      b.angle += b.speed * dt;
      b.mesh.position.x = Math.cos(b.angle) * b.radius;
      b.mesh.position.z = Math.sin(b.angle) * b.radius - 5;
      b.mesh.position.y = b.height + Math.sin(time * 2 + b.angle) * 0.5;
      b.mesh.rotation.y = -b.angle + Math.PI / 2;
      const wingL = b.mesh.getObjectByName('wingL');
      const wingR = b.mesh.getObjectByName('wingR');
      const flap = Math.sin(time * 12) * 0.6;
      if (wingL) wingL.rotation.z = flap;
      if (wingR) wingR.rotation.z = -flap;
    }
    for (const o of this.objects) animateEnvironment(o, time);
  }

  destroy() {
    this.active = false;
    for (const o of this.objects) this.engine.scene.remove(o);
    this.objects = [];
    this.soldiers = [];
    this.birds = [];
    this.clouds = [];
  }
}
