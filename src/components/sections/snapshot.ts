/**
 * Draws an element, exactly as the browser shows it, onto a canvas: computed styles are inlined, images and the web font
 * are embedded as data URLs, and the result is rendered through an SVG foreignObject. Used to give the WebGL page curl
 * a picture of each page. Same-origin only, which is all the book needs.
 */

const XHTML = "http://www.w3.org/1999/xhtml";
const dataUrls = new Map<string, Promise<string>>();

function toDataUrl(url: string): Promise<string> {
  let p = dataUrls.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => r.blob())
      .then((blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      }));
    dataUrls.set(url, p);
  }
  return p;
}

let fontCss: Promise<string> | null = null;
/** The page's own @font-face rules, with their files inlined, so text in a snapshot uses the real typeface. */
function embeddedFonts(): Promise<string> {
  if (fontCss) return fontCss;
  fontCss = (async () => {
    const rules: CSSFontFaceRule[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let list: CSSRuleList;
      try { list = sheet.cssRules; } catch { continue; }
      for (const rule of Array.from(list)) if (rule instanceof CSSFontFaceRule) rules.push(rule);
    }
    const out = await Promise.all(rules.map(async (rule) => {
      // Only the Latin files: that's every character on these pages.
      const range = rule.style.getPropertyValue("unicode-range");
      if (range && !/U\+0+-|U\+0000/i.test(range)) return "";
      let css = rule.cssText;
      const base = rule.parentStyleSheet?.href ?? location.href;
      for (const m of css.matchAll(/url\((["']?)([^"')]+)\1\)/g)) {
        try { css = css.replace(m[0], `url(${await toDataUrl(new URL(m[2], base).href)})`); } catch { /* keep the link */ }
      }
      return css;
    }));
    return out.join("\n");
  })();
  return fontCss;
}

function inlineStyle(from: Element): string {
  const cs = getComputedStyle(from);
  let text = "";
  for (let i = 0; i < cs.length; i++) {
    const prop = cs[i];
    text += `${prop}:${cs.getPropertyValue(prop)};`;
  }
  return text;
}

function pseudoRule(from: Element, pseudo: "::before" | "::after", cls: string): string {
  const cs = getComputedStyle(from, pseudo);
  const content = cs.getPropertyValue("content");
  if (!content || content === "none" || content === "normal") return "";
  let text = "";
  for (let i = 0; i < cs.length; i++) text += `${cs[i]}:${cs.getPropertyValue(cs[i])};`;
  return `.${cls}${pseudo}{${text}}`;
}

/** Copies the element tree with every element's computed style written inline. */
function cloneStyled(node: Node, pseudo: string[], images: { el: HTMLImageElement; src: string }[], counter: { n: number }): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return node.cloneNode(false);
  if (!(node instanceof Element)) return null;
  const el = node.cloneNode(false) as Element;
  el.setAttribute("style", inlineStyle(node));
  for (const attr of ["inert", "data-cursor", "aria-label", "id"]) el.removeAttribute(attr);
  const cls = `s${counter.n++}`;
  const before = pseudoRule(node, "::before", cls);
  const after = pseudoRule(node, "::after", cls);
  if (before || after) { el.classList.add(cls); pseudo.push(before, after); }
  if (node instanceof HTMLImageElement) {
    const img = el as HTMLImageElement;
    img.removeAttribute("srcset"); img.removeAttribute("sizes"); img.removeAttribute("loading");
    images.push({ el: img, src: node.currentSrc || node.src });
  }
  for (const child of Array.from(node.childNodes)) {
    const c = cloneStyled(child, pseudo, images, counter);
    if (c) el.appendChild(c);
  }
  return el;
}

export async function snapshot(node: HTMLElement, pixelRatio: number): Promise<HTMLCanvasElement> {
  const w = node.offsetWidth, h = node.offsetHeight;
  const pseudo: string[] = [];
  const images: { el: HTMLImageElement; src: string }[] = [];
  const clone = cloneStyled(node, pseudo, images, { n: 0 }) as HTMLElement;
  clone.setAttribute("xmlns", XHTML);
  // The page sits at the origin of its own picture.
  clone.style.position = "relative";
  clone.style.inset = "auto";
  clone.style.left = "0px";
  clone.style.top = "0px";
  clone.style.transform = "none";
  await Promise.all(images.map(async ({ el, src }) => {
    try { el.src = await toDataUrl(src); } catch { /* leave it out */ }
  }));
  const fonts = await embeddedFonts();
  const style = `<style>${fonts}\n${pseudo.join("")}</style>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="0" y="0" width="100%" height="100%">${style}${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>`;
  const img = new Image();
  img.decoding = "async";
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * pixelRatio);
  canvas.height = Math.round(h * pixelRatio);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(pixelRatio, pixelRatio);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}
