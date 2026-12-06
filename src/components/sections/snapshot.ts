/**
 * Draws a book page, exactly as the browser shows it, onto a canvas, so the WebGL page curl has a picture of it.
 *
 * The page's markup is copied as it is and rendered through an SVG foreignObject together with the site's own
 * stylesheet, the CSS variables currently in effect, the web font and the images (all inlined as data URLs).
 * That keeps a snapshot to a few milliseconds of main-thread work. Same-origin only, which is all the book needs.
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
    const out: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let list: CSSRuleList;
      try { list = sheet.cssRules; } catch { continue; }
      for (const rule of Array.from(list)) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        // Only the Latin files: that's every character on these pages.
        const range = rule.style.getPropertyValue("unicode-range");
        if (range && !/U\+0+-|U\+0000/i.test(range)) continue;
        let css = rule.cssText;
        const base = rule.parentStyleSheet?.href ?? location.href;
        for (const m of css.matchAll(/url\((["']?)([^"')]+)\1\)/g)) {
          try { css = css.replace(m[0], `url(${await toDataUrl(new URL(m[2], base).href)})`); } catch { /* keep the link */ }
        }
        out.push(css);
      }
    }
    return out.join("\n");
  })();
  return fontCss;
}

let siteRules: CSSRule[] | null = null;
/**
 * The site's style rules. Media queries are left out: inside the picture the "screen" is the size of one page, so they
 * would answer for the wrong viewport. The rules they hold are about layout around the book, never inside a page.
 */
function allRules(): CSSRule[] {
  if (siteRules) return siteRules;
  siteRules = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list: CSSRuleList;
    try { list = sheet.cssRules; } catch { continue; }
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSFontFaceRule || rule instanceof CSSImportRule || rule instanceof CSSMediaRule) continue;
      siteRules.push(rule);
    }
  }
  return siteRules;
}

const PSEUDO = /::?(before|after|hover|focus-visible|focus|active|placeholder|marker)\b(\([^)]*\))?/g;
/** Does a selector (pseudo-elements and states stripped) match anything in this page or its frame? */
function matchesIn(selector: string, root: Element, frame: Element): boolean {
  const plain = selector.replace(PSEUDO, "").trim();
  if (!plain) return false;
  if (/^(:root|html|body|\*)/.test(plain)) return true;
  try {
    return root.matches(plain) || frame.matches(plain) || !!root.querySelector(plain);
  } catch {
    return false;
  }
}

/** Only the rules that can apply to this page: a few dozen instead of the whole site, so the picture renders fast. */
function rulesFor(root: Element, frame: Element): string {
  const out: string[] = [];
  for (const rule of allRules()) {
    if (rule instanceof CSSStyleRule) {
      if (rule.selectorText.split(",").some((sel) => matchesIn(sel, root, frame))) out.push(rule.cssText);
    } else if (rule instanceof CSSContainerRule || rule instanceof CSSKeyframesRule) {
      out.push(rule.cssText);
    }
  }
  return out.join("\n");
}

let variableNames: Set<string> | null = null;
/** Custom properties as they resolve right now (light or dark), written out so the picture uses the same colours. */
function rootVariables(): string {
  variableNames ??= new Set(allRules().map((r) => r.cssText).join("\n").match(/--[\w-]+(?=\s*:)/g) ?? []);
  const names = variableNames;
  const cs = getComputedStyle(document.documentElement);
  let text = "";
  for (const name of names) {
    const value = cs.getPropertyValue(name).trim();
    if (value) text += `${name}:${value};`;
  }
  return text;
}

export async function snapshot(node: HTMLElement, pixelRatio: number): Promise<HTMLCanvasElement> {
  const w = node.offsetWidth, h = node.offsetHeight;
  const face = node.parentElement ?? node;
  const clone = node.cloneNode(true) as HTMLElement;

  // Images become data URLs. The small versions are plenty for a page in motion and far cheaper to embed.
  const sources = Array.from(node.querySelectorAll("img")).map((img) => new URL(img.getAttribute("src") || img.src, location.href).href);
  await Promise.all(Array.from(clone.querySelectorAll("img")).map(async (img, k) => {
    img.removeAttribute("srcset"); img.removeAttribute("sizes"); img.removeAttribute("loading");
    try { img.setAttribute("src", await toDataUrl(sources[k])); } catch { /* leave it out */ }
  }));

  // A stand-in for the page's own frame (".face-front", ".base-left"...), so every selector and container query matches.
  const fcs = getComputedStyle(face);
  const wrapper = document.createElement("div");
  wrapper.setAttribute("xmlns", XHTML);
  wrapper.className = face.className;
  wrapper.setAttribute("style", [
    rootVariables(),
    "position:relative", "inset:auto", "transform:none", "margin:0",
    `width:${w}px`, `height:${h}px`, "overflow:hidden", "container-type:size",
    `font-family:${fcs.fontFamily}`, `font-size:${fcs.fontSize}`, `line-height:${fcs.lineHeight}`, `color:${fcs.color}`,
    "-webkit-font-smoothing:antialiased", "font-optical-sizing:auto",
  ].join(";"));
  wrapper.appendChild(clone);

  const fonts = await embeddedFonts();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><style><![CDATA[${fonts}\n${rulesFor(node, face)}]]></style><foreignObject x="0" y="0" width="100%" height="100%">${new XMLSerializer().serializeToString(wrapper)}</foreignObject></svg>`;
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
