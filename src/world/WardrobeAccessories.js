import { hairColors } from "./CustomWardrobe";

// Dimensions in original 96-pixel body units. Children have larger heads
// relative to their torsos. Eye and collar positions come from the idle art.
const profiles = {
  masyn: [17, 28, 45, 65],
  "mi-shell": [18, 24, 43, 55],
  ezra: [22, 29, 44, 65],
  fallyn: [18, 25, 42, 56],
  fitzgerald: [20, 33, 47, 65],
};
const dark = 0x231f2a,
  gold = 0xe8b657,
  glint = 0xffefad;
const natural = {
  masyn: 0x804324,
  "mi-shell": 0x353033,
  ezra: 0x925526,
  fallyn: 0xa45320,
  fitzgerald: 0xa75c23,
};

export function paintAccessories(
  pixels,
  sheet,
  look,
  head,
  torso,
  frame,
  direction,
  owner,
) {
  if (
    look.hat === "original" &&
    look.hair === "original" &&
    look.accessory === "none"
  )
    return;
  const [width, eyes, collar, hip] = profiles[owner] || profiles.masyn;
  const scale = sheet.bodyHeight / 96;
  const rear = [3, 4, 5].includes(direction),
    profile = [2, 6].includes(direction);
  const sign = (frame.flip ? -1 : 1) * (direction > 4 ? -1 : 1);
  const facing = direction === 0 || direction === 4 ? 0 : profile ? 1 : 0.55;
  const phase =
    (frame.column * 2 * Math.PI) / (sheet.cycleFrames || sheet.columns || 1);
  const moving =
    frame.column !== sheet.idleFrame &&
    ["walk", "run", "bike"].includes(sheet.action);
  const swing = moving
    ? Math.round((sheet.action === "run" ? 3 : 2) * Math.sin(phase * 2))
    : 0;
  const drift = moving ? Math.round(2 * Math.sin(phase)) : 0;
  let origin = head.x;
  // Tint one layer at a time. Map the small palette once per frame so
  // hand-drawn seams, outlines and metallic highlights stay legible.
  let tint,
    shades = new Map();
  function dyed(color) {
    if (tint == null || color === dark || color === glint) return color;
    if (shades.has(color)) return shades.get(color);
    const light =
      ((color >> 16) * 0.3 +
        ((color >> 8) & 255) * 0.55 +
        (color & 255) * 0.15) /
      145;
    const channel = (shift) =>
      Math.round(
        Math.min(
          255,
          ((tint >> shift) & 255) * Math.min(1, light) +
            Math.max(0, light - 1) * 140,
        ),
      );
    const result = (channel(16) << 16) | (channel(8) << 8) | channel(0);
    shades.set(color, result);
    return result;
  }
  function dot(x, y, color) {
    const px = Math.round(origin + sign * x * scale),
      py = Math.round(head.y + y * scale);
    if (px < 0 || py < 0 || px >= sheet.cw || py >= sheet.ch) return;
    const i = (py * sheet.cw + px) * 4;
    color = dyed(color);
    pixels[i] = color >> 16;
    pixels[i + 1] = (color >> 8) & 255;
    pixels[i + 2] = color & 255;
    pixels[i + 3] = 255;
  }
  function box(x, y, w, h, color) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) dot(x + i, y + j, color);
  }
  function line(x, y, x2, y2, color) {
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y))),
    );
    for (let i = 0; i <= n; i++)
      dot(x + ((x2 - x) * i) / n, y + ((y2 - y) * i) / n, color);
  }
  function oval(x, y, rx, ry, color, edge = dark) {
    for (let v = -ry; v <= ry; v++) {
      const span = Math.round(
        rx * Math.sqrt(Math.max(0, 1 - (v / (ry + 0.35)) ** 2)),
      );
      if (color !== null) box(x - span, y + v, 2 * span + 1, 1, color);
      if (Math.abs(v) === ry) box(x - span, y + v, 2 * span + 1, 1, edge);
      else {
        dot(x - span, y + v, edge);
        dot(x + span, y + v, edge);
      }
    }
  }
  function jewel(x, y) {
    oval(x, y, 3, 3, 0x168081, 0x633f2a);
    box(x - 1, y - 1, 3, 2, 0x52ddc8);
    dot(x - 1, y - 1, 0xffffff);
  }
  function bow(x, y) {
    for (const side of [-1, 1]) {
      oval(x + side * 5, y, 5, 4, 0xad435c, 0x692039);
      line(x + side * 3, y - 1, x + side * 7, y - 2, 0xf69a96);
      line(x + side * 3, y + 1, x + side * 7, y + 1, 0x7b2941);
    }
    oval(x, y, 2, 3, 0xde7181, 0x76233f);
    dot(x - 1, y - 1, 0xffc1ad);
  }
  const hair = hairColors[look.hairColor]?.color;
  const color = hair ? parseInt(hair.slice(1), 16) : natural[owner];
  const w = width;
  if (look.hair === "halfUp" || look.hair === "twinBuns") {
    const single = look.hair === "halfUp";
    for (const x of single ? [-Math.round(facing * 12)] : [-12, 12]) {
      oval(x, 0, single ? 9 : 7, 7, color);
      line(x - 4, -3, x, -5, 0xce9566);
      line(x - 5, -1, x - 2, -3, 0xce9566);
      box(x - 4, 4, 9, 2, 0x6d3941);
    }
  } else if (look.hair === "spiky" || look.hair === "swept") {
    const swept = look.hair === "swept";
    for (let x = -w + 2; x < w - 1; x++) {
      const y = Math.round(
        (x * x) / (w * 2) -
          (swept ? 5 + x * 0.24 : 8 - Math.abs(((x + w) % 8) - 4) * 1.8),
      );
      line(x, y, x, 10, color);
      dot(x, y, dark);
      if (x % 6 === 0) line(x, y + 1, x, Math.min(y + 4, 9), 0xbc7c4d);
    }
  }
  tint = look.hatColor ? parseInt(look.hatColor.slice(1), 16) : null;
  switch (look.hat) {
    case "trainer":
    case "scout": {
      const scout = look.hat === "scout";
      const main = scout ? 0x427957 : 0xb63440,
        shade = scout ? 0x244d3c : 0x732537;
      oval(0, 6, w + 1, 12, main);
      for (let v = -4; v < 12; v++) {
        const x = Math.round((v + 4) * 0.24);
        dot(x, v, shade);
        dot(x - 1, v, scout ? 0x74a665 : 0xe5715a);
      }
      oval(0, -6, 3, 1, shade);
      if (!rear) {
        const visor = Math.round(facing * 11);
        oval(visor, 13, w - 3, 4, shade);
        line(visor - w + 7, 12, visor + w - 7, 12, main);
        const badge = Math.round(facing * (w - 5));
        oval(badge, 6, 4, 4, scout ? gold : 0xf0e5d5, shade);
        line(badge - 1, 7, badge + 1, 4, main);
      } else box(-5, 11, 11, 3, shade);
      break;
    }
    case "beanie": {
      oval(0, 5, w + 1, 13, 0x475372);
      for (let x = -w + 4; x < w - 2; x += 4) {
        const edge = Math.round(-6 + (x * x) / (w * 1.6));
        line(x, edge, x, 9, 0x687b99);
        line(x + 1, edge + 1, x + 1, 9, 0x344059);
      }
      oval(0, 11, w + 2, 5, 0x8499b6);
      box(-w, 10, w * 2, 3, 0x90a5bf);
      for (let x = -w + 2; x <= w - 2; x += 3) box(x, 9, 1, 5, 0x536687);
      box(w - 10, 9, 6, 5, 0x74412c);
      box(w - 9, 10, 4, 3, 0xd4a36d);
      break;
    }
    case "band":
      box(-w, 9, w * 2 + 1, 7, dark);
      box(-w, 10, w * 2 + 1, 4, 0x345898);
      box(-w, 10, w * 2, 1, 0x6e97c5);
      if (!rear) oval(Math.round(facing * 13), 12, 4, 3, gold);
      break;
    case "crown":
      for (let x = -w + 1; x < w; x++) {
        const top = Math.round(
          -7 + Math.min(Math.abs(x), w - 1 - Math.abs(x)) * 1.35,
        );
        line(x, top, x, 9, x < 0 ? 0xf2bf56 : 0xc88a3b);
        dot(x, top, 0x653e26);
        dot(x, top + 1, glint);
      }
      box(-w, 8, 2 * w, 3, 0x734635);
      box(-w, 8, 2 * w, 1, glint);
      for (const x of [-w + 4, w - 4]) oval(x, 6, 2, 2, 0xc73b49, 0x753229);
      jewel(Math.round(facing * 7), 5);
      break;
    case "wizard":
      for (let v = -19; v < 8; v++) {
        const reach = Math.round((v + 20) * 0.68);
        const off = Math.round(-9 * ((v - 8) / 27) ** 2);
        box(off - reach, v, reach * 2 + 1, 1, 0x403d69);
        box(off - reach, v, Math.ceil(reach * 0.64), 1, 0x595887);
        dot(off - reach, v, dark);
        dot(off + reach, v, dark);
      }
      oval(0, 9, w + 6, 4, 0x373158);
      box(-w + 3, 4, 2 * w - 5, 3, 0x996138);
      box(-w + 3, 4, 2 * w - 5, 1, gold);
      box(1, -7, 1, 5, glint);
      box(-1, -5, 5, 1, glint);
      jewel(5, 5);
      break;
    case "bucket":
      oval(0, 3, w, 8, 0xc9ac7a);
      box(-w, 3, w * 2, 7, 0xc9ac7a);
      box(-w, 6, w * 2, 4, 0x816240);
      oval(0, 12, w + 5, 4, 0xe6c997, 0x68492e);
      for (let x = -w; x < w; x += 3) dot(x, 12, 0x9e754c);
      break;
    default:
      break;
  }
  tint = null;
  if (look.hair === "clip") {
    line(-w + 2, 14, -w + 8, 17, dark);
    line(-w + 2, 13, -w + 8, 16, gold);
    line(-w + 3, 12, -w + 7, 14, glint);
  }
  if (look.hair === "ribbon") bow(-w + 5, 12);
  shades.clear();
  tint = look.accessoryColor
    ? parseInt(look.accessoryColor.slice(1), 16)
    : null;
  if (!rear && look.accessory === "glasses" && owner !== "mi-shell") {
    const eyeX = Math.round(facing * (w - 3));
    const eyeY = eyes - (profile ? 2 : 0);
    const span = owner === "fitzgerald" ? 8 : 6;
    line(-w + 2, eyeY - 2, eyeX - span, eyeY - 2, 0x442630);
    if (!profile) box(eyeX - 3, eyeY - 1, 7, 1, dark);
    for (const x of profile ? [eyeX] : [eyeX - span, eyeX + span]) {
      oval(x, eyeY, profile ? 4 : 6, 6, null);
      line(x - 3, eyeY - 4, x - 1, eyeY - 5, 0xc6edee);
    }
  }
  origin = torso;
  // Hair falls in front of anything fastened at the collar in rear views.
  const longHair = ["mi-shell", "ezra", "fallyn"].includes(owner);
  const lean =
    sheet.action === "run"
      ? owner === "masyn"
        ? 5
        : owner === "fallyn"
          ? 4
          : 2
      : 0;
  const neck = collar - lean - (rear ? 6 : profile ? 3 : 0);
  if (look.accessory === "scarf" || look.accessory === "sash") {
    const scarf = look.accessory === "scarf";
    const y = scarf ? neck : hip - 3;
    const half = profile ? 9 : scarf ? 12 : 11;
    const side = facing > 0 ? -1 : 1;
    const start = side * (half - 2);
    const trail = scarf && facing > 0 && moving;
    const reach = side * (trail ? 16 + drift : 6 + drift);
    const drop = trail ? 6 + swing : 11 + swing;
    for (let j = 0; j <= 12; j++) {
      const x = start + Math.round((reach * j) / 12);
      const v =
        y +
        Math.round(
          (drop * j) / 12 +
            (trail ? Math.sin((j * Math.PI) / 6) * swing * 0.55 : 0),
        );
      const tint = j === 10 ? 0xf2c36a : j === 12 ? dark : 0x385fa0;
      if (trail) {
        box(x, v, 2, 6, tint);
        dot(x, v, dark);
        dot(x, v + 5, dark);
      } else {
        box(x - 3, v, 6, 2, tint);
        dot(x - 3, v, dark);
        dot(x + 2, v, dark);
      }
    }
    if (scarf && longHair && rear) return;
    for (let x = -half; x <= half; x++) {
      const fold = y - Math.round((x / half) ** 2 * (scarf ? 4 : 1));
      box(x, fold, 1, 6, dark);
      box(x, fold + 1, 1, 4, 0x244479);
      box(x, fold + 1, 1, 2, 0x4975ac);
      if (x < 1) dot(x, fold + 1, 0x80abcd);
    }
    oval(start, y, 3, 3, 0x31558a);
    dot(start - 1, y - 1, 0xa6cade);
  } else if (look.accessory === "satchel") {
    const end = -13 + drift;
    for (let i = -2; i <= 2; i++)
      line(
        10 + i,
        neck,
        end + i,
        hip,
        Math.abs(i) === 2 ? dark : i === 1 ? 0xd99f67 : 0x81492c,
      );
    box(end - 7, hip - 5, 16, 15, dark);
    box(end - 6, hip - 4, 14, 13, 0x865234);
    box(end - 6, hip - 4, 14, 6, 0xb47743);
    box(end - 5, hip - 3, 12, 1, 0xeab57d);
    box(end - 1, hip, 4, 5, dark);
    box(end, hip + 1, 2, 3, gold);
  } else if (!rear && !profile) {
    if (look.accessory === "ribbon") bow(Math.round(facing * 9), neck + 3);
    if (look.accessory === "pendant") {
      line(-8, neck, drift, neck + 9, gold);
      line(8, neck, drift, neck + 9, gold);
      jewel(drift, neck + 10);
    }
    if (look.accessory === "pin" || look.accessory === "badge") {
      const x = -11 + Math.round(facing * 8);
      oval(x, neck + 6, 4, 4, gold, 0x703f23);
      oval(
        x,
        neck + 6,
        2,
        2,
        look.accessory === "pin" ? 0xffdd73 : 0x438399,
        0x946431,
      );
      dot(x - 2, neck + 4, glint);
    }
  }
}
