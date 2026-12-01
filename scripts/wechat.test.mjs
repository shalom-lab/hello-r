import test from 'node:test';
import assert from 'node:assert/strict';
import { issueId, titleOf, digestOf, toHtml, imageSrcs, payload, selectIssue } from './wechat.mjs';

test('期号规范化', () => {
  assert.equal(issueId('8'), '0008');
  assert.equal(issueId('hello-r-0008'), '0008');
  assert.throws(() => issueId('../x'));
});

test('标题和摘要', () => {
  const md = '# HelloR 第008期｜Prism作图\n\n欢迎来到「**R语言与可视化**」的系列节目 **HelloR**。\n\n## 目录\n';
  assert.equal(titleOf(md), 'HelloR 第008期｜Prism作图');
  assert.equal(digestOf(md).includes('R语言与可视化'), true);
  assert.equal(digestOf(md).includes('**'), false);
});

test('图文 HTML 保留链接和图片，页内目录只留文字', () => {
  const html = toHtml('# 标题\n\n欢迎来到 **HelloR**。\n\n## 目录\n\n- [可视化](#可视化)\n\n### 可视化\n\n1、[ggprism](https://github.com/csdaw/ggprism)：说明 `theme_prism()`。\n\n![ggprism](../images/0008/ggprism.png)\n');
  assert.equal(html.includes('<h1>'), false);
  assert.match(html, /<strong>HelloR<\/strong>/);
  assert.match(html, /<li>可视化<\/li>/);
  assert.doesNotMatch(html, /href="#可视化"/);
  assert.match(html, /<a href="https:\/\/github.com\/csdaw\/ggprism">ggprism<\/a>/);
  assert.match(html, /<code>theme_prism\(\)<\/code>/);
  assert.deepEqual(imageSrcs(html), ['../images/0008/ggprism.png']);
});

test('payload 是图文 news，不是贴图 newspic', () => {
  const article = payload({ title: '标题', digest: '摘要' }, '<p>正文</p>', 'THUMB') .articles[0];
  assert.equal(article.article_type, 'news');
  assert.equal(article.thumb_media_id, 'THUMB');
  assert.equal(article.image_info, undefined);
  assert.throws(() => payload({ title: 't', digest: 'd' }, '<p>x</p>', ''));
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
