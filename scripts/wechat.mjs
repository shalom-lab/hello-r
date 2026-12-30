import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { batchConvert } from 'markmuse-wechat/converter';
import {
  COVER_WIDTH as COVER_W,
  COVER_HEIGHT as COVER_H,
  stitchCoverForWechat,
  getCoverTemplate,
  listCoverTemplates,
  listSquareThemes,
  getSquareTheme,
  textsFromIssueMd,
} from './cover-maker.mjs';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = 'epi-stats';
const TOC_FILE = path.join(root, 'toc', '混合-for图文.html');
const THEME_DIR = path.join(root, 'wechat', 'themes');
const META_KEY = '_meta';
export const COVER_WIDTH = COVER_W;
export const COVER_HEIGHT = COVER_H;
/** 默认封面模板；可用环境变量 HELLO_R_COVER_TEMPLATE 强制指定。 */
export const DEFAULT_COVER_TEMPLATE = process.env.HELLO_R_COVER_TEMPLATE || 'photocard';
/** 默认方图主题；可用环境变量 HELLO_R_SQUARE_THEME 强制指定。 */
export const DEFAULT_SQUARE_THEME = process.env.HELLO_R_SQUARE_THEME || 'dusk';

/** order=按模板/主题列表顺序轮换；random=随机搭配。 */
export function coverPickMode(env = process.env) {
  const m = String(env.HELLO_R_COVER_PICK || 'order').trim().toLowerCase();
  return m === 'random' ? 'random' : 'order';
}

function pickNextId(ids, lastId, mode = 'order') {
  if (!ids.length) throw new Error('候选列表为空');
  if (mode === 'random') return ids[Math.floor(Math.random() * ids.length)];
  const index = ids.indexOf(lastId);
  return ids[(index + 1) % ids.length];
}

/** 选宽图模板：强制 env > 按序/随机轮换。 */
export function pickCoverTemplate(store, { forced = '', mode = coverPickMode() } = {}) {
  if (forced) return getCoverTemplate(forced).id;
  const ids = listCoverTemplates().map((t) => t.id);
  return pickNextId(ids, store?.[META_KEY]?.lastCoverTemplate || '', mode);
}

/** 选方图主题：强制 env > 按序/随机轮换。 */
export function pickSquareThemeId(store, { forced = '', mode = coverPickMode() } = {}) {
  if (forced) return getSquareTheme(forced).id;
  const ids = listSquareThemes().map((t) => t.id);
  return pickNextId(ids, store?.[META_KEY]?.lastSquareTheme || '', mode);
}

/** 无图时从当前模板起找下一张不需要首图的模板。 */
export function resolveCoverTemplateForAssets(templateId, hasImage) {
  const tpl = getCoverTemplate(templateId);
  if (!tpl.requiresImage || hasImage) return tpl.id;
  const ids = listCoverTemplates().map((t) => t.id);
  const start = Math.max(0, ids.indexOf(templateId));
  for (let i = 1; i <= ids.length; i++) {
    const id = ids[(start + i) % ids.length];
    if (!getCoverTemplate(id).requiresImage) return id;
  }
  return templateId;
}

export function issueId(value) {
  const raw = String(value || '').trim();
  const m = raw.match(/^(?:hello-r-)?(\d{1,4})$/i);
  if (!m) throw new Error('期号应为 0008 或 hello-r-0008');
  return m[1].padStart(4, '0');
}

/** 公众号标题：去掉 HelloR 前缀，保留「第NNN期｜看点」，更短更好点开。 */
export function titleOf(md) {
  const m = md.match(/^#\s+(.+)$/m);
  let title = (m ? m[1] : '').replace(/\s+/g, ' ').trim();
  title = title.replace(/^HelloR\s*/i, '');
  return title.slice(0, 64);
}

/** 封面上条文案，如 HelloR 第008期 */
export function coverBannerText(id) {
  const n = String(Number(issueId(id)));
  return `HelloR 第${n.padStart(3, '0')}期`;
}

/**
 * 封面：委托 scripts/cover-maker.mjs。
 * bannerText 兼容旧调用（如「HelloR 第008期」）；可传 texts/template/md。
 */
export async function makeCoverImage(bytes, bannerText, opts = {}) {
  const template = opts.template || DEFAULT_COVER_TEMPLATE;
  const tpl = getCoverTemplate(template);
  let texts = opts.texts;
  if (!texts && opts.md) texts = textsFromIssueMd(opts.md, opts.issueId);
  if (!texts) {
    const issue = String(bannerText || '').replace(/^HelloR\s*/i, '').trim() || '第001期';
    texts = { brand: 'HelloR', issue, subtitle: opts.subtitle || '', series: 'R语言与可视化' };
  }
  const imageBytes = tpl.requiresImage ? (bytes || null) : null;
  const squareTheme = opts.squareTheme || DEFAULT_SQUARE_THEME;
  // 左宽图 + 右固定方图拼接；crops 供草稿 pic_crop_* 使用
  const cover = await stitchCoverForWechat({ template, texts, imageBytes, squareTheme });
  return {
    bytes: cover.bytes,
    type: cover.type,
    ext: cover.ext,
    template: cover.template,
    squareTheme: cover.squareTheme,
    crops: cover.crops,
  };
}

export function digestOf(md) {
  const body = md.replace(/^# .+\r?\n/, '');
  const para = body.split(/\n{2,}/).map(s => s.trim()).find(s => s && !/^#{1,6} /.test(s) && !/^[-*] /.test(s) && !/^!\[/.test(s) && !/^---+$/.test(s));
  return (para || titleOf(md)).replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** 开场走引用块；与正文同一 markmuse 主题（batchConvert 同 css）。关键句在排版后改成主题色浅底，不加粗。 */
export const OPENING_MD = [
  '> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。',
  '>',
  '> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`',
  '>',
  '> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`',
].join('\n');

export const FOOTER_MD = '欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。\n';

/** 统一开场白：替换文首到第一个二级标题之前的段落。 */
export function replaceOpening(md) {
  const m = md.match(/^(#\s+[^\n]+\r?\n+)/);
  const head = m ? m[1] : '';
  const body = m ? md.slice(m[0].length) : md;
  const next = body.replace(/^[\s\S]*?(?=^## )/m, `${OPENING_MD}\n\n`);
  return head + next;
}

/** 去掉文首栏目「## 目录」块（微信锚点无效）。 */
export function stripSectionToc(md) {
  return md.replace(/^## 目录[^\n]*\r?\n(?:(?:\s*[-*]|\s*\d+[.)])[^\n]*\r?\n)*/m, '');
}

/** 去掉「## 内容」，其下栏目 ### 升为二级标题。 */
export function promoteContentHeadings(md) {
  return md
    .replace(/^## 内容[^\n]*\r?\n+/m, '')
    .replace(/^### /gm, '## ');
}

/** 去掉 Markdown 里 --- 及之后（下期预告/落款改由脚本拼接）。 */
export function stripAfterRule(md) {
  return md.replace(/\r?\n---+\s*\r?\n[\s\S]*$/, '\n');
}

/** 仓库/文档等资源行：标签下一行用 code 包 URL，方便长按复制。 */
export function expandResourceLinkLines(md) {
  return md.replace(
    /^[ \t]*\[([^\]]+)\]\((https?:\/\/[^)]+)\)(?:[ \t]*[·•|][ \t]*\[([^\]]+)\]\((https?:\/\/[^)]+)\))*[ \t]*$/gm,
    (line) => {
      const chunks = [];
      for (const m of line.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g)) {
        chunks.push(`${m[1]}：\n\`${m[2]}\``);
      }
      return chunks.join('\n\n');
    },
  );
}

function rewriteLink(label, href) {
  const text = String(label || '').trim();
  const url = String(href || '').trim();
  if (!url || url.startsWith('#') || !/^https?:\/\//i.test(url)) return text;
  if (/^(仓库|文档|在线书|主页|官网)$/.test(text)) return `${text}：\n\`${url}\``;
  return `**${text}**`;
}

/** 外链改成可复制纯文本；页内锚点只留文案。不改图片 `![alt](src)`。 */
export function plainLinks(md) {
  return md.replace(/(^|[^!])\[([^\]]+)\]\(([^)]+)\)/g, (_, prefix, label, href) => `${prefix}${rewriteLink(label, href)}`);
}

export function prepareMarkdown(md) {
  let text = replaceOpening(md.replace(/^\uFEFF/, ''));
  text = text.replace(/^#\s+[^\n]+\r?\n+/, '');
  text = stripSectionToc(text);
  text = promoteContentHeadings(text);
  text = stripAfterRule(text);
  text = expandResourceLinkLines(text);
  text = plainLinks(text);
  return text.trim() + '\n';
}

export function listThemes(themeDir = THEME_DIR) {
  if (!fs.existsSync(themeDir)) throw new Error(`找不到主题目录 ${themeDir}`);
  return fs.readdirSync(themeDir)
    .filter(name => name.endsWith('.css'))
    .sort((a, b) => (a === 'default.css' ? -1 : b === 'default.css' ? 1 : a.localeCompare(b)))
    .map(name => {
      const id = name.slice(0, -4);
      return { id, file: name, css: fs.readFileSync(path.join(themeDir, name), 'utf8') };
    });
}

export function resolveTheme(themeId, themeDir = THEME_DIR) {
  const wanted = String(themeId || '').trim();
  const themes = listThemes(themeDir);
  const hit = themes.find(t => t.id === wanted);
  if (!hit) throw new Error(`未知主题 ${wanted}，见 wechat/themes/`);
  return hit;
}

/** 按主题文件名顺序轮换到下一个。 */
export function pickNextTheme(store, themeDir = THEME_DIR) {
  const themes = listThemes(themeDir);
  if (!themes.length) throw new Error('wechat/themes/ 下没有可用主题');
  const last = store?.[META_KEY]?.lastTheme || '';
  const index = themes.findIndex(t => t.id === last);
  return themes[(index + 1) % themes.length];
}

export function loadTocHtml(tocPath = TOC_FILE) {
  if (!fs.existsSync(tocPath)) return '';
  return fs.readFileSync(tocPath, 'utf8').trim();
}

const OPENING_HIGHLIGHTS = [
  '只有先看见一种可能，才会在遇到问题时想到这种可能。',
  '让今天的偶然遇见，成为日后解决问题的灵感。',
];

function cssColorToHex(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(text)) return text;
  const m = text.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!m) return '';
  return '#' + [m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('');
}

function hexToRgba(hex, alpha) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (!Number.isFinite(n)) return `rgba(0, 140, 168, ${alpha})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** 取当期微信主题的强调色，优先用行内代码颜色。 */
export function themeAccent(css) {
  const text = String(css || '');
  const code = text.match(/#markmuse p code,\s*#markmuse li code\s*\{([^}]*)\}/) || text.match(/#markmuse code\s*\{([^}]*)\}/);
  const codeColor = code && code[1].match(/(?:^|;)\s*color:\s*([^;]+)/);
  const fromCode = codeColor && cssColorToHex(codeColor[1]);
  if (fromCode) return fromCode;
  const quote = text.match(/#markmuse blockquote\s*\{([^}]*)\}/);
  const border = quote && quote[1].match(/border-left:\s*[^;]*?(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/);
  const fromBorder = border && cssColorToHex(border[1]);
  if (fromBorder) return fromBorder;
  const strong = text.match(/#markmuse strong\s*\{([^}]*)\}/);
  const strongColor = strong && strong[1].match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/);
  return (strongColor && cssColorToHex(strongColor[0])) || '#008ca8';
}

/** 微信排版后处理：开篇两句警句去掉行内代码样式，改成主题色文字加铺满字高的浅底。 */
export function styleOpeningHighlights(html, themeCss) {
  const accent = themeAccent(themeCss);
  const wash = hexToRgba(accent, 0.16);
  const style = `font-weight:400;color:${accent};background-color:${wash};padding:0.12em 0.32em;border-radius:4px;box-decoration-break:clone;-webkit-box-decoration-break:clone;`;
  return String(html || '').replace(/<code\b[^>]*>([\s\S]*?)<\/code>/g, (all, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    if (!OPENING_HIGHLIGHTS.includes(text)) return all;
    return `<span style="${style}">${inner}</span>`;
  });
}

/** Markdown → markmuse-wechat（Playwright）排版；文末拼 toc，再拼固定关注语引用块。 */
export async function convertIssueMarkdown(markdown, themeCss, { tocHtml = loadTocHtml() } = {}) {
  const prepared = prepareMarkdown(markdown);
  const footerMd = `> ${FOOTER_MD.trim()}\n`;
  const css = themeCss || '';
  const [bodyHtml, footerHtml] = await batchConvert([
    { markdown: prepared, css },
    { markdown: footerMd, css },
  ]);
  return [styleOpeningHighlights(bodyHtml, css), tocHtml, footerHtml].filter(Boolean).join('\n');
}

export function imageSrcs(html) {
  return [...html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g)].map(m => m[1]);
}

export function payload(issue, html, thumb, crops = null) {
  if (!thumb) throw new Error('图文需要封面 thumb_media_id');
  const article = {
    article_type: 'news',
    title: issue.title,
    author: 'R语言与可视化',
    digest: issue.digest,
    content: html,
    content_source_url: '',
    thumb_media_id: thumb,
    need_open_comment: 1,
    only_fans_can_comment: 0,
  };
  if (crops?.pic_crop_235_1) article.pic_crop_235_1 = crops.pic_crop_235_1;
  if (crops?.pic_crop_1_1) article.pic_crop_1_1 = crops.pic_crop_1_1;
  return { articles: [article] };
}

export function selectIssue(issues, store, mode, wanted) {
  const list = issues.slice().sort((a, b) => a.id.localeCompare(b.id));
  if (wanted) {
    const hit = list.find(p => p.id === wanted);
    if (!hit) throw new Error(`没有第 ${wanted} 期`);
    return hit;
  }
  return list.find(p => {
    const s = store[p.id] || {};
    if (mode === 'mass') return s.media_id && !s.msg_id;
    return !s.media_id;
  });
}

export function listIssues(contentDir) {
  return fs.readdirSync(contentDir)
    .filter(f => /^hello-r-\d{4}\.md$/.test(f))
    .map(file => {
      const id = file.match(/(\d{4})/)[1];
      const md = fs.readFileSync(path.join(contentDir, file), 'utf8');
      return { id, file, md, title: titleOf(md), digest: digestOf(md) };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function mimeOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.gif') return 'image/gif';
  throw new Error(`不支持的图片类型：${file}`);
}

function isLocalImageSrc(src) {
  return src && !/^https?:\/\//i.test(src) && !src.startsWith('data:');
}

async function json(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.errcode) throw new Error(`接口失败 HTTP ${response.status}, code ${data.errcode || 'unknown'}${data.errmsg ? `: ${data.errmsg}` : ''}`);
  return data;
}

async function uploadForm(url, bytes, filename, type) {
  const form = new FormData();
  form.append('media', new Blob([bytes], { type }), filename);
  return json(url, { method: 'POST', body: form });
}

export async function main() {
  const envPath = path.join(root, 'wechat', '.env');
  if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
  const mode = process.argv[2] || 'preview';
  if (!['preview', 'draft', 'mass'].includes(mode)) throw new Error('mode: preview/draft/mass');
  const wanted = process.argv[3] ? issueId(process.argv[3]) : (process.env.ISSUE_ID ? issueId(process.env.ISSUE_ID) : '');
  const themeArg = String(process.argv[4] || process.env.THEME_ID || '').trim();
  const contentDir = path.join(root, 'content');
  const statePath = path.join(root, 'wechat', 'state.json');
  const store = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
  const issues = listIssues(contentDir);
  const issue = selectIssue(issues, store, mode, wanted);
  if (!issue) { console.log('没有待处理的期号'); return; }

  const state = store[issue.id] ||= {};
  const save = () => {
    fs.writeFileSync(`${statePath}.tmp`, JSON.stringify(store, null, 2) + '\n');
    fs.renameSync(`${statePath}.tmp`, statePath);
  };

  // 群发只消费已有草稿 media_id，不排版、不生成封面、不启动 Playwright。
  if (mode === 'mass') {
    if (state.msg_id) { console.log(`${issue.id}: 已提交群发`); return; }
    if (state.pending) throw new Error('上次请求结果不确定，请在微信后台核对并处理 wechat/state.json 的 pending 后再运行');
    if (!state.media_id) throw new Error('必须先保存草稿');
    const relayUrl = process.env.RELAY_URL;
    const relayKey = process.env.RELAY_API_KEY;
    if (!relayUrl || !relayKey) throw new Error('群发需要配置 RELAY_URL / RELAY_API_KEY');
    state.pending = 'mass'; save();
    const response = await fetch(`${relayUrl.replace(/\/$/, '')}/v1/mass/sendall`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${relayKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: APP, media_id: state.media_id, clientmsgid: `hellor-${issue.id}` }),
      signal: AbortSignal.timeout(60000),
    });
    const relay = await response.json().catch(() => ({}));
    if (!response.ok || relay.ok === false) throw new Error(`群发中转失败 HTTP ${response.status}`);
    const result = relay.wechat || {};
    if (result.errcode) throw new Error(`微信群发错误 ${result.errcode}: ${result.errmsg || ''}`);
    if (result.msg_id == null) throw new Error('群发未返回 msg_id');
    Object.assign(state, { msg_id: result.msg_id, msg_data_id: result.msg_data_id || null, mass_sent_at: new Date().toISOString() });
    delete state.pending; save();
    console.log(`${issue.id}: mass 完成（msg_id=${state.msg_id}）`);
    return;
  }

  const theme = themeArg ? resolveTheme(themeArg) : pickNextTheme(store);
  const tocHtml = loadTocHtml();
  const html = await convertIssueMarkdown(issue.md, theme.css, { tocHtml });
  const srcs = imageSrcs(html).filter(isLocalImageSrc);
  const files = srcs.map(src => {
    const file = path.resolve(contentDir, src);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) throw new Error(`找不到图片 ${src}`);
    return { src, file, rel: path.relative(root, file), bytes: fs.readFileSync(file), type: mimeOf(file) };
  });

  const coverSource = files.find(f => f.type !== 'image/gif') || files[0];
  const banner = coverBannerText(issue.id);
  const pickMode = coverPickMode();
  let coverTemplate = pickCoverTemplate(store, {
    forced: process.env.HELLO_R_COVER_TEMPLATE || '',
    mode: pickMode,
  });
  coverTemplate = resolveCoverTemplateForAssets(coverTemplate, Boolean(coverSource));
  const squareTheme = pickSquareThemeId(store, {
    forced: process.env.HELLO_R_SQUARE_THEME || '',
    mode: pickMode,
  });
  const coverTpl = getCoverTemplate(coverTemplate);
  const coverBuilt = (!coverTpl.requiresImage || coverSource)
    ? await makeCoverImage(coverSource?.bytes || null, banner, {
      template: coverTemplate,
      squareTheme,
      md: issue.md,
      issueId: issue.id,
    })
    : null;

  if (mode === 'preview') {
    console.log(JSON.stringify({
      id: issue.id,
      title: issue.title,
      digest: issue.digest,
      theme: theme.id,
      cover_template: coverTemplate,
      square_theme: squareTheme,
      cover_pick: pickMode,
      cover_banner: banner,
      cover_from: coverSource?.rel || null,
      article_type: 'news',
      toc: Boolean(tocHtml),
      images: files.map(f => f.rel),
      html,
    }, null, 2));
    return;
  }

  if (mode === 'draft' && state.media_id) { console.log(`${issue.id}: 草稿已存在`); return; }
  if (state.pending) throw new Error('上次请求结果不确定，请在微信后台核对并处理 wechat/state.json 的 pending 后再运行');

  const base = process.env.TOKEN_CENTER_URL;
  const key = process.env.TOKEN_CENTER_API_KEY;
  if (!base || !key) throw new Error('缺少 TOKEN_CENTER_URL / TOKEN_CENTER_API_KEY');
  const endpoint = `${base.replace(/\/$/, '')}/access_token/${APP}`;
  const headers = { 'X-Api-Key': key };
  let token = await json(endpoint, { headers });
  if (token.expired) token = await json(endpoint, { method: 'POST', headers });
  if (!token.access_token || token.expired) throw new Error('中控未返回有效 token');
  const tokenQ = encodeURIComponent(token.access_token);
  state.images ||= {};
  let htmlOut = html;
  for (const img of files) {
    const hash = createHash('sha256').update(img.bytes).digest('hex');
    let url = state.images[img.rel]?.hash === hash ? state.images[img.rel].url : '';
    if (!url) {
      const result = await uploadForm(`https://api.weixin.qq.com/cgi-bin/media/uploadimg?access_token=${tokenQ}`, img.bytes, path.basename(img.file), img.type);
      if (!result.url) throw new Error(`正文图片未返回 url：${img.rel}`);
      url = result.url;
      state.images[img.rel] = { hash, url };
      save();
    }
    htmlOut = htmlOut.replaceAll(`src="${img.src}"`, `src="${url}"`);
  }
  if (!coverBuilt) {
    throw new Error(coverTpl.requiresImage
      ? '这一期没有可用于封面的图片（或改用 HELLO_R_COVER_TEMPLATE=swiss / signal / minimal 等无图模板）'
      : '封面生成失败');
  }
  const coverHash = createHash('sha256').update(coverBuilt.bytes).digest('hex');
  let thumb = state.cover?.hash === coverHash ? state.cover.media_id : '';
  if (!thumb) {
    const result = await uploadForm(
      `https://api.weixin.qq.com/cgi-bin/material/add_material?type=image&access_token=${tokenQ}`,
      coverBuilt.bytes,
      `cover${coverBuilt.ext}`,
      coverBuilt.type,
    );
    if (!result.media_id) throw new Error('封面未返回 media_id');
    thumb = result.media_id;
    state.cover = {
      hash: coverHash,
      media_id: thumb,
      file: coverSource?.rel || null,
      banner,
      template: coverBuilt.template || coverTemplate,
      squareTheme: coverBuilt.squareTheme || squareTheme,
    };
    save();
  }
  const body = payload(issue, htmlOut, thumb, coverBuilt.crops || null);
  state.pending = 'draft'; save();
  const result = await json(`https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${tokenQ}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!result.media_id) throw new Error('草稿未返回 media_id');
  Object.assign(state, {
    media_id: result.media_id,
    drafted_at: new Date().toISOString(),
    theme: theme.id,
    cover_template: coverBuilt.template || coverTemplate,
    square_theme: coverBuilt.squareTheme || squareTheme,
  });
  store[META_KEY] = {
    ...(store[META_KEY] || {}),
    lastTheme: theme.id,
    lastCoverTemplate: coverBuilt.template || coverTemplate,
    lastSquareTheme: coverBuilt.squareTheme || squareTheme,
  };
  delete state.pending; save();
  console.log(
    `${issue.id}: draft 完成（media_id=${state.media_id}, body=${theme.id}, cover=${state.cover_template || coverTemplate}+${state.square_theme || squareTheme}）`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
