import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================================
   CONFIGURACIÓN MATEMÁTICA DE LOS 3 EJERCICIOS (CAPAS EN Y + ARANDELAS EN X)
   ========================================================================= */
const X_LIMIT_2A = 2 / Math.sqrt(3); // ≈ 1.154700538

const CASES = {
  a: {
    id: 'a',
    method: 'shells', // Giro eje Y -> Capas cilíndricas
    axis: 'Y',
    title: 'Ejercicio 1a',
    funcBadgeText: 'y = 2 − √x',
    a: 0,
    b: 4,
    xMin2D: 0,
    xMax2D: 4.8,
    yMax2D: 3.2,
    defaultX0: 1.6,
    exactVol: (32 * Math.PI) / 5, // 20.10619...
    exactFracText: '32π / 5',
    h: (x) => Math.max(0, 2 - Math.sqrt(Math.max(0, x))),
    upperBranch: (x) => 2 + Math.sqrt(Math.max(0, x)),
    camPos: new THREE.Vector3(6.2, 4.3, 6.8),
    camTarget: new THREE.Vector3(0, 0.9, 0),
    gridSize: 10
  },
  b: {
    id: 'b',
    method: 'shells', // Giro eje Y -> Capas cilíndricas
    axis: 'Y',
    title: 'Ejercicio 1b',
    funcBadgeText: 'y = ∛x',
    a: 1,
    b: 8,
    xMin2D: 0,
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
  },
  '2a': {
    id: '2a',
    method: 'washers', // Giro eje X -> Arandelas (discos perforados)
    axis: 'X',
    title: 'Ejercicio 2a',
    funcBadgeText: 'f(x) = 3x² , y = 4',
    a: -X_LIMIT_2A,
    b: X_LIMIT_2A,
    xMin2D: -1.6,
    xMax2D: 1.6,
    yMax2D: 4.8,
    defaultX0: 0.55,
    exactVol: (256 * Math.PI) / (5 * Math.sqrt(3)), // ≈ 92.87966...
    exactFracText: '256√3π / 15',
    R: () => 4,
    r: (x) => Math.min(4, 3 * x * x),
    camPos: new THREE.Vector3(5.6, 5.2, 8.8),
    camTarget: new THREE.Vector3(0, 0.4, 0),
    gridSize: 12
  }
};

/* =========================================================================
   ESTADO REACTIVO DE LA APLICACIÓN
   ========================================================================= */
const state = {
  currentCase: 'a',
  angleDeg: 360,
  x0: 1.6,
  nShells: 10,
  showSolid: true,
  showSampleShell: true,
  showNShells: false,
  autoRotateCam: true,

  animatingSweep: false,
  animatingScanX: false,
  scanDirection: 1,

  unrollProgress: 1,
  animatingUnroll: false,

  // Animación del desglose de arandela (0 = disco grande, 0.45 = marcar hueco, 1 = extraer cilindro interior)
  washerPhase: 1,
  animatingWasher: false
};

function fmt(num, digits = 2) {
  return num.toFixed(digits).replace('.', ',');
}

/* =========================================================================
   REFERENCIAS DEL DOM
   ========================================================================= */
const dom = {
  tabA: document.getElementById('tab-a'),
  tabB: document.getElementById('tab-b'),
  tab2A: document.getElementById('tab-2a'),

  methodCardTitle: document.getElementById('method-card-title'),
  methodCardPill: document.getElementById('method-card-pill'),
  methodCardDesc: document.getElementById('method-card-desc'),
  formulaShellWrap: document.getElementById('formula-shell-wrap'),
  formulaWasherWrap: document.getElementById('formula-washer-wrap'),

  activeCasePill: document.getElementById('active-case-pill'),
  kpiExact: document.getElementById('kpi-exact'),
  kpiExactFrac: document.getElementById('kpi-exact-frac'),
  kpiNLabel: document.getElementById('kpi-n-label'),
  kpiRiemann: document.getElementById('kpi-riemann'),
  kpiRiemannSub: document.getElementById('kpi-riemann-sub'),
  kpiSwept: document.getElementById('kpi-swept'),
  kpiSweptSub: document.getElementById('kpi-swept-sub'),

  ctrlRotTitle: document.getElementById('ctrl-rot-title'),
  ctrlX0Title: document.getElementById('ctrl-x0-title'),
  ctrlNTitle: document.getElementById('ctrl-n-title'),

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
  chkSampleText: document.getElementById('chk-sample-text'),
  chkNShells: document.getElementById('chk-n-shells'),
  chkNText: document.getElementById('chk-n-text'),
  chkAutorotate: document.getElementById('chk-autorotate'),
  btnResetCam: document.getElementById('btn-reset-cam'),

  canvas2D: document.getElementById('canvas-2d'),
  badge2DFunc: document.getElementById('badge-2d-func'),
  overlay2DInfo: document.getElementById('overlay-2d-info'),
  legAxis2D: document.getElementById('leg-axis-2d'),

  container3D: document.getElementById('container-3d'),
  overlay3DInfo: document.getElementById('overlay-3d-info'),
  legAxis3D: document.getElementById('leg-axis-3d'),
  legPiece3D: document.getElementById('leg-piece-3d'),
  holeIndicator: document.getElementById('hole-indicator'),

  anatomyTitle: document.getElementById('anatomy-title'),
  anatomyDesc: document.getElementById('anatomy-desc'),
  canvasUnroll: document.getElementById('canvas-unroll'),
  btnAnimateUnroll: document.getElementById('btn-animate-unroll'),
  washerPhaseControls: document.getElementById('washer-phase-controls'),
  sliderWasherPhase: document.getElementById('slider-washer-phase'),
  lblWasherPhase: document.getElementById('lbl-washer-phase'),
  phasePills: document.querySelectorAll('.phase-pill'),
  shellLiveFormula: document.getElementById('shell-live-formula'),

  comparisonTable: document.getElementById('comparison-table'),
  walkthroughTitle: document.getElementById('walkthrough-title'),
  stepsCaseA: document.getElementById('steps-case-a'),
  stepsCaseB: document.getElementById('steps-case-b'),
  stepsCase2A: document.getElementById('steps-case-2a')
};

/* =========================================================================
   SUMA DE RIEMANN (CAPAS CILÍNDRICAS O ARANDELAS SEGÚN EL CASO)
   ========================================================================= */
function computeRiemannPieces(cfg, n) {
  const dx = (cfg.b - cfg.a) / n;
  let sum = 0;
  const pieces = [];

  for (let i = 0; i < n; i++) {
    const xLeft = cfg.a + i * dx;
    const xRight = xLeft + dx;
    const xMid = 0.5 * (xLeft + xRight);

    if (cfg.method === 'shells') {
      const r = xMid;
      const h = cfg.h(xMid);
      const dV = 2 * Math.PI * r * h * dx;
      sum += dV;
      pieces.push({ xLeft, xRight, xMid, r, h, dx, dV });
    } else {
      const R = cfg.R(xMid);
      const r = cfg.r(xMid);
      const dV = Math.PI * (R * R - r * r) * dx;
      sum += dV;
      pieces.push({ xLeft, xRight, xMid, R, r, dx, dV });
    }
  }
  return { sum, dx, pieces };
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
  dom.container3D.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = state.autoRotateCam;
  controls.autoRotateSpeed = 0.85;

  const ambient = new THREE.AmbientLight(0xffffff, 0.74);
  scene.add(ambient);

  const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
  dir1.position.set(10, 16, 12);
  scene.add(dir1);

  const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.55);
  dir2.position.set(-12, 8, -10);
  scene.add(dir2);

  const dir3 = new THREE.DirectionalLight(0xfde68a, 0.35);
  dir3.position.set(0, -10, 6);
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

/* Geometría para CAPAS alrededor del eje Y (tubo vertical entre rInner y rOuter de altura height) */
function createHollowCylinderY(rInner, rOuter, height, phiLength, radialSegs = 64) {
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

/* Geometría general de REVOLUCIÓN ALREDEDOR DEL EJE X a partir de un polígono cerrado (x, y) en el plano XY */
function createRevolveAroundXGeometry(xyLoop, phiLength, angularSegs = 72) {
  const segs = Math.max(8, Math.round((angularSegs * phiLength) / (Math.PI * 2)));
  const nPts = xyLoop.length;
  const positions = [];
  const indices = [];

  // Cuando theta = 0, el punto (x, y) está en (x, y, 0) -> ¡Coincide exacto con el plano XY vertical!
  // Al girar ángulo theta alrededor del eje X: (x, y * cos(theta), y * sin(theta))
  for (let s = 0; s <= segs; s++) {
    const theta = (phiLength * s) / segs;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let p = 0; p < nPts; p++) {
      const pt = xyLoop[p];
      positions.push(pt.x, pt.y * cosT, pt.y * sinT);
    }
  }

  for (let s = 0; s < segs; s++) {
    for (let p = 0; p < nPts - 1; p++) {
      const a = s * nPts + p;
      const b = (s + 1) * nPts + p;
      const c = (s + 1) * nPts + (p + 1);
      const d = s * nPts + (p + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/* Geometría de una ARANDELA 3D (moneda con agujero) centrada en el eje X entre xLeft y xRight, con radios rIn y rOut */
function createWasherXGeometry(xLeft, xRight, rIn, rOut, phiLength, angularSegs = 64) {
  const rInner = Math.max(0.001, rIn);
  const rOuter = Math.max(rInner + 0.003, rOut);
  const loop = [
    { x: xLeft, y: rInner },
    { x: xRight, y: rInner },
    { x: xRight, y: rOuter },
    { x: xLeft, y: rOuter },
    { x: xLeft, y: rInner }
  ];
  return createRevolveAroundXGeometry(loop, phiLength, angularSegs);
}

/* Tapas planas meridianas para cerrar cortes (< 360°) */
function createCapShapeShells(cfg, samples = 50) {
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

function createCapShapeWashers(cfg, samples = 60) {
  const shape = new THREE.Shape();
  // Borde superior y = R(x) = 4 desde a hasta b
  shape.moveTo(cfg.a, cfg.R(cfg.a));
  shape.lineTo(cfg.b, cfg.R(cfg.b));
  // Borde inferior y = r(x) = 3x² desde b de vuelta hasta a
  for (let i = samples; i >= 0; i--) {
    const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
    shape.lineTo(x, cfg.r(x));
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function buildHelpers3D(cfg) {
  clearGroup(helpersGroup);

  const grid = new THREE.GridHelper(cfg.gridSize, cfg.gridSize, 0x334155, 0x1e293b);
  grid.position.y = cfg.axis === 'X' ? -4.2 : -0.005;
  helpersGroup.add(grid);

  const greenAxisMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x14532d,
    roughness: 0.3
  });

  if (cfg.axis === 'Y') {
    // Eje Y es el eje de giro (verde brillante vertical)
    const yHeight = 3.5;
    const yAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, yHeight + 0.8, 16), greenAxisMat);
    yAxis.position.y = (yHeight - 0.4) / 2;
    helpersGroup.add(yAxis);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 20), greenAxisMat);
    cone.position.y = yHeight + 0.05;
    helpersGroup.add(cone);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.025, 12, 40, Math.PI * 1.55),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yHeight - 0.35;
    helpersGroup.add(ring);

    // Eje X de referencia
    const xLen = cfg.b + 1.2;
    const xLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.005, 0), new THREE.Vector3(xLen, 0.005, 0)]),
      new THREE.LineBasicMaterial({ color: 0x94a3b8 })
    );
    helpersGroup.add(xLine);

    if (cfg.a > 0) {
      const holeRing = new THREE.Mesh(
        new THREE.RingGeometry(cfg.a - 0.03, cfg.a + 0.03, 64),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
      );
      holeRing.rotation.x = -Math.PI / 2;
      holeRing.position.y = 0.01;
      helpersGroup.add(holeRing);
    }
  } else {
    // Eje X es el eje de giro (verde brillante horizontal)
    const xTotal = 6.2;
    const xAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, xTotal, 16), greenAxisMat);
    xAxis.rotation.z = -Math.PI / 2;
    helpersGroup.add(xAxis);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 20), greenAxisMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = xTotal / 2 + 0.1;
    helpersGroup.add(cone);

    // Anillo indicador de giro alrededor del eje X
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.028, 12, 40, Math.PI * 1.55),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.x = xTotal / 2 - 0.55;
    helpersGroup.add(ring);

    // Eje Y vertical de referencia en x = 0
    const yLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -4.2, 0), new THREE.Vector3(0, 4.7, 0)]),
      new THREE.LineBasicMaterial({ color: 0x94a3b8 })
    );
    helpersGroup.add(yLine);
  }
}

function rebuild3DMeshes() {
  const cfg = CASES[state.currentCase];
  const phi = THREE.MathUtils.degToRad(Math.max(0.5, state.angleDeg));

  clearGroup(solidGroup);
  clearGroup(nShellsGroup);
  clearGroup(sampleShellGroup);
  clearGroup(profilePlaneGroup);

  if (cfg.method === 'shells') {
    /* ==================== MODO CAPAS CILÍNDRICAS (EJE Y) ==================== */
    const baseCapGeom = createCapShapeShells(cfg, 60);
    const basePlaneMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: state.angleDeg < 15 ? 0.55 : 0.22,
      side: THREE.DoubleSide
    });
    profilePlaneGroup.add(new THREE.Mesh(baseCapGeom, basePlaneMat));

    const borderPts = [new THREE.Vector3(cfg.a, 0, 0), new THREE.Vector3(cfg.b, 0, 0)];
    for (let i = 60; i >= 0; i--) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / 60;
      borderPts.push(new THREE.Vector3(x, cfg.h(x), 0));
    }
    borderPts.push(new THREE.Vector3(cfg.a, 0, 0));
    profilePlaneGroup.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPts), new THREE.LineBasicMaterial({ color: 0x93c5fd }))
    );

    if (state.showSolid && state.angleDeg > 0) {
      const lathePts = [new THREE.Vector2(cfg.a, 0), new THREE.Vector2(cfg.b, 0)];
      const samples = 64;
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

      if (state.angleDeg < 360) {
        const movingCap = new THREE.Mesh(
          createCapShapeShells(cfg, 50),
          new THREE.MeshStandardMaterial({
            color: 0x60a5fa,
            roughness: 0.35,
            transparent: true,
            opacity: isTransparent ? 0.55 : 0.92,
            side: THREE.DoubleSide
          })
        );
        movingCap.rotation.y = phi;
        solidGroup.add(movingCap);
      }
    }

    if (state.showNShells && state.angleDeg > 0) {
      const { pieces } = computeRiemannPieces(cfg, state.nShells);
      pieces.forEach((sh, idx) => {
        if (sh.h <= 0.001) return;
        const geom = createHollowCylinderY(sh.xLeft, sh.xRight, sh.h, phi, 56);
        const hue = 0.52 + (idx / Math.max(1, state.nShells)) * 0.12;
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(hue, 0.78, 0.5),
          roughness: 0.32,
          metalness: 0.08,
          transparent: true,
          opacity: state.showSampleShell ? 0.48 : 0.86,
          side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.rotation.y = Math.PI / 2;
        nShellsGroup.add(mesh);
      });
    }

    if (state.showSampleShell) {
      const span = cfg.b - cfg.a;
      const dxVis = Math.max(span * 0.028, 0.08);
      const rIn = Math.max(cfg.a, state.x0 - dxVis * 0.5);
      const rOut = Math.min(cfg.b, state.x0 + dxVis * 0.5);
      const hVal = cfg.h(state.x0);

      if (hVal > 0.002 && state.angleDeg > 0) {
        const shellMesh = new THREE.Mesh(
          createHollowCylinderY(rIn, rOut, hVal, phi, 72),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0x78350f,
            emissiveIntensity: 0.28,
            roughness: 0.25,
            metalness: 0.1,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide
          })
        );
        shellMesh.rotation.y = Math.PI / 2;
        sampleShellGroup.add(shellMesh);
      }
    }
  } else {
    /* ==================== MODO ARANDELAS (GIRO ALREDEDOR DEL EJE X) ==================== */
    // 1. Perfil plano generatriz en XY (entre y = 3x² e y = 4)
    const baseCapGeom = createCapShapeWashers(cfg, 60);
    profilePlaneGroup.add(
      new THREE.Mesh(
        baseCapGeom,
        new THREE.MeshBasicMaterial({
          color: 0x60a5fa,
          transparent: true,
          opacity: state.angleDeg < 15 ? 0.6 : 0.25,
          side: THREE.DoubleSide
        })
      )
    );

    const borderPts = [
      new THREE.Vector3(cfg.a, 4, 0),
      new THREE.Vector3(cfg.b, 4, 0)
    ];
    for (let i = 60; i >= 0; i--) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / 60;
      borderPts.push(new THREE.Vector3(x, cfg.r(x), 0));
    }
    borderPts.push(new THREE.Vector3(cfg.a, 4, 0));
    profilePlaneGroup.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPts), new THREE.LineBasicMaterial({ color: 0x93c5fd }))
    );

    // 2. Sólido continuo girado alrededor del eje X (exterior cilindro radio 4, interior paraboloide radio 3x²)
    if (state.showSolid && state.angleDeg > 0) {
      const loop = [];
      const samples = 64;
      loop.push({ x: cfg.a, y: 4 });
      loop.push({ x: cfg.b, y: 4 });
      for (let i = samples; i >= 0; i--) {
        const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
        loop.push({ x, y: cfg.r(x) });
      }
      loop.push({ x: cfg.a, y: 4 });

      const solidGeom = createRevolveAroundXGeometry(loop, phi, 80);
      const isTransparent = state.showSampleShell || state.showNShells;
      const solidMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b82f6,
        roughness: 0.25,
        metalness: 0.05,
        clearcoat: 0.35,
        transparent: true,
        opacity: isTransparent ? 0.34 : 0.84,
        side: THREE.DoubleSide,
        depthWrite: !isTransparent
      });
      solidGroup.add(new THREE.Mesh(solidGeom, solidMat));

      // Tapa frontal que gira alrededor del eje X cuando angleDeg < 360
      if (state.angleDeg < 360) {
        const movingCap = new THREE.Mesh(
          createCapShapeWashers(cfg, 50),
          new THREE.MeshStandardMaterial({
            color: 0x60a5fa,
            roughness: 0.35,
            transparent: true,
            opacity: isTransparent ? 0.55 : 0.92,
            side: THREE.DoubleSide
          })
        );
        movingCap.rotation.x = phi;
        solidGroup.add(movingCap);
      }
    }

    // 3. Suma de N Arandelas apiladas a lo largo del eje X
    if (state.showNShells && state.angleDeg > 0) {
      const { pieces } = computeRiemannPieces(cfg, state.nShells);
      pieces.forEach((wsh, idx) => {
        if (wsh.R - wsh.r <= 0.005) return;
        const geom = createWasherXGeometry(wsh.xLeft, wsh.xRight, wsh.r, wsh.R, phi, 56);
        const hue = 0.56 + (idx / Math.max(1, state.nShells)) * 0.14;
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(hue, 0.76, 0.52),
          roughness: 0.32,
          metalness: 0.08,
          transparent: true,
          opacity: state.showSampleShell ? 0.45 : 0.88,
          side: THREE.DoubleSide
        });
        nShellsGroup.add(new THREE.Mesh(geom, mat));
      });
    }

    // 4. Arandela muestra destacada en x0 (moneda naranja con agujero central r = 3x₀² y borde exterior R = 4)
    if (state.showSampleShell) {
      const span = cfg.b - cfg.a;
      const dxVis = Math.max(span * 0.035, 0.075);
      const xL = Math.max(cfg.a, state.x0 - dxVis * 0.5);
      const xR = Math.min(cfg.b, state.x0 + dxVis * 0.5);
      const rIn = cfg.r(state.x0);
      const rOut = cfg.R(state.x0);

      if (rOut - rIn > 0.005 && state.angleDeg > 0) {
        const washerGeom = createWasherXGeometry(xL, xR, rIn, rOut, phi, 72);
        const washerMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0x78350f,
          emissiveIntensity: 0.3,
          roughness: 0.24,
          metalness: 0.1,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide
        });
        sampleShellGroup.add(new THREE.Mesh(washerGeom, washerMat));

        // Tapas laterales de la arandela si phi < 2π para que se vea sólida la moneda cortada
        if (state.angleDeg < 360) {
          const rectShape = new THREE.Shape();
          rectShape.moveTo(xL, rIn);
          rectShape.lineTo(xR, rIn);
          rectShape.lineTo(xR, rOut);
          rectShape.lineTo(xL, rOut);
          rectShape.closePath();
          const capEnd = new THREE.Mesh(
            new THREE.ShapeGeometry(rectShape),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
          );
          capEnd.rotation.x = phi;
          sampleShellGroup.add(capEnd);
        }
      }

      // Franja vertical generatriz en ángulo 0 y líneas de radio R y r desde el eje X
      const stripShape = new THREE.Shape();
      stripShape.moveTo(xL, rIn);
      stripShape.lineTo(xR, rIn);
      stripShape.lineTo(xR, rOut);
      stripShape.lineTo(xL, rOut);
      stripShape.closePath();
      const stripMesh = new THREE.Mesh(
        new THREE.ShapeGeometry(stripShape),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
      );
      stripMesh.position.z = 0.01;
      sampleShellGroup.add(stripMesh);

      // Línea punteada/sólida desde el eje X (y=0) hasta y = rIn para mostrar el hueco interior r
      const rLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(state.x0, 0, 0.02),
          new THREE.Vector3(state.x0, rIn, 0.02)
        ]),
        new THREE.LineBasicMaterial({ color: 0xf43f5e })
      );
      sampleShellGroup.add(rLine);
    }
  }
}

function resetCameraForCase() {
  const cfg = CASES[state.currentCase];
  camera.position.copy(cfg.camPos);
  controls.target.copy(cfg.camTarget);
  controls.update();
}

/* =========================================================================
   LIENZO 2D: REGIÓN PLANA XY + FRANJA VERTICAL + RADIOS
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
  const pad = { left: 48, right: 28, top: 34, bottom: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const toX = (x) => pad.left + ((x - cfg.xMin2D) / (cfg.xMax2D - cfg.xMin2D)) * plotW;
  const toY = (y) => pad.top + plotH - (y / cfg.yMax2D) * plotH;

  // Cuadrícula
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  const xStartGrid = Math.ceil(cfg.xMin2D);
  const xEndGrid = Math.floor(cfg.xMax2D);
  const xStep = cfg.method === 'washers' ? 0.5 : 1;
  for (let gx = Math.ceil(cfg.xMin2D * 2) / 2; gx <= cfg.xMax2D; gx += xStep) {
    const px = toX(gx);
    ctx.beginPath();
    ctx.moveTo(px, pad.top);
    ctx.lineTo(px, pad.top + plotH);
    ctx.stroke();
  }
  const yStep = cfg.method === 'washers' ? 1 : 0.5;
  for (let gy = 0; gy <= cfg.yMax2D; gy += yStep) {
    const py = toY(gy);
    ctx.beginPath();
    ctx.moveTo(pad.left, py);
    ctx.lineTo(pad.left + plotW, py);
    ctx.stroke();
  }

  if (cfg.method === 'shells') {
    /* ---------- DIBUJO 2D PARA CAPAS (EJERCICIOS 1a y 1b) ---------- */
    if (cfg.a > 0) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
      ctx.fillRect(toX(0), pad.top, toX(cfg.a) - toX(0), plotH);
      ctx.fillStyle = '#e11d48';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hueco r=1', (toX(0) + toX(cfg.a)) / 2, pad.top + 22);
    }

    // Región acotada
    ctx.beginPath();
    ctx.moveTo(toX(cfg.a), toY(0));
    for (let i = 0; i <= 120; i++) {
      const xv = cfg.a + ((cfg.b - cfg.a) * i) / 120;
      ctx.lineTo(toX(xv), toY(cfg.h(xv)));
    }
    ctx.lineTo(toX(cfg.b), toY(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
    ctx.fill();

    // Partición N franjas
    const { pieces, dx } = computeRiemannPieces(cfg, state.nShells);
    pieces.forEach((sh) => {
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
      ctx.restore();
    }

    // Curva principal
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const xv = (cfg.xMax2D * i) / 140;
      const yv = cfg.id === 'a' ? 2 - Math.sqrt(xv) : Math.cbrt(xv);
      if (i === 0) ctx.moveTo(toX(xv), toY(yv));
      else ctx.lineTo(toX(xv), toY(yv));
    }
    ctx.stroke();

    // Eje X normal y Eje Y verde (giro)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pad.left - 8, toY(0));
    ctx.lineTo(pad.left + plotW, toY(0));
    ctx.stroke();

    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(toX(0), pad.top + plotH + 8);
    ctx.lineTo(toX(0), pad.top - 10);
    ctx.stroke();

    ctx.fillStyle = '#16a34a';
    ctx.font = '700 12px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('↻ Eje Y (giro)', toX(0) + 8, pad.top - 10);

    // Franja muestra
    if (state.showSampleShell) {
      const h0 = cfg.h(state.x0);
      const dxVisPx = Math.max(8, (dx / (cfg.xMax2D - cfg.xMin2D)) * plotW * 0.75);
      const cx = toX(state.x0);
      const yTop = toY(h0);
      const yBot = toY(0);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.8;
      ctx.fillRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);
      ctx.strokeRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);

      const yRad = yBot - Math.min(24, (yBot - yTop) * 0.35);
      ctx.beginPath();
      ctx.moveTo(toX(0), yRad);
      ctx.lineTo(cx, yRad);
      ctx.stroke();

      ctx.fillStyle = '#92400e';
      ctx.font = '700 11.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      if (cx - toX(0) > 48) ctx.fillText(`r = ${fmt(state.x0)}`, (toX(0) + cx) / 2, yRad - 5);
      ctx.textAlign = 'left';
      ctx.fillText(`h = ${fmt(h0)}`, cx + dxVisPx / 2 + 6, (yTop + yBot) / 2 + 4);
    }

    // Ticks
    ctx.fillStyle = '#475569';
    ctx.font = '600 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let gx = xStartGrid; gx <= xEndGrid; gx += 1) {
      ctx.fillText(String(gx), toX(gx), toY(0) + 18);
    }
    ctx.textAlign = 'right';
    for (let gy = 0.5; gy <= Math.floor(cfg.yMax2D * 2) / 2; gy += 0.5) {
      ctx.fillText(fmt(gy, 1), toX(0) - 8, toY(gy) + 4);
    }
  } else {
    /* ---------- DIBUJO 2D PARA ARANDELAS (EJERCICIO 2a: f(x)=3x², y=4, giro eje X) ---------- */
    // Región acotada entre y = 3x² e y = 4
    ctx.beginPath();
    ctx.moveTo(toX(cfg.a), toY(4));
    ctx.lineTo(toX(cfg.b), toY(4));
    for (let i = 120; i >= 0; i--) {
      const xv = cfg.a + ((cfg.b - cfg.a) * i) / 120;
      ctx.lineTo(toX(xv), toY(cfg.r(xv)));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
    ctx.fill();

    // Partición N franjas verticales entre y = 3x² e y = 4
    const { pieces, dx } = computeRiemannPieces(cfg, state.nShells);
    pieces.forEach((wsh) => {
      const x1 = toX(wsh.xLeft);
      const x2 = toX(wsh.xRight);
      const yTop = toY(wsh.R);
      const yBot = toY(wsh.r);
      ctx.fillStyle = state.showNShells ? 'rgba(13, 148, 136, 0.24)' : 'rgba(148, 163, 184, 0.14)';
      ctx.strokeStyle = state.showNShells ? 'rgba(13, 148, 136, 0.65)' : 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 1;
      ctx.fillRect(x1, yTop, Math.max(1, x2 - x1), Math.max(0, yBot - yTop));
      ctx.strokeRect(x1, yTop, Math.max(1, x2 - x1), Math.max(0, yBot - yTop));
    });

    // Recta superior y = 4
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(toX(cfg.xMin2D), toY(4));
    ctx.lineTo(toX(cfg.xMax2D), toY(4));
    ctx.stroke();
    ctx.fillStyle = '#6d28d9';
    ctx.font = '700 11.5px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('y = 4 (techo → R = 4)', toX(cfg.xMin2D) + 8, toY(4) - 7);

    // Parábola f(x) = 3x²
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 160; i++) {
      const xv = cfg.xMin2D + ((cfg.xMax2D - cfg.xMin2D) * i) / 160;
      const yv = 3 * xv * xv;
      if (yv > cfg.yMax2D) continue;
      if (!started) {
        ctx.moveTo(toX(xv), toY(yv));
        started = true;
      } else {
        ctx.lineTo(toX(xv), toY(yv));
      }
    }
    ctx.stroke();

    // Eje Y normal en x = 0
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(0), pad.top - 6);
    ctx.lineTo(toX(0), pad.top + plotH + 6);
    ctx.stroke();

    // Eje X VERDE (Eje de giro horizontal)
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(pad.left - 8, toY(0));
    ctx.lineTo(pad.left + plotW + 8, toY(0));
    ctx.stroke();

    ctx.fillStyle = '#16a34a';
    ctx.font = '700 12px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('↻ Eje X (giro)', pad.left + plotW - 4, toY(0) - 8);

    // Franja vertical destacada en x0 + flechas de R(x0)=4 y r(x0)=3x0² medidas desde el eje X
    if (state.showSampleShell) {
      const rIn = cfg.r(state.x0);
      const rOut = cfg.R(state.x0);
      const dxVisPx = Math.max(9, (dx / (cfg.xMax2D - cfg.xMin2D)) * plotW * 0.78);
      const cx = toX(state.x0);
      const yTop = toY(rOut);
      const yInner = toY(rIn);
      const yZero = toY(0);

      // Zona de hueco entre el eje X (y=0) y la parábola (y=3x₀²)
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, yZero);
      ctx.lineTo(cx, yInner);
      ctx.stroke();
      ctx.restore();

      // Franja naranja (entre rIn y rOut) que al girar genera la arandela
      ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.9;
      ctx.fillRect(cx - dxVisPx / 2, yTop, dxVisPx, Math.max(2, yInner - yTop));
      ctx.strokeRect(cx - dxVisPx / 2, yTop, dxVisPx, Math.max(2, yInner - yTop));

      // Cota vertical para R = 4 (desde eje X hasta y = 4) ligeramente desplazada
      const side = state.x0 >= 0 ? 1 : -1;
      const xRLine = cx + side * (dxVisPx / 2 + 10);
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(xRLine, yZero);
      ctx.lineTo(xRLine, yTop);
      ctx.stroke();

      ctx.fillStyle = '#6d28d9';
      ctx.font = '700 11px JetBrains Mono, monospace';
      ctx.textAlign = side > 0 ? 'left' : 'right';
      ctx.fillText('R = 4', xRLine + side * 5, (yZero + yTop) / 2);

      // Etiqueta r = 3x₀² (hueco desde eje X hasta la parábola)
      ctx.fillStyle = '#e11d48';
      ctx.textAlign = side > 0 ? 'right' : 'left';
      if (yZero - yInner > 16) {
        ctx.fillText(`r = ${fmt(rIn)}`, cx - side * (dxVisPx / 2 + 6), (yZero + yInner) / 2 + 4);
      }
    }

    // Puntos de intersección (-1.15, 4) y (1.15, 4)
    [
      { x: -X_LIMIT_2A, y: 4, lbl: '(-1,15 ; 4)' },
      { x: X_LIMIT_2A, y: 4, lbl: '(1,15 ; 4)' }
    ].forEach((pt) => {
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
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = pt.x < 0 ? 'right' : 'left';
      ctx.fillText(pt.lbl, px + (pt.x < 0 ? -7 : 7), py + 16);
    });

    // Ticks numéricos
    ctx.fillStyle = '#475569';
    ctx.font = '600 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].forEach((gx) => {
      ctx.fillText(fmt(gx, gx % 1 === 0 ? 0 : 1), toX(gx), toY(0) + 18);
    });
    ctx.textAlign = 'right';
    [1, 2, 3, 4].forEach((gy) => {
      ctx.fillText(String(gy), toX(0) - 6, toY(gy) + 4);
    });
  }

  ctx.restore();
}

/* =========================================================================
   LIENZO DIDÁCTICO INFERIOR:
   - Si es CAPAS: Cortar y desenrollar el tubo (2πr · h · dx)
   - Si es ARANDELAS: Moneda perforada vista de frente y de canto (π(R² − r²) · dx)
   ========================================================================= */
function drawAnatomyCanvas() {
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
  const dx = (cfg.b - cfg.a) / state.nShells;

  if (cfg.method === 'shells') {
    /* ---------- ANATOMÍA DE UNA CAPA CILÍNDRICA ---------- */
    const r = state.x0;
    const h = cfg.h(r);
    const perim = 2 * Math.PI * r;
    const t = state.unrollProgress;

    const cylCx = W * 0.2;
    const cylCy = H * 0.54;
    const rx = Math.max(14, (r / cfg.b) * Math.min(56, W * 0.12));
    const ry = rx * 0.36;
    const cylH = Math.max(12, (h / 2.2) * 84);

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

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cylCx, cylCy - cylH / 2, Math.max(3, rx * 0.76), Math.max(2, ry * 0.76), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
    ctx.fillText('Tubo vertical', cylCx, H - 12);

    // Flecha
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

    // Placa extendida
    const boxLeft = W * 0.46;
    const maxPlateW = W * 0.44;
    const maxPerim = 2 * Math.PI * cfg.b;
    const targetPlateW = Math.max(28, (perim / maxPerim) * maxPlateW);
    const currentPlateW = Math.max(16, targetPlateW * (0.15 + 0.85 * t));
    const plateH = cylH;
    const boxTop = cylCy - plateH / 2;
    const depthX = 10;
    const depthY = -7;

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

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(boxLeft + currentPlateW, boxTop);
    ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + depthY);
    ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + plateH + depthY);
    ctx.lineTo(boxLeft + currentPlateW, boxTop + plateH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(245, 158, 11, 0.82)';
    ctx.fillRect(boxLeft, boxTop, currentPlateW, plateH);
    ctx.strokeRect(boxLeft, boxTop, currentPlateW, plateH);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Largo = 2πr = ${fmt(perim)}`, boxLeft + currentPlateW / 2, boxTop + plateH + 20);
    ctx.textAlign = 'left';
    ctx.fillText(`h = ${fmt(h)}`, boxLeft + currentPlateW + depthX + 6, boxTop + plateH / 2 + 4);
    ctx.fillStyle = '#b45309';
    ctx.fillText(`Δx = ${fmt(dx)}`, boxLeft + currentPlateW + depthX - 8, boxTop + depthY - 5);

    const dV = perim * h * dx;
    dom.shellLiveFormula.innerHTML = `
      <div>
        <strong>Capa en x₀ = ${fmt(r)}:</strong>
        radio <code>r = ${fmt(r)}</code> ·
        altura <code>h = ${fmt(h)}</code> ·
        grosor <code>Δx = ${fmt(dx)}</code>
      </div>
      <div style="font-family:var(--mono); font-weight:800; color:#b45309;">
        ΔV = 2πr · h · Δx = ${fmt(dV, 3)} u³
      </div>
    `;
  } else {
    /* ---------- DESGLOSE 3D ANIMADO DE UNA ARANDELA (CILINDRO EXTERIOR − CILINDRO INTERIOR) ---------- */
    const R = cfg.R(state.x0); // 4
    const r = cfg.r(state.x0); // 3x₀²
    const areaExt = Math.PI * R * R;
    const areaInt = Math.PI * r * r;
    const areaWasher = areaExt - areaInt;
    const vExt = areaExt * dx;
    const vInt = areaInt * dx;
    const dV = areaWasher * dx;

    const p = state.washerPhase; // [0, 1]
    const ease = (x) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };

    // Fases de animación:
    // tMark: 0 -> 1 en p ∈ [0.22, 0.50] (aparece el cilindro rojo del hueco)
    // tSlide: 0 -> 1 en p ∈ [0.52, 1.00] (el cilindro rojo sale deslizado hacia la derecha)
    const tMark = ease((p - 0.22) / 0.28);
    const tSlide = ease((p - 0.52) / 0.48);

    // Parámetros de proyección oblicua (moneda tumbada de canto sobre el eje X)
    const cy = H * 0.50;
    const maxRy = Math.min(68, H * 0.27);
    const rxRatio = 0.32; // perspectiva limpia de las caras circulares
    const thickPx = Math.max(32, Math.min(54, 30 + dx * 52)); // grosor visible ("altura" Δx)

    const outerRy = maxRy;
    const outerRx = outerRy * rxRatio;
    const innerRy = Math.max(0, (r / R) * maxRy);
    const innerRx = innerRy * rxRatio;

    // Posición base izquierda (el disco exterior / arandela)
    const leftCx = W * 0.29 - thickPx * 0.5;
    // El cilindro interior arranca dentro y se desliza hacia la derecha hasta W * 0.72
    const targetRightCx = W * 0.73 - thickPx * 0.5;
    const innerCx = leftCx + (targetRightCx - leftCx) * tSlide;

    // Helper: traza la silueta cerrada exacta del cuerpo de un cilindro horizontal
    const traceCylinderBody = (x0, rx, ry) => {
      ctx.beginPath();
      ctx.moveTo(x0, cy - ry);
      ctx.lineTo(x0 + thickPx, cy - ry);
      // Arco derecho de la cara frontal (de arriba -π/2 a abajo π/2 en sentido horario)
      ctx.ellipse(x0 + thickPx, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(x0, cy + ry);
      // Arco izquierdo de la cara trasera (de abajo π/2 a arriba -π/2 en sentido horario)
      ctx.ellipse(x0, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, false);
      ctx.closePath();
    };

    // Helper: cilindro sólido horizontal tumbado entre [x0, x0 + thick]
    const drawSolidDiskX = (x0, ry, bodyTop, bodyMid, bodyBot, faceFill, strokeCol, alpha = 1) => {
      if (ry < 0.8) return;
      const rx = ry * rxRatio;
      ctx.save();
      ctx.globalAlpha = alpha;

      // Cuerpo cilíndrico lateral con sombreado suave 3D (grosor Δx)
      const grad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
      grad.addColorStop(0, bodyTop);
      grad.addColorStop(0.42, bodyMid);
      grad.addColorStop(1, bodyBot);

      traceCylinderBody(x0, rx, ry);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Cara delantera circular (en x0 + thickPx)
      ctx.beginPath();
      ctx.ellipse(x0 + thickPx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = faceFill;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Línea punteada sutil de la cara trasera oculta (para reforzar la idea de 3D)
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = strokeCol;
      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2, false);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    // Helper: arandela (cilindro con agujero) horizontal entre [x0, x0 + thick]
    const drawWasherX = (x0, rOutY, rInY, blendOrange) => {
      const rxOut = rOutY * rxRatio;
      const rxIn = rInY * rxRatio;

      // Mezcla suave de color: morado (disco macizo) -> naranja (arandela final)
      const mix = (a, b, t) => Math.round(a + (b - a) * t);
      const bodyTop = `rgb(${mix(167, 253, blendOrange)}, ${mix(139, 186, blendOrange)}, ${mix(250, 116, blendOrange)})`;
      const bodyMid = `rgb(${mix(124, 245, blendOrange)}, ${mix(58, 158, blendOrange)}, ${mix(237, 11, blendOrange)})`;
      const bodyBot = `rgb(${mix(91, 180, blendOrange)}, ${mix(33, 83, blendOrange)}, ${mix(182, 9, blendOrange)})`;
      const faceCol = `rgb(${mix(196, 253, blendOrange)}, ${mix(181, 224, blendOrange)}, ${mix(253, 71, blendOrange)})`;
      const strokeCol = blendOrange > 0.45 ? '#b45309' : '#5b21b6';

      // 1) Cuerpo exterior del cilindro/arandela con gradiente 3D
      const grad = ctx.createLinearGradient(0, cy - rOutY, 0, cy + rOutY);
      grad.addColorStop(0, bodyTop);
      grad.addColorStop(0.42, bodyMid);
      grad.addColorStop(1, bodyBot);

      traceCylinderBody(x0, rxOut, rOutY);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2) Cara frontal con agujero recortado (regla evenodd)
      ctx.beginPath();
      ctx.ellipse(x0 + thickPx, cy, rxOut, rOutY, 0, 0, Math.PI * 2, false);
      if (rInY > 1 && blendOrange > 0.05) {
        ctx.ellipse(x0 + thickPx, cy, rxIn, rInY, 0, 0, Math.PI * 2, true);
      }
      ctx.fillStyle = faceCol;
      ctx.fill('evenodd');

      // 3) Interior del agujero (recortado exactamente dentro del hueco frontal para ver el espesor Δx)
      if (rInY > 1 && blendOrange > 0.05) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x0 + thickPx, cy, rxIn, rInY, 0, 0, Math.PI * 2);
        ctx.clip();

        // Fondo claro del agujero (se ve a través)
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x0 + thickPx - rxIn - 2, cy - rInY - 2, rxIn * 2 + 4, rInY * 2 + 4);

        // Pared interior del túnel (elipse trasera desplazada thickPx a la izquierda)
        const innerGrad = ctx.createLinearGradient(0, cy - rInY, 0, cy + rInY);
        innerGrad.addColorStop(0, `rgba(120, 53, 15, ${0.42 * blendOrange})`);
        innerGrad.addColorStop(0.55, `rgba(217, 119, 6, ${0.24 * blendOrange})`);
        innerGrad.addColorStop(1, `rgba(251, 191, 36, ${0.32 * blendOrange})`);

        ctx.beginPath();
        ctx.ellipse(x0, cy, rxIn, rInY, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();

        // Sombra lateral del túnel dentro del agujero
        ctx.beginPath();
        ctx.ellipse(x0 + thickPx, cy, rxIn, rInY, 0, 0, Math.PI * 2, false);
        ctx.ellipse(x0, cy, rxIn, rInY, 0, 0, Math.PI * 2, true);
        ctx.fillStyle = innerGrad;
        ctx.fill('evenodd');

        // Borde trasero interior sutil
        ctx.beginPath();
        ctx.ellipse(x0, cy, rxIn, rInY, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(180, 83, 9, ${0.55 * blendOrange})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.restore();
      }

      // 4) Borde exterior frontal limpio
      ctx.beginPath();
      ctx.ellipse(x0 + thickPx, cy, rxOut, rOutY, 0, 0, Math.PI * 2);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // 5) Borde interior del agujero en rojo
      if (rInY > 1 && blendOrange > 0.05) {
        ctx.beginPath();
        ctx.ellipse(x0 + thickPx, cy, rxIn, rInY, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    // 1. Eje X verde continuo atravesando todo el montaje
    ctx.save();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(22, cy);
    ctx.lineTo(W - 22, cy);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#16a34a';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Eje X', W - 22, cy - 8);

    // 2. Dibujamos el disco exterior / arandela a la izquierda
    drawWasherX(leftCx, outerRy, innerRy, tSlide);

    // Etiqueta superior de fase izquierda
    ctx.textAlign = 'center';
    ctx.font = '700 11.5px Inter, sans-serif';
    const leftLabelX = leftCx + thickPx * 0.5;
    if (tSlide < 0.2) {
      ctx.fillStyle = '#6d28d9';
      ctx.fillText(`Disco grande (R = 4)`, leftLabelX, 22);
    } else {
      ctx.fillStyle = '#b45309';
      ctx.fillText(`Arandela final (naranja)`, leftLabelX, 22);
    }

    // Cota horizontal del grosor ("altura" del cilindro) = Δx en la parte superior del disco
    const brY = cy - outerRy - 11;
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(leftCx, brY);
    ctx.lineTo(leftCx + thickPx, brY);
    ctx.moveTo(leftCx, brY - 4);
    ctx.lineTo(leftCx, brY + 4);
    ctx.moveTo(leftCx + thickPx, brY - 4);
    ctx.lineTo(leftCx + thickPx, brY + 4);
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.font = '700 11px JetBrains Mono, monospace';
    ctx.fillText(`grosor Δx = ${fmt(dx)}`, leftLabelX, brY - 7);

    // Flecha vertical del radio exterior R = 4
    ctx.strokeStyle = '#6d28d9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftCx - 16, cy);
    ctx.lineTo(leftCx - 16, cy - outerRy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leftCx - 20, cy - outerRy + 6);
    ctx.lineTo(leftCx - 16, cy - outerRy);
    ctx.lineTo(leftCx - 12, cy - outerRy + 6);
    ctx.stroke();
    ctx.fillStyle = '#6d28d9';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('R = 4', leftCx - 22, cy - outerRy * 0.5 + 4);

    // 3. Cilindro interior rojo (hueco) que aparece en fase 2 y sale deslizado en fase 3
    if (tMark > 0.01) {
      if (innerRy > 1.2) {
        drawSolidDiskX(
          innerCx,
          innerRy,
          '#fda4af',
          '#f43f5e',
          '#be123c',
          '#fecdd3',
          '#9f1239',
          0.35 + 0.65 * tMark
        );
      } else {
        // Cuando x₀ ≈ 0, el radio interior es casi 0 (casi un disco macizo)
        ctx.save();
        ctx.fillStyle = '#be123c';
        ctx.globalAlpha = tMark;
        ctx.beginPath();
        ctx.arc(innerCx + thickPx * 0.5, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Signo de resta "−" y flecha de extracción durante la fase 3
      if (tSlide > 0.12) {
        const midX = (leftCx + thickPx + innerCx) * 0.5;
        ctx.save();
        ctx.globalAlpha = Math.min(1, tSlide * 1.4);

        // Flecha sutil de extracción
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(leftCx + thickPx + outerRx + 6, cy + 20);
        ctx.lineTo(innerCx - innerRx - 8, cy + 20);
        ctx.stroke();
        ctx.setLineDash([]);

        // Etiqueta grande de "se quita (−)"
        ctx.fillStyle = '#e11d48';
        ctx.font = '800 22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('−', midX, cy - 12);

        ctx.font = '700 10.5px Inter, sans-serif';
        ctx.fillText('se extrae el hueco', midX, cy + 36);
        ctx.restore();
      }

      // Etiquetas sobre el cilindro rojo extraído
      if (tSlide > 0.35) {
        const rightLabelX = innerCx + thickPx * 0.5;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (tSlide - 0.3) * 1.8);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#be123c';
        ctx.font = '700 11.5px Inter, sans-serif';
        ctx.fillText(`Hueco extraído (r = 3x₀²)`, rightLabelX, 22);

        // Cota de r
        ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.fillText(`r = ${fmt(r)}`, rightLabelX, cy + Math.max(24, innerRy) + 18);
        ctx.fillText(`πr²·Δx = ${fmt(vInt, 2)}`, rightLabelX, cy + Math.max(24, innerRy) + 33);

        // Cota de grosor Δx también en el hueco (¡es el mismo espesor!)
        const brY2 = cy - Math.max(12, innerRy) - 11;
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(innerCx, brY2);
        ctx.lineTo(innerCx + thickPx, brY2);
        ctx.stroke();
        ctx.fillText(`Δx`, rightLabelX, brY2 - 5);
        ctx.restore();
      }
    }

    // 4. Barra resumen inferior dentro del canvas
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    if (p < 0.25) {
      ctx.fillText(
        `Paso 1: Disco sólido = πR² · Δx = π(4²) · ${fmt(dx)} = ${fmt(vExt, 2)} u³`,
        W * 0.5,
        H - 14
      );
    } else if (p < 0.56) {
      ctx.fillText(
        `Paso 2: Marcamos el hueco interior de radio r = ${fmt(r)} (mismo grosor Δx)`,
        W * 0.5,
        H - 14
      );
    } else {
      ctx.fillText(
        `ΔV = πR²·Δx − πr²·Δx = ${fmt(vExt, 2)} − ${fmt(vInt, 2)} = ${fmt(dV, 2)} u³`,
        W * 0.5,
        H - 14
      );
    }

    dom.shellLiveFormula.innerHTML = `
      <div>
        <strong>Arandela en x₀ = ${fmt(state.x0)}:</strong>
        <code>R = 4</code> ·
        <code>r = 3(${fmt(state.x0)})² = ${fmt(r)}</code> ·
        grosor («altura») <code>Δx = ${fmt(dx)}</code>
      </div>
      <div style="font-family:var(--mono); font-weight:800; color:#b45309;">
        ΔV = π(${fmt(R,0)}² − ${fmt(r)}²)·${fmt(dx)} = ${fmt(dV, 3)} u³
      </div>
    `;
  }

  ctx.restore();
}

/* =========================================================================
   ARRASTRAR LA FRANJA DIRECTAMENTE SOBRE EL LIENZO 2D
   ========================================================================= */
function setup2DCanvasDragging() {
  let dragging = false;

  const updateXFromPointer = (clientX) => {
    const rect = dom.canvas2D.getBoundingClientRect();
    const cfg = CASES[state.currentCase];
    const padLeft = 48;
    const padRight = 28;
    const plotW = rect.width - padLeft - padRight;
    const relX = clientX - rect.left - padLeft;
    const rawX = cfg.xMin2D + (relX / plotW) * (cfg.xMax2D - cfg.xMin2D);
    const margin = (cfg.b - cfg.a) * 0.015;
    const clamped = Math.min(cfg.b - margin, Math.max(cfg.a + margin, rawX));
    state.x0 = clamped;
    state.animatingScanX = false;
    dom.btnScanX.textContent = '⇄ Recorrer todo el sólido';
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
   SINCRONIZAR INTERFAZ Y REDIBUJAR
   ========================================================================= */
function syncWasherPhaseUI() {
  if (!dom.sliderWasherPhase || !dom.lblWasherPhase) return;
  dom.sliderWasherPhase.value = state.washerPhase.toFixed(2);
  dom.lblWasherPhase.textContent = `${Math.round(state.washerPhase * 100)}%`;

  const p = state.washerPhase;
  const activeIdx = p < 0.34 ? 0 : (p < 0.66 ? 1 : 2);
  dom.phasePills.forEach((btn, idx) => {
    btn.classList.toggle('active', idx === activeIdx);
  });
}

function syncUIAndRedraw() {
  const cfg = CASES[state.currentCase];
  const { sum } = computeRiemannPieces(cfg, state.nShells);
  const relErr = (Math.abs(sum - cfg.exactVol) / cfg.exactVol) * 100;
  const sweptFraction = state.angleDeg / 360;
  const sweptVol = cfg.exactVol * sweptFraction;
  const pieceWord = cfg.method === 'shells' ? (state.nShells === 1 ? 'capa' : 'capas') : (state.nShells === 1 ? 'arandela' : 'arandelas');

  dom.lblAngle.textContent = `${Math.round(state.angleDeg)}°`;
  dom.lblX0.textContent = `x₀ = ${fmt(state.x0)}`;
  dom.lblN.textContent = `N = ${state.nShells} ${pieceWord}`;

  dom.activeCasePill.textContent = cfg.title;
  dom.kpiExact.textContent = `${fmt(cfg.exactVol)} u³`;
  dom.kpiExactFrac.textContent = `Exacto: ${cfg.exactFracText}`;

  dom.kpiNLabel.textContent = cfg.method === 'shells' ? 'Suma de N Capas' : 'Suma de N Arandelas';
  dom.kpiRiemann.textContent = `${fmt(sum)} u³`;
  dom.kpiRiemannSub.textContent = `N = ${state.nShells} · Error: ${fmt(relErr, 2)}%`;

  dom.kpiSwept.textContent = `${fmt(sweptVol)} u³`;
  dom.kpiSweptSub.textContent = `Giro: ${Math.round(state.angleDeg)}° (${Math.round(sweptFraction * 100)}%)`;

  if (cfg.method === 'shells') {
    dom.overlay2DInfo.textContent = `Franja en x₀ = ${fmt(state.x0)} · radio r = ${fmt(state.x0)} · altura h = ${fmt(cfg.h(state.x0))}`;
  } else {
    dom.overlay2DInfo.textContent = `Franja en x₀ = ${fmt(state.x0)} · R = 4 · hueco r = ${fmt(cfg.r(state.x0))}`;
  }

  dom.overlay3DInfo.textContent = state.angleDeg >= 360
    ? `Sólido completo (360°) · V = ${fmt(cfg.exactVol)} u³`
    : `Giro parcial (${Math.round(state.angleDeg)}°) · V = ${fmt(sweptVol)} u³`;

  draw2D();
  drawAnatomyCanvas();
  rebuild3DMeshes();
}

function switchCase(caseId) {
  state.currentCase = caseId;
  const cfg = CASES[caseId];
  const isWasher = cfg.method === 'washers';

  state.animatingSweep = false;
  state.animatingScanX = false;
  dom.btnPlaySweep.textContent = '▶ Animar giro (0° → 360°)';
  dom.btnScanX.textContent = '⇄ Recorrer todo el sólido';

  const margin = (cfg.b - cfg.a) * 0.015;
  dom.sliderX0.min = (cfg.a + margin).toFixed(3);
  dom.sliderX0.max = (cfg.b - margin).toFixed(3);
  state.x0 = cfg.defaultX0;
  dom.sliderX0.value = String(state.x0);

  // Pestañas
  dom.tabA.classList.toggle('active', caseId === 'a');
  dom.tabB.classList.toggle('active', caseId === 'b');
  dom.tab2A.classList.toggle('active', caseId === '2a');

  // Banner superior de método y fórmula
  if (!isWasher) {
    dom.methodCardTitle.textContent = 'Método de las Capas Cilíndricas (Giro eje Y)';
    dom.methodCardPill.textContent = 'Franja ∥ Eje Y';
    dom.methodCardPill.className = 'pill pill-blue';
    dom.methodCardDesc.innerHTML =
      'La franja vertical es <strong>paralela</strong> al eje Y. Al girar forma un <strong>tubo hueco</strong> de radio <strong>r = x</strong>, altura <strong>h</strong> y grosor <strong>dx</strong>.';
    dom.formulaShellWrap.style.display = 'block';
    dom.formulaWasherWrap.style.display = 'none';
  } else {
    dom.methodCardTitle.textContent = 'Método de las Arandelas (Giro eje X)';
    dom.methodCardPill.textContent = 'Franja ⊥ Eje X';
    dom.methodCardPill.className = 'pill pill-violet';
    dom.methodCardDesc.innerHTML =
      'La franja vertical es <strong>perpendicular</strong> al eje X. Al girar forma una <strong>moneda con agujero</strong> de radio exterior <strong>R = 4</strong>, radio interior <strong>r = 3x²</strong> y grosor («altura») <strong>dx</strong>.';
    dom.formulaShellWrap.style.display = 'none';
    dom.formulaWasherWrap.style.display = 'block';
  }

  // Etiquetas dinámicas de controles y leyendas
  dom.ctrlRotTitle.textContent = `1. Rotación alrededor del eje ${cfg.axis}`;
  dom.ctrlX0Title.textContent = isWasher ? '2. Posición de la arandela (x₀)' : '2. Posición de la capa muestra (x₀)';
  dom.ctrlNTitle.textContent = isWasher ? '3. Cantidad de arandelas (suma)' : '3. Cantidad de capas (suma)';
  dom.btnToggleShells.textContent = isWasher ? 'Ver N arandelas en 3D' : 'Ver N tubos en 3D';
  dom.chkSampleText.textContent = isWasher ? 'Arandela muestra naranja' : 'Capa muestra naranja';
  dom.chkNText.textContent = isWasher ? 'Suma de N arandelas 3D' : 'Suma de N tubos 3D';

  dom.legAxis2D.textContent = `Eje ${cfg.axis} (giro)`;
  dom.legAxis3D.textContent = `Eje ${cfg.axis} (giro)`;
  dom.legPiece3D.textContent = isWasher ? 'Arandela (moneda perforada)' : 'Capa cilíndrica (tubo)';

  if (caseId === 'b') {
    dom.holeIndicator.style.display = 'inline-flex';
    dom.holeIndicator.textContent = '● Hueco cilíndrico (radio 1)';
  } else if (caseId === '2a') {
    dom.holeIndicator.style.display = 'inline-flex';
    dom.holeIndicator.textContent = '● Hueco parabólico interior (r = 3x²)';
  } else {
    dom.holeIndicator.style.display = 'none';
  }

  // Panel de anatomía inferior
  if (!isWasher) {
    dom.anatomyTitle.textContent = '¿De dónde sale dV = 2πr · h · dx?';
    dom.anatomyDesc.innerHTML =
      'Al cortar y estirar el tubo naranja se obtiene una placa rectangular de largo <strong>2πr</strong>, alto <strong>h</strong> y grosor <strong>Δx</strong>:';
    dom.btnAnimateUnroll.style.display = 'inline-flex';
    dom.btnAnimateUnroll.textContent = '✂️ Cortar y extender tubo';
    dom.washerPhaseControls.style.display = 'none';
  } else {
    dom.anatomyTitle.textContent = '¿De dónde sale dV = π(R² − r²) · dx? — Desglose animado';
    dom.anatomyDesc.innerHTML =
      'Al <strong>disco macizo</strong> (radio <strong>R = 4</strong>, grosor <strong>Δx</strong>) le extraemos el <strong>cilindro interior</strong> (radio <strong>r = 3x₀²</strong>, mismo grosor <strong>Δx</strong>) para obtener la arandela naranja:';
    dom.btnAnimateUnroll.style.display = 'inline-flex';
    dom.btnAnimateUnroll.textContent = '▶ Animar desglose';
    dom.washerPhaseControls.style.display = 'flex';
    syncWasherPhaseUI();
  }

  // Tabla comparativa resaltada
  const rows = dom.comparisonTable.querySelectorAll('tbody tr');
  rows.forEach((tr) => {
    tr.classList.toggle('active-col-a', caseId === 'a');
    tr.classList.toggle('active-col-b', caseId === 'b');
    tr.classList.toggle('active-col-2a', caseId === '2a');
  });

  // Paso a paso
  dom.walkthroughTitle.textContent = `Solución Paso a Paso · ${cfg.title}`;
  dom.stepsCaseA.style.display = caseId === 'a' ? 'grid' : 'none';
  dom.stepsCaseB.style.display = caseId === 'b' ? 'grid' : 'none';
  dom.stepsCase2A.style.display = caseId === '2a' ? 'grid' : 'none';

  dom.badge2DFunc.textContent = cfg.funcBadgeText;

  buildHelpers3D(cfg);
  resetCameraForCase();
  syncUIAndRedraw();
}

/* =========================================================================
   EVENTOS Y ANIMACIÓN
   ========================================================================= */
function bindEvents() {
  dom.tabA.addEventListener('click', () => switchCase('a'));
  dom.tabB.addEventListener('click', () => switchCase('b'));
  dom.tab2A.addEventListener('click', () => switchCase('2a'));

  dom.sliderAngle.addEventListener('input', (e) => {
    state.animatingSweep = false;
    dom.btnPlaySweep.textContent = '▶ Animar giro (0° → 360°)';
    state.angleDeg = Number(e.target.value);
    syncUIAndRedraw();
  });

  dom.btnPlaySweep.addEventListener('click', () => {
    if (state.animatingSweep) {
      state.animatingSweep = false;
      dom.btnPlaySweep.textContent = '▶ Animar giro (0° → 360°)';
    } else {
      if (state.angleDeg >= 359) state.angleDeg = 0;
      state.animatingSweep = true;
      dom.btnPlaySweep.textContent = '⏸ Pausar giro';
    }
  });

  dom.btnCutaway.addEventListener('click', () => {
    state.animatingSweep = false;
    dom.btnPlaySweep.textContent = '▶ Animar giro (0° → 360°)';
    state.angleDeg = state.angleDeg === 270 ? 360 : 270;
    dom.sliderAngle.value = String(state.angleDeg);
    syncUIAndRedraw();
  });

  dom.sliderX0.addEventListener('input', (e) => {
    state.animatingScanX = false;
    dom.btnScanX.textContent = '⇄ Recorrer todo el sólido';
    state.x0 = Number(e.target.value);
    syncUIAndRedraw();
  });

  dom.btnScanX.addEventListener('click', () => {
    state.animatingScanX = !state.animatingScanX;
    state.showSampleShell = true;
    dom.chkSampleShell.checked = true;
    dom.btnScanX.textContent = state.animatingScanX
      ? '⏸ Pausar recorrido'
      : '⇄ Recorrer todo el sólido';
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
    const cfg = CASES[state.currentCase];
    if (cfg.method === 'shells') {
      state.unrollProgress = 0;
      state.animatingUnroll = true;
    } else {
      state.washerPhase = 0;
      state.animatingWasher = true;
      syncWasherPhaseUI();
    }
  });

  if (dom.sliderWasherPhase) {
    dom.sliderWasherPhase.addEventListener('input', (e) => {
      state.animatingWasher = false;
      state.washerPhase = Number(e.target.value);
      syncWasherPhaseUI();
      drawAnatomyCanvas();
    });
  }

  dom.phasePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.animatingWasher = false;
      state.washerPhase = Number(btn.dataset.phase);
      syncWasherPhaseUI();
      drawAnatomyCanvas();
    });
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
    drawAnatomyCanvas();
  });
}

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  let needsSync = false;

  if (state.animatingSweep) {
    state.angleDeg += dt * 95;
    if (state.angleDeg >= 360) {
      state.angleDeg = 360;
      state.animatingSweep = false;
      dom.btnPlaySweep.textContent = '▶ Animar giro (0° → 360°)';
    }
    dom.sliderAngle.value = String(Math.round(state.angleDeg));
    needsSync = true;
  }

  if (state.animatingScanX) {
    const cfg = CASES[state.currentCase];
    const span = cfg.b - cfg.a;
    const margin = span * 0.018;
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

  if (state.animatingUnroll) {
    state.unrollProgress += dt * 1.15;
    if (state.unrollProgress >= 1) {
      state.unrollProgress = 1;
      state.animatingUnroll = false;
    }
    drawAnatomyCanvas();
  }

  if (state.animatingWasher) {
    state.washerPhase += dt * 0.42; // ~2.4s recorrido completo suave por las 3 fases
    if (state.washerPhase >= 1) {
      state.washerPhase = 1;
      state.animatingWasher = false;
    }
    syncWasherPhaseUI();
    drawAnatomyCanvas();
  }

  if (needsSync) {
    syncUIAndRedraw();
  }

  controls.update();
  renderer.render(scene, camera);
}

function initApp() {
  const renderAllMath = () => {
    if (window.katex) {
      document.querySelectorAll('.math-tex').forEach((el) => {
        const tex = el.dataset.rawTex || el.textContent.trim();
        el.dataset.rawTex = tex;
        const displayMode = el.dataset.display === 'true';
        window.katex.render(tex, el, {
          displayMode,
          throwOnError: false
        });
      });
    } else {
      setTimeout(renderAllMath, 60);
    }
  };
  renderAllMath();

  init3D();
  bindEvents();
  setup2DCanvasDragging();
  switchCase('2a'); // Abrimos directamente en el nuevo Ejercicio 2a para que lo veas al instante
  requestAnimationFrame(animate);
}

initApp();
