const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const Q_DIR = path.join(__dirname, 'questions');
const C_DIR = path.join(__dirname, 'courses');
const UI_DIR = path.join(__dirname, 'ui');

const Q_FILES = [
  'sql-de-starter.js', 'sql-devops-starter.js',
  'sql-de-easy.js', 'sql-devops-easy.js',
  'sql-de-medium.js', 'sql-devops-medium.js',
  'sql-de-tough.js', 'sql-devops-tough.js',
  'py-de-starter.js', 'py-devops-starter.js',
  'py-de-easy.js', 'py-devops-easy.js',
  'py-de-medium.js', 'py-devops-medium.js',
  'py-de-tough.js', 'py-devops-tough.js',
];

const COURSE_FILES = [
  'mod01-batch-elt.js', 'mod02-cdc-sync.js', 'mod03-streaming-kappa.js',
  'mod04-lakehouse.js', 'mod05-realtime-olap.js', 'mod06-ml-rag.js',
  'mod07-observability-sre.js', 'mod08-hyperscale-ops.js',
  'mod09-governance-quality.js', 'mod10-edge-specialized.js',
  'dev01-cicd-release.js', 'dev02-gitops-supplychain.js', 'dev03-terraform-iac.js',
  'dev04-k8s-internals.js', 'dev05-k8s-scaling-mesh.js', 'dev06-cloud-networking-edge.js',
  'dev07-security-secrets-iam.js', 'dev08-ha-resilience-chaos.js',
  'dev09-sre-observability-finops.js', 'dev10-storage-messaging-ops.js'
];

const sanitizeScriptText = (s) => s.replace(/<\/script/gi, '\\x3c/script');
const replaceLiteral = (src, marker, val) => src.split(marker).join(val);
const shortHash = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);

function resolveCloudConfigSource() {
  const basePath = path.join(UI_DIR, 'cloud-config.js');
  const envUrl = (process.env.DATAOPS_SUPABASE_URL || '').trim();
  const envKey = (process.env.DATAOPS_SUPABASE_ANON_KEY || '').trim();
  if (!envUrl && !envKey) return fs.readFileSync(basePath, 'utf8');
  return `window.__DATAOPS_CLOUD_CONFIG__ = Object.assign(\n  ${JSON.stringify({
    supabaseUrl: envUrl.replace(/\/+$/, ''),
    supabaseAnonKey: envKey,
    providerName: 'Supabase Cloud Sync'
  }, null, 2)},\n  window.__DATAOPS_CLOUD_CONFIG__ || {}\n);\n`;
}

function loadAssets() {
  const questions = [];
  for (const f of Q_FILES) questions.push(...require(path.join(Q_DIR, f)));
  const courseMeta = require(path.join(C_DIR, 'course-meta.js'));
  const pipelines = [];
  for (const f of COURSE_FILES) pipelines.push(...require(path.join(C_DIR, f)));
  const presets = require(path.join(UI_DIR, 'playground-presets.js'));

  const dataScript = `window.__DATAOPS_DATA__ = ${JSON.stringify({ questions, presets, course: { meta: courseMeta, pipelines } })};`
    .replace(/<\/script/gi, '\\u003c/script')
    .replace(/<!--/g, '\\u003c!--');

  return {
    questions,
    pipelines,
    template: fs.readFileSync(path.join(UI_DIR, 'template.html'), 'utf8'),
    css: fs.readFileSync(path.join(UI_DIR, 'styles.css'), 'utf8'),
    cloudConfig: resolveCloudConfigSource(),
    supabaseUmd: fs.readFileSync(path.join(ROOT, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), 'utf8'),
    cloudSyncJs: fs.readFileSync(path.join(UI_DIR, 'cloud-sync.js'), 'utf8'),
    appJs: fs.readFileSync(path.join(UI_DIR, 'app.js'), 'utf8'),
    sqlRaw: fs.readFileSync(path.join(ROOT, 'node_modules/sql.js/dist/sql-wasm-inline.js'), 'utf8'),
    bryMinRaw: fs.readFileSync(path.join(ROOT, 'node_modules/brython/brython.min.js'), 'utf8'),
    bryStdRaw: fs.readFileSync(path.join(ROOT, 'node_modules/brython/brython_stdlib.js'), 'utf8'),
    dataScript
  };
}

function buildSingleFile(a) {
  let html = a.template;
  html = replaceLiteral(html, '<!--__STYLE_TAG__-->', `<style>${a.css}</style>`);
  const scripts = [
    `<script>${a.sqlRaw.replace(/<\/script/gi, '<\\/script')}</script>`,
    `<script>${sanitizeScriptText(a.bryMinRaw)}</script>`,
    `<script>${sanitizeScriptText(a.bryStdRaw)}</script>`,
    `<script>${sanitizeScriptText(a.supabaseUmd)}</script>`,
    `<script>${sanitizeScriptText(a.cloudConfig)}</script>`,
    `<script>${sanitizeScriptText(a.cloudSyncJs)}</script>`,
    `<script>${a.dataScript}</script>`,
    `<script>${sanitizeScriptText(a.appJs)}</script>`
  ].join('\n');
  html = replaceLiteral(html, '<!--__SCRIPT_TAGS__-->', scripts);

  const outPath = path.join(ROOT, 'index.html');
  fs.writeFileSync(outPath, html, 'utf8');
  const mb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`Built single-file application: ${outPath} (${mb} MB, ${a.questions.length} questions, ${a.pipelines.length} course pipelines)`);
}

function buildWebDist(a) {
  const outDir = path.join(ROOT, 'dist-web');
  const assetsDir = path.join(outDir, 'assets');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  const emitAsset = (baseName, ext, content) => {
    const file = `${baseName}.${shortHash(content)}.${ext}`;
    fs.writeFileSync(path.join(assetsDir, file), content, 'utf8');
    return `assets/${file}`;
  };

  const cssPath = emitAsset('styles', 'css', a.css);
  const sqlPath = emitAsset('sql-wasm-inline', 'js', a.sqlRaw);
  const bryMinPath = emitAsset('brython.min', 'js', a.bryMinRaw);
  const bryStdPath = emitAsset('brython_stdlib', 'js', a.bryStdRaw);
  const supaPath = emitAsset('supabase', 'js', a.supabaseUmd);
  const cloudSyncPath = emitAsset('cloud-sync', 'js', a.cloudSyncJs);
  const dataPath = emitAsset('data', 'js', a.dataScript);
  const appPath = emitAsset('app', 'js', a.appJs);

  fs.writeFileSync(path.join(outDir, 'cloud-config.js'), a.cloudConfig, 'utf8');

  let html = a.template;
  html = replaceLiteral(html, '<!--__STYLE_TAG__-->', `<link rel="stylesheet" href="${cssPath}" />`);
  const scriptTags = [
    `<script src="${sqlPath}"></script>`,
    `<script src="${bryMinPath}"></script>`,
    `<script src="${bryStdPath}"></script>`,
    `<script src="${supaPath}"></script>`,
    `<script src="cloud-config.js"></script>`,
    `<script src="${cloudSyncPath}"></script>`,
    `<script src="${dataPath}"></script>`,
    `<script src="${appPath}"></script>`
  ].join('\n');
  html = replaceLiteral(html, '<!--__SCRIPT_TAGS__-->', scriptTags);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

  const headers = [
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/cloud-config.js',
    '  Cache-Control: no-cache',
    '',
    '/index.html',
    '  Cache-Control: no-cache',
    '',
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(outDir, '_headers'), headers, 'utf8');

  const htmlKb = (fs.statSync(path.join(outDir, 'index.html')).size / 1024).toFixed(1);
  console.log(`Built web deploy bundle: ${outDir} (shell index.html=${htmlKb} KB, 8 cached assets + _headers + cloud-config.js)`);
}

function buildAndroidAssets(a) {
  const distDir = path.join(ROOT, 'dist-web');
  const androidWebDir = path.join(ROOT, 'android-app', 'app', 'src', 'main', 'assets', 'web');
  const androidRawDir = path.join(ROOT, 'android-app', 'app', 'src', 'main', 'res', 'raw');

  fs.rmSync(androidWebDir, { recursive: true, force: true });
  fs.mkdirSync(androidWebDir, { recursive: true });
  fs.cpSync(distDir, androidWebDir, { recursive: true });
  // Remove Cloudflare _headers from APK assets so APK size stays clean
  fs.rmSync(path.join(androidWebDir, '_headers'), { force: true });

  fs.mkdirSync(androidRawDir, { recursive: true });
  const widgetTopics = a.pipelines.map(p => {
    const track = p.track || (p.moduleId && p.moduleId.startsWith('dev-') ? 'devops' : 'de');
    const spot = (p.companies && (p.companies.find(c => c.spotlight) || p.companies[0])) || {};
    return {
      id: p.id,
      num: p.num,
      track,
      title: p.title,
      tagline: p.tagline,
      latencyTier: p.latencyTier,
      difficulty: p.difficulty,
      spotlight: spot.name || '',
      rule: (p.superiority && p.superiority.ruleOfThumb) || '',
      stages: (p.diagram && p.diagram.stages ? p.diagram.stages : []).slice(0, 6).map(s => ({
        layer: s.layer,
        name: s.name,
        tech: s.tech
      }))
    };
  });
  const widgetPath = path.join(androidRawDir, 'widget_topics.json');
  fs.writeFileSync(widgetPath, JSON.stringify(widgetTopics), 'utf8');
  console.log(`Synced Android assets: ${androidWebDir} + widget_topics.json (${widgetTopics.length} topics)`);
}

const isWeb = process.argv.includes('--web');
const isAndroid = process.argv.includes('--android');
const isAll = process.argv.includes('--all');
const assets = loadAssets();
if ((!isWeb && !isAndroid) || isAll) buildSingleFile(assets);
if (isWeb || isAndroid || isAll) buildWebDist(assets);
if (isAndroid || isAll) buildAndroidAssets(assets);
