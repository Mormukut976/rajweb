'use strict';

const fs = require('fs');
const path = require('path');
const {
  sanitizeSiteData,
  renderIndexHtml,
  renderPostHtml,
  renderSitemapXml,
  renderRobotsTxt
} = require('../netlify/functions/_render.cjs');

const root = path.resolve(__dirname, '..');
const data = sanitizeSiteData(JSON.parse(fs.readFileSync(path.join(root, 'site-data.json'), 'utf8')));
const idxTpl = fs.readFileSync(path.join(root, 'templates', 'index.template.html'), 'utf8');
const postTpl = fs.readFileSync(path.join(root, 'templates', 'post.template.html'), 'utf8');

fs.writeFileSync(path.join(root, 'index.html'), renderIndexHtml(idxTpl, data), 'utf8');
fs.writeFileSync(path.join(root, 'robots.txt'), renderRobotsTxt(data), 'utf8');
fs.writeFileSync(path.join(root, 'sitemap.xml'), renderSitemapXml(data), 'utf8');

const postsDir = path.join(root, 'posts');
fs.mkdirSync(postsDir, { recursive: true });
const keepFiles = new Set();
for (const p of data.posts) {
  const fname = `${p.slug}.html`;
  keepFiles.add(fname);
  fs.writeFileSync(path.join(postsDir, fname), renderPostHtml(postTpl, data, p), 'utf8');
}
for (const f of fs.readdirSync(postsDir)) {
  if (!keepFiles.has(f)) fs.unlinkSync(path.join(postsDir, f));
}

console.log(`Built index.html, robots.txt, sitemap.xml, and ${data.posts.length} post(s).`);
