import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================================
   CONFIGURACIÓN MATEMÁTICA DE LOS 4 EJERCICIOS
   ========================================================================= */
const X_LIMIT_2A = 2 / Math.sqrt(3); // ≈ 1.154700538

const CASES = {
  ismai: {
    id: 'ismai',
    method: 'washers', // Giro eje X -> Discos (|x|≤0.5) y Arandelas (|x|>0.5)
    axis: 'X',
    title: 'Examen Ismai',
    statementBadge: 'Enunciado · Examen de Ismai',
    statementHtml:
      'Calcular, utilizando integrales simples, el volumen generado al hacer girar (alrededor del eje de abscisas) la región plana limitada por el <strong>eje X</strong>, la parábola <strong>y = x²</strong> y sus respectivas rectas tangentes en los puntos <strong>A(1, 1)</strong> y <strong>B(−1, 1)</strong>.',
    recommendedHtml:
      '✅ <strong>Método más adecuado:</strong> Discos y Arandelas (integrar en dx) — eje de giro horizontal (X) y todas las curvas ya despejadas como y = f(x).',
    funcBadgeText: 'y = x² , tangentes en A(1,1) y B(−1,1)',
    a: -1,
    b: 1,
    xMin2D: -1.35,
    xMax2D: 1.35,
    yMax2D: 1.45,
    defaultX0: 0.80,
    exactVol: Math.PI / 15, // ≈ 0.2094395...
    exactFracText: 'π / 15',
    volDigits: 4,
    R: (x) => x * x,
    r: (x) => Math.max(0, 2 * Math.abs(x) - 1),
    camPos: new THREE.Vector3(2.35, 1.95, 3.05),
    camTarget: new THREE.Vector3(0, 0.05, 0),
    gridSize: 4
  },
  a: {
    id: 'a',
    method: 'shells',
    axis: 'Y',
    title: 'Recop. 1a',
    statementBadge: 'Recopilatorio · Ejercicio 1a (Capas cilíndricas)',
    statementHtml:
      'Región limitada por la curva <strong>x = (y − 2)²</strong>, el eje X y el eje Y, al girar alrededor del <strong>eje de ordenadas (eje Y)</strong>.',
    recommendedHtml:
      '✅ <strong>Método más adecuado:</strong> Capas Cilíndricas (integrar en dx) — franja vertical paralela al eje de giro (Y).',
    funcBadgeText: 'y = 2 − √x',
    a: 0,
    b: 4,
    xMin2D: 0,
    xMax2D: 4.8,
    yMax2D: 3.2,
    defaultX0: 1.6,
    exactVol: (32 * Math.PI) / 5,
    exactFracText: '32π / 5',
    volDigits: 2,
    h: (x) => Math.max(0, 2 - Math.sqrt(Math.max(0, x))),
    upperBranch: (x) => 2 + Math.sqrt(Math.max(0, x)),
    camPos: new THREE.Vector3(6.2, 4.3, 6.8),
    camTarget: new THREE.Vector3(0, 0.9, 0),
    gridSize: 10
  },
  b: {
    id: 'b',
    method: 'shells',
    axis: 'Y',
    title: 'Recop. 1b',
    statementBadge: 'Recopilatorio · Ejercicio 1b (Capas cilíndricas)',
    statementHtml:
      'Región limitada por la curva <strong>y = ∛x</strong>, las rectas <strong>x = 1</strong>, <strong>x = 8</strong> y el eje X, al girar alrededor del <strong>eje Y</strong>.',
    recommendedHtml:
      '✅ <strong>Método más adecuado:</strong> Capas Cilíndricas (integrar en dx) — franja vertical paralela al eje Y con hueco central r = 1.',
    funcBadgeText: 'y = ∛x',
    a: 1,
    b: 8,
    xMin2D: 0,
    xMax2D: 9.2,
    yMax2D: 2.7,
    defaultX0: 4.5,
    exactVol: (762 * Math.PI) / 7,
    exactFracText: '762π / 7',
    volDigits: 2,
    h: (x) => Math.cbrt(Math.max(0, x)),
    upperBranch: null,
    camPos: new THREE.Vector3(11.8, 6.8, 12.6),
    camTarget: new THREE.Vector3(0, 1.0, 0),
    gridSize: 20
  },
  '2a': {
    id: '2a',
    method: 'washers',
    axis: 'X',
    title: 'Recop. 2a',
    statementBadge: 'Recopilatorio · Ejercicio 2a (Arandelas)',
    statementHtml:
      'Región limitada por la parábola <strong>f(x) = 3x²</strong> y la recta <strong>y = 4</strong>, al girar alrededor del <strong>eje X</strong>.',
    recommendedHtml:
      '✅ <strong>Método más adecuado:</strong> Arandelas (integrar en dx) — franja vertical perpendicular al eje X con R = 4 y r = 3x².',
    funcBadgeText: 'f(x) = 3x² , y = 4',
    a: -X_LIMIT_2A,
    b: X_LIMIT_2A,
    xMin2D: -1.6,
    xMax2D: 1.6,
    yMax2D: 4.8,
    defaultX0: 0.55,
    exactVol: (256 * Math.PI) / (5 * Math.sqrt(3)),
    exactFracText: '256√3π / 15',
    volDigits: 2,
    R: () => 4,
    r: (x) => Math.min(4, 3 * x * x),
    camPos: new THREE.Vector3(5.6, 5.2, 8.8),
    camTarget: new THREE.Vector3(0, 0.4, 0),
    gridSize: 12
  }
};

/* =========================================================================
   ESTADO REACTIVO
   ========================================================================= */
const state = {
  currentCase: 'ismai',
  angleDeg: 360,
  x0: 0.80,
  nShells: 12,
  showSolid: true,
  showSampleShell: true,
  showNShells: false,
  autoRotateCam: true,

  animatingSweep: false,
  animatingScanX: false,
  scanDirection: 1,

  unrollProgress: 1,
  animatingUnroll: false,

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
  tabIsmai: document.getElementById('tab-ismai'),
  tabA: document.getElementById('tab-a'),
  tabB: document.getElementById('tab-b'),
  tab2A: document.getElementById('tab-2a'),

  statementBadge: document.getElementById('statement-badge'),
  statementText: document.getElementById('statement-text'),
  statementMethodPill: document.getElementById('statement-method-pill'),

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
  stepsCaseIsmai: document.getElementById('steps-case-ismai'),
  stepsCaseA: document.getElementById('steps-case-a'),
  stepsCaseB: document.getElementById('steps-case-b'),
  stepsCase2A: document.getElementById('steps-case-2a')
};

/* =========================================================================
   SUMA DE RIEMANN (CAPAS, DISCOS O ARANDELAS)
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

  camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 200);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  dom.container3D.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = state.autoRotateCam;
  controls.autoRotateSpeed = 0.85;

  const ambient = new THREE.AmbientLight(0xffffff, 0.78);
  scene.add(ambient);

  const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
  dir1.position.set(10, 16, 12);
  scene.add(dir1);

  const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.58);
  dir2.position.set(-12, 8, -10);
  scene.add(dir2);

  const dir3 = new THREE.DirectionalLight(0xbfdbfe, 0.35);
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

function createRevolveAroundXGeometry(xyLoop, phiLength, angularSegs = 76) {
  const segs = Math.max(8, Math.round((angularSegs * phiLength) / (Math.PI * 2)));
  const nPts = xyLoop.length;
  const positions = [];
  const indices = [];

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

function createWasherXGeometry(xLeft, xRight, rIn, rOut, phiLength, angularSegs = 64) {
  const rInner = Math.max(0.0005, rIn);
  const rOuter = Math.max(rInner + 0.002, rOut);
  const loop = [
    { x: xLeft, y: rInner },
    { x: xRight, y: rInner },
    { x: xRight, y: rOuter },
    { x: xLeft, y: rOuter },
    { x: xLeft, y: rInner }
  ];
  return createRevolveAroundXGeometry(loop, phiLength, angularSegs);
}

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

function createCapShapeWashers(cfg, samples = 72) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= samples; i++) {
    const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
    if (i === 0) shape.moveTo(x, cfg.R(x));
    else shape.lineTo(x, cfg.R(x));
  }
  for (let i = samples; i >= 0; i--) {
    const x = cfg.a + ((cfg.b - cfg.a) * i) / samples;
    shape.lineTo(x, cfg.r(x));
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function buildHelpers3D(cfg) {
  clearGroup(helpersGroup);

  const isIsmai = cfg.id === 'ismai';
  const grid = new THREE.GridHelper(cfg.gridSize, isIsmai ? 8 : cfg.gridSize, 0x334155, 0x1e293b);
  grid.position.y = cfg.axis === 'X' ? (isIsmai ? -1.25 : -4.2) : -0.005;
  helpersGroup.add(grid);

  const greenAxisMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x14532d,
    roughness: 0.3
  });

  if (cfg.axis === 'Y') {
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

    const xLen = cfg.b + 1.2;
    helpersGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.005, 0), new THREE.Vector3(xLen, 0.005, 0)]),
        new THREE.LineBasicMaterial({ color: 0x94a3b8 })
      )
    );

    if (cfg.a > 0) {
      const holeRing = new THREE.Mesh(
        new THREE.RingGeometry(cfg.a - 0.03, cfg.a + 0.03, 64),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      holeRing.rotation.x = -Math.PI / 2;
      holeRing.position.y = 0.01;
      helpersGroup.add(holeRing);
    }
  } else {
    const xTotal = isIsmai ? 3.2 : 6.2;
    const radAxis = isIsmai ? 0.02 : 0.05;
    const xAxis = new THREE.Mesh(new THREE.CylinderGeometry(radAxis, radAxis, xTotal, 16), greenAxisMat);
    xAxis.rotation.z = -Math.PI / 2;
    helpersGroup.add(xAxis);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(isIsmai ? 0.055 : 0.15, isIsmai ? 0.14 : 0.36, 20),
      greenAxisMat
    );
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = xTotal / 2 + (isIsmai ? 0.05 : 0.1);
    helpersGroup.add(cone);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(isIsmai ? 0.16 : 0.45, isIsmai ? 0.012 : 0.028, 12, 40, Math.PI * 1.55),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.x = xTotal / 2 - (isIsmai ? 0.22 : 0.55);
    helpersGroup.add(ring);

    const yLim = isIsmai ? 1.35 : 4.6;
    helpersGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -yLim, 0), new THREE.Vector3(0, yLim, 0)]),
        new THREE.LineBasicMaterial({ color: 0x94a3b8 })
      )
    );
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
    /* ==================== MODO CAPAS (EJE Y) ==================== */
    const baseCapGeom = createCapShapeShells(cfg, 60);
    profilePlaneGroup.add(
      new THREE.Mesh(
        baseCapGeom,
        new THREE.MeshBasicMaterial({
          color: 0x60a5fa,
          transparent: true,
          opacity: state.angleDeg < 15 ? 0.55 : 0.22,
          side: THREE.DoubleSide
        })
      )
    );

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
      for (let i = 64; i >= 0; i--) {
        const x = cfg.a + ((cfg.b - cfg.a) * i) / 64;
        lathePts.push(new THREE.Vector2(x, cfg.h(x)));
      }
      lathePts.push(new THREE.Vector2(cfg.a, 0));

      const segs = Math.max(12, Math.round((84 * phi) / (Math.PI * 2)));
      const solidGeom = new THREE.LatheGeometry(lathePts, segs, 0, phi);
      solidGeom.computeVertexNormals();

      const isTransparent = state.showSampleShell || state.showNShells;
      const solidMat = new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        roughness: 0.26,
        metalness: 0.08,
        clearcoat: 0.35,
        transparent: true,
        opacity: isTransparent ? 0.34 : 0.84,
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
            opacity: isTransparent ? 0.52 : 0.92,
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
        const hue = 0.56 + (idx / Math.max(1, state.nShells)) * 0.08;
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(hue, 0.78, 0.5),
          roughness: 0.32,
          metalness: 0.08,
          transparent: true,
          opacity: state.showSampleShell ? 0.44 : 0.86,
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
            color: 0x0ea5e9,
            emissive: 0x0369a1,
            emissiveIntensity: 0.25,
            roughness: 0.24,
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
    /* ==================== MODO DISCOS / ARANDELAS (GIRO EJE X) ==================== */
    const baseCapGeom = createCapShapeWashers(cfg, 80);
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

    const borderPts = [];
    for (let i = 0; i <= 64; i++) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / 64;
      borderPts.push(new THREE.Vector3(x, cfg.R(x), 0));
    }
    for (let i = 64; i >= 0; i--) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / 64;
      borderPts.push(new THREE.Vector3(x, cfg.r(x), 0));
    }
    borderPts.push(new THREE.Vector3(cfg.a, cfg.R(cfg.a), 0));
    profilePlaneGroup.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPts), new THREE.LineBasicMaterial({ color: 0x93c5fd }))
    );

    // Sólido continuo (azul acero coherente)
    if (state.showSolid && state.angleDeg > 0) {
      const loop = [];
      for (let i = 0; i <= 64; i++) {
        const x = cfg.a + ((cfg.b - cfg.a) * i) / 64;
        loop.push({ x, y: Math.max(0.0005, cfg.R(x)) });
      }
      for (let i = 64; i >= 0; i--) {
        const x = cfg.a + ((cfg.b - cfg.a) * i) / 64;
        loop.push({ x, y: Math.max(0.0005, cfg.r(x)) });
      }
      loop.push({ x: cfg.a, y: Math.max(0.0005, cfg.R(cfg.a)) });

      const solidGeom = createRevolveAroundXGeometry(loop, phi, 84);
      const isTransparent = state.showSampleShell || state.showNShells;
      const solidMat = new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        roughness: 0.25,
        metalness: 0.08,
        clearcoat: 0.35,
        transparent: true,
        opacity: isTransparent ? 0.32 : 0.86,
        side: THREE.DoubleSide,
        depthWrite: !isTransparent
      });
      solidGroup.add(new THREE.Mesh(solidGeom, solidMat));

      if (state.angleDeg < 360) {
        const movingCap = new THREE.Mesh(
          createCapShapeWashers(cfg, 64),
          new THREE.MeshStandardMaterial({
            color: 0x60a5fa,
            roughness: 0.35,
            transparent: true,
            opacity: isTransparent ? 0.52 : 0.92,
            side: THREE.DoubleSide
          })
        );
        movingCap.rotation.x = phi;
        solidGroup.add(movingCap);
      }
    }

    // Suma de N arandelas / discos
    if (state.showNShells && state.angleDeg > 0) {
      const { pieces } = computeRiemannPieces(cfg, state.nShells);
      pieces.forEach((wsh, idx) => {
        if (wsh.R - wsh.r <= 0.002) return;
        const geom = createWasherXGeometry(wsh.xLeft, wsh.xRight, wsh.r, wsh.R, phi, 56);
        const hue = 0.56 + (idx / Math.max(1, state.nShells)) * 0.08;
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(hue, 0.78, 0.5),
          roughness: 0.32,
          metalness: 0.08,
          transparent: true,
          opacity: state.showSampleShell ? 0.42 : 0.88,
          side: THREE.DoubleSide
        });
        nShellsGroup.add(new THREE.Mesh(geom, mat));
      });
    }

    // Arandela / Disco muestra (celeste brillante coaxial con el sólido azul)
    if (state.showSampleShell) {
      const span = cfg.b - cfg.a;
      const dxVis = Math.max(span * 0.036, cfg.id === 'ismai' ? 0.05 : 0.075);
      const xL = Math.max(cfg.a, state.x0 - dxVis * 0.5);
      const xR = Math.min(cfg.b, state.x0 + dxVis * 0.5);
      const rIn = cfg.r(state.x0);
      const rOut = cfg.R(state.x0);

      if (rOut - rIn > 0.002 && state.angleDeg > 0) {
        const washerGeom = createWasherXGeometry(xL, xR, rIn, rOut, phi, 72);
        const washerMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.32,
          roughness: 0.22,
          metalness: 0.12,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide
        });
        sampleShellGroup.add(new THREE.Mesh(washerGeom, washerMat));
      }

      // Indicador rojo del radio del hueco interior r desde el eje X
      if (rIn > 0.005) {
        sampleShellGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(state.x0, 0, 0.015),
              new THREE.Vector3(state.x0, rIn, 0.015)
            ]),
            new THREE.LineBasicMaterial({ color: 0xef4444 })
          )
        );
      }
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
   LIENZO 2D: REGIÓN PLANA XY + FRANJA VERTICAL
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
  const xStep = cfg.id === 'ismai' ? 0.5 : (cfg.method === 'washers' ? 0.5 : 1);
  for (let gx = Math.ceil(cfg.xMin2D * 2) / 2; gx <= cfg.xMax2D + 0.001; gx += xStep) {
    const px = toX(gx);
    ctx.beginPath();
    ctx.moveTo(px, pad.top);
    ctx.lineTo(px, pad.top + plotH);
    ctx.stroke();
  }
  const yStep = cfg.id === 'ismai' ? 0.25 : (cfg.method === 'washers' ? 1 : 0.5);
  for (let gy = 0; gy <= cfg.yMax2D + 0.001; gy += yStep) {
    const py = toY(gy);
    ctx.beginPath();
    ctx.moveTo(pad.left, py);
    ctx.lineTo(pad.left + plotW, py);
    ctx.stroke();
  }

  if (cfg.method === 'shells') {
    /* ---------- CAPAS (1a y 1b) ---------- */
    if (cfg.a > 0) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.07)';
      ctx.fillRect(toX(0), pad.top, toX(cfg.a) - toX(0), plotH);
      ctx.fillStyle = '#dc2626';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hueco r=1', (toX(0) + toX(cfg.a)) / 2, pad.top + 22);
    }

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

    const { pieces, dx } = computeRiemannPieces(cfg, state.nShells);
    pieces.forEach((sh) => {
      const x1 = toX(sh.xLeft);
      const x2 = toX(sh.xRight);
      const yTop = toY(sh.h);
      const yZero = toY(0);
      ctx.fillStyle = state.showNShells ? 'rgba(14, 165, 233, 0.22)' : 'rgba(148, 163, 184, 0.12)';
      ctx.strokeStyle = state.showNShells ? 'rgba(2, 132, 199, 0.65)' : 'rgba(100, 116, 139, 0.35)';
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

    if (state.showSampleShell) {
      const h0 = cfg.h(state.x0);
      const dxVisPx = Math.max(8, (dx / (cfg.xMax2D - cfg.xMin2D)) * plotW * 0.72);
      const cx = toX(state.x0);
      const yTop = toY(h0);
      const yBot = toY(0);

      ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.8;
      ctx.fillRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);
      ctx.strokeRect(cx - dxVisPx / 2, yTop, dxVisPx, yBot - yTop);

      const yRad = yBot - Math.min(24, (yBot - yTop) * 0.35);
      ctx.beginPath();
      ctx.moveTo(toX(0), yRad);
      ctx.lineTo(cx, yRad);
      ctx.stroke();

      ctx.fillStyle = '#0369a1';
      ctx.font = '700 11.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      if (cx - toX(0) > 48) ctx.fillText(`r = ${fmt(state.x0)}`, (toX(0) + cx) / 2, yRad - 5);
      ctx.textAlign = 'left';
      ctx.fillText(`h = ${fmt(h0)}`, cx + dxVisPx / 2 + 6, (yTop + yBot) / 2 + 4);
    }

    ctx.fillStyle = '#475569';
    ctx.font = '600 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let gx = Math.ceil(cfg.xMin2D); gx <= Math.floor(cfg.xMax2D); gx += 1) {
      ctx.fillText(String(gx), toX(gx), toY(0) + 18);
    }
    ctx.textAlign = 'right';
    for (let gy = 0.5; gy <= Math.floor(cfg.yMax2D * 2) / 2; gy += 0.5) {
      ctx.fillText(fmt(gy, 1), toX(0) - 8, toY(gy) + 4);
    }
  } else {
    /* ---------- DISCOS / ARANDELAS (ISMAI y 2a) ---------- */
    // Región acotada
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const xv = cfg.a + ((cfg.b - cfg.a) * i) / 120;
      if (i === 0) ctx.moveTo(toX(xv), toY(cfg.R(xv)));
      else ctx.lineTo(toX(xv), toY(cfg.R(xv)));
    }
    for (let i = 120; i >= 0; i--) {
      const xv = cfg.a + ((cfg.b - cfg.a) * i) / 120;
      ctx.lineTo(toX(xv), toY(cfg.r(xv)));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.17)';
    ctx.fill();

    // Partición N franjas
    const { pieces, dx } = computeRiemannPieces(cfg, state.nShells);
    pieces.forEach((wsh) => {
      const x1 = toX(wsh.xLeft);
      const x2 = toX(wsh.xRight);
      const yTop = toY(wsh.R);
      const yBot = toY(wsh.r);
      ctx.fillStyle = state.showNShells ? 'rgba(14, 165, 233, 0.24)' : 'rgba(148, 163, 184, 0.12)';
      ctx.strokeStyle = state.showNShells ? 'rgba(2, 132, 199, 0.65)' : 'rgba(100, 116, 139, 0.32)';
      ctx.lineWidth = 1;
      ctx.fillRect(x1, yTop, Math.max(1, x2 - x1), Math.max(0, yBot - yTop));
      ctx.strokeRect(x1, yTop, Math.max(1, x2 - x1), Math.max(0, yBot - yTop));
    });

    if (cfg.id === 'ismai') {
      // Parábola y = x²
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const xv = -1.22 + (2.44 * i) / 160;
        if (i === 0) ctx.moveTo(toX(xv), toY(xv * xv));
        else ctx.lineTo(toX(xv), toY(xv * xv));
      }
      ctx.stroke();

      // Recta tangente derecha y = 2x - 1
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(toX(0.5), toY(0));
      ctx.lineTo(toX(1.18), toY(2 * 1.18 - 1));
      ctx.stroke();

      // Recta tangente izquierda y = -2x - 1
      ctx.beginPath();
      ctx.moveTo(toX(-0.5), toY(0));
      ctx.lineTo(toX(-1.18), toY(-2 * -1.18 - 1));
      ctx.stroke();

      // Etiquetas de curvas
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '700 11.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('y = x²', toX(0), toY(0.28));

      ctx.fillStyle = '#dc2626';
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('y = 2x−1', toX(0.76), toY(0.32));
      ctx.textAlign = 'right';
      ctx.fillText('y = −2x−1', toX(-0.76), toY(0.32));
    } else {
      // Recop 2a: y = 4 y f(x) = 3x²
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(toX(cfg.xMin2D), toY(4));
      ctx.lineTo(toX(cfg.xMax2D), toY(4));
      ctx.stroke();
      ctx.fillStyle = '#1e3a8a';
      ctx.font = '700 11.5px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('y = 4 (R = 4)', toX(cfg.xMin2D) + 8, toY(4) - 7);

      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.6;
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
    }

    // Eje Y de referencia
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(0), pad.top - 6);
    ctx.lineTo(toX(0), pad.top + plotH + 6);
    ctx.stroke();

    // Eje X verde (giro)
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

    // Franja muestra destacada en x0
    if (state.showSampleShell) {
      const rIn = cfg.r(state.x0);
      const rOut = cfg.R(state.x0);
      const dxVisPx = Math.max(9, (dx / (cfg.xMax2D - cfg.xMin2D)) * plotW * 0.72);
      const cx = toX(state.x0);
      const yTop = toY(rOut);
      const yInner = toY(rIn);
      const yZero = toY(0);

      // Hueco rojo desde el eje X hasta r(x0)
      if (rIn > 0.004) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, yZero);
        ctx.lineTo(cx, yInner);
        ctx.stroke();
        ctx.restore();
      }

      // Franja azul celeste (la pieza que gira)
      ctx.fillStyle = 'rgba(14, 165, 233, 0.85)';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.9;
      ctx.fillRect(cx - dxVisPx / 2, yTop, dxVisPx, Math.max(2, yInner - yTop));
      ctx.strokeRect(cx - dxVisPx / 2, yTop, dxVisPx, Math.max(2, yInner - yTop));

      const side = state.x0 >= 0 ? 1 : -1;
      const xRLine = cx + side * (dxVisPx / 2 + 9);
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(xRLine, yZero);
      ctx.lineTo(xRLine, yTop);
      ctx.stroke();

      ctx.fillStyle = '#1e3a8a';
      ctx.font = '700 11px JetBrains Mono, monospace';
      ctx.textAlign = side > 0 ? 'left' : 'right';
      ctx.fillText(`R=${fmt(rOut)}`, xRLine + side * 4, (yZero + yTop) / 2);

      if (rIn > 0.004 && yZero - yInner > 16) {
        ctx.fillStyle = '#dc2626';
        ctx.textAlign = side > 0 ? 'right' : 'left';
        ctx.fillText(`r=${fmt(rIn)}`, cx - side * (dxVisPx / 2 + 5), (yZero + yInner) / 2 + 4);
      }
    }

    // Puntos clave
    const pts = cfg.id === 'ismai'
      ? [
          { x: -1, y: 1, lbl: 'B(−1, 1)', align: 'right', dx: -7, dy: -6 },
          { x: 1, y: 1, lbl: 'A(1, 1)', align: 'left', dx: 7, dy: -6 },
          { x: -0.5, y: 0, lbl: '−0,5', align: 'center', dx: 0, dy: 18 },
          { x: 0.5, y: 0, lbl: '0,5', align: 'center', dx: 0, dy: 18 }
        ]
      : [
          { x: -X_LIMIT_2A, y: 4, lbl: '(−1,15 ; 4)', align: 'right', dx: -7, dy: 16 },
          { x: X_LIMIT_2A, y: 4, lbl: '(1,15 ; 4)', align: 'left', dx: 7, dy: 16 }
        ];

    pts.forEach((pt) => {
      const px = toX(pt.x);
      const py = toY(pt.y);
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#1e3a8a';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = pt.align;
      ctx.fillText(pt.lbl, px + pt.dx, py + pt.dy);
    });

    ctx.fillStyle = '#475569';
    ctx.font = '600 11px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    const xTicks = cfg.id === 'ismai' ? [-1, -0.5, 0, 0.5, 1] : [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
    xTicks.forEach((gx) => {
      if (cfg.id === 'ismai' && Math.abs(gx) === 0.5) return;
      ctx.fillText(fmt(gx, gx % 1 === 0 ? 0 : 1), toX(gx), toY(0) + 18);
    });
    ctx.textAlign = 'right';
    const yTicks = cfg.id === 'ismai' ? [0.5, 1] : [1, 2, 3, 4];
    yTicks.forEach((gy) => {
      ctx.fillText(fmt(gy, cfg.id === 'ismai' ? 1 : 0), toX(0) - 6, toY(gy) + 4);
    });
  }

  ctx.restore();
}

/* =========================================================================
   LIENZO DIDÁCTICO INFERIOR:
   - CAPAS: Cortar y desenrollar el tubo (2πr · h · dx)
   - ARANDELAS: Extracción coaxial 3D del núcleo rojo desde DENTRO del disco azul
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
    /* ---------- CAPA CILÍNDRICA (DESENROLLAR) ---------- */
    const r = state.x0;
    const h = cfg.h(r);
    const perim = 2 * Math.PI * r;
    const t = state.unrollProgress;

    const cylCx = W * 0.2;
    const cylCy = H * 0.54;
    const rx = Math.max(14, (r / cfg.b) * Math.min(56, W * 0.12));
    const ry = rx * 0.36;
    const cylH = Math.max(12, (h / 2.2) * 84);

    ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cylCx, cylCy + cylH / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(14, 165, 233, 0.52)';
    ctx.fillRect(cylCx - rx, cylCy - cylH / 2, rx * 2, cylH);
    ctx.beginPath();
    ctx.moveTo(cylCx - rx, cylCy - cylH / 2);
    ctx.lineTo(cylCx - rx, cylCy + cylH / 2);
    ctx.moveTo(cylCx + rx, cylCy - cylH / 2);
    ctx.lineTo(cylCx + rx, cylCy + cylH / 2);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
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
    ctx.strokeStyle = '#dc2626';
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

    const boxLeft = W * 0.46;
    const maxPlateW = W * 0.44;
    const maxPerim = 2 * Math.PI * cfg.b;
    const targetPlateW = Math.max(28, (perim / maxPerim) * maxPlateW);
    const currentPlateW = Math.max(16, targetPlateW * (0.15 + 0.85 * t));
    const plateH = cylH;
    const boxTop = cylCy - plateH / 2;
    const depthX = 10;
    const depthY = -7;

    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(boxLeft, boxTop);
    ctx.lineTo(boxLeft + depthX, boxTop + depthY);
    ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + depthY);
    ctx.lineTo(boxLeft + currentPlateW, boxTop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(boxLeft + currentPlateW, boxTop);
    ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + depthY);
    ctx.lineTo(boxLeft + currentPlateW + depthX, boxTop + plateH + depthY);
    ctx.lineTo(boxLeft + currentPlateW, boxTop + plateH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(14, 165, 233, 0.85)';
    ctx.fillRect(boxLeft, boxTop, currentPlateW, plateH);
    ctx.strokeRect(boxLeft, boxTop, currentPlateW, plateH);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Largo = 2πr = ${fmt(perim)}`, boxLeft + currentPlateW / 2, boxTop + plateH + 20);
    ctx.textAlign = 'left';
    ctx.fillText(`h = ${fmt(h)}`, boxLeft + currentPlateW + depthX + 6, boxTop + plateH / 2 + 4);
    ctx.fillStyle = '#0369a1';
    ctx.fillText(`Δx = ${fmt(dx)}`, boxLeft + currentPlateW + depthX - 8, boxTop + depthY - 5);

    const dV = perim * h * dx;
    dom.shellLiveFormula.innerHTML = `
      <div>
        <strong>Capa en x₀ = ${fmt(r)}:</strong>
        radio <code>r = ${fmt(r)}</code> ·
        altura <code>h = ${fmt(h)}</code> ·
        grosor <code>Δx = ${fmt(dx)}</code>
      </div>
      <div style="font-family:var(--mono); font-weight:800; color:#0369a1;">
        ΔV = 2πr · h · Δx = ${fmt(dV, 3)} u³
      </div>
    `;
  } else {
    /* ---------- EXTRACCIÓN COAXIAL 3D (DISCO AZUL + NÚCLEO ROJO QUE SALE DE SU CENTRO) ---------- */
    const R = cfg.R(state.x0);
    const r = cfg.r(state.x0);
    const hasHole = r > 0.004;
    const areaExt = Math.PI * R * R;
    const areaInt = Math.PI * r * r;
    const vExt = areaExt * dx;
    const vInt = areaInt * dx;
    const dV = (areaExt - areaInt) * dx;

    const p = state.washerPhase; // [0, 1]
    const ease = (x) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };

    const tMark = ease((p - 0.22) / 0.26);
    const tSlide = hasHole ? ease((p - 0.50) / 0.50) : 0;

    // Geometría de proyección oblicua (cilindro tumbado sobre el eje X)
    const cy = H * 0.50;
    const maxRVal = cfg.id === 'ismai' ? 1.0 : 4.0;
    const maxRy = Math.min(68, H * 0.27);
    const rxRatio = 0.34;
    const thickPx = Math.max(36, Math.min(54, 34 + (dx / (cfg.b - cfg.a)) * 120));

    const outerRy = Math.max(12, (R / maxRVal) * maxRy);
    const outerRx = outerRy * rxRatio;
    const innerRy = hasHole ? Math.max(4, (r / maxRVal) * maxRy) : 0;
    const innerRx = innerRy * rxRatio;

    const leftX0 = W * 0.30 - thickPx * 0.5;
    const frontPlaneX = leftX0 + thickPx; // plano de la cara frontal del disco/arandela
    // El núcleo rojo se desplaza coaxialmente desde leftX0 hasta salir completamente por la derecha
    const slideDist = (W * 0.70 - thickPx * 0.5) - leftX0;
    const coreX0 = leftX0 + slideDist * tSlide;

    // Helpers limpios para siluetas cilíndricas
    const traceCylinderBody = (x0, rx, ry) => {
      ctx.beginPath();
      ctx.moveTo(x0, cy - ry);
      ctx.lineTo(x0 + thickPx, cy - ry);
      ctx.ellipse(x0 + thickPx, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(x0, cy + ry);
      ctx.ellipse(x0, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, false);
      ctx.closePath();
    };

    const drawCoreCylinder = (x0, rx, ry, alpha = 1) => {
      if (ry < 1) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
      g.addColorStop(0, '#fca5a5');
      g.addColorStop(0.42, '#dc2626');
      g.addColorStop(1, '#991b1b');
      traceCylinderBody(x0, rx, ry);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(x0 + thickPx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fecaca';
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    };

    // 1. Eje X verde (mitad trasera, detrás del disco)
    ctx.save();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(22, cy);
    ctx.lineTo(leftX0, cy);
    ctx.stroke();
    ctx.restore();

    // 2. Cuerpo exterior del disco azul (siempre MISMA paleta azul acero, sin cambios raros)
    const outerAlpha = (hasHole && tMark > 0.01 && tSlide < 0.08) ? 0.52 : 1.0;
    ctx.save();
    ctx.globalAlpha = outerAlpha;
    const blueGrad = ctx.createLinearGradient(0, cy - outerRy, 0, cy + outerRy);
    blueGrad.addColorStop(0, '#60a5fa');
    blueGrad.addColorStop(0.42, '#2563eb');
    blueGrad.addColorStop(1, '#1e3a8a');
    traceCylinderBody(leftX0, outerRx, outerRy);
    ctx.fillStyle = blueGrad;
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 3. Si estamos en Fase 2 (sin salir aún), dibujamos el núcleo rojo en rayos X DENTRO del disco
    if (hasHole && tMark > 0.01 && tSlide < 0.05) {
      drawCoreCylinder(leftX0, innerRx, innerRy, 0.78 * tMark);
    }

    // 4. Cara frontal del disco azul (con agujero recortado cuando el núcleo empieza a salir)
    const showHoleOpening = hasHole && tSlide >= 0.05;
    ctx.save();
    ctx.globalAlpha = (hasHole && tMark > 0.01 && tSlide < 0.08) ? 0.55 : 1.0;
    ctx.beginPath();
    ctx.ellipse(frontPlaneX, cy, outerRx, outerRy, 0, 0, Math.PI * 2, false);
    if (showHoleOpening) {
      ctx.ellipse(frontPlaneX, cy, innerRx, innerRy, 0, 0, Math.PI * 2, true);
    }
    ctx.fillStyle = '#93c5fd';
    ctx.fill('evenodd');
    ctx.restore();

    // 5. Interior del túnel del agujero (recortado estrictamente dentro de la abertura frontal)
    if (showHoleOpening) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(frontPlaneX, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.clip();

      // Fondo hueco claro
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(frontPlaneX - innerRx - 2, cy - innerRy - 2, innerRx * 2 + 4, innerRy * 2 + 4);

      // Profundidad interior del agujero
      const tunnelGrad = ctx.createLinearGradient(0, cy - innerRy, 0, cy + innerRy);
      tunnelGrad.addColorStop(0, 'rgba(30, 58, 138, 0.55)');
      tunnelGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.25)');
      tunnelGrad.addColorStop(1, 'rgba(147, 197, 253, 0.35)');
      ctx.beginPath();
      ctx.ellipse(leftX0, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(frontPlaneX, cy, innerRx, innerRy, 0, 0, Math.PI * 2, false);
      ctx.ellipse(leftX0, cy, innerRx, innerRy, 0, 0, Math.PI * 2, true);
      ctx.fillStyle = tunnelGrad;
      ctx.fill('evenodd');

      // Si el núcleo todavía está saliendo, dibujamos la parte de su pared que aún asoma DENTRO del túnel
      if (coreX0 < frontPlaneX) {
        drawCoreCylinder(coreX0, innerRx, innerRy, 0.95);
      }
      ctx.restore();
    }

    // 6. Contornos limpios de la cara frontal azul (siempre por ENCIMA de la parte interna del núcleo)
    ctx.beginPath();
    ctx.ellipse(frontPlaneX, cy, outerRx, outerRy, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    if (showHoleOpening) {
      ctx.beginPath();
      ctx.ellipse(frontPlaneX, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 7. Parte del núcleo rojo que YA SALIÓ por delante del plano frontal (efecto pistón 100% real)
    if (hasHole && tSlide >= 0.05) {
      ctx.save();
      // Recortamos al lado derecho del plano frontal para que NUNCA monte por encima de la cara azul
      const clipStartX = coreX0 > frontPlaneX + 8 ? 0 : frontPlaneX;
      ctx.beginPath();
      ctx.rect(clipStartX, 0, W - clipStartX, H);
      ctx.clip();

      // Si aún está parcialmente metido, solo sobresale la parte derecha del núcleo
      drawCoreCylinder(coreX0, innerRx, innerRy, 1.0);
      ctx.restore();

      // Si ya salió del todo, trazamos también un pequeño borde izquierdo limpio en la base del cilindro rojo
      if (coreX0 <= frontPlaneX + 8) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(frontPlaneX, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. Eje X verde continuando hacia la derecha (sale del centro del núcleo)
    const axisResumeX = (hasHole && tSlide >= 0.05) ? coreX0 + thickPx + innerRx : frontPlaneX + outerRx;
    ctx.save();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(Math.min(W - 22, axisResumeX), cy);
    ctx.lineTo(W - 22, cy);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#16a34a';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Eje X', W - 22, cy - 8);

    // 9. Etiquetas y cotas claras
    const leftCenterX = leftX0 + thickPx * 0.5;
    ctx.textAlign = 'center';
    ctx.font = '700 11.5px Inter, sans-serif';
    if (!hasHole) {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('DISCO MACIZO (sin hueco)', leftCenterX, 22);
    } else if (tSlide < 0.15) {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('Disco exterior (azul)', leftCenterX, 22);
    } else {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('Arandela resultante', leftCenterX, 22);
    }

    // Cota de grosor Δx arriba del disco azul
    const brY = cy - outerRy - 11;
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX0, brY);
    ctx.lineTo(frontPlaneX, brY);
    ctx.moveTo(leftX0, brY - 4);
    ctx.lineTo(leftX0, brY + 4);
    ctx.moveTo(frontPlaneX, brY - 4);
    ctx.lineTo(frontPlaneX, brY + 4);
    ctx.stroke();
    ctx.fillStyle = '#1e40af';
    ctx.font = '700 11px JetBrains Mono, monospace';
    ctx.fillText(`Δx = ${fmt(dx)}`, leftCenterX, brY - 7);

    // Flecha radio exterior R
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX0 - 15, cy);
    ctx.lineTo(leftX0 - 15, cy - outerRy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leftX0 - 19, cy - outerRy + 6);
    ctx.lineTo(leftX0 - 15, cy - outerRy);
    ctx.lineTo(leftX0 - 11, cy - outerRy + 6);
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.textAlign = 'right';
    ctx.fillText(`R = ${fmt(R)}`, leftX0 - 21, cy - outerRy * 0.5 + 4);

    // Etiqueta del núcleo extraído si hay hueco y salió
    if (hasHole && tSlide > 0.25) {
      const coreMidX = coreX0 + thickPx * 0.5;
      const gapMid = (frontPlaneX + coreX0) * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (tSlide - 0.2) * 1.6);

      if (coreX0 > frontPlaneX + 26) {
        ctx.fillStyle = '#dc2626';
        ctx.font = '800 22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('−', gapMid, cy - 16);
      }

      ctx.fillStyle = '#991b1b';
      ctx.font = '700 11.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Núcleo extraído (hueco)', coreMidX, 22);

      ctx.font = '700 11px JetBrains Mono, monospace';
      ctx.fillText(`r = ${fmt(r)}`, coreMidX, cy + Math.max(24, innerRy) + 18);
      ctx.fillText(`Δx = ${fmt(dx)}`, coreMidX, cy - Math.max(14, innerRy) - 10);
      ctx.restore();
    }

    // Resumen inferior en el canvas
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    if (!hasHole) {
      ctx.fillText(
        `Zona sin hueco (|x₀| ≤ 0,5): ΔV = πR² · Δx = π(${fmt(R)}²) · ${fmt(dx)} = ${fmt(vExt, 4)} u³`,
        W * 0.5,
        H - 14
      );
    } else if (p < 0.25) {
      ctx.fillText(
        `Paso 1: Disco macizo azul = πR² · Δx = ${fmt(vExt, cfg.volDigits)} u³`,
        W * 0.5,
        H - 14
      );
    } else if (p < 0.55) {
      ctx.fillText(
        `Paso 2: Núcleo rojo interior (r = ${fmt(r)}, mismo grosor Δx)`,
        W * 0.5,
        H - 14
      );
    } else {
      ctx.fillText(
        `ΔV = π(R² − r²)·Δx = ${fmt(vExt, cfg.volDigits)} − ${fmt(vInt, cfg.volDigits)} = ${fmt(dV, cfg.volDigits)} u³`,
        W * 0.5,
        H - 14
      );
    }

    dom.shellLiveFormula.innerHTML = hasHole
      ? `
        <div>
          <strong>Arandela en x₀ = ${fmt(state.x0)}:</strong>
          <code>R = ${fmt(R)}</code> ·
          <code>r = ${fmt(r)}</code> ·
          grosor <code>Δx = ${fmt(dx)}</code>
        </div>
        <div style="font-family:var(--mono); font-weight:800; color:#1e40af;">
          ΔV = π(${fmt(R)}² − ${fmt(r)}²)·${fmt(dx)} = ${fmt(dV, cfg.volDigits + 1)} u³
        </div>
      `
      : `
        <div>
          <strong>Disco macizo en x₀ = ${fmt(state.x0)}:</strong>
          <code>R = ${fmt(R)}</code> ·
          <code>r = 0</code> (no hay hueco) ·
          grosor <code>Δx = ${fmt(dx)}</code>
        </div>
        <div style="font-family:var(--mono); font-weight:800; color:#1e40af;">
          ΔV = π·${fmt(R)}²·${fmt(dx)} = ${fmt(vExt, cfg.volDigits + 1)} u³
        </div>
      `;
  }

  ctx.restore();
}

/* =========================================================================
   ARRASTRAR FRANJA DIRECTAMENTE SOBRE EL LIENZO 2D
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
  const d = cfg.volDigits;
  const { sum } = computeRiemannPieces(cfg, state.nShells);
  const relErr = (Math.abs(sum - cfg.exactVol) / cfg.exactVol) * 100;
  const sweptFraction = state.angleDeg / 360;
  const sweptVol = cfg.exactVol * sweptFraction;
  const pieceWord = cfg.method === 'shells'
    ? (state.nShells === 1 ? 'capa' : 'capas')
    : (state.nShells === 1 ? 'pieza' : 'piezas');

  dom.lblAngle.textContent = `${Math.round(state.angleDeg)}°`;
  dom.lblX0.textContent = `x₀ = ${fmt(state.x0)}`;
  dom.lblN.textContent = `N = ${state.nShells} ${pieceWord}`;

  dom.activeCasePill.textContent = cfg.title;
  dom.kpiExact.textContent = `${fmt(cfg.exactVol, d)} u³`;
  dom.kpiExactFrac.textContent = `Exacto: ${cfg.exactFracText}`;

  dom.kpiNLabel.textContent = cfg.method === 'shells' ? 'Suma de N Capas' : 'Suma de N Piezas';
  dom.kpiRiemann.textContent = `${fmt(sum, d)} u³`;
  dom.kpiRiemannSub.textContent = `N = ${state.nShells} · Error: ${fmt(relErr, 2)}%`;

  dom.kpiSwept.textContent = `${fmt(sweptVol, d)} u³`;
  dom.kpiSweptSub.textContent = `Giro: ${Math.round(state.angleDeg)}° (${Math.round(sweptFraction * 100)}%)`;

  if (cfg.method === 'shells') {
    dom.overlay2DInfo.textContent = `Franja en x₀ = ${fmt(state.x0)} · radio r = ${fmt(state.x0)} · h = ${fmt(cfg.h(state.x0))}`;
  } else {
    const rVal = cfg.r(state.x0);
    dom.overlay2DInfo.textContent = rVal > 0.004
      ? `Arandela en x₀ = ${fmt(state.x0)} · R = ${fmt(cfg.R(state.x0))} · r = ${fmt(rVal)}`
      : `Disco macizo en x₀ = ${fmt(state.x0)} · R = ${fmt(cfg.R(state.x0))} · sin hueco`;
  }

  dom.overlay3DInfo.textContent = state.angleDeg >= 360
    ? `Sólido completo (360°) · V = ${fmt(cfg.exactVol, d)} u³`
    : `Giro parcial (${Math.round(state.angleDeg)}°) · V = ${fmt(sweptVol, d)} u³`;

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
  dom.tabIsmai.classList.toggle('active', caseId === 'ismai');
  dom.tabA.classList.toggle('active', caseId === 'a');
  dom.tabB.classList.toggle('active', caseId === 'b');
  dom.tab2A.classList.toggle('active', caseId === '2a');

  // Enunciado
  dom.statementBadge.textContent = cfg.statementBadge;
  dom.statementText.innerHTML = cfg.statementHtml;
  dom.statementMethodPill.innerHTML = cfg.recommendedHtml;

  // Banner superior
  if (!isWasher) {
    dom.methodCardTitle.textContent = 'Método de las Capas Cilíndricas (Eje Y)';
    dom.methodCardPill.textContent = 'Franja ∥ Eje Y';
    dom.methodCardPill.className = 'pill pill-blue';
    dom.methodCardDesc.innerHTML =
      'La franja vertical es <strong>paralela</strong> al eje Y. Al girar forma un <strong>tubo hueco</strong> de radio <strong>r = x</strong>, altura <strong>h</strong> y grosor <strong>dx</strong>.';
    dom.formulaShellWrap.style.display = 'block';
    dom.formulaWasherWrap.style.display = 'none';
  } else {
    dom.methodCardTitle.textContent = caseId === 'ismai'
      ? 'Método de Discos y Arandelas (Eje X)'
      : 'Método de las Arandelas (Eje X)';
    dom.methodCardPill.textContent = 'Franja ⊥ Eje X';
    dom.methodCardPill.className = 'pill pill-blue';
    dom.methodCardDesc.innerHTML = caseId === 'ismai'
      ? 'La franja vertical es <strong>perpendicular</strong> al eje X. Para |x| ≤ 0,5 es un <strong>disco macizo</strong>; para 0,5 &lt; |x| ≤ 1 las tangentes crean un <strong>hueco cónico</strong> (arandela).'
      : 'La franja vertical es <strong>perpendicular</strong> al eje X. Al girar forma una <strong>arandela</strong> de radio exterior <strong>R = 4</strong>, núcleo interior <strong>r = 3x²</strong> y grosor <strong>dx</strong>.';
    dom.formulaShellWrap.style.display = 'none';
    dom.formulaWasherWrap.style.display = 'block';
  }

  dom.ctrlRotTitle.textContent = `1. Rotación alrededor del eje ${cfg.axis}`;
  dom.ctrlX0Title.textContent = isWasher ? '2. Posición de la pieza (x₀)' : '2. Posición de la capa muestra (x₀)';
  dom.ctrlNTitle.textContent = isWasher ? '3. Cantidad de piezas (suma)' : '3. Cantidad de capas (suma)';
  dom.btnToggleShells.textContent = isWasher ? 'Ver N arandelas en 3D' : 'Ver N tubos en 3D';
  dom.chkSampleText.textContent = isWasher ? 'Pieza muestra destacada' : 'Capa muestra destacada';
  dom.chkNText.textContent = isWasher ? 'Suma de N piezas 3D' : 'Suma de N tubos 3D';

  dom.legAxis2D.textContent = `Eje ${cfg.axis} (giro)`;
  dom.legAxis3D.textContent = `Eje ${cfg.axis} (giro)`;
  dom.legPiece3D.textContent = isWasher ? 'Arandela / disco actual' : 'Capa cilíndrica (tubo)';

  if (caseId === 'b') {
    dom.holeIndicator.style.display = 'inline-flex';
    dom.holeIndicator.textContent = '● Hueco cilíndrico (radio 1)';
  } else if (caseId === '2a') {
    dom.holeIndicator.style.display = 'inline-flex';
    dom.holeIndicator.textContent = '● Hueco parabólico (r = 3x²)';
  } else if (caseId === 'ismai') {
    dom.holeIndicator.style.display = 'inline-flex';
    dom.holeIndicator.textContent = '● Dos huecos cónicos (en |x| > 0,5)';
  } else {
    dom.holeIndicator.style.display = 'none';
  }

  // Panel de anatomía
  if (!isWasher) {
    dom.anatomyTitle.textContent = '¿De dónde sale dV = 2πr · h · dx?';
    dom.anatomyDesc.innerHTML =
      'Al cortar y estirar el tubo se obtiene una placa rectangular de largo <strong>2πr</strong>, alto <strong>h</strong> y grosor <strong>Δx</strong>:';
    dom.btnAnimateUnroll.textContent = '✂️ Cortar y extender tubo';
    dom.washerPhaseControls.style.display = 'none';
  } else {
    dom.anatomyTitle.textContent = '¿De dónde sale dV = π(R² − r²) · dx? — Desglose animado';
    dom.anatomyDesc.innerHTML =
      'Observa cómo el <strong>núcleo rojo interior</strong> (hueco) sale en línea recta desde el <strong>centro del disco azul</strong> a lo largo del eje X:';
    dom.btnAnimateUnroll.textContent = '▶ Animar extracción del hueco';
    dom.washerPhaseControls.style.display = 'flex';
    syncWasherPhaseUI();
  }

  // Tabla comparativa resaltada
  const rows = dom.comparisonTable.querySelectorAll('tbody tr');
  rows.forEach((tr) => {
    tr.classList.toggle('active-col-ismai', caseId === 'ismai');
    tr.classList.toggle('active-col-a', caseId === 'a');
    tr.classList.toggle('active-col-b', caseId === 'b');
    tr.classList.toggle('active-col-2a', caseId === '2a');
  });

  // Pasos
  dom.walkthroughTitle.textContent = `Solución Paso a Paso · ${cfg.title}`;
  dom.stepsCaseIsmai.style.display = caseId === 'ismai' ? 'grid' : 'none';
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
  dom.tabIsmai.addEventListener('click', () => switchCase('ismai'));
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

  dom.sliderWasherPhase.addEventListener('input', (e) => {
    state.animatingWasher = false;
    state.washerPhase = Number(e.target.value);
    syncWasherPhaseUI();
    drawAnatomyCanvas();
  });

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
    state.x0 += state.scanDirection * dt * (span * 0.30);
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
    state.washerPhase += dt * 0.38;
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
  switchCase('ismai'); // Abre directamente en el ejercicio de examen de Ismai
  requestAnimationFrame(animate);
}

initApp();
