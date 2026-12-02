import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  issueId,
  titleOf,
  digestOf,
  coverBannerText,
  makeCoverImage,
  stripSectionToc,
  promoteContentHeadings,
  stripAfterRule,
  expandResourceLinkLines,
  plainLinks,
  prepareMarkdown,
  replaceOpening,
  pickNextTheme,
  pickCoverTemplate,
  pickSquareThemeId,
  resolveCoverTemplateForAssets,
  coverPickMode,
  resolveTheme,
  loadTocHtml,
  imageSrcs,
  payload,
  selectIssue,
  convertIssueMarkdown,
  OPENING_MD,
  FOOTER_MD,
  root,
} from './wechat.mjs';

const sampleMd = [
  '# 标题',
  '',
  '欢迎来到 **HelloR**。',
  '',
  '## 目录',
  '',
  '- [可视化](#可视化)',
  '- [开源书](#开源书)',
  '',
  '## 内容',
  '',
  '### 可视化',
  '',
  '1、[ggprism](https://github.com/csdaw/ggprism)：说明 `theme_prism()`。',
  '',
  '[仓库](https://github.com/csdaw/ggprism) · [文档](https://csdaw.github.io/ggprism/)',
  '',
  '![ggprism](../images/0008/ggprism.png)',
  '',
  '---',
  '',
  '**下期预告**：不要进微信稿。',
  '',
  '欢迎关注公众号「**R语言与可视化**」。',
  '',
].join('\n');

async function chromiumReady() {
  try {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    await browser.close();
    return true;
  } catch {
    return false;
  }
}

test('期号规范化', () => {
  assert.equal(issueId('8'), '0008');
  assert.equal(issueId('hello-r-0008'), '0008');
  assert.throws(() => issueId('../x'));
});

test('标题和摘要', () => {
  const md = '# HelloR 第008期｜Prism作图\n\n欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。\n\n## 目录\n';
  assert.equal(titleOf(md), '第008期｜Prism作图');
  assert.equal(coverBannerText('0008'), 'HelloR 第008期');
  assert.equal(digestOf(md).includes('R语言与可视化'), true);
  assert.equal(digestOf(md).includes('**'), false);
});

test('开场白统一替换', () => {
  const md = '# HelloR 第008期｜x\n\n旧开场一段话。\n\n## 目录\n\n- [可视化](#可视化)\n';
  const next = replaceOpening(md);
  assert.match(next, /先看见一种可能/);
  assert.doesNotMatch(next, /旧开场一段话/);
  assert.match(next, /## 目录/);
  assert.match(OPENING_MD, /拓宽认知/);
});

test('封面顶部条叠加 HelloR 第N期', async () => {
  const src = fs.readFileSync(path.join(root, 'images', '0008', 'ggprism.png'));
  const cover = await makeCoverImage(src, coverBannerText('0008'));
  assert.equal(cover.type, 'image/jpeg');
  assert.ok(cover.bytes.length > 1000);
  assert.ok(cover.crops?.pic_crop_235_1);
  assert.ok(cover.crops?.pic_crop_1_1);
  const { default: sharp } = await import('sharp');
  const meta = await sharp(cover.bytes).metadata();
  assert.equal(meta.height, 383);
  assert.equal(meta.width, 900 + 383);
});

test('cover-maker：新视觉模板都能出 900×383', async () => {
  const { renderCover, listCoverTemplates, fitFontSize } = await import('./cover-maker.mjs');
  assert.ok(fitFontSize('很长很长的刊号特别篇', 120, 28, 12) < 28);
  const src = fs.readFileSync(path.join(root, 'images', '0008', 'ggprism.png'));
  const ids = listCoverTemplates().map((t) => t.id);
  assert.deepEqual(ids, ['photocard', 'swiss', 'signal', 'cobalt', 'paper', 'minimal', 'spectrum']);
  for (const id of ['photocard', 'swiss', 'signal', 'minimal']) {
    const cover = await renderCover({
      template: id,
      texts: { brand: 'HelloR', issueId: '8', subtitle: 'Prism作图与相关图' },
      imageBytes: src,
    });
    assert.equal(cover.type, 'image/jpeg');
    assert.ok(cover.bytes.length > 1000);
  }

  const { renderSquareThumb, listSquareThemes } = await import('./cover-maker.mjs');
  assert.deepEqual(
    listSquareThemes().map((t) => t.id),
    ['dusk', 'gold', 'sky', 'mint', 'coral', 'paper'],
  );
  const sq = await renderSquareThumb({ brand: 'HelloR', issueId: '8' }, 'gold');
  assert.equal(sq.theme, 'gold');
  assert.equal(sq.size, 383);
  assert.ok(sq.bytes.length > 1000);
});

test('预处理：去目录/内容、升标题、砍---后、资源行 code URL', () => {
  assert.doesNotMatch(stripSectionToc(sampleMd), /## 目录/);

  const promoted = promoteContentHeadings(sampleMd);
  assert.doesNotMatch(promoted, /## 内容/);
  assert.match(promoted, /^## 可视化$/m);
  assert.doesNotMatch(promoted, /^### 可视化$/m);

  assert.doesNotMatch(stripAfterRule(sampleMd), /下期预告/);
  assert.doesNotMatch(stripAfterRule(sampleMd), /欢迎关注公众号/);

  const resources = expandResourceLinkLines('[仓库](https://github.com/csdaw/ggprism) · [文档](https://csdaw.github.io/ggprism/)\n');
  assert.match(resources, /仓库：\n`https:\/\/github\.com\/csdaw\/ggprism`/);
  assert.match(resources, /文档：\n`https:\/\/csdaw\.github\.io\/ggprism\//);

  const plain = plainLinks('1、[ggprism](https://github.com/csdaw/ggprism)：说明\n');
  assert.match(plain, /1、\*\*ggprism\*\*：说明/);

  const prepared = prepareMarkdown(sampleMd);
  assert.doesNotMatch(prepared, /^# /m);
  assert.doesNotMatch(prepared, /## 目录|## 内容|下期预告/);
  assert.match(prepared, /^## 可视化$/m);
  assert.match(prepared, /仓库：\n`https:\/\/github\.com\/csdaw\/ggprism`/);
  assert.match(prepared, /!\[ggprism\]\(\.\.\/images\/0008\/ggprism\.png\)/);
});

test('主题按文件名顺序轮换', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hellor-themes-'));
  try {
    for (const name of ['default.css', 'ink.css', 'minimal.css']) {
      fs.writeFileSync(path.join(dir, name), `/* ${name} */\n`);
    }
    assert.equal(pickNextTheme({}, dir).id, 'default');
    assert.equal(pickNextTheme({ _meta: { lastTheme: 'default' } }, dir).id, 'ink');
    assert.equal(pickNextTheme({ _meta: { lastTheme: 'ink' } }, dir).id, 'minimal');
    assert.equal(pickNextTheme({ _meta: { lastTheme: 'minimal' } }, dir).id, 'default');
    assert.equal(resolveTheme('ink', dir).id, 'ink');
    assert.throws(() => resolveTheme('nope', dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('宽图+方图按序/强制/无图回退', () => {
  assert.equal(coverPickMode({ HELLO_R_COVER_PICK: 'random' }), 'random');
  assert.equal(coverPickMode({}), 'order');
  assert.equal(pickCoverTemplate({}), 'photocard');
  assert.equal(pickCoverTemplate({ _meta: { lastCoverTemplate: 'photocard' } }), 'swiss');
  assert.equal(pickCoverTemplate({}, { forced: 'cobalt' }), 'cobalt');
  assert.equal(pickSquareThemeId({}), 'dusk');
  assert.equal(pickSquareThemeId({ _meta: { lastSquareTheme: 'dusk' } }), 'gold');
  assert.equal(pickSquareThemeId({}, { forced: 'coral' }), 'coral');
  assert.equal(resolveCoverTemplateForAssets('photocard', true), 'photocard');
  assert.equal(resolveCoverTemplateForAssets('photocard', false), 'swiss');
});

test('payload 是图文 news，不是贴图 newspic', () => {
  const article = payload({ title: '标题', digest: '摘要' }, '<p>正文</p>', 'THUMB').articles[0];
  assert.equal(article.article_type, 'news');
  assert.equal(article.thumb_media_id, 'THUMB');
  assert.equal(article.image_info, undefined);
  assert.throws(() => payload({ title: 't', digest: 'd' }, '<p>x</p>', ''));
  const withCrop = payload(
    { title: '标题', digest: '摘要' },
    '<p>正文</p>',
    'THUMB',
    { pic_crop_235_1: '0_0_0.7_1', pic_crop_1_1: '0.7_0_1_1' },
  ).articles[0];
  assert.equal(withCrop.pic_crop_235_1, '0_0_0.7_1');
  assert.equal(withCrop.pic_crop_1_1, '0.7_0_1_1');
});

test('草稿取未保存的最早一期，群发取已有草稿且未群发的最早一期', () => {
  const issues = ['0001', '0002', '0003'].map(id => ({ id, title: id }));
  const store = { '0001': { media_id: 'm1', msg_id: 11 }, '0002': { media_id: 'm2' } };
  assert.equal(selectIssue(issues, store, 'draft').id, '0003');
  assert.equal(selectIssue(issues, store, 'mass').id, '0002');
  assert.equal(selectIssue(issues, store, 'draft', '0001').id, '0001');
  store['0003'] = { media_id: 'm3' };
  assert.equal(selectIssue(issues, store, 'draft'), undefined);
});

test('toc 片段可读取', () => {
  const html = loadTocHtml();
  assert.ok(html.includes('mp.weixin.qq.com') || html.length > 0);
});

test('markmuse 转换：无外链 a、栏目 h2、toc 后接关注引用', async (t) => {
  if (!(await chromiumReady())) {
    t.skip('本机未安装 Playwright Chromium（CI 会 npx playwright install chromium）');
    return;
  }
  const toc = '<section id="past-toc">PAST</section>';
  const themeCss = fs.readFileSync(path.join(root, 'wechat', 'themes', 'default.css'), 'utf8');
  const html = await convertIssueMarkdown(sampleMd, themeCss, { tocHtml: toc });
  assert.match(html, /markmuse|line-height/i);
  assert.doesNotMatch(html, /<a[^>]+href="https?:\/\//i);
  assert.doesNotMatch(html, />内容</);
  assert.doesNotMatch(html, /下期预告/);
  assert.match(html, /<h2[^>]*>可视化<\/h2>/);
  assert.match(html, /仓库：/);
  assert.match(html, /https:\/\/github\.com\/csdaw\/ggprism/);
  assert.deepEqual(imageSrcs(html).filter(src => !/^https?:\/\//i.test(src)), ['../images/0008/ggprism.png']);
  const afterToc = html.slice(html.indexOf('id="past-toc"'));
  assert.match(afterToc, /欢迎关注公众号/);
  assert.match(FOOTER_MD, /欢迎关注公众号/);
}, { timeout: 120000 });
