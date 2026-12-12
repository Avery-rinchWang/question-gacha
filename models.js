import * as THREE from './vendor/three.module.js';
import { paintMotif } from './decorations.js';

const palettes = {
  rabbit: { body: '#f8cbc4', trim: '#ee9bb7', lid: '#ffe7db', animal: '#fff2e7', ear: '#ef9db7', knob: '#98c9bd', stand: '#edacbd', glass: '#e0a5c2', ink: '#b47c8a' },
  mouse: { body: '#dbcfec', trim: '#b39bd6', lid: '#edddf5', animal: '#d3c8e1', ear: '#f1a9bc', knob: '#f5cc80', stand: '#b9a6e3', glass: '#afa7e3', ink: '#8d7aab' },
  cat: { body: '#f5c79c', trim: '#eba76e', lid: '#ffe0bb', animal: '#f7c996', ear: '#f2a8a4', knob: '#9dcbb8', stand: '#efba91', glass: '#dfb68f', ink: '#ac765b' },
  dog: { body: '#b3d7ec', trim: '#83b9db', lid: '#d7e9f7', animal: '#fff0d6', ear: '#dca77d', knob: '#efb491', stand: '#a5ccdd', glass: '#83b7d5', ink: '#698fa7' },
  christmas: { body: '#4d805f', trim: '#bd5760', lid: '#fff1da', knob: '#e9bd70', stand: '#6c9b83', glass: '#c2dbd2', ink: '#536d57' },
};

const candy = [
  ['#fff0f5', '#ed8db4'], ['#fff1c8', '#eeb765'], ['#efe7ff', '#ad98dc'],
  ['#d8f4ea', '#82c9b6'], ['#deeffe', '#87b9e0'], ['#ffe7d6', '#eeb18f'],
];
const christmasCandy = [
  ['#ffedda', '#c85a62'], ['#f9e9bf', '#6ca78e'], ['#ffeccf', '#e5b665'],
  ['#fff0e6', '#d88b86'], ['#e2f1de', '#518973'], ['#f8ecd5', '#ca6d72'],
];

const fill = [
  [-.52, 1.86, .32], [-.14, 1.76, .58], [.29, 1.79, .53], [.62, 1.92, .31],
  [-.76, 2.16, .24], [-.37, 2.16, .65], [.05, 2.16, .70], [.49, 2.21, .60],
  [.78, 2.28, .23], [-.56, 2.47, .39], [-.15, 2.51, .61], [.29, 2.56, .55],
  [.65, 2.57, .30], [-.71, 2.38, -.23], [-.33, 2.37, -.38], [.10, 2.39, -.35],
  [.57, 2.41, -.34], [-.32, 2.79, .22], [.14, 2.86, .32], [.43, 2.75, -.10],
  [-.30, 1.97, -.32], [.20, 1.96, -.42], [.55, 2.00, -.12], [-.60, 2.07, -.18],
];
const sphere = new THREE.SphereGeometry(1, 36, 24);
const upper = new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
const lower = new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
const join = new THREE.TorusGeometry(1, .033, 8, 32).rotateX(Math.PI / 2);
const labelPatch = new THREE.SphereGeometry(1.009, 18, 12, Math.PI / 2 - .48, .96, .73, .74);
const materials = new Map();
const outlines = new Map();
const labels = new Map();

function matte(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .93 }));
  return materials.get(color);
}

function mesh(parent, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}

function oval(parent, color, x, y, z, width, height, depth, tilt = 0) {
  const object = mesh(parent, sphere, matte(color), x, y, z);
  object.scale.set(width, height, depth);
  object.rotation.z = tilt;
  return object;
}

function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}

function lathe(parent, color, points, depth = 1) {
  const object = mesh(parent, new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 72), matte(color), 0, 0, 0);
  object.scale.z = depth;
  return object;
}

function roundFace(width, height, radius) {
  const shape = new THREE.Shape();
  const l = -width / 2;
  const b = -height / 2;
  const r = width / 2;
  const t = height / 2;
  shape.moveTo(l + radius, b);
  shape.lineTo(r - radius, b);
  shape.quadraticCurveTo(r, b, r, b + radius);
  shape.lineTo(r, t - radius);
  shape.quadraticCurveTo(r, t, r - radius, t);
  shape.lineTo(l + radius, t);
  shape.quadraticCurveTo(l, t, l, t - radius);
  shape.lineTo(l, b + radius);
  shape.quadraticCurveTo(l, b, l + radius, b);
  return shape;
}

function extrude(parent, shape, color, x, y, z, depth, bevel) {
  return mesh(parent, new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 14, steps: 1, bevelEnabled: true, bevelThickness: bevel,
    bevelSize: bevel, bevelSegments: 4,
  }), matte(color), x, y, z);
}

function ring(parent, color, x, y, z, radius, thickness) {
  return mesh(parent, new THREE.TorusGeometry(radius, thickness, 14, 60), matte(color), x, y, z);
}

function tube(parent, color, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(parent, new THREE.TubeGeometry(path, 14, radius, 7, false), matte(color), 0, 0, 0);
}

function outline(object, color, width = .011) {
  const key = color + width;
  if (!outlines.has(key)) {
    // Expand back faces in view space so squashed and rotated parts keep the same line weight.
    outlines.set(key, new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { ink: { value: new THREE.Color(color) }, width: { value: width } },
      vertexShader: `
        uniform float width;
        void main() {
          vec4 point = modelViewMatrix * vec4(position, 1.);
          point.xyz += normalize(normalMatrix * normal) * width;
          gl_Position = projectionMatrix * point;
        }
      `,
      fragmentShader: `
        uniform vec3 ink;
        void main() {
          gl_FragColor = vec4(ink, 1.);
          #include <colorspace_fragment>
        }
      `,
    }));
  }
  mesh(object, object.geometry, outlines.get(key), 0, 0, 0);
  return object;
}

function capsule(parent, kind, index, radius) {
  const object = group(parent);
  const colors = kind === 'christmas' ? christmasCandy : candy;
  const [top, bottom] = colors[index % colors.length];
  mesh(object, upper, matte(top), 0, 0, 0);
  mesh(object, lower, matte(bottom), 0, 0, 0);
  mesh(object, join, matte(kind === 'christmas' ? '#d7b789' : '#c3a5ab'), 0, 0, 0);
  const motif = index % 2;
  const labelKey = `${kind}-${motif}`;
  if (!labels.has(labelKey)) {
    const image = document.createElement('canvas');
    image.width = image.height = 192;
    paintMotif(image, kind, motif, 1.08);
    const map = new THREE.CanvasTexture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    labels.set(labelKey, new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, depthWrite: false, alphaTest: .08 }));
  }
  const label = mesh(object, labelPatch, labels.get(labelKey), 0, 0, 0);
  label.renderOrder = 1;
  object.scale.setScalar(radius);
  return object;
}

function catEar(parent, palette, side) {
  const ear = group(parent, side * .41, 3.96, .17);
  ear.rotation.z = side * -.22;
  const triangle = new THREE.Shape();
  triangle.moveTo(-.22, -.13);
  triangle.quadraticCurveTo(-.29, -.12, -.19, .06);
  triangle.lineTo(-.06, .32);
  triangle.quadraticCurveTo(0, .43, .075, .31);
  triangle.lineTo(.21, .04);
  triangle.quadraticCurveTo(.29, -.12, .18, -.13);
  triangle.closePath();
  outline(extrude(ear, triangle, palette.animal, 0, 0, -.09, .20, .064), palette.ink);
  const inner = extrude(ear, triangle, palette.ear, 0, .012, .16, .014, .028);
  inner.scale.set(.65, .63, 1);
  outline(inner, '#c38787', .007);
}

function animalTop(parent, kind, palette) {
  for (const side of [-1, 1]) {
    if (kind === 'rabbit') {
      const ear = group(parent, side * .37, 4.18, .08);
      ear.rotation.z = -side * .26;
      outline(oval(ear, palette.animal, 0, 0, 0, .207, .51, .17), palette.ink);
      outline(oval(ear, palette.ear, 0, .055, .135, .120, .345, .056), '#c98e9d', .006);
    } else if (kind === 'mouse') {
      const ear = group(parent, side * .60, 3.93, .12);
      outline(oval(ear, palette.animal, 0, 0, 0, .30, .30, .17), palette.ink);
      outline(oval(ear, palette.ear, 0, 0, .133, .208, .208, .069), '#c98e9d', .007);
    } else if (kind === 'cat') {
      catEar(parent, palette, side);
    }
  }

  const dog = kind === 'dog';
  outline(oval(parent, palette.animal, 0, 3.83, .22, .64, .34, .435), dog ? '#b49780' : palette.ink);
  if (dog) {
    for (const side of [-1, 1]) {
      outline(oval(parent, palette.ear, side * .57, 3.76, .34, .19, .34, .18, side * .33), '#b38a6a');
    }
    oval(parent, '#ffe3c9', 0, 3.771, .638, .174, .108, .070);
  }
  const face = '#503544';
  for (const side of [-1, 1]) {
    oval(parent, face, side * .18, 3.865, .637, .034, .046, .020);
    oval(parent, '#fffcfb', side * .18 - .009, 3.880, .653, .009, .011, .006);
    if (kind === 'cat') {
      for (const row of [-1, 1]) {
        tube(parent, '#79594e', [
          [side * .32, 3.80 + row * .028, .59],
          [side * .43, 3.80 + row * .037, .57],
          [side * .49, 3.80 + row * .049, .53],
        ], .009);
      }
    } else {
      oval(parent, palette.ear, side * .282, 3.786, .591, .069, .030, .016, side * -.11);
    }
  }
  oval(parent, face, 0, 3.806, dog ? .705 : .665, .034, .023, .017);
  for (const side of [-1, 1]) {
    const smile = dog
      ? [[0, 3.793, .717], [side * .032, 3.752, .715], [side * .064, 3.763, .710]]
      : [[0, 3.790, .665], [side * .025, 3.759, .659], [side * .051, 3.771, .657]];
    tube(parent, face, smile, dog ? .010 : .008);
  }
}

function treeTop(parent) {
  const tiers = [
    { base: 3.12, width: 1.08, height: .64, color: '#497d5c' },
    { base: 3.47, width: .80, height: .62, color: '#578e65' },
    { base: 3.83, width: .54, height: .62, color: '#629b72' },
  ];
  for (const { base, width, height, color } of tiers) {
    const branches = [
      [0, base + .056], [.78 * width, base + .021], [.94 * width, base],
      [width, base + .045], [.97 * width, base + .104], [.85 * width, base + height * .30],
      [.61 * width, base + height * .55], [.32 * width, base + height * .80],
      [.09 * width, base + height * .96], [0, base + height],
    ];
    outline(lathe(parent, color, branches, .87), '#4f7656');
    const snow = [
      [.95 * width, base + .003], [width, base + .021], [1.016 * width, base + .046],
      [1.015 * width, base + .066], [.998 * width, base + .085], [.968 * width, base + .103],
    ];
    outline(lathe(parent, '#fff4df', snow, .87), '#9d9d7f', .007);
  }

  const decorations = [
    [-.65, 3.266, .648, '#cf6874'], [.48, 3.245, .798, '#edbb65'],
    [-.37, 3.616, .510, '#efc574'], [.35, 3.595, .563, '#cb5867'],
    [-.175, 3.98, .381, '#cd6470'], [.205, 3.934, .405, '#efc574'],
  ];
  for (const [x, y, z, color] of decorations) {
    outline(oval(parent, color, x, y, z, .060, .060, .047), '#8c705d', .006);
  }

  const star = new THREE.Shape();
  for (let point = 0; point < 10; point++) {
    const angle = Math.PI / 2 + point * Math.PI / 5;
    const radius = point % 2 ? .077 : .176;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    if (point === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  outline(extrude(parent, star, '#f4c970', 0, 4.521, .055, .075, .018), '#b38a53');
}

function emblem(parent, kind, palette) {
  const decal = group(parent, -.68, .79, .798);
  decal.rotation.y = -.48;
  decal.rotation.z = -.16;
  if (kind === 'rabbit') {
    for (let index = 0; index < 5; index++) {
      const angle = index * Math.PI * 2 / 5;
      oval(decal, '#fff3ee', .068 * Math.sin(angle), .068 * Math.cos(angle), .015, .048, .061, .026, -angle);
    }
    oval(decal, '#f5c172', 0, 0, .042, .046, .046, .019);
  } else if (kind === 'mouse') {
    const cheese = new THREE.Shape();
    cheese.moveTo(-.09, -.065);
    cheese.lineTo(.095, -.065);
    cheese.lineTo(.075, .09);
    cheese.lineTo(-.09, .025);
    cheese.closePath();
    extrude(decal, cheese, palette.knob, 0, 0, 0, .026, .014);
    oval(decal, '#d99c57', -.035, -.014, .043, .020, .015, .005);
    oval(decal, '#d99c57', .040, .027, .043, .017, .016, .005);
  } else if (kind === 'cat') {
    oval(decal, '#fff0d8', 0, -.028, .026, .078, .053, .020);
    for (const [x, y] of [[-.080, .035], [-.028, .074], [.033, .076], [.086, .039]]) {
      oval(decal, '#fff0d8', x, y, .026, .026, .032, .018);
    }
  } else if (kind === 'christmas') {
    const tree = new THREE.Shape();
    tree.moveTo(0, .111);
    tree.lineTo(.058, .039);
    tree.lineTo(.036, .039);
    tree.lineTo(.105, -.048);
    tree.lineTo(.030, -.048);
    tree.lineTo(.030, -.086);
    tree.lineTo(-.030, -.086);
    tree.lineTo(-.030, -.048);
    tree.lineTo(-.105, -.048);
    tree.lineTo(-.036, .039);
    tree.lineTo(-.058, .039);
    tree.closePath();
    extrude(decal, tree, '#fff0d1', 0, 0, 0, .024, .008);
    oval(decal, palette.knob, 0, .127, .020, .025, .025, .014);
  } else {
    extrude(decal, roundFace(.15, .055, .021), '#fff0d6', 0, 0, 0, .025, .01);
    for (const x of [-.084, .084]) {
      for (const y of [-.029, .029]) oval(decal, '#fff0d6', x, y, .017, .042, .041, .028);
    }
  }
}

function glass(parent, palette) {
  // Keep the globe transparent with a soft cast and a printed-looking edge.
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      tint: { value: new THREE.Color(palette.glass) },
      ink: { value: new THREE.Color(palette.ink) },
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform vec3 ink;
      varying vec3 vNormal;
      void main() {
        vec3 n = normalize(vNormal);
        float facing = max(0., n.z);
        float rim = pow(1. - facing, 2.);
        float line = 1. - smoothstep(.085, .17, facing);
        float haze = pow(max(0., dot(n, normalize(vec3(-.56, .63, .54)))), 7.);
        vec3 glassColor = mix(mix(tint, vec3(1., .979, .966), .28 + haze * .44), ink, line);
        gl_FragColor = vec4(glassColor, .035 + .29 * rim + .11 * haze + .52 * line);
        #include <colorspace_fragment>
      }
    `,
  });
  const shell = mesh(parent, sphere, material, 0, 2.60, 0);
  shell.scale.set(1.165, 1.141, .986);
  shell.renderOrder = 2;
}

function buildMachine(parent, kind, shadowTexture) {
  const palette = palettes[kind];
  const ink = palette.ink;
  const colorOffset = Object.keys(palettes).indexOf(kind);
  const set = group(parent);
  const stand = group(set, 0, 0, 0);
  outline(lathe(stand, palette.stand, [[0, .004], [1.42, .004], [1.55, .022], [1.63, .076], [1.66, .12], [1.64, .172], [1.59, .211], [1.51, .228], [0, .228]], .82), ink);
  lathe(stand, palette.lid, [[1.54, .193], [1.577, .195], [1.584, .212], [1.557, .228], [1.51, .231], [1.50, .211], [1.54, .193]], .82);
  const machine = group(set, 0, 0, -.06);
  outline(lathe(machine, palette.trim, [[0, .224], [1.05, .224], [1.145, .238], [1.192, .277], [1.191, .333], [1.151, .376], [0, .376]], .83), ink);
  const bodyProfile = kind === 'christmas'
    ? [[0, .319], [1.15, .319], [1.206, .352], [1.215, .417], [1.191, .54], [1.149, .82], [1.092, 1.12], [1.049, 1.36], [.987, 1.51], [.869, 1.577], [0, 1.577]]
    : [[0, .319], [1.11, .319], [1.159, .346], [1.179, .402], [1.174, .54], [1.154, .89], [1.118, 1.21], [1.073, 1.40], [.991, 1.532], [.873, 1.577], [0, 1.577]];
  outline(lathe(machine, palette.body, bodyProfile, .83), ink);
  outline(lathe(machine, palette.trim, [[0, 1.494], [.906, 1.494], [.983, 1.52], [.997, 1.567], [.976, 1.629], [.926, 1.660], [0, 1.660]], .88), ink);
  lathe(machine, palette.lid, [[.896, 1.629], [.955, 1.620], [.956, 1.642], [.930, 1.665], [.896, 1.673], [.887, 1.655], [.896, 1.629]], .88);

  if (kind === 'christmas') {
    treeTop(machine);
  } else {
    outline(lathe(machine, palette.trim, [[0, 3.429], [.751, 3.430], [.844, 3.447], [.895, 3.479], [.898, 3.518], [.879, 3.558], [.817, 3.581], [0, 3.581]], .88), ink);
    outline(lathe(machine, palette.lid, [[0, 3.503], [.84, 3.503], [.888, 3.522], [.881, 3.578], [.843, 3.640], [.772, 3.699], [.662, 3.751], [.483, 3.789], [.246, 3.815], [0, 3.824]], .88), ink);
    animalTop(machine, kind, palette);
  }

  const plate = group(machine, 0, 1.119, .869);
  outline(extrude(plate, roundFace(.77, .57, .105), palette.trim, 0, 0, 0, .050, .050), ink);
  outline(extrude(plate, roundFace(.68, .49, .072), palette.lid, 0, 0, .078, .025, .026), ink, .007);
  for (const x of [-.284, .284]) {
    for (const y of [-.191, .191]) oval(plate, palette.trim, x, y, .131, .021, .021, .009);
  }
  const knob = group(plate, 0, 0, .147);
  oval(knob, palette.knob, 0, 0, 0, .224, .224, .057);
  outline(ring(knob, '#fff3e9', 0, 0, .032, .208, .018), ink, .007);
  outline(extrude(knob, roundFace(.24, .070, .035), palette.lid, 0, 0, .060, .054, .025), ink, .006);
  knob.rotation.z = .27;
  const target = mesh(plate, sphere, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, .15);
  target.scale.set(.32, .28, .15);

  const chute = group(machine, 0, .555, .967);
  oval(chute, '#644552', 0, 0, 0, .235, .159, .032);
  const flap = extrude(chute, roundFace(.312, .086, .036), palette.knob, 0, -.068, .023, .024, .015);
  flap.rotation.x = .09;
  const chuteRim = outline(ring(chute, palette.trim, 0, 0, .017, .219, .043), ink);
  chuteRim.scale.y = .73;
  emblem(machine, kind, palette);
  for (let i = 0; i < 3; i++) oval(machine, palette.lid, .70 + i * .038, .743 + i * .012, .772 - i * .023, .014, .014, .011);

  const candies = fill.map(([x, y, z], index) => {
    const ball = capsule(machine, kind, index + colorOffset, .194 + Math.sin(index * 8.91) * .020);
    ball.position.set(x, y, z);
    ball.rotation.set(-.20 + Math.sin(index * 4.2) * .36, Math.sin(index * 1.1) * .49, Math.cos(index * 5.2) * .54);
    return { ball, home: ball.position.clone(), angle: ball.rotation.z };
  });
  glass(machine, palette);
  const prize = capsule(machine, kind, colorOffset, .15);
  prize.visible = false;

  addShadow(stand, shadowTexture, .237, 2.93, 2.06, .28, 0, -.065);
  const props = [[-1.49, .17, .53, 3], [1.48, .16, .71, 2]];
  for (const [x, r, z, color] of props) {
    const prop = capsule(set, kind, color + colorOffset, r);
    prop.position.set(x, r, z);
    prop.rotation.set(.43, x, x * .82);
    addShadow(set, shadowTexture, .008, .59, .38, .24, x, z + .025);
  }
  return { set, machine, knob, target, prize, candies };
}

function makeShadowTexture() {
  const image = document.createElement('canvas');
  image.width = image.height = 128;
  const context = image.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#693b50d1');
  gradient.addColorStop(.40, '#693b509e');
  gradient.addColorStop(.72, '#693b502e');
  gradient.addColorStop(1, '#693b5000');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addShadow(parent, map, y, width, depth, opacity, x = 0, z = 0) {
  const object = mesh(parent, new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, opacity,
  }), x, y, z);
  object.rotation.x = -Math.PI / 2;
}

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createMachineScene(canvas, { onKnob, onLost, hoverArea = canvas }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.33;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 50);
  camera.position.set(1.65, 4.25, 10.6);
  camera.lookAt(0, 2.23, 0);

  const key = new THREE.DirectionalLight('#fff2e6', 2.35);
  key.position.set(-4, 7, 5);
  const fillLight = new THREE.DirectionalLight('#e0e8ff', .82);
  fillLight.position.set(5, 3, 2);
  const rim = new THREE.DirectionalLight('#fffafa', 1.32);
  rim.position.set(2, 6, -5);
  scene.add(key, fillLight, rim, new THREE.HemisphereLight('#fdf0fb', '#a87e89', 1.42));
  const texture = makeShadowTexture();
  addShadow(scene, texture, 0, 4.5, 2.9, .57, .17, .06);
  const models = new Map();
  let active;
  let remaining = 100;
  let frame = 0;
  let action;
  let pointerTilt = 0;
  let lastPointerX;
  let returning;
  let lastFrame;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const paint = () => renderer.render(scene, camera);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const aspect = width / height;
    const span = Math.max(5.50, 3.95 / aspect);
    camera.left = -span * aspect / 2;
    camera.right = span * aspect / 2;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    paint();
  }
  new ResizeObserver(resize).observe(canvas);

  function setStock(count) {
    remaining = count;
    if (!active) return;
    const visible = Math.ceil(active.candies.length * Math.pow(count / 100, .65));
    active.candies.forEach(({ ball }, index) => { ball.visible = index < visible; });
    paint();
  }

  function animate(now) {
    frame = 0;
    if (!active) return;
    const rotation = active.set.rotation;
    const delta = lastFrame === undefined ? 1 / 60 : Math.min(.05, (now - lastFrame) / 1000);
    lastFrame = now;
    let settled;
    if (action) {
      rotation.y = damp(rotation.y, 0, 12, delta);
      const progress = clamp((now - action.start) / action.duration, 0, 1);
      action.step(progress);
      if (progress === 1) {
        const done = action.done;
        action = undefined;
        done();
      }
      settled = false;
    } else if (returning && !reduced()) {
      const t = clamp((now - returning.start) / 790, 0, 1);
      rotation.y = returning.yaw * (1 + Math.cos(Math.PI * t)) / 2;
      settled = t === 1;
      if (settled) returning = undefined;
    } else {
      returning = undefined;
      const targetTilt = lastPointerX !== undefined && !reduced() ? pointerTilt : 0;
      settled = Math.abs(rotation.y - targetTilt) < .001;
      rotation.y = settled ? targetTilt : damp(rotation.y, targetTilt, 13, delta);
    }
    paint();
    if (!settled) schedule();
    else lastFrame = undefined;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function motion(duration, step) {
    if (reduced()) { step(1); paint(); return Promise.resolve(); }
    returning = undefined;
    return new Promise(resolve => {
      action = { start: performance.now(), duration, step, done: resolve };
      schedule();
    });
  }

  function setTheme(kind, animateChange = true) {
    if (active) active.set.visible = false;
    if (!models.has(kind)) models.set(kind, buildMachine(scene, kind, texture));
    active = models.get(kind);
    returning = undefined;
    pointerTilt = 0;
    active.set.visible = true;
    active.set.rotation.y = 0;
    active.machine.rotation.z = 0;
    active.machine.position.set(0, 0, -.06);
    active.machine.scale.setScalar(1);
    setStock(remaining);
    resize();
    if (!animateChange) return Promise.resolve();
    return motion(440, t => {
      const ease = 1 - (1 - t) ** 3;
      active.set.rotation.y = -.27 * (1 - ease);
      active.machine.position.y = .42 * Math.sin(Math.PI * t) * (1 - t);
      active.machine.scale.setScalar(1 - .09 * (1 - ease));
    });
  }

  function draw(putBack = false) {
    const { candies, knob, machine, prize } = active;
    const dropDuration = 1060;
    const duration = putBack ? dropDuration + 580 : dropDuration;
    return motion(duration, progress => {
      const elapsed = progress * duration;
      const t = Math.min(1, elapsed / dropDuration);
      const turn = Math.min(1, t / .59);
      knob.rotation.z = .27 - Math.PI * 2 * (turn * turn * (3 - 2 * turn));
      machine.rotation.z = .044 * Math.sin(t * 26) * Math.sin(Math.PI * Math.min(1, t / .74));
      const bounce = t < .7 ? Math.sin(Math.PI * t / .7) : 0;
      candies.forEach(({ ball, home, angle }, index) => {
        const phase = index * 2.81 + t * 23;
        ball.position.set(home.x + Math.sin(phase) * .09 * bounce, home.y + Math.abs(Math.cos(phase)) * .19 * bounce, home.z);
        ball.rotation.z = angle + Math.cos(phase) * bounce;
      });
      const fall = clamp((t - .50) / .5, 0, 1);
      prize.visible = t > .51 && progress < 1;
      prize.position.set(.36 * fall, .53 - .17 * fall + .19 * Math.sin(fall * Math.PI * 2) * (1 - fall), .94 + .77 * fall);
      prize.rotation.set(fall * 3.8, .23, fall * -4);
      if (putBack && t === 1) {
        const lift = (elapsed - dropDuration) / (duration - dropDuration);
        const eased = lift * lift * (3 - 2 * lift);
        const arc = Math.sin(eased * Math.PI);
        prize.position.set(.36 * (1 - eased) + .44 * arc, .36 + 2.26 * eased, 1.71 - 1.03 * eased + .14 * arc);
        prize.rotation.set(3.8 - eased * 4.4, .23, -4 - eased * 5);
      }
    });
  }

  function receive() {
    return motion(320, t => { active.machine.rotation.z = .042 * Math.sin(t * Math.PI * 2) * (1 - t); });
  }

  function aim(event) {
    const box = canvas.getBoundingClientRect();
    pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(pointer, camera);
  }

  function leaveStage() {
    if (lastPointerX === undefined) return;
    lastPointerX = undefined;
    if (!action && !reduced()) returning = { start: performance.now(), yaw: active.set.rotation.y };
    schedule();
  }

  canvas.addEventListener('pointermove', event => {
    if (!active || event.pointerType === 'touch') return;
    aim(event);
    canvas.style.cursor = ray.intersectObject(active.target, false).length ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => { canvas.style.cursor = ''; });
  hoverArea.addEventListener('pointerenter', event => {
    if (!active || event.pointerType === 'touch' || reduced()) return;
    lastPointerX = event.clientX;
    pointerTilt = active.set.rotation.y;
    returning = undefined;
  });
  hoverArea.addEventListener('pointermove', event => {
    if (!active || event.pointerType === 'touch' || reduced()) return;
    if (lastPointerX === undefined) pointerTilt = active.set.rotation.y;
    const movement = event.clientX - (lastPointerX ?? event.clientX);
    lastPointerX = event.clientX;
    if (movement) {
      const range = Math.min(185, hoverArea.clientWidth * .4);
      pointerTilt = clamp(pointerTilt + movement * .46 / range, -.46, .46);
      schedule();
    }
  });
  hoverArea.addEventListener('pointerleave', leaveStage);
  canvas.addEventListener('click', event => {
    if (!active) return;
    aim(event);
    if (ray.intersectObject(active.target, false).length) onKnob();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    action?.done();
    action = undefined;
    onLost();
  });

  return { setTheme, setStock, draw, receive };
}
