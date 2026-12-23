const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const Q_DIR = path.join(__dirname, 'questions');

const FILES = [
  'sql-de-starter.js', 'sql-devops-starter.js',
  'sql-de-easy.js', 'sql-devops-easy.js',
  'sql-de-medium.js', 'sql-devops-medium.js',
  'sql-de-tough.js', 'sql-devops-tough.js',
  'py-de-starter.js', 'py-devops-starter.js',
  'py-de-easy.js', 'py-devops-easy.js',
  'py-de-medium.js', 'py-devops-medium.js',
  'py-de-tough.js', 'py-devops-tough.js',
];

function loadAllQuestions() {
  const all = [];
  for (const f of FILES) {
    const arr = require(path.join(Q_DIR, f));
    all.push(...arr);
  }
  return all;
}

async function validateAll() {
  const qs = loadAllQuestions();
  console.log('Loaded questions:', qs.length);

  const ids = new Set();
  const titles = new Set();
  const buckets = {};
  let structErrors = 0;

  for (const q of qs) {
    if (ids.has(q.id)) { console.error('DUP ID:', q.id); structErrors++; }
    ids.add(q.id);
    const tk = `${q.lang}:${q.title}`;
    if (titles.has(tk)) { console.error('DUP TITLE:', tk); structErrors++; }
    titles.add(tk);

    const bk = `${q.lang}-${q.track}-${q.diff}`;
    buckets[bk] = (buckets[bk] || 0) + 1;

    if (!q.hint || !q.explanation || !q.solution || !q.partial || !q.partial.scaffold || !Array.isArray(q.partial.steps) || !q.partial.steps.length) {
      console.error('MISSING FIELDS:', q.id);
      structErrors++;
    }
    if (!q.partial.scaffold.includes('___') || q.partial.scaffold.trim() === q.solution.trim()) {
      console.error('SCAFFOLD LEAK OR NO BLANKS:', q.id);
      structErrors++;
    }
  }

  console.log('Distribution:', buckets);
  const expected = {
    'sql-de-starter': 25, 'sql-devops-starter': 25,
    'sql-de-easy': 25, 'sql-devops-easy': 25,
    'sql-de-medium': 50, 'sql-devops-medium': 50,
    'sql-de-tough': 25, 'sql-devops-tough': 25,
    'python-de-starter': 25, 'python-devops-starter': 25,
    'python-de-easy': 25, 'python-devops-easy': 25,
    'python-de-medium': 50, 'python-devops-medium': 50,
    'python-de-tough': 25, 'python-devops-tough': 25,
  };
  for (const [k, v] of Object.entries(expected)) {
    if (buckets[k] !== v) {
      console.error(`COUNT MISMATCH ${k}: got ${buckets[k]}, expected ${v}`);
      structErrors++;
    }
  }

  // Validate SQL via sql.js
  const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js/dist/sql-wasm-inline.js'));
  const SQL = await initSqlJs();
  let sqlErrors = 0;
  for (const q of qs.filter(x => x.lang === 'sql')) {
    try {
      const db = new SQL.Database();
      db.run(q.schemaSql);
      const res = db.exec(q.solution);
      if (!res.length || !res[0].values.length) {
        console.error('SQL EMPTY RESULT:', q.id);
        sqlErrors++;
      }
      db.close();
    } catch (e) {
      console.error('SQL EXEC ERR:', q.id, e.message);
      sqlErrors++;
    }
  }
  console.log(`Structural errors: ${structErrors}, SQL errors: ${sqlErrors}`);

  // Emit HTML test harness for all 200 Python questions in Brython
  const pyQs = qs.filter(x => x.lang === 'python');
  const bryMin = fs.readFileSync(path.join(ROOT, 'node_modules/brython/brython.min.js'), 'utf8').replace(/<\/script/gi, '\\x3c/script');
  const bryStd = fs.readFileSync(path.join(ROOT, 'node_modules/brython/brython_stdlib.js'), 'utf8').replace(/<\/script/gi, '\\x3c/script');
  const payloadJson = JSON.stringify(pyQs.map(q => ({
    id: q.id,
    solution: q.solution,
    scaffold: q.partial.scaffold,
    tests: q.testCases.map(t => t.code).join('\n'),
  }))).replace(/<\/script/gi, '\\x3c/script');

  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<pre id="py-report">running...</pre>
<script>${bryMin}</script>
<script>${bryStd}</script>
<script>
const PY_ITEMS = ${payloadJson};
window.__PY_DATA__ = PY_ITEMS;
brython({ debug: 0, indexedDB: false });
const driver = [
  'import json, traceback',
  'from browser import window',
  'items = list(window.__PY_DATA__)',
  'failures = []',
  'passed = 0',
  'for it in items:',
  '    qid = it["id"]',
  '    sol = it["solution"]',
  '    tests = it["tests"]',
  '    try:',
  '        ns = {"__name__": "__main__"}',
  '        exec(compile(sol, f"<{qid}>", "exec"), ns)',
  '        exec(compile(tests, f"<{qid}_tests>", "exec"), ns)',
  '        passed += 1',
  '    except BaseException as e:',
  '        failures.append({"id": qid, "err": traceback.format_exc()})',
  'window.__PY_REPORT__ = json.dumps({"total": len(items), "passed": passed, "failures": failures})'
].join('\\n');
__BRYTHON__.runPythonSource(driver, { id: 'py_validator' });
document.getElementById('py-report').textContent = window.__PY_REPORT__;
</script></body></html>`;

  const brainScratch = 'C:/Users/pc/.gemini/antigravity/brain/0d0b7bad-6729-4250-bdff-1c693f8f6d4d/scratch';
  const outDir = process.env.VALIDATE_PY_DIR || (fs.existsSync(brainScratch) ? brainScratch : require('os').tmpdir());
  const outHtml = path.join(outDir, 'validate_py.html');
  fs.writeFileSync(outHtml, html);
  console.log('Wrote Brython validation harness:', outHtml, 'for', pyQs.length, 'Python questions');

  // Validate 200 Architecture Course Topics (100 Data Engineering + 100 DevOps)
  const C_DIR = path.join(__dirname, 'courses');
  const courseMeta = require(path.join(C_DIR, 'course-meta.js'));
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
  const pipelines = [];
  for (const f of COURSE_FILES) pipelines.push(...require(path.join(C_DIR, f)));
  console.log('Loaded course topics:', pipelines.length);

  let courseErrors = 0;
  const plIds = new Set();
  const plTitles = new Set();
  const modCounts = {};
  for (let i = 0; i < pipelines.length; i++) {
    const p = pipelines[i];
    if (plIds.has(p.id)) { console.error('DUP PL ID:', p.id); courseErrors++; }
    plIds.add(p.id);
    if (plTitles.has(p.title)) { console.error('DUP PL TITLE:', p.title); courseErrors++; }
    plTitles.add(p.title);
    if (p.num !== i + 1) { console.error('BAD PL NUM:', p.id, p.num, 'expected', i + 1); courseErrors++; }
    modCounts[p.moduleId] = (modCounts[p.moduleId] || 0) + 1;
    if (!p.diagram || !Array.isArray(p.diagram.stages) || p.diagram.stages.length < 5 || !p.diagram.altPath) {
      console.error('BAD DIAGRAM:', p.id); courseErrors++;
    }
    if (!Array.isArray(p.companies) || !p.companies.length || !Array.isArray(p.articles) || !p.articles.length) {
      console.error('MISSING COMPANIES/ARTICLES:', p.id); courseErrors++;
    }
    if (!Array.isArray(p.softwareLevels) || !p.softwareLevels.length || !p.superiority || !p.superiority.beats || !p.superiority.whySuperior || !p.superiority.beatenBy || !p.superiority.ruleOfThumb) {
      console.error('MISSING SUPERIORITY/STACK:', p.id); courseErrors++;
    }
    if (!Array.isArray(p.pros) || p.pros.length < 2 || !Array.isArray(p.cons) || p.cons.length < 2 || !Array.isArray(p.tips) || p.tips.length < 2) {
      console.error('MISSING PROS/CONS/TIPS:', p.id); courseErrors++;
    }
  }
  for (const m of courseMeta.modules) {
    if (modCounts[m.id] !== 10) { console.error('BAD MODULE COUNT:', m.id, modCounts[m.id]); courseErrors++; }
  }
  console.log('Course module distribution:', modCounts);
  console.log('Course errors:', courseErrors);

  if (structErrors || sqlErrors || courseErrors || pipelines.length !== 200) process.exit(1);
}

validateAll();
