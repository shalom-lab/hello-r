#!/usr/bin/env node
/**
 * HelloR 往期档案站生成器
 *
 * 从 content/hello-r-XXXX.md 和 images/ 生成静态站到 site/：
 *   site/index.html               往期封面墙（按月份分组）
 *   site/issues/XXXX/index.html   各期阅读页
 *   site/covers/XXXX.jpg          各期竖版封面
 *   site/images/                  各期配图（从 images/ 复制）
 *   site/assets/                  样式与字标
 *
 * 用法：node scripts/build-site.mjs
 * 全部使用相对路径，可部署在 https://shalom-lab.github.io/hello-r/ 这类子路径下。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'site');
const CONTENT = path.join(root, 'content');
const IMAGES = path.join(root, 'images');

const REPO_URL = 'https://github.com/shalom-lab/hello-r';
const SITE_DESC = '分享实用的 R 语言包、教程与博文';

// 封面配色：取自 images/banner.png
const PAPER = '#f7f4ed';
const INK = '#2e3136';
const BLUE = '#4878b8';
const BLUE_SOFT = '#dbe3ef';
const RULE = '#d9d3c6';
const MUTED = '#6f6a60';

const SANS = 'Noto Sans CJK SC, Noto Sans CJK, sans-serif';
const SERIF = 'Noto Serif CJK SC, Noto Serif CJK, serif';

/* ---------------- 工具 ---------------- */

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function textWidth(text, size, weight = 400) {
  let w = 0;
  for (const ch of String(text)) {
    if (/[\u0000-\u00ff]/.test(ch)) w += size * (/[A-Z0-9]/.test(ch) ? 0.66 : 0.56);
    else w += size;
  }
  return w * (weight >= 700 ? 1.04 : 1);
}

function fitSize(text, maxWidth, prefer, min = 18, weight = 400) {
  let s = prefer;
  while (s > min && textWidth(text, s, weight) > maxWidth) s -= 1;
  return s;
}

function cnDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return y + '年' + m + '月' + d + '日';
}

function gitOut(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function firstAddedDate(rel) {
  // 优先用该文件在 git 中首次加入的日期。Actions 使用 fetch-depth: 0，能拿到完整历史。
  // 浅克隆会把更早的加入记录折叠到边界提交上，这种日期不可靠，改走稳定退路。
  try {
    const shallow = gitOut(['rev-parse', '--is-shallow-repository']) === 'true';
    if (!shallow) {
      const added = gitOut(['log', '--diff-filter=A', '--follow', '--format=%ad', '--date=short', '--', rel])
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      if (added.length) return added[added.length - 1];
    }
    const touched = gitOut(['log', '--follow', '--format=%ad', '--date=short', '--', rel])
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (touched.length) return touched[touched.length - 1];
  } catch {
    /* 没有 git 或没有历史时继续退路 */
  }
  // 不用文件修改时间：检出时它会变成构建当天，每次生成都可能变。
  return '1970-01-01';
}

/* ---------------- 读取各期 ---------------- */

function readIssues() {
  const files = fs
    .readdirSync(CONTENT)
    .filter((f) => /^hello-r-\d{4}\.md$/.test(f))
    .sort();
  return files.map((file) => {
    const id = file.match(/(\d{4})/)[1];
    const rel = 'content/' + file;
    const md = fs.readFileSync(path.join(CONTENT, file), 'utf8');
    const titleLine = ((md.match(/^#\s+(.+)$/m) || [])[1] || '').trim();
    const parts = titleLine.replace(/^HelloR\s*/i, '').split(/｜|\|/);
    const subtitle = parts.slice(1).join('｜').trim();
    const highlights = subtitle
      .split(/、|，|,|与/)
      .map((s) => s.trim())
      .filter(Boolean);
    const images = [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => ({
      src: m[1],
      file: path.basename(m[1]),
    }));
    const items = [...md.matchAll(/^\d+、\[([^\]]+)\]\(([^)]+)\)/gm)].map((m) => m[1]);
    return { id, n: Number(id), file, rel, md, title: titleLine, subtitle, highlights, images, items, date: firstAddedDate(rel) };
  });
}

/* ---------------- 竖版封面 ---------------- */

const CW = 800;
const CH = 1120;

// 封面图框的内区尺寸，用来衡量一张配图放进封面后能占多少面积
const FRAME_W = 660;
const FRAME_H = 552;

function pixelAt(data, width, channels, x, y) {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2]];
}

function medianColor(colors) {
  return [0, 1, 2].map((k) => colors.map((c) => c[k]).sort((a, b) => a - b)[Math.floor(colors.length / 2)]);
}

function closeTo(color, bg, tol) {
  return Math.abs(color[0] - bg[0]) <= tol && Math.abs(color[1] - bg[1]) <= tol && Math.abs(color[2] - bg[2]) <= tol;
}

// 找出图片四周的大块纯色留白。只去掉边缘底色，内容包围盒之外不裁，并留一点边。
async function contentCrop(imgPath) {
  const { data, info } = await sharp(imgPath, { animated: false }).flatten({ background: '#ffffff' }).raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const ch = info.channels;
  const border = [];
  for (let x = 0; x < W; x++) {
    border.push(pixelAt(data, W, ch, x, 0), pixelAt(data, W, ch, x, H - 1));
  }
  for (let y = 0; y < H; y++) {
    border.push(pixelAt(data, W, ch, 0, y), pixelAt(data, W, ch, W - 1, y));
  }
  const bg = medianColor(border);
  const uniform = border.filter((q) => closeTo(q, bg, 18)).length / border.length;
  const full = { left: 0, top: 0, width: W, height: H };
  if (uniform < 0.82) return { crop: full, trimmed: false };

  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!closeTo(pixelAt(data, W, ch, x, y), bg, 18)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { crop: full, trimmed: false };

  const marginL = minX;
  const marginT = minY;
  const marginR = W - 1 - maxX;
  const marginB = H - 1 - maxY;
  const large = Math.max(marginL, marginR) > W * 0.06 || Math.max(marginT, marginB) > H * 0.06;
  if (!large) return { crop: full, trimmed: false };

  const padX = Math.max(4, Math.round((maxX - minX + 1) * 0.02));
  const padY = Math.max(4, Math.round((maxY - minY + 1) * 0.02));
  const left = Math.max(0, minX - padX);
  const top = Math.max(0, minY - padY);
  const right = Math.min(W - 1, maxX + padX);
  const bottom = Math.min(H - 1, maxY + padY);
  return {
    crop: { left, top, width: right - left + 1, height: bottom - top + 1 },
    trimmed: true,
  };
}

function frameOccupy(tw, th) {
  const scale = Math.min(FRAME_W / tw, FRAME_H / th);
  return (tw * scale * th * scale) / (FRAME_W * FRAME_H);
}

// 缩小后统计连通色块。碎块很多，通常是缩小后难以辨认的界面截图或密表。
async function detailCount(imgPath, crop) {
  const { data, info } = await sharp(imgPath, { animated: false })
    .flatten({ background: '#ffffff' })
    .extract(crop)
    .resize(420, 420, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const ch = info.channels;
  const border = [];
  for (let x = 0; x < W; x++) border.push(pixelAt(data, W, ch, x, 0), pixelAt(data, W, ch, x, H - 1));
  for (let y = 0; y < H; y++) border.push(pixelAt(data, W, ch, 0, y), pixelAt(data, W, ch, W - 1, y));
  const bg = medianColor(border);
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const color = [data[i * ch], data[i * ch + 1], data[i * ch + 2]];
    if (!closeTo(color, bg, 26)) ink[i] = 1;
  }
  const seen = new Uint8Array(W * H);
  let comps = 0;
  const stack = [];
  for (let i = 0; i < W * H; i++) {
    if (!ink[i] || seen[i]) continue;
    comps++;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop();
      const x = j % W;
      const y = (j / W) | 0;
      const next = [];
      if (x > 0) next.push(j - 1);
      if (x < W - 1) next.push(j + 1);
      if (y > 0) next.push(j - W);
      if (y < H - 1) next.push(j + W);
      for (const k of next) {
        if (ink[k] && !seen[k]) {
          seen[k] = 1;
          stack.push(k);
        }
      }
    }
  }
  return comps;
}

function referencedInIssue(src, issueId) {
  const clean = src.split('?')[0].split('#')[0];
  const m = clean.match(/(?:^|\/)images\/(\d{4})\/([^/]+)$/);
  if (!m || m[1] !== issueId) return null;
  return decodeURIComponent(m[2]);
}

async function pickCoverImage(issue) {
  const dir = path.join(IMAGES, issue.id);
  const seen = new Set();
  const candidates = [];
  for (const img of issue.images) {
    const file = referencedInIssue(img.src, issue.id);
    if (!file || seen.has(file)) continue;
    const p = path.join(dir, file);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
    seen.add(file);
    candidates.push({ file, path: p, order: candidates.length });
  }
  if (!candidates.length) return null;

  for (const cand of candidates) {
    const meta = await sharp(cand.path, { animated: false }).metadata();
    const { crop, trimmed } = await contentCrop(cand.path);
    cand.crop = crop;
    cand.trimmed = trimmed;
    cand.landscape = (meta.width || 0) >= (meta.height || 0);
    cand.occupy = frameOccupy(crop.width, crop.height);
    cand.comps = await detailCount(cand.path, crop);
    const penalty = cand.comps > 280 ? 0.25 : cand.comps > 200 ? 0.12 : 0;
    cand.score = (cand.landscape ? 1 : 0.35) * cand.occupy - penalty;
  }

  candidates.sort((a, b) => b.score - a.score || a.order - b.order || a.file.localeCompare(b.file));
  // 最高分与后面的候选相差不到 0.02 时，取正文里更靠前的那张
  const best = candidates[0].score;
  const close = candidates.filter((c) => best - c.score < 0.02);
  close.sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));
  return close[0];
}

async function wordmarkOnly() {
  // 从 banner.png 裁出 HelloR 字标，不含下方标语
  return sharp(path.join(IMAGES, 'banner.png'))
    .extract({ left: 72, top: 58, width: 650, height: 196 })
    .png()
    .toBuffer();
}

function svg(body, w = CW, h = CH) {
  return Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' + body + '</svg>',
  );
}

function highlightLines(highlights, maxWidth, size, weight) {
  // 把看点排成若干行，用「·」分隔，保证不超出宽度
  const lines = [];
  let cur = '';
  for (const h of highlights) {
    const next = cur ? cur + ' · ' + h : h;
    if (cur && textWidth(next, size, weight) > maxWidth) {
      lines.push(cur);
      cur = h;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

async function framedImage(pick, w, h, border = RULE) {
  const inner = await sharp(pick.path, { animated: false })
    .flatten({ background: '#ffffff' })
    .extract(pick.crop)
    .resize(w - 28, h - 28, { fit: 'contain', background: '#ffffff' })
    .png()
    .toBuffer();
  const frame = svg(
    '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" fill="#ffffff" stroke="' + border + '"/>',
    w,
    h,
  );
  return sharp(frame)
    .composite([{ input: inner, gravity: 'centre' }])
    .png()
    .toBuffer();
}

function text(x, y, str, o = {}) {
  const { size = 24, family = SANS, weight = 400, fill = INK, anchor = 'start', spacing = 0 } = o;
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '" font-family="' + family + '" font-size="' + size + '" font-weight="' + weight + '" letter-spacing="' + spacing + '" fill="' + fill + '">' + esc(str) + '</text>';
}

// 各期共用同一套经典刊头：纸色底、左上字标、右上期号、双横线、中间配图、下方看点、底部日期
async function makeCover(issue) {
  const pick = await pickCoverImage(issue);
  const layers = [];
  const no = String(issue.n).padStart(3, '0');
  const dateText = cnDate(issue.date);
  const wm = await wordmarkOnly();
  const wmMeta = await sharp(wm).metadata();
  const wmW = 300;
  const wmH = Math.round((wmW * wmMeta.height) / wmMeta.width);
  layers.push({ input: await sharp(wm).resize(wmW, wmH).png().toBuffer(), left: 56, top: 52 });

  const R = CW - 56;
  let body = '';
  body += text(R, 116, '第 ' + no + ' 期', { size: 28, spacing: 4, fill: MUTED, anchor: 'end' });
  body += '<line x1="56" y1="186" x2="' + R + '" y2="186" stroke="' + INK + '" stroke-width="3"/>';
  body += '<line x1="56" y1="196" x2="' + R + '" y2="196" stroke="' + INK + '" stroke-width="1"/>';

  const iw = CW - 112;
  const ih = 580;
  if (pick) layers.push({ input: await framedImage(pick, iw, ih, RULE), left: 56, top: 228 });

  const joined = issue.highlights.join(' · ');
  const size = 40;
  const maxW = CW - 112;
  const measured = await sharp(Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="120"><text x="0" y="80" font-family="' + SERIF + '" font-size="' + size + '" font-weight="700">' + esc(joined) + '</text></svg>',
  )).trim({ threshold: 5 }).toBuffer({ resolveWithObject: true }).then((r) => r.info.width).catch(() => textWidth(joined, size, 700));
  const lines = measured <= maxW ? [joined] : highlightLines(issue.highlights, maxW, size, 700).slice(0, 3);
  const top = 912;
  lines.forEach((ln, i) => {
    body += text(56, top + i * 60, ln, { size, family: SERIF, weight: 700 });
  });
  body += '<line x1="56" y1="1044" x2="' + R + '" y2="1044" stroke="' + RULE + '" stroke-width="1.5"/>';
  body += text(56, 1086, dateText, { size: 24, fill: MUTED });
  body += text(R, 1086, 'R语言与可视化', { size: 24, fill: BLUE, anchor: 'end' });

  const out = path.join(OUT, 'covers', issue.id + '.jpg');
  await sharp(svg('<rect width="100%" height="100%" fill="' + PAPER + '"/>' + body))
    .composite(layers)
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(out);
  return {
    imgPath: pick ? path.relative(root, pick.path) : null,
    trimmed: pick ? pick.trimmed : false,
  };
}

/* ---------------- Markdown ---------------- */

function slugify(t) {
  return t
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');
}

function inline(text, rewriteUrl) {
  let s = esc(text);
  const codes = [];
  s = s.replace(/\x60([^\x60]+)\x60/g, (_, c) => {
    codes.push(c);
    return '\u0000' + (codes.length - 1) + '\u0000';
  });
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) =>
    '<img src="' + esc(rewriteUrl(url)) + '" alt="' + alt + '" loading="lazy">');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, url) => {
    const href = rewriteUrl(url);
    const ext = /^https?:/.test(href);
    return '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => {
    const c = codes[Number(i)];
    if (c === '只有先看见一种可能，才会在遇到问题时想到这种可能。' || c === '让今天的偶然遇见，成为日后解决问题的灵感。') {
      return '<span class="opening-key">' + c + '</span>';
    }
    return '<code>' + c + '</code>';
  });
  return s;
}

function renderMarkdown(md, rewriteUrl) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let para = [];
  const flush = () => {
    if (para.length) {
      out.push('<p>' + para.map((l) => inline(l, rewriteUrl)).join('<br>\n') + '</p>');
      para = [];
    }
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { flush(); i++; continue; }
    const h = line.match(/^(#{1,6})\s+(.+)$/);
    if (h) {
      flush();
      const level = h[1].length;
      const t = h[2].trim();
      out.push('<h' + level + ' id="' + esc(slugify(t)) + '">' + inline(t, rewriteUrl) + '</h' + level + '>');
      i++; continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { flush(); out.push('<hr>'); i++; continue; }
    if (/^>/.test(line)) {
      flush();
      const quote = [];
      while (i < lines.length && /^>/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      const paras = quote.join('\n').split(/\n\s*\n/).filter((p) => p.trim());
      out.push('<blockquote>' + paras.map((p) => '<p>' + p.split('\n').map((l) => inline(l, rewriteUrl)).join('<br>\n') + '</p>').join('') + '</blockquote>');
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      flush();
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      out.push('<ul>' + items.map((t) => '<li>' + inline(t, rewriteUrl) + '</li>').join('') + '</ul>');
      continue;
    }
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) {
      flush();
      out.push('<figure>' + inline(line.trim(), rewriteUrl) + '</figure>');
      i++; continue;
    }
    para.push(line.trim());
    i++;
  }
  flush();
  return out.join('\n');
}

/* ---------------- 页面 ---------------- */

/* ---------------- 页面主题 ---------------- */

const THEMES = [
  { id: 'warm', name: '暖灰褐', bg: '#d5c6af' },
  { id: 'linen', name: '亚麻色', bg: '#e3d9c7' },
  { id: 'dark', name: '深暖灰', bg: '#39332d' },
  { id: 'blue', name: '浅灰蓝', bg: '#cbd5de' },
];

function head(title, prefix, desc) {
  return '<!doctype html>\n<html lang="zh-CN" data-theme="blue">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n<link rel="icon" href="' + prefix + 'assets/favicon.png">\n<meta name="theme-color" content="#cbd5de">\n<script src="' + prefix + 'assets/theme.js"></script>\n<link rel="stylesheet" href="' + prefix + 'assets/site.css">\n</head>\n';
}

function topbar(prefix, right) {
  return '<header class="topbar"><div class="wrap topbar-inner">' +
    '<a class="brand" href="' + prefix + 'index.html" aria-label="HelloR 往期档案">' +
    '<img class="brand-light" src="' + prefix + 'assets/wordmark.png" alt="HelloR">' +
    '<img class="brand-dark" src="' + prefix + 'assets/wordmark-dark.png" alt="HelloR"></a>' +
    '<div class="topbar-actions"><nav class="topnav">' + (right || '') + '<a href="' + REPO_URL + '" target="_blank" rel="noopener">GitHub</a></nav>' +
    '<div class="theme-picker" role="radiogroup" aria-label="页面配色" hidden>' +
    THEMES.map((t) => '<label class="theme-option"><input type="radio" name="hellor-theme" value="' + t.id + '"' + (t.id === 'blue' ? ' checked' : '') + '><span class="theme-swatch swatch-' + t.id + '" aria-hidden="true"></span>' + t.name + '</label>').join('') +
    '</div><div class="theme-mobile" hidden><span class="theme-current-dot" aria-hidden="true"></span><select id="theme-select" aria-label="页面配色">' +
    THEMES.map((t) => '<option value="' + t.id + '">' + t.name + '</option>').join('') +
    '</select><span class="theme-chevron" aria-hidden="true"></span></div></div></div></header>\n';
}

function footer() {
  return '<footer class="footer"><div class="wrap footer-inner"><span>HelloR · ' + esc(SITE_DESC) + '</span><span>公众号「R语言与可视化」</span></div></footer>\n';
}

/* 看点按「、」「与」切成短语，每个短语不拆开；放不下时只在短语之间换行 */
function subtitleHtml(subtitle) {
  const parts = String(subtitle).split(/(、|与)/);
  let html = '';
  for (let i = 0; i < parts.length; i += 2) {
    const sep = parts[i + 1] || '';
    // 「、」跟在前一个短语后面，「与」放在后一个短语前面
    if (sep === '与') {
      html += '<span class="ph">' + esc(parts[i]) + '</span><span class="ph">与' + esc(parts[i + 2] || '') + '</span>';
      i += 2;
    } else {
      html += '<span class="ph">' + esc(parts[i] + sep) + '</span>';
    }
  }
  return html;
}

function indexPage(issues) {
  const groups = new Map();
  for (const it of issues) {
    const key = it.date.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  const keys = [...groups.keys()].sort();
  const anchor = (k) => 'm-' + k;
  const label = (k) => Number(k.slice(0, 4)) + ' 年 ' + Number(k.slice(5, 7)) + ' 月';

  let html = head('HelloR 往期档案｜全部期刊', '', 'HelloR 往期档案，共 ' + issues.length + ' 期。' + SITE_DESC + '。');
  html += '<body class="archive">\n' + topbar('', '<a href="#all">全部期刊</a>');
  html += '<main class="wrap" id="all">\n';
  html += '<div class="page-head"><h1>全部期刊</h1><span class="count">共 ' + issues.length + ' 期</span></div>\n';
  html += '<nav class="group-nav" aria-label="按月份跳转">' + keys.map((k) => '<a href="#' + anchor(k) + '">' + label(k) + '</a>').join('') + '</nav>\n';
  for (const k of keys) {
    const list = groups.get(k);
    html += '<section class="group" id="' + anchor(k) + '">\n<div class="group-head"><h2>' + label(k) + '</h2><span>' + list.length + ' 期</span></div>\n<div class="grid">\n';
    for (const it of list) {
      const href = 'issues/' + it.id + '/index.html';
      html += '<article class="card"><a class="cover" href="' + href + '"><img src="covers/' + it.id + '.jpg" width="800" height="1120" alt="' + esc(it.title) + ' 封面" loading="lazy"></a>' +
        '<h3><a href="' + href + '">第 ' + it.id + ' 期</a></h3>' +
        '<p class="card-sub"><a href="' + href + '">' + subtitleHtml(it.subtitle) + '</a></p>' +
        '<p class="card-date">' + esc(cnDate(it.date)) + '</p></article>\n';
    }
    html += '</div>\n</section>\n';
  }
  html += '</main>\n' + footer() + '</body>\n</html>\n';
  return html;
}

function issuePage(issue, prev, next) {
  const prefix = '../../';
  const rewrite = (url) => {
    if (/^(https?:|mailto:|#)/.test(url)) return url;
    const m = url.match(/^(?:\.\.\/)?images\/(.+)$/);
    if (m) return prefix + 'images/' + m[1];
    return url;
  };
  const md = issue.md.replace(/^#\s+.+\n/, '');
  const body = renderMarkdown(md, rewrite);

  let html = head(issue.title + '｜HelloR 往期档案', prefix, issue.title);
  html += '<body class="issue">\n' + topbar(prefix, '<a href="' + prefix + 'index.html">全部期刊</a>');
  html += '<main class="wrap reader">\n';
  html += '<p class="crumb"><a href="' + prefix + 'index.html">← 返回全部期刊</a></p>\n';
  html += '<div class="issue-head">\n';
  html += '<a class="issue-cover" href="' + prefix + 'index.html#m-' + issue.date.slice(0, 7) + '"><img src="' + prefix + 'covers/' + issue.id + '.jpg" width="800" height="1120" alt="' + esc(issue.title) + ' 封面"></a>\n';
  html += '<div class="issue-meta"><p class="kicker">HelloR · 第 ' + issue.id + ' 期</p>';
  html += '<h1>' + esc(issue.subtitle || issue.title) + '</h1>';
  html += '<p class="issue-date">' + esc(cnDate(issue.date)) + '</p>';
  if (issue.items.length) {
    html += '<p class="issue-items">本期 ' + issue.items.length + ' 条：' + issue.items.map(esc).join('、') + '</p>';
  }
  html += '<p class="issue-src"><a href="' + REPO_URL + '/blob/master/' + issue.rel + '" target="_blank" rel="noopener">在 GitHub 查看原文</a></p>';
  html += '</div>\n</div>\n';
  html += '<article class="prose">\n' + body + '\n</article>\n';
  html += '<nav class="pager" aria-label="上下期">';
  html += prev
    ? '<a class="prev" href="../' + prev.id + '/index.html"><span>上一期</span><strong>第 ' + prev.id + ' 期</strong><em>' + esc(prev.subtitle) + '</em></a>'
    : '<span class="prev disabled"><span>上一期</span><strong>已是第一期</strong></span>';
  html += '<a class="all" href="' + prefix + 'index.html">全部期刊</a>';
  html += next
    ? '<a class="next" href="../' + next.id + '/index.html"><span>下一期</span><strong>第 ' + next.id + ' 期</strong><em>' + esc(next.subtitle) + '</em></a>'
    : '<span class="next disabled"><span>下一期</span><strong>已是最新一期</strong></span>';
  html += '</nav>\n</main>\n' + footer() + '</body>\n</html>\n';
  return html;
}

/* ---------------- 主流程 ---------------- */

async function main() {
  const issues = readIssues();
  if (!issues.length) throw new Error('content/ 下没有找到 hello-r-XXXX.md');

  fs.rmSync(OUT, { recursive: true, force: true });
  for (const d of ['covers', 'assets', 'images', 'issues']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

  fs.cpSync(IMAGES, path.join(OUT, 'images'), {
    recursive: true,
    filter: (src) => !path.basename(src).startsWith('.'),
  });
  // 顶栏字标去掉原图的米色底，适配站点背景；封面中的字标保持原样。
  const logo = await sharp(path.join(IMAGES, 'banner.png'))
    .extract({ left: 72, top: 58, width: 650, height: 196 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: lw, height: lh } = logo.info;
  const logoRgba = Buffer.alloc(lw * lh * 4);
  const logoBg = [248, 245, 238];
  const logoInks = [[47, 50, 55], [72, 120, 184]];
  for (let i = 0; i < lw * lh; i++) {
    const pixel = [logo.data[i * 3], logo.data[i * 3 + 1], logo.data[i * 3 + 2]];
    let best = { error: Infinity, alpha: 0, ink: logoInks[0] };
    for (const ink of logoInks) {
      let dot = 0, len = 0;
      for (let c = 0; c < 3; c++) {
        dot += (pixel[c] - logoBg[c]) * (ink[c] - logoBg[c]);
        len += (ink[c] - logoBg[c]) ** 2;
      }
      const alpha = Math.max(0, Math.min(1, dot / len));
      let error = 0;
      for (let c = 0; c < 3; c++) error += (pixel[c] - (logoBg[c] + alpha * (ink[c] - logoBg[c]))) ** 2;
      if (error < best.error) best = { error, alpha, ink };
    }
    const alpha = Math.max(0, Math.min(1, (best.alpha - 0.12) / 0.80));
    for (let c = 0; c < 3; c++) logoRgba[i * 4 + c] = best.ink[c];
    logoRgba[i * 4 + 3] = Math.round(alpha * 255);
  }
  await sharp(logoRgba, { raw: { width: lw, height: lh, channels: 4 } })
    .png()
    .toFile(path.join(OUT, 'assets', 'wordmark.png'));
  await sharp(path.join(IMAGES, 'banner.png'))
    .extract({ left: 1110, top: 112, width: 118, height: 140 })
    .resize(64, 64, { fit: 'contain', background: PAPER })
    .png()
    .toFile(path.join(OUT, 'assets', 'favicon.png'));
  // 深色背景下的顶栏字标；封面字标不变。
  const darkLogo = Buffer.from(logoRgba);
  for (let i = 0; i < lw * lh; i++) {
    const isDarkInk = darkLogo[i * 4] === logoInks[0][0];
    const ink = isDarkInk ? [246, 239, 227] : [155, 190, 232];
    for (let c = 0; c < 3; c++) darkLogo[i * 4 + c] = ink[c];
  }
  await sharp(darkLogo, { raw: { width: lw, height: lh, channels: 4 } })
    .png()
    .toFile(path.join(OUT, 'assets', 'wordmark-dark.png'));
  fs.copyFileSync(path.join(root, 'scripts', 'site.css'), path.join(OUT, 'assets', 'site.css'));
  fs.copyFileSync(path.join(root, 'scripts', 'site-theme.js'), path.join(OUT, 'assets', 'theme.js'));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

  const covers = [];
  for (let i = 0; i < issues.length; i++) {
    const r = await makeCover(issues[i]);
    covers.push(issues[i].id + '  ' + issues[i].date + '  配图 ' + r.imgPath + (r.trimmed ? '  已去四周留白' : ''));
  }

  fs.writeFileSync(path.join(OUT, 'index.html'), indexPage(issues));
  issues.forEach((it, i) => {
    const dir = path.join(OUT, 'issues', it.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), issuePage(it, issues[i - 1], issues[i + 1]));
  });

  console.log('已生成 ' + issues.length + ' 期 → ' + path.relative(root, OUT) + '/');
  for (const c of covers) console.log('  ' + c);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

