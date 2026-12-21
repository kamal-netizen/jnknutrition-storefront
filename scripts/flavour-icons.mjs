// Draws the flavour icons for the product page's option buttons.
//
// One 32×32 grid, flat colour, light from the top left: every body goes through
// solid(), which cuts the same crescent of shade into its lower right edge, so
// a new flavour matches the set by construction. Shapes that differ only by
// colour (raspberries, citrus, drinks) are one function called with a palette.
//
//   node scripts/flavour-icons.mjs        writes public/flavours/<name>.svg
//
// Flavour names are matched to these files in src/lib/flavours.ts.
import { mkdir, writeFile } from "node:fs/promises";

const P = (d, f = "") => `<path d="${d}"${f && ` fill="${f}"`}/>`;
const C = (x, y, r, f = "") => `<circle cx="${x}" cy="${y}" r="${r}"${f && ` fill="${f}"`}/>`;
const EL = (x, y, rx, ry, f = "", rot = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${f && ` fill="${f}"`}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ""}/>`;
const R = (x, y, w, h, rx, f = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"${f && ` fill="${f}"`}/>`;
const L = (d, s, w = 1.6) =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;

let uid = 0;
/** A body with the shared shade crescent; `inside` is clipped to the shape. */
const solid = (shape, base, shade, inside = "", dx = -2.2, dy = -1.8) => {
  const id = `c${uid++}`;
  return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})"><path fill="${shade}" d="M-32-32h96v96h-96z"/><g fill="${base}" transform="translate(${dx} ${dy})">${shape}</g>${inside}</g>`;
};
const shine = (x, y, rx = 2.2, ry = 1.2, rot = -40, o = 0.55) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${x} ${y})"/>`;
const leaf = (x, y, rot = 0, s = 1) =>
  G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, P("M0 0C2-5 7-6 10-4 9 0 5 3 0 0Z", "#4CAF50") + L("M1 -.4 7-3", "#2E7D32", 0.9));

// ── Fruit ───────────────────────────────────────────────────────────────────
const raspberry = (base, shade, light) => {
  const dots = [[10, 13], [16, 12.4], [22, 13], [7.8, 17.6], [13, 17.6], [19, 17.6], [24.2, 17.6], [10.4, 22.2], [16, 22.6], [21.6, 22.2], [13.2, 26.4], [18.8, 26.4]];
  return (
    P("M6 13C8 9 24 9 26 13 28 20 22 30 16 30S4 20 6 13Z", shade) +
    dots.map(([x, y]) => C(x, y, 3.3, base) + C(x - 0.9, y - 1, 1, light)).join("") +
    P("M16 10C13 12 9 12 7 9.5 10 9 11 8 12 6.6 14 7 15 7 16 3.5 17 7 18 7 20 6.6 21 8 22 9 25 9.5 23 12 19 12 16 10Z", "#43A047")
  );
};
const strawberry =
  solid(P("M16 9C20 6 28 8 27.5 15 27 22 20 30 16 30S5 22 4.5 15C4 8 12 6 16 9Z"), "#F0364A", "#C21F38",
    [[10, 14], [16, 14.5], [22, 14], [13, 19], [19, 19], [16, 24], [9.6, 19.6], [22.4, 19.6]].map(([x, y]) => EL(x, y, 0.8, 1.2, "#FFD98A")).join("")) +
  P("M16 11C13 13 9 12.5 7 9.5 10 9.5 11.5 8.5 12.5 6.5 14.5 7.5 15.4 6 15.5 3H17C17 6 17.5 7.5 19.5 6.5 20.5 8.5 22 9.5 25 9.5 23 12.5 19 13 16 11Z", "#43A047");
const blueberry = (() => {
  const b = (x, y, r) =>
    solid(C(x, y, r), "#5470D6", "#3448A0") +
    P(`M${x} ${y - 3.4}l1 1.9 2.2-.4-1 2 1 2-2.2-.3-1 1.9-1-1.9-2.2.3 1-2-1-2 2.2.4z`, "#26347D") + shine(x - r * 0.5, y - r * 0.6, 1.6, 0.9);
  return leaf(15, 8, -20) + b(10, 14, 6.6) + b(22, 15.4, 6.4) + b(15.4, 23.4, 6.6);
})();
const grapes = (base, shade, light) =>
  L("M16 9V3.5", "#7A5230", 2) + leaf(16.5, 7, 5) +
  [[8, 12], [13.4, 11.4], [18.8, 11.4], [24, 12], [10.6, 16.6], [16, 16.4], [21.4, 16.6], [13.2, 21.4], [18.8, 21.4], [16, 26.4]]
    .map(([x, y]) => C(x + 0.5, y + 0.5, 3.4, shade) + C(x, y, 3.1, base) + C(x - 1, y - 1.1, 0.9, light)).join("");
const slice = (x, y, r, rind, pith, flesh) => {
  let segs = "";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.12, b = ((i + 1) * Math.PI) / 4 - 0.12, q = r * 0.74;
    const pt = (t, k) => `${(x + Math.cos(t) * k).toFixed(2)} ${(y + Math.sin(t) * k).toFixed(2)}`;
    segs += P(`M${pt((a + b) / 2, r * 0.12)}L${pt(a, q)}A${q} ${q} 0 0 1 ${pt(b, q)}Z`, flesh);
  }
  return C(x, y, r, rind) + C(x, y, r * 0.86, pith) + segs;
};
const citrus = (rind, pith, flesh) => slice(16, 16, 13, rind, pith, flesh);
const lemonLime = slice(20.4, 20, 10, "#66B32E", "#EAF7CF", "#9BD64A") + slice(11.6, 12, 10, "#F6C70F", "#FFF6C9", "#FFE04A");
const orange =
  solid(C(16, 18, 11.6), "#FF9A1F", "#E57200") + shine(11, 12.6) + P("M16 8.6l1 1.4h-2z", "#7A5230") + leaf(16, 8.4, -5, 1.05);
const apple = (base, shade) =>
  L("M16 10C16 7 17 5 18.6 3.6", "#7A5230", 1.9) + leaf(17, 7.4, 8, 0.95) +
  solid(P("M16 10.5C20 7.5 28 9 27.6 17 27.2 24 22 30 19 29.6 17.4 29.4 17 29 16 29S14.6 29.4 13 29.6C10 30 4.8 24 4.4 17 4 9 12 7.5 16 10.5Z"), base, shade) + shine(9.4, 14.4, 2.6, 1.4, -60);
const pear =
  L("M16 7C16 5 16.6 4 17.6 3", "#7A5230", 1.8) + leaf(16.6, 6.4, 8, 0.85) +
  solid(P("M16 6.6C20.4 6.6 20.4 12 22 15 24 18 26 20 25.4 24 24.8 28 20 30 16 30S7.2 28 6.6 24C6 20 8 18 10 15 11.6 12 11.6 6.6 16 6.6Z"), "#C5DB4A", "#98B52B") + shine(11.4, 20, 2.6, 1.3, -65);
const cherry = (base, shade) =>
  L("M10 20C11 13 14 8 20 4 21 10 22 14 22.6 19", "#5C8A2E", 1.8) + leaf(19.4, 5.4, 18, 0.9) +
  solid(C(9.6, 22.4, 6.6), base, shade) + solid(C(22.4, 22.8, 6.4), base, shade) + shine(7.2, 19.4, 1.8, 1) + shine(20, 20, 1.7, 1);
const peach =
  solid(P("M16 9C22 5.6 29 11 28 18.4 27 25 21 29.6 16 29.6S5 25 4 18.4C3 11 10 5.6 16 9Z"), "#FFB07A", "#F47C5B") +
  L("M16 9.6C12.6 14 12.8 21 15.4 25.6", "#E8694E", 1.4) + shine(9, 14.6, 2.4, 1.3, -60) + leaf(16, 8.6, -8, 1.1);
const mango =
  solid(P("M22 5.4C28.4 8 30 17 24.6 23 19.4 28.8 9 30 4.6 25 1.4 21 4.6 16.6 9 14 14 11 15 3 22 5.4Z"), "#FFB521", "#F2702E") + shine(20.4, 9.8, 3, 1.5, 40) + leaf(21.4, 5.8, -14, 0.85);
const pineapple =
  P("M16 12C12 11 9 8 8.4 4.6 11 5 12.4 6 13.4 7.4 13.6 5 14.6 3 16 1.6 17.4 3 18.4 5 18.6 7.4 19.6 6 21 5 23.6 4.6 23 8 20 11 16 12Z", "#3F9B45") +
  solid(EL(16, 20.4, 8, 10), "#FFC629", "#E8960C", L("M6 14 22 32M11 9 27 27M17 8 30 22M26 14 10 32M21 9 5 27M15 8 2 22", "#D9820A", 0.9));
const kiwi = (() => {
  let s = "";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; s += EL((16 + Math.cos(a) * 6.2).toFixed(2), (16 + Math.sin(a) * 6.2).toFixed(2), 1.35, 0.75, "#2B2B1E", i * 30); }
  return C(16, 16, 13, "#8A6A3B") + C(16, 16, 11.6, "#8CC63E") + C(16, 16, 8.6, "#A9D95B") + C(16, 16, 3.6, "#F3F7D3") + s;
})();
const watermelon = G("rotate(-18 16 16)",
  P("M2 12A14 14 0 0 0 30 12Z", "#2F8F3E") + P("M3.8 12A12.2 12.2 0 0 0 28.2 12Z", "#D9F2B4") + solid(P("M5.4 12A10.6 10.6 0 0 0 26.6 12Z"), "#FF4F5E", "#E2304A") +
  [[10, 14.6], [16, 14.6], [22, 14.6], [13, 18.4], [19, 18.4]].map(([x, y]) => EL(x, y, 0.8, 1.25, "#3A1D1D")).join(""));
const melon = G("rotate(-18 16 16)",
  P("M2 10C4 24 28 24 30 10 26 13 6 13 2 10Z", "#7DB548") + P("M3.6 10.6C6 21.4 26 21.4 28.4 10.6 24 13.4 8 13.4 3.6 10.6Z", "#DDF0A8") + P("M5.4 11.2C9 18.6 23 18.6 26.6 11.2 22 13.6 10 13.6 5.4 11.2Z", "#FFB15C") +
  [[11, 14], [16, 14.6], [21, 14]].map(([x, y]) => EL(x, y, 1.3, 0.7, "#FFF0C2")).join(""));
const coconut =
  solid(C(16, 16, 13), "#8A5A34", "#6B4226") + EL(16, 15, 10.6, 9.8, "#FFFFFF") + EL(16, 16, 7.6, 6.6, "#E4EEF2") + P("M9 14.6C11 11.6 21 11.6 23 14.6 20 13.4 12 13.4 9 14.6Z", "#C9D8DF");
const banana =
  solid(P("M7.4 3.6C9 2.6 10.6 3.4 10.8 5 11.6 13 17 19.4 27.4 20.6 29.4 21 29.6 23 28 24 18 30 3.6 23 7.4 3.6Z"), "#FFD93B", "#EDB010", L("M9.4 8C10 16 16 22.6 26 23", "#E3A50C", 1)) + P("M7.4 3.6C9 2.6 10.6 3.4 10.8 5L7.2 5.6Z", "#7A5230") + C(28, 22.4, 1.3, "#7A5230");
const passionfruit =
  solid(C(16, 16, 13), "#7B3FA0", "#57277A") + C(16, 16, 10.2, "#F7E3EE") + C(16, 16, 8.4, "#FFB81F") +
  [[13, 12.6], [18.4, 12], [21, 16.4], [18, 20.4], [12.6, 19.6], [10.8, 15.8], [16, 16.2]].map(([x, y], i) => EL(x, y, 1, 1.5, "#33251A", i * 40)).join("");
const dragonfruit =
  P("M16 2.4 19 6 24 4.6 24 9 29 10.6 26.6 15 29.4 19.6 25 21.4 24.4 26.4 19.4 26 16 30 12.6 26 7.6 26.4 7 21.4 2.6 19.6 5.4 15 3 10.6 8 9 8 4.6 13 6Z", "#7CB342") +
  solid(C(16, 16, 11), "#F0418C", "#C92570") + C(16, 16, 8.6, "#FFF") + [[12, 13], [16, 11.4], [20, 13], [13.6, 17], [18, 16.4], [21, 18], [11, 18.6], [16, 21], [19.4, 21]].map(([x, y]) => C(x, y, 0.75, "#33323A")).join("");
const guava = solid(C(16, 16, 13), "#A8CF4E", "#7FA82F") + C(16, 16, 10.6, "#FBE3D6") + C(16, 16, 9, "#FF8092") +
  [[12, 13], [16, 11.6], [20, 13], [21, 17], [18.4, 20.4], [13.6, 20.4], [11, 17]].map(([x, y]) => C(x, y, 0.95, "#FFF3D0")).join("");
const plum = L("M16 9C16 7 16.6 5 18 3.6", "#7A5230", 1.9) + leaf(17, 7, 8, 0.9) + solid(EL(16, 19, 11, 10.8), "#8E4BB8", "#642B8C", L("M16 8C12.6 13 13 23 16 30", "#642B8C", 1.3)) + shine(9.6, 15.4, 2.4, 1.2, -60);
const mixedBerry = G("translate(-1.4 4) scale(.74)", raspberry("#E8395B", "#B31F42", "#FF8CA0")) +
  leaf(18, 9, -10, 0.9) + solid(C(22.6, 13.4, 6), "#5470D6", "#3448A0") + P("M22.6 10.4l.9 1.7 2-.3-.9 1.7.9 1.8-2-.3-.9 1.8-.9-1.8-2 .3.9-1.8-.9-1.7 2 .3z", "#26347D") + solid(C(23, 24.4, 5.4), "#7B3FA0", "#57277A") + shine(21, 22, 1.4, 0.8);

// ── Drinks ──────────────────────────────────────────────────────────────────
const drink = (liquid, shade, garnish = "", extra = "") =>
  garnish + L("M17 12 21.6 2.6H25", "#FF6B6B", 1.8) +
  P("M6.4 8H25.6L23.6 28.4C23.5 29.4 22.8 30 21.8 30H10.2C9.2 30 8.5 29.4 8.4 28.4Z", "#DCEBF3") +
  solid(P("M7.8 12.4H24.2L22.8 27.4C22.7 28.2 22.2 28.6 21.4 28.6H10.6C9.8 28.6 9.3 28.2 9.2 27.4Z"), liquid, shade, extra + `<g fill="#fff" opacity=".45">${G("rotate(-14 13 17)", R(10.6, 14, 5, 5, 1.2))}${G("rotate(16 19 21)", R(16.6, 18.6, 4.8, 4.8, 1.2))}</g>`);
const small = (s) => G("translate(1 1) scale(.42)", s);
const punch = drink("#F0364A", "#C21F38", small(citrus("#FF9A1F", "#FFF0D0", "#FFB547")));
const bubbles = [[12, 24], [19, 15], [15, 20.4], [20.6, 26]].map(([x, y]) => C(x, y, 0.8, "#E8C9A8")).join("");
const milkshake = (base, shade) =>
  L("M18 9 21.4 2.4", "#FF6B6B", 1.9) + P("M8 11C6 7 10 5 12.4 6.6 13.6 3 19 3.4 19.6 6.8 23 5.4 26 8 24 11Z", "#FFF8EC") + P("M8 11C7 9 7.6 7.4 9 6.8 8.6 9 14 9.6 24.6 9.4L24 11Z", "#EADCC5") +
  solid(P("M7.4 11H24.6L22.4 27H9.6Z"), base, shade) + R(9, 27, 14, 3, 1.4, "#C9DCE6");
const coffee =
  L("M12 8C10.6 6.4 13.4 5 12 3M18 8C16.6 6.4 19.4 5 18 3", "#B9A79A", 1.6) + `<circle cx="25" cy="17" r="4" fill="none" stroke="#D9D3CC" stroke-width="2.4"/>` +
  solid(P("M4.4 11H25V19C25 24 21 27 14.7 27S4.4 24 4.4 19Z"), "#F7F3EE", "#D9D0C6") + EL(14.7, 11.4, 10.3, 2.8, "#EDE5DB") + EL(14.7, 11.6, 8.6, 2, "#6B4226") + EL(14.7, 11.4, 4, 0.8, "#D9A871") + R(5, 28, 19.4, 2, 1, "#D9D0C6");

// ── Sweet ───────────────────────────────────────────────────────────────────
const bar = (base, shade, light) => G("rotate(-12 16 16)",
  solid(R(5, 4, 22, 24, 2.6), base, shade) +
  [[7.4, 6.4], [16.8, 6.4], [7.4, 13.4], [16.8, 13.4], [7.4, 20.4], [16.8, 20.4]].map(([x, y]) => R(x, y, 7.8, 5.4, 1, shade) + P(`M${x} ${y + 5}V${y + 1}A1 1 0 0 1 ${x + 1} ${y}H${x + 7.2}L${x + 6} ${y + 1.4}H${x + 1.4}V${y + 4}Z`, light)).join(""));
const vanilla =
  L("M4.6 28C10 25 21 14 27.6 4.4", "#4A2E1C", 2.6) + L("M9.6 29.6C16 26 24.6 18 29.4 10", "#6B4226", 2.4) +
  [0, 72, 144, 216, 288].map((a) => G(`rotate(${a} 14 13.4)`, P("M14 13.4C9.6 10 10.4 3.6 14 1.8 17.6 3.6 18.4 10 14 13.4Z", "#FFF6D6") + L("M14 11.4V5.6", "#EBD48C", 1))).join("") + C(14, 13.4, 3, "#FFCB3D") + C(13.4, 12.8, 1.1, "#FFE79A");
const cookieCream =
  solid(EL(16, 21.4, 12.6, 7.4), "#4A3228", "#2E1D17") + EL(16, 17.6, 12.2, 7, "#FFF9EE") + EL(16, 16.6, 12, 6.6, "#EDE2CF") +
  solid(EL(16, 12.6, 12.6, 7.4), "#5A3E32", "#3A271F") + `<ellipse cx="16" cy="11.8" rx="9" ry="4.8" fill="none" stroke="#3A271F" stroke-width="1.1" stroke-dasharray="1.8 1.6"/>` + EL(16, 11.8, 4.4, 2.2, "#3A271F");
const cookie =
  solid(C(16, 16, 13), "#DFA055", "#B9762F") + [[10.6, 10.4, 2], [19, 9, 1.7], [23, 15.4, 2], [15, 16.4, 2.2], [9, 19.4, 1.7], [18.4, 23.4, 2]].map(([x, y, r]) => C(x, y, r, "#5A3526") + C(x - 0.6, y - 0.6, r * 0.32, "#A06A48")).join("");
const peanut = G("rotate(38 16 16)",
  solid(P("M16 1.8C21.6 1.8 24 6 23 10.4 22.4 13.4 21.6 14.6 22.6 17.6 24.6 23.4 22.4 30.4 16 30.4S7.4 23.4 9.4 17.6C10.4 14.6 9.6 13.4 9 10.4 8 6 10.4 1.8 16 1.8Z"), "#E3B36B", "#C08A3E",
    L("M13 5C12 8 13 11 13.6 14S12 21 13 27M19 5C20 8 19 11 18.4 14S20 21 19 27M10 9H22M10 22H22M12 26.6H20M12 5H20", "#B47C33", 0.9)));
const choc = (s) => G("translate(-1 6) scale(.78)", bar("#7B4A2E", "#573120", "#9A6544")) + s;
const chocPeanut = choc(G("translate(12 -1) scale(.62)", peanut));
const caramel =
  solid(P("M6 11.6 16 7 26 11.6V23L16 28.6 6 23Z"), "#E59A3C", "#C2741C") + P("M6 11.6 16 7 26 11.6 16 16.6Z", "#F7BE6A") +
  P("M6 11.6 16 7 26 11.6V17C26 19 23.6 19 23.6 17V16C23.6 14.6 21.4 15 21.4 17V21.4C21.4 23.6 18.6 23.6 18.6 21.4V18.4C18.6 17 16.4 17 16.4 18.4 16.4 20.6 13.6 20.6 13.6 18.4V17.6C13.6 15.6 11 15.6 11 17.6V19C11 21 8.4 21 8.4 19V17C8.4 15.6 6 15.8 6 14.4Z", "#A9571A") + shine(12, 11.4, 2.6, 1, -24, 0.45);
const hazelnut = solid(P("M16 28.6C8 26 5 19 6 13H26C27 19 24 26 16 28.6Z"), "#C98B4B", "#9C6530") + P("M4.8 14C5 7 10 4 16 4S27 7 27.2 14C24 16 8 16 4.8 14Z", "#7F9B3E") + L("M10 6.6C9 9 9 12 9.6 14.6M16 5V15M22 6.6C23 9 23 12 22.4 14.6", "#637D2B", 1) + shine(10.4, 19.4, 2, 1, -70);
const pistachio = G("rotate(-28 16 16)", solid(EL(16, 17, 12, 9.4), "#E9D3A6", "#C7A871") + EL(16, 14.4, 9.6, 5.4, "#9CC45A") + P("M6.6 14C9 10 23 10 25.4 14 22 12.6 10 12.6 6.6 14Z", "#7BA53D") + L("M5 18.4C10 22.6 22 22.6 27 18.4", "#C7A871", 1));
const brownie =
  P("M4 13 17 7.4 29 12 16 18.4Z", "#6B3F28") + P("M4 13 16 18.4V28L4 22Z", "#4D2A1A") + P("M29 12 16 18.4V28L29 21.4Z", "#3B1F13") + [[11, 12.8], [17, 10.6], [22, 12.4], [16, 15]].map(([x, y], i) => EL(x, y, 1.7, 1, "#D9A05B", i * 35)).join("");
const cake = (sponge, layer, top, sprinkles = "") =>
  P("M3.6 17 24 8.4C27 9.6 28.4 12.6 28.4 17Z", top) + P("M3.6 17H28.4V27C28.4 28 27.8 28.6 26.8 28.6H5.2C4.2 28.6 3.6 28 3.6 27Z", sponge) + R(3.6, 21.4, 24.8, 2.6, 0, layer) + P("M3.6 16.6H28.4V18.6C27 20.6 25 20.6 23.6 18.8 22 20.8 20 20.8 18.6 18.8 17 20.8 15 20.8 13.6 18.8 12 20.8 10 20.8 8.6 18.8 7.2 20.4 5 20.4 3.6 18.6Z", top) + sprinkles;
const birthday = cake("#FFDF8E", "#FFFFFF", "#FF8FB8",
  R(17, 4, 2, 7.6, 0.8, "#4FC3F7") + P("M18 0.4C20 2.4 19.4 4 18 4S16 2.4 18 .4Z", "#FFB300") + [[12, 15, "#4FC3F7"], [22, 13, "#FFF176"], [25, 16, "#81C784"], [17.6, 15.4, "#FFF176"], [8, 26, "#4FC3F7"], [15, 26.4, "#F06292"], [22, 26, "#81C784"]].map(([x, y, f], i) => EL(x, y, 1.3, 0.65, f, i * 47)).join(""));
const cheesecake = cake("#FFE7AE", "#F7D486", "#E8395B") + C(23, 8, 3, "#E8395B") + shine(22, 7, 0.9, 0.6);
const chocCake = cake("#6B3F28", "#F3DDC0", "#4A2818") + C(23, 7.4, 3, "#E8304A") + shine(22, 6.4, 0.9, 0.6);
const donut =
  solid(C(16, 16, 13), "#E0A35A", "#B9762F") + P("M16 4.4C24 4.4 28 10 27.4 16 27 20 25 19.6 23.4 22 21.6 25 19 23.6 16 25.4 13 27 11 23.6 8.4 22.6 5 21 4.4 18 4.6 15 5 9 9.6 4.4 16 4.4Z", "#FF8FB8") + C(16, 15.4, 4.4, "#B9762F") + C(16, 16, 3.7, "#FFF") +
  [[10, 10, "#FFF176"], [17, 7.6, "#4FC3F7"], [23, 11.4, "#FFF"], [24, 17, "#4FC3F7"], [9, 17, "#FFF"], [13, 21.8, "#4FC3F7"], [19.6, 21.6, "#FFF176"]].map(([x, y, f], i) => EL(x, y, 1.4, 0.65, f, i * 53)).join("");
const iceCream = (scoop, shade, chips = "") =>
  P("M8.4 16H23.6L16 30.6Z", "#E8AC5C") + L("M11 16.4 18.4 26M16 16.4 20.6 22M21 16.4 13.6 26M16 16.4 11.4 22", "#BF7F33", 0.9) + solid(P("M6.6 15.4C5 8 10 2.4 16 2.4S27 8 25.4 15.4C25 18 22.4 18 21.4 16.6 20 18.8 17.6 18.6 16.4 16.8 15 18.8 12.4 18.6 11.2 16.6 10 18 7 18 6.6 15.4Z"), scoop, shade, chips) + shine(11, 7.6);
const mintChoc = iceCream("#9FE3C4", "#6CC49C", [[12, 11], [17, 7], [20.6, 11.4], [16, 13.4]].map(([x, y]) => R(x, y, 2.4, 1.4, 0.4, "#4A2818")).join(""));
const neapolitan = iceCream("#FFF1CF", "#EAD49C", R(0, 0, 13, 20, 0, "#7B4A2E") + R(19.4, 0, 13, 20, 0, "#FF9DB5"));
const snowCone =
  solid(P("M6 14C4.6 7 10 2.4 16 2.4S27.4 7 26 14Z"), "#4FC3F7", "#2B94D6", P("M0 0H11.6C10.4 5 11 10 12 15H0Z", "#FF5C6C") + P("M20.4 0H32V15H20C21.4 10 21.6 5 20.4 0Z", "#FFD23F")) + P("M6.4 13H25.6L17 30C16.6 30.8 15.4 30.8 15 30Z", "#F2F6FA") + P("M20 13H25.6L17 30C16.8 30.4 16.4 30.6 16 30.6Z", "#D5E0EA") + R(5, 12.4, 22, 2.6, 1.3, "#E4ECF3");
const pop = (a, as, bands = "") => R(14.4, 22, 3.2, 9, 1.6, "#E2B878") + solid(P("M8 10C8 5 11.4 1.6 16 1.6S24 5 24 10V22C24 23.6 23.2 24.4 21.6 24.4H10.4C8.8 24.4 8 23.6 8 22Z"), a, as, bands) + `<g fill="#fff" opacity=".4">${R(11, 7.4, 2, 12, 1)}</g>`;
const icePop = pop("#4FB8F5", "#2A8BD0");
const rocketPop = pop("#F0364A", "#C21F38", R(0, 10, 32, 7, 0, "#FFFFFF") + R(0, 17, 32, 9, 0, "#3D7BE0"));
const creamsicle = pop("#FF9A1F", "#E57200", P("M20 0H32V9C27 9 21 6 20 0Z", "#FFF4DA"));
const ice = P("M5 11 16 5.6 27 11 16 16.6Z", "#D9F3FF") + P("M5 11 16 16.6V28.6L5 22.6Z", "#9ADCFA") + P("M27 11 16 16.6V28.6L27 22.6Z", "#63BEEB") + P("M8 14.4 10.4 15.6V21L8 19.8Z", "#FFFFFF") + EL(16, 10.4, 4, 1.3, "#FFF");
const cottonCandy = P("M12.4 18H19.6L16.6 31H15.4Z", "#F3E3CB") + solid(P("M8 20C3 19 3 13 7 12 6 6 12 3.4 16 5 20 2 27 5 25.6 11 30 13 29 20 24 20 21 23 11 23 8 20Z"), "#FFA6CF", "#EB74AC", P("M14 0H32V24H20C24 18 20 14 17 12S13 4 14 0Z", "#9BD4FA")) + shine(9.6, 11, 2.2, 1.2);
const bear = (b, s) => solid(C(10.4, 6, 3) + C(21.6, 6, 3) + C(16, 9.4, 6.6) + EL(16, 20.4, 7, 7.6) + EL(8.6, 17, 2.6, 4, "", 40) + EL(23.4, 17, 2.6, 4, "", -40) + EL(11, 27.4, 3.6, 3) + EL(21, 27.4, 3.6, 3), b, s, "", -1.6, -1.2) + C(13.6, 8.6, 0.9, s) + C(18.4, 8.6, 0.9, s) + EL(16, 11.6, 1.6, 1, s) + shine(12.8, 18, 1.4, 2.6, 10, 0.4);
const candy = G("rotate(-28 16 16)", P("M9 16 2 9.6C1 13 1 19 2 22.4ZM23 16 30 9.6C31 13 31 19 30 22.4Z", "#FF8FB8") + solid(C(16, 16, 8.4), "#FFD23F", "#F09A1A", P("M4 4H12.4C11 10 11 22 12.4 28H4Z", "#FF5C6C") + P("M20 4H28V28H20C21.6 22 21.6 10 20 4Z", "#4FB8F5") + P("M14.4 4H17.6V28H14.4Z", "#7BCB5B")) + shine(12.6, 11.4));
const ring = (a, b, s) => solid(P("M16 3A13 13 0 1 0 16 29 13 13 0 1 0 16 3ZM16 11A5 5 0 1 1 16 21 5 5 0 1 1 16 11Z").replace("/>", ' fill-rule="evenodd" clip-rule="evenodd"/>'), a, s) + `<circle cx="16" cy="16" r="6.6" fill="none" stroke="${b}" stroke-width="3"/>` + [[8, 11], [12, 6.6], [20, 6.4], [25, 12], [25.6, 19], [21, 25.4], [13, 26], [7, 21]].map(([x, y]) => C(x, y, 0.7, "#fff")).join("");
const jellyBeans = [[10, 11, "#F0364A", "#C21F38", -30], [22, 12, "#7BCB5B", "#4F9E35", 35], [11, 22.4, "#FFD23F", "#E5A112", 25], [22.4, 23, "#8E4BB8", "#642B8C", -25]].map(([x, y, b, s, r]) => G(`rotate(${r} ${x} ${y})`, solid(P(`M${x - 6} ${y}C${x - 6} ${y - 5} ${x - 2} ${y - 4.4} ${x} ${y - 3.4} ${x + 2} ${y - 4.4} ${x + 6} ${y - 5} ${x + 6} ${y} ${x + 6} ${y + 6} ${x - 6} ${y + 6} ${x - 6} ${y}Z`), b, s, "", -1, -1.2) + shine(x - 3, y - 1.6, 1.3, 0.7, 0))).join("");
const marshmallow = (b, s) => solid(P("M5 10C5 6.4 10 4.6 16 4.6S27 6.4 27 10V22C27 25.6 22 27.6 16 27.6S5 25.6 5 22Z"), b, s) + EL(16, 10, 10.4, 4.4, "#FFFFFF") + EL(16, 10, 8, 3, b);
const cereal = [[8, 10, "#F0364A"], [14, 7.6, "#FFD23F"], [20, 8, "#7BCB5B"], [25, 10.6, "#4FB8F5"], [11.4, 12, "#FF9A1F"], [17.4, 12, "#B06BD9"], [22.4, 13, "#F0364A"]].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="none" stroke="${f}" stroke-width="2.1"/>`).join("");
const bowl = (b, s) => solid(P("M2.6 14.4H29.4C29.4 21 25 27.4 20 28.4H12C7 27.4 2.6 21 2.6 14.4Z"), b, s) + R(2, 13.4, 28, 2.6, 1.3, "#FFFFFF");
const fruityCereal = cereal + bowl("#6FA8F0", "#4478C4");
const cocoaCereal = cereal.replace(/stroke="#[0-9A-F]+"/g, 'stroke="#7B4A2E"') + bowl("#F6B73C", "#D98F16");
const cinnamon = G("rotate(-32 16 16)", [[8.6, "#B5672E", "#8A4A1C"], [18, "#C4783A", "#97561F"]].map(([y, b, s]) => solid(R(1.6, y, 28.8, 6.6, 3.2), b, s) + `<path d="M27 ${y + 1.8}a1.6 1.6 0 1 1-.2 3" fill="none" stroke="#5F3211" stroke-width="1.1"/>` + L(`M5 ${y + 2.4}H20`, "#E0A56C", 0.8)).join(""));
const mint = G("rotate(-35 16 20)", P("M16 29C8 24 8 12 16 3 24 12 24 24 16 29Z", "#3FB984") + P("M16 29C24 24 24 12 16 3Z", "#2A9468") + L("M16 29V8M16 22 12.4 18.4M16 22 19.6 18.4M16 16 13 13M16 16 19 13", "#BFEBD6", 1));
const pancakes = [[24, "#E0A35A", "#B9762F"], [19, "#E9B26A", "#C48238"], [14, "#F2C382", "#D0924A"]].map(([y, b, s]) => solid(EL(16, y, 13, 4.8), b, s, "", 0, -2)).join("") + P("M7 12.6C10 9.6 22 9.6 25 12.6 26 14 24.6 15 24.6 17S22 21 21.8 18.6 19 15.6 18 16.4 10 16 7 12.6Z", "#A9571A") + G("rotate(-8 16 10)", R(12, 7.6, 7.6, 4.4, 1, "#FFE476"));
const honeyTea = drink("#D98A35", "#B0651B", small(citrus("#F6C70F", "#FFF6C9", "#FFE04A")));
const egg = P("M7 9C11 2 20 5 23 7S31 14 28 21 17 28 11 27 1 20 7 9Z", "#FFFFFF") + L("M7 9C11 2 20 5 23 7S31 14 28 21 17 28 11 27 1 20 7 9Z", "#D8DEE4", 1.1) + solid(C(16, 16, 6), "#FFC629", "#F09A1A") + shine(13.8, 13.6, 1.6, 0.9);
const cheese = P("M3 16 20 6C26 7 29 11 29 16Z", "#FFDD66") + P("M3 16H29V26H3Z", "#FFC02E") + C(10, 21, 2.2, "#E8960C") + C(19, 23, 1.6, "#E8960C") + C(23.6, 19.4, 1.8, "#E8960C") + EL(18, 11.6, 2, 1.1, "#F2B21F");
const jamJar = P("M7 11H25V26C25 28.4 23.6 29.6 21.4 29.6H10.6C8.4 29.6 7 28.4 7 26Z", "#DCEBF3") + solid(P("M8.6 14H23.4V25.6C23.4 27.4 22.6 28 21 28H11C9.4 28 8.6 27.4 8.6 25.6Z"), "#8E3BA8", "#642B8C") + R(6, 4.6, 20, 6, 1.8, "#E8395B") + R(11, 16.4, 10, 7.6, 1.4, "#FFF6E0") + C(16, 20.2, 2.2, "#8E4BB8");
const tropical = G("translate(0 3)", solid(P("M3.4 14.6H28.6C28.6 22 23.4 27.6 16 27.6S3.4 22 3.4 14.6Z"), "#8A5A34", "#6B4226") + EL(16, 14.6, 12.6, 3.6, "#FFFFFF") + EL(16, 14.8, 10, 2.4, "#FFB84D")) +
  L("M18 17 23 4.6", "#C98B4B", 1.4) + P("M14 7.4C16 2 25 0 30 6.4Z", "#F0418C") + P("M20 4.4C22 2 25 1 27 3.4L22.6 6.8Z", "#FFD23F") + G("translate(9.4 12.6)", [0, 72, 144, 216, 288].map((a) => G(`rotate(${a})`, EL(0, -3.2, 2, 2.8, "#FF5C6C"))).join("") + C(0, 0, 1.5, "#FFD23F"));

// ── Names with no food in them ──────────────────────────────────────────────
const drop = "M0-9C4-4 6-1 6 3A6 6 0 0 1-6 3C-6-1-4-4 0-9Z";
const splash = G("translate(16 13.4) scale(1.18)", solid(P(drop), "#8E5BE8", "#6334B8", "", -1.4, -1)) + shine(12.8, 14.6, 1.2, 2.4, 14) + G("translate(6.6 23) scale(.66)", solid(P(drop), "#FF5C8A", "#D6336A", "", -1.4, -1)) + G("translate(25.4 23) scale(.66)", solid(P(drop), "#2EC4D6", "#1594A8", "", -1.4, -1)) + EL(16, 29.4, 6, 1, "#D9CDF5");
const redDrop = G("translate(16 18) scale(1.5)", solid(P(drop), "#E3263C", "#A81128", "", -1.4, -1)) + shine(12, 20, 1.5, 3, 14, 0.5) + L("M20.6 17.4 17.4 25M23 19.4 20 26.4", "#7D0A1C", 1.5);
const lightning = solid(P("M18.6 1.6 5.4 18H14L11.6 30.4 26.6 12.6H17.4Z"), "#FFC629", "#F09A1A") + L("M16.4 6.6 10.4 14.6", "#FFF0B8", 1.4);
const unflavoured = G("rotate(-30 16 16)", R(17, 14.4, 14, 3.6, 1.8, "#94A3B8") + P("M3 13C5 6 16 6 18.6 13Z", "#FFFFFF") + L("M3 13C5 6 16 6 18.6 13", "#CBD5E1", 1.1) + solid(P("M2 13H19.6C19.6 21 15.6 24 10.8 24S2 21 2 13Z"), "#B8C4D4", "#8E9DB3"));
const palm = solid(C(16, 16, 13), "#FF8FB8", "#FF8FB8", R(0, 18.6, 32, 14, 0, "#3BC1D6") + C(16, 18.6, 7, "#FFD23F") + R(0, 18.6, 32, 14, 0, "#2BA9C4") + L("M9 21.6H23M11.6 24.6H20.4", "#A9ECF5", 1.2)) + L("M22 27C22.6 20 22 14 20 9", "#5B3A29", 1.9) + P("M20 9C16 5 11.6 7 10.6 11 14 9 17 9 20 9ZM20 9C20 4 25 2 29 5 25 5.6 22 7 20 9ZM20 9C25 8 28 11 28 15 25.6 12 23 10 20 9ZM20 9C16 10 14 13 15 16.6 16.4 13 18 11 20 9Z", "#1F7A4D");

const ICONS = {
  "blue-raspberry": raspberry("#3E9BF0", "#1F68BF", "#A5D5FF"), raspberry: raspberry("#E8395B", "#B31F42", "#FF9DB0"), blackberry: raspberry("#5B3B8C", "#38215E", "#A98BD6"),
  strawberry, blueberry, "mixed-berry": mixedBerry, grape: grapes("#8E4BB8", "#642B8C", "#D3A8EC"), "white-grape": grapes("#B5D65A", "#86A832", "#EAF6C2"),
  orange, "blood-orange": citrus("#F2702E", "#FFE9DC", "#D9263B"), lemon: citrus("#F6C70F", "#FFF6C9", "#FFE04A"), lime: citrus("#66B32E", "#EAF7CF", "#9BD64A"), "lemon-lime": lemonLime,
  "green-apple": apple("#8CCB3F", "#5F9E22"), "red-apple": apple("#EE3B46", "#B81F33"), pear, cherry: cherry("#E3263C", "#A81128"), "white-cherry": cherry("#FFC9A8", "#F2938A"), peach, mango, pineapple, kiwi, watermelon, melon, coconut, banana,
  "passion-fruit": passionfruit, "dragon-fruit": dragonfruit, guava, plum,
  "fruit-punch": punch, lemonade: drink("#FFE04A", "#EDBB1A", small(citrus("#F6C70F", "#FFF6C9", "#FFE04A"))), "pink-lemonade": drink("#FF8FB8", "#E8608F", small(citrus("#F6C70F", "#FFF6C9", "#FFE04A"))), "blue-lemonade": drink("#4FB8F5", "#2A8BD0", small(citrus("#F6C70F", "#FFF6C9", "#FFE04A"))),
  "iced-tea": honeyTea, cola: drink("#6B3420", "#451D10", "", bubbles), margarita: drink("#A6DB5A", "#77B02F", small(citrus("#66B32E", "#EAF7CF", "#9BD64A"))), milkshake: milkshake("#FFDCE6", "#F2AFC3"), coffee,
  chocolate: bar("#7B4A2E", "#573120", "#9A6544"), "white-chocolate": bar("#FFF0CF", "#E6CD98", "#FFFBEF"), vanilla, "cookies-cream": cookieCream, cookie, "peanut-butter": peanut, "chocolate-peanut-butter": chocPeanut,
  caramel, hazelnut, pistachio, brownie, "birthday-cake": birthday, cheesecake, "chocolate-cake": chocCake, donut, "ice-cream": iceCream("#FFF1CF", "#EAD49C"), "chocolate-ice-cream": iceCream("#8A5636", "#643A22"), "strawberry-ice-cream": iceCream("#FF9DB5", "#EB7393"), "mint-chocolate": mintChoc, neapolitan,
  "snow-cone": snowCone, "ice-pop": icePop, "rocket-pop": rocketPop, creamsicle, ice, "cotton-candy": cottonCandy, "gummy-bear": bear("#7BCB3F", "#4F9E25"), candy, "peach-ring": ring("#FFB15C", "#FF6F61", "#F28A2E"), "jelly-beans": jellyBeans, marshmallow: marshmallow("#CDE6FF", "#93BFEA"),
  "fruity-cereal": fruityCereal, "cocoa-cereal": cocoaCereal, cinnamon, mint, pancakes, jelly: jamJar, egg, cheese, tropical,
  "tigers-blood": redDrop, "vice-city": palm, energy: lightning, unflavoured, splash,
};

const out = new URL("../public/flavours/", import.meta.url);
await mkdir(out, { recursive: true });
let bytes = 0;
for (const [name, body] of Object.entries(ICONS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>\n`;
  bytes += svg.length;
  await writeFile(new URL(`${name}.svg`, out), svg);
}
console.log(`${Object.keys(ICONS).length} icons, ${(bytes / 1024).toFixed(0)} KB`);
