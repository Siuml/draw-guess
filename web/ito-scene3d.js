// Three.js procedural low-poly 3D tabletop & podium stage for 《命悬一线 · 二次元线》
// Zero external 3D models or textures; reuses window.ITO_AVATARS & avatar_color & mood states.
import * as THREE from "./vendor/three.module.min.js";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function isDarkHex(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ""));
  if (!m) return false;
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 120;
}

function getAvatarCfg(avatarId) {
  const list = Array.isArray(window.ITO_AVATARS) ? window.ITO_AVATARS : [];
  return list.find((a) => a.id === avatarId) || list[0] || {
    id: "cat",
    name: "小黑猫",
    body: "#2f3640",
    inner: "#ffd6e0",
    cheek: "#ff9ebb",
    ear: "point"
  };
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

// Draw a crisp chibi face onto a CanvasTexture mapped to the front of the 3D head
function drawFaceCanvas(canvas, cfg, bodyHex, mood) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const darkFace = isDarkHex(bodyHex);
  const humanoid = ["anya", "frieren", "bocchi", "miku", "gojo"].includes(cfg.id);
  const stroke = "#1f2b26";
  const ink = darkFace ? "#f4f6f8" : stroke;

  // Base face patch matching the 2D SVG identity
  ctx.save();
  if (cfg.id === "panda") {
    ctx.fillStyle = "#2b2d30";
    ctx.beginPath(); ctx.ellipse(90, 126, 30, 24, -0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(166, 126, 30, 24, 0.24, 0, Math.PI * 2); ctx.fill();
  } else if (["shiba", "fox", "deer"].includes(cfg.id)) {
    ctx.fillStyle = cfg.inner;
    ctx.beginPath(); ctx.ellipse(128, 160, 68, 42, 0, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.id === "duck") {
    ctx.fillStyle = "#f39c12";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(128, 158, 44, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cfg.id === "pig") {
    ctx.fillStyle = "#f28ca8";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(128, 160, 42, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(114, 160, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(142, 160, 6.5, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.id === "tiger") {
    ctx.fillStyle = cfg.inner;
    ctx.beginPath(); ctx.ellipse(128, 162, 62, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2f2520";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(96, 68); ctx.lineTo(160, 68); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(106, 86); ctx.lineTo(150, 86); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(128, 56); ctx.lineTo(128, 96); ctx.stroke();
  } else if (cfg.id === "koala") {
    ctx.fillStyle = "#2f3640";
    ctx.beginPath(); ctx.ellipse(128, 148, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.id === "owl") {
    ctx.fillStyle = cfg.inner;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(90, 126, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(166, 126, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f0932b";
    ctx.beginPath(); ctx.moveTo(112, 148); ctx.lineTo(144, 148); ctx.lineTo(128, 174); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (cfg.id === "penguin") {
    ctx.fillStyle = cfg.inner;
    ctx.beginPath(); ctx.ellipse(128, 140, 78, 70, 0, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.id === "banana") {
    ctx.fillStyle = "#fffdf7";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(128, 138, 76, 68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cfg.id === "capybara") {
    ctx.fillStyle = cfg.inner;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(128, 152, 48, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(112, 142, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(144, 142, 6, 0, Math.PI * 2); ctx.fill();
  } else if (["anya", "frieren", "bocchi", "miku"].includes(cfg.id)) {
    // Anime face + front bangs
    ctx.fillStyle = cfg.inner;
    ctx.beginPath(); ctx.ellipse(128, 142, 82, 70, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bodyHex;
    ctx.beginPath();
    ctx.moveTo(38, 118);
    ctx.quadraticCurveTo(72, 42, 128, 92);
    ctx.quadraticCurveTo(184, 42, 218, 118);
    ctx.quadraticCurveTo(192, 28, 128, 28);
    ctx.quadraticCurveTo(64, 28, 38, 118);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (cfg.id === "gojo") {
    ctx.fillStyle = "#ffe8dc";
    ctx.beginPath(); ctx.ellipse(128, 148, 82, 66, 0, 0, Math.PI * 2); ctx.fill();
    // Iconic black blindfold
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.roundRect(38, 86, 180, 48, 12);
    ctx.fill();
    ctx.strokeStyle = "#2b3545";
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();

  // Cheek blush
  ctx.save();
  ctx.fillStyle = cfg.cheek || "#ff9aa2";
  ctx.globalAlpha = 0.65;
  ctx.beginPath(); ctx.ellipse(68, 152, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(188, 152, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const eyeColor = cfg.id === "panda" ? "#ffffff" : (cfg.id === "penguin" || cfg.id === "banana" || humanoid ? stroke : ink);
  const mouthColor = cfg.id === "penguin" ? "#e67e22" : (darkFace && cfg.id !== "banana" && !humanoid ? "#f4f6f8" : stroke);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Mood eyes & mouth
  if (cfg.id === "gojo" && mood !== "excited" && mood !== "shocked") {
    // Blindfold covers eyes in calm moods
  } else if (cfg.id === "gojo" && mood === "excited") {
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(92, 110, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(164, 110, 14, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.id === "gojo" && mood === "shocked") {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(76, 96); ctx.lineTo(104, 110); ctx.lineTo(76, 124); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 96); ctx.lineTo(152, 110); ctx.lineTo(180, 124); ctx.stroke();
  } else if (mood === "excited") {
    // Star eyes
    const drawDiamond = (cx, cy) => {
      ctx.fillStyle = "#f2b705";
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawDiamond(90, 126);
    drawDiamond(166, 126);
  } else if (mood === "ready") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(90, 134, 17, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(166, 134, 17, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (mood === "thinking") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(74, 126); ctx.lineTo(106, 126); ctx.stroke();
    ctx.fillStyle = eyeColor;
    ctx.beginPath(); ctx.arc(166, 122, 12, 0, Math.PI * 2); ctx.fill();
  } else if (mood === "shocked") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(76, 112); ctx.lineTo(106, 126); ctx.lineTo(76, 140); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 112); ctx.lineTo(150, 126); ctx.lineTo(180, 140); ctx.stroke();
  } else if (mood === "sad") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(76, 120); ctx.lineTo(106, 134); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 120); ctx.lineTo(150, 134); ctx.stroke();
  } else if (mood === "idle" && cfg.id === "capybara") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(72, 116); ctx.lineTo(108, 116); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(148, 116); ctx.lineTo(184, 116); ctx.stroke();
  } else {
    // idle / nervous
    ctx.fillStyle = eyeColor;
    const r = mood === "nervous" ? 11 : 13;
    ctx.beginPath(); ctx.arc(90, 126, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(166, 126, r, 0, Math.PI * 2); ctx.fill();
    if (mood !== "nervous") {
      ctx.fillStyle = cfg.id === "panda" ? "#2b2d30" : "#ffffff";
      ctx.beginPath(); ctx.arc(94, 121, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(170, 121, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Loopy cute bucktooth
  if (cfg.id === "loopy" && mood !== "shocked") {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(118, 166, 20, 18, 4); ctx.fill(); ctx.stroke();
  }

  // Mouth
  if (mood === "excited") {
    ctx.fillStyle = "#e85d75";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(102, 160);
    ctx.quadraticCurveTo(128, 196, 154, 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === "ready") {
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(106, 162);
    ctx.quadraticCurveTo(128, 184, 150, 162);
    ctx.stroke();
  } else if (mood === "thinking") {
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(134, 166, 8, 0, Math.PI * 2); ctx.stroke();
  } else if (mood === "nervous") {
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(104, 168);
    ctx.quadraticCurveTo(116, 156, 128, 168);
    ctx.quadraticCurveTo(140, 180, 152, 168);
    ctx.stroke();
  } else if (mood === "shocked") {
    ctx.fillStyle = "#e85d75";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(128, 170, 15, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === "sad") {
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(106, 176);
    ctx.quadraticCurveTo(128, 156, 150, 176);
    ctx.stroke();
  } else if (cfg.id === "penguin") {
    ctx.fillStyle = "#f0932b";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(112, 152); ctx.lineTo(144, 152); ctx.lineTo(128, 174); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(110, 164);
    ctx.quadraticCurveTo(128, 180, 146, 164);
    ctx.stroke();
  }

  // Mood FX (sparkle, sweat drop, exclamation, tear)
  if (mood === "nervous") {
    ctx.fillStyle = "#5ec4e8";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(212, 72);
    ctx.quadraticCurveTo(232, 102, 212, 114);
    ctx.quadraticCurveTo(192, 102, 212, 72);
    ctx.fill(); ctx.stroke();
  } else if (mood === "shocked") {
    ctx.fillStyle = "#c93b45";
    ctx.font = "900 54px sans-serif";
    ctx.fillText("!", 212, 86);
  } else if (mood === "sad") {
    ctx.fillStyle = "#5ec4e8";
    ctx.beginPath();
    ctx.moveTo(76, 146);
    ctx.quadraticCurveTo(64, 170, 76, 182);
    ctx.quadraticCurveTo(88, 170, 76, 146);
    ctx.fill();
  } else if (mood === "excited") {
    ctx.fillStyle = "#f2b705";
    ctx.beginPath();
    ctx.moveTo(214, 52); ctx.lineTo(222, 70); ctx.lineTo(240, 78);
    ctx.lineTo(222, 86); ctx.lineTo(214, 104); ctx.lineTo(206, 86);
    ctx.lineTo(188, 78); ctx.lineTo(206, 70); ctx.closePath(); ctx.fill();
  }
}

function makeWoodFloorTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  const plankCount = 8;
  const ph = c.height / plankCount;
  const shades = ["#6b4c35", "#61442f", "#73533a", "#5c3f2b", "#6e4e36", "#644630"];
  for (let i = 0; i < plankCount; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(0, i * ph, c.width, ph);
    // Subtle wood grain lines
    ctx.strokeStyle = "rgba(40, 24, 14, 0.18)";
    ctx.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      const gy = i * ph + 8 + g * (ph / 6);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (g % 2 ? 3 : -3), 340, gy + (g % 2 ? -2 : 2), 512, gy);
      ctx.stroke();
    }
    // Plank seam
    ctx.fillStyle = "rgba(25, 14, 8, 0.48)";
    ctx.fillRect(0, i * ph, c.width, 3);
    // Staggered vertical plank joint
    const jx = ((i * 173 + 90) % 440) + 36;
    ctx.fillRect(jx, i * ph, 3, ph);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTableFeltTex() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const ctx = c.getContext("2d");
  // Matte forest-green felt gradient
  const grad = ctx.createRadialGradient(512, 256, 40, 512, 256, 560);
  grad.addColorStop(0, "#24473b");
  grad.addColorStop(1, "#183128");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Outer & inner ornate gold border lines (zero text)
  ctx.strokeStyle = "rgba(217, 158, 56, 0.72)";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, 968, 456);
  ctx.strokeStyle = "rgba(217, 158, 56, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, 936, 424);

  // Corner decorative diamonds
  const drawCorner = (x, y) => {
    ctx.fillStyle = "rgba(217, 158, 56, 0.65)";
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x, y + 16);
    ctx.lineTo(x - 16, y);
    ctx.closePath();
    ctx.fill();
  };
  drawCorner(44, 44);
  drawCorner(980, 44);
  drawCorner(44, 468);
  drawCorner(980, 468);

  // Subtle center compass / star emblem (no text)
  ctx.save();
  ctx.translate(512, 256);
  ctx.strokeStyle = "rgba(217, 158, 56, 0.32)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 130, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(217, 158, 56, 0.14)";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -106);
    ctx.lineTo(14, -22);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCardBackTex(mood = "idle") {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 176;
  const ctx = c.getContext("2d");
  let bg = "#2a574b";
  if (mood === "ready" || mood === "excited") bg = "#c97a10";
  else if (mood === "shocked") bg = "#b8323c";
  else if (mood === "thinking") bg = "#1c6f68";

  // Cream border
  ctx.fillStyle = "#f5efe2";
  ctx.fillRect(0, 0, 128, 176);
  // Colored inner back
  ctx.fillStyle = bg;
  ctx.fillRect(10, 10, 108, 156);
  // Delicate lattice diamond pattern (zero text)
  ctx.strokeStyle = "rgba(245, 239, 226, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 96, 144);
  for (let y = 26; y <= 150; y += 20) {
    for (let x = 26; x <= 102; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  // Center medallion
  ctx.fillStyle = "#f5efe2";
  ctx.beginPath();
  ctx.moveTo(64, 62);
  ctx.lineTo(84, 88);
  ctx.lineTo(64, 114);
  ctx.lineTo(44, 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(64, 88, 9, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildChairMesh(isMe = false) {
  const g = new THREE.Group();
  const woodMat = makeMat("#7a5538", { roughness: 0.84 });
  const darkWoodMat = makeMat("#5a3d27", { roughness: 0.86 });
  const cushionMat = makeMat(isMe ? "#d98a12" : "#4f6f62", { roughness: 0.9 });

  // Amber floor ring under current player's chair
  if (isMe) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.66, 32),
      new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    g.add(ring);
  }

  // Seat wooden frame + soft cushion (top surface y = 0.68)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.66), darkWoodMat);
  frame.position.set(0, 0.58, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.58), cushionMat);
  cushion.position.set(0, 0.64, 0.01);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  g.add(cushion);

  // 4 sturdy square wooden legs reaching down to floor y = 0
  const legGeo = new THREE.BoxGeometry(0.08, 0.58, 0.08);
  [
    [-0.29, -0.26],
    [0.29, -0.26],
    [-0.29, 0.26],
    [0.29, 0.26]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.29, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Backrest posts (at -Z, behind the seated character facing +Z)
  const postGeo = new THREE.BoxGeometry(0.085, 0.98, 0.085);
  const pL = new THREE.Mesh(postGeo, darkWoodMat);
  pL.position.set(-0.29, 1.07, -0.29);
  pL.rotation.x = -0.06;
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = 0.29;
  g.add(pL, pR);

  // Horizontal backrest slats + top crest rail
  const slatGeo = new THREE.BoxGeometry(0.62, 0.14, 0.055);
  const s1 = new THREE.Mesh(slatGeo, woodMat);
  s1.position.set(0, 0.96, -0.29);
  s1.rotation.x = -0.06;
  s1.castShadow = true;
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.07), darkWoodMat);
  s2.position.set(0, 1.38, -0.32);
  s2.rotation.x = -0.06;
  s2.castShadow = true;
  g.add(s1, s2);

  return g;
}

function buildTavernMug(color = "#9b6b43") {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.26, 12), makeMat(color, { roughness: 0.72 }));
  body.position.y = 0.13;
  body.castShadow = true;
  g.add(body);
  // Metal hoop bands
  const bandMat = makeMat("#3b3733", { roughness: 0.5, metalness: 0.45 });
  const b1 = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.012, 6, 16), bandMat);
  b1.rotation.x = Math.PI / 2; b1.position.y = 0.07;
  const b2 = b1.clone(); b2.position.y = 0.2;
  g.add(b1, b2);
  // Foam cap
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.04, 12), makeMat("#f5eedf", { roughness: 0.95 }));
  foam.position.y = 0.265;
  g.add(foam);
  // Mug handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI), makeMat(color, { roughness: 0.75 }));
  handle.position.set(0.115, 0.13, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(handle);
  return g;
}

function buildCandleLantern() {
  const g = new THREE.Group();
  const brass = makeMat("#a98038", { roughness: 0.42, metalness: 0.55 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 10), brass);
  base.position.y = 0.03;
  base.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 8), brass);
  cap.position.y = 0.42;
  cap.castShadow = true;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.32, 8),
    new THREE.MeshStandardMaterial({
      color: "#ffd98a",
      emissive: 0xffa62b,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.86,
      roughness: 0.3
    })
  );
  glass.position.y = 0.22;
  g.add(base, glass, cap);
  return g;
}

function buildChipStack(color = "#d98a12", count = 4) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.1, 0.1, 0.032, 16);
  const mat = makeMat(color, { roughness: 0.55, metalness: 0.2 });
  for (let i = 0; i < count; i++) {
    const c = new THREE.Mesh(geo, mat);
    c.position.set((i % 2 ? 0.008 : -0.008), 0.016 + i * 0.032, 0);
    c.castShadow = true;
    g.add(c);
  }
  return g;
}

function makeTavernRugTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  // Warm muted burgundy woven tavern rug base
  ctx.fillStyle = "#5c2a26";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle horizontal weave lines
  ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
  for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);
  // Ochre & cream double border
  ctx.strokeStyle = "#c9963a";
  ctx.lineWidth = 18;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.strokeStyle = "#2b4d42";
  ctx.lineWidth = 14;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.strokeStyle = "#e6d8bd";
  ctx.lineWidth = 4;
  ctx.strokeRect(66, 66, 380, 380);
  // Center woven diamond medallion (no text)
  ctx.fillStyle = "#2b4d42";
  ctx.beginPath();
  ctx.moveTo(256, 126); ctx.lineTo(396, 256); ctx.lineTo(256, 386); ctx.lineTo(116, 256);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c9963a";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#c9963a";
  ctx.beginPath();
  ctx.moveTo(256, 196); ctx.lineTo(326, 256); ctx.lineTo(256, 316); ctx.lineTo(186, 256);
  ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPottedPlant(scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.48, 10),
    makeMat("#a65a38", { roughness: 0.88 })
  );
  pot.position.y = 0.24;
  pot.castShadow = true;
  pot.receiveShadow = true;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.34, 0.1, 10),
    makeMat("#8f4a2b", { roughness: 0.88 })
  );
  rim.position.y = 0.47;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10),
    makeMat("#3b281c", { roughness: 0.95 })
  );
  soil.position.y = 0.49;
  g.add(pot, rim, soil);

  // Layered low-poly foliage
  const leafColors = ["#2f6b48", "#3d8257", "#4c9665"];
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.45, 6), makeMat("#543a24"));
  stem.position.y = 0.7;
  g.add(stem);
  [
    [0, 1.02, 0, 0.42],
    [-0.22, 0.86, 0.18, 0.3],
    [0.24, 0.88, -0.14, 0.32],
    [0.14, 0.82, 0.24, 0.26],
    [-0.18, 0.9, -0.2, 0.28]
  ].forEach(([lx, ly, lz, r], i) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      makeMat(leafColors[i % leafColors.length], { roughness: 0.86 })
    );
    puff.position.set(lx, ly, lz);
    puff.castShadow = true;
    g.add(puff);
  });
  g.scale.setScalar(scale);
  return g;
}

function buildCrate(size = 0.75) {
  const g = new THREE.Group();
  const wood = makeMat("#7a5538", { roughness: 0.9 });
  const trim = makeMat("#4f3522", { roughness: 0.92 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), wood);
  box.position.y = size / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  const band = new THREE.Mesh(new THREE.BoxGeometry(size + 0.04, 0.1, size + 0.04), trim);
  band.position.y = size * 0.22;
  const band2 = band.clone();
  band2.position.y = size * 0.78;
  g.add(band, band2);
  return g;
}

function buildSideTable() {
  const g = new THREE.Group();
  const darkWood = makeMat("#422a1b", { roughness: 0.86 });
  const wood = makeMat("#66432a", { roughness: 0.84 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.12, 12), darkWood);
  base.position.y = 0.06;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.76, 10), darkWood);
  leg.position.y = 0.46;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.1, 18), wood);
  top.position.y = 0.88;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(base, leg, top);
  const lantern = buildCandleLantern();
  lantern.scale.setScalar(0.8);
  lantern.position.set(-0.2, 0.93, -0.15);
  const mug = buildTavernMug("#8a5d3b");
  mug.position.set(0.24, 0.93, 0.18);
  g.add(lantern, mug);
  return g;
}

function buildFireplace() {
  const g = new THREE.Group();
  const stone = makeMat("#5a534c", { roughness: 0.94 });
  const darkStone = makeMat("#3d3732", { roughness: 0.95 });
  const mantle = makeMat("#4a301e", { roughness: 0.86 });

  // Hearth base
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 2.7), darkStone);
  hearth.position.set(0.2, 0.1, 0);
  hearth.receiveShadow = true;
  // Side stone pillars
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1, 0.65), stone);
  p1.position.set(0, 1.15, -0.95);
  p1.castShadow = true;
  const p2 = p1.clone();
  p2.position.z = 0.95;
  // Chimney hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.82, 3.8, 2.0), stone);
  hood.position.set(-0.08, 4.1, 0);
  // Dark firebox back
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 1.35), makeMat("#1f1714", { roughness: 1 }));
  box.position.set(-0.25, 0.95, 0);
  // Wooden mantle shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 2.85), mantle);
  shelf.position.set(0.08, 2.2, 0);
  shelf.castShadow = true;
  // Glowing embers + stylized flames
  const ember = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.24, 0.95),
    new THREE.MeshStandardMaterial({ color: "#ff6a1a", emissive: 0xff5a12, emissiveIntensity: 1.4, roughness: 0.5 })
  );
  ember.position.set(-0.02, 0.34, 0);
  const flame1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.62, 6),
    new THREE.MeshBasicMaterial({ color: "#ffab2e" })
  );
  flame1.position.set(0.02, 0.68, -0.18);
  const flame2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.78, 6),
    new THREE.MeshBasicMaterial({ color: "#ff7b1c" })
  );
  flame2.position.set(-0.02, 0.76, 0.14);

  // Two cute mugs / candles on mantle shelf
  const candle = buildCandleLantern();
  candle.scale.setScalar(0.75);
  candle.position.set(0.18, 2.3, -0.82);
  const pot = buildPottedPlant(0.55);
  pot.position.set(0.18, 2.3, 0.82);

  g.add(hearth, p1, p2, hood, box, shelf, ember, flame1, flame2, candle, pot);
  return g;
}

function buildTavernRoomStool() {
  const g = new THREE.Group();
  const legMat = makeMat("#5a3b25", { roughness: 0.88 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.1, 14), makeMat("#7a5234", { roughness: 0.85 }));
  top.position.y = 0.72;
  top.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.68, 8), legMat);
  stem.position.y = 0.36;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12), legMat);
  base.position.y = 0.04;
  g.add(top, stem, base);
  return g;
}

// Deterministic seeded PRNG for 5-minute non-repeating medieval tavern NPC schedules
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate a >= 300s (5-minute) non-repeating wandering itinerary entering & exiting through the front door
function build5MinItinerary(seed, speed, minTotalSec = 310) {
  const rng = mulberry32(seed);
  const doorOut = { x: 0, z: 9.4, hidden: true };
  const doorIn = { x: 0, z: 7.4 };
  // Safe perimeter waypoints outside the 10-seat long table & backed chairs
  const zones = [
    { x: 4.5, z: -3.9, via: [{ x: 5.8, z: 4.2 }, { x: 6.2, z: -1.6 }], pauseMin: 3.5, pauseMax: 7.0 },   // bar counter
    { x: 5.8, z: -3.85, via: [{ x: 6.0, z: 3.6 }, { x: 6.1, z: -1.2 }], pauseMin: 2.5, pauseMax: 5.5 },  // bar stool side
    { x: -6.1, z: -0.9, via: [{ x: -5.8, z: 4.0 }], pauseMin: 3.0, pauseMax: 6.5 },                       // warm fireplace hearth
    { x: -5.6, z: -3.2, via: [{ x: -5.6, z: 3.6 }, { x: -5.8, z: -0.6 }], pauseMin: 2.0, pauseMax: 4.5 },// left side table
    { x: -2.2, z: -4.6, via: [{ x: -5.4, z: 3.4 }, { x: -5.2, z: -3.6 }], pauseMin: 2.0, pauseMax: 4.0 },// back tapestry / door
    { x: 1.6, z: -4.2, via: [{ x: 5.6, z: 3.8 }, { x: 5.4, z: -3.6 }], pauseMin: 2.2, pauseMax: 4.5 },   // back aisle
    { x: 6.1, z: 0.4, via: [{ x: 5.8, z: 4.2 }], pauseMin: 2.5, pauseMax: 5.5 },                         // right dartboard
    { x: 4.6, z: 3.8, via: [], pauseMin: 1.8, pauseMax: 4.0 },                                           // right front aisle
    { x: -3.8, z: 3.8, via: [], pauseMin: 1.8, pauseMax: 4.2 },                                          // left front aisle
    { x: -6.2, z: 2.6, via: [{ x: -4.2, z: 4.0 }], pauseMin: 2.2, pauseMax: 4.8 }                        // front-left plant / logs
  ];

  const path = [];
  let estSec = 0;
  const distTime = (a, b) => Math.hypot(b.x - a.x, b.z - a.z) / speed;

  while (estSec < minTotalSec) {
    // Enter through main door
    const enterPause = 1.5 + rng() * 3.5;
    path.push({ ...doorOut, pause: enterPause });
    path.push({ ...doorIn, pause: 0.2 + rng() * 0.6 });
    estSec += enterPause + distTime(doorOut, doorIn);

    // Visit 2 to 4 randomized distinct stops before exiting
    const stopCount = 2 + Math.floor(rng() * 3);
    let cur = doorIn;
    for (let s = 0; s < stopCount; s++) {
      const z = zones[Math.floor(rng() * zones.length)];
      if (z.via) {
        for (const wp of z.via) {
          path.push({ x: wp.x + (rng() - 0.5) * 0.6, z: wp.z + (rng() - 0.5) * 0.6, pause: 0 });
          estSec += distTime(cur, wp);
          cur = wp;
        }
      }
      const pause = z.pauseMin + rng() * (z.pauseMax - z.pauseMin);
      const dest = { x: z.x + (rng() - 0.5) * 0.55, z: z.z + (rng() - 0.5) * 0.55, pause };
      path.push(dest);
      estSec += distTime(cur, dest) + pause;
      cur = dest;
    }

    // Walk back smoothly around the front side to exit through the main door
    const exitVia = cur.x < 0
      ? { x: -4.8 + rng() * 1.2, z: 4.5 + rng() * 0.8, pause: 0 }
      : { x: 4.6 + rng() * 1.2, z: 4.5 + rng() * 0.8, pause: 0 };
    path.push(exitVia);
    estSec += distTime(cur, exitVia);
    path.push({ ...doorIn, pause: 0 });
    estSec += distTime(exitVia, doorIn) + distTime(doorIn, doorOut);
  }
  return path;
}

// Solid obstacle AABBs matching physical furniture so walking NPCs never clip through props
const TAVERN_OBSTACLES = [
  { minX: -4.35, maxX: 4.35, minZ: -2.75, maxZ: 2.75 }, // 10-seat long table + backed chairs
  { minX: 2.85, maxX: 8.15, minZ: -6.45, maxZ: -3.5 },  // bar counter + bar stools
  { minX: -9.6, maxX: -7.9, minZ: -2.55, maxZ: 2.15 },  // fireplace + firewood
  { minX: -7.8, maxX: -5.4, minZ: -4.0, maxZ: -1.6 },   // left round side table
  { minX: 5.7, maxX: 8.1, minZ: 0.3, maxZ: 2.8 },       // right round side table
  { minX: -7.45, maxX: -2.85, minZ: -7.0, maxZ: -4.8 }, // back-left crates & barrels
  { minX: 6.1, maxX: 8.9, minZ: -2.7, maxZ: 0.2 }       // right oak barrels
];

function pushOutsideObstacles(x, z, r = 0.48) {
  let nx = x, nz = z;
  for (let i = 0; i < TAVERN_OBSTACLES.length; i++) {
    const o = TAVERN_OBSTACLES[i];
    const cx = Math.max(o.minX, Math.min(nx, o.maxX));
    const cz = Math.max(o.minZ, Math.min(nz, o.maxZ));
    const dx = nx - cx;
    const dz = nz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        nx = cx + (dx / d) * r;
        nz = cz + (dz / d) * r;
      } else {
        // Point strictly inside box — push out to nearest edge
        const toL = Math.abs(nx - o.minX);
        const toR = Math.abs(o.maxX - nx);
        const toB = Math.abs(nz - o.minZ);
        const toF = Math.abs(o.maxZ - nz);
        const m = Math.min(toL, toR, toB, toF);
        if (m === toL) nx = o.minX - r;
        else if (m === toR) nx = o.maxX + r;
        else if (m === toB) nz = o.minZ - r;
        else nz = o.maxZ + r;
      }
    }
  }
  nx = Math.max(-8.6, Math.min(8.6, nx));
  nz = Math.max(-6.2, Math.min(9.5, nz));
  return { x: nx, z: nz };
}

function buildSeatedBartender() {
  const g = new THREE.Group();
  const rig = new THREE.Group();

  // Tall stationary wooden bartender stool behind the counter
  const stool = buildTavernRoomStool();
  stool.scale.set(1.08, 1.05, 1.08);
  g.add(stool);

  // Seated body rig on top of stool (y = 0.72)
  rig.position.set(0, 0.72, 0);
  g.add(rig);

  const shirtMat = makeMat("#f2e8d4", { roughness: 0.86 });
  const vestMat = makeMat("#7a2c2b", { roughness: 0.82 });
  const beltMat = makeMat("#3d281a", { roughness: 0.78 });
  const brassMat = makeMat("#d99a36", { roughness: 0.35, metalness: 0.65 });
  const skinMat = makeMat("#f2cfb6", { roughness: 0.76 });
  const hairMat = makeMat("#4a3323", { roughness: 0.88 });
  const capMat = makeMat("#2f4a3f", { roughness: 0.88 });

  // Seated trousers & little dangling boots
  const legGeo = new THREE.CapsuleGeometry(0.095, 0.22, 6, 8);
  const legL = new THREE.Mesh(legGeo, beltMat);
  legL.rotation.x = Math.PI / 2;
  legL.position.set(-0.14, 0.08, 0.2);
  const legR = legL.clone(); legR.position.x = 0.14;
  rig.add(legL, legR);

  // Plump torso + burgundy leather vest + white shirt collar
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.66, 12), vestMat);
  torso.position.y = 0.38;
  torso.castShadow = true;
  rig.add(torso);

  // Brass vest buttons
  [0.24, 0.38, 0.52].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), brassMat);
    btn.position.set(0, by, 0.31);
    rig.add(btn);
  });

  // Leather belt + brass buckle + coin pouch + key ring
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 6, 18), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.16;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), brassMat);
  buckle.position.set(0, 0.16, 0.34);
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), makeMat("#8a5d3b", { roughness: 0.85 }));
  pouch.scale.set(0.9, 1.1, 0.8);
  pouch.position.set(-0.32, 0.14, 0.14);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), brassMat);
  keyRing.position.set(0.31, 0.13, 0.16);
  rig.add(belt, buckle, pouch, keyRing);

  // Cream folded bar towel draped over left shoulder
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.28), shirtMat);
  towel.position.set(-0.26, 0.58, 0.12);
  towel.rotation.z = 0.24;
  rig.add(towel);

  // Sleeved arms (right arm holds/wipes a mug)
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.28, 5, 8);
  const armL = new THREE.Mesh(armGeo, shirtMat);
  armL.position.set(-0.35, 0.42, 0.12);
  armL.rotation.x = -0.5;
  const armR = armL.clone();
  armR.position.x = 0.35;
  armR.rotation.x = -0.8;
  rig.add(armL, armR);

  const mug = buildTavernMug("#a66b3a");
  mug.scale.setScalar(0.85);
  mug.position.set(0.36, 0.48, 0.32);
  rig.add(mug);

  // Head group (gentle breathing & curious looks toward the card table)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0.02);
  rig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Rosy cheeks + eyes
  const cheekMat = makeMat("#e89a8e", { roughness: 0.85, transparent: true, opacity: 0.7 });
  const cL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), cheekMat); cL.position.set(-0.15, -0.04, 0.22);
  const cR = cL.clone(); cR.position.x = 0.15;
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const eyeL = new THREE.Mesh(eyeGeo, beltMat); eyeL.position.set(-0.09, 0.04, 0.24);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.09;
  headGroup.add(cL, cR, eyeL, eyeR);

  // Gleaming brass monocle over right eye + tiny chain
  const monocle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), brassMat);
  monocle.position.set(0.09, 0.04, 0.265);
  headGroup.add(monocle);

  // Bushy handlebar mustache + trimmed beard
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hairMat);
  beard.scale.set(1.05, 0.82, 0.72);
  beard.position.set(0, -0.14, 0.17);
  const stacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 4, 8), hairMat);
  stacheL.rotation.z = 1.25; stacheL.position.set(-0.08, -0.05, 0.25);
  const stacheR = stacheL.clone();
  stacheR.rotation.z = -1.25; stacheR.position.x = 0.08;
  headGroup.add(beard, stacheL, stacheR);

  // Jaunty medieval tavern flat-cap with brass pin & tiny cream feather
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.13, 14), capMat);
  cap.position.set(0, 0.23, -0.01);
  cap.rotation.z = -0.08;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12, 1, false, 0, Math.PI), beltMat);
  brim.position.set(0, 0.17, 0.09);
  const feather = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 5), makeMat("#f2e7d5"));
  feather.position.set(-0.22, 0.31, 0.02);
  feather.rotation.z = 0.55;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), brassMat);
  pin.position.set(-0.18, 0.22, 0.19);
  headGroup.add(cap, brim, feather, pin);

  return { root: g, rig, headGroup, mug };
}

function buildTavernDoor() {
  const g = new THREE.Group();
  const frameMat = makeMat("#2a1b12", { roughness: 0.9 });
  const doorMat = makeMat("#5b3a24", { roughness: 0.86 });
  const ironMat = makeMat("#323438", { roughness: 0.55, metalness: 0.45 });
  const brassMat = makeMat("#d99a36", { roughness: 0.4, metalness: 0.55 });

  // Outer arched oak frame
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.55, 0.24), frameMat);
  jambL.position.set(-0.96, 1.28, 0);
  const jambR = jambL.clone();
  jambR.position.x = 0.96;
  const lintel = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.14, 8, 20, Math.PI), frameMat);
  lintel.position.set(0, 2.52, 0);

  // Heavy wooden arched door slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.48, 0.12), doorMat);
  slab.position.set(0, 1.24, -0.02);
  const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.12, 18, 1, false, 0, Math.PI), doorMat);
  archTop.rotation.x = Math.PI / 2;
  archTop.rotation.z = Math.PI / 2;
  archTop.position.set(0, 2.48, -0.02);

  // Iron hinge straps & brass handle knob
  [0.65, 1.9].forEach((hy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 0.16), ironMat);
    strap.position.set(-0.32, hy, 0.01);
    g.add(strap);
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), brassMat);
  knob.position.set(0.6, 1.18, 0.09);

  // Small hanging lantern over doorway
  const lan = buildCandleLantern();
  lan.scale.setScalar(0.75);
  lan.position.set(0, 3.0, 0.42);

  g.add(jambL, jambR, lintel, slab, archTop, knob, lan);
  return g;
}

function buildMedievalNPC(opts = {}) {
  const { kind = "traveler", cloak = "#2e5948", tunic = "#eadfc8", skin = "#f2cfb6", scale = 1 } = opts;
  const g = new THREE.Group();
  const rig = new THREE.Group();
  g.add(rig);

  // Soft contact shadow
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 18),
    new THREE.MeshBasicMaterial({ color: 0x1a120d, transparent: true, opacity: 0.25, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.015;
  g.add(sh);

  if (kind === "cat_patron") {
    // Cute wandering medieval tavern cat
    const fur = makeMat(cloak || "#d9822b", { roughness: 0.85 });
    const cream = makeMat("#f5ead6", { roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 6, 10), fur);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.24, 0);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), fur);
    head.position.set(0, 0.4, 0.28);
    head.castShadow = true;
    const earGeo = new THREE.ConeGeometry(0.075, 0.14, 4);
    const eL = new THREE.Mesh(earGeo, fur); eL.position.set(-0.11, 0.59, 0.28); eL.rotation.z = 0.22;
    const eR = eL.clone(); eR.position.x = 0.11; eR.rotation.z = -0.22;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), cream);
    muzzle.position.set(0, 0.35, 0.44);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), fur);
    tail.position.set(0, 0.38, -0.34);
    tail.rotation.x = -0.6;
    rig.add(body, head, eL, eR, muzzle, tail);
    g.scale.setScalar(scale);
    return { root: g, rig, tail };
  }

  // Stylized low-poly medieval human/animal patron
  const cloakMat = makeMat(cloak, { roughness: 0.88 });
  const tunicMat = makeMat(tunic, { roughness: 0.86 });
  const skinMat = makeMat(skin, { roughness: 0.78 });
  const darkMat = makeMat("#2c221b", { roughness: 0.86 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.86, 12), cloakMat);
  body.position.y = 0.45;
  body.castShadow = true;
  rig.add(body);

  if (kind === "innkeeper") {
    // Cream apron over tunic
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.64, 0.34), tunicMat);
    apron.position.set(0, 0.42, 0.1);
    rig.add(apron);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), skinMat);
  head.position.y = 1.06;
  head.castShadow = true;
  rig.add(head);

  // Little eyes
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat); eyeL.position.set(-0.08, 1.08, 0.23);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.08;
  rig.add(eyeL, eyeR);

  // Right arm / mug or staff
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.26, 4, 8), kind === "innkeeper" ? tunicMat : cloakMat);
  arm.position.set(0.32, 0.72, 0.1);
  arm.rotation.x = -0.6;
  rig.add(arm);

  if (kind === "innkeeper") {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.14, 12), makeMat("#5a3b24"));
    hat.position.y = 1.3;
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), makeMat("#593a24"));
    beard.scale.set(1, 0.85, 0.7);
    beard.position.set(0, 0.94, 0.16);
    const mug = buildTavernMug("#9b6b43");
    mug.scale.setScalar(0.8);
    mug.position.set(0.34, 0.78, 0.28);
    rig.add(hat, beard, mug);
    g.scale.setScalar(scale);
    return { root: g, rig, mug };
  } else if (kind === "traveler") {
    // Pointy medieval fantasy hood & wooden staff
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 10), cloakMat);
    hood.position.set(0, 1.32, -0.04);
    hood.rotation.x = -0.18;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.65, 6), makeMat("#6e4a2b"));
    staff.position.set(0.36, 0.84, 0.24);
    staff.castShadow = true;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      new THREE.MeshStandardMaterial({ color: "#ffd98a", emissive: 0xffaa33, emissiveIntensity: 0.9 })
    );
    gem.position.set(0.36, 1.72, 0.24);
    rig.add(hood, staff, gem);
  } else if (kind === "bard") {
    // Medieval feathered cap & fox ears
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.14, 12), makeMat("#8e3a2f"));
    cap.position.y = 1.28;
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.34, 5), makeMat("#f2e7d5"));
    feather.position.set(0.22, 1.44, -0.04);
    feather.rotation.z = -0.5;
    rig.add(cap, feather);
  }

  g.scale.setScalar(scale);
  return { root: g, rig, arm };
}

function buildBarrel() {
  const g = new THREE.Group();
  const wood = makeMat("#6e472a", { roughness: 0.88 });
  const hoop = makeMat("#2c2a29", { roughness: 0.55, metalness: 0.45 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.15, 16), wood);
  body.position.y = 0.58;
  body.castShadow = true;
  body.receiveShadow = true;
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12), wood);
  bulge.scale.set(1, 1.08, 1);
  bulge.position.y = 0.58;
  bulge.castShadow = true;
  g.add(body, bulge);
  [0.2, 0.46, 0.72, 0.96].forEach((hy) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(hy === 0.46 || hy === 0.72 ? 0.53 : 0.47, 0.025, 6, 20), hoop);
    h.rotation.x = Math.PI / 2;
    h.position.y = hy;
    g.add(h);
  });
  return g;
}

function buildBlankCard(mood = "idle") {
  const g = new THREE.Group();
  const tex = makeCardBackTex(mood);
  const edgeMat = makeMat("#f5efe2", { roughness: 0.75 });
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.024, 0.7),
    [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat]
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

function buildChibiGroup(avatarId, colorHex, mood, isMe, showCrown = false, seated = false) {
  const cfg = getAvatarCfg(avatarId);
  const bodyHex = HEX_RE.test(String(colorHex || "")) ? colorHex : cfg.body;
  const bodyMat = makeMat(bodyHex, { roughness: 0.72 });
  const innerMat = makeMat(cfg.inner, { roughness: 0.8 });
  const darkMat = makeMat("#23272c", { roughness: 0.7 });
  const strokeMat = makeMat("#1e352d", { roughness: 0.85 });

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // Subtle floor ring for current player (on podium / standing mode only; stools draw their own floor ring)
  if (isMe && !seated) {
    const ringGeo = new THREE.RingGeometry(0.46, 0.56, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd98a12,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    root.add(ring);
  }

  // Soft contact shadow disc
  if (!seated) {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ color: 0x162921, transparent: true, opacity: 0.16, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    root.add(shadow);
  }

  // Little feet (tucked forward when sitting on a stool!)
  const footGeo = new THREE.SphereGeometry(0.11, 12, 10);
  footGeo.scale(1, 0.65, 1.25);
  const fL = new THREE.Mesh(footGeo, strokeMat);
  const fR = fL.clone();
  if (seated) {
    fL.position.set(-0.15, 0.12, 0.28);
    fL.rotation.x = 0.22;
    fR.position.set(0.15, 0.12, 0.28);
    fR.rotation.x = 0.22;
  } else {
    fL.position.set(-0.15, 0.07, 0.05);
    fR.position.set(0.15, 0.07, 0.05);
  }
  rig.add(fL, fR);

  // Chubby torso
  const bodyGeo = new THREE.SphereGeometry(0.32, 20, 16);
  bodyGeo.scale(1, 1.08, 0.88);
  const torso = new THREE.Mesh(bodyGeo, bodyMat);
  torso.position.y = 0.34;
  torso.castShadow = true;
  torso.receiveShadow = true;
  rig.add(torso);

  // Belly patch for certain critters
  if (["penguin", "bear", "shiba", "fox", "bunny", "panda", "duck", "pig", "tiger", "koala", "owl", "deer"].includes(cfg.id)) {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), innerMat);
    belly.scale.set(0.9, 1, 0.55);
    belly.position.set(0, 0.32, 0.2);
    rig.add(belly);
  }

  // Little arms
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.15, 6, 10);
  const armL = new THREE.Mesh(armGeo, bodyMat);
  armL.position.set(-0.33, 0.36, 0.04);
  armL.rotation.z = 0.42;
  armL.castShadow = true;
  const armR = armL.clone();
  armR.position.x = 0.33;
  armR.rotation.z = -0.42;
  rig.add(armL, armR);

  // Big cute blind-box head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, 0);
  rig.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.42, 24, 20);
  headGeo.scale(1.06, 0.94, 0.98);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Dynamic curved facial decal on front of head
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  drawFaceCanvas(canvas, cfg, bodyHex, mood);
  const faceTex = new THREE.CanvasTexture(canvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceGeo = new THREE.SphereGeometry(0.428, 22, 18, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.22, Math.PI * 0.56);
  faceGeo.scale(1.06, 0.94, 0.98);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    roughness: 0.65,
    metalness: 0.0,
    depthWrite: false
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.rotation.y = Math.PI / 2; // Three.js SphereGeometry phi=0 starts at -X; +PI/2 maps center to +Z
  headGroup.add(faceMesh);

  // Distinct 3D ears & iconic accessories for all 18 avatars
  const ear = cfg.ear;
  if (ear === "point" || ear === "fox") {
    const h = ear === "fox" ? 0.38 : 0.26;
    const cone = new THREE.ConeGeometry(0.14, h, 4);
    const eL = new THREE.Mesh(cone, bodyMat);
    eL.position.set(-0.27, 0.36, 0);
    eL.rotation.set(0, 0.35, 0.36);
    eL.castShadow = true;
    const eR = new THREE.Mesh(cone, bodyMat);
    eR.position.set(0.27, 0.36, 0);
    eR.rotation.set(0, -0.35, -0.36);
    eR.castShadow = true;
    headGroup.add(eL, eR);
    // Inner ear triangles
    const innerCone = new THREE.ConeGeometry(0.07, h * 0.6, 4);
    const iL = new THREE.Mesh(innerCone, innerMat);
    iL.position.set(-0.25, 0.34, 0.06);
    iL.rotation.set(0, 0.35, 0.36);
    const iR = new THREE.Mesh(innerCone, innerMat);
    iR.position.set(0.25, 0.34, 0.06);
    iR.rotation.set(0, -0.35, -0.36);
    headGroup.add(iL, iR);
  } else if (ear === "round" || ear === "panda") {
    const mat = ear === "panda" ? darkMat : bodyMat;
    const eGeo = new THREE.SphereGeometry(0.14, 14, 12);
    const eL = new THREE.Mesh(eGeo, mat);
    eL.position.set(-0.32, 0.31, -0.02);
    eL.castShadow = true;
    const eR = eL.clone();
    eR.position.x = 0.32;
    headGroup.add(eL, eR);
  } else if (ear === "bunny") {
    const eGeo = new THREE.CapsuleGeometry(0.095, 0.36, 6, 12);
    const eL = new THREE.Mesh(eGeo, bodyMat);
    eL.position.set(-0.18, 0.56, -0.04);
    eL.rotation.z = 0.14;
    eL.castShadow = true;
    const eR = eL.clone();
    eR.position.x = 0.18;
    eR.rotation.z = -0.14;
    headGroup.add(eL, eR);
    const iGeo = new THREE.CapsuleGeometry(0.045, 0.24, 4, 8);
    const iL = new THREE.Mesh(iGeo, innerMat);
    iL.position.set(-0.18, 0.56, 0.03);
    iL.rotation.z = 0.14;
    const iR = iL.clone();
    iR.position.x = 0.18;
    iR.rotation.z = -0.14;
    headGroup.add(iL, iR);
  } else if (ear === "frog") {
    const bGeo = new THREE.SphereGeometry(0.14, 14, 12);
    const bL = new THREE.Mesh(bGeo, bodyMat);
    bL.position.set(-0.24, 0.35, 0.06);
    const bR = bL.clone();
    bR.position.x = 0.24;
    headGroup.add(bL, bR);
  } else if (ear === "duck") {
    // 鸭子呆毛 + 3D 橘色鸭嘴
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), bodyMat);
    tuft.position.set(0, 0.44, 0);
    tuft.rotation.z = -0.2;
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), makeMat("#f39c12", { roughness: 0.6 }));
    bill.position.set(0, -0.06, 0.42);
    headGroup.add(tuft, bill);
  } else if (ear === "pig") {
    const earGeo = new THREE.ConeGeometry(0.13, 0.22, 4);
    const eL = new THREE.Mesh(earGeo, bodyMat);
    eL.position.set(-0.29, 0.33, 0.04);
    eL.rotation.z = 0.52;
    const eR = eL.clone();
    eR.position.x = 0.29;
    eR.rotation.z = -0.52;
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 14), makeMat("#f28ca8", { roughness: 0.72 }));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.06, 0.41);
    headGroup.add(eL, eR, snout);
  } else if (ear === "tiger" || ear === "koala") {
    const r = ear === "koala" ? 0.18 : 0.14;
    const eGeo = new THREE.SphereGeometry(r, 14, 12);
    const eL = new THREE.Mesh(eGeo, bodyMat);
    eL.position.set(ear === "koala" ? -0.38 : -0.32, ear === "koala" ? 0.22 : 0.31, -0.02);
    eL.castShadow = true;
    const eR = eL.clone();
    eR.position.x = -eL.position.x;
    headGroup.add(eL, eR);
    if (ear === "koala") {
      const iGeo = new THREE.SphereGeometry(0.1, 10, 8);
      const iL = new THREE.Mesh(iGeo, innerMat);
      iL.position.set(-0.37, 0.22, 0.08);
      const iR = iL.clone();
      iR.position.x = 0.37;
      headGroup.add(iL, iR);
    }
  } else if (ear === "owl") {
    const tuftGeo = new THREE.ConeGeometry(0.1, 0.22, 4);
    const tL = new THREE.Mesh(tuftGeo, bodyMat);
    tL.position.set(-0.27, 0.35, 0.02);
    tL.rotation.z = 0.38;
    const tR = tL.clone();
    tR.position.x = 0.27;
    tR.rotation.z = -0.38;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), makeMat("#f0932b"));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.04, 0.43);
    headGroup.add(tL, tR, beak);
  } else if (ear === "deer") {
    // 梅花鹿小鹿角 + 圆耳
    const antMat = makeMat("#6d4c33", { roughness: 0.85 });
    const stemGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.34, 6);
    const aL = new THREE.Mesh(stemGeo, antMat);
    aL.position.set(-0.18, 0.48, 0);
    aL.rotation.z = 0.26;
    const aR = aL.clone();
    aR.position.x = 0.18;
    aR.rotation.z = -0.26;
    const twigGeo = new THREE.CylinderGeometry(0.02, 0.024, 0.16, 6);
    const twL = new THREE.Mesh(twigGeo, antMat);
    twL.position.set(-0.25, 0.48, 0);
    twL.rotation.z = 0.95;
    const twR = twL.clone();
    twR.position.x = 0.25;
    twR.rotation.z = -0.95;
    const eGeo = new THREE.SphereGeometry(0.11, 10, 8);
    eGeo.scale(1.4, 0.7, 0.8);
    const eL = new THREE.Mesh(eGeo, bodyMat);
    eL.position.set(-0.4, 0.16, -0.02);
    const eR = eL.clone();
    eR.position.x = 0.4;
    headGroup.add(aL, aR, twL, twR, eL, eR);
  } else if (ear === "capy") {
    // 卡皮巴拉小圆耳 + 头顶 3D 小橘子
    const eGeo = new THREE.SphereGeometry(0.1, 12, 10);
    const eL = new THREE.Mesh(eGeo, innerMat);
    eL.position.set(-0.34, 0.24, -0.02);
    const eR = eL.clone();
    eR.position.x = 0.34;
    const orange = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), makeMat("#f39c12", { roughness: 0.65 }));
    orange.position.set(0, 0.48, 0.02);
    orange.castShadow = true;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), makeMat("#4caf50", { roughness: 0.7 }));
    leaf.position.set(0.07, 0.61, 0.02);
    leaf.rotation.z = -0.9;
    headGroup.add(eL, eR, orange, leaf);
  } else if (ear === "loopy") {
    const eGeo = new THREE.SphereGeometry(0.1, 12, 10);
    const eL = new THREE.Mesh(eGeo, bodyMat);
    eL.position.set(-0.34, 0.24, -0.02);
    const eR = eL.clone();
    eR.position.x = 0.34;
    const ahoge = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16, Math.PI * 1.2), bodyMat);
    ahoge.position.set(0, 0.45, 0);
    ahoge.rotation.z = -0.4;
    headGroup.add(eL, eR, ahoge);
  } else if (ear === "banana") {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 12), bodyMat);
    hood.position.set(0, 0.34, -0.02);
    hood.castShadow = true;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 8), makeMat("#7c5a2b"));
    stem.position.set(0, 0.56, -0.02);
    headGroup.add(hood, stem);
  } else if (ear === "anya") {
    // 阿尼亚双黑锥发饰
    const coneGeo = new THREE.ConeGeometry(0.12, 0.28, 6);
    const cL = new THREE.Mesh(coneGeo, darkMat);
    cL.position.set(-0.29, 0.34, 0.02);
    cL.rotation.z = 0.42;
    cL.castShadow = true;
    const cR = cL.clone();
    cR.position.x = 0.29;
    cR.rotation.z = -0.42;
    headGroup.add(cL, cR);
  } else if (ear === "frieren") {
    // 芙莉莲尖精灵耳 + 双马尾
    const elfGeo = new THREE.ConeGeometry(0.075, 0.28, 5);
    const elL = new THREE.Mesh(elfGeo, makeMat("#ffe8d6"));
    elL.position.set(-0.46, 0.02, 0.04);
    elL.rotation.z = 1.48;
    const elR = elL.clone();
    elR.position.x = 0.46;
    elR.rotation.z = -1.48;
    const tailGeo = new THREE.CapsuleGeometry(0.085, 0.36, 6, 10);
    const tL = new THREE.Mesh(tailGeo, bodyMat);
    tL.position.set(-0.42, -0.18, -0.08);
    tL.rotation.z = -0.18;
    const tR = tL.clone();
    tR.position.x = 0.42;
    tR.rotation.z = 0.18;
    headGroup.add(elL, elR, tL, tR);
  } else if (ear === "bocchi") {
    // 波奇酱蓝黄方块发卡 + 粉侧发
    const hairGeo = new THREE.CapsuleGeometry(0.09, 0.34, 6, 10);
    const hL = new THREE.Mesh(hairGeo, bodyMat);
    hL.position.set(-0.4, -0.12, 0.02);
    const hR = hL.clone();
    hR.position.x = 0.4;
    const clipBlue = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.07), makeMat("#3b82f6"));
    clipBlue.position.set(0.24, 0.26, 0.28);
    const clipYellow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.07), makeMat("#facc15"));
    clipYellow.position.set(0.29, 0.19, 0.28);
    headGroup.add(hL, hR, clipBlue, clipYellow);
  } else if (ear === "gojo") {
    // 五条悟炸毛白发
    const spikeGeo = new THREE.ConeGeometry(0.13, 0.3, 5);
    [
      [-0.26, 0.34, -0.04, 0.55],
      [-0.1, 0.44, -0.05, 0.2],
      [0.08, 0.46, -0.05, -0.15],
      [0.25, 0.36, -0.04, -0.5],
      [-0.36, 0.2, -0.04, 0.95],
      [0.36, 0.2, -0.04, -0.95]
    ].forEach(([x, y, z, rz]) => {
      const s = new THREE.Mesh(spikeGeo, bodyMat);
      s.position.set(x, y, z);
      s.rotation.z = rz;
      s.castShadow = true;
      headGroup.add(s);
    });
  } else if (ear === "pochita") {
    // 波奇塔电锯刀片
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.22), makeMat("#94a3b8", { roughness: 0.4, metalness: 0.35 }));
    blade.position.set(0, 0.46, 0.12);
    blade.rotation.x = 0.28;
    blade.castShadow = true;
    headGroup.add(blade);
  } else if (ear === "miku") {
    // 初音葱长双马尾 + 发圈
    const tailGeo = new THREE.CapsuleGeometry(0.095, 0.54, 6, 10);
    const tL = new THREE.Mesh(tailGeo, bodyMat);
    tL.position.set(-0.46, -0.1, -0.08);
    tL.rotation.z = -0.22;
    tL.castShadow = true;
    const tR = tL.clone();
    tR.position.x = 0.46;
    tR.rotation.z = 0.22;
    const tieGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const tieMat = makeMat("#1f2937");
    const tieL = new THREE.Mesh(tieGeo, tieMat);
    tieL.position.set(-0.38, 0.2, -0.02);
    const tieR = tieL.clone();
    tieR.position.x = 0.38;
    headGroup.add(tL, tR, tieL, tieR);
  }

  // Optional 3D golden crown for #1 on podium
  let crown = null;
  if (showCrown) {
    crown = new THREE.Group();
    const crownMat = makeMat("#f2b705", { roughness: 0.35, metalness: 0.45, emissive: 0x7c5000, emissiveIntensity: 0.15 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.11, 10), crownMat);
    crown.add(band);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 5), crownMat);
      tip.position.set(Math.cos(a) * 0.14, 0.11, Math.sin(a) * 0.14);
      crown.add(tip);
    }
    crown.position.set(0, 0.62, 0);
    headGroup.add(crown);
  }

  return { root, rig, headGroup, faceCanvas: canvas, faceTex, crown, bodyMat, cfg };
}

class ItoScene3DController {
  constructor(container) {
    this.container = container;
    this.disposed = false;
    this.mode = "table"; // "table" | "podium"
    this.yaw = 0;
    this.targetYaw = 0;
    this.pitch = 0.56;
    this.targetPitch = 0.56;
    this.zoom = 1;
    this.targetZoom = 1;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#2b1f18");
    this.scene.fog = new THREE.Fog("#2b1f18", 16, 34);

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 340;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = "scene3d-canvas";
    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    // Crisp HTML overlay for names & status bubbles projected from 3D
    this.overlay = document.createElement("div");
    this.overlay.className = "scene3d-overlay";
    container.appendChild(this.overlay);

    // Cozy warm tavern lighting
    const hemi = new THREE.HemisphereLight(0xffdca8, 0x4f3524, 0.9);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffe1b0, 1.05);
    dir.position.set(5.2, 9.2, 6.4);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 28;
    dir.shadow.camera.left = -10;
    dir.shadow.camera.right = 10;
    dir.shadow.camera.top = 10;
    dir.shadow.camera.bottom = -10;
    dir.shadow.bias = -0.0005;
    this.scene.add(dir);

    const candleL = new THREE.PointLight(0xffad48, 2.4, 11);
    candleL.position.set(-3.28, 1.68, -0.62);
    const candleR = new THREE.PointLight(0xffad48, 2.4, 11);
    candleR.position.set(3.28, 1.68, 0.62);
    this.candleLights = [candleL, candleR];
    this.scene.add(candleL, candleR);

    // Warm fireplace light on the left wall
    const fireLight = new THREE.PointLight(0xff842b, 3.6, 13);
    fireLight.position.set(-7.8, 1.35, -0.8);
    this.fireLight = fireLight;
    this.scene.add(fireLight);

    this.tavernGroup = this._buildTavernRoom();
    this.scene.add(this.tavernGroup);

    // Ambient floating warm dust motes / hearth embers
    this.dustMotes = this._buildDustMotes();
    this.scene.add(this.dustMotes);

    // Stationary seated medieval bartender behind the bar counter (richly decorated, never moves!)
    this.innkeeper = buildSeatedBartender();
    this.innkeeper.root.position.set(5.4, 0, -6.12);
    this.scene.add(this.innkeeper.root);

    // Precompute 5-min collision-free wandering paths with wide phase offsets so routes never coincide
    const npcConfigs = [
      { kind: "traveler", cloak: "#2d5a47", scale: 0.96, seed: 104729, speed: 1.38, offset: 0 },
      { kind: "cat_patron", cloak: "#d9822b", scale: 0.95, seed: 339817, speed: 1.18, offset: 107.0 },
      { kind: "bard", cloak: "#8e3a2f", scale: 0.94, seed: 812453, speed: 1.12, offset: 219.0 }
    ];
    this.npcs = npcConfigs.map((cfg) => {
      const path = build5MinItinerary(cfg.seed, cfg.speed, 315);
      let total = 0;
      const segs = [];
      for (let i = 0; i < path.length; i++) {
        const a = path[i];
        const b = path[(i + 1) % path.length];
        const moveT = Math.hypot(b.x - a.x, b.z - a.z) / cfg.speed;
        const pauseT = a.pause || 0;
        segs.push({ a, b, pauseT, moveT, start: total });
        total += pauseT + moveT;
      }
      return { npc: buildMedievalNPC(cfg), segs, total, speed: cfg.speed, offset: cfg.offset };
    });
    this.npcs.forEach((entry) => this.scene.add(entry.npc.root));

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);

    this.tableGroup = this._buildTable();
    this.podiumGroup = this._buildPodium();
    this.stageGroup.add(this.tableGroup, this.podiumGroup);

    this.avatarsGroup = new THREE.Group();
    this.stageGroup.add(this.avatarsGroup);

    this.confettiGroup = new THREE.Group();
    this.confettiParticles = [];
    this.stageGroup.add(this.confettiGroup);

    this.playerEntries = [];
    this.clock = new THREE.Clock();
    this._projVec = new THREE.Vector3();

    this._bindInput();
    this._ro = new ResizeObserver(() => this._handleResize());
    this._ro.observe(container);
    this._animate();
  }

  _buildTavernRoom() {
    const g = new THREE.Group();
    // Wooden plank floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(), roughness: 0.88 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    // Large patterned woven rug under the 10-seat long table & chairs
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 5.8),
      new THREE.MeshStandardMaterial({ map: makeTavernRugTex(), roughness: 0.96 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.008, 0);
    rug.receiveShadow = true;
    g.add(rug);

    const wallMat = makeMat("#4a3325", { roughness: 0.92 });
    const wainscotMat = makeMat("#362318", { roughness: 0.9 });
    const beamMat = makeMat("#2c1c13", { roughness: 0.92 });

    // Back wall group (auto-hides when camera orbits behind it!)
    this.backWallGroup = new THREE.Group();
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 0.4), wallMat);
    backWall.position.set(0, 4, -7.2);
    backWall.receiveShadow = true;
    this.backWallGroup.add(backWall);

    // Lower wooden wainscoting on back wall
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(24, 1.85, 0.48), wainscotMat);
    wainscot.position.set(0, 0.92, -7.15);
    this.backWallGroup.add(wainscot);

    // Left & right side wall groups (auto-hide when camera orbits behind them!)
    this.leftWallGroup = new THREE.Group();
    this.rightWallGroup = new THREE.Group();
    [-9.6, 9.6].forEach((wx) => {
      const targetGroup = wx < 0 ? this.leftWallGroup : this.rightWallGroup;
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8, 18), wallMat);
      sideWall.position.set(wx, 4, 1.6);
      sideWall.receiveShadow = true;
      const sideWain = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.85, 18), wainscotMat);
      sideWain.position.set(wx, 0.92, 1.6);
      targetGroup.add(sideWall, sideWain);
      [-5.0, 0.0, 5.0].forEach((bz) => {
        const sBeam = new THREE.Mesh(new THREE.BoxGeometry(0.54, 8, 0.36), beamMat);
        sBeam.position.set(wx, 4, bz);
        targetGroup.add(sBeam);
      });
    });

    // Timber wall beams on back wall
    [-8.4, -3.0, 3.0, 8.4].forEach((bx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 8, 0.56), beamMat);
      beam.position.set(bx, 4, -7.1);
      this.backWallGroup.add(beam);
      // Warm hanging wall lantern on inner beams
      if (Math.abs(bx) === 3.0) {
        const wl = buildCandleLantern();
        wl.scale.setScalar(0.85);
        wl.position.set(bx, 2.65, -6.65);
        this.backWallGroup.add(wl);
      }
    });

    // Cozy warm stone fireplace on left wall
    const fireplace = buildFireplace();
    fireplace.position.set(-9.1, 0, -0.8);
    this.leftWallGroup.add(fireplace);

    // Decorate LEFT wall above & flanking the fireplace so it never feels bare!
    // 1) Shield & crossed swords crest above fireplace mantle
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.56, 0.08, 16),
      makeMat("#7d332c", { roughness: 0.72 })
    );
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-9.28, 3.65, -0.8);
    const shieldRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.05, 6, 20),
      makeMat("#d99a36", { roughness: 0.4, metalness: 0.55 })
    );
    shieldRim.rotation.y = Math.PI / 2;
    shieldRim.position.set(-9.24, 3.65, -0.8);
    const swordMat = makeMat("#b8c0c8", { roughness: 0.35, metalness: 0.65 });
    const sword1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.55, 0.09), swordMat);
    sword1.position.set(-9.3, 3.65, -0.8);
    sword1.rotation.x = 0.72;
    const sword2 = sword1.clone();
    sword2.rotation.x = -0.72;
    this.leftWallGroup.add(shield, shieldRim, sword1, sword2);

    // 2) Warm glowing window on left-front wall
    const lwFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), beamMat);
    lwFrame.position.set(-9.34, 3.65, 3.4);
    const lwGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      new THREE.MeshBasicMaterial({ color: "#ffd896" })
    );
    lwGlass.rotation.y = Math.PI / 2;
    lwGlass.position.set(-9.25, 3.65, 3.4);
    const lwMulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), beamMat);
    lwMulV.position.set(-9.23, 3.65, 3.4);
    const lwMulH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), beamMat);
    lwMulH.position.set(-9.23, 3.65, 3.4);
    this.leftWallGroup.add(lwFrame, lwGlass, lwMulV, lwMulH);

    // 3) Hanging shelf with potion/ale bottles on left-back wall
    const lwShelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 2.6), beamMat);
    lwShelf.position.set(-9.12, 3.1, -4.1);
    this.leftWallGroup.add(lwShelf);
    [-4.9, -4.3, -3.7, -3.2].forEach((bz, idx) => {
      const bColors = ["#3b704c", "#c48c28", "#7a3235", "#2d5d6b"];
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, idx % 2 ? 0.5 : 0.38, 8),
        makeMat(bColors[idx % bColors.length], { roughness: 0.35 })
      );
      bottle.position.set(-9.1, 3.4, bz);
      this.leftWallGroup.add(bottle);
    });

    // 4) Glowing brass wall lanterns flanking fireplace
    [-2.45, 0.85].forEach((lz) => {
      const ll = buildCandleLantern();
      ll.scale.setScalar(0.8);
      ll.position.set(-9.1, 2.65, lz);
      this.leftWallGroup.add(ll);
    });

    // Stacked firewood logs next to fireplace
    const logMat = makeMat("#593a24", { roughness: 0.94 });
    [
      [0, 0.14, 0],
      [0.24, 0.14, 0.04],
      [0.12, 0.32, 0.02]
    ].forEach(([lx, ly, lz]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.85, 8), logMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(-8.65 + lx, ly, 1.3 + lz);
      log.castShadow = true;
      this.leftWallGroup.add(log);
    });

    // Decorate RIGHT wall (x = +9.6, facing -X inward) so no wall feels empty!
    // 1) Warm glowing side tavern window
    const rwFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), beamMat);
    rwFrame.position.set(9.34, 3.65, -2.5);
    const rwGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      new THREE.MeshBasicMaterial({ color: "#ffd896" })
    );
    rwGlass.rotation.y = -Math.PI / 2;
    rwGlass.position.set(9.25, 3.65, -2.5);
    const rwMulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), beamMat);
    rwMulV.position.set(9.23, 3.65, -2.5);
    const rwMulH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), beamMat);
    rwMulH.position.set(9.23, 3.65, -2.5);
    this.rightWallGroup.add(rwFrame, rwGlass, rwMulV, rwMulH);

    // 2) Wooden shelf with mugs & lantern on right wall
    const rwShelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 2.8), beamMat);
    rwShelf.position.set(9.12, 3.1, 2.4);
    this.rightWallGroup.add(rwShelf);
    const rwMug1 = buildTavernMug("#9b6b43");
    rwMug1.position.set(9.1, 3.17, 1.55);
    const rwMug2 = buildTavernMug("#7d5638");
    rwMug2.position.set(9.1, 3.17, 2.15);
    const rwLantern = buildCandleLantern();
    rwLantern.scale.setScalar(0.75);
    rwLantern.position.set(9.1, 3.17, 3.15);
    this.rightWallGroup.add(rwMug1, rwMug2, rwLantern);

    // 3) Decorative concentric dartboard / target ring (zero text)
    const dartX = 9.3;
    const dartRings = [
      { r: 0.68, c: "#2b211a" },
      { r: 0.56, c: "#c93b45" },
      { r: 0.42, c: "#f0e6d2" },
      { r: 0.28, c: "#2b6e52" },
      { r: 0.12, c: "#d98a12" }
    ];
    dartRings.forEach((dr, i) => {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(dr.r, 24),
        makeMat(dr.c, { roughness: 0.78 })
      );
      disc.rotation.y = -Math.PI / 2;
      disc.position.set(dartX - i * 0.012, 3.35, 0.0);
      this.rightWallGroup.add(disc);
    });

    // 4) Hanging wall lantern & pennant banners on right wall
    [-5.0, 5.0].forEach((bz, i) => {
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.38, 0.72),
        makeMat(i === 0 ? "#2f5f52" : "#8e3a2f", { roughness: 0.92 })
      );
      banner.position.set(9.32, 3.8, bz + (i === 0 ? 0.9 : -0.9));
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.26, 0.26),
        makeMat("#d99c38", { roughness: 0.65 })
      );
      crest.position.set(9.31, 3.95, bz + (i === 0 ? 0.9 : -0.9));
      crest.rotation.x = Math.PI / 4;
      this.rightWallGroup.add(banner, crest);
    });

    // 5) Lower wooden coat/hat rack rail with pegs on right wall wainscoting
    const rackRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 3.2), beamMat);
    rackRail.position.set(9.32, 1.55, 0.0);
    this.rightWallGroup.add(rackRail);
    [-1.2, -0.4, 0.4, 1.2].forEach((pz) => {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), makeMat("#7a5538"));
      peg.rotation.z = Math.PI / 2;
      peg.position.set(9.2, 1.55, pz);
      this.rightWallGroup.add(peg);
    });

    // 4th FRONT wall (z = +10.2) with the MAIN tavern entrance door — auto-hides when camera is in front!
    this.frontWallGroup = new THREE.Group();
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 0.4), wallMat);
    frontWall.position.set(0, 4, 10.2);
    frontWall.receiveShadow = true;
    const frontWain = new THREE.Mesh(new THREE.BoxGeometry(20, 1.85, 0.48), wainscotMat);
    frontWain.position.set(0, 0.92, 10.15);
    this.frontWallGroup.add(frontWall, frontWain);

    [-8.4, -3.0, 3.0, 8.4].forEach((bx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 8, 0.56), beamMat);
      beam.position.set(bx, 4, 10.1);
      this.frontWallGroup.add(beam);
      if (Math.abs(bx) === 3.0) {
        const wl = buildCandleLantern();
        wl.scale.setScalar(0.85);
        wl.position.set(bx, 2.65, 9.65);
        this.frontWallGroup.add(wl);
      }
    });

    // Grand main arched entrance door on front wall (all wandering NPCs enter & exit here!)
    const mainDoor = buildTavernDoor();
    mainDoor.rotation.y = Math.PI;
    mainDoor.position.set(0, 0, 9.95);
    this.frontWallGroup.add(mainDoor);

    // Welcome mat inside entrance doorway
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.04, 1.15),
      makeMat("#7d4d2f", { roughness: 0.96 })
    );
    mat.position.set(0, 0.02, 8.95);
    g.add(mat);

    // Flanking glowing front windows & medieval pennant banners
    [-5.4, 5.4].forEach((wx) => {
      const fwFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.16), beamMat);
      fwFrame.position.set(wx, 3.65, 9.94);
      const fwGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 1.85),
        new THREE.MeshBasicMaterial({ color: "#ffd896" })
      );
      fwGlass.rotation.y = Math.PI;
      fwGlass.position.set(wx, 3.65, 9.85);
      const fwMulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), beamMat);
      fwMulV.position.set(wx, 3.65, 9.83);
      const fwMulH = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), beamMat);
      fwMulH.position.set(wx, 3.65, 9.83);
      this.frontWallGroup.add(fwFrame, fwGlass, fwMulV, fwMulH);
    });
    [-2.0, 2.0].forEach((px, i) => {
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 1.38, 0.06),
        makeMat(i === 0 ? "#8e3a2f" : "#2f5f52", { roughness: 0.92 })
      );
      banner.position.set(px, 3.8, 9.92);
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.24, 0.08),
        makeMat("#d99c38", { roughness: 0.65 })
      );
      crest.position.set(px, 3.95, 9.91);
      crest.rotation.z = Math.PI / 4;
      this.frontWallGroup.add(banner, crest);
    });

    g.add(this.backWallGroup, this.leftWallGroup, this.rightWallGroup, this.frontWallGroup);

    // Wooden bar counter along back-right with 2 stools & mini keg
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.12, 0.9), makeMat("#4a2f1e", { roughness: 0.88 }));
    counterBase.position.set(5.4, 0.56, -5.3);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.14, 1.12), makeMat("#6d492d", { roughness: 0.8 }));
    counterTop.position.set(5.4, 1.18, -5.3);
    counterTop.castShadow = true;
    g.add(counterBase, counterTop);

    const miniKeg = buildBarrel();
    miniKeg.scale.setScalar(0.55);
    miniKeg.rotation.z = Math.PI / 2;
    miniKeg.position.set(6.8, 1.56, -5.3);
    const barMug = buildTavernMug("#9b6b43");
    barMug.position.set(4.3, 1.25, -5.2);
    const barLantern = buildCandleLantern();
    barLantern.scale.setScalar(0.8);
    barLantern.position.set(5.4, 1.25, -5.25);
    g.add(miniKeg, barMug, barLantern);

    [4.25, 5.85].forEach((sx) => {
      const bs = buildTavernRoomStool();
      bs.position.set(sx, 0, -4.35);
      g.add(bs);
    });

    // Arched medieval oak doorway on back-left wall for patrons entering & leaving!
    const door = buildTavernDoor();
    door.position.set(-2.2, 0, -6.96);
    this.backWallGroup.add(door);

    // Cozy warm glowing tavern window on back wall
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 0.16), beamMat);
    winFrame.position.set(-5.6, 3.65, -6.94);
    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.95),
      new THREE.MeshBasicMaterial({ color: "#ffd896" })
    );
    winGlass.position.set(-5.6, 3.65, -6.85);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.08), beamMat);
    mullionV.position.set(-5.6, 3.65, -6.83);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.08), beamMat);
    mullionH.position.set(-5.6, 3.65, -6.83);
    this.backWallGroup.add(winFrame, winGlass, mullionV, mullionH);

    // Center framed geometric tapestry on back wall (zero text)
    const tapFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.7, 0.14), beamMat);
    tapFrame.position.set(0, 3.85, -6.94);
    const tapCanvas = new THREE.Mesh(
      new THREE.PlaneGeometry(2.16, 1.38),
      makeMat("#294d42", { roughness: 0.92 })
    );
    tapCanvas.position.set(0, 3.85, -6.86);
    const tapSun = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 16),
      makeMat("#d99a36", { roughness: 0.6 })
    );
    tapSun.position.set(0, 3.92, -6.85);
    this.backWallGroup.add(tapFrame, tapCanvas, tapSun);

    // Decorative tavern pennant banners flanking tapestry (no text)
    [-1.95, 1.95].forEach((px, i) => {
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 1.4, 0.06),
        makeMat(i === 0 ? "#8e3a2f" : "#2f5f52", { roughness: 0.92 })
      );
      banner.position.set(px, 3.8, -6.92);
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.26, 0.08),
        makeMat("#d99c38", { roughness: 0.65 })
      );
      crest.position.set(px, 3.95, -6.91);
      crest.rotation.z = Math.PI / 4;
      this.backWallGroup.add(banner, crest);
    });

    // Hanging shelf & bottles on the right back wall
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.55), beamMat);
    shelf.position.set(5.6, 3.25, -6.75);
    this.backWallGroup.add(shelf);
    [4.65, 5.1, 5.55, 6.0, 6.45].forEach((bx, idx) => {
      const colors = ["#3b704c", "#8f4a24", "#c48c28", "#2d5d6b", "#7a3235"];
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, idx % 2 ? 0.5 : 0.4, 8),
        makeMat(colors[idx % colors.length], { roughness: 0.35 })
      );
      bottle.position.set(bx, 3.56, -6.75);
      this.backWallGroup.add(bottle);
    });

    // Two cozy small round side tables pushed cleanly outside the 10-seat table
    const sideL = buildSideTable();
    sideL.position.set(-6.6, 0, -2.8);
    const sideR = buildSideTable();
    sideR.position.set(6.9, 0, 1.55);
    g.add(sideL, sideR);

    // Potted green tavern plants framing the bigger room
    const plant1 = buildPottedPlant(1.2);
    plant1.position.set(-8.1, 0, -5.5);
    const plant2 = buildPottedPlant(1.05);
    plant2.position.set(8.2, 0, -2.8);
    const plant3 = buildPottedPlant(0.95);
    plant3.position.set(-7.6, 0, 3.1);
    const plant4 = buildPottedPlant(1.1);
    plant4.position.set(8.1, 0, 3.4);
    g.add(plant1, plant2, plant3, plant4);

    // Wooden supply crates & oak beer barrels in corners
    const crate1 = buildCrate(0.86);
    crate1.position.set(-3.8, 0, -6.05);
    crate1.rotation.y = 0.25;
    const crate2 = buildCrate(0.65);
    crate2.position.set(-3.8, 0.86, -6.05);
    crate2.rotation.y = -0.35;
    const barrel1 = buildBarrel();
    barrel1.position.set(-6.5, 0, -5.7);
    const barrel2 = buildBarrel();
    barrel2.position.set(-5.35, 0, -5.9);
    barrel2.scale.setScalar(0.86);
    const barrel3 = buildBarrel();
    barrel3.position.set(7.85, 0, -0.75);
    const barrel4 = buildBarrel();
    barrel4.position.set(7.1, 0, -1.7);
    barrel4.scale.setScalar(0.82);
    g.add(crate1, crate2, barrel1, barrel2, barrel3, barrel4);

    return g;
  }

  _buildTable() {
    const g = new THREE.Group();
    const walnut = makeMat("#5b3c26", { roughness: 0.84 });
    const darkWalnut = makeMat("#3e2818", { roughness: 0.86 });

    // Twin sturdy trestle legs + floor stretcher beam sized for 10-seat long table
    [-2.85, 2.85].forEach((lx) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 2.02), darkWalnut);
      foot.position.set(lx, 0.07, 0);
      foot.castShadow = true;
      foot.receiveShadow = true;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.88, 0.42), walnut);
      post.position.set(lx, 0.54, 0);
      post.castShadow = true;
      g.add(foot, post);
    });
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.16, 0.24), darkWalnut);
    stretcher.position.set(0, 0.28, 0);
    stretcher.castShadow = true;
    g.add(stretcher);

    // 10-seat long rectangular walnut tabletop (width 7.6, depth 2.65, top y = 1.04)
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 2.65), walnut);
    top.position.set(0, 0.96, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);

    // Patterned matte forest-green felt mat (top y = 1.065)
    const felt = new THREE.Mesh(
      new THREE.BoxGeometry(7.1, 0.03, 2.18),
      new THREE.MeshStandardMaterial({ map: makeTableFeltTex(), roughness: 0.93 })
    );
    felt.position.set(0, 1.05, 0);
    felt.receiveShadow = true;
    g.add(felt);

    // Center draw deck stack (blank patterned cards, NO text!)
    this.topCard = null;
    for (let i = 0; i < 6; i++) {
      const card = buildBlankCard("idle");
      card.position.set(
        (i - 2.5) * 0.008,
        1.078 + i * 0.025,
        (i % 2 === 0 ? 1 : -1) * 0.006
      );
      card.rotation.y = 0.06 + (i - 2.5) * 0.03;
      g.add(card);
      if (i === 5) this.topCard = card;
    }

    // Time-driven ambient props: tiny carved wooden die & gleaming brass coin on table
    this.rollingDie = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      makeMat("#efe5cf", { roughness: 0.55 })
    );
    this.rollingDie.position.set(0.76, 1.155, 0.08);
    this.rollingDie.castShadow = true;
    g.add(this.rollingDie);

    this.spinningCoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.026, 18),
      makeMat("#e0aa3a", { roughness: 0.35, metalness: 0.65 })
    );
    this.spinningCoin.position.set(-0.78, 1.078, -0.06);
    this.spinningCoin.castShadow = true;
    g.add(this.spinningCoin);

    // Small props: 2 glowing candle lanterns on ends of long table
    const lanternL = buildCandleLantern();
    lanternL.position.set(-3.28, 1.065, -0.62);
    const lanternR = buildCandleLantern();
    lanternR.position.set(3.28, 1.065, 0.62);
    g.add(lanternL, lanternR);

    // Wooden beer mugs with foam
    const mug1 = buildTavernMug("#9b6b43");
    mug1.position.set(-3.16, 1.065, 0.64);
    mug1.rotation.y = 0.6;
    const mug2 = buildTavernMug("#7d5638");
    mug2.position.set(3.18, 1.065, -0.64);
    mug2.rotation.y = -2.2;
    const mug3 = buildTavernMug("#8d613e");
    mug3.position.set(-1.95, 1.065, 0.02);
    mug3.rotation.y = 1.1;
    g.add(mug1, mug2, mug3);

    // Brass, teal & crimson chip stacks along center band
    const chips1 = buildChipStack("#d98a12", 5);
    chips1.position.set(-2.9, 1.065, 0.14);
    const chips2 = buildChipStack("#2a756b", 4);
    chips2.position.set(2.9, 1.065, -0.14);
    const chips3 = buildChipStack("#c93b45", 4);
    chips3.position.set(1.85, 1.065, 0.04);
    g.add(chips1, chips2, chips3);

    return g;
  }

  _buildDustMotes() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: "#ffd88a", transparent: true, opacity: 0.55 });
    const geo = new THREE.SphereGeometry(0.038, 6, 5);
    this._moteList = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(geo, mat);
      const base = {
        x: (Math.random() - 0.5) * 12,
        y: 1.2 + Math.random() * 3.6,
        z: (Math.random() - 0.5) * 7.5,
        speed: 0.25 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2
      };
      m.position.set(base.x, base.y, base.z);
      g.add(m);
      this._moteList.push({ mesh: m, base });
    }
    return g;
  }

  _buildPodium() {
    const g = new THREE.Group();
    const specs = [
      { rank: 2, x: -1.65, h: 0.9, w: 1.35, d: 1.3, color: "#4e6f63" },
      { rank: 1, x: 0, h: 1.4, w: 1.48, d: 1.4, color: "#1e352d" },
      { rank: 3, x: 1.65, h: 0.58, w: 1.35, d: 1.3, color: "#5f8174" }
    ];
    specs.forEach((s) => {
      const block = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), makeMat(s.color, { roughness: 0.8 }));
      block.position.set(s.x, s.h / 2, 0);
      block.castShadow = true;
      block.receiveShadow = true;
      g.add(block);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(s.w + 0.06, 0.08, s.d + 0.06),
        makeMat(s.rank === 1 ? "#d98a12" : "#b8d0c4", { roughness: 0.45, metalness: s.rank === 1 ? 0.35 : 0.1 })
      );
      trim.position.set(s.x, s.h + 0.02, 0);
      g.add(trim);

      // Rank numeral painted on front face
      const c = document.createElement("canvas");
      c.width = 128; c.height = 128;
      const cx = c.getContext("2d");
      cx.fillStyle = s.rank === 1 ? "#f2b705" : "#eef6f1";
      cx.font = "900 84px monospace";
      cx.textAlign = "center";
      cx.textBaseline = "middle";
      cx.fillText(String(s.rank), 64, 68);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.65, 0.65),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true })
      );
      plane.position.set(s.x, s.h * 0.52, s.d / 2 + 0.01);
      g.add(plane);
    });
    return g;
  }

  _spawnConfetti() {
    this.confettiGroup.clear();
    this.confettiParticles = [];
    const colors = ["#d98a12", "#39c5bb", "#f39bb5", "#52b788", "#f7d046", "#e5484d"];
    const geo = new THREE.BoxGeometry(0.11, 0.02, 0.16);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.6 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set((Math.random() - 0.5) * 5.2, 2.2 + Math.random() * 2.5, (Math.random() - 0.5) * 3.0);
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.confettiGroup.add(m);
      this.confettiParticles.push({
        mesh: m,
        vy: 0.45 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 0.35,
        vr: (Math.random() - 0.5) * 3.2
      });
    }
  }

  _clearAvatars() {
    this.playerEntries.forEach((e) => {
      e.chibi.faceTex?.dispose();
    });
    this.avatarsGroup.clear();
    this.overlay.innerHTML = "";
    this.playerEntries = [];
  }

  update(payload) {
    if (this.disposed) return;
    const { mode = "table", players = [], celebrate = false } = payload || {};
    const modeChanged = this.mode !== mode;
    this.mode = mode;

    this.tableGroup.visible = mode === "table";
    this.podiumGroup.visible = mode === "podium";

    if (modeChanged) {
      this.targetYaw = 0;
      this.targetPitch = mode === "podium" ? 0.28 : 0.58;
      this.targetZoom = mode === "podium" ? 0.94 : 1.0;
    }

    if (mode === "podium" && celebrate) {
      if (this.confettiParticles.length === 0) this._spawnConfetti();
    } else if (mode !== "podium" || !celebrate) {
      this.confettiGroup.clear();
      this.confettiParticles = [];
    }

    // Rebuild avatars cleanly (player count is small, typically 2-12)
    this._clearAvatars();

    // Fixed 10-seat layout (5 per long side); empty backed chairs remain visible!
    const seatXs = [-2.72, -1.36, 0, 1.36, 2.72];
    const allSeats = [
      ...seatXs.map((sx) => ({ x: sx, z: -1.78, rotY: 0, isBack: true })),      // 0..4 back row
      ...seatXs.map((sx) => ({ x: sx, z: 1.78, rotY: Math.PI, isBack: false })) // 5..9 front row
    ];
    // Balanced center-first seating order so 2-4 players sit comfortably near center
    const fillOrder = [2, 7, 1, 6, 3, 8, 0, 5, 4, 9];
    const occupantBySeat = new Map();
    if (mode === "table") {
      players.slice(0, 10).forEach((p, idx) => {
        occupantBySeat.set(fillOrder[idx], { p, idx });
      });
      // Render all 10 backed chairs (empty seats stay neatly around the table)
      allSeats.forEach((seat, seatIdx) => {
        const occ = occupantBySeat.get(seatIdx);
        const isMe = !!(occ && occ.p.is_me);
        const chair = buildChairMesh(isMe);
        chair.position.set(seat.x, 0, seat.z);
        chair.rotation.y = seat.rotY;
        this.avatarsGroup.add(chair);
      });
    }

    players.forEach((p, idx) => {
      let x = 0, y = 0.68, z = 0, rotY = 0;
      let isWinner = false;
      const seated = mode === "table";

      if (mode === "podium") {
        // Expect players sorted by rank: [0]=#1, [1]=#2, [2]=#3
        if (idx > 2) return;
        const slots = [
          { x: 0, y: 1.46, z: 0 },
          { x: -1.65, y: 0.96, z: 0 },
          { x: 1.65, y: 0.64, z: 0 }
        ];
        x = slots[idx].x;
        y = slots[idx].y;
        z = slots[idx].z;
        rotY = 0;
        isWinner = idx === 0;
      } else {
        if (idx >= 10) return;
        const seat = allSeats[fillOrder[idx]];
        x = seat.x;
        z = seat.z;
        y = 0.68; // top of backed chair cushion
        rotY = seat.rotY;

        // Place a blank patterned 3D card on the table directly in front of this occupied seat
        const card = buildBlankCard(p.mood || "idle");
        card.position.set(x, 1.078, seat.isBack ? -0.68 : 0.68);
        card.rotation.y = rotY + ((idx % 3) - 1) * 0.04;
        this.avatarsGroup.add(card);
      }

      const chibi = buildChibiGroup(p.avatar_id || "cat", p.avatar_color || "", p.mood || "idle", !!p.is_me, isWinner, seated);
      chibi.root.position.set(x, y, z);
      chibi.root.rotation.y = rotY;
      this.avatarsGroup.add(chibi.root);

      const tag = document.createElement("div");
      tag.className = `scene3d-tag state-${p.mood || "idle"}${p.is_me ? " is-me" : ""}`;
      tag.innerHTML = `
        <div class="scene3d-bubble">${escHtml(p.bubble || "")}</div>
        <div class="scene3d-name">${p.is_host ? "👑 " : ""}${escHtml(p.name || "")}</div>
      `;
      this.overlay.appendChild(tag);

      this.playerEntries.push({
        chibi,
        tag,
        mood: p.mood || "idle",
        baseY: y,
        phase: idx * 1.17
      });
    });
  }

  _bindInput() {
    const el = this.renderer.domElement;
    const onDown = (e) => {
      this.dragging = true;
      this.lastX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      this.lastY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    };
    const onMove = (e) => {
      if (!this.dragging) return;
      const cx = e.clientX ?? e.touches?.[0]?.clientX ?? this.lastX;
      const cy = e.clientY ?? e.touches?.[0]?.clientY ?? this.lastY;
      const dx = cx - this.lastX;
      const dy = cy - this.lastY;
      this.lastX = cx;
      this.lastY = cy;
      this.targetYaw -= dx * 0.008;
      this.targetPitch = Math.max(0.18, Math.min(1.15, this.targetPitch + dy * 0.005));
    };
    const onUp = () => { this.dragging = false; };
    const onWheel = (e) => {
      e.preventDefault();
      this.targetZoom = Math.max(0.62, Math.min(1.65, this.targetZoom + e.deltaY * 0.0008));
    };

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    this._cleanupInput = () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }

  _handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || 720;
    const h = this.container.clientHeight || 340;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _animate() {
    if (this.disposed) return;
    this._raf = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // Smooth camera orbit damping
    this.yaw += (this.targetYaw - this.yaw) * 0.1;
    this.pitch += (this.targetPitch - this.pitch) * 0.1;
    this.zoom += (this.targetZoom - this.zoom) * 0.1;

    const baseDist = this.mode === "podium" ? 8.6 : 12.6;
    const dist = baseDist * this.zoom;
    const targetY = this.mode === "podium" ? 1.9 : 1.08;

    this.camera.position.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * dist,
      targetY + Math.sin(this.pitch) * dist,
      Math.cos(this.yaw) * Math.cos(this.pitch) * dist
    );
    this.camera.lookAt(0, targetY, 0);

    // Warm ambient candle & fireplace flicker (time-driven)
    if (this.candleLights) {
      this.candleLights[0].intensity = 2.3 + Math.sin(t * 7.3) * 0.22 + Math.sin(t * 13.1) * 0.1;
      this.candleLights[1].intensity = 2.3 + Math.sin(t * 6.7 + 1.4) * 0.22 + Math.sin(t * 11.7) * 0.1;
    }
    if (this.fireLight) {
      this.fireLight.intensity = 3.5 + Math.sin(t * 8.5) * 0.45 + Math.sin(t * 15.2) * 0.2;
    }

    // Time-driven ambient tabletop changes (unrelated to actual game state!)
    if (this.topCard) {
      const cycle = (t % 9.0) / 9.0;
      const slide = cycle > 0.65 ? Math.sin(((cycle - 0.65) / 0.35) * Math.PI) : 0;
      this.topCard.position.z = -0.006 + slide * 0.34;
      this.topCard.position.y = 1.203 + slide * 0.05;
      this.topCard.rotation.y = 0.135 + slide * 0.22;
    }
    if (this.rollingDie) {
      const dCycle = (t + 2.0) % 7.5;
      if (dCycle < 1.1) {
        const p = dCycle / 1.1;
        this.rollingDie.position.y = 1.155 + Math.sin(p * Math.PI) * 0.36;
        this.rollingDie.rotation.x = p * Math.PI * 2;
        this.rollingDie.rotation.z = p * Math.PI * 1.5;
      } else {
        this.rollingDie.position.y = 1.155;
      }
    }
    if (this.spinningCoin) {
      const cCycle = (t + 4.5) % 8.5;
      if (cCycle < 1.6) {
        const p = cCycle / 1.6;
        this.spinningCoin.position.y = 1.078 + Math.sin(p * Math.PI) * 0.28;
        this.spinningCoin.rotation.x = p * Math.PI * 4;
        this.spinningCoin.rotation.y = p * Math.PI * 6;
      } else {
        this.spinningCoin.position.y = 1.078;
        this.spinningCoin.rotation.x = 0;
      }
    }

    // Floating warm dust motes / embers
    if (this._moteList) {
      this._moteList.forEach(({ mesh, base }) => {
        mesh.position.y = 1.1 + ((base.y + t * base.speed) % 3.8);
        mesh.position.x = base.x + Math.sin(t * 0.7 + base.phase) * 0.25;
      });
    }

    // Stationary seated bartender gently breathing, turning head & wiping/lifting mug
    if (this.innkeeper) {
      this.innkeeper.rig.position.y = 0.72 + Math.sin(t * 1.9) * 0.015;
      if (this.innkeeper.headGroup) {
        this.innkeeper.headGroup.rotation.y = Math.sin(t * 0.55) * 0.35;
      }
      if (this.innkeeper.mug) {
        this.innkeeper.mug.position.y = 0.48 + Math.sin(t * 2.1) * 0.045;
      }
    }

    // Wandering medieval tavern patrons / animals with obstacle avoidance & anti-overlap separation
    if (this.npcs) {
      const poses = this.npcs.map((entry, nIdx) => {
        const segs = entry.segs;
        let u = (t + entry.offset) % entry.total;
        let seg = segs[0];
        for (let i = 0; i < segs.length; i++) {
          if (u >= segs[i].start && u < segs[i].start + segs[i].pauseT + segs[i].moveT) {
            seg = segs[i];
            break;
          }
        }
        const local = u - seg.start;
        if (local < seg.pauseT) {
          const safe = pushOutsideObstacles(seg.a.x, seg.a.z, 0.48);
          return {
            entry, nIdx, visible: !seg.a.hidden,
            x: safe.x, z: safe.z, walking: false, dirX: 0, dirZ: 1
          };
        }
        const p = (local - seg.pauseT) / Math.max(seg.moveT, 0.01);
        const rx = seg.a.x + (seg.b.x - seg.a.x) * p;
        const rz = seg.a.z + (seg.b.z - seg.a.z) * p;
        const visible = !(seg.a.hidden && p < 0.15) && !(seg.b.hidden && p > 0.85);
        const safe = visible ? pushOutsideObstacles(rx, rz, 0.48) : { x: rx, z: rz };
        return {
          entry, nIdx, visible,
          x: safe.x, z: safe.z, walking: true,
          dirX: seg.b.x - seg.a.x, dirZ: seg.b.z - seg.a.z
        };
      });

      // Pairwise NPC separation so moving patrons never overlap or clip through each other
      const minSep = 1.25;
      for (let i = 0; i < poses.length; i++) {
        if (!poses[i].visible) continue;
        for (let j = i + 1; j < poses.length; j++) {
          if (!poses[j].visible) continue;
          const dx = poses[j].x - poses[i].x;
          const dz = poses[j].z - poses[i].z;
          const d = Math.hypot(dx, dz);
          if (d < minSep) {
            const push = (minSep - d) * 0.5;
            const ux = d > 1e-4 ? dx / d : 1;
            const uz = d > 1e-4 ? dz / d : 0;
            const aSafe = pushOutsideObstacles(poses[i].x - ux * push, poses[i].z - uz * push, 0.48);
            const bSafe = pushOutsideObstacles(poses[j].x + ux * push, poses[j].z + uz * push, 0.48);
            poses[i].x = aSafe.x; poses[i].z = aSafe.z;
            poses[j].x = bSafe.x; poses[j].z = bSafe.z;
          }
        }
      }

      poses.forEach((pose) => {
        const { entry, nIdx, visible, x, z, walking, dirX, dirZ } = pose;
        entry.npc.root.visible = visible;
        entry.npc.root.position.set(x, 0, z);
        if (walking) {
          entry.npc.root.rotation.y = Math.atan2(dirX, dirZ);
          entry.npc.rig.position.y = Math.abs(Math.sin(t * 7.5 + nIdx)) * 0.07;
          entry.npc.rig.rotation.z = Math.sin(t * 7.5 + nIdx) * 0.05;
        } else {
          entry.npc.rig.position.y = Math.sin(t * 2.0 + nIdx) * 0.02;
          entry.npc.rig.rotation.z = 0;
        }
        if (entry.npc.tail) {
          entry.npc.tail.rotation.y = Math.sin(t * 6.0) * 0.4;
        }
      });
    }

    // Cutaway walls: automatically hide whichever wall is behind the camera so orbiting never gets blocked!
    if (this.backWallGroup) this.backWallGroup.visible = this.camera.position.z > -5.4;
    if (this.frontWallGroup) this.frontWallGroup.visible = this.camera.position.z < 7.2;
    if (this.leftWallGroup) this.leftWallGroup.visible = this.camera.position.x > -7.2;
    if (this.rightWallGroup) this.rightWallGroup.visible = this.camera.position.x < 7.2;

    // Animate chibi moods
    this.playerEntries.forEach((entry) => {
      const { chibi, mood, phase } = entry;
      const rig = chibi.rig;
      rig.position.y = 0;
      rig.rotation.set(0, 0, 0);
      rig.scale.set(1, 1, 1);

      if (mood === "excited") {
        const jump = Math.abs(Math.sin(t * 5.2 + phase));
        rig.position.y = jump * 0.34;
        const squash = 1 + (jump - 0.5) * 0.1;
        rig.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      } else if (mood === "ready") {
        rig.position.y = Math.abs(Math.sin(t * 2.8 + phase)) * 0.12;
      } else if (mood === "thinking") {
        rig.rotation.z = Math.sin(t * 1.9 + phase) * 0.12;
        rig.position.y = Math.sin(t * 1.9 + phase) * 0.03;
      } else if (mood === "nervous") {
        rig.position.x = Math.sin(t * 24 + phase) * 0.025;
      } else if (mood === "shocked") {
        rig.position.x = Math.sin(t * 32 + phase) * 0.04;
        rig.rotation.x = -0.14;
      } else if (mood === "sad") {
        rig.rotation.x = 0.2;
        rig.position.y = -0.04;
      } else {
        rig.position.y = Math.sin(t * 1.8 + phase) * 0.03;
      }

      if (chibi.crown) {
        chibi.crown.rotation.y = t * 1.1;
        chibi.crown.position.y = 0.62 + Math.sin(t * 3) * 0.03;
      }
    });

    // Confetti fall
    if (this.confettiParticles.length > 0) {
      this.confettiParticles.forEach((cp) => {
        cp.mesh.position.y -= cp.vy * dt;
        cp.mesh.position.x += Math.sin(t * 2 + cp.vr) * cp.vx * dt;
        cp.mesh.rotation.x += cp.vr * dt;
        cp.mesh.rotation.z += cp.vr * 0.8 * dt;
        if (cp.mesh.position.y < 0.05) cp.mesh.position.y = 4.2 + Math.random();
      });
    }

    this.renderer.render(this.scene, this.camera);

    // Project 3D head-top points to crisp HTML overlay with screen-space decluttering
    const w = this.container.clientWidth || 720;
    const h = this.container.clientHeight || 340;
    const visibleTags = [];
    this.playerEntries.forEach((entry) => {
      entry.chibi.root.getWorldPosition(this._projVec);
      this._projVec.y += entry.chibi.crown ? 1.72 : 1.48;
      this._projVec.project(this.camera);
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h;
      const visible = this._projVec.z < 1 && sx > -40 && sx < w + 40 && sy > -30 && sy < h + 40;
      if (!visible) {
        entry.tag.style.display = "none";
        return;
      }
      entry.tag.style.display = "flex";
      const tw = entry.tag.offsetWidth || 86;
      const th = entry.tag.offsetHeight || 36;
      visibleTags.push({
        entry,
        x: sx,
        y: sy,
        w: tw,
        h: th,
        z: this._projVec.z
      });
    });

    // Push overlapping tags apart vertically (with gentle viewport clamping) so players across the table never pile up
    if (visibleTags.length > 1) {
      visibleTags.sort((a, b) => b.y - a.y);
      const padX = 6;
      const padY = 4;
      for (let iter = 0; iter < 6; iter++) {
        for (let i = 0; i < visibleTags.length; i++) {
          const a = visibleTags[i];
          for (let j = i + 1; j < visibleTags.length; j++) {
            const b = visibleTags[j];
            const overlapX = (a.w + b.w) * 0.5 + padX - Math.abs(a.x - b.x);
            if (overlapX <= 0) continue;
            // Anchor is bottom-center of each tag: a covers [a.y - a.h, a.y], b covers [b.y - b.h, b.y]
            const topA = a.y - a.h;
            const overlapY = b.y + padY - topA;
            if (overlapY > 0 && b.y <= a.y + padY) {
              // Lift the higher/rear tag cleanly above the lower tag
              b.y -= overlapY;
            }
          }
        }
      }
    }

    visibleTags.forEach((item) => {
      const halfW = item.w * 0.5;
      const cx = Math.max(halfW + 6, Math.min(w - halfW - 6, item.x));
      const cy = Math.max(item.h + 6, Math.min(h - 6, item.y));
      item.entry.tag.style.zIndex = String(Math.max(1, Math.round((1 - item.z) * 1000)));
      item.entry.tag.style.transform = `translate(-50%, -100%) translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this._cleanupInput?.();
    this._clearAvatars();
    this.renderer.dispose();
  }
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function checkWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

let activeCtrl = null;

window.ItoScene3D = {
  isSupported() {
    return checkWebGL();
  },
  mount(container) {
    if (!container || !checkWebGL()) return false;
    try {
      if (activeCtrl && activeCtrl.container === container) return true;
      if (activeCtrl) activeCtrl.dispose();
      activeCtrl = new ItoScene3DController(container);
      return true;
    } catch (e) {
      console.warn("ItoScene3D init failed, falling back to 2D:", e);
      activeCtrl = null;
      return false;
    }
  },
  update(payload) {
    if (activeCtrl) activeCtrl.update(payload);
  },
  dispose() {
    if (activeCtrl) {
      activeCtrl.dispose();
      activeCtrl = null;
    }
  }
};
