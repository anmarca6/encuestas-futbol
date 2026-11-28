import qrcode from 'qrcode-generator';
import {
  BACKGROUNDS,
  BODY_FONT,
  HEAD_FONT,
  IMAGE_HEIGHT,
  IMAGE_SCALE,
  IMAGE_WIDTH,
  RED,
  RED_LIGHT,
  fitFont,
  roundRect,
  setSpacing,
  wrap,
  type Ctx,
} from '@/lib/image-generator';

// Diploma de cada usuario: su posicion en la clasificacion de la comunidad tras la ultima jornada, con un boton "Participa" y un QR que llevan a la app.
// Se dibuja en el navegador, con marco dorado, corona de laurel y el logo de la comunidad.
export interface DiplomaData {
  nickname: string;
  position: number;
  total: number;
  points: number;
  // Puntos de la ultima jornada (null si no pronostico).
  matchdayPoints: number | null;
  // Puestos que ha subido (+) o bajado (-) en esa jornada; null si debuta en ella.
  movement: number | null;
  predictions: number;
  // "Tras la jornada 12", "Tras la Copa del Rey"...
  edition: string;
  communityName: string;
  // Direccion que se muestra y codifica el QR.
  url: string;
  displayUrl: string;
}

export interface DiplomaAssets {
  background: HTMLImageElement | null;
  avatar: HTMLImageElement | null;
  // Logo de la comunidad, en el medallon de arriba.
  logo: HTMLImageElement | null;
}

export const ordinal = (position: number) => `${position}.º`;

// Foto de perfil: si no se puede dibujar sin ensuciar el lienzo (otro dominio sin permiso), se usan las iniciales.
export function loadAvatar(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new window.Image();
    if (!src.startsWith('data:')) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const cell = size / count;
  ctx.fillStyle = '#071527';
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (qr.isDark(row, column)) ctx.fillRect(x + column * cell, y + row * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
}

// Metales del diploma: oro para todos y para el lider; plata y bronce para el 2.º y el 3.º.
const METALS = {
  gold: ['#fff3c4', '#f2c14e', '#a9721a'],
  silver: ['#ffffff', '#cfd9e8', '#7d8ca6'],
  bronze: ['#ffe0c2', '#d98f52', '#8a4a1f'],
};
type Metal = readonly string[];

function metalGradient(ctx: Ctx, metal: Metal, top: number, bottom: number) {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, metal[0]);
  gradient.addColorStop(0.5, metal[1]);
  gradient.addColorStop(1, metal[2]);
  return gradient;
}

function star(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const r = point % 2 === 0 ? radius : radius * 0.44;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
}

// Marco de diploma: doble filete dorado con un rombo en cada esquina.
function drawFrame(ctx: Ctx, w: number, h: number) {
  const gold = ctx.createLinearGradient(0, 0, w, h);
  [METALS.gold[0], METALS.gold[1], METALS.gold[2], METALS.gold[1], METALS.gold[0]].forEach((color, index) => gold.addColorStop(index / 4, color));
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  roundRect(ctx, 22, 22, w - 44, h - 44, 26);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  roundRect(ctx, 34, 34, w - 68, h - 68, 18);
  ctx.stroke();
  ctx.fillStyle = gold;
  for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = RED;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

// Corona de laurel: dos ramas simetricas que suben desde abajo.
function drawLaurel(ctx: Ctx, cx: number, cy: number, radius: number, metal: Metal) {
  const leaf = (x: number, y: number, rotation: number, length: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.moveTo(-length / 2, 0);
    ctx.quadraticCurveTo(0, -length * 0.34, length / 2, 0);
    ctx.quadraticCurveTo(0, length * 0.34, -length / 2, 0);
    ctx.fill();
    ctx.restore();
  };
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side, 1);
    ctx.fillStyle = metalGradient(ctx, metal, -radius, radius);
    ctx.strokeStyle = metal[1];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, (100 * Math.PI) / 180, (236 * Math.PI) / 180);
    ctx.stroke();
    for (let index = 0; index < 10; index += 1) {
      const angle = ((106 + index * 14) * Math.PI) / 180;
      const length = 54 - index * 2.4;
      const tangent = angle + Math.PI / 2;
      leaf(Math.cos(angle) * (radius + 17), Math.sin(angle) * (radius + 17), tangent - 0.62, length);
      leaf(Math.cos(angle + 0.1) * (radius - 15), Math.sin(angle + 0.1) * (radius - 15), tangent + 0.62, length * 0.82);
    }
    const tip = (246 * Math.PI) / 180;
    leaf(Math.cos(tip) * radius, Math.sin(tip) * radius, tip + Math.PI / 2, 34);
    ctx.restore();
  }
}

// Cinta con los extremos en pico para la edicion.
function drawRibbon(ctx: Ctx, cx: number, y: number, text: string) {
  ctx.font = `900 32px ${HEAD_FONT}`;
  setSpacing(ctx, 4);
  const half = ctx.measureText(text).width / 2 + 40;
  const h = 52;
  ctx.fillStyle = '#7d1230';
  for (const side of [-1, 1]) {
    const edge = cx + side * (half - 6);
    ctx.beginPath();
    ctx.moveTo(edge, y + 12);
    ctx.lineTo(edge + side * 62, y + 12);
    ctx.lineTo(edge + side * 42, y + 12 + h / 2);
    ctx.lineTo(edge + side * 62, y + 12 + h);
    ctx.lineTo(edge, y + 12 + h);
    ctx.closePath();
    ctx.fill();
  }
  const fill = ctx.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, '#e8305a');
  fill.addColorStop(1, '#a91d43');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  ctx.fillRect(cx - half, y, half * 2, h);
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx + 2, y + 38);
  setSpacing(ctx, 0);
}

export function renderDiploma(canvas: HTMLCanvasElement, data: DiplomaData, assets: DiplomaAssets) {
  canvas.width = IMAGE_WIDTH * IMAGE_SCALE;
  canvas.height = IMAGE_HEIGHT * IMAGE_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(IMAGE_SCALE, 0, 0, IMAGE_SCALE, 0, 0);
  const W = IMAGE_WIDTH;
  const H = IMAGE_HEIGHT;
  const mid = W / 2;
  const metal: Metal = data.position === 2 ? METALS.silver : data.position === 3 ? METALS.bronze : METALS.gold;
  const gold: Metal = METALS.gold;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Fondo: estadio de noche muy oscurecido, franjas azulgranas en diagonal y rayos de luz tras el puesto.
  ctx.fillStyle = '#060c1c';
  ctx.fillRect(0, 0, W, H);
  if (assets.background) {
    const image = assets.background;
    const scale = H / image.naturalHeight;
    const width = image.naturalWidth * scale;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.drawImage(image, -(width - W) * 0.6, 0, width, H);
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(8,14,36,.82)');
  shade.addColorStop(0.5, 'rgba(8,16,40,.72)');
  shade.addColorStop(1, 'rgba(4,8,20,.9)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(mid, H / 2);
  ctx.rotate(-Math.PI / 5);
  for (let index = -9; index <= 9; index += 1) {
    ctx.fillStyle = index % 2 === 0 ? 'rgba(169,29,67,.13)' : 'rgba(28,108,214,.10)';
    ctx.fillRect(index * 110, -1200, 55, 2400);
  }
  ctx.restore();
  const laurelY = 700;
  ctx.save();
  ctx.translate(mid, laurelY);
  for (let ray = 0; ray < 24; ray += 1) {
    ctx.rotate((Math.PI * 2) / 24);
    const light = ctx.createLinearGradient(0, 0, 430, 0);
    light.addColorStop(0, 'rgba(242,193,78,.16)');
    light.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(430, -26);
    ctx.lineTo(430, 26);
    ctx.fill();
  }
  ctx.restore();
  const halo = ctx.createRadialGradient(mid, laurelY, 0, mid, laurelY, 340);
  halo.addColorStop(0, 'rgba(28,80,170,.55)');
  halo.addColorStop(1, 'rgba(28,80,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, laurelY - 340, W, 680);
  drawFrame(ctx, W, H);

  // Medallon con el logo de la comunidad.
  const logoY = 142;
  const logoR = 82;
  ctx.save();
  ctx.shadowColor = 'rgba(242,193,78,.55)';
  ctx.shadowBlur = 36;
  ctx.beginPath();
  ctx.arc(mid, logoY, logoR + 11, 0, Math.PI * 2);
  ctx.fillStyle = metalGradient(ctx, gold, logoY - logoR, logoY + logoR);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mid, logoY, logoR + 4, 0, Math.PI * 2);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(mid, logoY, logoR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#071527';
  ctx.fillRect(mid - logoR, logoY - logoR, logoR * 2, logoR * 2);
  if (assets.logo) ctx.drawImage(assets.logo, mid - logoR, logoY - logoR, logoR * 2, logoR * 2);
  ctx.restore();
  ctx.fillStyle = metalGradient(ctx, gold, logoY - 20, logoY + 20);
  for (const side of [-1, 1]) {
    star(ctx, mid + side * 150, logoY, 20);
    star(ctx, mid + side * 205, logoY, 13);
    star(ctx, mid + side * 247, logoY, 8);
  }

  // Titulo
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = metalGradient(ctx, gold, 250, 335);
  setSpacing(ctx, 3);
  fitFont(ctx, 'DIPLOMA GRANOTA', 900, 108, HEAD_FONT, 900, 60);
  ctx.fillText('DIPLOMA GRANOTA', mid, 336);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#dbe6f8';
  ctx.font = `800 23px ${HEAD_FONT}`;
  setSpacing(ctx, 6);
  const kicker = `LA PORRA DE ${data.communityName.toUpperCase()} · LALIGA 2026/27`;
  ctx.fillText(kicker, mid, 374, 920);
  setSpacing(ctx, 0);
  drawRibbon(ctx, mid, 394, data.edition.toUpperCase());

  // "Otorgado a": foto y nombre, centrados como un bloque.
  ctx.textAlign = 'left';
  const avatarSize = 78;
  const name = `@${data.nickname}`;
  fitFont(ctx, name, 900, 66, HEAD_FONT, 760, 34);
  const nameWidth = ctx.measureText(name).width;
  const startX = mid - (avatarSize + 22 + nameWidth) / 2;
  const rowY = 482;
  ctx.fillStyle = '#fff';
  ctx.fillText(name, startX + avatarSize + 22, rowY + 62);
  ctx.save();
  ctx.beginPath();
  ctx.arc(startX + avatarSize / 2, rowY + avatarSize / 2, avatarSize / 2 + 4, 0, Math.PI * 2);
  ctx.fillStyle = metalGradient(ctx, metal, rowY, rowY + avatarSize);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(startX + avatarSize / 2, rowY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
  ctx.clip();
  if (assets.avatar) {
    const side = Math.min(assets.avatar.naturalWidth, assets.avatar.naturalHeight);
    ctx.drawImage(assets.avatar, (assets.avatar.naturalWidth - side) / 2, (assets.avatar.naturalHeight - side) / 2, side, side, startX, rowY, avatarSize, avatarSize);
  } else {
    ctx.fillStyle = '#fde4ea';
    ctx.fillRect(startX, rowY, avatarSize, avatarSize);
    ctx.fillStyle = RED;
    ctx.font = `900 40px ${HEAD_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(data.nickname.slice(0, 2).toUpperCase(), startX + avatarSize / 2, rowY + 53);
  }
  ctx.restore();

  // Puesto dentro de la corona de laurel; el lider lleva ademas una corona.
  drawLaurel(ctx, mid, laurelY, 142, metal);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = metalGradient(ctx, metal, laurelY - 100, laurelY + 50);
  const position = ordinal(data.position);
  fitFont(ctx, position, 900, 190, HEAD_FONT, 225, 80);
  ctx.fillText(position, mid, laurelY + 42);
  ctx.fillStyle = '#fff';
  fitFont(ctx, `DE ${data.total}`, 900, 56, HEAD_FONT, 210, 30);
  ctx.fillText(`DE ${data.total}`, mid, laurelY + 102);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  if (data.position === 1) {
    // Entre el nombre y la cifra, sin tapar ninguno.
    ctx.fillStyle = metalGradient(ctx, gold, laurelY - 140, laurelY - 104);
    ctx.beginPath();
    ctx.moveTo(mid - 32, laurelY - 104);
    ctx.lineTo(mid - 39, laurelY - 132);
    ctx.lineTo(mid - 16, laurelY - 120);
    ctx.lineTo(mid, laurelY - 140);
    ctx.lineTo(mid + 16, laurelY - 120);
    ctx.lineTo(mid + 39, laurelY - 132);
    ctx.lineTo(mid + 32, laurelY - 104);
    ctx.closePath();
    ctx.fill();
  }

  const ahead = data.total > 1 ? Math.round(((data.total - data.position) / (data.total - 1)) * 100) : 0;
  ctx.fillStyle = '#eef3fc';
  ctx.font = `700 28px ${BODY_FONT}`;
  ctx.fillText(data.position === 1 ? '¡Líder de la comunidad! ¿Quién me tose?' : `Por delante del ${ahead} % de la comunidad`, mid, 898, 940);

  // Tarjetas
  const movement = data.movement;
  const cards: Array<{ value: string; text: string }> = [
    { value: String(data.points), text: data.points === 1 ? 'punto en total' : 'puntos en total' },
    {
      value: data.matchdayPoints === null ? '—' : `+${data.matchdayPoints}`,
      text: data.matchdayPoints === null ? 'sin pronóstico en la última' : 'puntos en la última jornada',
    },
    movement === null
      ? { value: 'NUEVO', text: 'en la clasificación' }
      : movement > 0
        ? { value: `▲ ${movement}`, text: movement === 1 ? 'puesto escalado' : 'puestos escalados' }
        : movement < 0
          ? { value: `▼ ${Math.abs(movement)}`, text: Math.abs(movement) === 1 ? 'puesto perdido' : 'puestos perdidos' }
          : { value: '=', text: 'mantengo el puesto' },
  ];
  const gap = 18;
  const cw = (W - 160 - gap * 2) / 3;
  cards.forEach((card, index) => {
    const x = 80 + index * (cw + gap);
    const y = 924;
    const fill = ctx.createLinearGradient(0, y, 0, y + 108);
    fill.addColorStop(0, 'rgba(22,44,92,.92)');
    fill.addColorStop(1, 'rgba(8,18,42,.95)');
    roundRect(ctx, x, y, cw, 108, 20);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = index === 0 ? metalGradient(ctx, gold, y + 12, y + 70) : '#fff';
    fitFont(ctx, card.value, 900, 62, HEAD_FONT, cw - 30, 30);
    ctx.fillText(card.value, x + cw / 2, y + 66);
    ctx.fillStyle = '#b6c6e0';
    ctx.font = `700 17px ${BODY_FONT}`;
    ctx.fillText(card.text, x + cw / 2, y + 93, cw - 20);
  });

  // Llamada a la accion: boton PARTICIPA y QR.
  const bx = 80;
  const bw = 640;
  ctx.fillStyle = '#fff';
  ctx.font = `900 44px ${HEAD_FONT}`;
  ctx.fillText('¿TE ATREVES A SUPERARME?', bx + bw / 2, 1094);
  const by = 1114;
  const bh = 128;
  ctx.save();
  ctx.shadowColor = 'rgba(255,90,122,.7)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 8;
  const button = ctx.createLinearGradient(0, by, 0, by + bh);
  button.addColorStop(0, RED_LIGHT);
  button.addColorStop(1, '#a91d43');
  roundRect(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = button;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = metalGradient(ctx, gold, by, by + bh);
  ctx.lineWidth = 4;
  roundRect(ctx, bx, by, bw, bh, bh / 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 94px ${HEAD_FONT}`;
  setSpacing(ctx, 7);
  ctx.fillText('PARTICIPA', bx + bw / 2 + 4, by + 96);
  setSpacing(ctx, 0);
  ctx.fillStyle = '#e4ecf9';
  ctx.font = `700 23px ${BODY_FONT}`;
  ctx.fillText(data.displayUrl, bx + bw / 2, 1282, bw);

  const qrSize = 168;
  const qx = W - 80 - qrSize - 14;
  const qy = 1076;
  roundRect(ctx, qx - 14, qy - 14, qrSize + 28, qrSize + 28, 22);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = metalGradient(ctx, gold, qy, qy + qrSize);
  ctx.lineWidth = 4;
  ctx.stroke();
  drawQr(ctx, data.url, qx, qy, qrSize);
  ctx.fillStyle = metalGradient(ctx, gold, 1262, 1284);
  ctx.font = `900 22px ${HEAD_FONT}`;
  setSpacing(ctx, 3);
  ctx.fillText('ESCANEA Y JUEGA', qx + qrSize / 2, 1284);
  setSpacing(ctx, 0);

  // Pie: credito de la foto de fondo (licencia CC BY-SA).
  if (assets.background) {
    ctx.fillStyle = '#7f93b8';
    ctx.font = `500 12px ${BODY_FONT}`;
    ctx.fillText(BACKGROUNDS.nocturna.credit, mid, H - 46);
  }
  ctx.textAlign = 'left';
}
