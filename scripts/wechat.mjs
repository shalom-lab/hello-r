import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = 'epi-stats';

export function issueId(value) {
  const raw = String(value || '').trim();
  const m = raw.match(/^(?:hello-r-)?(\d{1,4})$/i);
  if (!m) throw new Error('期号应为 0008 或 hello-r-0008');
  return m[1].padStart(4, '0');
}

export function titleOf(md) {
  const m = md.match(/^#\s+(.+)$/m);
  return (m ? m[1] : '').replace(/\s+/g, ' ').trim().slice(0, 64);
}

export function digestOf(md) {
  const body = md.replace(/^# .+\r?\n/, '');
  const para = body.split(/\n{2,}/).map(s => s.trim()).find(s => s && !/^#{1,6} /.test(s) && !/^[-*] /.test(s) && !/^!\[/.test(s) && !/^---+$/.test(s));
  return (para || titleOf(md)).replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 120);
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  const parts = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    parts.push(escapeHtml(s.slice(last, m.index)));
    const token = m[0];
    if (token.startsWith('`')) parts.push(`<code>${escapeHtml(token.slice(1, -1))}</code>`);
    else if (token.startsWith('**')) parts.push(`<strong>${escapeHtml(token.slice(2, -2))}</strong>`);
    else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (/^https?:\/\//i.test(link[2])) parts.push(`<a href="${escapeHtml(link[2])}">${escapeHtml(link[1])}</a>`);
      else parts.push(escapeHtml(link[1]));
    }
    last = m.index + token.length;
  }
  parts.push(escapeHtml(s.slice(last)));
  return parts.join('');
}

export function toHtml(md) {
  const body = md.replace(/^# .+\r?\n/, '').trim();
  return body.split(/\n{2,}/).map(block => {
    const lines = block.split(/\r?\n/);
    if (lines.length === 1 && /^---+$/.test(lines[0])) return '<hr>';
    if (lines.length === 1) {
      const img = lines[0].match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (img) return `<p><img src="${img[2]}" alt="${escapeHtml(img[1])}" style="max-width:100%;height:auto;"></p>`;
    }
    if (lines.every(l => /^[-*] /.test(l))) {
      return `<ul>${lines.map(l => `<li>${inline(l.replace(/^[-*] /, ''))}</li>`).join('')}</ul>`;
    }
    if (/^### /.test(lines[0])) {
      const rest = lines.slice(1).filter(Boolean);
      return `<h3>${inline(lines[0].slice(4))}</h3>${rest.length ? `<p>${inline(rest.join('\n'))}</p>` : ''}`;
    }
    if (/^## /.test(lines[0])) {
      const rest = lines.slice(1).filter(Boolean);
      return `<h2>${inline(lines[0].slice(3))}</h2>${rest.length ? `<p>${inline(rest.join('\n'))}</p>` : ''}`;
    }
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}

export function imageSrcs(html) {
  return [...html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g)].map(m => m[1]);
}

export function payload(issue, html, thumb) {
  if (!thumb) throw new Error('图文需要封面 thumb_media_id');
  return {
    articles: [{
      article_type: 'news',
      title: issue.title,
      author: 'R语言与可视化',
      digest: issue.digest,
      content: html,
      content_source_url: '',
      thumb_media_id: thumb,
      need_open_comment: 1,
      only_fans_can_comment: 0,
    }],
  };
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
  const contentDir = path.join(root, 'content');
  const statePath = path.join(root, 'wechat', 'state.json');
  const store = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
  const issues = listIssues(contentDir);
  const issue = selectIssue(issues, store, mode, wanted);
  if (!issue) { console.log('没有待处理的期号'); return; }
  const html = toHtml(issue.md);
  const srcs = imageSrcs(html);
  const files = srcs.map(src => {
    const file = path.resolve(contentDir, src);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) throw new Error(`找不到图片 ${src}`);
    return { src, file, rel: path.relative(root, file), bytes: fs.readFileSync(file), type: mimeOf(file) };
  });
  if (mode === 'preview') {
    console.log(JSON.stringify({
      id: issue.id,
      title: issue.title,
      digest: issue.digest,
      article_type: 'news',
      images: files.map(f => f.rel),
      html,
    }, null, 2));
    return;
  }
  const state = store[issue.id] ||= {};
  const save = () => {
    fs.writeFileSync(`${statePath}.tmp`, JSON.stringify(store, null, 2) + '\n');
    fs.renameSync(`${statePath}.tmp`, statePath);
  };
  if (mode === 'draft' && state.media_id) { console.log(`${issue.id}: 草稿已存在`); return; }
  if (mode === 'mass' && state.msg_id) { console.log(`${issue.id}: 已提交群发`); return; }
  if (state.pending) throw new Error('上次请求结果不确定，请在微信后台核对并处理 wechat/state.json 的 pending 后再运行');
  if (mode === 'mass') {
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
  } else {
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
    const cover = files.find(f => f.type !== 'image/gif') || files[0];
    if (!cover) throw new Error('这一期没有可用于封面的图片');
    const coverHash = createHash('sha256').update(cover.bytes).digest('hex');
    let thumb = state.cover?.hash === coverHash ? state.cover.media_id : '';
    if (!thumb) {
      const result = await uploadForm(`https://api.weixin.qq.com/cgi-bin/material/add_material?type=image&access_token=${tokenQ}`, cover.bytes, `cover${path.extname(cover.file)}`, cover.type);
      if (!result.media_id) throw new Error('封面未返回 media_id');
      thumb = result.media_id;
      state.cover = { hash: coverHash, media_id: thumb, file: cover.rel };
      save();
    }
    const body = payload(issue, htmlOut, thumb);
    state.pending = 'draft'; save();
    const result = await json(`https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${tokenQ}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!result.media_id) throw new Error('草稿未返回 media_id');
    Object.assign(state, { media_id: result.media_id, drafted_at: new Date().toISOString() });
  }
  delete state.pending; save();
  console.log(`${issue.id}: ${mode} 完成${mode === 'mass' ? `（msg_id=${state.msg_id}）` : `（media_id=${state.media_id}）`}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
