import * as THREE from 'three';

/** Touch/mouse joystick + keyboard + mouse aim */
export class InputManager {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.skills = [false, false, false, false];
    this.skillPressed = [false, false, false, false];

    this.pointerX = 0;
    this.pointerY = 0;
    this.hasPointer = false;
    this.isTouch = false;

    this._keys = new Set();
    this._joyActive = false;
    this._joyId = null;
    this._joyOrigin = { x: 0, y: 0 };
    this._knob = null;
    this._base = null;
    this._zone = null;
    this._maxRadius = 52;
    this._joyMoveX = 0;
    this._joyMoveY = 0;
  }

  init() {
    this._zone = document.getElementById('joystick-zone');
    this._base = document.getElementById('joystick-base');
    this._knob = document.getElementById('joystick-knob');

    if (!this._zone || !this._base || !this._knob) {
      console.warn('Joystick DOM missing');
      return;
    }

    window.addEventListener('keydown', (e) => {
      this._keys.add(e.code);
      if (e.code === 'Digit1' || e.code === 'KeyQ') this.skillPressed[0] = true;
      if (e.code === 'Digit2' || e.code === 'KeyE') this.skillPressed[1] = true;
      if (e.code === 'Digit3' || e.code === 'KeyR') this.skillPressed[2] = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') this.skillPressed[3] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this._keys.delete(e.code));

    // Mouse aim (desktop) — ignored while dragging the joystick
    window.addEventListener('pointermove', (e) => {
      if (this._joyActive) return;
      if (e.pointerType === 'mouse') {
        this.pointerX = e.clientX;
        this.pointerY = e.clientY;
        this.hasPointer = true;
        this.isTouch = false;
      }
    });

    const onJoyStart = (e) => {
      if (this._joyActive) return;
      // Accept touch, pen, and mouse on the joystick pad
      this.isTouch = e.pointerType !== 'mouse';
      this.hasPointer = false;
      this._joyActive = true;
      this._joyId = e.pointerId;

      const zx = e.clientX;
      const zy = e.clientY;
      this._base.classList.add('active');
      this._base.style.position = 'absolute';
      this._base.style.left = `${zx - this._zone.getBoundingClientRect().left - 55}px`;
      this._base.style.top = `${zy - this._zone.getBoundingClientRect().top - 55}px`;
      this._base.style.bottom = 'auto';
      this._base.style.right = 'auto';

      this._joyOrigin.x = zx;
      this._joyOrigin.y = zy;
      this._updateJoy(zx, zy);

      try {
        this._zone.setPointerCapture(e.pointerId);
      } catch (_) { /* */ }
      e.preventDefault();
      e.stopPropagation();
    };

    const onJoyMove = (e) => {
      if (!this._joyActive || e.pointerId !== this._joyId) return;
      this._updateJoy(e.clientX, e.clientY);
      e.preventDefault();
    };

    const onJoyEnd = (e) => {
      if (!this._joyActive) return;
      if (e.pointerId != null && e.pointerId !== this._joyId) return;
      this._joyActive = false;
      this._joyId = null;
      this._joyMoveX = 0;
      this._joyMoveY = 0;
      this._knob.style.transform = 'translate(0px, 0px)';
      this._resetBase();
    };

    const opts = { passive: false };
    this._zone.addEventListener('pointerdown', onJoyStart, opts);
    this._zone.addEventListener('pointermove', onJoyMove, opts);
    this._zone.addEventListener('pointerup', onJoyEnd);
    this._zone.addEventListener('pointercancel', onJoyEnd);
    this._zone.addEventListener('lostpointercapture', onJoyEnd);

    // Fallback for older browsers / stubborn touch
    this._zone.addEventListener('touchstart', (e) => {
      if (this._joyActive || !e.changedTouches?.[0]) return;
      const t = e.changedTouches[0];
      onJoyStart({
        pointerType: 'touch',
        pointerId: t.identifier,
        clientX: t.clientX,
        clientY: t.clientY,
        preventDefault: () => e.preventDefault(),
        stopPropagation: () => e.stopPropagation(),
      });
    }, opts);

    this._zone.addEventListener('touchmove', (e) => {
      if (!this._joyActive || !e.changedTouches?.[0]) return;
      const t = e.changedTouches[0];
      if (t.identifier !== this._joyId && this._joyId !== t.identifier) {
        // id may be number from touch
      }
      onJoyMove({
        pointerId: this._joyId,
        clientX: t.clientX,
        clientY: t.clientY,
        preventDefault: () => e.preventDefault(),
      });
    }, opts);

    this._zone.addEventListener('touchend', (e) => {
      onJoyEnd({ pointerId: this._joyId });
      e.preventDefault();
    }, opts);
    this._zone.addEventListener('touchcancel', () => onJoyEnd({ pointerId: this._joyId }));

    document.querySelectorAll('.skill-btn').forEach((btn) => {
      const idx = +btn.dataset.skill;
      const fire = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.skillPressed[idx] = true;
      };
      btn.addEventListener('pointerdown', fire);
    });
  }

  _resetBase() {
    this._base.classList.remove('active');
    this._base.style.position = '';
    this._base.style.left = '';
    this._base.style.top = '';
    this._base.style.bottom = '';
    this._base.style.right = '';
  }

  _updateJoy(cx, cy) {
    let dx = cx - this._joyOrigin.x;
    let dy = cy - this._joyOrigin.y;
    const len = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(len, this._maxRadius);
    dx = (dx / len) * clamped;
    dy = (dy / len) * clamped;
    this._knob.style.transform = `translate(${dx}px, ${dy}px)`;
    // Screen space: +X right, +Y down
    this._joyMoveX = dx / this._maxRadius;
    this._joyMoveY = dy / this._maxRadius;
  }

  update() {
    let kx = 0;
    let ky = 0;
    if (this._keys.has('KeyW') || this._keys.has('ArrowUp')) ky -= 1;
    if (this._keys.has('KeyS') || this._keys.has('ArrowDown')) ky += 1;
    if (this._keys.has('KeyA') || this._keys.has('ArrowLeft')) kx -= 1;
    if (this._keys.has('KeyD') || this._keys.has('ArrowRight')) kx += 1;

    if (kx || ky) {
      const len = Math.hypot(kx, ky);
      this.moveX = kx / len;
      this.moveY = ky / len;
    } else if (this._joyActive || Math.hypot(this._joyMoveX, this._joyMoveY) > 0.01) {
      this.moveX = this._joyMoveX;
      this.moveY = this._joyMoveY;
    } else {
      this.moveX = 0;
      this.moveY = 0;
    }

    for (let i = 0; i < 4; i++) {
      this.skills[i] = this.skillPressed[i];
      this.skillPressed[i] = false;
    }
  }

  get moving() {
    return Math.hypot(this.moveX, this.moveY) > 0.12;
  }

  /** Convert screen-space move into world XZ using camera orientation */
  getWorldMove(camera) {
    if (!this.moving) return { x: 0, z: 0 };

    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    right.y = 0;
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    else right.normalize();

    const look = new THREE.Vector3();
    camera.getWorldDirection(look);
    look.y = 0;
    if (look.lengthSq() < 1e-6) look.set(0, 0, -1);
    else look.normalize();

    // moveX: screen right, moveY: screen down → world via camera right + look
    const x = right.x * this.moveX + look.x * (-this.moveY);
    const z = right.z * this.moveX + look.z * (-this.moveY);
    const len = Math.hypot(x, z) || 1;
    return { x: x / len, z: z / len };
  }
}
