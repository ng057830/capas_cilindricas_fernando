import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================================
   CONFIGURACIÓN MATEMÁTICA DE LOS DOS APARTADOS
   ========================================================================= */
const CASES = {
  a: {
    id: 'a',
    title: 'Apartado a)',
    funcBadgeLatex: '\\(y = 2 - \\sqrt{x}\\)',
    a: 0,
    b: 4,
    xMax2D: 4.8,
    yMax2D: 3.2,
    defaultX0: 1.6,
    exactVol: (32 * Math.PI) / 5, // 20.10619...
    exactFracText: '32π / 5',
    h: (x) => Math.max(0, 2 - Math.sqrt(Math.max(0, x))),
    upperBranch: (x) => 2 + Math.sqrt(Math.max(0, x)), // rama descartada punteada
    camPos: new THREE.Vector3(6.2, 4.3, 6.8),
    camTarget: new THREE.Vector3(0, 0.9, 0),
    gridSize: 10
  },
  b: {
    id: 'b',
    title: 'Apartado b)',
    funcBadgeLatex: '\\(y = \\sqrt[3]{x}\\)',
    a: 1,
    b: 8,
    xMax2D: 9.2,
    yMax2D: 2.7,
    defaultX0: 4.5,
    exactVol: (762 * Math.PI) / 7, // 341.985...
    exactFracText: '762π / 7',
    h: (x) => Math.cbrt(Math.max(0, x)),
    upperBranch: null,
    camPos: new THREE.Vector3(11.8, 6.8, 12.6),
    camTarget: new THREE.Vector3(0, 1.0, 0),
    gridSize: 20
  }
};

/* =========================================================================
   ESTADO REACTIVO DE LA APLICACIÓN
   ========================================================================= */
const state = {
  currentCase: 'a',
  angleDeg: 360,        // ángulo de revolución [0, 360]
  x0: 1.6,              // posición de la capa muestra
  nShells: 10,          // número de capas en la suma de Riemann
  showSolid: true,
  showSampleShell: true,
  showNShells: false,
  autoRotateCam: true,

  // Animaciones activas
  animatingSweep: false,
  animatingScanX: false,
  scanDirection: 1,

  // Animación de desenrollar la capa (0 = cilindro, 1 = placa rectangular)
  unrollProgress: 1,
  animatingUnroll: false,
  unrollDirection: 1
};

/* Formateador decimal en español */
function fmt(num, digits = 2) {
  return num.toFixed(digits).replace('.', ',');
}

/* =========================================================================
   REFERENCIAS DEL DOM
   ========================================================================= */
const dom = {
  tabA: document.getElementById('tab-a'),
  tabB: document.getElementById('tab-b'),
  activeCasePill: document.getElementById('active-case-pill'),
  kpiExact: document.getElementById('kpi-exact'),
  kpiExactFrac: document.getElementById('kpi-exact-frac'),
  kpiRiemann: document.getElementById('kpi-riemann'),
  kpiRiemannSub: document.getElementById('kpi-riemann-sub'),
  kpiSwept: document.getElementById('kpi-swept'),
  kpiSweptSub: document.getElementById('kpi-swept-sub'),

  sliderAngle: document.getElementById('slider-angle'),
  lblAngle: document.getElementById('lbl-angle'),
  btnPlaySweep: document.getElementById('btn-play-sweep'),
  btnCutaway: document.getElementById('btn-cutaway'),

  sliderX0: document.getElementById('slider-x0'),
  lblX0: document.getElementById('lbl-x0'),
  btnScanX: document.getElementById('btn-scan-x'),

  sliderN: document.getElementById('slider-n'),
  lblN: document.getElementById('lbl-n'),
  btnToggleShells: document.getElementById('btn-toggle-shells'),

  chkSolid: document.getElementById('chk-solid'),
  chkSampleShell: document.getElementById('chk-sample-shell'),
  chkNShells: document.getElementById('chk-n-shells'),
  chkAutorotate: document.getElementById('chk-autorotate'),
  btnResetCam: document.getElementById('btn-reset-cam'),

  canvas2D: document.getElementById('canvas-2d'),
  badge2DFunc: document.getElementById('badge-2d-func'),
  overlay2DInfo: document.getElementById('overlay-2d-info'),

  container3D: document.getElementById('container-3d'),
  overlay3DInfo: document.getElementById('overlay-3d-info'),
  holeIndicator: document.getElementById('hole-indicator'),

  canvasUnroll: document.getElementById('canvas-unroll'),
  btnAnimateUnroll: document.getElementById('btn-animate-unroll'),
  shellLiveFormula: document.getElementById('shell-live-formula'),

  comparisonTable: document.getElementById('comparison-table'),
  walkthroughTitle: document.getElementById('walkthrough-title'),
  stepsCaseA: document.getElementById('steps-case-a'),
  stepsCaseB: document.getElementById('steps-case-b')
};

/* =========================================================================
   CÁLCULO DE LA SUMA DE RIEMANN POR CAPAS CILÍNDRICAS (PUNTO MEDIO)
   ========================================================================= */
function computeRiemannShells(cfg, n) {
  const dx = (cfg.b - cfg.a) / n;
  let sum = 0;
  const shells = [];
  for (let i = 0; i < n; i++) {
    const xLeft = cfg.a + i * dx;
    const xRight = xLeft + dx;
    const xMid = 0.5 * (xLeft + xRight);
    const r = xMid;
    const h = cfg.h(xMid);
    const dV = 2 * Math.PI * r * h * dx;
    sum += dV;
    shells.push({ xLeft, xRight, xMid, r, h, dx, dV });
  }
  return { sum, dx, shells };
}

/* =========================================================================
   ESCENA 3D CON THREE.JS
   ========================================================================= */
let scene, camera, renderer, controls;
let solidGroup, sampleShellGroup, nShellsGroup, helpersGroup, profilePlaneGroup;

function init3D() {
  scene = new THREE.Scene();

  const w = dom.container3D.clientWidth || 640;
  const h = dom.container3D.clientHeight || 410;

  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  dom.container3D.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = state.autoRotateCam;
  controls.autoRotateSpeed = 0.9;

  // Iluminación de estudio para apreciar volumen, concavidad y hueco interior
  const ambient = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambient);

  const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
  dir1.position.set(10, 16, 12);
  scene.add(dir1);

  const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.55);
  dir2.position.set(-12, 8, -10);
  scene.add(dir2);

  const dir3 = new THREE.DirectionalLight(0xfde68a, 0.35);
  dir3.position.set(0, -10, 5);
  scene.add(dir3);

  helpersGroup = new THREE.Group();
  solidGroup = new THREE.Group();
  nShellsGroup = new THREE.Group();
  sampleShellGroup = new THREE.Group();
  profilePlaneGroup = new THREE.Group();

  scene.add(helpersGroup);
  scene.add(solidGroup);
  scene.add(nShellsGroup);
  scene.add(sampleShellGroup);
  scene.add(profilePlaneGroup);

  resetCameraForCase();
}

function clearGroup(group) {
  while (group.children.length > 0) {
    const obj = group.children.pop();
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
    if (obj.children && obj.children.length) clearGroup(obj);
  }
}

/* Construye un tubo hueco (corteza cilíndrica) entre rInner y rOuter con altura h y barrido phiLength */
function createHollowCylinderGeometry(rInner, rOuter, height, phiLength, radialSegs = 64) {
  const rIn = Math.max(0.001, rInner);
  const rOut = Math.max(rIn + 0.002, rOuter);
  const pts = [
    new THREE.Vector2(rIn, 0),
    new THREE.Vector2(rOut, 0),
    new THREE.Vector2(rOut, height),
    new THREE.Vector2(rIn, height),
    new THREE.Vector2(rIn, 0)
  ];
  const segs = Math.max(8, Math.round((radialSegs * phiLength) / (Math.PI * 2)));
  const geom = new THREE.LatheGeometry(pts, segs, 0, phiLength);
  geom.computeVertexNormals();
  return geom;
}

/* Construye las tapas meridianas cuando el ángulo es < 360° para que el sólido se vea cerrado y macizo */
function createProfileCapShape(cfg, samples = 50) {
  const shape = new THREE.Shape();
  shape.moveTo(cfg.a, 0);
  shape.lineTo(cfg.b, 0);
  for (let i = samples; i >= 0; i--) {
    const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
    shape.lineTo(x, cfg.h(x));
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function buildHelpers3D(cfg) {
  clearGroup(helpersGroup);

  const grid = new THREE.GridHelper(cfg.gridSize, cfg.gridSize, 0x334155, 0x1e293b);
  grid.position.y = -0.005;
  helpersGroup.add(grid);

  // Eje Y (verde brillante, eje de revolución)
  const yHeight = cfg.id === 'a' ? 3.4 : 3.6;
  const yAxisGeom = new THREE.CylinderGeometry(0.045, 0.045, yHeight + 0.8, 16);
  const yAxisMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x14532d,
    roughness: 0.3
  });
  const yAxis = new THREE.Mesh(yAxisGeom, yAxisMat);
  yAxis.position.y = (yHeight - 0.4) / 2;
  helpersGroup.add(yAxis);

  // Flecha superior del eje Y
  const coneGeom = new THREE.ConeGeometry(0.13, 0.32, 20);
  const cone = new THREE.Mesh(coneGeom, yAxisMat);
  cone.position.y = yHeight + 0.05;
  helpersGroup.add(cone);

  // Anillo indicador de giro alrededor del eje Y
  const ringTorus = new THREE.TorusGeometry(0.38, 0.025, 12, 40, Math.PI * 1.55);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const ring = new THREE.Mesh(ringTorus, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = yHeight - 0.35;
  helpersGroup.add(ring);

  // Eje X positivo (referencia de la región generatriz)
  const xLen = cfg.b + 1.2;
  const xPoints = [new THREE.Vector3(0, 0.005, 0), new THREE.Vector3(xLen, 0.005, 0)];
  const xGeom = new THREE.BufferGeometry().setFromPoints(xPoints);
  const xLine = new THREE.Line(xGeom, new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
  helpersGroup.add(xLine);

  // Si es apartado b), marcamos en la base el círculo del hueco interior r = 1
  if (cfg.a > 0) {
    const holeRingGeom = new THREE.RingGeometry(cfg.a - 0.03, cfg.a + 0.03, 64);
    const holeRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide
    });
    const holeRing = new THREE.Mesh(holeRingGeom, holeRingMat);
    holeRing.rotation.x = -Math.PI / 2;
    holeRing.position.y = 0.01;
    helpersGroup.add(holeRing);
  }
}

function rebuild3DMeshes() {
  const cfg = CASES[state.currentCase];
  const phi = THREE.MathUtils.degToRad(Math.max(0.5, state.angleDeg));

  clearGroup(solidGroup);
  clearGroup(nShellsGroup);
  clearGroup(sampleShellGroup);
  clearGroup(profilePlaneGroup);

  /* 1. Perfil plano generatriz en el semiplano XY (ángulo 0) siempre visible como referencia */
  const baseCapGeom = createProfileCapShape(cfg, 60);
  const basePlaneMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: state.angleDeg < 15 ? 0.55 : 0.22,
    side: THREE.DoubleSide
  });
  const baseProfileMesh = new THREE.Mesh(baseCapGeom, basePlaneMat);
  // Three.js LatheGeometry en phi=0 empieza en +X con rotación hacia +Z (o -Z según mano derecha):
  // LatheGeometry: x = r * sin(phi), z = r * cos(phi). En phi=0 está en (0, y, r) -> eje +Z.
  // Rotamos nuestro grupo de revolución -90° en Y o alineamos el perfil para que phi=0 coincida con el eje +X!
  // En Three.js LatheGeometry: vertex = (r * sin(phi), y, r * cos(phi)).
  // Si rotamos los meshes de Lathe rotation.y = Math.PI / 2, entonces en phi=0:
  // x' = z = r, z' = -x = 0 -> ¡Empieza exactamente en el eje +X (plano XY) y gira alrededor de Y!
  profilePlaneGroup.add(baseProfileMesh);

  // Contorno del perfil generatriz en XY
  const borderPts = [];
  borderPts.push(new THREE.Vector3(cfg.a, 0, 0));
  borderPts.push(new THREE.Vector3(cfg.b, 0, 0));
  for (let i = 60; i >= 0; i--) {
    const x = cfg.a + ((cfg.b - cfg.a) * i) / 60;
    borderPts.push(new THREE.Vector3(x, cfg.h(x), 0));
  }
  borderPts.push(new THREE.Vector3(cfg.a, 0, 0));
  const borderLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(borderPts),
    new THREE.LineBasicMaterial({ color: 0x93c5fd })
  );
  profilePlaneGroup.add(borderLine);

  /* 2. Sólido continuo de revolución */
  if (state.showSolid && state.angleDeg > 0) {
    const lathePts = [];
    const samples = 64;
    lathePts.push(new THREE.Vector2(cfg.a, 0));
    lathePts.push(new THREE.Vector2(cfg.b, 0));
    for (let i = samples; i >= 0; i--) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
      lathePts.push(new THREE.Vector2(x, cfg.h(x)));
    }
    lathePts.push(new THREE.Vector2(cfg.a, 0));

    const segs = Math.max(12, Math.round((84 * phi) / (Math.PI * 2)));
    const solidGeom = new THREE.LatheGeometry(lathePts, segs, 0, phi);
    solidGeom.computeVertexNormals();

    const isTransparent = state.showSampleShell || state.showNShells;
    const solidMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      roughness: 0.25,
      metalness: 0.05,
      clearcoat: 0.4,
      transparent: true,
      opacity: isTransparent ? 0.36 : 0.84,
      side: THREE.DoubleSide,
      depthWrite: !isTransparent
    });

    const solidMesh = new THREE.Mesh(solidGeom, solidMat);
    solidMesh.rotation.y = Math.PI / 2;
    solidGroup.add(solidMesh);

    // Si el ángulo está entre 1° y 359°, añadimos la cara de corte frontal que gira con theta
    if (state.angleDeg < 360) {
      const movingCapGeom = createProfileCapShape(cfg, 50);
      const movingCapMat = new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        roughness: 0.35,
        transparent: true,
        opacity: isTransparent ? 0.55 : 0.92,
        side: THREE.DoubleSide
      });
      const movingCap = new THREE.Mesh(movingCapGeom, movingCapMat);
      // Con rotation.y = Math.PI/2 en Lathe, el ángulo phi corresponde a rotation.y = phi en un plano XY
      movingCap.rotation.y = phi;
      solidGroup.add(movingCap);
    }
  }

  /* 3. Suma discreta de N capas cilíndricas (Riemann 3D) */
  if (state.showNShells && state.angleDeg > 0) {
    const { shells } = computeRiemannShells(cfg, state.nShells);
    shells.forEach((sh, idx) => {
      if (sh.h <= 0.001) return;
      const geom = createHollowCylinderGeometry(sh.xLeft, sh.xRight, sh.h, phi, 56);
      const hue = 0.52 + (idx / Math.max(1, state.nShells)) * 0.12;
      const color = new THREE.Color().setHSL(hue, 0.78, 0.5);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.32,
        metalness: 0.08,
        transparent: true,
        opacity: state.showSampleShell ? 0.48 : 0.86,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.rotation.y = Math.PI / 2;
      nShellsGroup.add(mesh);

      // Borde superior de cada tubo para distinguir claramente las capas concéntricas
      const ringPts = [];
      const rRing = sh.xRight;
      const rSegs = Math.max(12, Math.round((48 * phi) / (Math.PI * 2)));
      for (let k = 0; k <= rSegs; k++) {
        const ang = (phi * k) / rSegs;
        ringPts.push(new THREE.Vector3(rRing * Math.cos(ang), sh.h, -rRing * Math.sin(ang)));
      }
      const ringLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ringPts),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })
      );
      nShellsGroup.add(ringLine);
    });
  }

  /* 4. Capa cilíndrica muestra destacada en x0 */
  if (state.showSampleShell) {
    const span = cfg.b - cfg.a;
    const dxVis = Math.max(span * 0.028, 0.08);
    const rIn = Math.max(cfg.a, state.x0 - dxVis * 0.5);
    const rOut = Math.min(cfg.b, state.x0 + dxVis * 0.5);
    const hVal = cfg.h(state.x0);

    if (hVal > 0.002 && state.angleDeg > 0) {
      const shellGeom = createHollowCylinderGeometry(rIn, rOut, hVal, phi, 72);
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0x78350f,
        emissiveIntensity: 0.28,
        roughness: 0.25,
        metalness: 0.1,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide
      });
      const shellMesh = new THREE.Mesh(shellGeom, shellMat);
      shellMesh.rotation.y = Math.PI / 2;
      sampleShellGroup.add(shellMesh);
    }

    // Franja generatriz vertical en ángulo 0 (siempre visible aunque angleDeg = 0)
    const stripShape = new THREE.Shape();
    stripShape.moveTo(rIn, 0);
    stripShape.lineTo(rOut, 0);
    stripShape.lineTo(rOut, Math.max(0.01, hVal));
    stripShape.lineTo(rIn, Math.max(0.01, hVal));
    stripShape.closePath();
    const stripMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(stripShape),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    stripMesh.position.z = 0.008;
    sampleShellGroup.add(stripMesh);

    // Línea de radio r = x0 desde el eje Y hasta la capa muestra
    const radPts = [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(state.x0, 0.02, 0)
    ];
    const radLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(radPts),
      new THREE.LineBasicMaterial({ color: 0xfde047 })
    );
    sampleShellGroup.add(radLine);
  }
}

function resetCameraForCase() {
  const cfg = CASES[state.currentCase];
  camera.position.copy(cfg.camPos);
  controls.target.copy(cfg.camTarget);
  controls.update();
}

/* =========================================================================
   LIENZO 2D: REGIÓN PLANA XY + FRANJA VERTICAL + PARTICIÓN DE RIEMANN
   ========================================================================= */
function draw2D() {
  const canvas = dom.canvas2D;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(300, rect.width);
  const H = Math.max(260, rect.height);

  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const cfg = CASES[state.currentCase];
  const pad = { left: 54, right: 26, top: 34, bottom: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const toX = (x) => pad.left + (x / cfg.xMax2D) * plotW;
  const toY = (y) => pad.top + plotH - (y / cfg.yMax2D) * plotH;

  // Cuadrícula suave
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  const xStep = cfg.id === 'a' ? 1 : 1;
  for (let gx = 0; gx <= Math.floor(cfg.xMax2D); gx += xStep) {
    const px = toX(gx);
    ctx.beginPath();
    ctx.moveTo(px, pad.top);
    ctx.lineTo(px, pad.top + plotH);
    ctx.stroke();
  }
  for (let gy = 0; gy <= Math.floor(cfg.yMax2D * 2) / 2; gy += 0.5) {
    const py = toY(gy);
    ctx.beginPath();
    ctx.moveTo(pad.left, py);
    ctx.lineTo(pad.left + plotW, py);
    ctx.stroke();
  }

  // En apartado b), sombreamos suavemente la franja del hueco interior [0, 1]
  if (cfg.a > 0) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
    ctx.fillRect(toX(0), pad.top, toX(cfg.a) - toX(0), plotH);
    ctx.fillStyle = '#e11d48';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hueco', (toX(0) + toX(cfg.a)) / 2, pad.top + 22);
    ctx.fillText('r = 1', (toX(0) + toX(cfg.a)) / 2, pad.top + 36);
  }

  // Área de la región acotada [a, b]
  ctx.beginPath();
  ctx.moveTo(toX(cfg.a), toY(0));
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const xv = cfg.a + ((cfg.b - cfg.a) * i) / steps;
    ctx.lineTo(toX(xv), toY(cfg.h(xv)));
  }
  ctx.lineTo(toX(cfg.b), toY(0));
  ctx.closePath();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
  ctx.fill();

  // Rectángulos de la partición en N franjas (Riemann)
  const { shells, dx } = computeRiemannShells(cfg, state.nShells);
  shells.forEach((sh) => {
    const x1 = toX(sh.xLeft);
    const x2 = toX(sh.xRight);
    const yTop = toY(sh.h);
    const yZero = toY(0);
    ctx.fillStyle = state.showNShells ? 'rgba(13, 148, 136, 0.24)' : 'rgba(148, 163, 184, 0.14)';
    ctx.strokeStyle = state.showNShells ? 'rgba(13, 148, 136, 0.65)' : 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1;
    ctx.fillRect(x1, yTop, Math.max(1, x2 - x1), yZero - yTop);
    ctx.strokeRect(x1, yTop, Math.max(1, x2 - x1), yZero - yTop);
  });

  // En apartado a), dibujamos la rama superior y = 2 + sqrt(x) punteada para conectar con el Paso 1
  if (cfg.upperBranch) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const xv = (cfg.xMax2D * i) / 80;
      const yv = cfg.upperBranch(xv);
      if (yv > cfg.yMax2D + 0.3) break;
      if (i === 0) ctx.moveTo(toX(xv), toY(yv));
      else ctx.lineTo(toX(xv), toY(yv));
    }
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '500 11px Inter, sans-serif';
    ctx.fillText('y₁ = 2 + √x (rama sup.)', toX(0.95), toY(2.98));
    ctx.restore();
  }

  // Líneas verticales de frontera x = a y x = b
  if (cfg.a > 0) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(cfg.a), toY(0));
    ctx.lineTo(toX(cfg.a), toY(cfg.h(cfg.a)));
    ctx.stroke();
    ctx.restore();
  }
  if (cfg.h(cfg.b) > 0.01) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(cfg.b), toY(0));
    ctx.lineTo(toX(cfg.b), toY(cfg.h(cfg.b)));
    ctx.stroke();
    ctx.restore();
  }

  // Curva principal y = h(x)
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const xv = (cfg.xMax2D * i) / 140;
    const yv = cfg.id === 'a' ? 2 - Math.sqrt(xv) : Math.cbrt(xv);
    const px = toX(xv);
    const py = toY(yv);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Eje X
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pad.left - 10, toY(0));
  ctx.lineTo(pad.left + plotW, toY(0));
  ctx.stroke();

  // Eje Y (Eje de giro destacado en verde)
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(toX(0), pad.top + plotH + 8);
  ctx.lineTo(toX(0), pad.top - 10);
  ctx.stroke();

  // Símbolo de giro en la punta del eje Y
  ctx.fillStyle = '#16a34a';
  ctx.font = '700 12px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('↻ Eje Y (giro)', toX(0) + 8, pad.top - 10);

  // Franja vertical destacada en x0
  if (state.showSampleShell) {
    const h0 = cfg.h(state.x0);
    const dxVisPx = Math.max(8, (dx / cfg.xMax2D) * plotW * 0.75);
    const cx = toX(state.x0);
    const yTop = toY(h0);
    const yBot = toY(0);

    ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);
    ctx.strokeRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);

    // Flecha horizontal del radio r(x0) = x0
    const yRad = yBot - Math.min(26, (yBot - yTop) * 0.35);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(toX(0), yRad);
    ctx.lineTo(cx, yRad);
    ctx.stroke();

    // Etiqueta r = x0
    ctx.fillStyle = '#92400e';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    if (cx - toX(0) > 48) {
      ctx.fillText(`r = ${fmt(state.x0)}`, (toX(0) + cx) / 2, yRad - 5);
    }

    // Etiqueta h(x0)
    ctx.textAlign = 'left';
    ctx.fillText(`h = ${fmt(h0)}`, cx + dxVisPx / 2 + 6, (yTop + yBot) / 2 + 4);
  }

  // Marcas numéricas en los ejes
  ctx.fillStyle = '#475569';
  ctx.font = '600 11px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  for (let gx = 0; gx <= Math.floor(cfg.xMax2D); gx += 1) {
    const px = toX(gx);
    ctx.fillText(String(gx), px, toY(0) + 18);
  }
  ctx.textAlign = 'right';
  for (let gy = 0.5; gy <= Math.floor(cfg.yMax2D * 2) / 2; gy += 0.5) {
    ctx.fillText(fmt(gy, 1), toX(0) - 8, toY(gy) + 4);
  }

  // Puntos clave destacados
  const keyPts = cfg.id === 'a'
    ? [{ x: 0, y: 2, label: 'A(0, 2)' }, { x: 4, y: 0, label: 'B(4, 0)' }]
    : [{ x: 1, y: 1, label: '(1, 1)' }, { x: 8, y: 2, label: '(8, 2)' }];

  keyPts.forEach((pt) => {
    const px = toX(pt.x);
    const py = toY(pt.y);
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11.5px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(pt.label, px + 7, py - 7);
  });

  ctx.restore();
}

/* =========================================================================
   LIENZO DIDÁCTICO: CORTAR Y DESENROLLAR LA CAPA CILÍNDRICA (2πr · h · dx)
   ========================================================================= */
function drawUnrolledShell() {
  const canvas = dom.canvasUnroll;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(300, rect.width);
  const H = Math.max(180, rect.height);

  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const cfg = CASES[state.currentCase];
  const r = state.x0;
  const h = cfg.h(r);
  const dx = (cfg.b - cfg.a) / state.nShells;
  const perim = 2 * Math.PI * r;
  const t = state.unrollProgress; // 0 = tubo cerrado, 1 = ortoedro desplegado

  // Izquierda: Mini cilindro isométrico con línea de corte
  const cylCx = W * 0.2;
  const cylCy = H * 0.56;
  const maxR = cfg.b;
  const rx = Math.max(14, (r / maxR) * Math.min(58, W * 0.12));
  const ry = rx * 0.36;
  const cylH = Math.max(12, (h / 2.2) * 86);

  // Cuerpo del tubo izquierdo
  ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.ellipse(cylCx, cylCy + cylH / 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(245, 158, 11, 0.48)';
  ctx.fillRect(cylCx - rx, cylCy - cylH / 2, rx * 2, cylH);

  ctx.beginPath();
  ctx.moveTo(cylCx - rx, cylCy - cylH / 2);
  ctx.lineTo(cylCx - rx, cylCy + cylH / 2);
  ctx.moveTo(cylCx + rx, cylCy - cylH / 2);
  ctx.lineTo(cylCx + rx, cylCy + cylH / 2);
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(cylCx, cylCy - cylH / 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hueco interior del tubo izquierdo
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(cylCx, cylCy - cylH / 2, Math.max(3, rx * 0.76), Math.max(2, ry * 0.76), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Línea roja de tijera (corte vertical)
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cylCx, cylCy - cylH / 2 + ry * 0.8);
  ctx.lineTo(cylCx, cylCy + cylH / 2 + ry * 0.8);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#475569';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tubo en x₀', cylCx, H - 14);

  // Flecha de transformación
  const arrowX1 = W * 0.34;
  const arrowX2 = W * 0.41;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(arrowX1, H * 0.5);
  ctx.lineTo(arrowX2, H * 0.5);
  ctx.lineTo(arrowX2 - 6, H * 0.5 - 5);
  ctx.moveTo(arrowX2, H * 0.5);
  ctx.lineTo(arrowX2 - 6, H * 0.5 + 5);
  ctx.stroke();

  // Derecha: Lámina rectangular desplegada (animada con unrollProgress t)
  const boxLeft = W * 0.46;
  const maxPlateW = W * 0.45;
  const maxPerim = 2 * Math.PI * cfg.b;
  const targetPlateW = Math.max(28, (perim / maxPerim) * maxPlateW);
  const currentPlateW = Math.max(16, targetPlateW * (0.15 + 0.85 * t));
  const plateH = cylH;
  const boxTop = cylCy - plateH / 2;
  const depthX = 10;
  const depthY = -7;

  // Cara superior 3D (espesor dx)
  ctx.fillStyle = '#fcd34d';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(boxLeft, boxTop);
  ctx.lineTo(boxLeft + depthX, boxTop + depthY);
  ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + depthY);
  ctx.lineTo(boxLeft + currentPlateW, boxTop);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cara lateral derecha 3D (espesor dx)
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(boxLeft + currentPlateW, boxTop);
  ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + depthY);
  ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + plateH + depthY);
  ctx.lineTo(boxLeft + currentPlateW, boxTop + plateH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cara frontal principal (2πr × h)
  ctx.fillStyle = 'rgba(245, 158, 11, 0.82)';
  ctx.fillRect(boxLeft, boxTop, currentPlateW, plateH);
  ctx.strokeRect(boxLeft, boxTop, currentPlateW, plateH);

  // Cotas de la lámina desplegada
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 11.5px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Largo = 2πr = ${fmt(perim)} u`,
    boxLeft + currentPlateW / 2,
    boxTop + plateH + 20
  );

  ctx.textAlign = 'left';
  ctx.fillText(
    `h = ${fmt(h)}`,
    boxLeft + currentPlateW + depthX + 6,
    boxTop + plateH / 2 + 4
  );

  ctx.fillStyle = '#b45309';
  ctx.font = '700 11px JetBrains Mono, monospace';
  ctx.fillText(
    `Δx = ${fmt(dx)}`,
    boxLeft + currentPlateW + depthX - 8,
    boxTop + depthY - 5
  );

  ctx.restore();

  // Tira inferior con cálculo numérico de esta capa
  const dV = perim * h * dx;
  dom.shellLiveFormula.innerHTML = `
    <div>
      <strong>Capa en x₀ = ${fmt(r)}:</strong>
      radio <code>r = ${fmt(r)}</code> ·
      altura <code>h = ${fmt(h)}</code> ·
      perímetro <code>2πr = ${fmt(perim)}</code> ·
      grosor <code>Δx = ${fmt(dx)}</code>
    </div>
    <div style="font-family:var(--mono); font-weight:800; color:#b45309;">
      ΔV ≈ ${fmt(perim)} × ${fmt(h)} × ${fmt(dx)} = ${fmt(dV, 3)} u³
    </div>
  `;
}

/* =========================================================================
   INTERACCIÓN DIRECTA EN EL LIENZO 2D (ARRASTRAR LA FRANJA x0)
   ========================================================================= */
function setup2DCanvasDragging() {
  let dragging = false;

  const updateXFromPointer = (clientX) => {
    const rect = dom.canvas2D.getBoundingClientRect();
    const cfg = CASES[state.currentCase];
    const padLeft = 54;
    const padRight = 26;
    const plotW = rect.width - padLeft - padRight;
    const relX = clientX - rect.left - padLeft;
    const rawX = (relX / plotW) * cfg.xMax2D;
    const margin = (cfg.b - cfg.a) * 0.01;
    const clamped = Math.min(cfg.b - margin, Math.max(cfg.a + margin, rawX));
    state.x0 = clamped;
    state.animatingScanX = false;
    dom.btnScanX.textContent = '⇄ Barrer capas de a hasta b';
    dom.sliderX0.value = String(clamped);
    syncUIAndRedraw();
  };

  dom.canvas2D.addEventListener('pointerdown', (e) => {
    dragging = true;
    dom.canvas2D.setPointerCapture(e.pointerId);
    updateXFromPointer(e.clientX);
  });

  dom.canvas2D.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateXFromPointer(e.clientX);
  });

  dom.canvas2D.addEventListener('pointerup', () => {
    dragging = false;
  });
}

/* =========================================================================
   ACTUALIZACIÓN DE INDICADORES, TEXTOS Y VISTAS
   ========================================================================= */
function syncUIAndRedraw() {
  const cfg = CASES[state.currentCase];
  const { sum } = computeRiemannShells(cfg, state.nShells);
  const relErr = Math.abs(sum - cfg.exactVol) / cfg.exactVol * 100;
  const sweptFraction = state.angleDeg / 360;
  const sweptVol = cfg.exactVol * sweptFraction;

  // Etiquetas de controles
  dom.lblAngle.textContent = `${Math.round(state.angleDeg)}°`;
  dom.lblX0.textContent = `x₀ = ${fmt(state.x0)}`;
  dom.lblN.textContent = `N = ${state.nShells} ${state.nShells === 1 ? 'capa' : 'capas'}`;

  // KPIs de volumen
  dom.activeCasePill.textContent = cfg.title;
  dom.kpiExact.textContent = `${fmt(cfg.exactVol)} u³`;
  dom.kpiExactFrac.textContent = `Valor exacto: ${cfg.exactFracText}`;

  dom.kpiRiemann.textContent = `${fmt(sum)} u³`;
  dom.kpiRiemannSub.textContent = `N = ${state.nShells} capas · Error: ${fmt(relErr, 2)}%`;

  dom.kpiSwept.textContent = `${fmt(sweptVol)} u³`;
  dom.kpiSweptSub.textContent = `Giro actual: ${Math.round(state.angleDeg)}° (${Math.round(sweptFraction * 100)}%)`;

  // Overlays informativos en los lienzos
  dom.overlay2DInfo.textContent = `Franja en x₀ = ${fmt(state.x0)} · r = ${fmt(state.x0)} · h = ${fmt(cfg.h(state.x0))}`;
  dom.overlay3DInfo.textContent = state.angleDeg >= 360
    ? `Sólido completo (360°) · V = ${fmt(cfg.exactVol)} u³`
    : `Revolución parcial (${Math.round(state.angleDeg)}°) · V(θ) = ${fmt(sweptVol)} u³`;

  dom.holeIndicator.style.display = cfg.a > 0 ? 'inline-flex' : 'none';

  draw2D();
  drawUnrolledShell();
  rebuild3DMeshes();
}

function switchCase(caseId) {
  state.currentCase = caseId;
  const cfg = CASES[caseId];

  // Detener animaciones en curso
  state.animatingSweep = false;
  state.animatingScanX = false;
  dom.btnPlaySweep.textContent = '▶ Animar revolución (0° → 360°)';
  dom.btnScanX.textContent = '⇄ Barrer capas de a hasta b';

  // Ajustar rango del slider x0 al nuevo intervalo [a, b]
  const margin = (cfg.b - cfg.a) * 0.012;
  dom.sliderX0.min = (cfg.a + margin).toFixed(3);
  dom.sliderX0.max = (cfg.b - margin).toFixed(3);
  state.x0 = cfg.defaultX0;
  dom.sliderX0.value = String(state.x0);

  // Pestañas activas
  dom.tabA.classList.toggle('active', caseId === 'a');
  dom.tabB.classList.toggle('active', caseId === 'b');

  // Tabla comparativa resaltada
  const rows = dom.comparisonTable.querySelectorAll('tbody tr');
  rows.forEach((tr) => {
    tr.classList.toggle('active-col-a', caseId === 'a');
    tr.classList.toggle('active-col-b', caseId === 'b');
  });

  // Paso a paso correspondiente
  dom.walkthroughTitle.textContent = `Resolución Paso a Paso · ${cfg.title}`;
  dom.stepsCaseA.style.display = caseId === 'a' ? 'flex' : 'none';
  dom.stepsCaseB.style.display = caseId === 'b' ? 'flex' : 'none';

  // Actualizar badge 2D con KaTeX
  dom.badge2DFunc.innerHTML = cfg.funcBadgeLatex;
  if (window.renderMathInElement) {
    window.renderMathInElement(dom.badge2DFunc, {
      delimiters: [{ left: '\\(', right: '\\)', display: false }]
    });
  }

  buildHelpers3D(cfg);
  resetCameraForCase();
  syncUIAndRedraw();
}

/* =========================================================================
   EVENTOS DE CONTROLES Y BUCLE DE ANIMACIÓN
   ========================================================================= */
function bindEvents() {
  dom.tabA.addEventListener('click', () => switchCase('a'));
  dom.tabB.addEventListener('click', () => switchCase('b'));

  dom.sliderAngle.addEventListener('input', (e) => {
    state.animatingSweep = false;
    dom.btnPlaySweep.textContent = '▶ Animar revolución (0° → 360°)';
    state.angleDeg = Number(e.target.value);
    syncUIAndRedraw();
  });

  dom.btnPlaySweep.addEventListener('click', () => {
    if (state.animatingSweep) {
      state.animatingSweep = false;
      dom.btnPlaySweep.textContent = '▶ Animar revolución (0° → 360°)';
    } else {
      if (state.angleDeg >= 359) state.angleDeg = 0;
      state.animatingSweep = true;
      dom.btnPlaySweep.textContent = '⏸ Pausar revolución';
    }
  });

  dom.btnCutaway.addEventListener('click', () => {
    state.animatingSweep = false;
    dom.btnPlaySweep.textContent = '▶ Animar revolución (0° → 360°)';
    state.angleDeg = state.angleDeg === 270 ? 360 : 270;
    dom.sliderAngle.value = String(state.angleDeg);
    syncUIAndRedraw();
  });

  dom.sliderX0.addEventListener('input', (e) => {
    state.animatingScanX = false;
    dom.btnScanX.textContent = '⇄ Barrer capas de a hasta b';
    state.x0 = Number(e.target.value);
    syncUIAndRedraw();
  });

  dom.btnScanX.addEventListener('click', () => {
    state.animatingScanX = !state.animatingScanX;
    state.showSampleShell = true;
    dom.chkSampleShell.checked = true;
    dom.btnScanX.textContent = state.animatingScanX
      ? '⏸ Pausar barrido de capas'
      : '⇄ Barrer capas de a hasta b';
  });

  dom.sliderN.addEventListener('input', (e) => {
    state.nShells = Number(e.target.value);
    syncUIAndRedraw();
  });

  dom.btnToggleShells.addEventListener('click', () => {
    state.showNShells = !state.showNShells;
    dom.chkNShells.checked = state.showNShells;
    syncUIAndRedraw();
  });

  dom.chkSolid.addEventListener('change', (e) => {
    state.showSolid = e.target.checked;
    syncUIAndRedraw();
  });

  dom.chkSampleShell.addEventListener('change', (e) => {
    state.showSampleShell = e.target.checked;
    syncUIAndRedraw();
  });

  dom.chkNShells.addEventListener('change', (e) => {
    state.showNShells = e.target.checked;
    syncUIAndRedraw();
  });

  dom.chkAutorotate.addEventListener('change', (e) => {
    state.autoRotateCam = e.target.checked;
    controls.autoRotate = state.autoRotateCam;
  });

  dom.btnResetCam.addEventListener('click', () => {
    resetCameraForCase();
  });

  dom.btnAnimateUnroll.addEventListener('click', () => {
    state.unrollProgress = 0;
    state.animatingUnroll = true;
  });

  window.addEventListener('resize', () => {
    const w = dom.container3D.clientWidth;
    const h = dom.container3D.clientHeight;
    if (w && h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    draw2D();
    drawUnrolledShell();
  });
}

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  let needsSync = false;

  // Animación del giro de revolución 0° -> 360°
  if (state.animatingSweep) {
    state.angleDeg += dt * 95; // ~3.8 segundos para vuelta completa
    if (state.angleDeg >= 360) {
      state.angleDeg = 360;
      state.animatingSweep = false;
      dom.btnPlaySweep.textContent = '▶ Animar revolución (0° → 360°)';
    }
    dom.sliderAngle.value = String(Math.round(state.angleDeg));
    needsSync = true;
  }

  // Animación de barrido de la capa cilíndrica desde x = a hasta x = b
  if (state.animatingScanX) {
    const cfg = CASES[state.currentCase];
    const span = cfg.b - cfg.a;
    const margin = span * 0.015;
    state.x0 += state.scanDirection * dt * (span * 0.32);
    if (state.x0 >= cfg.b - margin) {
      state.x0 = cfg.b - margin;
      state.scanDirection = -1;
    } else if (state.x0 <= cfg.a + margin) {
      state.x0 = cfg.a + margin;
      state.scanDirection = 1;
    }
    dom.sliderX0.value = String(state.x0);
    needsSync = true;
  }

  // Animación de corte y desenrollado de la capa
  if (state.animatingUnroll) {
    state.unrollProgress += dt * 1.15;
    if (state.unrollProgress >= 1) {
      state.unrollProgress = 1;
      state.animatingUnroll = false;
    }
    drawUnrolledShell();
  }

  if (needsSync) {
    syncUIAndRedraw();
  }

  controls.update();
  renderer.render(scene, camera);
}

/* =========================================================================
   ARRANQUE INICIAL
   ========================================================================= */
function initApp() {
  // Renderizar fórmulas LaTeX con KaTeX cuando haya cargado
  const tryRenderKatex = () => {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false
      });
    } else {
      setTimeout(tryRenderKatex, 80);
    }
  };
  tryRenderKatex();

  init3D();
  bindEvents();
  setup2DCanvasDragging();
  switchCase('a');
  requestAnimationFrame(animate);
}

initApp();
