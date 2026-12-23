// Three.js r128 3D Colosseum renderer with procedural PBR textures, anatomical gladiator rigs, and 2D combat overlay

import { ITEMS } from './data.js';

const CAM_MODES = [
  { id: 'action', label: '🎥 Camera: 3D Action' },
  { id: 'overhead', label: '🎥 Camera: Wide Arena' },
  { id: 'chase', label: '🎥 Camera: Close Chase' }
];

// Procedural canvas texture helper (zero external image assets required)
function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new window.THREE.CanvasTexture(c);
  tex.wrapS = window.THREE.RepeatWrapping;
  tex.wrapT = window.THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createProceduralTextures() {
  const sandColor = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#c89e66';
    ctx.fillRect(0, 0, s, s);
    // Subtle sand ripples and tonal variation
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 8 + Math.random() * 28;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(165, 118, 66, 0.08)' : 'rgba(235, 200, 145, 0.08)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.4, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine sand grains
    for (let i = 0; i < 6500; i++) {
      const v = 155 + Math.floor(Math.random() * 75);
      ctx.fillStyle = `rgba(${v}, ${Math.floor(v * 0.78)}, ${Math.floor(v * 0.48)}, 0.35)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  }, 6, 6);

  const sandBump = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4500; i++) {
      const g = 90 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  }, 6, 6);

  const stoneColor = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#9c8468';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const colW = s / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = 132 + Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.85)}, ${Math.floor(shade * 0.68)})`;
        ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
      }
      // Mortar seam
      ctx.fillStyle = 'rgba(45, 34, 24, 0.55)';
      ctx.fillRect(0, r * rowH, s, 3);
    }
    // Weathered travertine speckles
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(40,30,20,0.12)' : 'rgba(235,220,195,0.1)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
  }, 5, 2);

  const stoneBump = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    ctx.fillStyle = '#303030';
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(0, r * rowH, s, 2);
      const offset = (r % 2) * 32;
      for (let c = 0; c < 4; c++) {
        ctx.fillRect((c * 64 + offset) % s, r * rowH, 2, rowH);
      }
    }
  }, 5, 2);

  const metalBump = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    // Hammered and battle-scratched armor metal
    for (let i = 0; i < 220; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(40,40,40,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 35, y + (Math.random() - 0.5) * 35);
      ctx.stroke();
    }
  }, 2, 2);

  const leatherColor = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#5e3920';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2200; i++) {
      const a = 0.08 + Math.random() * 0.14;
      ctx.fillStyle = i % 2 === 0 ? `rgba(35,18,8,${a})` : `rgba(130,85,48,${a})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 3, 2);
    }
  }, 2, 2);

  const skyTex = makeCanvasTexture(512, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0.0, '#1c2338');
    grad.addColorStop(0.28, '#534354');
    grad.addColorStop(0.52, '#b56845');
    grad.addColorStop(0.72, '#e6a360');
    grad.addColorStop(1.0, '#f0c584');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Warm Roman sunset clouds
    for (let i = 0; i < 36; i++) {
      const cx = Math.random() * s;
      const cy = s * (0.24 + Math.random() * 0.34);
      const rx = 28 + Math.random() * 75;
      const ry = 6 + Math.random() * 14;
      ctx.fillStyle = 'rgba(255, 214, 165, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1);

  return { sandColor, sandBump, stoneColor, stoneBump, metalBump, leatherColor, skyTex };
}

export class ArenaRenderer {
  constructor(canvas, overlayCanvas = null) {
    this.canvas = canvas;
    this.overlay = overlayCanvas || document.getElementById('arena-overlay');
    this.octx = this.overlay ? this.overlay.getContext('2d') : null;
    this.time = 0;

    this.camModeIdx = 0;
    this.camShake = 0;

    this.anim = {
      player: { lunge: 0, shake: 0, flash: 0, windup: 0, slashAlpha: 0 },
      enemy: { lunge: 0, shake: 0, flash: 0, windup: 0, slashAlpha: 0 }
    };
    this.popups = [];
    this.particles3D = [];
    this.sandDecals = [];
    this.torchLights = [];
    this.torchFlames = [];
    this.speech = null;
    this.activeFighterKeys = { player: null, enemy: null };

    this.use3D = typeof window.THREE !== 'undefined';
    if (this.use3D) {
      try {
        this.initThree();
      } catch {
        this.use3D = false;
      }
    }
    this.resize();
  }

  cycleCameraMode() {
    this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    return CAM_MODES[this.camModeIdx].label;
  }

  screenToGround(clientX, clientY) {
    if (!this.use3D || !this.camera) return null;
    const THREE = window.THREE;
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      return { x: hit.x, z: hit.z };
    }
    return null;
  }

  initThree() {
    const THREE = window.THREE;
    this.tex = createProceduralTextures();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x6e4a35, 0.013);

    this.camera = new THREE.PerspectiveCamera(44, 2, 0.1, 180);
    this.camera.position.set(0, 9.5, 13.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Sky dome
    const skyGeo = new THREE.SphereGeometry(95, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: this.tex.skyTex, side: THREE.BackSide, fog: false });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Sunset sun disc
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe4a8, fog: false })
    );
    sunDisc.position.set(28, 34, -52);
    this.scene.add(sunDisc);

    // Three-point + atmospheric Colosseum lighting
    const hemi = new THREE.HemisphereLight(0xffe4bc, 0x3b2b24, 0.72);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffcf87, 1.65);
    sun.position.set(14, 22, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.0005;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 60;
    sun.shadow.camera.left = -17;
    sun.shadow.camera.right = 17;
    sun.shadow.camera.top = 17;
    sun.shadow.camera.bottom = -17;
    this.scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x88a8e6, 0.42);
    rimLight.position.set(-14, 11, -14);
    this.scene.add(rimLight);

    this.buildColosseum();
    this.buildAmbientDust();

    // Ground cursor aim ring
    const aimGeo = new THREE.RingGeometry(0.26, 0.38, 24);
    const aimMat = new THREE.MeshBasicMaterial({
      color: 0x96e6ad,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72
    });
    this.aimMarker = new THREE.Mesh(aimGeo, aimMat);
    this.aimMarker.rotation.x = -Math.PI / 2;
    this.aimMarker.position.y = 0.03;
    this.aimMarker.visible = false;
    this.scene.add(this.aimMarker);

    this.playerRig = null;
    this.enemyRig = null;
  }

  buildAmbientDust() {
    const THREE = window.THREE;
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 13.5;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.4 + Math.random() * 5.2;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffdfaa,
      size: 0.11,
      transparent: true,
      opacity: 0.48
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  buildColosseum() {
    const THREE = window.THREE;

    // 1. PBR arena sand floor and boundary markings
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.tex.sandColor,
      bumpMap: this.tex.sandBump,
      bumpScale: 0.14,
      roughness: 0.94,
      metalness: 0.02
    });
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.8, 64), sandMat);
    sand.position.y = -0.4;
    sand.receiveShadow = true;
    this.scene.add(sand);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x8b5d34,
      roughness: 1.0,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(11.75, 12.15, 64), ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    outerRing.receiveShadow = true;
    this.scene.add(outerRing);

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.65, 48), ringMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.015;
    centerRing.receiveShadow = true;
    this.scene.add(centerRing);

    // 2. Travertine podium, seating tiers (cavea), outer Colosseum wall, gates, banners, and torches
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.tex.stoneColor,
      bumpMap: this.tex.stoneBump,
      bumpScale: 0.18,
      roughness: 0.86,
      metalness: 0.04
    });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xdccbb4, roughness: 0.45, metalness: 0.08 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2726, metalness: 0.82, roughness: 0.35 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      metalness: 0.78,
      roughness: 0.28,
      bumpMap: this.tex.metalBump,
      bumpScale: 0.04
    });

    const podium = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 2.4, 48, 1, true), stoneMat);
    podium.position.y = 1.2;
    podium.material.side = THREE.BackSide;
    podium.receiveShadow = true;
    this.scene.add(podium);

    const coping = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.28, 10, 48), marbleMat);
    coping.rotation.x = Math.PI / 2;
    coping.position.y = 2.42;
    this.scene.add(coping);

    for (let t = 0; t < 3; t++) {
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(16.2 + t * 1.4, 15.4 + t * 1.4, 1.15, 48, 1, true),
        stoneMat
      );
      tier.position.y = 2.9 + t * 1.15;
      tier.material.side = THREE.BackSide;
      this.scene.add(tier);
    }

    const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 19.6, 8.5, 48, 1, true), stoneMat);
    outerWall.position.y = 6.2;
    outerWall.material.side = THREE.BackSide;
    this.scene.add(outerWall);

    const pillarCount = 24;
    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2;
      const r = 15.5;
      const px = Math.cos(angle) * r;
      const pz = Math.sin(angle) * r;

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 9.2, 10), stoneMat);
      pillar.position.set(px, 4.6, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.scene.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 1.2), marbleMat);
      cap.position.set(px, 9.25, pz);
      this.scene.add(cap);

      // Opposing iron-barred gladiator entry gates
      if (i === 0 || i === 12) {
        const gateGroup = new THREE.Group();
        const gx = Math.cos(angle) * 14.95;
        const gz = Math.sin(angle) * 14.95;
        gateGroup.position.set(gx, 1.2, gz);
        gateGroup.lookAt(0, 1.2, 0);
        const darkBg = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 2.3),
          new THREE.MeshBasicMaterial({ color: 0x0d0907 })
        );
        gateGroup.add(darkBg);
        for (let b = -1.0; b <= 1.0; b += 0.4) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), ironMat);
          bar.position.set(b, 0, 0.06);
          gateGroup.add(bar);
        }
        this.scene.add(gateGroup);
      }

      if (i % 3 === 1) {
        const banner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.07), bannerMat);
        banner.position.set(Math.cos(angle) * 14.95, 3.6, Math.sin(angle) * 14.95);
        banner.lookAt(0, 3.6, 0);
        this.scene.add(banner);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.09), goldMat);
        trim.position.set(Math.cos(angle) * 14.9, 2.45, Math.sin(angle) * 14.9);
        trim.lookAt(0, 2.45, 0);
        this.scene.add(trim);
      }

      if (i % 6 === 0) {
        const bx = Math.cos(angle) * 14.15;
        const bz = Math.sin(angle) * 14.15;
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.8, 8), ironMat);
        stand.position.set(bx, 0.9, bz);
        stand.castShadow = true;
        this.scene.add(stand);

        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.4, 10), ironMat);
        bowl.position.set(bx, 1.9, bz);
        this.scene.add(bowl);

        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.85, 8),
          new THREE.MeshBasicMaterial({ color: 0xff8c2b })
        );
        flame.position.set(bx, 2.45, bz);
        this.scene.add(flame);
        this.torchFlames.push({ mesh: flame, phase: i });

        const tLight = new THREE.PointLight(0xff7e26, 1.4, 12, 2);
        tLight.position.set(bx, 2.9, bz);
        this.scene.add(tLight);
        this.torchLights.push({ light: tLight, phase: i * 1.7 });
      }
    }

    // Imperial box (Pulvinar) with marble columns and royal purple canopy
    const empGroup = new THREE.Group();
    empGroup.position.set(0, 2.5, -15.2);
    const empBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.9, 2.2), marbleMat);
    empBase.position.y = 0.95;
    const empTrim = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.22, 2.3), goldMat);
    empTrim.position.y = 1.95;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.32, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x5c1842, roughness: 0.7 })
    );
    canopy.position.y = 4.4;
    empGroup.add(empBase, empTrim, canopy);
    for (const cx of [-2.8, -0.9, 0.9, 2.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 10), marbleMat);
      col.position.set(cx, 3.15, 0.85);
      empGroup.add(col);
    }
    this.scene.add(empGroup);

    // 3. Animated 3D cheering crowd
    this.crowdMeshes = [];
    const crowdColors = [0x8c3528, 0xb88635, 0x455b70, 0x62456b, 0x9e633c, 0xc7b69f];
    const bodyGeo = new THREE.CylinderGeometry(0.22, 0.29, 0.72, 8);
    const headGeo = new THREE.SphereGeometry(0.18, 8, 8);

    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const tier = i % 3;
      const r = 15.9 + tier * 1.25;
      const baseY = 3.05 + tier * 1.12;

      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: crowdColors[i % crowdColors.length], roughness: 0.9 });
      const body = new THREE.Mesh(bodyGeo, mat);
      const head = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: 0xd9ac86, roughness: 0.82 }));
      head.position.y = 0.52;
      group.add(body, head);

      group.position.set(Math.cos(angle) * r, baseY, Math.sin(angle) * r);
      group.lookAt(0, baseY, 0);
      this.scene.add(group);
      this.crowdMeshes.push({ mesh: group, baseY, phase: Math.random() * Math.PI * 2 });
    }
  }

  buildGladiatorRig(glad, side) {
    const THREE = window.THREE;
    const root = new THREE.Group();

    // Subtle team indicator ring beneath feet
    const footRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 32),
      new THREE.MeshBasicMaterial({
        color: side === 'player' ? 0x52c474 : 0xd94343,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.62
      })
    );
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.025;
    root.add(footRing);

    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(glad.appearance?.skin || '#dfb089'),
      roughness: 0.68,
      metalness: 0.04
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(glad.appearance?.hair || '#352014'),
      roughness: 0.88
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      map: this.tex.leatherColor,
      roughness: 0.76,
      metalness: 0.08
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xc2ccd6,
      metalness: 0.86,
      roughness: 0.24,
      bumpMap: this.tex.metalBump,
      bumpScale: 0.05
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xc89038,
      metalness: 0.82,
      roughness: 0.28,
      bumpMap: this.tex.metalBump,
      bumpScale: 0.05
    });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xa82020, roughness: 0.72 });

    const hasChest = glad.equipment?.chest;
    const hasHelmet = glad.equipment?.helmet;
    const hasShield = glad.equipment?.shield;
    const weaponItem = ITEMS[glad.equipment?.weapon];

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Anatomical legs with knee joints and bronze greaves or strapped sandals
    const makeLeg = (zOffset) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.98, zOffset);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.52, 12), skinMat);
      thigh.position.y = -0.25;
      thigh.castShadow = true;

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), skinMat);
      knee.position.y = -0.5;

      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.46, 12), skinMat);
      calf.position.y = -0.73;
      calf.castShadow = true;

      pivot.add(thigh, knee, calf);

      if (glad.equipment?.greaves === 'bronze_greaves') {
        const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.115, 0.48, 12), bronzeMat);
        greave.position.y = -0.71;
        greave.castShadow = true;
        pivot.add(greave);
      } else {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.17), leatherMat);
        foot.position.set(0.06, -0.93, 0);
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.14, 10), leatherMat);
        strap.position.y = -0.84;
        pivot.add(foot, strap);
      }
      return pivot;
    };

    const leftLegPivot = makeLeg(-0.21);
    const rightLegPivot = makeLeg(0.21);
    bodyGroup.add(leftLegPivot, rightLegPivot);

    // Torso, chest armor, leather balteus belt, and pteruges skirt strips
    let torsoMat = new THREE.MeshStandardMaterial({
      color: side === 'player' ? 0x2a5c3f : 0x7d1e1e,
      roughness: 0.78
    });
    if (hasChest === 'lorica_segmentata') torsoMat = steelMat.clone();
    else if (hasChest === 'leather_cuirass') torsoMat = leatherMat.clone();

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.30, 0.98, 14), torsoMat);
    torso.scale.set(0.84, 1, 1.12);
    torso.position.y = 1.48;
    torso.castShadow = true;
    bodyGroup.add(torso);

    if (hasChest === 'lorica_segmentata') {
      for (const py of [1.22, 1.40, 1.58, 1.75]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 8, 18), bronzeMat);
        band.rotation.x = Math.PI / 2;
        band.scale.set(0.86, 1.12, 1);
        band.position.y = py;
        bodyGroup.add(band);
      }
    }

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 14), leatherMat);
    belt.scale.set(0.86, 1, 1.12);
    belt.position.y = 1.02;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.14), bronzeMat);
    buckle.position.set(0.30, 1.02, 0);
    bodyGroup.add(belt, buckle);

    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.11), leatherMat);
      strip.position.set(Math.cos(a) * 0.30, 0.80, Math.sin(a) * 0.36);
      strip.rotation.y = -a;
      bodyGroup.add(strip);
    }

    // Neck and head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10), skinMat);
    neck.position.y = 2.02;
    bodyGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.26, 0);
    bodyGroup.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 16), skinMat);
    head.scale.set(0.96, 1.08, 0.92);
    head.castShadow = true;
    headGroup.add(head);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 6), skinMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(0.28, -0.01, 0);
    headGroup.add(nose);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
    for (const ez of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eye.position.set(0.24, 0.05, ez);
      headGroup.add(eye);
    }

    if (glad.appearance?.beard) {
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hairMat);
      beard.scale.set(0.9, 0.85, 0.95);
      beard.position.set(0.10, -0.15, 0);
      headGroup.add(beard);
    }

    // 3D helmets, senator wig, or hair
    if (hasHelmet === 'plumed_murmillo') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        steelMat
      );
      dome.position.y = 0.04;
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 20), bronzeMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = -0.02;
      const crestHolder = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.06), bronzeMat);
      crestHolder.position.set(-0.02, 0.36, 0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.09), crimsonMat);
      crest.position.set(-0.04, 0.48, 0);
      headGroup.add(dome, brim, crestHolder, crest);
    } else if (hasHelmet === 'bronze_galea') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        bronzeMat
      );
      dome.position.y = 0.04;
      const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), bronzeMat);
      cheekL.position.set(0.12, -0.12, -0.26);
      const cheekR = cheekL.clone();
      cheekR.position.z = 0.26;
      headGroup.add(dome, cheekL, cheekR);
    } else if (hasHelmet === 'bucket_helm') {
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.56, 16), steelMat);
      bucket.position.y = 0.04;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 18), bronzeMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.16;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.34), eyeMat);
      visor.position.set(0.30, 0.05, 0);
      headGroup.add(bucket, band, visor);
    } else if (glad.equipment?.trinket === 'senator_wig') {
      const wig = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.92 })
      );
      wig.position.set(-0.04, 0.12, 0);
      headGroup.add(wig);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.30, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
        hairMat
      );
      hair.position.y = 0.04;
      headGroup.add(hair);
    }

    // Right weapon arm with shoulder guard and leather bracer
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.04, 1.84, 0.44);
    bodyGroup.add(rightArmPivot);

    const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hasChest ? bronzeMat : skinMat);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.78, 12), skinMat);
    rArm.position.set(0.24, -0.22, 0);
    rArm.rotation.z = Math.PI * 0.32;
    rArm.castShadow = true;
    const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.098, 0.26, 10), leatherMat);
    rBracer.position.set(0.42, -0.34, 0);
    rBracer.rotation.z = Math.PI * 0.32;
    rightArmPivot.add(rShoulder, rArm, rBracer);

    // 3D weapon meshes by weapon style
    const weaponGroup = new THREE.Group();
    weaponGroup.position.set(0.54, -0.40, 0);
    rightArmPivot.add(weaponGroup);

    if (weaponItem?.style === 'trident') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.3, 10), leatherMat);
      shaft.rotation.z = -Math.PI * 0.38;
      shaft.position.set(0.55, 0.25, 0);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), bronzeMat);
      collar.position.set(1.32, 0.56, 0);
      weaponGroup.add(shaft, collar);
      for (const offset of [-0.14, 0, 0.14]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.46, 8), steelMat);
        prong.rotation.z = -Math.PI * 0.38;
        prong.position.set(1.56, 0.68 + offset, offset * 0.45);
        weaponGroup.add(prong);
      }
    } else if (weaponItem?.style === 'axe') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 10), leatherMat);
      handle.rotation.z = -Math.PI * 0.35;
      handle.position.set(0.4, 0.2, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.07), steelMat);
      blade.position.set(0.88, 0.46, 0);
      blade.castShadow = true;
      weaponGroup.add(handle, blade);
    } else if (weaponItem?.style === 'club') {
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.7 })
      );
      bone.rotation.z = -Math.PI * 0.35;
      bone.position.set(0.22, 0.1, 0);
      const meat = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xb86228, roughness: 0.52 })
      );
      meat.scale.set(1.38, 0.85, 0.85);
      meat.position.set(0.56, 0.26, 0);
      weaponGroup.add(bone, meat);
    } else {
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bronzeMat);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.26, 10), leatherMat);
      hilt.rotation.z = -Math.PI * 0.35;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.14), bronzeMat);
      guard.position.set(0.14, 0.07, 0);
      const bladeMat = weaponItem?.id === 'wooden_gladius'
        ? new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.85 })
        : steelMat;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.13, 0.04), bladeMat);
      blade.rotation.z = Math.PI * 0.15;
      blade.position.set(0.64, 0.29, 0);
      blade.castShadow = true;
      weaponGroup.add(pommel, hilt, guard, blade);
    }

    // Swing slash light arc
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xffdf99,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    const slashMesh = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.75, 18, 1, -0.7, 1.4), slashMat);
    slashMesh.rotation.x = -Math.PI / 2;
    slashMesh.position.set(0.35, 1.45, 0);
    root.add(slashMesh);

    // Left shield arm
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(0.04, 1.84, -0.44);
    bodyGroup.add(leftArmPivot);

    const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat);
    const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.72, 12), skinMat);
    lArm.position.set(0.2, -0.22, 0);
    lArm.rotation.z = Math.PI * 0.3;
    leftArmPivot.add(lShoulder, lArm);

    if (hasShield) {
      let shieldMesh;
      if (hasShield === 'pot_lid') {
        shieldMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.07, 24),
          new THREE.MeshStandardMaterial({
            color: 0xc97b42,
            metalness: 0.8,
            roughness: 0.3,
            bumpMap: this.tex.metalBump,
            bumpScale: 0.04
          })
        );
        shieldMesh.rotation.z = Math.PI / 2;
      } else if (hasShield === 'iron_parma') {
        shieldMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24), steelMat);
        shieldMesh.rotation.z = Math.PI / 2;
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bronzeMat);
        boss.position.set(0.06, 0, 0);
        shieldMesh.add(boss);
      } else {
        shieldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.72), crimsonMat);
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bronzeMat);
        boss.position.set(0.08, 0, 0);
        shieldMesh.add(boss);
      }
      shieldMesh.position.set(0.48, -0.22, -0.1);
      shieldMesh.castShadow = true;
      leftArmPivot.add(shieldMesh);
    }

    return {
      root,
      bodyGroup,
      rightArmPivot,
      leftArmPivot,
      leftLegPivot,
      rightLegPivot,
      torsoMat,
      baseTorsoColor: torsoMat.color.clone(),
      slashMat
    };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.w = rect.width;
    this.h = rect.height;

    if (this.use3D && this.renderer && this.camera) {
      this.renderer.setSize(rect.width, rect.height, false);
      this.camera.aspect = rect.width / rect.height;
      this.camera.updateProjectionMatrix();
    }

    if (this.overlay) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.overlay.width = Math.round(rect.width * dpr);
      this.overlay.height = Math.round(rect.height * dpr);
      if (this.octx) this.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  ensureRigs(combat) {
    if (!this.use3D) return;
    const pKey = `${combat.player.id}_${JSON.stringify(combat.player.equipment)}`;
    const eKey = `${combat.enemy.id}_${JSON.stringify(combat.enemy.equipment)}`;

    if (this.activeFighterKeys.player !== pKey) {
      if (this.playerRig) this.scene.remove(this.playerRig.root);
      this.playerRig = this.buildGladiatorRig(combat.player, 'player');
      this.scene.add(this.playerRig.root);
      this.activeFighterKeys.player = pKey;
      this.sandDecals.forEach((d) => this.scene.remove(d));
      this.sandDecals = [];
    }

    if (this.activeFighterKeys.enemy !== eKey) {
      if (this.enemyRig) this.scene.remove(this.enemyRig.root);
      this.enemyRig = this.buildGladiatorRig(combat.enemy, 'enemy');
      this.scene.add(this.enemyRig.root);
      this.activeFighterKeys.enemy = eKey;
    }
  }

  addSandDecal(x, z, colorHex, radius = 0.45) {
    if (!this.use3D || this.sandDecals.length > 24) return;
    const THREE = window.THREE;
    const decal = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.36 })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(x + (Math.random() - 0.5) * 0.4, 0.018, z + (Math.random() - 0.5) * 0.4);
    this.scene.add(decal);
    this.sandDecals.push(decal);
  }

  spawnParticles3D(x, y, z, colorHex, count = 14) {
    if (!this.use3D) return;
    const THREE = window.THREE;
    const geo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles3D.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 7.2,
        vy: 2.0 + Math.random() * 4.8,
        vz: (Math.random() - 0.5) * 5.8,
        life: 0.55 + Math.random() * 0.35
      });
    }
  }

  projectToScreen(wx, wy, wz) {
    if (!this.use3D || !this.camera) {
      return { x: this.w * 0.5, y: this.h * 0.4 };
    }
    const v = new window.THREE.Vector3(wx, wy, wz);
    v.project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.w,
      y: (-v.y * 0.5 + 0.5) * this.h
    };
  }

  consumeFx(combat) {
    while (combat.fxEvents.length > 0) {
      const fx = combat.fxEvents.shift();
      const body = combat.fighters[fx.side];

      if (fx.type === 'windup') {
        this.anim[fx.side].windup = 0.35;
      } else if (fx.type === 'attack') {
        this.anim[fx.side].lunge = fx.heavy ? 1.3 : 0.9;
        this.anim[fx.side].slashAlpha = fx.heavy ? 0.85 : 0.55;
      } else if (fx.type === 'hit') {
        this.anim[fx.side].shake = 1.0;
        this.anim[fx.side].flash = 1.0;
        this.camShake = fx.crit ? 0.4 : 0.2;
        this.popups.push({
          wx: body.x,
          wy: 2.8,
          wz: body.z,
          text: fx.crit ? `-${fx.dmg} CRIT!` : `-${fx.dmg}`,
          color: fx.crit ? '#ffd166' : '#ff595e',
          life: 1.15
        });
        if (fx.armorDmg > 0) {
          this.popups.push({
            wx: body.x + 0.4,
            wy: 2.35,
            wz: body.z,
            text: `🛡️-${fx.armorDmg}`,
            color: '#7db4e0',
            life: 0.95
          });
        }
        this.spawnParticles3D(body.x, 1.5, body.z, fx.crit ? 0xffd166 : 0xb81d1d, fx.crit ? 22 : 13);
        this.addSandDecal(body.x, body.z, 0x6e1818, fx.crit ? 0.65 : 0.38);
      } else if (fx.type === 'popup') {
        this.popups.push({
          wx: body.x,
          wy: 2.9,
          wz: body.z,
          text: fx.text,
          color: fx.color || '#ffffff',
          life: 1.0
        });
      } else if (fx.type === 'taunt') {
        this.speech = { side: fx.side, text: fx.quote, timer: 2.8 };
        this.spawnParticles3D(body.x, 2.3, body.z, 0xf4d35e, 14);
      } else if (fx.type === 'step') {
        this.spawnParticles3D(body.x, 0.15, body.z, 0xd4b483, 8);
      }
    }
  }

  render(combat, dt) {
    if (!this.w || !this.h) this.resize();
    this.time += dt;
    this.ensureRigs(combat);
    this.consumeFx(combat);

    ['player', 'enemy'].forEach((s) => {
      this.anim[s].lunge = Math.max(0, this.anim[s].lunge - dt * 4.2);
      this.anim[s].shake = Math.max(0, this.anim[s].shake - dt * 4.5);
      this.anim[s].flash = Math.max(0, this.anim[s].flash - dt * 5.0);
      this.anim[s].windup = Math.max(0, this.anim[s].windup - dt);
      this.anim[s].slashAlpha = Math.max(0, this.anim[s].slashAlpha - dt * 3.8);
    });
    this.camShake = Math.max(0, this.camShake - dt * 1.5);

    if (this.use3D) {
      this.updateRig(this.playerRig, combat.player, combat.fighters.player, this.anim.player);
      this.updateRig(this.enemyRig, combat.enemy, combat.fighters.enemy, this.anim.enemy);

      if (this.aimMarker) {
        this.aimMarker.visible = combat.input.hasAim && !combat.autoMode && !combat.isFinished;
        this.aimMarker.position.set(combat.input.aimX, 0.03, combat.input.aimZ);
      }

      // Flickering braziers and flames
      for (const tl of this.torchLights) {
        tl.light.intensity = 1.2 + Math.sin(this.time * 11 + tl.phase) * 0.25 + Math.cos(this.time * 17 + tl.phase) * 0.15;
      }
      for (const tf of this.torchFlames) {
        const s = 0.88 + Math.sin(this.time * 13 + tf.phase) * 0.16;
        tf.mesh.scale.set(s, 0.85 + Math.cos(this.time * 15 + tf.phase) * 0.22, s);
      }

      // Drifting sunlit dust motes
      if (this.dustPoints) {
        this.dustPoints.rotation.y = this.time * 0.03;
      }

      // Crowd cheering bounce driven by hype meter
      const hypeAmp = 0.08 + (combat.crowdHype / 100) * 0.34;
      const hypeSpd = 3.2 + (combat.crowdHype / 100) * 5.0;
      for (const c of this.crowdMeshes) {
        c.mesh.position.y = c.baseY + Math.abs(Math.sin(this.time * hypeSpd + c.phase)) * hypeAmp;
      }

      // 3D hit/dust particles
      for (let i = this.particles3D.length - 1; i >= 0; i--) {
        const p = this.particles3D[i];
        p.life -= dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 12 * dt;
        if (p.mesh.position.y < 0.05) p.mesh.position.y = 0.05;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          this.particles3D.splice(i, 1);
        }
      }

      // Smooth dynamic camera tracking
      const pBody = combat.fighters.player;
      const eBody = combat.fighters.enemy;
      const midX = pBody.x * 0.65 + eBody.x * 0.35;
      const midZ = pBody.z * 0.65 + eBody.z * 0.35;
      const dist = Math.hypot(eBody.x - pBody.x, eBody.z - pBody.z);
      const mode = CAM_MODES[this.camModeIdx].id;

      let targetCamX = midX;
      let targetCamY = 8.4 + dist * 0.24;
      let targetCamZ = midZ + 10.2 + dist * 0.28;

      if (mode === 'overhead') {
        targetCamX = midX * 0.6;
        targetCamY = 13.5;
        targetCamZ = midZ * 0.6 + 13.5;
      } else if (mode === 'chase') {
        targetCamX = pBody.x;
        targetCamY = 5.0;
        targetCamZ = pBody.z + 7.4;
      }

      const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
      const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;

      this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 5.5) + shakeX;
      this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, dt * 5.5) + shakeY;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 5.5);

      this.camera.lookAt(midX, 1.35, midZ);
      this.renderer.render(this.scene, this.camera);
    }

    this.renderOverlay(combat, dt);
  }

  updateRig(rig, glad, body, animState) {
    if (!rig) return;
    const shakeX = animState.shake > 0 ? Math.sin(this.time * 55) * 0.14 * animState.shake : 0;

    rig.root.position.set(body.x + shakeX, 0, body.z);
    rig.root.rotation.y = body.yaw;

    const stride = body.moveSpeedVisual * 0.65;
    const walkWave = Math.sin(this.time * 13);
    rig.leftLegPivot.rotation.z = walkWave * stride;
    rig.rightLegPivot.rotation.z = -walkWave * stride;

    if (glad.hp <= 0) {
      rig.bodyGroup.rotation.z = Math.min(Math.PI * 0.47, rig.bodyGroup.rotation.z + 0.08);
      rig.bodyGroup.position.y = 0.25;
    } else if (body.dodgeTimer > 0) {
      rig.bodyGroup.rotation.z = -0.35;
      rig.bodyGroup.position.y = 0.18;
    } else {
      rig.bodyGroup.rotation.z = 0;
      rig.bodyGroup.position.y = Math.abs(walkWave) * stride * 0.08;
    }

    if (animState.windup > 0) {
      rig.rightArmPivot.rotation.z = 0.95;
    } else if (animState.lunge > 0) {
      rig.rightArmPivot.rotation.z = -Math.sin(Math.min(1, animState.lunge) * Math.PI) * 1.45;
    } else {
      rig.rightArmPivot.rotation.z = Math.sin(this.time * 3.5) * 0.07;
    }

    rig.slashMat.opacity = animState.slashAlpha;

    rig.leftArmPivot.rotation.y = body.isBlocking ? 0.85 : 0;
    rig.leftArmPivot.position.x = body.isBlocking ? 0.34 : 0.04;

    if (animState.flash > 0.25) {
      rig.torsoMat.color.setHex(0xffffff);
    } else if (animState.windup > 0) {
      rig.torsoMat.color.setHex(0xf29e38);
    } else {
      rig.torsoMat.color.copy(rig.baseTorsoColor);
    }
  }

  renderOverlay(combat, dt) {
    if (!this.octx) return;
    const ctx = this.octx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (this.speech && this.speech.timer > 0) {
      this.speech.timer -= dt;
      const body = combat.fighters[this.speech.side];
      const pt = this.projectToScreen(body.x, 3.1, body.z);
      this.drawSpeechBubble(ctx, pt.x, pt.y, this.speech.text);
    }

    this.popups = this.popups.filter((p) => p.life > 0);
    for (const p of this.popups) {
      p.life -= dt;
      p.wy += dt * 1.25;
      const pt = this.projectToScreen(p.wx, p.wy, p.wz);
      ctx.font = 'bold 17px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.fillStyle = '#000000';
      ctx.fillText(p.text, pt.x + 1.5, pt.y + 1.5);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, pt.x, pt.y);
    }
    ctx.globalAlpha = 1;
  }

  drawSpeechBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = '600 12px Inter, sans-serif';
    const label = text.length > 48 ? `${text.slice(0, 47)}…` : text;
    const textW = Math.min(310, ctx.measureText(label).width + 22);
    const bx = Math.max(10, Math.min(this.w - textW - 10, x - textW / 2));
    const by = Math.max(44, y - 20);

    ctx.fillStyle = '#fdf6e7';
    ctx.strokeStyle = '#4c3d30';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, textW, 28, 8);
    else ctx.rect(bx, by, textW, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#221810';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + textW / 2, by + 18);
    ctx.restore();
  }
}
