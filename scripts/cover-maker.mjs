/**
 * HelloR 封面模板（cover-maker）
 *
 * 蓝本：Desktop/HelloR_new_designs.html（10 个全新方向）
 * 另保留 photocard（首图底深色半透明双行叠字）。
 *
 * 坐标约定（对齐原 CSS）：
 *   left/right/width/% 横向 → 相对 COVER_WIDTH
 *   top/bottom/% 纵向     → 相对 COVER_HEIGHT
 *   cqw 字号/间距         → 相对 COVER_WIDTH
 *
 * CLI:
 *   node scripts/cover-maker.mjs list | render | preview-all | stress
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const COVER_WIDTH = 900;
export const COVER_HEIGHT = 383; // ≈2.35:1
/** 方图边长；与高同值，便于与宽图左右拼接 */
export const COVER_SQUARE = COVER_HEIGHT;
export const COVER_UPLOAD_WIDTH = COVER_WIDTH + COVER_SQUARE;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(root, 'wechat', '_cover-maker-out');
const FONT =
  'Segoe UI, Microsoft YaHei, PingFang SC, Hiragino Sans GB, sans-serif';
const DISPLAY =
  'Arial Black, Helvetica Neue, Segoe UI Black, Montserrat Black, Microsoft YaHei, sans-serif';
const SERIF = 'Georgia, Times New Roman, Songti SC, SimSun, serif';

function formatSubDots(s) {
  return String(s || '')
    .replace(/[、，,]+/g, ' · ')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSubSlash(s) {
  return String(s || '')
    .replace(/[、，,]+/g, ' / ')
    .replace(/\s*与\s*/g, ' / ')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\s+/g, ' ')
    .trim();
}

const xPct = (p) => Math.round((COVER_WIDTH * p) / 100);
const yPct = (p) => Math.round((COVER_HEIGHT * p) / 100);
const cqw = (n) => Math.round((COVER_WIDTH * n) / 100);
/** CSS top% → SVG 字母基线（近似 line-box 顶部 + 0.8em） */
const textY = (topPct, fontSize) => yPct(topPct) + Math.round(fontSize * 0.8);
const bottomY = (bottomPct, fontSize = 0) => COVER_HEIGHT - yPct(bottomPct) - Math.round(fontSize * 0.15);

export function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function estimateTextWidth(text, fontSize) {
  let w = 0;
  for (const ch of String(text)) {
    w += /[\u0000-\u00ff]/.test(ch) ? fontSize * 0.58 : fontSize;
  }
  return w;
}

export function fitFontSize(text, maxWidth, prefer, min = 14) {
  let size = prefer;
  while (size > min && estimateTextWidth(text, size) > maxWidth) size -= 1;
  return size;
}

export function normalizeCoverTexts(input = {}) {
  const brand = String(input.brand ?? 'HelloR').trim() || 'HelloR';
  const issueIdRaw = String(input.issueId ?? '').replace(/\D/g, '');
  const fromIssue = String(input.issue ?? '').match(/(\d{1,4})/)?.[1];
  const n = Number(issueIdRaw || fromIssue || 1) || 1;
  const pad3 = String(n).padStart(3, '0');
  const short = String(n).padStart(2, '0');
  const issue = String(input.issue ?? '').trim() || `第${pad3}期`;
  const subtitle = String(input.subtitle ?? '').trim();
  const series = String(input.series ?? 'R语言与可视化').trim();
  const seriesEn = String(input.seriesEn ?? 'R LANGUAGE / VISUALIZATION').trim();
  const subtitleEn = String(input.subtitleEn ?? '').trim();
  return {
    brand,
    issueId: pad3,
    issue,
    issueShort: short,
    issuePad: pad3,
    issueSpaced: `第 ${pad3} 期`,
    issueNo: `NO. ${pad3}`,
    issueLabel: `ISSUE ${pad3}`,
    subtitle,
    subtitleEn,
    series,
    seriesEn,
    n,
  };
}

export function textsFromIssueMd(md, issueId) {
  const titleLine = (md.match(/^#\s+(.+)$/m) || [])[1] || '';
  const cleaned = titleLine.replace(/^HelloR\s*/i, '').trim();
  const parts = cleaned.split(/｜|\|/);
  const issuePart = parts[0]?.trim() || '';
  const subtitle = parts.slice(1).join('｜').trim();
  const issue = issuePart.match(/第\s*\d+\s*期/)?.[0]?.replace(/\s+/g, '');
  const subtitleEn = subtitle
    ? subtitle.replace(/、/g, ' / ').replace(/与/g, ' / ')
    : '';
  return normalizeCoverTexts({
    brand: 'HelloR',
    issue,
    subtitle,
    subtitleEn,
    issueId,
    series: 'R语言与可视化',
    seriesEn: 'R LANGUAGE / VISUALIZATION',
  });
}

function svgShell(body) {
  return Buffer.from(
    `<svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`,
  );
}

/* ---------- 首图叠字：深色半透明双行（品牌+刊号 / 标题词） ---------- */

function tplPhotocard(texts) {
  // 两行：品牌+刊号 / 本期标题词（与其它封面 subtitle 同源）
  const plate = 'rgba(24,32,32,0.78)';
  const brandFill = '#ffffff';
  const subFill = '#dddddd';
  const w = Math.round(COVER_WIDTH * 0.62);
  const padY = 16;
  const line1 = `${texts.brand}  ${texts.issue}`;
  const line2 = formatSubSlash(texts.subtitle || texts.series);
  const brandSize = fitFontSize(line1, w * 0.92, 48, 28);
  const subSize = fitFontSize(line2, w * 0.92, 17, 12);
  const brandH = Math.round(brandSize * 1.1);
  const gap = 9;
  const h = padY + brandH + gap + subSize + padY;
  const x = Math.round((COVER_WIDTH - w) / 2);
  const y = Math.round((COVER_HEIGHT - h) / 2);
  const cx = COVER_WIDTH / 2;
  const brandY = y + padY + Math.round(brandSize * 0.92);
  const subY = y + padY + brandH + gap + Math.round(subSize * 0.85);
  return svgShell(`
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${plate}"/>
  <text x="${cx}" y="${brandY}" text-anchor="middle" font-family="Arial, ${FONT}" font-size="${brandSize}" font-weight="700" letter-spacing="-0.8" fill="${brandFill}">${escapeXml(line1)}</text>
  <text x="${cx}" y="${subY}" text-anchor="middle" font-family="Arial, ${FONT}" font-size="${subSize}" font-weight="400" letter-spacing="1.2" fill="${subFill}">${escapeXml(line2)}</text>`);
}

/* ---------- HelloR_new_designs.html（保留集） ---------- */

/** 01 Swiss — 对齐原版：超大字标、青绿 R/®、空心刊号、竖线分隔 */
function tplSwiss(texts) {
  const left = xPct(5);
  const small = cqw(1.65);
  const accent = '#168263';
  const ink = '#192b25';
  // 原版 brand≈16cqw、line-height.85；在 2.35:1 内尽量贴原比例
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.68, cqw(15.5), 56);
  const brandY = textY(28, brandSize);
  const hello = texts.brand.endsWith('R') ? texts.brand.slice(0, -1) : texts.brand;
  const r = texts.brand.endsWith('R') ? 'R' : '';
  // 先整词青绿再叠墨色 Hello，保持原生字距且无 ®
  const brandSvg = r
    ? `<text x="${left}" y="${brandY}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="-4" fill="${accent}">${escapeXml(texts.brand)}</text>
  <text x="${left}" y="${brandY}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="-4" fill="${ink}">${escapeXml(hello)}</text>`
    : `<text x="${left}" y="${brandY}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="-4" fill="${ink}">${escapeXml(texts.brand)}</text>`;
  const big = fitFontSize(texts.issueShort, xPct(18), Math.min(cqw(13), Math.round(COVER_HEIGHT * 0.58)), 52);
  const railX = COVER_WIDTH - xPct(5) - xPct(20);
  const subText = formatSubDots(texts.subtitle || texts.series);
  const subSize = fitFontSize(subText, COVER_WIDTH * 0.62, cqw(2.35), 13);
  return svgShell(`
  <rect width="100%" height="100%" fill="#f5f2e9"/>
  <text x="${left}" y="${textY(11, small)}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="${ink}" opacity="0.78">${escapeXml(texts.seriesEn)}</text>
  <text x="${COVER_WIDTH - left}" y="${textY(11, small)}" text-anchor="end" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="${ink}" opacity="0.78">${escapeXml(texts.issueLabel)}</text>
  ${brandSvg}
  <text x="${left}" y="${bottomY(12, subSize)}" font-family="${FONT}" font-size="${subSize}" font-weight="500" fill="${ink}">${escapeXml(subText)}</text>
  <line x1="${railX}" y1="${yPct(22)}" x2="${railX}" y2="${yPct(22) + yPct(66)}" stroke="${accent}" stroke-width="1.25" opacity="0.85"/>
  <text x="${railX + xPct(10)}" y="${yPct(22) + yPct(38) + big * 0.32}" text-anchor="middle" font-family="${FONT}" font-size="${big}" font-weight="300" fill="#f5f2e9" stroke="${accent}" stroke-width="${Math.max(2.2, big * 0.028)}" stroke-linejoin="round" paint-order="stroke fill">${escapeXml(texts.issueShort)}</text>`);
}

/** 02 Signal — 对齐原版：荧光字、点阵底、描边刊号盒、轻微外发光 */
function tplSignal(texts) {
  const left = xPct(5);
  const neon = '#d9ff65';
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.9, Math.min(cqw(18.5), Math.round(COVER_HEIGHT * 0.5)), 56);
  const small = cqw(1.65);
  const issueSize = cqw(2.35);
  const issueBox = texts.issuePad;
  const padX = cqw(2.2);
  const padY = cqw(1.35);
  const boxW = estimateTextWidth(issueBox, issueSize) + padX * 2;
  const boxH = issueSize + padY * 2;
  const boxX = COVER_WIDTH - xPct(5) - boxW;
  const boxY = yPct(11);
  const dots = [];
  const step = cqw(2.8);
  for (let x = step * 0.5; x < COVER_WIDTH; x += step) {
    for (let y = step * 0.5; y < COVER_HEIGHT; y += step) {
      dots.push(`<circle cx="${Math.round(x)}" cy="${Math.round(y)}" r="1.15" fill="${neon}"/>`);
    }
  }
  const subText = formatSubSlash(texts.subtitleEn || texts.subtitle);
  const subSize = fitFontSize(subText, COVER_WIDTH * 0.88, cqw(2.35), 13);
  const brandY = textY(30, brandSize);
  const dotSize = Math.round(brandSize * 0.28);
  return svgShell(`
  <defs>
    <filter id="neon" x="-15%" y="-15%" width="140%" height="140%">
      <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="${neon}" flood-opacity="0.45"/>
      <feDropShadow dx="2" dy="3" stdDeviation="0" flood-color="#0a1f1c" flood-opacity="0.55"/>
    </filter>
  </defs>
  <rect width="100%" height="100%" fill="#102d29"/>
  <g opacity="0.22">${dots.join('')}</g>
  <text x="${xPct(6)}" y="${textY(12, small)}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="${neon}">THE R VISUALIZATION SERIES</text>
  <text x="${left}" y="${brandY}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="${-0.08 * brandSize}" fill="${neon}" filter="url(#neon)">${escapeXml(texts.brand)}<tspan font-size="${dotSize}" dx="2">.</tspan></text>
  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="none" stroke="${neon}" stroke-width="1.5"/>
  <text x="${boxX + boxW / 2}" y="${boxY + boxH * 0.72}" text-anchor="middle" font-family="${FONT}" font-size="${issueSize}" font-weight="700" letter-spacing="0.14em" fill="${neon}">${escapeXml(issueBox)}</text>
  <text x="${xPct(6)}" y="${bottomY(10, subSize)}" font-family="${FONT}" font-size="${subSize}" font-weight="500" fill="#ffffff">${escapeXml(subText)}</text>`);
}

/** 04 Cobalt — 巨号水印刊号叠在字标后 */
function tplCobalt(texts) {
  const left = xPct(5);
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.78, cqw(19.5), 56);
  const small = cqw(1.65);
  // 原版 32cqw 水印，故意溢出高度
  const ghost = fitFontSize(texts.issueShort, COVER_WIDTH * 0.55, cqw(30), 96);
  const subSize = cqw(2.35);
  const by = bottomY(11, subSize);
  const lineY = by - subSize - cqw(1.8);
  return svgShell(`
  <rect width="100%" height="100%" fill="#2349dd"/>
  <text x="${COVER_WIDTH - xPct(4)}" y="${yPct(6) + ghost * 0.78}" text-anchor="end" font-family="${DISPLAY}" font-size="${ghost}" font-weight="900" letter-spacing="${-0.12 * ghost}" fill="#ffffff" opacity="0.14">${escapeXml(texts.issueShort)}</text>
  <text x="${xPct(6)}" y="${textY(10, small)}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="#fff">HELLO, DATA.</text>
  <text x="${left}" y="${textY(30, brandSize)}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="${-0.08 * brandSize}" fill="#fff">${escapeXml(texts.brand)}</text>
  <line x1="${xPct(6)}" y1="${lineY}" x2="${COVER_WIDTH - xPct(6)}" y2="${lineY}" stroke="#fff" stroke-width="1.25"/>
  <text x="${xPct(6)}" y="${by}" font-family="${FONT}" font-size="${subSize}" font-weight="500" letter-spacing="0.04em" fill="#fff">${escapeXml(texts.series)}</text>
  <text x="${COVER_WIDTH - xPct(6)}" y="${by}" text-anchor="end" font-family="${FONT}" font-size="${subSize}" font-weight="600" letter-spacing="0.08em" fill="#fff">${escapeXml(texts.issueNo)}</text>`);
}

/** 05 Paper — 纸色内框 + Georgia 斜体字标 + 赭红刊号章 */
function tplPaper(texts) {
  const left = xPct(7);
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.72, cqw(16.5), 52);
  const small = cqw(1.65);
  const issueSize = cqw(2.2);
  const badge = texts.issuePad;
  const badgeW = estimateTextWidth(badge, issueSize) + cqw(3.4);
  const badgeH = issueSize + cqw(2);
  const subText = formatSubSlash(texts.subtitle || texts.series);
  const subSize = fitFontSize(subText, COVER_WIDTH * 0.72, cqw(2.35), 13);
  const ink = '#28231e';
  return svgShell(`
  <rect width="100%" height="100%" fill="#e9e2d2"/>
  <rect x="${xPct(4)}" y="${yPct(7)}" width="${COVER_WIDTH - xPct(8)}" height="${COVER_HEIGHT - yPct(14)}" fill="none" stroke="${ink}" stroke-width="1.25"/>
  <text x="${left}" y="${textY(13, small)}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="${ink}">A NOTEBOOK FOR R USERS</text>
  <text x="${left}" y="${textY(31, brandSize)}" font-family="${SERIF}" font-size="${brandSize}" font-style="italic" font-weight="500" letter-spacing="${-0.04 * brandSize}" fill="${ink}">${escapeXml(texts.brand)}</text>
  <rect x="${COVER_WIDTH - xPct(7) - badgeW}" y="${yPct(13)}" width="${badgeW}" height="${badgeH}" fill="#ac402e"/>
  <text x="${COVER_WIDTH - xPct(7) - badgeW / 2}" y="${yPct(13) + badgeH * 0.72}" text-anchor="middle" font-family="${FONT}" font-size="${issueSize}" font-weight="700" letter-spacing="0.1em" fill="#fff">${escapeXml(badge)}</text>
  <text x="${left}" y="${bottomY(13, subSize)}" font-family="${FONT}" font-size="${subSize}" font-weight="500" letter-spacing="0.04em" fill="${ink}">${escapeXml(subText)}</text>`);
}

/** 09 Minimal — 超大字标 + 朱红句点 + 顶部分隔线 */
function tplMinimal(texts) {
  const left = xPct(5);
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.9, cqw(20), 60);
  const small = cqw(1.65);
  const topBaseline = textY(12, small);
  const lineY = topBaseline + cqw(1.35);
  const subText = formatSubSlash(texts.subtitle || texts.series);
  const subSize = fitFontSize(subText, COVER_WIDTH * 0.72, cqw(2.35), 13);
  const dot = Math.round(brandSize * 0.22);
  return svgShell(`
  <rect width="100%" height="100%" fill="#fafafa"/>
  <text x="${left}" y="${topBaseline}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="#101010">R LANGUAGE &amp; VISUALIZATION</text>
  <text x="${COVER_WIDTH - xPct(5)}" y="${topBaseline}" text-anchor="end" font-family="${FONT}" font-size="${small}" font-weight="700" letter-spacing="${small * 0.14}" fill="#101010">${escapeXml(texts.issuePad)}</text>
  <line x1="${left}" y1="${lineY}" x2="${COVER_WIDTH - xPct(5)}" y2="${lineY}" stroke="#101010" stroke-width="1.25"/>
  <text x="${left}" y="${textY(33, brandSize)}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="${-0.085 * brandSize}" fill="#101010">${escapeXml(texts.brand)}<tspan fill="#f44835" font-size="${dot}" dx="4" dy="${-brandSize * 0.02}">.</tspan></text>
  <text x="${COVER_WIDTH - xPct(5)}" y="${bottomY(9, subSize)}" text-anchor="end" font-family="${FONT}" font-size="${subSize}" font-weight="500" letter-spacing="0.04em" fill="#101010">${escapeXml(subText)}</text>`);
}

/** 10 Spectrum — 右上/右下粗描边圆环，对齐原版百分比 */
function tplSpectrum(texts) {
  const left = xPct(5);
  const brandSize = fitFontSize(texts.brand, COVER_WIDTH * 0.62, cqw(16.5), 52);
  const small = cqw(1.65);
  const line = `${texts.issueSpaced} · ${formatSubSlash(texts.subtitle || texts.series)}`;
  const subSize = fitFontSize(line, COVER_WIDTH * 0.68, cqw(2.35), 13);
  // 原版：右上 width:46% border:7cqw；右下 width:30% border:4cqw
  const ring1 = COVER_WIDTH * 0.46;
  const ring2 = COVER_WIDTH * 0.3;
  const r1 = ring1 / 2;
  const r2 = ring2 / 2;
  // right:-4% / top:-27% → 圆环中心偏出画布
  const c1x = COVER_WIDTH + xPct(4) - r1;
  const c1y = yPct(-27) + r1;
  const c2x = COVER_WIDTH - xPct(8) - r2;
  const c2y = COVER_HEIGHT + yPct(22) - r2;
  return svgShell(`
  <rect width="100%" height="100%" fill="#e6f1ec"/>
  <circle cx="${c1x}" cy="${c1y}" r="${Math.max(8, r1 - cqw(3.5))}" fill="none" stroke="#a0d9c1" stroke-width="${cqw(7)}"/>
  <circle cx="${c2x}" cy="${c2y}" r="${Math.max(8, r2 - cqw(2))}" fill="none" stroke="#e7a14a" stroke-width="${cqw(4)}"/>
  <text x="${left}" y="${textY(12, small)}" font-family="${FONT}" font-size="${small}" font-weight="600" letter-spacing="${small * 0.18}" fill="#153c34">${escapeXml(texts.seriesEn)}</text>
  <text x="${left}" y="${textY(34, brandSize)}" font-family="${DISPLAY}" font-size="${brandSize}" font-weight="900" letter-spacing="${-0.08 * brandSize}" fill="#153c34">${escapeXml(texts.brand)}</text>
  <text x="${left}" y="${bottomY(12, subSize)}" font-family="${FONT}" font-size="${subSize}" font-weight="500" letter-spacing="0.04em" fill="#153c34">${escapeXml(line)}</text>`);
}

/** @type {import('./cover-maker.mjs').CoverTemplate[]} */
export const COVER_TEMPLATES = [
  {
    id: 'photocard',
    name: '极简叠图（首图底）',
    source: '首图底深色半透明双行',
    requiresImage: true,
    imageMode: 'full',
    fallbackBg: '#12161c',
    svg: tplPhotocard,
  },
  { id: 'swiss', name: 'Swiss 国际主义', source: 'HelloR_new_designs #01', requiresImage: false, imageMode: null, fallbackBg: '#f5f2e9', svg: tplSwiss },
  { id: 'signal', name: 'Signal 荧光信号', source: 'HelloR_new_designs #02', requiresImage: false, imageMode: null, fallbackBg: '#102d29', svg: tplSignal },
  { id: 'cobalt', name: 'Cobalt 蓝色出版物', source: 'HelloR_new_designs #04', requiresImage: false, imageMode: null, fallbackBg: '#2349dd', svg: tplCobalt },
  { id: 'paper', name: 'Paper 纸本杂志', source: 'HelloR_new_designs #05', requiresImage: false, imageMode: null, fallbackBg: '#e9e2d2', svg: tplPaper },
  { id: 'minimal', name: 'Minimal 黑白字标', source: 'HelloR_new_designs #09', requiresImage: false, imageMode: null, fallbackBg: '#fafafa', svg: tplMinimal },
  { id: 'spectrum', name: 'Spectrum 几何图形', source: 'HelloR_new_designs #10', requiresImage: false, imageMode: null, fallbackBg: '#e6f1ec', svg: tplSpectrum },
];

export function listCoverTemplates() {
  return COVER_TEMPLATES.map(({ id, name, source, requiresImage, imageMode }) => ({
    id, name, source, requiresImage, imageMode,
  }));
}

export function getCoverTemplate(id) {
  const hit = COVER_TEMPLATES.find((t) => t.id === id);
  if (!hit) throw new Error(`未知封面模板 ${id}；可选：${COVER_TEMPLATES.map((t) => t.id).join(', ')}`);
  return hit;
}

async function buildBase(tpl, imageBytes) {
  if (imageBytes?.length && tpl.imageMode === 'full') {
    return sharp(imageBytes).rotate().resize(COVER_WIDTH, COVER_HEIGHT, { fit: 'cover', position: 'centre' }).png().toBuffer();
  }
  return sharp({
    create: { width: COVER_WIDTH, height: COVER_HEIGHT, channels: 3, background: tpl.fallbackBg },
  }).png().toBuffer();
}

export async function renderCover({ template, texts = {}, imageBytes = null } = {}) {
  const tpl = getCoverTemplate(template);
  const t = normalizeCoverTexts(texts);
  const base = await buildBase(tpl, imageBytes);
  const out = await sharp(base)
    .composite([{ input: tpl.svg(t), top: 0, left: 0 }])
    .jpeg({ quality: 88 })
    .toBuffer();
  return { bytes: out, type: 'image/jpeg', ext: '.jpg', template: tpl.id, texts: t };
}

/**
 * 方图主题：只写 HelloR / 第N期（上下两行），星芒放射底。
 * 与宽图模板解耦；可用 HELLO_R_SQUARE_THEME 选择。
 */
export const SQUARE_THEMES = [
  {
    id: 'dusk',
    name: 'Dusk 墨青',
    bright: false,
    bg: '#12171c',
    rayA: '#243038',
    rayB: '#151b20',
    veil: 'rgba(18,23,28,0.55)',
    brand: '#ffffff',
    issue: '#d8dde2',
  },
  {
    id: 'gold',
    name: 'Gold 金黄',
    bright: true,
    bg: '#f6c31a',
    rayA: '#ffe566',
    rayB: '#e2a80a',
    veil: 'rgba(246,195,26,0.35)',
    brand: '#1a1400',
    issue: '#3a2c00',
  },
  {
    id: 'sky',
    name: 'Sky 天蓝',
    bright: true,
    bg: '#2f7de1',
    rayA: '#5aa0f5',
    rayB: '#1f5fbd',
    veil: 'rgba(47,125,225,0.28)',
    brand: '#ffffff',
    issue: '#e8f1ff',
  },
  {
    id: 'mint',
    name: 'Mint 薄荷绿',
    bright: true,
    bg: '#18b89a',
    rayA: '#4fd9bf',
    rayB: '#0e9178',
    veil: 'rgba(24,184,154,0.28)',
    brand: '#06241e',
    issue: '#0d3d33',
  },
  {
    id: 'coral',
    name: 'Coral 珊瑚',
    bright: true,
    bg: '#ff6b4a',
    rayA: '#ff947a',
    rayB: '#e24a2c',
    veil: 'rgba(255,107,74,0.28)',
    brand: '#ffffff',
    issue: '#ffe8e1',
  },
  {
    id: 'paper',
    name: 'Paper 浅纸',
    bright: true,
    bg: '#f3eee4',
    rayA: '#ffffff',
    rayB: '#e4d9c6',
    veil: 'rgba(243,238,228,0.4)',
    brand: '#1a1a1a',
    issue: '#4a453c',
  },
];

export const DEFAULT_SQUARE_THEME = process.env.HELLO_R_SQUARE_THEME || 'dusk';

export function listSquareThemes() {
  return SQUARE_THEMES.map(({ id, name, bright }) => ({ id, name, bright }));
}

export function getSquareTheme(id = DEFAULT_SQUARE_THEME) {
  const hit = SQUARE_THEMES.find((t) => t.id === id);
  if (!hit) throw new Error(`未知方图主题 ${id}；可选：${SQUARE_THEMES.map((t) => t.id).join(', ')}`);
  return hit;
}

/** 方图：星芒放射 + HelloR / 刊号上下排（留边，不溢出） */
export async function renderSquareThumb(texts = {}, themeId = DEFAULT_SQUARE_THEME) {
  const t = normalizeCoverTexts(texts);
  const theme = getSquareTheme(themeId);
  const S = COVER_SQUARE;
  // 在留边前提下：HelloR 稍大；刊号也加大但仍明显小于品牌
  const brandSize = fitFontSize(t.brand, S * 0.78, 80, 44);
  const issueSize = fitFontSize(t.issue, S * 0.76, 34, 18);
  const cx = S / 2;
  const cy = S / 2;
  // 两行间距再稍大，整块仍垂直居中
  const gap = Math.round(Math.max(36, brandSize * 0.58));
  const blockH = brandSize + gap + issueSize;
  const blockTop = Math.round((S - blockH) / 2);
  const brandY = blockTop + Math.round(brandSize * 0.88);
  const issueY = brandY + gap + Math.round(issueSize * 0.88);
  const rays = 24;
  const r = S * 0.85;
  const wedges = [];
  for (let i = 0; i < rays; i++) {
    const a0 = (Math.PI * 2 * i) / rays - Math.PI / 2;
    const a1 = (Math.PI * 2 * (i + 1)) / rays - Math.PI / 2;
    const x1 = cx + Math.cos(a0) * r;
    const y1 = cy + Math.sin(a0) * r;
    const x2 = cx + Math.cos(a1) * r;
    const y2 = cy + Math.sin(a1) * r;
    const fill = i % 2 === 0 ? theme.rayA : theme.rayB;
    wedges.push(
      `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${fill}"/>`,
    );
  }
  const svg = Buffer.from(`<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${theme.bg}"/>
  ${wedges.join('')}
  <circle cx="${cx}" cy="${cy}" r="${S * 0.32}" fill="${theme.veil}"/>
  <text x="${cx}" y="${brandY}" text-anchor="middle" font-family="Arial, ${FONT}" font-size="${brandSize}" font-weight="700" letter-spacing="-1.5" fill="${theme.brand}">${escapeXml(t.brand)}</text>
  <text x="${cx}" y="${issueY}" text-anchor="middle" font-family="Arial, ${FONT}" font-size="${issueSize}" font-weight="500" letter-spacing="3" fill="${theme.issue}">${escapeXml(t.issue)}</text>
</svg>`);
  const bytes = await sharp(svg).jpeg({ quality: 88 }).toBuffer();
  return { bytes, type: 'image/jpeg', ext: '.jpg', texts: t, size: S, theme: theme.id };
}

/** 微信裁剪坐标：左宽图 2.35:1，右方图 1:1 */
export function coverCropCoords(wideW = COVER_WIDTH, squareW = COVER_SQUARE) {
  const split = wideW / (wideW + squareW);
  const f = (n) => String(Number(n.toFixed(6)));
  return {
    pic_crop_235_1: `0_0_${f(split)}_1`,
    pic_crop_1_1: `${f(split)}_0_1_1`,
  };
}

/**
 * 上传用：左 900×383 模板大图 + 右 383×383 固定方图横向拼接。
 * 草稿里用 crops 指定左=宽封面、右=方缩略图。
 */
export async function stitchCoverForWechat({
  template,
  texts = {},
  imageBytes = null,
  squareTheme = DEFAULT_SQUARE_THEME,
} = {}) {
  const wide = await renderCover({ template, texts, imageBytes });
  const square = await renderSquareThumb(texts, squareTheme);
  const squareBuf = await sharp(square.bytes)
    .resize(COVER_SQUARE, COVER_SQUARE, { fit: 'fill' })
    .jpeg({ quality: 88 })
    .toBuffer();
  const bytes = await sharp(wide.bytes)
    .extend({ right: COVER_SQUARE, background: { r: 24, g: 32, b: 32 } })
    .composite([{ input: squareBuf, left: COVER_WIDTH, top: 0 }])
    .jpeg({ quality: 88 })
    .toBuffer();
  return {
    bytes,
    type: 'image/jpeg',
    ext: '.jpg',
    template: wide.template,
    squareTheme: square.theme,
    texts: wide.texts,
    crops: coverCropCoords(),
    wideBytes: wide.bytes,
    squareBytes: squareBuf,
  };
}

export function firstIssueImage(issueId) {
  const dir = path.join(root, 'images', issueId);
  if (!fs.existsSync(dir)) return null;
  const file = fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort()[0];
  if (!file) return null;
  return { rel: path.join('images', issueId, file), bytes: fs.readFileSync(path.join(dir, file)) };
}

export function loadIssueTexts(issueId) {
  const mdPath = path.join(root, 'content', `hello-r-${issueId}.md`);
  const md = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : '';
  return textsFromIssueMd(md, issueId);
}

async function writeJpeg(file, bytes) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}

async function buildContactSheet(images, cols, cellW, cellH, labels) {
  const rows = Math.ceil(images.length / cols);
  const labelH = 28;
  const W = cols * cellW;
  const H = rows * (cellH + labelH);
  const composites = [];
  const labelSvgs = [];
  for (let i = 0; i < images.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const resized = await sharp(images[i]).resize(cellW, cellH, { fit: 'cover', position: 'centre' }).jpeg().toBuffer();
    composites.push({ input: resized, left: col * cellW, top: row * (cellH + labelH) });
    labelSvgs.push(`<text x="${col * cellW + 8}" y="${row * (cellH + labelH) + cellH + 18}" font-family="${FONT}" font-size="13" fill="#234">${escapeXml(labels[i] || '')}</text>`);
  }
  const bg = await sharp({ create: { width: W, height: H, channels: 3, background: '#eef1f3' } }).png().toBuffer();
  return sharp(bg).composite([
    ...composites,
    { input: Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${labelSvgs.join('')}</svg>`), top: 0, left: 0 },
  ]).jpeg({ quality: 85 }).toBuffer();
}

async function cmdPreviewAll() {
  if (fs.existsSync(OUT_DIR)) {
    for (const name of fs.readdirSync(OUT_DIR)) fs.rmSync(path.join(OUT_DIR, name), { recursive: true, force: true });
  }
  const issues = ['0001', '0002', '0003', '0004', '0005', '0006', '0007', '0008'];
  const report = [];
  for (const tpl of COVER_TEMPLATES) {
    const dir = path.join(OUT_DIR, tpl.id);
    fs.mkdirSync(dir, { recursive: true });
    const thumbs = [];
    const labels = [];
    for (const id of issues) {
      const texts = loadIssueTexts(id);
      const img = firstIssueImage(id);
      const cover = await renderCover({ template: tpl.id, texts, imageBytes: img?.bytes || null });
      await writeJpeg(path.join(dir, `${id}.jpg`), cover.bytes);
      const meta = await sharp(cover.bytes).metadata();
      const ok = meta.width === COVER_WIDTH && meta.height === COVER_HEIGHT && cover.bytes.length > 2000;
      report.push({ template: tpl.id, issue: id, ok, bytes: cover.bytes.length });
      thumbs.push(cover.bytes);
      labels.push(`${id} · ${texts.issue}`);
      if (!ok) console.error(`FAIL ${tpl.id}/${id}`);
    }
    await writeJpeg(path.join(OUT_DIR, `${tpl.id}__board.jpg`), await buildContactSheet(thumbs, 4, 320, 136, labels));
    console.log(`ok ${tpl.id} × ${issues.length}`);
  }
  // 固定方图主题板 + 默认主题各期 + 拼接样例
  const sqDir = path.join(OUT_DIR, '_square');
  const pairDir = path.join(OUT_DIR, '_pair');
  const themeThumbs = [];
  const themeLabels = [];
  const sampleTexts = loadIssueTexts('0008');
  for (const th of SQUARE_THEMES) {
    const sq = await renderSquareThumb(sampleTexts, th.id);
    await writeJpeg(path.join(sqDir, `_theme-${th.id}.jpg`), sq.bytes);
    themeThumbs.push(sq.bytes);
    themeLabels.push(th.id);
  }
  await writeJpeg(path.join(OUT_DIR, '_square__themes.jpg'), await buildContactSheet(themeThumbs, 3, 180, 180, themeLabels));

  const sqThumbs = [];
  const sqLabels = [];
  for (const id of issues) {
    const texts = loadIssueTexts(id);
    const sq = await renderSquareThumb(texts, DEFAULT_SQUARE_THEME);
    await writeJpeg(path.join(sqDir, `${id}.jpg`), sq.bytes);
    sqThumbs.push(sq.bytes);
    sqLabels.push(`${id} · ${texts.issue}`);
    const pair = await stitchCoverForWechat({
      template: 'photocard',
      texts,
      imageBytes: firstIssueImage(id)?.bytes || null,
      squareTheme: DEFAULT_SQUARE_THEME,
    });
    await writeJpeg(path.join(pairDir, `${id}.jpg`), pair.bytes);
  }
  await writeJpeg(path.join(OUT_DIR, '_square__board.jpg'), await buildContactSheet(sqThumbs, 4, 160, 160, sqLabels));
  fs.writeFileSync(
    path.join(OUT_DIR, 'crops.json'),
    JSON.stringify(
      {
        ...coverCropCoords(),
        uploadSize: `${COVER_UPLOAD_WIDTH}x${COVER_HEIGHT}`,
        squareTheme: DEFAULT_SQUARE_THEME,
        squareThemes: listSquareThemes(),
      },
      null,
      2,
    ),
  );
  const failed = report.filter((r) => !r.ok);
  fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify({ failed: failed.length, report }, null, 2));
  console.log(`preview-all → ${OUT_DIR}  failed=${failed.length}  (+square themes +pair)`);
  if (failed.length) process.exitCode = 1;
}

async function cmdStress() {
  const cases = [
    { name: 'short', texts: { brand: 'HelloR', issueId: '1', issue: '第1期', subtitle: '短题' } },
    { name: 'normal', texts: { brand: 'HelloR', issueId: '8', subtitle: 'Prism作图与相关图' } },
    { name: 'long-sub', texts: { brand: 'HelloR', issueId: '8', subtitle: 'Prism作图、相关图、分布图与流行病手册长标题压力测试' } },
    { name: 'long-issue', texts: { brand: 'HelloR', issueId: '128', issue: '第128期特别篇', subtitle: '出版图与ROC' } },
    { name: 'long-brand', texts: { brand: 'HelloR Weekly', issueId: '8', subtitle: '表格与缺测' } },
  ];
  const img = firstIssueImage('0008')?.bytes || null;
  for (const tpl of COVER_TEMPLATES) {
    for (const c of cases) {
      const cover = await renderCover({ template: tpl.id, texts: c.texts, imageBytes: img });
      await writeJpeg(path.join(OUT_DIR, '_stress', tpl.id, `${c.name}.jpg`), cover.bytes);
      const meta = await sharp(cover.bytes).metadata();
      if (meta.width !== COVER_WIDTH || meta.height !== COVER_HEIGHT) {
        console.error(`stress FAIL ${tpl.id}/${c.name}`, meta);
        process.exitCode = 1;
      }
    }
    console.log(`stress ok ${tpl.id}`);
  }
}

async function main(argv) {
  const [cmd, a, b, c] = argv;
  if (!cmd || cmd === 'list') {
    console.log('宽图模板:');
    for (const t of listCoverTemplates()) {
      const mode = t.imageMode ? `img:${t.imageMode}` : 'no-img';
      console.log(`  ${t.id.padEnd(14)} ${mode.padEnd(16)} ${t.name}  ← ${t.source}`);
    }
    console.log(`方图主题 (默认 ${DEFAULT_SQUARE_THEME}):`);
    for (const t of listSquareThemes()) {
      console.log(`  ${t.id.padEnd(14)} ${t.bright ? '亮色' : '暗色'}  ${t.name}`);
    }
    return;
  }
  if (cmd === 'preview-all') return cmdPreviewAll();
  if (cmd === 'stress') return cmdStress();
  if (cmd === 'render-square') {
    const theme = a || DEFAULT_SQUARE_THEME;
    const issueId = (b || '0008').padStart(4, '0');
    const sq = await renderSquareThumb(loadIssueTexts(issueId), theme);
    const out = path.join(OUT_DIR, `_square`, `${theme}-${issueId}.jpg`);
    await writeJpeg(out, sq.bytes);
    console.log(out);
    return;
  }
  if (cmd === 'render') {
    const template = a || 'swiss';
    const issueId = (b || '0008').padStart(4, '0');
    const squareTheme = c || DEFAULT_SQUARE_THEME;
    const cover = await renderCover({
      template,
      texts: loadIssueTexts(issueId),
      imageBytes: firstIssueImage(issueId)?.bytes || null,
    });
    const out = path.join(OUT_DIR, `${template}-${issueId}.jpg`);
    await writeJpeg(out, cover.bytes);
    const pair = await stitchCoverForWechat({
      template,
      texts: loadIssueTexts(issueId),
      imageBytes: firstIssueImage(issueId)?.bytes || null,
      squareTheme,
    });
    const pairOut = path.join(OUT_DIR, `_pair`, `${template}-${squareTheme}-${issueId}.jpg`);
    await writeJpeg(pairOut, pair.bytes);
    console.log(out);
    console.log(pairOut);
    return;
  }
  console.error('用法: list | render <template> [issue] [squareTheme] | render-square [theme] [issue] | preview-all | stress');
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
