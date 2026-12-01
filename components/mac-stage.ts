/*
 * O MacBook Pro 3D da seção "Agora também no computador" (só no navegador,
 * carregado sob demanda por `web-mac.tsx`). Proporções do MacBook Pro 14"
 * (2021+), em cm: base 31,26 × 22,12, alumínio prateado, teclado preto num
 * rebaixo preto com linha de funções de altura cheia e Touch ID, alto-falantes
 * dos dois lados, trackpad grande, tela de borda a borda com notch e a barra
 * de menus do macOS na faixa do notch.
 *
 * A imagem da tela NÃO é textura: é um elemento HTML de verdade (janela do
 * Safari com a versão web num iframe) posicionado por uma homografia sobre o
 * quadrilátero projetado da tela. O canvas fica por cima e "fura" a área da
 * tela (material que escreve alfa 0), então a tampa e o teclado tapam o HTML
 * como tapariam a tela. Com a câmera de frente (`dive` = 1) a homografia vira
 * uma escala 2D: texto nítido e clicável.
 */
import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ACESFilmicToneMapping,
  NoBlending,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// --- Medidas (cm) --------------------------------------------------------------

const BASE = { width: 31.26, depth: 22.12, thickness: 0.98, radius: 1.05, bevel: 0.3 };
const RIM = 0.07; // alumínio em volta do vidro preto da tampa
const BEZEL = { side: 0.36, top: 0.36, bottom: 0.72 };
const DISPLAY_W = BASE.width - 2 * (RIM + BEZEL.side);
/** Área do conteúdo (16:10, abaixo da faixa do notch): a janela do Safari. */
export const CONTENT = { width: DISPLAY_W, height: DISPLAY_W / 1.6 };
const STRIP = DISPLAY_W * 0.0245; // faixa da barra de menus / notch
const DISPLAY_H = CONTENT.height + STRIP;
const LID = { width: BASE.width, height: RIM + BEZEL.top + DISPLAY_H + BEZEL.bottom + RIM, thickness: 0.5 };
const LID_R = { top: 1.05, bottom: 0.35 };
const HINGE = { y: 0.36, z: -BASE.depth / 2 + 0.6 };
const NOTCH = { width: DISPLAY_W * 0.1, height: STRIP, radius: 0.22 };
/** Raio dos cantos do painel (como no MacBook Pro, os quatro cantos são arredondados). */
export const DISPLAY_R = 0.55;
/** Tamanho em px CSS do elemento HTML da tela (a janela do Safari). */
export const SCREEN_PX = { width: 1440, height: 900 };

export type MacPose = { lid: number; rise: number; yaw: number; dive: number };

// --- Geometria -------------------------------------------------------------------

function roundedRect(w: number, h: number, rt: number, rb = rt) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + rb, y);
  s.lineTo(x + w - rb, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rb);
  s.lineTo(x + w, y + h - rt);
  s.quadraticCurveTo(x + w, y + h, x + w - rt, y + h);
  s.lineTo(x + rt, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rt);
  s.lineTo(x, y + rb);
  s.quadraticCurveTo(x, y, x + rb, y);
  return s;
}

/** Placa deitada (XZ), espessura em Y, cantos de cima `rt` e de baixo `rb`, borda arredondada. */
function slab(w: number, d: number, t: number, rt: number, bevel: number, rb = rt) {
  const g = new ExtrudeGeometry(
    roundedRect(w - bevel * 2, d - bevel * 2, Math.max(0.02, rt - bevel), Math.max(0.02, rb - bevel)),
    { depth: Math.max(0.01, t - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 12, curveSegments: 40 },
  );
  g.center();
  g.rotateX(-Math.PI / 2);
  return g;
}

function flat(w: number, d: number, rt: number, rb = rt) {
  const g = new ShapeGeometry(roundedRect(w, d, rt, rb), 24);
  g.rotateX(-Math.PI / 2);
  return g;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FONT = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';

// Teclado do MacBook Pro (layout americano, como nas fotos da Apple).
type Legend = string | [string, string] | { word: string; at: "l" | "r"; sym?: string } | { touchId: true };
const ROWS: number[][] = [
  [1.45, ...Array(12).fill(1), 1],
  [...Array(13).fill(1), 1.45],
  [1.45, ...Array(12).fill(1), 1],
  [1.75, ...Array(11).fill(1), 1.7],
  [2.25, ...Array(10).fill(1), 2.2],
  [1, 1, 1, 1.25, 5.05, 1.25, 1, 1, 1, 1],
];
const LEGENDS: Legend[][] = [
  [{ word: "esc", at: "l" }, ...Array.from({ length: 12 }, (_, i) => ({ word: `F${i + 1}`, at: "l" as const })), { touchId: true }],
  [["~", "`"], ["!", "1"], ["@", "2"], ["#", "3"], ["$", "4"], ["%", "5"], ["^", "6"], ["&", "7"], ["*", "8"], ["(", "9"], [")", "0"], ["_", "-"], ["+", "="], { word: "delete", at: "r" }],
  [{ word: "tab", at: "l" }, ..."QWERTYUIOP".split(""), ["{", "["], ["}", "]"], ["|", "\\"]],
  [{ word: "caps lock", at: "l" }, ..."ASDFGHJKL".split(""), [":", ";"], ['"', "'"], { word: "return", at: "r" }],
  [{ sym: "⇧", word: "shift", at: "l" }, ..."ZXCVBNM".split(""), ["<", ","], [">", "."], ["?", "/"], { sym: "⇧", word: "shift", at: "r" }],
  [{ word: "fn", at: "l" }, { sym: "⌃", word: "control", at: "r" }, { sym: "⌥", word: "option", at: "r" }, { sym: "⌘", word: "command", at: "r" }, "", { sym: "⌘", word: "command", at: "l" }, { sym: "⌥", word: "option", at: "l" }, "◀", ["▲", "▼"], "▶"],
];

function keyboard() {
  const WIDTH = 27.4;
  const PITCH = 1.82;
  const GAP = 0.18;
  const ROW_H = [PITCH * 0.98, PITCH, PITCH, PITCH, PITCH, PITCH];
  const count = ROWS.reduce((n, r) => n + r.length, 0) + 1;
  const keyMat = new MeshPhysicalMaterial({ color: 0x0f1012, roughness: 0.62, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6 });
  const mesh = new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.12), keyMat, count);
  const m = new Matrix4();
  const caps: { x: number; z: number; w: number; d: number; legend: Legend }[] = [];
  let z = 0;
  let i = 0;
  ROWS.forEach((row, r) => {
    const d = ROW_H[r];
    const unit = WIDTH / row.reduce((a, b) => a + b, 0);
    let x = -WIDTH / 2;
    row.forEach((k, c) => {
      const w = k * unit;
      if (r === 5 && c === 8) {
        // Setas de cima/baixo: meia altura cada, empilhadas.
        for (const half of [0, 1]) {
          m.compose(new Vector3(x + w / 2, 0.05, z + d / 4 + (half * d) / 2), new Quaternion(), new Vector3(w - GAP, 0.09, d / 2 - GAP * 0.75));
          mesh.setMatrixAt(i++, m);
        }
      } else {
        // As setas laterais têm meia altura, embaixo.
        const half = r === 5 && (c === 7 || c === 9);
        const kd = half ? d / 2 : d;
        m.compose(new Vector3(x + w / 2, 0.05, z + (half ? d * 0.75 : d / 2)), new Quaternion(), new Vector3(w - GAP, 0.09, kd - GAP));
        mesh.setMatrixAt(i++, m);
      }
      caps.push({ x: x + GAP / 2, z: z + GAP / 2, w: w - GAP, d: d - GAP, legend: LEGENDS[r][c] });
      x += w;
    });
    z += d;
  });
  mesh.count = i;
  const depth = z;
  mesh.position.z = -depth / 2;

  const PX = 90;
  const legends = canvasTexture(Math.round(WIDTH * PX), Math.round(depth * PX), (ctx) => {
    ctx.fillStyle = "rgba(226,228,232,0.92)";
    ctx.strokeStyle = "rgba(226,228,232,0.55)";
    const font = (size: number, weight = 500) => `${weight} ${size}px ${FONT}`;
    for (const cap of caps) {
      const l = cap.legend;
      if (!l) continue;
      const x = (cap.x + WIDTH / 2) * PX;
      const y = cap.z * PX;
      const w = cap.w * PX;
      const h = cap.d * PX;
      const pad = 0.2 * PX;
      if (typeof l === "string") {
        const arrow = "◀▶".includes(l);
        ctx.font = font(h * (arrow ? 0.18 : 0.27));
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(l, x + w / 2, y + h * (arrow ? 0.75 : 0.5));
      } else if (Array.isArray(l)) {
        const arrows = l[0] === "▲";
        ctx.font = font(h * (arrows ? 0.15 : 0.22));
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(l[0], x + w / 2, y + h * (arrows ? 0.27 : 0.33));
        ctx.fillText(l[1], x + w / 2, y + h * (arrows ? 0.77 : 0.68));
      } else if ("touchId" in l) {
        // Touch ID: o anel discreto.
        ctx.lineWidth = h * 0.035;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, h * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const left = l.at === "l";
        ctx.textAlign = left ? "left" : "right";
        const ex = left ? x + pad : x + w - pad;
        ctx.font = font(h * 0.15);
        ctx.textBaseline = "alphabetic";
        ctx.fillText(l.word, ex, y + h - pad * 0.8);
        if (l.sym) {
          ctx.font = font(h * 0.2);
          ctx.textBaseline = "top";
          ctx.fillText(l.sym, ex, y + pad * 0.7);
        }
      }
    }
  });
  const print = new Mesh(new PlaneGeometry(WIDTH, depth), new MeshBasicMaterial({ map: legends, transparent: true, depthWrite: false, toneMapped: false }));
  print.rotation.x = -Math.PI / 2;
  print.position.set(0, 0.097, depth / 2);
  mesh.add(print);
  return { mesh, depth, width: WIDTH };
}

function speakerTexture(h: number) {
  return canvasTexture(64, Math.round(h * 40), (ctx, cw, ch) => {
    ctx.fillStyle = "rgba(20,21,24,0.78)";
    for (let y = 5; y < ch - 3; y += 7)
      for (let x = 5; x < cw - 3; x += 7) {
        ctx.beginPath();
        ctx.arc(x + ((y / 7) % 2) * 3.5, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
  });
}

// Maçã (24×24), desenhada como vetor: o glifo  só existe nas fontes da Apple.
const APPLE_PATH =
  "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";

/**
 * Barra de menus do macOS Tahoe na faixa do notch, com o Safari em primeiro
 * plano. Medidas em pontos do MacBook Pro 14" (1512 pt de largura, barra de
 * 37 pt): texto de 13 pt, maçã a 20 pt da borda, ícones de status à direita.
 */
function menuBarTexture(locale: "pt" | "en") {
  const W = 4096;
  const H = Math.round((W * STRIP) / DISPLAY_W);
  const pt = W / 1512;
  return canvasTexture(W, H, (ctx) => {
    // Cantos de cima do painel arredondados (fora deles aparece o vidro preto).
    const r = (DISPLAY_R / DISPLAY_W) * W;
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H + r, [r, r, 0, 0]);
    ctx.clip();
    // A barra é transparente: aparece o papel de parede claro atrás.
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, "#d5e3e7");
    g.addColorStop(0.5, "#e4ecee");
    g.addColorStop(1, "#d2e1e5");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const ink = "rgba(0,0,0,0.86)";
    const cy = H / 2;
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.textBaseline = "middle";

    // Maçã
    const logo = 15 * pt;
    ctx.save();
    ctx.translate(20 * pt, cy - logo / 2 - 0.6 * pt);
    ctx.scale(logo / 24, logo / 24);
    ctx.fill(new Path2D(APPLE_PATH));
    ctx.restore();

    // Menus
    const items =
      locale === "en"
        ? ["Safari", "File", "Edit", "View", "History", "Bookmarks", "Window", "Help"]
        : ["Safari", "Arquivo", "Editar", "Visualizar", "Histórico", "Favoritos", "Janela", "Ajuda"];
    const notchLeft = W / 2 - (NOTCH.width / DISPLAY_W) * W / 2 - 10 * pt;
    let x = 52 * pt;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      ctx.font = `${i === 0 ? 700 : 500} ${13 * pt}px ${FONT}`;
      const w = ctx.measureText(it).width;
      if (x + w > notchLeft) break; // como no Mac: o que não cabe antes do notch não aparece
      ctx.fillText(it, x, cy + 0.5 * pt);
      x += w + 20 * pt;
    }

    // Lado direito, da direita para a esquerda: data e hora, Central de Controle, Spotlight, Wi-Fi, bateria.
    ctx.textAlign = "right";
    ctx.font = `500 ${13 * pt}px ${FONT}`;
    let rx = W - 16 * pt;
    const clock = locale === "en" ? "Tue Dec 1  9:41 AM" : "ter. 1 de dez.  9:41";
    ctx.fillText(clock, rx, cy + 0.5 * pt);
    rx -= ctx.measureText(clock).width + 22 * pt;
    ctx.lineCap = "round";

    // Central de Controle: dois interruptores.
    ctx.lineWidth = 1.4 * pt;
    for (const [dy, knobLeft] of [[-3.6, false], [3.6, true]] as const) {
      const tw = 16 * pt;
      const th = 6.4 * pt;
      ctx.beginPath();
      ctx.roundRect(rx - tw, cy + dy * pt - th / 2, tw, th, th / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(knobLeft ? rx - tw + th / 2 : rx - th / 2, cy + dy * pt, th / 2 - 0.2 * pt, 0, Math.PI * 2);
      ctx.fill();
    }
    rx -= 16 * pt + 20 * pt;

    // Spotlight: lupa.
    ctx.lineWidth = 1.7 * pt;
    ctx.beginPath();
    ctx.arc(rx - 9 * pt, cy - 1.6 * pt, 5.2 * pt, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 5.2 * pt, cy + 2.2 * pt);
    ctx.lineTo(rx - 1 * pt, cy + 6.4 * pt);
    ctx.stroke();
    rx -= 15 * pt + 20 * pt;

    // Wi-Fi: três arcos e o ponto.
    const wx = rx - 9 * pt;
    const wy = cy + 6 * pt;
    ctx.lineWidth = 2 * pt;
    for (const rad of [5.6, 9.6, 13.6]) {
      ctx.beginPath();
      ctx.arc(wx, wy, rad * pt, Math.PI * 1.25, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(wx, wy - 0.4 * pt, 1.6 * pt, 0, Math.PI * 2);
    ctx.fill();
    rx -= 18 * pt + 20 * pt;

    // Bateria (a carga em preto, o corpo em contorno claro).
    const bw = 25 * pt;
    const bh = 12 * pt;
    const bx = rx - bw - 2 * pt;
    const by = cy - bh / 2;
    ctx.lineWidth = 1.1 * pt;
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 3.6 * pt);
    ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.roundRect(bx + bw + 1.2 * pt, cy - 2.2 * pt, 1.6 * pt, 4.4 * pt, 0.8 * pt);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.roundRect(bx + 2 * pt, by + 2 * pt, (bw - 4 * pt) * 0.82, bh - 4 * pt, 2 * pt);
    ctx.fill();
  });
}

function buildMac(locale: "pt" | "en") {
  const root = new Group();
  const aluminium = new MeshPhysicalMaterial({ color: new Color(0xd6d8db), metalness: 1, roughness: 0.34, clearcoat: 0.08, clearcoatRoughness: 0.5 });
  const well = new MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.78, metalness: 0.2 });
  const glass = new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.45, metalness: 0, specularIntensity: 0.08, clearcoat: 0 });
  const dark = new MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.45, metalness: 0.7 });

  // Base
  const base = new Group();
  const shell = new Mesh(slab(BASE.width, BASE.depth, BASE.thickness, BASE.radius, BASE.bevel), aluminium);
  shell.position.y = -BASE.thickness / 2;
  base.add(shell);
  const kb = keyboard();
  const kbZ = -BASE.depth / 2 + 1.55 + kb.depth / 2;
  kb.mesh.position.z += kbZ;
  kb.mesh.position.y = 0.006;
  base.add(kb.mesh);
  // Rebaixo preto do teclado (MacBook Pro).
  const wellMesh = new Mesh(flat(kb.width + 0.55, kb.depth + 0.5, 0.5), well);
  wellMesh.position.set(0, 0.004, kbZ);
  base.add(wellMesh);
  const grille = new MeshBasicMaterial({ map: speakerTexture(kb.depth + 0.5), transparent: true, depthWrite: false, toneMapped: false });
  for (const side of [-1, 1]) {
    const g = new Mesh(new PlaneGeometry(0.95, kb.depth + 0.5), grille);
    g.rotation.x = -Math.PI / 2;
    g.position.set(side * (kb.width / 2 + 0.28 + 0.95), 0.003, kbZ);
    base.add(g);
  }
  const TP = { width: 14.6, depth: 8.9 };
  const trackpad = new Mesh(
    flat(TP.width, TP.depth, 0.6),
    new MeshPhysicalMaterial({ color: 0xcfd1d4, metalness: 0.85, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.18 }),
  );
  const tpZ = BASE.depth / 2 - 0.95 - TP.depth / 2;
  trackpad.position.set(0, 0.003, tpZ);
  base.add(trackpad);
  const tpEdge = new Mesh(flat(TP.width + 0.06, TP.depth + 0.06, 0.63), new MeshBasicMaterial({ color: 0x9a9da2 }));
  tpEdge.position.set(0, 0.0015, tpZ);
  base.add(tpEdge);
  for (const [x, z] of [[-13.2, -8.9], [13.2, -8.9], [-13.2, 8.9], [13.2, 8.9]]) {
    const foot = new Mesh(new CylinderGeometry(0.8, 0.8, 0.12, 32), dark);
    foot.position.set(x, -BASE.thickness - 0.05, z);
    base.add(foot);
  }
  // Dobradiça: o cilindro escuro entre a base e a tampa.
  const hinge = new Mesh(new CylinderGeometry(0.36, 0.36, 24.2, 40), dark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.02, HINGE.z - 0.2);
  base.add(hinge);
  root.add(base);

  // Tampa: gira em volta da dobradiça; 0° = fechada sobre o teclado.
  const lid = new Group();
  lid.position.set(0, HINGE.y, HINGE.z);
  const panel = new Group();
  panel.position.set(0, LID.thickness / 2 - 0.05, LID.height / 2 - 0.05);
  lid.add(panel);
  panel.add(new Mesh(slab(LID.width, LID.height, LID.thickness, LID_R.bottom, 0.18, LID_R.top), aluminium));
  const inner = -LID.thickness / 2 - 0.004;
  // Vidro preto de borda a borda (o lado de dentro da tampa).
  const glassMesh = new Mesh(flat(LID.width - RIM * 2, LID.height - RIM * 2, LID_R.top - RIM, LID_R.bottom - 0.05), glass);
  glassMesh.rotation.x = Math.PI;
  glassMesh.position.y = inner;
  panel.add(glassMesh);

  // Tela (plano XY local, +Y = topo): faixa do notch + área 16:10 do conteúdo.
  const topZ = LID.height / 2 - RIM - BEZEL.top;
  const screen = new Group();
  screen.rotation.x = Math.PI / 2;
  screen.position.set(0, inner - 0.01, topZ - DISPLAY_H / 2);
  panel.add(screen);
  // Área do conteúdo: "fura" o canvas (alfa 0) para o HTML de baixo aparecer.
  const hole = new Mesh(
    new ShapeGeometry(roundedRect(CONTENT.width, CONTENT.height, 0.001, DISPLAY_R), 24),
    new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: NoBlending }),
  );
  hole.position.y = -STRIP / 2;
  screen.add(hole);
  const bar = new Mesh(new PlaneGeometry(DISPLAY_W, STRIP), new MeshBasicMaterial({ map: menuBarTexture(locale), transparent: true, toneMapped: false }));
  bar.position.y = DISPLAY_H / 2 - STRIP / 2;
  screen.add(bar);
  // Notch com a câmera.
  const notch = new Shape();
  const { width: nw, height: nh, radius: nr } = NOTCH;
  notch.moveTo(-nw / 2, 0.01);
  notch.lineTo(nw / 2, 0.01);
  notch.lineTo(nw / 2, -nh + nr);
  notch.quadraticCurveTo(nw / 2, -nh, nw / 2 - nr, -nh);
  notch.lineTo(-nw / 2 + nr, -nh);
  notch.quadraticCurveTo(-nw / 2, -nh, -nw / 2, -nh + nr);
  notch.closePath();
  const notchMesh = new Mesh(new ShapeGeometry(notch, 12), new MeshBasicMaterial({ color: 0x000000 }));
  notchMesh.position.set(0, DISPLAY_H / 2, 0.002);
  screen.add(notchMesh);
  const cam = new Mesh(new CylinderGeometry(0.075, 0.075, 0.01, 24), new MeshBasicMaterial({ color: 0x1a2236 }));
  cam.rotation.x = Math.PI / 2;
  // A câmera fica dentro do notch.
  cam.position.set(0, DISPLAY_H / 2 - NOTCH.height * 0.45, 0.004);
  screen.add(cam);
  root.add(lid);

  return { root, lid, screen, hole };
}

function contactShadow(w: number, d: number) {
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, "rgba(11,40,48,0.4)");
    g.addColorStop(0.5, "rgba(11,40,48,0.16)");
    g.addColorStop(1, "rgba(11,40,48,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** matrix3d que leva o retângulo (0,0,w,h) ao quadrilátero p0..p3 (horário, a partir do canto de cima à esquerda). */
function quadToMatrix(w: number, h: number, p: [number, number][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g, k;
  if (Math.abs(sx) < 1e-6 && Math.abs(sy) < 1e-6) {
    a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; g = 0; k = 0;
  } else {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / den;
    k = (dx1 * sy - sx * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + k * x3; c = x0;
    d = y1 - y0 + g * y1; e = y3 - y0 + k * y3; f = y0;
  }
  a /= w; d /= w; g /= w;
  b /= h; e /= h; k /= h;
  const r = (n: number) => (Math.abs(n) < 1e-12 ? 0 : Number(n.toPrecision(10)));
  return `matrix3d(${r(a)},${r(d)},0,${r(g)},${r(b)},${r(e)},0,${r(k)},0,0,1,0,${r(c)},${r(f)},0,1)`;
}

// --- Palco ---------------------------------------------------------------------------

export class MacStage {
  private renderer: WebGLRenderer;
  private camera = new PerspectiveCamera(26, 1, 8, 900);
  private scene = new Scene();
  private holder = new Group();
  private mac: ReturnType<typeof buildMac>;
  private pose: MacPose = { lid: 0, rise: 0, yaw: 0, dive: 0 };
  private w = 1;
  private h = 1;
  private dirty = true;
  private raf = 0;
  private lastMatrix = "";
  /** Espaço reservado no topo (cabeçalho fixo), em px. */
  insetTop = 0;
  /** Espaço reservado embaixo no fim do mergulho (botões), em px. */
  insetBottom = 0;
  /** Só para inspeção: câmera em órbita, ignora rise/dive. */
  orbit: { az: number; el: number; dist: number; y: number } | null = null;

  /**
   * `host` recebe o canvas por cima; `screenEl` é o elemento HTML da tela
   * (SCREEN_PX, `position:absolute; top:0; left:0; transform-origin:0 0`)
   * que fica ABAIXO do canvas, dentro do mesmo `host`.
   */
  constructor(private host: HTMLElement, private screenEl: HTMLElement, locale: "pt" | "en") {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    // 1.75× já é nítido para o alumínio (o texto da tela é HTML) e poupa ~25% de pixels no Retina.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.45;
    this.renderer.setClearColor(0, 0);
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:1;display:block;pointer-events:none";
    host.append(canvas);

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    const key = new DirectionalLight(0xffffff, 1.1);
    key.position.set(-30, 60, 40);
    const rim = new DirectionalLight(0xffffff, 1.0);
    rim.position.set(25, 30, -60);
    this.scene.add(key, rim);

    this.mac = buildMac(locale);
    this.holder.add(this.mac.root);
    const shadow = contactShadow(48, 34);
    shadow.position.y = -BASE.thickness - 0.12;
    this.holder.add(shadow);
    this.scene.add(this.holder);

    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
  }

  setPose(p: Partial<MacPose>) {
    for (const k of Object.keys(p) as (keyof MacPose)[]) {
      const v = p[k];
      if (v !== undefined && Math.abs(this.pose[k] - v) > 1e-5) {
        this.pose[k] = v;
        this.dirty = true;
      }
    }
  }

  resize() {
    const r = this.host.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.w, this.h, false);
    this.dirty = true;
  }

  private place() {
    const p = this.pose;
    this.holder.rotation.set(0, MathUtils.degToRad(p.yaw), 0, "YXZ");
    this.mac.lid.rotation.x = -MathUtils.degToRad(p.lid);
    this.scene.updateMatrixWorld(true);
    this.camera.clearViewOffset();

    if (this.orbit) {
      const { az, el, dist, y } = this.orbit;
      const a = MathUtils.degToRad(az);
      const e = MathUtils.degToRad(el);
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(Math.sin(a) * Math.cos(e) * dist, y + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
      this.camera.lookAt(0, y, 0);
      this.camera.updateMatrixWorld();
      return;
    }

    const tan = Math.tan(MathUtils.degToRad(this.camera.fov) / 2);
    const aspect = this.camera.aspect;
    const portrait = aspect < 1;
    const widthFrac = portrait ? 0.84 : 0.56;
    const dist = Math.max(33 / widthFrac / 2 / (tan * aspect), 30 / (portrait ? 0.5 : 0.62) / 2 / tan);
    const drop = MathUtils.lerp(0.5, portrait ? 0.02 : 0.04, p.rise);
    const from = new Vector3(0, 9 + dist * 0.17, dist);
    const target = new Vector3(0, 9 + drop * 2 * dist * tan, 0);

    // Mergulho: de frente para a área do conteúdo, que enche a área útil (com uma moldura de tampa).
    const center = new Vector3(0, -STRIP / 2, 0).applyMatrix4(this.mac.screen.matrixWorld);
    const q = this.mac.screen.getWorldQuaternion(new Quaternion());
    const normal = new Vector3(0, 0, 1).applyQuaternion(q).normalize();
    const usable = Math.max(0.5, 1 - (this.insetTop + this.insetBottom) / this.h);
    const margin = 1.1;
    const fit = Math.max((CONTENT.height / 2 + margin) / (tan * usable), (CONTENT.width / 2 + margin) / (tan * aspect));
    const close = center.clone().add(normal.multiplyScalar(fit));
    const e = p.dive;
    this.camera.position.copy(from.lerp(close, e));
    this.camera.up.copy(new Vector3(0, 1, 0).lerp(new Vector3(0, 1, 0).applyQuaternion(q), e).normalize());
    this.camera.lookAt(target.lerp(center, e));
    const offset = ((this.insetTop - this.insetBottom) / 2) * e;
    if (Math.abs(offset) > 0.5) this.camera.setViewOffset(this.w, this.h, 0, -offset, this.w, this.h);
    this.camera.updateMatrixWorld();
  }

  /** Cantos da área do conteúdo no viewport do palco (px), ou null se a tela não está virada para a câmera. */
  private contentQuad(): [number, number][] | null {
    const m = this.mac.screen.matrixWorld;
    const cy = -STRIP / 2;
    const q = this.mac.screen.getWorldQuaternion(new Quaternion());
    const normal = new Vector3(0, 0, 1).applyQuaternion(q);
    const center = new Vector3(0, cy, 0).applyMatrix4(m);
    if (normal.dot(this.camera.position.clone().sub(center)) <= 0.5) return null;
    const corners = [
      [-CONTENT.width / 2, cy + CONTENT.height / 2],
      [CONTENT.width / 2, cy + CONTENT.height / 2],
      [CONTENT.width / 2, cy - CONTENT.height / 2],
      [-CONTENT.width / 2, cy - CONTENT.height / 2],
    ];
    return corners.map(([x, y]) => {
      const v = new Vector3(x, y, 0).applyMatrix4(m).project(this.camera);
      return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h] as [number, number];
    });
  }

  /** Retângulo da área do conteúdo (px), para os controles por cima. */
  contentRect() {
    const q = this.contentQuad();
    if (!q) return null;
    return { x: q[0][0], y: q[0][1], width: q[1][0] - q[0][0], height: q[3][1] - q[0][1] };
  }

  private placeScreen() {
    const q = this.contentQuad();
    const el = this.screenEl;
    // Tampa quase fechada: o HTML some (evita a homografia degenerada).
    if (!q || this.pose.lid < 30) {
      if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
      return;
    }
    if (el.style.visibility !== "visible") el.style.visibility = "visible";
    // Câmera de frente: escala 2D alinhada ao pixel (texto nítido).
    let t: string;
    if (this.pose.dive > 0.999) {
      const s = (q[1][0] - q[0][0]) / SCREEN_PX.width;
      const dpr = window.devicePixelRatio || 1;
      const snap = (n: number) => Math.round(n * dpr) / dpr;
      t = `matrix(${s.toFixed(5)},0,0,${s.toFixed(5)},${snap(q[0][0])},${snap(q[0][1])})`;
    } else {
      t = quadToMatrix(SCREEN_PX.width, SCREEN_PX.height, q);
    }
    if (t !== this.lastMatrix) {
      this.lastMatrix = t;
      el.style.transform = t;
    }
  }

  render() {
    if (!this.dirty) return false;
    this.place();
    this.renderer.render(this.scene, this.camera);
    this.placeScreen();
    this.dirty = false;
    return true;
  }

  /** Nada a redesenhar desde o último quadro. */
  get idle() {
    return !this.dirty;
  }

  start(onFrame?: (now: number) => void) {
    const loop = (now: number) => {
      onFrame?.(now);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    if (!this.raf) this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  dispose() {
    this.stop();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
