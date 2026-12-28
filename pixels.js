/* BirdAR's pixel look: turns drawn birds and saved call pictures into blocks of 4x4 display pixels.
   Photos stay sharp, so a bird can still be recognized. */
const BLOCK = 4, done = new Map();                   // what was already turned into pixels: source -> data URL

function blocks(img, w, h, solid) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (solid) p[i + 3] = p[i + 3] > 110 ? 255 : 0;  // no soft edges
    else for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, p[i + k] * 2.6);   // thin calls lose light when made smaller
    for (let k = 0; k < 3; k++) p[i + k] = Math.round(p[i + k] / 32) * 32;
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL();
}
function swap(node, key, src, w, h, solid) {
  const put = url => { const i = new Image(w, h); i.src = url; i.alt = node.getAttribute("alt") || ""; i.className = "px"; node.replaceWith(i); };
  if (done.has(key)) return put(done.get(key));
  const img = new Image();
  img.onload = () => {
    if (done.size > 60) done.clear();
    done.set(key, blocks(img, Math.round(w / BLOCK), Math.round(h / BLOCK), solid));
    if (node.isConnected) put(done.get(key));
  };
  img.src = src;
}
export function pixelate(root) {
  for (const s of root.querySelectorAll("svg.bird")) {
    const text = s.outerHTML.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    swap(s, text, "data:image/svg+xml," + encodeURIComponent(text), +s.getAttribute("width"), +s.getAttribute("height"), true);
  }
  for (const i of root.querySelectorAll(".call img:not(.px)")) swap(i, i.src, i.src, 228, 176, false);
}
