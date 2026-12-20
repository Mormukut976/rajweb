'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  safeSlug,
  sanitizeSiteData,
  renderIndexHtml,
  renderPostHtml,
  renderSitemapXml,
  renderRobotsTxt
} = require('./_render.cjs');

const REPO = process.env.GITHUB_REPO || 'Mormukut976/rajweb';
const BRANCH = process.env.GITHUB_BRANCH || 'main';

const SYSTEM_FILES = new Set([
  'index.html',
  'admin.html',
  'thank-you.html',
  'robots.txt',
  'sitemap.xml',
  'site-data.json',
  'netlify.toml',
  '_redirects'
]);

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function jsonRes(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest();
}

function getSigningSecret() {
  return process.env.AUTH_SECRET || ('arsec-admin::' + (process.env.ADMIN_PASSWORD || ''));
}

function signToken(role = 'seo-admin') {
  const secret = getSigningSecret();
  const payload = Buffer.from(JSON.stringify({
    role,
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(authHeader) {
  const raw = String(authHeader || '').replace(/^Bearer\s+/i, '').trim();
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(payloadB64).digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function ghRequest(apiPath, method = 'GET', bodyObj = null) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN env var is missing on Netlify');
  const url = `https://api.github.com/repos/${REPO}${apiPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'AR-Security-Admin-CMS',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(bodyObj ? { 'Content-Type': 'application/json' } : {})
    },
    ...(bodyObj ? { body: JSON.stringify(bodyObj) } : {})
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const msg = (json && json.message) ? json.message : `GitHub HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return json;
}

function getRepoRoot() {
  const candidates = [
    path.resolve(__dirname, '../..'),
    process.cwd()
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'templates', 'index.template.html'))) return dir;
  }
  throw new Error('Templates folder missing from function bundle');
}

function isDeletableAsset(filePath) {
  if (!filePath || typeof filePath !== 'string') return false;
  if (filePath.includes('..') || filePath.startsWith('/') || filePath.includes('\\')) return false;
  if (SYSTEM_FILES.has(filePath)) return false;
  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_IMAGE_EXT.has(ext)) return false;
  return filePath.startsWith('uploads/') || !filePath.includes('/');
}

async function listRepoAssetsAndPosts() {
  const ref = await ghRequest(`/git/ref/heads/${encodeURIComponent(BRANCH)}`);
  const commit = await ghRequest(`/git/commits/${ref.object.sha}`);
  const tree = await ghRequest(`/git/trees/${commit.tree.sha}?recursive=1`);
  const images = [];
  const postFiles = [];
  for (const node of (tree.tree || [])) {
    if (node.type !== 'blob') continue;
    const ext = path.extname(node.path).toLowerCase();
    if (ALLOWED_IMAGE_EXT.has(ext) && (node.path.startsWith('uploads/') || !node.path.includes('/'))) {
      images.push({ path: node.path, size: node.size || 0 });
    } else if (node.path.startsWith('posts/') && node.path.endsWith('.html')) {
      postFiles.push(node.path);
    }
  }
  images.sort((a, b) => a.path.localeCompare(b.path));
  return { headSha: ref.object.sha, baseTreeSha: commit.tree.sha, images, postFiles };
}

async function commitAtomicFiles(commitMessage, filesToUpsert, pathsToDelete = []) {
  const ref = await ghRequest(`/git/ref/heads/${encodeURIComponent(BRANCH)}`);
  const parentSha = ref.object.sha;
  const parentCommit = await ghRequest(`/git/commits/${parentSha}`);

  const treeEntries = [];
  for (const file of filesToUpsert) {
    const blob = await ghRequest('/git/blobs', 'POST', {
      content: Buffer.from(file.content, 'utf8').toString('base64'),
      encoding: 'base64'
    });
    treeEntries.push({
      path: file.path,
      mode: '100644',
      type: 'blob',
      sha: blob.sha
    });
  }
  for (const delPath of pathsToDelete) {
    treeEntries.push({
      path: delPath,
      mode: '100644',
      type: 'blob',
      sha: null
    });
  }

  const newTree = await ghRequest('/git/trees', 'POST', {
    base_tree: parentCommit.tree.sha,
    tree: treeEntries
  });

  const createdCommit = await ghRequest('/git/commits', 'POST', {
    message: commitMessage,
    tree: newTree.sha,
    parents: [parentSha]
  });

  await ghRequest(`/git/refs/heads/${encodeURIComponent(BRANCH)}`, 'PATCH', {
    sha: createdCommit.sha
  });

  return createdCommit.sha;
}

exports.handler = async (event) => {
  const missing = [];
  if (!process.env.ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');
  if (!process.env.GITHUB_TOKEN) missing.push('GITHUB_TOKEN');

  if (event.httpMethod === 'GET') {
    return jsonRes(200, { ok: true, configured: missing.length === 0, missing, repo: REPO, branch: BRANCH });
  }
  if (event.httpMethod !== 'POST') {
    return jsonRes(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body = {};
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    return jsonRes(400, { ok: false, error: 'Invalid JSON request body' });
  }

  const action = String(body.action || '');

  if (action === 'status') {
    return jsonRes(200, { ok: true, configured: missing.length === 0, missing, repo: REPO, branch: BRANCH });
  }

  if (action === 'login') {
    if (missing.length > 0) {
      return jsonRes(503, {
        ok: false,
        configured: false,
        missing,
        error: `Netlify setup incomplete. Missing environment variable(s): ${missing.join(', ')}`
      });
    }
    const providedHash = sha256(String(body.password || ''));
    const expectedHash = sha256(process.env.ADMIN_PASSWORD);
    if (!crypto.timingSafeEqual(providedHash, expectedHash)) {
      return jsonRes(401, { ok: false, error: 'Galat password. Sahi Admin Password daalein.' });
    }
    return jsonRes(200, { ok: true, token: signToken('seo-admin'), repo: REPO, branch: BRANCH });
  }

  if (missing.length > 0) {
    return jsonRes(503, { ok: false, configured: false, missing, error: `Missing Netlify env vars: ${missing.join(', ')}` });
  }

  const session = verifyToken(event.headers.authorization || event.headers.Authorization);
  if (!session) {
    return jsonRes(401, { ok: false, error: 'Session expired or unauthorized. Please log in again.' });
  }

  try {
    if (action === 'load') {
      let siteData = null;
      try {
        const dataFile = await ghRequest(`/contents/site-data.json?ref=${encodeURIComponent(BRANCH)}`);
        siteData = JSON.parse(Buffer.from(dataFile.content, 'base64').toString('utf8'));
      } catch {
        const root = getRepoRoot();
        siteData = JSON.parse(fs.readFileSync(path.join(root, 'site-data.json'), 'utf8'));
      }
      let robotsTxt = '';
      let sitemapXml = '';
      try {
        const rf = await ghRequest(`/contents/robots.txt?ref=${encodeURIComponent(BRANCH)}`);
        robotsTxt = Buffer.from(rf.content, 'base64').toString('utf8');
      } catch {}
      try {
        const sf = await ghRequest(`/contents/sitemap.xml?ref=${encodeURIComponent(BRANCH)}`);
        sitemapXml = Buffer.from(sf.content, 'base64').toString('utf8');
      } catch {}
      const treeInfo = await listRepoAssetsAndPosts();
      const cleanData = sanitizeSiteData(siteData);
      if (robotsTxt && !cleanData.seo.robotsTxt) cleanData.seo.robotsTxt = robotsTxt;
      return jsonRes(200, {
        ok: true,
        siteData: cleanData,
        sitemapXml,
        images: treeInfo.images,
        repo: REPO,
        branch: BRANCH
      });
    }

    if (action === 'upload_image') {
      const origName = String(body.filename || 'photo.jpg');
      const base64Data = String(body.base64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      if (!base64Data) return jsonRes(400, { ok: false, error: 'Image data missing.' });
      const buf = Buffer.from(base64Data, 'base64');
      if (buf.length > 4.2 * 1024 * 1024) {
        return jsonRes(400, { ok: false, error: 'Image size 4 MB se kam rakhein.' });
      }
      const rawExt = path.extname(origName).toLowerCase();
      const ext = ALLOWED_IMAGE_EXT.has(rawExt) ? rawExt : '.jpg';
      const base = safeSlug(path.basename(origName, path.extname(origName))) || 'ar-photo';
      const filePath = `uploads/${base}-${Date.now()}${ext}`;

      await ghRequest(`/contents/${filePath}`, 'PUT', {
        message: `Upload image ${filePath} via AR Admin`,
        content: buf.toString('base64'),
        branch: BRANCH
      });

      return jsonRes(200, {
        ok: true,
        path: filePath,
        rawUrl: `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${filePath}`
      });
    }

    if (action === 'delete_file') {
      const target = String(body.path || '').trim();
      if (!isDeletableAsset(target)) {
        return jsonRes(403, { ok: false, error: 'Is system file ko delete karna allowed nahi hai.' });
      }
      const existing = await ghRequest(`/contents/${encodeURIComponent(target).replace(/%2F/g, '/')}?ref=${encodeURIComponent(BRANCH)}`);
      await ghRequest(`/contents/${encodeURIComponent(target).replace(/%2F/g, '/')}`, 'DELETE', {
        message: `Delete unused image ${target} via AR Admin`,
        sha: existing.sha,
        branch: BRANCH
      });
      return jsonRes(200, { ok: true, deleted: target });
    }

    if (action === 'publish') {
      const root = getRepoRoot();
      const idxTpl = fs.readFileSync(path.join(root, 'templates', 'index.template.html'), 'utf8');
      const postTpl = fs.readFileSync(path.join(root, 'templates', 'post.template.html'), 'utf8');
      const cleanData = sanitizeSiteData(body.siteData);

      const filesToUpsert = [
        { path: 'site-data.json', content: JSON.stringify(cleanData, null, 2) + '\n' },
        { path: 'index.html', content: renderIndexHtml(idxTpl, cleanData) },
        { path: 'robots.txt', content: renderRobotsTxt(cleanData) },
        { path: 'sitemap.xml', content: renderSitemapXml(cleanData) }
      ];

      const keepPostPaths = new Set();
      for (const post of cleanData.posts) {
        const pPath = `posts/${post.slug}.html`;
        keepPostPaths.add(pPath);
        filesToUpsert.push({ path: pPath, content: renderPostHtml(postTpl, cleanData, post) });
      }

      const treeInfo = await listRepoAssetsAndPosts();
      const orphanPosts = treeInfo.postFiles.filter((p) => !keepPostPaths.has(p));

      const commitSha = await commitAtomicFiles(
        `Update AR Security SEO & content via /admin (${cleanData.posts.length} posts)`,
        filesToUpsert,
        orphanPosts
      );

      return jsonRes(200, {
        ok: true,
        commitSha,
        sitemapXml: renderSitemapXml(cleanData),
        postsCount: cleanData.posts.length
      });
    }

    return jsonRes(400, { ok: false, error: `Unknown action: ${action}` });
  } catch (err) {
    return jsonRes(err.status || 500, {
      ok: false,
      error: err.message || 'Server error while communicating with GitHub'
    });
  }
};

exports._test = { signToken, verifyToken, isDeletableAsset };
