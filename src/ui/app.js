(() => {
  const DATA = window.__DATAOPS_DATA__;
  const QUESTIONS = DATA.questions;
  const PRESETS = DATA.presets;
  const COURSE_META = DATA.course.meta;
  const PIPELINES = DATA.course.pipelines;
  const PL_MAP = Object.fromEntries(PIPELINES.map((p) => [p.id, p]));
  const MOD_MAP = Object.fromEntries(COURSE_META.modules.map((m) => [m.id, m]));
  const Q_MAP = Object.fromEntries(QUESTIONS.map((q, idx) => [q.id, { ...q, num: idx + 1 }]));

  const STORAGE_KEY = 'dataops_studio_v1';
  const DIFF_POINTS = { starter: 5, easy: 10, medium: 25, tough: 50 };
  const diffLabel = (d) => (d === 'starter' ? 'Warmup' : d.charAt(0).toUpperCase() + d.slice(1));
  const MAX_TOTAL_POINTS = QUESTIONS.reduce((acc, q) => acc + (DIFF_POINTS[q.diff] || 10), 0);

  let SQL_LIB = null;
  let PY_READY = false;
  let pgDb = null;
  let pgLastResult = null;
  let sprintTimerHandle = null;

  const DEFAULT_STATE = () => ({
    theme: 'daylight',
    activeView: 'arena',
    activeId: QUESTIONS[0].id,
    sidebarCollapsed: false,
    zen: false,
    drafts: {},
    notes: {},
    bookmarks: {},
    revealed: {},
    solved: {},
    attempted: {},
    activityDates: {},
    fieldTs: {},
    pg: {
      mode: 'sql',
      sqlPresetId: PRESETS.sqlDatabases[0].id,
      pyPresetId: PRESETS.pythonTemplates[0].id,
      sqlCode: {},
      pyCode: {},
      snippets: []
    },
    course: {
      activePlId: PIPELINES[0] ? PIPELINES[0].id : 'pl-001',
      track: 'all',
      completed: {},
      bookmarks: {},
      notes: {},
      activeTab: 'lesson',
      compareLeft: 'pl-001',
      compareRight: 'dev-001'
    },
    reels: {
      deck: 'smart',
      streakDays: 0,
      streakLastDate: '',
      freezes: 1,
      dailyDate: '',
      dailyDone: 0,
      xp: 0,
      learned: {},
      reviewQueue: {}
    }
  });

  let state = DEFAULT_STATE();
  let ui = {
    search: '',
    lang: 'all',
    track: 'all',
    diff: 'all',
    status: 'all',
    previewTab: null,
    assistTab: 'hint',
    outputTab: 'grade',
    lastExec: null,
    sprint: null // { title, ids, idx, startMs, results: {} }
  };
  let courseUi = {
    search: '',
    track: 'all',
    moduleId: 'all',
    latency: 'all',
    status: 'all',
    selectedStage: 0,
    selectedNode: '0',
    dialogMin: false,
    showMobDetails: false,
    showMermaid: false,
    advLatency: 'all',
    advDiff: 'all',
    advKeyword: ''
  };
  let fsUi = {
    open: false,
    plId: null,
    nodeKey: '0',
    dialogMin: false
  };

  // --- Dual Persistence (localStorage + IndexedDB) ---
  function openIdb() {
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };
      const timer = setTimeout(() => done(null), 400);
      try {
        if (!window.indexedDB) {
          clearTimeout(timer);
          return done(null);
        }
        const req = indexedDB.open('DataOpsStudioDB', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('store')) db.createObjectStore('store');
        };
        req.onsuccess = () => { clearTimeout(timer); done(req.result); };
        req.onerror = () => { clearTimeout(timer); done(null); };
        req.onblocked = () => { clearTimeout(timer); done(null); };
      } catch (_) {
        clearTimeout(timer);
        done(null);
      }
    });
  }

  async function saveToIdb(payload) {
    try {
      const db = await openIdb();
      if (!db) return;
      const tx = db.transaction('store', 'readwrite');
      tx.objectStore('store').put(payload, STORAGE_KEY);
    } catch (_) {}
  }

  async function loadFromIdb() {
    try {
      const db = await openIdb();
      if (!db) return null;
      return await new Promise((resolve) => {
        const tx = db.transaction('store', 'readonly');
        const req = tx.objectStore('store').get(STORAGE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) { return null; }
  }

  function touchFieldTs(prefix, id) {
    state.fieldTs = state.fieldTs || {};
    state.fieldTs[`${prefix}:${id}`] = Date.now();
  }

  let saveTimer = null;
  function persistNow(immediate = false) {
    const ind = document.getElementById('save-indicator');
    if (ind) ind.textContent = 'Saving...';
    const commit = () => {
      const raw = JSON.stringify(state);
      try { localStorage.setItem(STORAGE_KEY, raw); } catch (_) {}
      saveToIdb(raw);
      if (ind) ind.textContent = 'Saved ✓';
    };
    if (immediate) {
      clearTimeout(saveTimer);
      commit();
    } else {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(commit, 220);
    }
    if (window.__DATAOPS_CLOUD__) {
      window.__DATAOPS_CLOUD__.scheduleSync(Boolean(immediate));
    }
  }

  async function hydrateState() {
    let loaded = null;
    try {
      const ls = localStorage.getItem(STORAGE_KEY);
      if (ls) loaded = JSON.parse(ls);
    } catch (_) {}
    if (!loaded) {
      const idbRaw = await loadFromIdb();
      if (idbRaw) {
        try { loaded = typeof idbRaw === 'string' ? JSON.parse(idbRaw) : idbRaw; } catch (_) {}
      }
    }
    if (loaded && typeof loaded === 'object') {
      const base = DEFAULT_STATE();
      state = {
        ...base,
        ...loaded,
        fieldTs: { ...(loaded.fieldTs || {}) },
        pg: { ...base.pg, ...(loaded.pg || {}) },
        course: { ...base.course, ...(loaded.course || {}) },
        reels: { ...base.reels, ...(loaded.reels || {}) }
      };
      courseUi.track = state.course.track || 'all';
      if (!Q_MAP[state.activeId]) state.activeId = QUESTIONS[0].id;
      if (!PL_MAP[state.course.activePlId] && PIPELINES[0]) state.course.activePlId = PIPELINES[0].id;
    }
  }

  // --- Utilities ---
  const escHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function formatInlineProse(text) {
    return escHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // --- Syntax Highlighting ---
  const SQL_KW = /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|FULL|CROSS|ON|GROUP|BY|HAVING|ORDER|ASC|DESC|LIMIT|OFFSET|AS|WITH|RECURSIVE|UNION|ALL|EXCEPT|INTERSECT|CASE|WHEN|THEN|ELSE|END|AND|OR|NOT|IN|IS|NULL|EXISTS|BETWEEN|LIKE|DISTINCT|OVER|PARTITION|ROWS|RANGE|UNBOUNDED|PRECEDING|FOLLOWING|CURRENT|ROW|CREATE|TABLE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|TEMP|DROP|EXPLAIN|QUERY|PLAN|CAST|INT|REAL|TEXT)\b/gi;
  const SQL_FN = /\b(COUNT|SUM|AVG|MIN|MAX|ROUND|COALESCE|NULLIF|ABS|ROW_NUMBER|RANK|DENSE_RANK|NTILE|LAG|LEAD|FIRST_VALUE|LAST_VALUE|STRFTIME|DATE|DATETIME|JULIANDAY|SUBSTR|INSTR|TRIM|LOWER|UPPER|GROUP_CONCAT|JSON_EXTRACT|JSON_EACH)\b/gi;
  const PY_KW = /\b(def|class|return|if|elif|else|for|while|break|continue|pass|in|not|and|or|is|None|True|False|import|from|as|try|except|finally|raise|with|yield|lambda|assert|del|global|nonlocal)\b/g;
  const PY_FN = /\b(len|range|enumerate|zip|sorted|min|max|sum|any|all|abs|round|int|float|str|bool|list|dict|set|tuple|isinstance|type|print|map|filter|iter|next|divmod|compile|exec|open)\b/g;

  function highlightCode(code, lang) {
    const tokens = [];
    const text = String(code ?? '');
    const re = lang === 'sql'
      ? /(--[^\n]*|'(?:[^']|'')*'|"(?:[^"]|"")*"|\b\d+(?:\.\d+)?\b)/g
      : /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?\b)/g;
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) tokens.push({ t: 'code', v: text.slice(last, m.index) });
      const s = m[0];
      const kind = (s.startsWith('--') || s.startsWith('#')) ? 'cmt' : (/^\d/.test(s) ? 'num' : 'str');
      tokens.push({ t: kind, v: s });
      last = re.lastIndex;
    }
    if (last < text.length) tokens.push({ t: 'code', v: text.slice(last) });

    return tokens.map(tok => {
      const e = escHtml(tok.v);
      if (tok.t === 'cmt') return `<span class="tok-cmt">${e}</span>`;
      if (tok.t === 'str') return `<span class="tok-str">${e}</span>`;
      if (tok.t === 'num') return `<span class="tok-num">${e}</span>`;
      if (lang === 'sql') {
        return e.replace(SQL_KW, '<span class="tok-kw">$1</span>').replace(SQL_FN, '<span class="tok-fn">$1</span>');
      }
      return e.replace(PY_KW, '<span class="tok-kw">$1</span>').replace(PY_FN, '<span class="tok-fn">$1</span>');
    }).join('') + (text.endsWith('\n') ? '\n ' : '');
  }

  function wireCodeEditor({ textarea, highlight, gutter, getLang, onInput, onRun, onSubmit }) {
    const sync = () => {
      const val = textarea.value;
      const lines = val.split('\n').length;
      gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
      highlight.innerHTML = highlightCode(val, getLang());
    };
    const syncScroll = () => {
      highlight.scrollTop = textarea.scrollTop;
      highlight.scrollLeft = textarea.scrollLeft;
      gutter.scrollTop = textarea.scrollTop;
    };
    textarea.addEventListener('input', () => { sync(); onInput(textarea.value); });
    textarea.addEventListener('scroll', syncScroll);
    textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey && onSubmit) onSubmit();
        else if (onRun) onRun();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const val = textarea.value;
        if (!e.shiftKey && start === end) {
          textarea.value = val.slice(0, start) + '    ' + val.slice(end);
          textarea.selectionStart = textarea.selectionEnd = start + 4;
        } else {
          const lineStart = val.lastIndexOf('\n', start - 1) + 1;
          const block = val.slice(lineStart, end);
          const replaced = e.shiftKey
            ? block.replace(/^ {1,4}/gm, '')
            : block.replace(/^/gm, '    ');
          textarea.value = val.slice(0, lineStart) + replaced + val.slice(end);
          textarea.selectionStart = lineStart;
          textarea.selectionEnd = lineStart + replaced.length;
        }
        sync();
        onInput(textarea.value);
      } else if (e.key === 'Enter') {
        const start = textarea.selectionStart;
        const lineStart = textarea.value.lastIndexOf('\n', start - 1) + 1;
        const curLine = textarea.value.slice(lineStart, start);
        const indent = (curLine.match(/^\s*/) || [''])[0];
        const extra = (getLang() === 'python' && curLine.trimEnd().endsWith(':')) ? '    ' : '';
        if (indent || extra) {
          e.preventDefault();
          const ins = '\n' + indent + extra;
          textarea.value = textarea.value.slice(0, start) + ins + textarea.value.slice(textarea.selectionEnd);
          textarea.selectionStart = textarea.selectionEnd = start + ins.length;
          sync();
          onInput(textarea.value);
        }
      }
    });
    return { sync, syncScroll };
  }

  // --- Execution Engines (SQLite WASM + Brython Python 3) ---
  async function initEngines() {
    const statusEl = document.getElementById('editor-engine-status');
    try {
      if (typeof initSqlJs === 'function') {
        SQL_LIB = await initSqlJs();
      }
    } catch (e) {
      console.error('SQLite init failed:', e);
    }

    try {
      if (typeof brython === 'function' && typeof __BRYTHON__ !== 'undefined') {
        brython({ debug: 0, indexedDB: false });
        const bootPy = [
          'import sys, io, json, traceback',
          'from browser import window',
          'def _run_py_tests(user_code, tests_json):',
          '    tests = json.loads(tests_json) if tests_json else []',
          '    buf = io.StringIO()',
          '    old_o, old_e = sys.stdout, sys.stderr',
          '    sys.stdout = sys.stderr = buf',
          '    ns = {"__name__": "__main__"}',
          '    res = {"compiled": False, "compileError": None, "stdout": "", "results": []}',
          '    try:',
          '        exec(compile(user_code, "<solution.py>", "exec"), ns)',
          '        res["compiled"] = True',
          '        for t in tests:',
          '            try:',
          '                exec(compile(t["code"], f"<{t[\'label\']}>", "exec"), ns)',
          '                res["results"].append({"label": t["label"], "passed": True, "error": None})',
          '            except BaseException as te:',
          '                res["results"].append({"label": t["label"], "passed": False, "error": traceback.format_exc()})',
          '    except BaseException:',
          '        res["compileError"] = traceback.format_exc()',
          '    finally:',
          '        sys.stdout, sys.stderr = old_o, old_e',
          '    res["stdout"] = buf.getvalue()',
          '    return json.dumps(res)',
          'window.__DATAOPS_PY_RUNNER__ = _run_py_tests'
        ].join('\n');
        __BRYTHON__.runPythonSource(bootPy, { id: 'dataops_py_kernel' });
        PY_READY = typeof window.__DATAOPS_PY_RUNNER__ === 'function';
      }
    } catch (e) {
      console.error('Brython init failed:', e);
    }

    if (statusEl) {
      const q = currentQ();
      statusEl.textContent = q.lang === 'sql'
        ? (SQL_LIB ? 'SQLite 3.46 WASM Ready (Offline)' : 'SQLite Unavailable')
        : (PY_READY ? 'Python 3.12 Engine Ready (Offline)' : 'Python Unavailable');
    }
    renderPreview();
    initPlaygroundDb(state.pg.sqlPresetId);
  }

  function execSql(schemaSql, querySql) {
    if (!SQL_LIB) throw new Error('SQLite WASM engine not loaded yet.');
    const db = new SQL_LIB.Database();
    try {
      if (schemaSql) db.run(schemaSql);
      const t0 = performance.now();
      const results = db.exec(querySql);
      const ms = Math.round((performance.now() - t0) * 10) / 10;
      const last = results.length ? results[results.length - 1] : null;
      return { columns: last ? last.columns : [], values: last ? last.values : [], ms, hasTable: !!last };
    } finally {
      db.close();
    }
  }

  function normalizeCell(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : Number(v.toFixed(4)).toString();
    const n = Number(v);
    if (v !== '' && !Number.isNaN(n) && String(v).trim() === v && /^-?\d+(\.\d+)?$/.test(v)) {
      return Number.isInteger(n) ? String(n) : Number(n.toFixed(4)).toString();
    }
    return String(v);
  }

  function compareSqlOutputs(act, exp, orderMatters) {
    if (!act.hasTable) return { ok: false, reason: 'Your query returned no result set. Make sure you end with a SELECT statement.' };
    if (act.columns.length !== exp.columns.length) {
      return { ok: false, reason: `Expected ${exp.columns.length} column(s) [${exp.columns.join(', ')}], got ${act.columns.length} [${act.columns.join(', ')}].` };
    }
    const actColsL = act.columns.map(c => c.toLowerCase());
    const expColsL = exp.columns.map(c => c.toLowerCase());
    const colsMatch = actColsL.every((c, i) => c === expColsL[i]);
    if (act.values.length !== exp.values.length) {
      return { ok: false, reason: `Expected ${exp.values.length} row(s), got ${act.values.length}.` };
    }
    const normRows = (rows) => rows.map(r => r.map(normalizeCell));
    let aRows = normRows(act.values);
    let eRows = normRows(exp.values);
    if (!orderMatters) {
      const cmp = (x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y));
      aRows = [...aRows].sort(cmp);
      eRows = [...eRows].sort(cmp);
    }
    for (let r = 0; r < eRows.length; r++) {
      for (let c = 0; c < eRows[r].length; c++) {
        const av = aRows[r][c], ev = eRows[r][c];
        if (av !== ev) {
          const an = Number(av), en = Number(ev);
          if (!Number.isNaN(an) && !Number.isNaN(en) && Math.abs(an - en) <= 0.015) continue;
          return { ok: false, reason: `Mismatch at row ${r + 1}, column "${exp.columns[c]}": expected ${ev}, got ${av}.` };
        }
      }
    }
    if (!colsMatch) {
      return { ok: false, reason: `Values match, but column names differ! Expected [${exp.columns.join(', ')}], got [${act.columns.join(', ')}].` };
    }
    return { ok: true, reason: `All ${exp.values.length} row(s) and column aliases matched!` };
  }

  function execPython(userCode, testCases) {
    if (!PY_READY) throw new Error('Python engine still initializing.');
    const t0 = performance.now();
    const raw = window.__DATAOPS_PY_RUNNER__(userCode, JSON.stringify(testCases || []));
    const ms = Math.round((performance.now() - t0) * 10) / 10;
    return { ...JSON.parse(raw), ms };
  }

  // --- Scoring & Stats ---
  function computeStats() {
    let earned = 0, cleanSolves = 0, hintSolves = 0, solSolves = 0;
    const byLang = { sql: { solved: 0, total: 0, pts: 0, maxPts: 0 }, python: { solved: 0, total: 0, pts: 0, maxPts: 0 } };
    const byDiff = { starter: { solved: 0, total: 0 }, easy: { solved: 0, total: 0 }, medium: { solved: 0, total: 0 }, tough: { solved: 0, total: 0 } };
    const byTrack = { de: { solved: 0, total: 0 }, devops: { solved: 0, total: 0 } };
    const byBucket = {};
    const byTag = {};

    for (const q of QUESTIONS) {
      const mp = DIFF_POINTS[q.diff];
      byLang[q.lang].total++;
      byLang[q.lang].maxPts += mp;
      byDiff[q.diff].total++;
      byTrack[q.track].total++;
      const bk = `${q.lang}-${q.diff}`;
      if (!byBucket[bk]) byBucket[bk] = { solved: 0, total: 0 };
      byBucket[bk].total++;
      for (const t of q.tags) {
        if (!byTag[t]) byTag[t] = { solved: 0, total: 0 };
        byTag[t].total++;
      }

      const s = state.solved[q.id];
      if (s) {
        earned += s.pts;
        byLang[q.lang].solved++;
        byLang[q.lang].pts += s.pts;
        byDiff[q.diff].solved++;
        byTrack[q.track].solved++;
        byBucket[bk].solved++;
        for (const t of q.tags) byTag[t].solved++;
        if (s.mode === 'clean') cleanSolves++;
        else if (s.mode === 'hint') hintSolves++;
        else solSolves++;
      }
    }
    const solvedCount = cleanSolves + hintSolves + solSolves;
    const pct = Math.round((earned / MAX_TOTAL_POINTS) * 1000) / 10;
    let rank = 'Pipeline Apprentice';
    if (pct >= 80) rank = 'Principal Platform Architect';
    else if (pct >= 55) rank = 'Staff Data & SRE Engineer';
    else if (pct >= 30) rank = 'Senior Systems Builder';
    else if (pct >= 10) rank = 'DataOps Practitioner';

    return { earned, max: MAX_TOTAL_POINTS, pct, rank, solvedCount, cleanSolves, hintSolves, solSolves, byLang, byDiff, byTrack, byBucket, byTag };
  }

  function updateHeaderStats() {
    const st = computeStats();
    document.getElementById('top-score-text').textContent = `${st.earned.toLocaleString()} / ${st.max.toLocaleString()} pts (${st.solvedCount}/${QUESTIONS.length})`;
  }

  // --- Arena Rendering ---
  const currentQ = () => Q_MAP[state.activeId] || QUESTIONS[0];

  function filteredQuestions() {
    const s = ui.search.trim().toLowerCase();
    return QUESTIONS.filter(q => {
      if (ui.lang !== 'all' && q.lang !== ui.lang) return false;
      if (ui.track !== 'all' && q.track !== ui.track) return false;
      if (ui.diff !== 'all' && q.diff !== ui.diff) return false;
      if (ui.status === 'solved' && !state.solved[q.id]) return false;
      if (ui.status === 'unsolved' && state.solved[q.id]) return false;
      if (ui.status === 'bookmarked' && !state.bookmarks[q.id]) return false;
      if (s) {
        const hay = `${q.title} ${q.style} ${q.tags.join(' ')} ${q.prompt}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }

  function renderSidebar() {
    const list = filteredQuestions();
    const el = document.getElementById('question-list');
    if (!list.length) {
      el.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:12.5px;">No matching questions.</div>`;
      return;
    }
    el.innerHTML = list.map(q => {
      const qFull = Q_MAP[q.id];
      const isSolved = !!state.solved[q.id];
      const isAtt = !isSolved && !!state.attempted[q.id];
      const dotCls = isSolved ? 'solved' : (isAtt ? 'attempted' : '');
      const activeCls = q.id === state.activeId ? 'active' : '';
      const langCls = q.lang === 'sql' ? 'b-sql' : 'b-python';
      const diffCls = `b-${q.diff}`;
      const mark = state.bookmarks[q.id] ? '★ ' : '';
      return `<div class="q-item ${activeCls}" data-qid="${q.id}">
        <div class="q-item-top">
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="q-status-dot ${dotCls}"></span>
            <span class="mono" style="color:var(--text-muted);">#${qFull.num}</span>
            <span class="badge ${langCls}">${q.lang.toUpperCase()}</span>
            <span class="badge ${diffCls}">${diffLabel(q.diff)}</span>
          </div>
          <span class="badge b-neutral">${q.track === 'de' ? 'DE' : 'Ops'}</span>
        </div>
        <div class="q-item-title">${mark}${escHtml(q.title)}</div>
      </div>`;
    }).join('');
  }

  function renderTableHtml(columns, values, maxRows = 50) {
    if (!columns || !columns.length) return '<div style="padding:10px;color:var(--text-muted);font-size:12.5px;">Query returned 0 columns.</div>';
    const slice = values.slice(0, maxRows);
    return `<table class="data-table"><thead><tr>${columns.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead><tbody>` +
      (slice.length ? slice.map(row => `<tr>${row.map(v => v === null ? '<td class="null-val">NULL</td>' : `<td>${escHtml(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length}" style="color:var(--text-muted);">0 rows</td></tr>`) +
      `</tbody></table>` +
      (values.length > maxRows ? `<div style="padding:6px 10px;font-size:11.5px;color:var(--text-muted);">Showing first ${maxRows} of ${values.length} rows.</div>` : '');
  }

  function renderPreview() {
    const q = currentQ();
    const head = document.getElementById('preview-heading');
    const meta = document.getElementById('preview-meta');
    const tabs = document.getElementById('preview-tabs');
    const body = document.getElementById('preview-body');

    if (q.lang === 'sql') {
      head.textContent = 'Input Tables & Live Sample Rows';
      meta.textContent = `${q.tables.length} table(s)`;
      const activeTbl = (ui.previewTab && q.tables.includes(ui.previewTab)) ? ui.previewTab : q.tables[0];
      ui.previewTab = activeTbl;
      tabs.innerHTML = q.tables.map(t => `<button class="subtab ${t === activeTbl ? 'active' : ''}" data-ptab="${escHtml(t)}">${escHtml(t)}</button>`).join('') +
        `<button class="subtab ${ui.previewTab === '__ddl__' ? 'active' : ''}" data-ptab="__ddl__">DDL Schema</button>`;
      if (ui.previewTab === '__ddl__') {
        body.innerHTML = `<pre class="code-block" style="margin:0;border:0;border-radius:0;">${escHtml(q.schemaSql)}</pre>`;
      } else if (!SQL_LIB) {
        body.innerHTML = `<div style="padding:12px;color:var(--text-muted);">Loading SQLite engine...</div>`;
      } else {
        try {
          const res = execSql(q.schemaSql, `SELECT * FROM "${activeTbl}" LIMIT 30;`);
          body.innerHTML = renderTableHtml(res.columns, res.values);
        } catch (e) {
          body.innerHTML = `<div style="padding:10px;color:var(--err);">${escHtml(e.message)}</div>`;
        }
      }
    } else {
      head.textContent = 'Function Signature & Test Cases';
      meta.textContent = `${q.testCases.length} assertion suite(s)`;
      tabs.innerHTML = `<button class="subtab active">Assertions</button>`;
      body.innerHTML = `<div style="padding:10px 12px;">` +
        q.testCases.map((tc, i) => `<div style="margin-bottom:8px;"><div style="font-size:12px;font-weight:700;color:var(--text-sec);margin-bottom:3px;">Case ${i + 1}: ${escHtml(tc.label)}</div><pre class="code-block" style="margin:0;">${escHtml(tc.code)}</pre></div>`).join('') +
        `</div>`;
    }
  }

  function renderAssist() {
    const q = currentQ();
    const rev = state.revealed[q.id] || {};
    const body = document.getElementById('assist-body');
    document.querySelectorAll('.assist-tab').forEach(b => b.classList.toggle('active', b.dataset.assist === ui.assistTab));

    if (ui.assistTab === 'hint') {
      if (!rev.hint) {
        body.innerHTML = `<div class="locked-box">
          <div><strong>Hint is hidden</strong> — click only if you're stuck and want a conceptual nudge.</div>
          <button id="btn-reveal-hint" class="btn btn-sm btn-primary">Reveal Hint</button>
        </div>`;
      } else {
        body.innerHTML = `<div style="line-height:1.65;">${formatInlineProse(q.hint)}</div>`;
      }
    } else if (ui.assistTab === 'partial') {
      const stepsShown = rev.partialSteps || 0;
      const totalSteps = q.partial.steps.length;
      const showAll = stepsShown >= totalSteps;
      let html = `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${q.partial.concepts.map(c => `<span class="badge b-neutral">${escHtml(c)}</span>`).join('')}</div>
        <div style="display:flex;gap:6px;">
          ${!showAll ? `<button id="btn-next-step" class="btn btn-sm btn-primary">Reveal Step (${stepsShown + 1}/${totalSteps})</button>` : ''}
          ${!showAll ? `<button id="btn-all-steps" class="btn btn-sm">All Steps</button>` : ''}
        </div>
      </div>`;
      if (stepsShown === 0) {
        html += `<div style="color:var(--text-muted);font-size:13px;margin-bottom:10px;">Build your solution incrementally! Reveal one guided step at a time or load the fill-in-the-blank skeleton below without spoiling the complete solution.</div>`;
      } else {
        html += q.partial.steps.slice(0, stepsShown).map((st, idx) => `<div class="step-item"><strong>Step ${idx + 1}:</strong> ${formatInlineProse(st)}</div>`).join('');
      }
      if (!rev.partialSkeleton) {
        html += `<div style="margin-top:10px;display:flex;gap:8px;"><button id="btn-show-skeleton" class="btn btn-sm">Show Partial Skeleton (___ Blanks)</button></div>`;
      } else {
        html += `<div style="margin-top:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
            <strong style="font-size:12px;color:var(--text-sec);">Incremental Starter Skeleton (fill in the <code>___</code> blanks):</strong>
            <button id="btn-insert-skeleton" class="btn btn-sm btn-primary">Insert Into Editor</button>
          </div>
          <pre class="code-block">${escHtml(q.partial.scaffold)}</pre>
        </div>`;
      }
      body.innerHTML = html;
    } else if (ui.assistTab === 'solution') {
      if (!rev.solution) {
        body.innerHTML = `<div class="locked-box">
          <div><strong>Complete Solution Locked</strong> — when you haven't clicked Solution, use the <em>Hint</em> or <em>Partial Guide</em> tabs for incremental help!</div>
          <button id="btn-reveal-solution" class="btn btn-sm">Reveal Complete Solution</button>
        </div>`;
      } else {
        body.innerHTML = `<div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong>Reference Solution</strong>
            <button id="btn-load-solution" class="btn btn-sm btn-primary">Load Into Editor</button>
          </div>
          <pre class="code-block">${escHtml(q.solution)}</pre>
          <div style="margin-top:8px;color:var(--text-sec);font-size:13px;"><strong>Why this works:</strong> ${formatInlineProse(q.explanation)}</div>
        </div>`;
      }
    } else {
      const note = state.notes[q.id] || '';
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:6px;">
        <label style="font-size:12px;color:var(--text-muted);font-weight:600;">Personal Notes (saved locally for this question)</label>
        <textarea id="q-notes-input" class="ui-input" rows="5" style="width:100%;resize:vertical;" placeholder="Jot down edge cases, complexity notes, or gotchas...">${escHtml(note)}</textarea>
      </div>`;
    }
  }

  function renderOutput() {
    const out = document.getElementById('arena-output');
    const timing = document.getElementById('exec-timing');
    document.querySelectorAll('[data-out]').forEach(b => b.classList.toggle('active', b.dataset.out === ui.outputTab));
    const q = currentQ();
    const res = ui.lastExec;

    if (ui.outputTab === 'expected') {
      if (q.lang === 'sql') {
        if (!SQL_LIB) { out.innerHTML = '<div class="status-banner status-info">Loading SQLite...</div>'; return; }
        const exp = execSql(q.schemaSql, q.solution);
        out.innerHTML = `<div style="margin-bottom:8px;font-size:12.5px;color:var(--text-sec);">Expected columns (${exp.columns.length}) &amp; sample result shape (${exp.values.length} rows, ${q.expectedOrderMatters ? 'order matters' : 'any row order'}):</div>` +
          renderTableHtml(exp.columns, exp.values);
      } else {
        out.innerHTML = `<div style="font-size:12.5px;color:var(--text-sec);margin-bottom:8px;">Entry symbol: <code>${escHtml(q.fnName)}</code></div>` +
          q.testCases.map((t, i) => `<div class="test-card"><strong>Test ${i + 1}:</strong> ${escHtml(t.label)}<pre class="code-block">${escHtml(t.code)}</pre></div>`).join('');
      }
      return;
    }

    if (!res) {
      timing.textContent = '';
      out.innerHTML = `<div class="status-banner status-info">Write your ${q.lang.toUpperCase()} code above, then press <strong>Run</strong> (Ctrl+Enter) or <strong>Submit &amp; Check</strong> (Ctrl+Shift+Enter).</div>`;
      return;
    }
    timing.textContent = `${res.ms} ms`;

    if (res.lang === 'sql') {
      if (res.error) {
        out.innerHTML = `<div class="status-banner status-fail"><span>SQL Execution Error</span></div><pre class="code-block" style="color:var(--err);">${escHtml(res.error)}</pre>`;
        return;
      }
      if (ui.outputTab === 'grade') {
        if (res.checked) {
          out.innerHTML = `<div class="status-banner ${res.passed ? 'status-pass' : 'status-fail'}"><span>${res.passed ? 'PASSED' : 'NOT YET'} — ${escHtml(res.reason)}</span>${res.ptsEarned ? `<span>+${res.ptsEarned} pts</span>` : ''}</div>` +
            renderTableHtml(res.columns, res.values);
        } else {
          out.innerHTML = `<div class="status-banner status-info"><span>Query ran (${res.values.length} row(s)). Click <strong>Submit &amp; Check</strong> to grade!</span></div>` +
            renderTableHtml(res.columns, res.values);
        }
      } else {
        out.innerHTML = renderTableHtml(res.columns, res.values, 200);
      }
    } else {
      if (res.compileError) {
        out.innerHTML = `<div class="status-banner status-fail">Syntax / Runtime Error</div><pre class="code-block" style="color:var(--err);">${escHtml(res.compileError)}</pre>` +
          (res.stdout ? `<div><strong>Stdout:</strong><pre class="code-block">${escHtml(res.stdout)}</pre></div>` : '');
        return;
      }
      if (ui.outputTab === 'grade') {
        if (res.checked) {
          const passCnt = res.results.filter(r => r.passed).length;
          const allOk = passCnt === res.results.length;
          out.innerHTML = `<div class="status-banner ${allOk ? 'status-pass' : 'status-fail'}"><span>${allOk ? 'ALL TESTS PASSED' : 'TESTS FAILED'} (${passCnt}/${res.results.length})</span>${res.ptsEarned ? `<span>+${res.ptsEarned} pts</span>` : ''}</div>` +
            res.results.map((r, i) => `<div class="test-card ${r.passed ? 'pass' : 'fail'}">
              <div style="font-weight:700;font-size:12.5px;">${r.passed ? '✓ PASS' : '✗ FAIL'} — Case ${i + 1}: ${escHtml(r.label)}</div>
              ${r.error ? `<pre class="code-block" style="color:var(--err);">${escHtml(r.error)}</pre>` : ''}
            </div>`).join('') +
            (res.stdout ? `<div style="margin-top:8px;"><strong>Stdout:</strong><pre class="code-block">${escHtml(res.stdout)}</pre></div>` : '');
        } else {
          out.innerHTML = `<div class="status-banner status-info"><span>Executed cleanly (no runtime errors). Click <strong>Submit &amp; Check</strong> to run ${q.testCases.length} test assertions!</span></div>` +
            `<pre class="code-block">${escHtml(res.stdout || '(no stdout output — add print(...) or click Submit & Check)')}</pre>`;
        }
      } else {
        out.innerHTML = `<pre class="code-block">${escHtml(res.stdout || '(no stdout output)')}</pre>`;
      }
    }
  }

  function extractQuestionSummaryMeta(q) {
    if (q.lang === 'python') {
      const m = String(q.starterCode || '').match(/def\s+([^\n:]+):/);
      return m ? `Function: <code>def ${escHtml(m[1])}:</code>` : 'Python 3 function';
    }
    const tables = [];
    const re = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`]?(\w+)["'`]?\s*\(([^;]+)\)/gi;
    let m;
    while ((m = re.exec(String(q.schemaSql || ''))) !== null) {
      const cols = m[2]
        .split(',')
        .map(c => c.trim().split(/\s+/)[0]?.replace(/["'`]/g, ''))
        .filter(c => c && !/^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT)$/i.test(c));
      if (cols.length) tables.push(`${escHtml(m[1])}(${escHtml(cols.join(', '))})`);
    }
    return tables.length ? `Tables: <span class="mono">${tables.join(' · ')}</span>` : 'SQL query';
  }

  function renderArenaMobileQuestionRef(q) {
    const el = document.getElementById('arena-mobile-q-ref');
    if (!el || !q) return;
    el.innerHTML = `
      <div class="mobile-q-ref-hdr">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:0.04em;">Current Question Reference</span>
          <span class="badge b-${q.diff}">${diffLabel(q.diff)} (+${DIFF_POINTS[q.diff]} pts)</span>
        </div>
        <button id="btn-mob-ref-hints" class="btn btn-sm">Hints &amp; Tables</button>
      </div>
      <div class="mobile-q-ref-title">#${q.num}. ${escHtml(q.title)}</div>
      <div class="mobile-q-ref-prompt">${formatInlineProse(q.prompt)}</div>
      <div class="mobile-q-ref-cols">${extractQuestionSummaryMeta(q)}</div>
    `;
  }

  let arenaEditorApi = null;
  function loadQuestion(qid) {
    if (!Q_MAP[qid]) return;
    state.activeId = qid;
    const q = currentQ();
    ui.previewTab = null;
    ui.lastExec = null;
    ui.outputTab = 'grade';

    const pts = DIFF_POINTS[q.diff];
    const isSolved = !!state.solved[q.id];
    if (window.innerWidth <= 960 && !state.sidebarCollapsed) {
      state.sidebarCollapsed = true;
      ['arena-sidebar', 'pg-sidebar', 'course-sidebar'].forEach(id => {
        const sb = document.getElementById(id);
        if (sb) sb.classList.add('collapsed');
      });
    }
    document.getElementById('prob-meta').innerHTML = `
      <span class="badge ${q.lang === 'sql' ? 'b-sql' : 'b-python'}">${q.lang.toUpperCase()}</span>
      <span class="badge b-${q.diff}">${diffLabel(q.diff).toUpperCase()} (+${pts} pts)</span>
      <span class="badge b-neutral">${q.track === 'de' ? 'Data Engineering' : 'DevOps & SRE'}</span>
      <span class="badge b-neutral">${escHtml(q.style)}-style</span>
      ${q.tags.map(t => `<span class="badge b-neutral">${escHtml(t)}</span>`).join('')}
      ${isSolved ? `<span class="badge b-easy">Solved ✓</span>` : ''}
    `;
    document.getElementById('prob-title').textContent = `#${q.num}. ${q.title}`;
    document.getElementById('prob-prompt').innerHTML = formatInlineProse(q.prompt);
    renderArenaMobileQuestionRef(q);

    const bmk = document.getElementById('btn-bookmark');
    bmk.textContent = state.bookmarks[q.id] ? '★ Saved' : '☆ Save';

    const badge = document.getElementById('editor-lang-badge');
    badge.className = `badge ${q.lang === 'sql' ? 'b-sql' : 'b-python'}`;
    badge.textContent = q.lang === 'sql' ? 'SQL (SQLite 3)' : 'Python 3';
    const subBtn = document.getElementById('btn-submit-code');
    subBtn.className = `btn btn-sm ${q.lang === 'sql' ? 'btn-primary' : 'btn-py'}`;

    const engEl = document.getElementById('editor-engine-status');
    engEl.textContent = q.lang === 'sql'
      ? (SQL_LIB ? 'SQLite 3.46 WASM Ready (Offline)' : 'Initializing SQLite...')
      : (PY_READY ? 'Python 3.12 Engine Ready (Offline)' : 'Initializing Python...');

    const editor = document.getElementById('arena-editor');
    editor.value = state.drafts[q.id] ?? q.starterCode;
    arenaEditorApi.sync();

    renderSidebar();
    renderPreview();
    renderAssist();
    renderOutput();
    updateSprintBanner();
    persistNow();
  }

  function runArena(isSubmit) {
    const q = currentQ();
    const code = document.getElementById('arena-editor').value;
    state.drafts[q.id] = code;

    if (q.lang === 'sql') {
      try {
        const act = execSql(q.schemaSql, code);
        let checked = false, passed = false, reason = '', ptsEarned = 0;
        if (isSubmit) {
          checked = true;
          state.attempted[q.id] = (state.attempted[q.id] || 0) + 1;
          const exp = execSql(q.schemaSql, q.solution);
          const cmp = compareSqlOutputs(act, exp, q.expectedOrderMatters);
          passed = cmp.ok;
          reason = cmp.reason;
          if (passed) ptsEarned = recordSolve(q);
        }
        ui.lastExec = { lang: 'sql', ...act, checked, passed, reason, ptsEarned };
      } catch (e) {
        ui.lastExec = { lang: 'sql', error: e.message, ms: 0 };
      }
    } else {
      try {
        const res = execPython(code, isSubmit ? q.testCases : []);
        let checked = false, ptsEarned = 0;
        if (isSubmit) {
          checked = true;
          state.attempted[q.id] = (state.attempted[q.id] || 0) + 1;
          const allOk = !res.compileError && res.results.length === q.testCases.length && res.results.every(r => r.passed);
          if (allOk) ptsEarned = recordSolve(q);
        }
        ui.lastExec = { lang: 'python', ...res, checked, ptsEarned };
      } catch (e) {
        ui.lastExec = { lang: 'python', compileError: e.message, stdout: '', results: [], ms: 0 };
      }
    }

    if (ui.sprint && isSubmit) {
      const ok = ui.lastExec.lang === 'sql'
        ? !!ui.lastExec.passed
        : (!ui.lastExec.compileError && ui.lastExec.results.every(r => r.passed));
      ui.sprint.results[q.id] = ok;
    }

    ui.outputTab = 'grade';
    renderOutput();
    renderSidebar();
    updateHeaderStats();
    persistNow(true);
    syncAndroidWidget();
  }

  function recordSolve(q) {
    const rev = state.revealed[q.id] || {};
    const maxPts = DIFF_POINTS[q.diff];
    const mode = rev.solution ? 'solution' : (rev.hint ? 'hint' : 'clean');
    const pts = mode === 'solution' ? Math.round(maxPts * 0.5) : maxPts;
    const prev = state.solved[q.id];
    const today = new Date().toISOString().slice(0, 10);
    state.activityDates[today] = (state.activityDates[today] || 0) + 1;

    if (!prev || pts > prev.pts) {
      state.solved[q.id] = {
        solvedAt: new Date().toISOString(),
        pts,
        maxPts,
        mode,
        attempts: state.attempted[q.id] || 1
      };
      showToast(`Solved #${q.num}! +${pts} pts (${mode})`);
      return pts;
    }
    showToast(`Passed #${q.num} again ✓`);
    return 0;
  }

  // --- Playground ---
  let pgEditorApi = null;
  function initPlaygroundDb(presetId) {
    if (!SQL_LIB) return;
    if (pgDb) { try { pgDb.close(); } catch (_) {} }
    pgDb = new SQL_LIB.Database();
    const preset = PRESETS.sqlDatabases.find(x => x.id === presetId) || PRESETS.sqlDatabases[0];
    try { pgDb.run(preset.schemaSql); } catch (_) {}
    if (state.pg.mode === 'sql') renderPgExplorer();
  }

  function renderPgSidebar() {
    const isSql = state.pg.mode === 'sql';
    document.getElementById('pg-mode-sql').className = `btn btn-sm ${isSql ? 'btn-primary' : ''}`;
    document.getElementById('pg-mode-py').className = `btn btn-sm ${!isSql ? 'btn-py' : ''}`;
    const badge = document.getElementById('pg-lang-badge');
    badge.className = `badge ${isSql ? 'b-sql' : 'b-python'}`;
    badge.textContent = isSql ? 'SQLite 3 Sandbox' : 'Python 3 Sandbox';
    document.getElementById('pg-btn-run').className = `btn btn-sm ${isSql ? 'btn-primary' : 'btn-py'}`;
    document.getElementById('pg-btn-export-csv').style.display = isSql ? '' : 'none';
    document.getElementById('pg-btn-export-json').style.display = isSql ? '' : 'none';

    const sel = document.getElementById('pg-preset-select');
    if (isSql) {
      sel.innerHTML = PRESETS.sqlDatabases.map(d => `<option value="${d.id}">${escHtml(d.name)}</option>`).join('');
      sel.value = state.pg.sqlPresetId;
      const preset = PRESETS.sqlDatabases.find(x => x.id === state.pg.sqlPresetId) || PRESETS.sqlDatabases[0];
      document.getElementById('pg-editor').value = state.pg.sqlCode[preset.id] ?? preset.starterSql;
    } else {
      sel.innerHTML = PRESETS.pythonTemplates.map(t => `<option value="${t.id}">${escHtml(t.name)}</option>`).join('');
      sel.value = state.pg.pyPresetId;
      const preset = PRESETS.pythonTemplates.find(x => x.id === state.pg.pyPresetId) || PRESETS.pythonTemplates[0];
      document.getElementById('pg-editor').value = state.pg.pyCode[preset.id] ?? preset.code;
    }
    pgEditorApi.sync();
    renderPgExplorer();
  }

  function renderPgExplorer() {
    const title = document.getElementById('pg-explorer-title');
    const exp = document.getElementById('pg-explorer');
    if (state.pg.mode === 'sql') {
      title.textContent = 'Sandbox Tables (click to query)';
      if (!pgDb) { exp.innerHTML = '<div style="padding:10px;color:var(--text-muted);">Loading SQLite...</div>'; return; }
      const tbls = pgDb.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name;");
      const names = tbls.length ? tbls[0].values.map(r => r[0]) : [];
      let html = names.map(name => {
        const info = pgDb.exec(`PRAGMA table_info("${name}");`);
        const cols = info.length ? info[0].values.map(r => `${r[1]} (${r[2]})`).join(', ') : '';
        return `<div class="q-item" data-pg-table="${escHtml(name)}"><div class="q-item-title">${escHtml(name)}</div><div style="font-size:11px;color:var(--text-muted);">${escHtml(cols)}</div></div>`;
      }).join('');
      if (state.pg.snippets.length) {
        html += `<div style="padding:8px 6px 4px;font-size:11px;font-weight:700;color:var(--text-muted);">SAVED SNIPPETS</div>` +
          state.pg.snippets.filter(s => s.mode === 'sql').map((s, idx) => `<div class="q-item" data-pg-snip="${s.id}"><div class="q-item-title">${escHtml(s.name)}</div></div>`).join('');
      }
      exp.innerHTML = html || '<div style="padding:10px;color:var(--text-muted);">No tables yet. Run CREATE TABLE!</div>';
    } else {
      title.textContent = 'Python Stdlib & Saved Snippets';
      const mods = ['json', 're', 'collections', 'itertools', 'heapq', 'datetime', 'statistics', 'ipaddress', 'csv', 'hashlib', 'bisect', 'functools', 'math'];
      let html = `<div style="padding:8px 10px;display:flex;flex-wrap:wrap;gap:5px;">${mods.map(m => `<span class="badge b-python">${m}</span>`).join('')}</div>`;
      const pySnips = state.pg.snippets.filter(s => s.mode === 'python');
      if (pySnips.length) {
        html += `<div style="padding:8px 6px 4px;font-size:11px;font-weight:700;color:var(--text-muted);">SAVED SNIPPETS</div>` +
          pySnips.map(s => `<div class="q-item" data-pg-snip="${s.id}"><div class="q-item-title">${escHtml(s.name)}</div></div>`).join('');
      }
      exp.innerHTML = html;
    }
  }

  function runPlayground() {
    const code = document.getElementById('pg-editor').value;
    const out = document.getElementById('pg-output');
    const timing = document.getElementById('pg-timing');

    if (state.pg.mode === 'sql') {
      if (!pgDb) return;
      try {
        const t0 = performance.now();
        const results = pgDb.exec(code);
        const ms = Math.round((performance.now() - t0) * 10) / 10;
        timing.textContent = `${ms} ms`;
        renderPgExplorer();
        if (results.length) {
          pgLastResult = results[results.length - 1];
          out.innerHTML = `<div class="status-banner status-pass"><span>Executed (${pgLastResult.values.length} rows)</span></div>` +
            renderTableHtml(pgLastResult.columns, pgLastResult.values, 250);
        } else {
          pgLastResult = null;
          out.innerHTML = `<div class="status-banner status-pass"><span>Statement executed cleanly (DDL/DML, 0 result rows).</span></div>`;
        }
      } catch (e) {
        out.innerHTML = `<div class="status-banner status-fail">SQL Error</div><pre class="code-block" style="color:var(--err);">${escHtml(e.message)}</pre>`;
      }
    } else {
      try {
        const res = execPython(code, []);
        timing.textContent = `${res.ms} ms`;
        if (res.compileError) {
          out.innerHTML = `<div class="status-banner status-fail">Python Error</div><pre class="code-block" style="color:var(--err);">${escHtml(res.compileError)}</pre>` +
            (res.stdout ? `<pre class="code-block">${escHtml(res.stdout)}</pre>` : '');
        } else {
          out.innerHTML = `<div class="status-banner status-pass">Executed cleanly</div><pre class="code-block">${escHtml(res.stdout || '(no print output)')}</pre>`;
        }
      } catch (e) {
        out.innerHTML = `<div class="status-banner status-fail">Python Error</div><pre class="code-block" style="color:var(--err);">${escHtml(e.message)}</pre>`;
      }
    }
  }

  // --- Catalog & Sprint Drills ---
  function renderCatalog() {
    const s = document.getElementById('cat-search').value.trim().toLowerCase();
    const l = document.getElementById('cat-lang').value;
    const t = document.getElementById('cat-track').value;
    const d = document.getElementById('cat-diff').value;
    const st = document.getElementById('cat-status').value;

    const rows = QUESTIONS.filter(q => {
      if (l !== 'all' && q.lang !== l) return false;
      if (t !== 'all' && q.track !== t) return false;
      if (d !== 'all' && q.diff !== d) return false;
      if (st === 'solved' && !state.solved[q.id]) return false;
      if (st === 'unsolved' && state.solved[q.id]) return false;
      if (s && !`${q.title} ${q.tags.join(' ')} ${q.style}`.toLowerCase().includes(s)) return false;
      return true;
    });

    document.getElementById('catalog-tbody').innerHTML = rows.map(q => {
      const qFull = Q_MAP[q.id];
      const sol = state.solved[q.id];
      const stHtml = sol ? `<span class="badge b-easy">Solved (${sol.pts})</span>` : `<span class="badge b-neutral">Unsolved</span>`;
      return `<tr>
        <td>${stHtml}</td>
        <td class="mono">${qFull.num}</td>
        <td style="font-weight:600;white-space:normal;">${escHtml(q.title)}</td>
        <td><span class="badge ${q.lang === 'sql' ? 'b-sql' : 'b-python'}">${q.lang.toUpperCase()}</span></td>
        <td>${q.track === 'de' ? 'Data Eng' : 'DevOps'}</td>
        <td><span class="badge b-${q.diff}">${diffLabel(q.diff)}</span></td>
        <td>${escHtml(q.style)}</td>
        <td>${q.tags.map(tg => `<span class="badge b-neutral">${escHtml(tg)}</span>`).join(' ')}</td>
        <td class="mono">${DIFF_POINTS[q.diff]}</td>
        <td><button class="btn btn-sm btn-primary" data-open-q="${q.id}">Practice</button></td>
      </tr>`;
    }).join('');

    document.getElementById('famous-sites-grid').innerHTML = PRESETS.famousSites.map(site => `
      <div class="stat-card" style="padding:12px 14px;">
        <div style="font-weight:700;font-size:14px;">${escHtml(site.name)}</div>
        <div style="font-size:12.5px;color:var(--text-sec);margin:4px 0 8px;">${escHtml(site.focus)}</div>
        <a href="${escHtml(site.url)}" target="_blank" rel="noopener" style="font-size:12px;color:var(--accent);font-weight:600;text-decoration:none;">Visit ${escHtml(site.url)} ↗</a>
      </div>
    `).join('');
  }

  function startDrill(kind) {
    const pick = (arr, n) => {
      const unsolvedFirst = [...arr.filter(x => !state.solved[x.id]), ...arr.filter(x => !!state.solved[x.id])];
      return unsolvedFirst.slice(0, n).map(x => x.id);
    };
    let ids = [], title = '';
    if (kind === 'de-sql-10') {
      title = 'Data Engineering SQL Drill (10 Qs)';
      const pool = QUESTIONS.filter(q => q.lang === 'sql' && q.track === 'de');
      ids = [...pick(pool.filter(q => q.diff === 'easy'), 3), ...pick(pool.filter(q => q.diff === 'medium'), 5), ...pick(pool.filter(q => q.diff === 'tough'), 2)];
    } else if (kind === 'ops-py-10') {
      title = 'DevOps Python On-Call Drill (10 Qs)';
      const pool = QUESTIONS.filter(q => q.lang === 'python' && q.track === 'devops');
      ids = [...pick(pool.filter(q => q.diff === 'easy'), 3), ...pick(pool.filter(q => q.diff === 'medium'), 5), ...pick(pool.filter(q => q.diff === 'tough'), 2)];
    } else {
      title = 'Mixed Senior Benchmark (12 Qs)';
      ids = [
        ...pick(QUESTIONS.filter(q => q.lang === 'sql' && q.diff === 'easy'), 2),
        ...pick(QUESTIONS.filter(q => q.lang === 'sql' && q.diff === 'medium'), 2),
        ...pick(QUESTIONS.filter(q => q.lang === 'sql' && q.diff === 'tough'), 2),
        ...pick(QUESTIONS.filter(q => q.lang === 'python' && q.diff === 'easy'), 2),
        ...pick(QUESTIONS.filter(q => q.lang === 'python' && q.diff === 'medium'), 2),
        ...pick(QUESTIONS.filter(q => q.lang === 'python' && q.diff === 'tough'), 2),
      ];
    }
    ui.sprint = { title, ids, idx: 0, startMs: Date.now(), results: {} };
    clearInterval(sprintTimerHandle);
    sprintTimerHandle = setInterval(() => {
      if (!ui.sprint) return;
      const s = Math.floor((Date.now() - ui.sprint.startMs) / 1000);
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      document.getElementById('sprint-timer').textContent = `${mm}:${ss}`;
    }, 1000);
    switchView('arena');
    loadQuestion(ids[0]);
  }

  function updateSprintBanner() {
    const bar = document.getElementById('sprint-banner');
    if (!ui.sprint) { bar.classList.remove('active'); return; }
    bar.classList.add('active');
    document.getElementById('sprint-title').textContent = ui.sprint.title;
    document.getElementById('sprint-progress').textContent = `Question ${ui.sprint.idx + 1} / ${ui.sprint.ids.length}`;
  }

  function finishSprint() {
    if (!ui.sprint) return;
    clearInterval(sprintTimerHandle);
    const sp = ui.sprint;
    const elapsed = Math.floor((Date.now() - sp.startMs) / 1000);
    let earned = 0, possible = 0, passed = 0;
    const rowsHtml = sp.ids.map(id => {
      const q = Q_MAP[id];
      const maxP = DIFF_POINTS[q.diff];
      possible += maxP;
      const ok = !!sp.results[id];
      if (ok) { passed++; earned += (state.solved[id]?.pts || maxP); }
      return `<tr>
        <td><span class="badge ${ok ? 'b-easy' : 'b-tough'}">${ok ? 'PASS' : 'UNSOLVED'}</span></td>
        <td>${escHtml(q.title)}</td>
        <td><span class="badge ${q.lang === 'sql' ? 'b-sql' : 'b-python'}">${q.lang.toUpperCase()}</span></td>
        <td><span class="badge b-${q.diff}">${diffLabel(q.diff)}</span></td>
        <td class="mono">${ok ? (state.solved[id]?.pts || maxP) : 0}/${maxP}</td>
      </tr>`;
    }).join('');
    const pct = Math.round((earned / possible) * 100);
    openModal('End-of-Session Achievement Scorecard', `
      <div class="grid-cards">
        <div class="stat-card"><div class="stat-label">Session Score</div><div class="stat-value">${earned} / ${possible}</div><div>${pct}% achieved</div></div>
        <div class="stat-card"><div class="stat-label">Solved in Drill</div><div class="stat-value">${passed} / ${sp.ids.length}</div><div>Time: ${Math.floor(elapsed / 60)}m ${elapsed % 60}s</div></div>
      </div>
      <div class="data-table-wrap"><table class="data-table" style="font-family:inherit;"><thead><tr><th>Result</th><th>Question</th><th>Lang</th><th>Diff</th><th>Pts</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
    `);
    ui.sprint = null;
    updateSprintBanner();
  }

  // --- 200-Topic Architecture Courses (100 Data Engineering + 100 Senior DevOps) ---
  const currentPl = () => PL_MAP[state.course.activePlId] || PIPELINES[0];
  const plTrack = (p) => p.track || MOD_MAP[p.moduleId]?.track || 'de';
  const plNumBadge = (p) => (plTrack(p) === 'devops' ? `D#${p.num - 100}` : `#${p.num}`);

  const STAGE_PALETTES = [
    { name: 'emerald', gradA: '#10b981', gradB: '#047857', stroke: '#059669', tint: 'rgba(16, 185, 129, 0.13)', chip: '#059669' },
    { name: 'azure', gradA: '#0ea5e9', gradB: '#0369a1', stroke: '#0284c7', tint: 'rgba(14, 165, 233, 0.13)', chip: '#0284c7' },
    { name: 'amber', gradA: '#f59e0b', gradB: '#b45309', stroke: '#d97706', tint: 'rgba(245, 158, 11, 0.14)', chip: '#d97706' },
    { name: 'cobalt', gradA: '#2563eb', gradB: '#1e40af', stroke: '#1d4ed8', tint: 'rgba(37, 99, 235, 0.13)', chip: '#1d4ed8' },
    { name: 'terracotta', gradA: '#ea580c', gradB: '#9a3412', stroke: '#c2410c', tint: 'rgba(234, 88, 12, 0.13)', chip: '#c2410c' },
    { name: 'crimson', gradA: '#e11d48', gradB: '#9f1239', stroke: '#be123c', tint: 'rgba(225, 29, 72, 0.13)', chip: '#be123c' }
  ];

  function stagePalette(st, idx) {
    return STAGE_PALETTES[idx % STAGE_PALETTES.length];
  }

  function stageIconMarkup(idx, cx, cy) {
    const kind = idx % 6;
    if (kind === 0) {
      return `<ellipse cx="${cx}" cy="${cy - 4}" rx="6.5" ry="2.6" fill="none" stroke="#ffffff" stroke-width="1.6"/>
        <path d="M ${cx - 6.5} ${cy - 4} v 8 c 0 1.5 2.9 2.6 6.5 2.6 s 6.5-1.1 6.5-2.6 v -8" fill="none" stroke="#ffffff" stroke-width="1.6"/>`;
    }
    if (kind === 1) {
      return `<path d="M ${cx + 1} ${cy - 7} L ${cx - 5} ${cy + 1} h 5 l -1 6 L ${cx + 5} ${cy - 1} h -5 z" fill="#ffffff"/>`;
    }
    if (kind === 2) {
      return `<circle cx="${cx}" cy="${cy}" r="3.4" fill="none" stroke="#ffffff" stroke-width="1.7"/>
        <path d="M ${cx} ${cy - 7} v 2.2 M ${cx} ${cy + 4.8} v 2.2 M ${cx - 7} ${cy} h 2.2 M ${cx + 4.8} ${cy} h 2.2 M ${cx - 5} ${cy - 5} l 1.6 1.6 M ${cx + 3.4} ${cy + 3.4} l 1.6 1.6 M ${cx + 5} ${cy - 5} l -1.6 1.6 M ${cx - 3.4} ${cy + 3.4} l -1.6 1.6" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>`;
    }
    if (kind === 3) {
      return `<polygon points="${cx},${cy - 6.5} ${cx + 7},${cy - 2.5} ${cx},${cy + 1.5} ${cx - 7},${cy - 2.5}" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M ${cx - 7} ${cy + 1.5} L ${cx} ${cy + 5.5} L ${cx + 7} ${cy + 1.5} M ${cx - 7} ${cy + 4.8} L ${cx} ${cy + 8.6} L ${cx + 7} ${cy + 4.8}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>`;
    }
    if (kind === 4) {
      return `<path d="M ${cx - 6} ${cy + 4} L ${cx - 1.5} ${cy - 1} L ${cx + 1.5} ${cy + 2} L ${cx + 6.5} ${cy - 4}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M ${cx + 2.5} ${cy - 4} h 4 v 4" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    return `<path d="M ${cx} ${cy - 6.8} L ${cx + 6} ${cy - 4.2} v 4.5 c 0 3.7-2.6 6.5-6 7.7 c -3.4-1.2-6-4-6-7.7 v -4.5 z" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M ${cx - 2.5} ${cy + 0.5} l 1.8 1.9 l 3.5-3.6" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  let svgUidCounter = 0;

  function filteredPipelines() {
    const q = courseUi.search.trim().toLowerCase();
    return PIPELINES.filter(p => {
      if (courseUi.track !== 'all' && plTrack(p) !== courseUi.track) return false;
      if (courseUi.moduleId !== 'all' && p.moduleId !== courseUi.moduleId) return false;
      if (courseUi.latency !== 'all' && p.latencyTier !== courseUi.latency) return false;
      const done = !!state.course.completed[p.id];
      const bmk = !!state.course.bookmarks[p.id];
      if (courseUi.status === 'completed' && !done) return false;
      if (courseUi.status === 'uncompleted' && done) return false;
      if (courseUi.status === 'bookmarked' && !bmk) return false;
      if (q) {
        const hay = [
          p.title, p.tagline, p.latencyTier, p.difficulty, plTrack(p),
          ...(p.dataKind || []),
          ...(p.companies || []).map(c => `${c.name} ${c.role}`),
          ...(p.softwareLevels || []).map(s => `${s.level} ${s.pick} ${s.whyUpperHand}`),
          ...(p.tips || [])
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function svgWrapLines(str, maxChars = 28, maxLines = 2) {
    const words = String(str || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (next.length <= maxChars) cur = next;
      else {
        if (cur) lines.push(cur);
        cur = w.length > maxChars ? w.slice(0, maxChars - 1) + '…' : w;
        if (lines.length === maxLines - 1) break;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === 0) lines.push('');
    return lines;
  }

  function toMermaidSource(pl) {
    const lines = ['flowchart LR'];
    const st = pl.diagram.stages;
    st.forEach((s, i) => {
      const lbl = `${s.layer}: ${s.name}\\n(${s.tech})`.replace(/"/g, "'");
      lines.push(`  S${i + 1}["${lbl}"]`);
    });
    for (let i = 0; i < st.length - 1; i++) {
      lines.push(`  S${i + 1} --> S${i + 2}`);
    }
    if (pl.diagram.altPath) {
      const alt = pl.diagram.altPath.replace(/"/g, "'");
      lines.push(`  S${st.length} -. "DLQ / Recovery: ${alt}" .-> S2`);
    }
    return lines.join('\n');
  }

  function diagramNodeKeys(pl) {
    return [...pl.diagram.stages.map((_, i) => String(i)), 'dlq', 'insights'];
  }

  function stepDiagramNode(pl, curKey, delta) {
    const keys = diagramNodeKeys(pl);
    const idx = Math.max(0, keys.indexOf(String(curKey ?? '0')));
    return keys[(idx + delta + keys.length) % keys.length];
  }

  function matchStageSoftware(pl, st) {
    if (!pl.softwareLevels || !pl.softwareLevels.length) return null;
    const hay = `${st.layer} ${st.name} ${st.tech}`.toLowerCase();
    for (const sw of pl.softwareLevels) {
      const tokens = `${sw.level} ${sw.pick}`.toLowerCase().split(/[\s/,&-]+/).filter(w => w.length >= 3);
      if (tokens.some(t => hay.includes(t))) return sw;
    }
    return null;
  }

  function renderKnowledgeDialogHtml(pl, nodeKey, isMinimized) {
    const keys = diagramNodeKeys(pl);
    const key = keys.includes(String(nodeKey)) ? String(nodeKey) : '0';
    const pos = keys.indexOf(key) + 1;
    const total = keys.length;
    const minLbl = isMinimized ? 'Show Details' : 'Hide';

    let badgeCls = 'b-sql';
    let badgeTxt = `Node ${pos} / ${total}`;
    let title = '';
    let bodyHtml = '';

    if (key === 'dlq') {
      badgeCls = 'b-medium';
      badgeTxt = `Node ${pos} / ${total} · Recovery & Failure`;
      title = 'DLQ, Rollback & Recovery Path';
      bodyHtml = `
        <div><strong>Recovery Flow:</strong> ${escHtml(pl.diagram.altPath)}</div>
        <div class="k-dialog-callout">
          <strong style="color:var(--warn);">Known Failure Modes &amp; Risks:</strong><br/>
          ${pl.cons.map(c => `&bull; ${escHtml(c)}`).join('<br/>')}
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);"><strong>When a Rival Wins:</strong> ${escHtml(pl.superiority.beatenBy)}</div>
      `;
    } else if (key === 'insights') {
      badgeCls = 'b-easy';
      badgeTxt = `Node ${pos} / ${total} · Companies & Tips`;
      title = `${plNumBadge(pl)} Production Companies & Architect Playbook`;
      const comps = pl.companies.map(c => `<strong>${escHtml(c.name)}:</strong> ${escHtml(c.role)}`).join('<br/>');
      const tipsHtml = pl.tips.map((t, i) => `<div><strong>Tip ${i + 1}:</strong> ${formatInlineProse(t)}</div>`).join('');
      bodyHtml = `
        <div><strong style="color:var(--accent);">Real Deployments:</strong><br/>${comps}</div>
        <div class="k-dialog-callout">
          <strong style="color:var(--ok);">10-Yr Principal Rule:</strong> ${escHtml(pl.superiority.ruleOfThumb)}<br/>
          <strong style="color:var(--accent);">Superior Over:</strong> ${escHtml(pl.superiority.beats)} &mdash; ${escHtml(pl.superiority.whySuperior)}
        </div>
        <div class="k-dialog-callout">${tipsHtml}</div>
      `;
    } else {
      const idx = Number(key) || 0;
      const st = pl.diagram.stages[idx] || pl.diagram.stages[0];
      const sw = matchStageSoftware(pl, st);
      const isDev = plTrack(pl) === 'devops';
      badgeCls = isDev ? 'b-python' : 'b-sql';
      badgeTxt = `Stage ${idx + 1} / ${total} · ${escHtml(st.layer)}`;
      title = st.name;
      bodyHtml = `
        <div><strong>What happens here:</strong> ${escHtml(st.detail)}</div>
        <div class="k-dialog-callout">
          <strong style="color:var(--accent);">Stack Tech:</strong> <code class="mono">${escHtml(st.tech)}</code><br/>
          ${sw
            ? `<strong style="color:var(--py-accent);">Why ${escHtml(sw.pick)} Wins (${escHtml(sw.level)}):</strong> ${escHtml(sw.whyUpperHand)}`
            : `<strong style="color:var(--ok);">10-Yr Architect Rule:</strong> ${escHtml(pl.superiority.ruleOfThumb)}`}
        </div>
      `;
    }

    return `
      <div class="k-dialog-top">
        <div class="k-dialog-title-wrap">
          <div><span class="badge ${badgeCls}">${badgeTxt}</span></div>
          <div class="k-dialog-title">${escHtml(title)}</div>
        </div>
        <div class="k-dialog-btns">
          <button class="btn btn-sm" data-kact="prev" title="Previous Node">&lsaquo; Prev</button>
          <button class="btn btn-sm btn-primary" data-kact="next" title="Next Node">Next &rsaquo;</button>
          <button class="btn btn-sm btn-ghost" data-kact="min" title="Collapse or Expand Dialog">${minLbl}</button>
        </div>
      </div>
      <div class="k-dialog-body">${bodyHtml}</div>
    `;
  }

  function renderStackPipelineSvg(pl, selectedKey) {
    const uid = `dg${++svgUidCounter}_`;
    const stages = pl.diagram.stages;
    const selStr = String(selectedKey ?? '0');
    const W = 388;
    const padX = 14;
    const cardW = W - padX * 2;
    const cardH = 104;
    const hdrH = 30;
    const gapY = 24;
    let curY = 14;

    const pals = stages.map((st, i) => stagePalette(st, i));
    const gradDefs = pals.map((pal, i) => `
      <linearGradient id="${uid}g${i}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pal.gradA}"/>
        <stop offset="100%" stop-color="${pal.gradB}"/>
      </linearGradient>
      <marker id="${uid}arr${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${pal.stroke}"/>
      </marker>`).join('');

    let bodySvg = '';
    stages.forEach((st, i) => {
      const y = curY;
      const pal = pals[i];
      const isSel = selStr === String(i);
      const detLine = svgWrapLines(st.detail, 48, 1)[0];
      const nameLine = svgWrapLines(st.name, 34, 1)[0];
      const techLine = svgWrapLines(st.tech, 38, 1)[0];
      bodySvg += `
        <g class="svg-stage-group ${isSel ? 'selected' : ''}" data-stage-idx="${i}" filter="url(#${uid}shadow)">
          <rect x="${padX}" y="${y}" width="${cardW}" height="${cardH}" rx="12" fill="var(--bg-panel)" stroke="${pal.stroke}" stroke-width="${isSel ? '3' : '1.6'}" class="svg-stage-box" />
          <path d="M ${padX + 12} ${y} h ${cardW - 24} a 12 12 0 0 1 12 12 v ${hdrH - 12} h ${-cardW} v ${-(hdrH - 12)} a 12 12 0 0 1 12 -12 z" fill="url(#${uid}g${i})" />
          <circle cx="${padX + 19}" cy="${y + hdrH / 2}" r="9.5" fill="rgba(255,255,255,0.24)" />
          <text x="${padX + 19}" y="${y + hdrH / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">${i + 1}</text>
          <text x="${padX + 36}" y="${y + hdrH / 2 + 4}" font-size="11.8" font-weight="800" fill="#ffffff" style="text-transform:uppercase;letter-spacing:0.05em;">${escHtml(st.layer)}</text>
          ${isSel ? `<rect x="${padX + cardW - 70}" y="${y + 6}" width="58" height="18" rx="9" fill="rgba(255,255,255,0.26)"/><text x="${padX + cardW - 41}" y="${y + 18.5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">VIEWING</text>` : ''}
          <text x="${padX + 13}" y="${y + hdrH + 22}" font-size="15.5" font-weight="800" fill="var(--text-main)">${escHtml(nameLine)}</text>
          <text x="${padX + 13}" y="${y + hdrH + 40}" font-size="11.8" fill="var(--text-sec)">${escHtml(detLine)}</text>
          <rect x="${padX + 11}" y="${y + cardH - 25}" width="${cardW - 22}" height="19" rx="5" fill="${pal.tint}" />
          <text x="${padX + 17}" y="${y + cardH - 12}" font-size="11.5" font-weight="700" fill="${pal.chip}" class="mono">${escHtml(techLine)}</text>
        </g>`;
      if (i < stages.length - 1) {
        bodySvg += `<line x1="${W / 2}" y1="${y + cardH}" x2="${W / 2}" y2="${y + cardH + gapY - 6}" stroke="${pals[i + 1].stroke}" stroke-width="2.6" marker-end="url(#${uid}arr${i + 1})" />`;
      }
      curY += cardH + gapY;
    });

    // Clickable DLQ / Recovery stack card
    const isDlq = selStr === 'dlq';
    const dlqNum = stages.length + 1;
    const altLine = svgWrapLines(pl.diagram.altPath, 46, 1)[0];
    bodySvg += `<line x1="${W / 2}" y1="${curY - gapY}" x2="${W / 2}" y2="${curY - 6}" stroke="#be123c" stroke-width="2.2" stroke-dasharray="4 3" marker-end="url(#${uid}warnArr)" />`;
    bodySvg += `
      <g class="svg-stage-group ${isDlq ? 'selected' : ''}" data-stage-idx="dlq" filter="url(#${uid}shadow)">
        <rect x="${padX}" y="${curY}" width="${cardW}" height="76" rx="12" fill="var(--bg-panel)" stroke="#d97706" stroke-width="${isDlq ? '3' : '1.8'}" stroke-dasharray="${isDlq ? 'none' : '6 3'}" class="svg-stage-box" />
        <rect x="${padX + 12}" y="${curY + 10}" width="186" height="20" rx="6" fill="url(#${uid}dlqGrad)"/>
        <text x="${padX + 20}" y="${curY + 23.5}" font-size="10.2" font-weight="800" fill="#ffffff">${dlqNum}. DLQ · ROLLBACK · RECOVERY</text>
        ${isDlq ? `<text x="${padX + cardW - 14}" y="${curY + 23.5}" text-anchor="end" font-size="10" font-weight="800" fill="#d97706">VIEWING</text>` : ''}
        <text x="${padX + 12}" y="${curY + 47}" font-size="13" font-weight="700" fill="var(--text-main)">${escHtml(altLine)}</text>
        <text x="${padX + 12}" y="${curY + 64}" font-size="11.5" fill="var(--text-muted)">Tap for failure modes, trade-offs &amp; recovery plan</text>
      </g>`;
    curY += 76 + 18;

    // Clickable Companies, Superiority & Pro Tips stack card
    const isIns = selStr === 'insights';
    const insNum = stages.length + 2;
    const compNames = svgWrapLines(pl.companies.map(c => c.name).join(' · ') + ` · ${pl.tips.length} Tips`, 44, 1)[0];
    bodySvg += `<line x1="${W / 2}" y1="${curY - 18}" x2="${W / 2}" y2="${curY - 6}" stroke="#059669" stroke-width="2.2" marker-end="url(#${uid}arr0)" />`;
    bodySvg += `
      <g class="svg-stage-group ${isIns ? 'selected' : ''}" data-stage-idx="insights" filter="url(#${uid}shadow)">
        <rect x="${padX}" y="${curY}" width="${cardW}" height="76" rx="12" fill="var(--bg-panel)" stroke="#059669" stroke-width="${isIns ? '3' : '1.6'}" class="svg-stage-box" />
        <rect x="${padX + 12}" y="${curY + 10}" width="218" height="20" rx="6" fill="url(#${uid}g0)"/>
        <text x="${padX + 20}" y="${curY + 23.5}" font-size="10.2" font-weight="800" fill="#ffffff">${insNum}. COMPANIES · RULES · PRO TIPS</text>
        ${isIns ? `<text x="${padX + cardW - 14}" y="${curY + 23.5}" text-anchor="end" font-size="10" font-weight="800" fill="#059669">VIEWING</text>` : ''}
        <text x="${padX + 12}" y="${curY + 47}" font-size="13.5" font-weight="700" fill="var(--text-main)">${escHtml(compNames)}</text>
        <text x="${padX + 12}" y="${curY + 64}" font-size="11.5" fill="var(--text-muted)">Tap for company deployments, superiority &amp; field tips</text>
      </g>`;
    const totalH = curY + 76 + 16;

    return `<svg viewBox="0 0 ${W} ${totalH}" class="svg-diagram svg-diagram-stack" role="img" aria-label="Sequential architecture diagram for ${escHtml(pl.title)}">
      <defs>
        <pattern id="${uid}grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.15" fill="var(--border-strong)" opacity="0.5"/>
        </pattern>
        <filter id="${uid}shadow" x="-6%" y="-6%" width="112%" height="118%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#0f172a" flood-opacity="0.14"/>
        </filter>
        <linearGradient id="${uid}dlqGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
        <marker id="${uid}warnArr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#be123c" />
        </marker>
        ${gradDefs}
      </defs>
      <rect x="0" y="0" width="${W}" height="${totalH}" rx="12" fill="url(#${uid}grid)"/>
      ${bodySvg}
    </svg>`;
  }

  function renderPipelineSvg(pl, selectedKey, opts = {}) {
    const useStack = Boolean(opts.stack || (typeof window !== 'undefined' && window.innerWidth <= 760));
    if (useStack) return renderStackPipelineSvg(pl, selectedKey);

    const uid = `dg${++svgUidCounter}_`;
    const stages = pl.diagram.stages;
    const selStr = String(selectedKey ?? '0');
    const cols = 3;
    const cardW = 278;
    const cardH = 98;
    const hdrH = 28;
    const gapX = 36;
    const gapY = 36;
    const padX = 22;
    const padY = 18;
    const rows = Math.ceil(stages.length / cols);
    const totalW = padX * 2 + cols * cardW + (cols - 1) * gapX;
    const altY = padY + rows * cardH + (rows - 1) * gapY + 24;
    const dlqH = 48;
    const totalH = altY + dlqH + 16;

    const coords = stages.map((_, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      return { x: padX + c * (cardW + gapX), y: padY + r * (cardH + gapY) };
    });

    const pals = stages.map((st, i) => stagePalette(st, i));
    const gradDefs = pals.map((pal, i) => `
      <linearGradient id="${uid}g${i}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pal.gradA}"/>
        <stop offset="100%" stop-color="${pal.gradB}"/>
      </linearGradient>
      <marker id="${uid}arr${i}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${pal.stroke}"/>
      </marker>`).join('');

    let paths = '';
    for (let i = 0; i < stages.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      const nextPal = pals[i + 1];
      const sameRow = Math.floor(i / cols) === Math.floor((i + 1) / cols);
      if (sameRow) {
        const x1 = a.x + cardW;
        const y1 = a.y + cardH / 2 + 4;
        const x2 = b.x - 5;
        paths += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="${nextPal.stroke}" stroke-width="2.6" stroke-linecap="round" marker-end="url(#${uid}arr${i + 1})" />`;
      } else {
        const sx = a.x + cardW / 2;
        const sy = a.y + cardH;
        const midY = a.y + cardH + gapY / 2;
        const ex = b.x + cardW / 2;
        const ey = b.y - 5;
        paths += `<path d="M ${sx} ${sy} L ${sx} ${midY} L ${ex} ${midY} L ${ex} ${ey}" fill="none" stroke="${nextPal.stroke}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#${uid}arr${i + 1})" />`;
      }
    }

    const railX = 8;
    const firstMidY = coords[0].y + cardH / 2;
    const dlqMidY = altY + dlqH / 2;
    const lastBox = coords[stages.length - 1];
    const startRx = lastBox.x + cardW / 2;
    const startRy = lastBox.y + cardH;
    const dlqBoxW = totalW - padX * 2;
    const altText = svgWrapLines(pl.diagram.altPath, 100, 2);

    const nodes = stages.map((st, i) => {
      const { x, y } = coords[i];
      const pal = pals[i];
      const isSel = selStr === String(i);
      const nameLines = svgWrapLines(st.name, 30, 2);
      const techLines = svgWrapLines(st.tech, 37, 1);
      return `
        <g class="svg-stage-group ${isSel ? 'selected' : ''}" data-stage-idx="${i}" filter="url(#${uid}shadow)">
          <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="11" fill="var(--bg-panel)" stroke="${pal.stroke}" stroke-width="${isSel ? '2.8' : '1.6'}" class="svg-stage-box" />
          <path d="M ${x + 11} ${y} h ${cardW - 22} a 11 11 0 0 1 11 11 v ${hdrH - 11} h ${-cardW} v ${-(hdrH - 11)} a 11 11 0 0 1 11 -11 z" fill="url(#${uid}g${i})" />
          <circle cx="${x + 18}" cy="${y + hdrH / 2}" r="10.5" fill="rgba(255,255,255,0.22)" />
          ${stageIconMarkup(i, x + 18, y + hdrH / 2)}
          <text x="${x + 35}" y="${y + hdrH / 2 + 4}" font-size="11" font-weight="800" fill="#ffffff" style="text-transform:uppercase;letter-spacing:0.05em;">${i + 1}. ${escHtml(st.layer)}</text>
          <text x="${x + 12}" y="${y + hdrH + 19}" font-size="12.8" font-weight="700" fill="var(--text-main)">
            ${nameLines.map((ln, li) => `<tspan x="${x + 12}" dy="${li === 0 ? 0 : 14.5}">${escHtml(ln)}</tspan>`).join('')}
          </text>
          <rect x="${x + 9}" y="${y + cardH - 24}" width="${cardW - 18}" height="18" rx="5" fill="${pal.tint}" />
          <text x="${x + 15}" y="${y + cardH - 11.5}" font-size="10.8" font-weight="700" fill="${pal.chip}" class="mono">${escHtml(techLines[0])}</text>
        </g>`;
    }).join('');

    return `<svg viewBox="0 0 ${totalW} ${totalH}" class="svg-diagram" role="img" aria-label="End-to-end architecture diagram for ${escHtml(pl.title)}">
      <defs>
        <pattern id="${uid}grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.15" fill="var(--border-strong)" opacity="0.55"/>
        </pattern>
        <filter id="${uid}shadow" x="-6%" y="-6%" width="112%" height="118%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#0f172a" flood-opacity="0.10"/>
        </filter>
        <linearGradient id="${uid}dlqGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
        <marker id="${uid}warnArr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#be123c" />
        </marker>
        ${gradDefs}
      </defs>
      <rect x="0" y="0" width="${totalW}" height="${totalH}" rx="12" fill="url(#${uid}grid)"/>
      ${paths}
      <path d="M ${startRx} ${startRy} L ${startRx} ${altY}" fill="none" stroke="#be123c" stroke-width="2" stroke-dasharray="5 4" />
      <g class="svg-stage-group ${selStr === 'dlq' ? 'selected' : ''}" data-stage-idx="dlq">
        <rect x="${padX}" y="${altY}" width="${dlqBoxW}" height="${dlqH}" rx="10" fill="var(--bg-panel)" stroke="url(#${uid}dlqGrad)" stroke-width="${selStr === 'dlq' ? '2.6' : '1.8'}" stroke-dasharray="6 3" class="svg-stage-box" />
        <rect x="${padX + 10}" y="${altY + 8}" width="174" height="17" rx="5" fill="url(#${uid}dlqGrad)"/>
        <text x="${padX + 17}" y="${altY + 20}" font-size="9.5" font-weight="800" fill="#ffffff" style="text-transform:uppercase;letter-spacing:0.04em;">DLQ · ROLLBACK · RECOVERY</text>
        <text x="${padX + 10}" y="${altY + 37}" font-size="11.4" font-weight="600" fill="var(--text-sec)">${escHtml(altText.join(' '))}</text>
      </g>
      <path d="M ${padX} ${dlqMidY} L ${railX} ${dlqMidY} L ${railX} ${firstMidY} L ${coords[0].x - 5} ${firstMidY}" fill="none" stroke="#d97706" stroke-width="2" stroke-linejoin="round" stroke-dasharray="5 4" marker-end="url(#${uid}warnArr)" />
      ${nodes}
    </svg>`;
  }

  function renderCourseSidebar() {
    document.querySelectorAll('[data-ctrack]').forEach(b => b.classList.toggle('active', b.dataset.ctrack === courseUi.track));
    const modSel = document.getElementById('course-module-filter');
    if (modSel) {
      const mods = COURSE_META.modules.filter(m => courseUi.track === 'all' || m.track === courseUi.track);
      if (courseUi.moduleId !== 'all' && !mods.some(m => m.id === courseUi.moduleId)) {
        courseUi.moduleId = 'all';
      }
      const trackTotal = courseUi.track === 'all' ? PIPELINES.length : PIPELINES.filter(p => plTrack(p) === courseUi.track).length;
      modSel.innerHTML = `<option value="all">All ${mods.length} Modules (${trackTotal})</option>` +
        mods.map(m => `<option value="${m.id}" ${courseUi.moduleId === m.id ? 'selected' : ''}>M${m.num}: ${escHtml(m.shortTitle)} (${m.range})</option>`).join('');
    }
    const latSel = document.getElementById('course-latency-filter');
    if (latSel) {
      const curLat = courseUi.latency;
      const tierPool = [...new Set(PIPELINES.filter(p => courseUi.track === 'all' || plTrack(p) === courseUi.track).map(p => p.latencyTier))];
      latSel.innerHTML = `<option value="all">All Latencies</option>` +
        tierPool.map(lt => `<option value="${escHtml(lt)}" ${curLat === lt ? 'selected' : ''}>${escHtml(lt)}</option>`).join('');
    }
    const doneCount = PIPELINES.filter(p => state.course.completed[p.id]).length;
    document.getElementById('course-progress-badge').textContent = `${doneCount} / ${PIPELINES.length} Done`;
    document.getElementById('course-progress-fill').style.width = `${Math.round((doneCount / PIPELINES.length) * 100)}%`;

    const list = filteredPipelines();
    const el = document.getElementById('course-list');
    if (!list.length) {
      el.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:12.5px;">No matching architecture lessons.</div>`;
      return;
    }

    let lastMod = null;
    el.innerHTML = list.map(p => {
      const m = MOD_MAP[p.moduleId];
      const trk = plTrack(p);
      let hdr = '';
      if (m && m.id !== lastMod) {
        lastMod = m.id;
        const prefix = trk === 'devops' ? 'DEVOPS' : 'DATA ENG';
        hdr = `<div class="course-mod-hdr">${prefix} · M${m.num}: ${escHtml(m.shortTitle)}</div>`;
      }
      const isDone = !!state.course.completed[p.id];
      const isActive = p.id === state.course.activePlId;
      const mark = state.course.bookmarks[p.id] ? '★ ' : '';
      const spot = p.companies.find(c => c.spotlight) || p.companies[0];
      const trkBadge = trk === 'devops'
        ? `<span class="badge b-python">DevOps</span>`
        : `<span class="badge b-sql">Data Eng</span>`;
      return `${hdr}<div class="q-item ${isActive ? 'active' : ''}" data-plid="${p.id}">
        <div class="q-item-top">
          <div style="display:flex;align-items:center;gap:5px;min-width:0;">
            <span class="q-status-dot ${isDone ? 'solved' : ''}"></span>
            <span class="mono" style="color:var(--text-muted);">${plNumBadge(p)}</span>
            ${trkBadge}
            <span class="badge b-neutral">${escHtml(p.difficulty)}</span>
          </div>
          <span style="font-size:11px;color:var(--text-muted);max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(spot ? spot.name : '')}</span>
        </div>
        <div class="q-item-title">${mark}${escHtml(p.title)}</div>
      </div>`;
    }).join('');
  }

  function renderCourseExtrasHtml(pl, stageIdx, note) {
    return `
      <div class="course-two-col">
        <div class="stat-card">
          <h3 style="margin:0 0 10px;font-size:14.5px;">Real Companies &amp; Production Deployments</h3>
          ${pl.companies.map(c => `<div style="margin-bottom:10px;padding:9px 11px;border-radius:8px;background:${c.spotlight ? 'var(--accent-soft)' : 'var(--bg-subtle)'};border:1px solid var(--border);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <strong style="font-size:13.5px;color:var(--text-main);">${escHtml(c.name)}</strong>
              ${c.spotlight ? `<span class="badge b-easy">Primary Spotlight</span>` : ''}
            </div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:3px;line-height:1.5;">${escHtml(c.role)}</div>
          </div>`).join('')}
          <div style="margin-top:10px;font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Engineering Blogs &amp; Architecture References</div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6;">
            ${pl.articles.map(a => `<li><a href="${escHtml(a.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:600;">${escHtml(a.title)}</a> <span style="color:var(--text-muted);">(${escHtml(a.outlet)})</span></li>`).join('')}
          </ul>
        </div>

        <div class="stat-card">
          <h3 style="margin:0 0 10px;font-size:14.5px;">Complete End-to-End Flow Breakdown</h3>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${pl.diagram.stages.map((s, idx) => `<div style="display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:6px 8px;border-radius:6px;background:${idx === stageIdx ? 'var(--accent-soft)' : 'transparent'};cursor:pointer;" data-stage-idx="${idx}">
              <span class="badge b-neutral mono" style="flex-shrink:0;">${idx + 1}. ${escHtml(s.layer)}</span>
              <div><strong>${escHtml(s.name)}</strong> (<span class="mono" style="font-size:11.5px;color:var(--py-accent);">${escHtml(s.tech)}</span>) &mdash; <span style="color:var(--text-sec);">${escHtml(s.detail)}</span></div>
            </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="stat-card" style="margin-bottom:16px;">
        <h3 style="margin:0 0 10px;font-size:14.5px;">Software Stack by Level &amp; Why Each Tool Gives the Upper Hand</h3>
        <div style="overflow-x:auto;">
          <table class="data-table" style="font-family:inherit;">
            <thead><tr><th>Architecture Level</th><th>Recommended Software</th><th>Why It Gives the Upper Hand</th></tr></thead>
            <tbody>
              ${pl.softwareLevels.map(sw => `<tr>
                <td><span class="badge b-neutral">${escHtml(sw.level)}</span></td>
                <td><strong>${escHtml(sw.pick)}</strong></td>
                <td style="white-space:normal;color:var(--text-sec);">${escHtml(sw.whyUpperHand)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="sup-box">
        <h3 style="margin:0 0 10px;font-size:15px;">Architecture Superiority: Why Pick This vs. Alternatives</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;font-size:13.5px;line-height:1.55;">
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--ok);text-transform:uppercase;">Superior Over</div>
            <strong>${escHtml(pl.superiority.beats)}</strong>
            <div style="color:var(--text-sec);margin-top:3px;">${escHtml(pl.superiority.whySuperior)}</div>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--warn);text-transform:uppercase;">When a Rival Architecture Wins</div>
            <div style="color:var(--text-sec);margin-top:3px;">${escHtml(pl.superiority.beatenBy)}</div>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;">10-Yr Principal Rule of Thumb</div>
            <div style="color:var(--text-main);font-weight:600;margin-top:3px;">${escHtml(pl.superiority.ruleOfThumb)}</div>
          </div>
        </div>
      </div>

      <div class="course-two-col">
        <div class="stat-card pro-card">
          <h3 style="margin:0 0 8px;font-size:14.5px;color:var(--ok);">Strengths &amp; Architectural Advantages</h3>
          <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--text-sec);">
            ${pl.pros.map(x => `<li>${escHtml(x)}</li>`).join('')}
          </ul>
        </div>
        <div class="stat-card con-card">
          <h3 style="margin:0 0 8px;font-size:14.5px;color:var(--err);">Trade-Offs, Failure Modes &amp; Risks</h3>
          <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--text-sec);">
            ${pl.cons.map(x => `<li>${escHtml(x)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="stat-card" style="margin-bottom:16px;">
        <h3 style="margin:0 0 10px;font-size:14.5px;">Production Tips &amp; War-Story Lessons</h3>
        ${pl.tips.map((t, i) => `<div class="tip-item"><div class="tip-num">${i + 1}</div><div>${formatInlineProse(t)}</div></div>`).join('')}
      </div>

      <div class="stat-card">
        <h3 style="margin:0 0 8px;font-size:14.5px;">Personal Architecture Notes (Saved Locally)</h3>
        <textarea id="course-note-input" class="ui-input" rows="3" style="width:100%;resize:vertical;" placeholder="Save system design notes, trade-offs, or interview talking points for ${plNumBadge(pl)}...">${escHtml(note)}</textarea>
      </div>
    `;
  }

  function renderCourseLesson() {
    const pl = currentPl();
    const mod = MOD_MAP[pl.moduleId];
    const trk = plTrack(pl);
    const isDone = !!state.course.completed[pl.id];
    const isBmk = !!state.course.bookmarks[pl.id];
    const nodeKey = String(courseUi.selectedNode ?? courseUi.selectedStage ?? '0');
    const stageIdx = nodeKey === 'dlq' || nodeKey === 'insights' ? -1 : Math.min(Number(nodeKey) || 0, pl.diagram.stages.length - 1);
    const selStage = stageIdx >= 0 ? pl.diagram.stages[stageIdx] : null;
    const note = state.course.notes[pl.id] || '';
    const mermaidText = toMermaidSource(pl);
    const trkTag = trk === 'devops' ? 'DevOps 10yr Architect' : 'Data Engineering';
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 760;

    if (isMobile) {
      return `
        <div class="container-xl">
          <div class="mob-course-head">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <span class="badge ${trk === 'devops' ? 'b-python' : 'b-sql'}">${trk === 'devops' ? 'DevOps' : 'Data Eng'} · ${plNumBadge(pl)} · ${escHtml(pl.latencyTier)}</span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button id="btn-pl-bookmark" class="btn btn-sm">${isBmk ? '★' : '☆'}</button>
                <button id="btn-pl-complete" class="btn btn-sm ${isDone ? '' : 'btn-primary'}">${isDone ? 'Done ✓' : 'Complete'}</button>
              </div>
            </div>
            <h1 class="mob-course-title">${escHtml(pl.title)}</h1>
            <div style="font-size:12.5px;color:var(--text-muted);">Tap any box below to inspect knowledge, recovery &amp; company tips, or open <strong>Fullscreen Diagram</strong> above.</div>
          </div>

          <div class="diagram-card" style="margin-bottom:12px;">
            <div class="svg-diagram-wrap">
              ${renderPipelineSvg(pl, nodeKey, { stack: true })}
            </div>
          </div>

          <button id="btn-toggle-mob-details" class="btn" style="width:100%;margin-bottom:12px;">
            ${courseUi.showMobDetails ? 'Hide Written Reference Tables &amp; Notes' : 'Show Full Reference Tables, Mermaid &amp; Notes'}
          </button>
          ${courseUi.showMobDetails ? `
            <div class="stat-card" style="margin-bottom:12px;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
                <button id="btn-pl-compare" class="btn btn-sm">Compare Against...</button>
                <button id="btn-toggle-mermaid" class="btn btn-sm">${courseUi.showMermaid ? 'Hide Mermaid' : 'Mermaid Source'}</button>
                <button id="btn-copy-mermaid" class="btn btn-sm">Copy Mermaid</button>
              </div>
              ${courseUi.showMermaid ? `<pre class="code-block">${escHtml(mermaidText)}</pre>` : ''}
              <p style="margin:0;font-size:13.5px;color:var(--text-sec);">${escHtml(pl.tagline)}</p>
            </div>
            ${renderCourseExtrasHtml(pl, stageIdx >= 0 ? stageIdx : 0, note)}
          ` : ''}
        </div>
      `;
    }

    return `
      <div class="container-xl">
        <div class="course-hero">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge ${trk === 'devops' ? 'b-python' : 'b-sql'}">${trkTag} · M${mod.num}: ${escHtml(mod.shortTitle)}</span>
              <span class="badge b-medium">${escHtml(pl.latencyTier)}</span>
              <span class="badge b-neutral">${escHtml(pl.difficulty)}</span>
              ${pl.dataKind.map(d => `<span class="badge b-neutral">${escHtml(d)}</span>`).join('')}
              ${isDone ? `<span class="badge b-easy">Completed ✓</span>` : ''}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button id="btn-pl-bookmark" class="btn btn-sm">${isBmk ? '★ Saved' : '☆ Save'}</button>
              <button id="btn-pl-compare" class="btn btn-sm">Compare Against...</button>
              <button id="btn-pl-complete" class="btn btn-sm ${isDone ? '' : 'btn-primary'}">${isDone ? 'Completed ✓' : 'Mark Completed'}</button>
            </div>
          </div>
          <h1 style="margin:4px 0 6px;font-size:21px;line-height:1.3;">${plNumBadge(pl)}. ${escHtml(pl.title)}</h1>
          <p style="margin:0;color:var(--text-sec);font-size:14px;line-height:1.55;">${escHtml(pl.tagline)}</p>

          <div class="course-metrics-strip">
            <div class="metric-pill-box"><div class="metric-pill-label">Throughput / Scale</div><div class="metric-pill-val">${escHtml(pl.metrics.throughput)}</div></div>
            <div class="metric-pill-box"><div class="metric-pill-label">Cost Profile</div><div class="metric-pill-val">${escHtml(pl.metrics.costProfile)}</div></div>
            <div class="metric-pill-box"><div class="metric-pill-label">Ops Burden</div><div class="metric-pill-val">${escHtml(pl.metrics.opsBurden)}</div></div>
            <div class="metric-pill-box"><div class="metric-pill-label">Guarantee / Consistency</div><div class="metric-pill-val">${escHtml(pl.metrics.consistency)}</div></div>
          </div>
        </div>

        <div class="diagram-card">
          <div class="diagram-hdr">
            <div>
              <strong style="font-size:13.5px;">End-to-End Multi-Color Architecture Diagram (Click Any Stage to Inspect)</strong>
              <span style="font-size:12px;color:var(--text-muted);margin-left:8px;">Source &rarr; Build/Ingest &rarr; Compute/Mesh &rarr; Store/State &rarr; Serve/Verify + Recovery</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button id="btn-toggle-mermaid" class="btn btn-sm">${courseUi.showMermaid ? 'Hide Mermaid' : 'Mermaid Source'}</button>
              <button id="btn-copy-mermaid" class="btn btn-sm">Copy Mermaid</button>
            </div>
          </div>
          <div class="svg-diagram-wrap">
            ${renderPipelineSvg(pl, nodeKey)}
          </div>
          ${courseUi.showMermaid ? `<pre class="code-block" style="margin:0;border-left:0;border-right:0;border-radius:0;">${escHtml(mermaidText)}</pre>` : ''}
          <div class="stage-detail-bar">
            ${nodeKey === 'dlq'
              ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="badge b-medium">Recovery &amp; DLQ Path</span><strong>Failure Handling &amp; Rollback</strong></div><div style="font-size:13.5px;color:var(--text-sec);">${escHtml(pl.diagram.altPath)}</div>`
              : `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="badge b-sql">Stage ${stageIdx + 1}: ${escHtml(selStage.layer)}</span>
                  <strong style="font-size:14px;">${escHtml(selStage.name)}</strong>
                  <code style="font-size:12px;">${escHtml(selStage.tech)}</code>
                </div>
                <div style="font-size:13.5px;color:var(--text-sec);line-height:1.55;">${escHtml(selStage.detail)}</div>`
            }
          </div>
        </div>

        ${renderCourseExtrasHtml(pl, stageIdx >= 0 ? stageIdx : 0, note)}
      </div>
    `;
  }

  function renderCourseComparator() {
    const L = PL_MAP[state.course.compareLeft] || PIPELINES[0];
    const R = PL_MAP[state.course.compareRight] || PIPELINES[100] || PIPELINES[1];
    const opts = (selId) => PIPELINES.map(p => `<option value="${p.id}" ${p.id === selId ? 'selected' : ''}>${plNumBadge(p)}. ${escHtml(p.title)}</option>`).join('');
    return `
      <div class="container-xl">
        <div class="stat-card" style="margin-bottom:16px;">
          <h2 style="margin:0 0 6px;font-size:19px;">Head-to-Head Architecture Comparator (200 Topics)</h2>
          <p style="margin:0 0 12px;font-size:13px;color:var(--text-muted);">Compare any two of the 200 Data Engineering &amp; Senior DevOps architectures side-by-side on latency, stack, cost, failure behavior, and trade-offs.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            ${COURSE_META.famousDuels.map(d => `<button class="duel-chip" data-duel-left="${d.left}" data-duel-right="${d.right}">${escHtml(d.title)}</button>`).join('')}
          </div>
          <div class="compare-selectors">
            <select id="cmp-left-sel" class="ui-select">${opts(L.id)}</select>
            <button id="btn-cmp-swap" class="btn btn-sm" title="Swap Architectures">&#8646;</button>
            <select id="cmp-right-sel" class="ui-select">${opts(R.id)}</select>
          </div>
        </div>

        <div class="compare-grid">
          <div class="cmp-cell cmp-label">Architecture</div>
          <div class="cmp-cell cmp-hdr">${plNumBadge(L)}. ${escHtml(L.title)} <button class="btn btn-sm" style="margin-left:6px;" data-open-pl="${L.id}">Open Lesson</button></div>
          <div class="cmp-cell cmp-hdr">${plNumBadge(R)}. ${escHtml(R.title)} <button class="btn btn-sm" style="margin-left:6px;" data-open-pl="${R.id}">Open Lesson</button></div>

          <div class="cmp-cell cmp-label">Latency / Cadence</div>
          <div class="cmp-cell"><span class="badge b-python">${escHtml(L.latencyTier)}</span></div>
          <div class="cmp-cell"><span class="badge b-python">${escHtml(R.latencyTier)}</span></div>

          <div class="cmp-cell cmp-label">Workload Fit</div>
          <div class="cmp-cell">${L.dataKind.map(k => `<span class="badge b-neutral">${escHtml(k)}</span>`).join(' ')}</div>
          <div class="cmp-cell">${R.dataKind.map(k => `<span class="badge b-neutral">${escHtml(k)}</span>`).join(' ')}</div>

          <div class="cmp-cell cmp-label">Scale &amp; Ops</div>
          <div class="cmp-cell"><strong>Scale:</strong> ${escHtml(L.metrics.throughput)}<br><strong>Ops:</strong> ${escHtml(L.metrics.opsBurden)}<br><strong>Cost:</strong> ${escHtml(L.metrics.costProfile)}</div>
          <div class="cmp-cell"><strong>Scale:</strong> ${escHtml(R.metrics.throughput)}<br><strong>Ops:</strong> ${escHtml(R.metrics.opsBurden)}<br><strong>Cost:</strong> ${escHtml(R.metrics.costProfile)}</div>

          <div class="cmp-cell cmp-label">Companies</div>
          <div class="cmp-cell">${L.companies.map(c => `<strong>${escHtml(c.name)}</strong>: ${escHtml(c.role)}`).join('<br>')}</div>
          <div class="cmp-cell">${R.companies.map(c => `<strong>${escHtml(c.name)}</strong>: ${escHtml(c.role)}`).join('<br>')}</div>

          <div class="cmp-cell cmp-label">Core Software Stack</div>
          <div class="cmp-cell">${L.diagram.stages.map(s => `<span class="badge b-neutral">${escHtml(s.layer)}</span> ${escHtml(s.tech)}`).join('<br>')}</div>
          <div class="cmp-cell">${R.diagram.stages.map(s => `<span class="badge b-neutral">${escHtml(s.layer)}</span> ${escHtml(s.tech)}`).join('<br>')}</div>

          <div class="cmp-cell cmp-label">Why Superior</div>
          <div class="cmp-cell"><strong style="color:var(--ok);">Beats:</strong> ${escHtml(L.superiority.beats)}<br>${escHtml(L.superiority.whySuperior)}<br><em>Weak vs:</em> ${escHtml(L.superiority.beatenBy)}</div>
          <div class="cmp-cell"><strong style="color:var(--ok);">Beats:</strong> ${escHtml(R.superiority.beats)}<br>${escHtml(R.superiority.whySuperior)}<br><em>Weak vs:</em> ${escHtml(R.superiority.beatenBy)}</div>

          <div class="cmp-cell cmp-label">Rule of Thumb</div>
          <div class="cmp-cell"><strong>${escHtml(L.superiority.ruleOfThumb)}</strong></div>
          <div class="cmp-cell"><strong>${escHtml(R.superiority.ruleOfThumb)}</strong></div>

          <div class="cmp-cell cmp-label">Top Field Tip</div>
          <div class="cmp-cell">${formatInlineProse(L.tips[0])}</div>
          <div class="cmp-cell">${formatInlineProse(R.tips[0])}</div>
        </div>
      </div>
    `;
  }

  function filterAdvisorMatches() {
    const kw = courseUi.advKeyword.trim().toLowerCase();
    return PIPELINES.filter(p => {
      if (courseUi.track !== 'all' && plTrack(p) !== courseUi.track) return false;
      if (courseUi.advLatency !== 'all' && p.latencyTier !== courseUi.advLatency) return false;
      if (courseUi.advDiff !== 'all' && p.difficulty !== courseUi.advDiff) return false;
      if (kw) {
        const hay = `${p.title} ${plTrack(p)} ${p.dataKind.join(' ')} ${p.superiority.ruleOfThumb} ${p.tips.join(' ')} ${p.softwareLevels.map(s => s.pick).join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderAdvisorCardsHtml(matches) {
    return `
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">Showing <strong>${matches.length}</strong> matching architecture(s).</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
        ${matches.slice(0, 40).map(p => `<div class="stat-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <span class="badge ${plTrack(p) === 'devops' ? 'b-python' : 'b-sql'}">${plNumBadge(p)} · ${escHtml(p.latencyTier)}</span>
            <span class="badge b-neutral">${escHtml(p.difficulty)}</span>
          </div>
          <h4 style="margin:0 0 6px;font-size:14.5px;">${escHtml(p.title)}</h4>
          <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:8px;"><strong>Rule:</strong> ${escHtml(p.superiority.ruleOfThumb)}</div>
          <div style="font-size:12px;background:var(--warn-soft);padding:7px 9px;border-radius:6px;margin-bottom:10px;">
            <strong style="color:var(--warn);">Top Tip:</strong> ${formatInlineProse(p.tips[0])}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" data-open-pl="${p.id}">Study Diagram</button>
            <button class="btn btn-sm" data-set-cmp-right="${p.id}">Compare vs Current</button>
          </div>
        </div>`).join('')}
      </div>
      ${matches.length > 40 ? `<div style="margin-top:12px;text-align:center;color:var(--text-muted);font-size:13px;">Showing top 40 of ${matches.length} matches — narrow search keyword to focus further.</div>` : ''}
    `;
  }

  function renderCourseAdvisor() {
    const matches = filterAdvisorMatches();
    return `
      <div class="container-xl">
        <div class="stat-card" style="margin-bottom:16px;">
          <h2 style="margin:0 0 6px;font-size:19px;">Architecture Selector &amp; 400+ Field Tips Vault</h2>
          <p style="margin:0 0 12px;font-size:13px;color:var(--text-muted);">Match your workload, latency SLA, Kubernetes/Terraform constraints, and team maturity across all 200 Data Engineering &amp; Senior DevOps blueprints.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <input id="adv-kw-input" class="ui-input" style="flex:1;min-width:220px;" value="${escHtml(courseUi.advKeyword)}" placeholder="Search software or pattern (e.g., Iceberg, Karpenter, Terraform, ClickHouse, Istio, Vault)..." />
            <select id="adv-lat-sel" class="ui-select">
              <option value="all" ${courseUi.advLatency === 'all' ? 'selected' : ''}>Any Latency / Cadence</option>
              ${COURSE_META.latencyTiers.map(lt => `<option value="${lt}" ${courseUi.advLatency === lt ? 'selected' : ''}>${lt}</option>`).join('')}
            </select>
            <select id="adv-diff-sel" class="ui-select">
              <option value="all" ${courseUi.advDiff === 'all' ? 'selected' : ''}>Any Tier</option>
              ${['Foundational', 'Intermediate', 'Advanced', 'Principal'].map(d => `<option value="${d}" ${courseUi.advDiff === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="adv-results">${renderAdvisorCardsHtml(matches)}</div>
      </div>
    `;
  }

  function syncCourseKnowledgeDialog() {
    const dlg = document.getElementById('course-k-dialog');
    if (!dlg) return;
    const show = state.course.activeTab === 'lesson' && typeof window !== 'undefined' && window.innerWidth <= 760;
    dlg.classList.toggle('active', show);
    dlg.classList.toggle('minimized', !!courseUi.dialogMin);
    if (show) {
      dlg.innerHTML = renderKnowledgeDialogHtml(currentPl(), courseUi.selectedNode, courseUi.dialogMin);
    } else {
      dlg.innerHTML = '';
    }
  }

  function renderCourseMain() {
    document.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('active', b.dataset.ctab === state.course.activeTab));
    document.getElementById('course-nav-actions').style.display = state.course.activeTab === 'lesson' ? 'flex' : 'none';
    const body = document.getElementById('course-body');
    const prevScroll = body.scrollTop;
    if (state.course.activeTab === 'compare') body.innerHTML = renderCourseComparator();
    else if (state.course.activeTab === 'advisor') body.innerHTML = renderCourseAdvisor();
    else body.innerHTML = renderCourseLesson();
    body.scrollTop = prevScroll;
    syncCourseKnowledgeDialog();
  }

  function renderCourseAll() {
    renderCourseSidebar();
    renderCourseMain();
  }

  function loadPipelineLesson(plId) {
    if (!PL_MAP[plId]) return;
    state.course.activePlId = plId;
    state.course.activeTab = 'lesson';
    courseUi.selectedStage = 0;
    courseUi.selectedNode = '0';
    courseUi.showMobDetails = false;
    if (window.innerWidth <= 960) {
      state.sidebarCollapsed = true;
      const sb = document.getElementById('course-sidebar');
      if (sb) sb.classList.add('collapsed');
    }
    renderCourseAll();
    document.getElementById('course-body').scrollTop = 0;
    persistNow();
  }

  // --- Scorecard & Memory Vault ---
  function renderScorecard() {
    const st = computeStats();
    const topTags = Object.entries(st.byTag).sort((a, b) => b[1].total - a[1].total).slice(0, 12);
    const deDone = PIPELINES.filter(p => plTrack(p) === 'de' && state.course.completed[p.id]).length;
    const deTotal = PIPELINES.filter(p => plTrack(p) === 'de').length;
    const devDone = PIPELINES.filter(p => plTrack(p) === 'devops' && state.course.completed[p.id]).length;
    const devTotal = PIPELINES.filter(p => plTrack(p) === 'devops').length;
    const bar = (num, den) => {
      const p = den ? Math.round((num / den) * 100) : 0;
      return `<div class="progress-track"><div class="progress-fill" style="width:${p}%;"></div></div>`;
    };
    const root = document.getElementById('scorecard-root');
    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <div>
          <h2 style="margin:0;font-size:22px;">Achievement Scorecard &amp; Persistent Memory</h2>
          <p style="margin:4px 0 0;color:var(--text-muted);font-size:13px;">Rank: <strong style="color:var(--accent);">${escHtml(st.rank)}</strong> — progress automatically saves across phone &amp; desktop closes.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="btn-export-progress" class="btn btn-primary">Download Backup (.json)</button>
          <label class="btn" style="cursor:pointer;">Restore Backup (.json)<input id="input-import-progress" type="file" accept=".json" style="display:none;" /></label>
          <button id="btn-reset-progress" class="btn" style="color:var(--err);">Reset Progress</button>
        </div>
      </div>

      <div class="grid-cards">
        <div class="stat-card">
          <div class="stat-label">Total Achievement Score</div>
          <div class="stat-value">${st.earned.toLocaleString()} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${st.max.toLocaleString()} pts</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">${st.pct}% mastery</div>
          ${bar(st.earned, st.max)}
        </div>
        <div class="stat-card">
          <div class="stat-label">Questions Completed</div>
          <div class="stat-value">${st.solvedCount} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${QUESTIONS.length}</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">${st.cleanSolves} clean · ${st.hintSolves} hint-assisted · ${st.solSolves} solution-viewed</div>
          ${bar(st.solvedCount, QUESTIONS.length)}
        </div>
        <div class="stat-card">
          <div class="stat-label">SQL Mastery (50W / 50E / 100M / 50T)</div>
          <div class="stat-value">${st.byLang.sql.solved} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${st.byLang.sql.total}</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">W: ${st.byBucket['sql-starter'].solved}/50 · E: ${st.byBucket['sql-easy'].solved}/50 · M: ${st.byBucket['sql-medium'].solved}/100 · T: ${st.byBucket['sql-tough'].solved}/50</div>
          ${bar(st.byLang.sql.solved, st.byLang.sql.total)}
        </div>
        <div class="stat-card">
          <div class="stat-label">Python Mastery (50W / 50E / 100M / 50T)</div>
          <div class="stat-value">${st.byLang.python.solved} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${st.byLang.python.total}</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">W: ${st.byBucket['python-starter'].solved}/50 · E: ${st.byBucket['python-easy'].solved}/50 · M: ${st.byBucket['python-medium'].solved}/100 · T: ${st.byBucket['python-tough'].solved}/50</div>
          ${bar(st.byLang.python.solved, st.byLang.python.total)}
        </div>
        <div class="stat-card">
          <div class="stat-label">Data Pipelines Track</div>
          <div class="stat-value">${deDone} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${deTotal}</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">10 modules · Data Engineering diagrams</div>
          ${bar(deDone, deTotal)}
        </div>
        <div class="stat-card">
          <div class="stat-label">DevOps 10yr Architect Track</div>
          <div class="stat-value">${devDone} <span style="font-size:14px;color:var(--text-muted);font-weight:600;">/ ${devTotal}</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">CI/CD · Terraform · K8s · Multi-Region</div>
          ${bar(devDone, devTotal)}
        </div>
        <div class="stat-card">
          <div class="stat-label">Swipe Reels Learning Streak</div>
          <div class="stat-value">${state.reels.streakDays || 0}d <span style="font-size:14px;color:var(--text-muted);font-weight:600;">· ${state.reels.xp || 0} XP</span></div>
          <div style="font-size:12.5px;color:var(--text-sec);">${Object.keys(state.reels.learned || {}).length} mastered · ${state.reels.freezes ?? 1} streak shield(s)</div>
          ${bar(Object.keys(state.reels.learned || {}).length, PIPELINES.length)}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
        <div class="stat-card">
          <h3 style="margin:0 0 12px;font-size:15px;">Domain Track &amp; Difficulty Breakdown</h3>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><strong>Data Engineering</strong><span>${st.byTrack.de.solved} / ${st.byTrack.de.total}</span></div>${bar(st.byTrack.de.solved, st.byTrack.de.total)}</div>
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><strong>DevOps &amp; SRE</strong><span>${st.byTrack.devops.solved} / ${st.byTrack.devops.total}</span></div>${bar(st.byTrack.devops.solved, st.byTrack.devops.total)}</div>
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>Warmup (5 pts each)</span><span>${st.byDiff.starter.solved} / ${st.byDiff.starter.total}</span></div>${bar(st.byDiff.starter.solved, st.byDiff.starter.total)}</div>
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>Easy (10 pts each)</span><span>${st.byDiff.easy.solved} / ${st.byDiff.easy.total}</span></div>${bar(st.byDiff.easy.solved, st.byDiff.easy.total)}</div>
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>Medium (25 pts each)</span><span>${st.byDiff.medium.solved} / ${st.byDiff.medium.total}</span></div>${bar(st.byDiff.medium.solved, st.byDiff.medium.total)}</div>
            <div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>Tough (50 pts each)</span><span>${st.byDiff.tough.solved} / ${st.byDiff.tough.total}</span></div>${bar(st.byDiff.tough.solved, st.byDiff.tough.total)}</div>
          </div>
        </div>

        <div class="stat-card">
          <h3 style="margin:0 0 12px;font-size:15px;">Top Topic Coverage</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            ${topTags.map(([tag, v]) => `<div>
              <div style="display:flex;justify-content:space-between;font-size:12px;"><span>${escHtml(tag)}</span><span class="mono">${v.solved}/${v.total}</span></div>
              ${bar(v.solved, v.total)}
            </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="stat-card" style="margin-top:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
          <h3 style="margin:0;font-size:15px;">Memory Health &amp; Cross-Device Cloud Sync</h3>
          <button id="btn-open-cloud-sync" class="btn btn-sm btn-primary">Manage Cloud Account &amp; Sync</button>
        </div>
        <div style="font-size:13px;color:var(--text-sec);line-height:1.6;">
          Your code drafts (${Object.keys(state.drafts).length}), solved records (${st.solvedCount}/${QUESTIONS.length}), course completions (${deDone + devDone}/${PIPELINES.length}), swipe XP (${state.reels.xp || 0}), and notes (${Object.keys(state.notes).length}) are saved locally and sync cross-device via <strong>Cloud Sync</strong>.
        </div>
      </div>
    `;
  }

  // --- Cloud Account & Cross-Device Sync Modal ---
  let cloudModalTab = 'signin'; // 'signin' | 'signup' | 'magic'
  let cloudBannerMsg = null;    // { kind: 'ok'|'err'|'info', text: string }

  function updateCloudStatusUi(st) {
    const dot = document.getElementById('cloud-dot');
    const lbl = document.getElementById('cloud-btn-label');
    if (!dot || !lbl || !st) return;
    dot.className = 'cloud-dot';
    if (!st.configured) {
      lbl.textContent = 'Cloud Sync';
      return;
    }
    if (st.syncing) {
      dot.classList.add('syncing');
      lbl.textContent = 'Syncing...';
    } else if (st.lastError) {
      dot.classList.add('err');
      lbl.textContent = st.user ? (st.user.email || 'Sync Error') : 'Sync Error';
    } else if (st.user) {
      dot.classList.add('online');
      lbl.textContent = st.user.email || 'Cloud Connected';
    } else {
      dot.classList.add('ready');
      lbl.textContent = 'Sign In';
    }
    if (document.getElementById('modal-backdrop').classList.contains('open') && document.getElementById('cloud-modal-root')) {
      renderCloudModalBody();
    }
  }

  function renderCloudModalBody() {
    const cloud = window.__DATAOPS_CLOUD__;
    const st = cloud ? cloud.status() : { configured: false };
    const body = document.getElementById('modal-body');
    const msgHtml = cloudBannerMsg
      ? `<div class="status-banner ${cloudBannerMsg.kind === 'err' ? 'status-fail' : (cloudBannerMsg.kind === 'ok' ? 'status-pass' : 'status-info')}" style="margin-bottom:12px;">${escHtml(cloudBannerMsg.text)}</div>`
      : '';

    if (!st.configured) {
      body.innerHTML = `<div id="cloud-modal-root">
        ${msgHtml}
        <div class="status-banner status-info">
          <strong>Local-Only Mode Active.</strong> Connect your free <strong>Supabase</strong> project below to sync your scores, code drafts, notes, and 100-pipeline course progress across devices.
        </div>
        <div class="auth-form">
          <label class="auth-field">Supabase Project URL
            <input id="cloud-cfg-url" class="ui-input" type="url" value="${escHtml(st.url || '')}" placeholder="https://your-project-ref.supabase.co" />
          </label>
          <label class="auth-field">Supabase Anon (Publishable) Key
            <input id="cloud-cfg-key" class="ui-input" type="text" value="${escHtml(st.key || '')}" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." />
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button id="btn-cloud-save-cfg" class="btn btn-primary">Connect Supabase Project</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);line-height:1.55;margin-top:4px;">
            Setup steps (100% free tier): Run <code>supabase/schema.sql</code> in your Supabase SQL Editor, paste your Project URL &amp; Anon Key above (or inside <code>cloud-config.js</code> before deploying <code>dist-web/</code> to Cloudflare Pages). Row-Level Security ensures every user reads and writes strictly their own row.
          </div>
        </div>
      </div>`;
      return;
    }

    if (st.user) {
      const syncedTxt = st.lastSyncedAt ? `Last synced ${new Date(st.lastSyncedAt).toLocaleTimeString()}` : 'Ready to sync';
      body.innerHTML = `<div id="cloud-modal-root">
        ${msgHtml}
        <div class="stat-card" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div>
              <div class="stat-label">Signed-In Cloud Account</div>
              <div style="font-size:16px;font-weight:700;margin-top:2px;">${escHtml(st.user.email || st.user.id)}</div>
              <div style="font-size:12px;color:${st.lastError ? 'var(--err)' : 'var(--ok)'};margin-top:3px;">
                ${st.syncing ? 'Syncing local + cloud progress...' : (st.lastError ? escHtml(st.lastError) : syncedTxt)}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="btn-cloud-sync-now" class="btn btn-sm btn-primary" ${st.syncing ? 'disabled' : ''}>Sync Now</button>
              <button id="btn-cloud-signout" class="btn btn-sm">Sign Out</button>
            </div>
          </div>
        </div>
        <div style="font-size:13px;color:var(--text-sec);line-height:1.6;">
          <strong>Conflict-Free Sync:</strong> Signing in on any phone or laptop merges solved scores (keeping highest points clean &gt; hint &gt; solution), completed pipelines, bookmarks, and latest code drafts automatically without overwriting offline work.
        </div>
        <div class="danger-zone">
          <div style="font-size:12.5px;line-height:1.45;">
            <strong>Privacy &amp; Data Control:</strong> Permanently delete your cloud account and synced row (your local browser copy stays intact unless reset).
          </div>
          <button id="btn-cloud-delete-acct" class="btn btn-sm" style="color:var(--err);border-color:var(--err);">Delete Cloud Account</button>
        </div>
      </div>`;
      return;
    }

    body.innerHTML = `<div id="cloud-modal-root">
      ${msgHtml}
      <div class="subtabs" style="border-radius:8px;border:1px solid var(--border);margin-bottom:10px;">
        <button class="subtab ${cloudModalTab === 'signin' ? 'active' : ''}" data-auth-tab="signin">Sign In</button>
        <button class="subtab ${cloudModalTab === 'signup' ? 'active' : ''}" data-auth-tab="signup">Create Account</button>
        <button class="subtab ${cloudModalTab === 'magic' ? 'active' : ''}" data-auth-tab="magic">Magic Link</button>
      </div>
      <div class="auth-form">
        <label class="auth-field">Email Address
          <input id="cloud-auth-email" class="ui-input" type="email" autocomplete="email" placeholder="you@example.com" />
        </label>
        ${cloudModalTab !== 'magic' ? `<label class="auth-field">Password
          <input id="cloud-auth-pass" class="ui-input" type="password" autocomplete="${cloudModalTab === 'signup' ? 'new-password' : 'current-password'}" placeholder="Minimum 6 characters" />
        </label>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px;">
          <button id="btn-cloud-submit-auth" class="btn btn-primary" style="flex:1;">
            ${cloudModalTab === 'signin' ? 'Sign In & Sync Progress' : (cloudModalTab === 'signup' ? 'Create Account & Sync' : 'Send Login Link')}
          </button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;padding-top:10px;border-top:1px solid var(--border);">
          <button id="btn-cloud-oauth-google" class="btn btn-sm" style="flex:1;">Continue with Google</button>
          <button id="btn-cloud-oauth-github" class="btn btn-sm" style="flex:1;">Continue with GitHub</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:11.5px;color:var(--text-muted);">
          <span>Connected: <code>${escHtml(st.url)}</code></span>
          ${st.hasOverride ? `<button id="btn-cloud-clear-cfg" class="btn btn-sm btn-ghost">Reset Config</button>` : ''}
        </div>
      </div>
    </div>`;
  }

  function openCloudModal() {
    cloudBannerMsg = null;
    document.getElementById('modal-title').textContent = 'Cloud Account & Cross-Device Sync';
    renderCloudModalBody();
    document.getElementById('modal-backdrop').classList.add('open');
  }

  function openModal(title, html) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-backdrop').classList.add('open');
  }

  // --- Native Android Bridge & Swipe Reels Microlearning Engine ---
  const REEL_DAILY_GOAL = 5;
  const reelsUi = {
    currentPlId: null,
    undoStack: [],
    sessionSkipped: new Set()
  };

  function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return 999;
    const a = new Date(`${fromIso}T00:00:00`);
    const b = new Date(`${toIso}T00:00:00`);
    return Math.round((b - a) / 86400000);
  }

  function hapticTick(ms = 14) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
        window.AndroidBridge.vibrate(ms);
        return;
      }
    } catch (_) {}
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  function syncAndroidWidget() {
    try {
      if (!window.AndroidBridge || typeof window.AndroidBridge.syncStats !== 'function') return;
      const st = computeStats();
      const plDone = PIPELINES.filter(p => state.course.completed[p.id]).length;
      window.AndroidBridge.syncStats(JSON.stringify({
        streakDays: state.reels.streakDays || 0,
        dailyDone: state.reels.dailyDone || 0,
        dailyGoal: REEL_DAILY_GOAL,
        xp: state.reels.xp || 0,
        learnedCount: Object.keys(state.reels.learned || {}).length,
        solvedCount: st.solvedCount,
        totalQuestions: QUESTIONS.length,
        coursesDone: plDone,
        totalCourses: PIPELINES.length
      }));
    } catch (_) {}
  }

  function syncDailyStreak(notifyFreeze = false) {
    const today = localDateKey();
    const r = (state.reels = state.reels || DEFAULT_STATE().reels);
    if (r.dailyDate !== today) {
      if (r.streakLastDate) {
        const gap = dayDiff(r.streakLastDate, today);
        if (gap === 2 && (r.freezes || 0) > 0 && (r.streakDays || 0) > 0) {
          r.freezes -= 1;
          r.streakLastDate = localDateKey(new Date(Date.now() - 86400000));
          if (notifyFreeze) showToast('Streak Shield saved your daily streak!');
        } else if (gap >= 2) {
          r.streakDays = 0;
        }
      }
      r.dailyDate = today;
      r.dailyDone = 0;
    }
  }

  function interleaveDeAndDevOps(items) {
    const de = items.filter(p => plTrack(p) === 'de');
    const ops = items.filter(p => plTrack(p) === 'devops');
    const out = [];
    const maxLen = Math.max(de.length, ops.length);
    for (let i = 0; i < maxLen; i++) {
      if (de[i]) out.push(de[i]);
      if (ops[i]) out.push(ops[i]);
    }
    return out;
  }

  function buildReelQueue() {
    const deck = state.reels.deck || 'smart';
    const learned = state.reels.learned || {};
    const rev = state.reels.reviewQueue || {};
    let ordered = [];

    if (deck === 'review') {
      ordered = PIPELINES
        .filter(p => !!rev[p.id])
        .sort((a, b) => (rev[a.id]?.queuedAt || 0) - (rev[b.id]?.queuedAt || 0));
    } else if (deck === 'unlearned') {
      ordered = interleaveDeAndDevOps(PIPELINES.filter(p => !learned[p.id]));
    } else if (deck === 'de' || deck === 'devops') {
      const sub = PIPELINES.filter(p => plTrack(p) === deck);
      const dueRev = sub.filter(p => !!rev[p.id]);
      const unl = sub.filter(p => !learned[p.id] && !rev[p.id]);
      const lnd = sub.filter(p => !!learned[p.id] && !rev[p.id]);
      ordered = [...dueRev, ...unl, ...lnd];
    } else {
      const dueRev = PIPELINES.filter(p => !!rev[p.id]).sort((a, b) => (rev[a.id]?.queuedAt || 0) - (rev[b.id]?.queuedAt || 0));
      const unl = interleaveDeAndDevOps(PIPELINES.filter(p => !learned[p.id] && !rev[p.id]));
      const lnd = interleaveDeAndDevOps(PIPELINES.filter(p => !!learned[p.id] && !rev[p.id]));
      ordered = [...dueRev, ...unl, ...lnd];
    }

    if (ordered.length > 1) {
      const fresh = ordered.filter(p => !reelsUi.sessionSkipped.has(p.id));
      const deferred = ordered.filter(p => reelsUi.sessionSkipped.has(p.id));
      ordered = [...fresh, ...deferred];
    }
    return ordered;
  }

  function buildReelCardHtml(pl, isTop, queueLen) {
    const trk = plTrack(pl);
    const mod = MOD_MAP[pl.moduleId];
    const spot = pl.companies.find(c => c.spotlight) || pl.companies[0];
    const isLearned = !!(state.reels.learned || {})[pl.id];
    const isDue = !!(state.reels.reviewQueue || {})[pl.id];
    const statusTag = isDue
      ? `<span class="badge b-medium">Review Due</span>`
      : (isLearned ? `<span class="badge b-easy">Learned ✓</span>` : `<span class="badge b-neutral">New Card</span>`);

    return `<div class="reel-card ${isTop ? 'reel-card-top' : 'reel-card-next'}" data-reel-plid="${pl.id}">
      ${isTop ? `<div class="reel-stamp reel-stamp-yes">LEARNED &#10003;</div><div class="reel-stamp reel-stamp-rev">REVIEW &#8634;</div>` : ''}
      <div>
        <div class="reel-head-meta">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span class="badge ${trk === 'devops' ? 'b-python' : 'b-sql'}">${trk === 'devops' ? 'DevOps 10yr' : 'Data Eng'} · ${plNumBadge(pl)}</span>
            <span class="badge b-neutral">${escHtml(mod ? mod.shortTitle : '')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            ${statusTag}
            <span class="mono" style="font-size:11px;color:var(--text-muted);">${queueLen} left</span>
          </div>
        </div>
        <h2 class="reel-title">${escHtml(pl.title)}</h2>
        <p class="reel-tagline">${escHtml(pl.tagline)}</p>
      </div>
      <div class="reel-diagram-box">
        ${renderPipelineSvg(pl, -1, { stack: true })}
      </div>
      <div>
        <div class="reel-rule-box">
          <strong style="color:var(--accent);text-transform:uppercase;font-size:10.5px;letter-spacing:0.04em;">Architect Takeaway</strong>
          <span style="color:var(--text-muted);font-size:11px;float:right;">${escHtml(spot ? spot.name : '')}</span><br/>
          ${escHtml(pl.superiority.ruleOfThumb)}
        </div>
        <div class="reel-swipe-hint" style="margin-top:6px;">
          <span>&larr; Left: Review Again</span>
          <span>Right: Learned &rarr;</span>
        </div>
      </div>
    </div>`;
  }

  function attachReelGesture(card) {
    if (!card) return;
    let startX = 0, startY = 0, curX = 0, active = false, decided = null, pointerId = null;
    const yesStamp = card.querySelector('.reel-stamp-yes');
    const revStamp = card.querySelector('.reel-stamp-rev');

    const resetTransform = () => {
      card.classList.remove('dragging');
      card.style.transform = '';
      if (yesStamp) yesStamp.style.opacity = '0';
      if (revStamp) revStamp.style.opacity = '0';
    };

    card.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      active = true;
      decided = null;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      curX = 0;
      card.classList.add('dragging');
    });

    card.addEventListener('pointermove', (e) => {
      if (!active || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!decided) {
        if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.15) {
          active = false;
          resetTransform();
          return;
        }
        decided = 'horiz';
        try { card.setPointerCapture(pointerId); } catch (_) {}
      }
      curX = dx;
      const rot = Math.max(-15, Math.min(15, dx * 0.045));
      card.style.transform = `translate3d(${dx}px, ${Math.min(28, Math.abs(dx) * 0.12)}px, 0) rotate(${rot}deg)`;
      const strength = Math.min(1, Math.abs(dx) / 95);
      if (yesStamp) yesStamp.style.opacity = dx > 12 ? String(strength) : '0';
      if (revStamp) revStamp.style.opacity = dx < -12 ? String(strength) : '0';
    });

    const finishDrag = (cancelled) => {
      if (!active) return;
      active = false;
      card.classList.remove('dragging');
      const threshold = Math.min(95, Math.max(68, card.clientWidth * 0.25));
      if (!cancelled && decided === 'horiz' && Math.abs(curX) >= threshold) {
        const dir = curX > 0 ? 'right' : 'left';
        reelsUi.justSwiped = true;
        setTimeout(() => { reelsUi.justSwiped = false; }, 120);
        card.style.transition = 'transform 0.21s ease-out, opacity 0.2s ease-out';
        card.style.transform = `translate3d(${dir === 'right' ? 540 : -540}px, 36px, 0) rotate(${dir === 'right' ? 18 : -18}deg)`;
        card.style.opacity = '0';
        setTimeout(() => swipeReel(dir), 185);
      } else {
        if (decided === 'horiz') {
          reelsUi.justSwiped = true;
          setTimeout(() => { reelsUi.justSwiped = false; }, 120);
        }
        resetTransform();
      }
    };

    card.addEventListener('pointerup', () => finishDrag(false));
    card.addEventListener('pointercancel', () => finishDrag(true));
  }

  function updateReelsBadges() {
    syncDailyStreak(false);
    const r = state.reels || DEFAULT_STATE().reels;
    const deckSel = document.getElementById('reels-deck-select');
    if (deckSel) deckSel.value = r.deck || 'smart';
    const streakEl = document.getElementById('reels-streak-pill');
    const dailyEl = document.getElementById('reels-daily-pill');
    if (streakEl) streakEl.textContent = `\uD83D\uDD25 ${r.streakDays || 0}d · ${r.freezes ?? 0} \uD83D\uDEE1\uFE0F`;
    if (dailyEl) dailyEl.textContent = `${r.dailyDone || 0} / ${REEL_DAILY_GOAL} Today · ${r.xp || 0} XP`;
  }

  function renderReelsView() {
    updateReelsBadges();
    const r = state.reels;
    const undoBtn = document.getElementById('btn-reels-undo');
    if (undoBtn) undoBtn.disabled = reelsUi.undoStack.length === 0;

    const fsBtn = document.getElementById('btn-reels-fullscreen');
    if (fsBtn) {
      const isImm = document.body.classList.contains('reels-immersive');
      fsBtn.textContent = isImm ? '\u2715 Exit Full' : '\u26F6 Fullscreen';
    }

    const stage = document.getElementById('reels-stage');
    if (!stage) return;

    const queue = buildReelQueue();
    if (reelsUi.currentPlId && !queue.some(p => p.id === reelsUi.currentPlId)) {
      reelsUi.currentPlId = null;
    }
    if (reelsUi.currentPlId) {
      const idx = queue.findIndex(p => p.id === reelsUi.currentPlId);
      if (idx > 0) {
        const [picked] = queue.splice(idx, 1);
        queue.unshift(picked);
      }
    }

    if (!queue.length) {
      reelsUi.currentPlId = null;
      stage.innerHTML = `<div class="reel-card reel-card-top" style="justify-content:center;align-items:center;text-align:center;gap:14px;">
        <div style="font-size:38px;">&#127942;</div>
        <h2 style="margin:0;font-size:19px;">${r.deck === 'review' ? 'No Cards Due for Review' : 'All Cards in This Deck Mastered!'}</h2>
        <p style="margin:0;color:var(--text-sec);font-size:13.5px;max-width:340px;">You have ${Object.keys(r.learned || {}).length} / ${PIPELINES.length} architectures marked learned (${r.xp || 0} XP).</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button id="btn-reels-smart-fallback" class="btn btn-primary">Switch to Smart Daily Queue</button>
          ${r.deck === 'unlearned' ? '<button id="btn-reels-reset-deck" class="btn">Re-Practice Learned Cards</button>' : ''}
        </div>
      </div>`;
      return;
    }

    const topPl = queue[0];
    const nextPl = queue.length > 1 ? queue[1] : null;
    reelsUi.currentPlId = topPl.id;
    stage.innerHTML = (nextPl ? buildReelCardHtml(nextPl, false, queue.length - 1) : '') + buildReelCardHtml(topPl, true, queue.length);
    attachReelGesture(stage.querySelector('.reel-card-top'));
  }

  function animateAndSwipeReel(dir) {
    const card = document.querySelector('#reels-stage .reel-card-top');
    if (!card || !reelsUi.currentPlId) {
      swipeReel(dir);
      return;
    }
    card.style.transition = 'transform 0.2s ease-out, opacity 0.18s ease-out';
    card.style.transform = `translate3d(${dir === 'right' ? 520 : -520}px, 32px, 0) rotate(${dir === 'right' ? 16 : -16}deg)`;
    card.style.opacity = '0';
    setTimeout(() => swipeReel(dir), 175);
  }

  function swipeReel(dir) {
    syncDailyStreak(true);
    const plId = reelsUi.currentPlId;
    const pl = plId && PL_MAP[plId];
    if (!pl) return;
    const r = state.reels;
    const today = localDateKey();
    const nowIso = new Date().toISOString();

    reelsUi.undoStack.push({
      plId: pl.id,
      prevLearned: r.learned[pl.id] ? { ...r.learned[pl.id] } : null,
      prevReview: r.reviewQueue[pl.id] ? { ...r.reviewQueue[pl.id] } : null,
      prevCourseDone: state.course.completed[pl.id] || null,
      prevXp: r.xp || 0,
      prevDailyDone: r.dailyDone || 0,
      prevStreakDays: r.streakDays || 0,
      prevStreakLastDate: r.streakLastDate || '',
      prevFreezes: r.freezes ?? 1
    });
    if (reelsUi.undoStack.length > 20) reelsUi.undoStack.shift();

    if (dir === 'right') {
      const prevBox = r.learned[pl.id]?.box || 0;
      r.learned[pl.id] = { at: nowIso, box: prevBox + 1 };
      delete r.reviewQueue[pl.id];
      state.course.completed[pl.id] = state.course.completed[pl.id] || nowIso;
      r.xp = (r.xp || 0) + 15;
      r.dailyDone = (r.dailyDone || 0) + 1;
      if (r.streakLastDate !== today) {
        r.streakDays = (r.streakDays || 0) + 1;
        r.streakLastDate = today;
      }
      const totalLearned = Object.keys(r.learned).length;
      if (totalLearned > 0 && totalLearned % 5 === 0) {
        r.freezes = Math.min(3, (r.freezes ?? 0) + 1);
        showToast(`Learned ${plNumBadge(pl)} · +15 XP · +1 Streak Shield!`);
      } else {
        showToast(`Learned ${plNumBadge(pl)} · +15 XP ✓`);
      }
      reelsUi.sessionSkipped.delete(pl.id);
      hapticTick(22);
    } else {
      delete r.learned[pl.id];
      r.reviewQueue[pl.id] = { queuedAt: Date.now() };
      reelsUi.sessionSkipped.add(pl.id);
      showToast(`Re-queued ${plNumBadge(pl)} for review ↺`);
      hapticTick(10);
    }

    reelsUi.currentPlId = null;
    persistNow(true);
    syncAndroidWidget();
    renderReelsView();
    if (state.course.activePlId === pl.id) renderCourseSidebar();
  }

  function undoReelSwipe() {
    const snap = reelsUi.undoStack.pop();
    if (!snap) return;
    const r = state.reels;
    if (snap.prevLearned) r.learned[snap.plId] = snap.prevLearned;
    else delete r.learned[snap.plId];
    if (snap.prevReview) r.reviewQueue[snap.plId] = snap.prevReview;
    else delete r.reviewQueue[snap.plId];
    if (snap.prevCourseDone) state.course.completed[snap.plId] = snap.prevCourseDone;
    else delete state.course.completed[snap.plId];
    r.xp = snap.prevXp;
    r.dailyDone = snap.prevDailyDone;
    r.streakDays = snap.prevStreakDays;
    r.streakLastDate = snap.prevStreakLastDate;
    r.freezes = snap.prevFreezes;
    reelsUi.sessionSkipped.delete(snap.plId);
    reelsUi.currentPlId = snap.plId;
    persistNow(true);
    syncAndroidWidget();
    renderReelsView();
    showToast(`Undid swipe on ${plNumBadge(PL_MAP[snap.plId])}`);
  }

  function renderFullscreenDiagram() {
    const ov = document.getElementById('diagram-fullscreen-overlay');
    if (!ov) return;
    ov.classList.toggle('open', !!fsUi.open);
    if (!fsUi.open) return;

    const pl = PL_MAP[fsUi.plId] || currentPl();
    fsUi.plId = pl.id;
    const isDev = plTrack(pl) === 'devops';
    const badge = document.getElementById('fs-diag-badge');
    const title = document.getElementById('fs-diag-title');
    const markBtn = document.getElementById('btn-fs-mark');
    const canvas = document.getElementById('fs-diag-canvas');
    const dlg = document.getElementById('fs-k-dialog');
    const scroller = document.getElementById('fs-diag-scroll');

    const prevTop = scroller ? scroller.scrollTop : 0;
    if (badge) {
      badge.className = `badge ${isDev ? 'b-python' : 'b-sql'}`;
      badge.textContent = plNumBadge(pl);
    }
    if (title) title.textContent = pl.title;
    const done = !!state.course.completed[pl.id] || !!(state.reels.learned || {})[pl.id];
    if (markBtn) {
      markBtn.className = `btn btn-sm ${done ? 'btn-primary' : ''}`;
      markBtn.textContent = done ? 'Learned ✓' : '✓ Mark Learned';
    }
    if (canvas) canvas.innerHTML = renderPipelineSvg(pl, fsUi.nodeKey, { stack: true });
    if (scroller) scroller.scrollTop = prevTop;
    if (dlg) {
      dlg.classList.toggle('minimized', !!fsUi.dialogMin);
      dlg.innerHTML = renderKnowledgeDialogHtml(pl, fsUi.nodeKey, fsUi.dialogMin);
    }
  }

  function openDiagramFullscreen(plId, startNode = '0') {
    const pl = (plId && PL_MAP[plId]) || currentPl();
    if (!pl) return;
    fsUi.open = true;
    fsUi.plId = pl.id;
    fsUi.nodeKey = String(startNode ?? '0');
    fsUi.dialogMin = false;
    renderFullscreenDiagram();
    const scroller = document.getElementById('fs-diag-scroll');
    if (scroller) scroller.scrollTop = 0;
    const fsBtn = document.getElementById('btn-reels-fullscreen');
    if (fsBtn) fsBtn.textContent = '\u26F6 Fullscreen';
  }

  function closeDiagramFullscreen() {
    fsUi.open = false;
    document.body.classList.remove('reels-immersive');
    const ov = document.getElementById('diagram-fullscreen-overlay');
    if (ov) ov.classList.remove('open');
    const fsBtn = document.getElementById('btn-reels-fullscreen');
    if (fsBtn) fsBtn.textContent = '\u26F6 Fullscreen';
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function toggleReelsFullscreen(forceVal) {
    const next = typeof forceVal === 'boolean' ? forceVal : !fsUi.open;
    if (next) openDiagramFullscreen(reelsUi.currentPlId || state.course.activePlId, '0');
    else closeDiagramFullscreen();
  }

  function switchView(viewName) {
    state.activeView = viewName;
    if (fsUi.open) closeDiagramFullscreen();
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.view === viewName));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
    if (viewName === 'playground') renderPgSidebar();
    if (viewName === 'catalog') renderCatalog();
    if (viewName === 'course') renderCourseAll();
    if (viewName === 'reels') renderReelsView();
    if (viewName === 'scorecard') renderScorecard();
    persistNow();
    syncAndroidWidget();
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('theme-select').value = theme;
    try {
      window.AndroidBridge?.setSystemBarTheme?.(theme === 'obsidian');
    } catch (_) {}
  }

  function downloadFile(filename, content, mime = 'text/plain') {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // --- Event Wiring ---
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
    document.getElementById('top-score-chip').addEventListener('click', () => switchView('scorecard'));

    document.querySelectorAll('[data-mob-arena]').forEach(b => b.addEventListener('click', () => {
      const target = b.dataset.mobArena;
      document.querySelectorAll('[data-mob-arena]').forEach(x => x.classList.toggle('active', x.dataset.mobArena === target));
      document.getElementById('arena-left')?.classList.toggle('mobile-pane-active', target === 'problem');
      document.getElementById('arena-right')?.classList.toggle('mobile-pane-active', target === 'code');
    }));

    document.getElementById('theme-select').addEventListener('change', (e) => {
      applyTheme(e.target.value);
      if (state.activeView === 'course') renderCourseMain();
      if (state.activeView === 'reels') renderReelsView();
      if (fsUi.open) renderFullscreenDiagram();
      persistNow(true);
    });

    const syncSidebarCollapse = () => {
      ['arena-sidebar', 'pg-sidebar', 'course-sidebar'].forEach(id => {
        const sb = document.getElementById(id);
        if (sb) sb.classList.toggle('collapsed', !!state.sidebarCollapsed);
      });
    };

    document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      syncSidebarCollapse();
      persistNow();
    });

    document.getElementById('btn-zen').addEventListener('click', () => {
      state.zen = !state.zen;
      state.sidebarCollapsed = state.zen;
      syncSidebarCollapse();
      document.getElementById('btn-zen').textContent = state.zen ? 'Exit Focus' : 'Focus';
      persistNow();
    });

    // Filters
    ['filter-search', 'filter-lang', 'filter-track', 'filter-diff', 'filter-status'].forEach(id => {
      document.getElementById(id).addEventListener(id === 'filter-search' ? 'input' : 'change', (e) => {
        ui[id.replace('filter-', '')] = e.target.value;
        renderSidebar();
      });
    });

    document.getElementById('question-list').addEventListener('click', (e) => {
      const item = e.target.closest('[data-qid]');
      if (item) {
        loadQuestion(item.dataset.qid);
        document.querySelector('[data-mob-arena="problem"]')?.click();
      }
    });

    document.getElementById('btn-next-unsolved').addEventListener('click', () => {
      const list = filteredQuestions();
      const idx = list.findIndex(q => q.id === state.activeId);
      const ordered = idx >= 0 ? [...list.slice(idx + 1), ...list.slice(0, idx)] : list;
      const nxt = ordered.find(q => !state.solved[q.id]) || ordered[0];
      if (nxt) loadQuestion(nxt.id);
    });

    document.getElementById('btn-random-q').addEventListener('click', () => {
      const list = filteredQuestions();
      const pool = list.filter(q => !state.solved[q.id]);
      const pickFrom = pool.length ? pool : list;
      if (pickFrom.length) loadQuestion(pickFrom[Math.floor(Math.random() * pickFrom.length)].id);
    });

    document.getElementById('btn-bookmark').addEventListener('click', () => {
      const q = currentQ();
      if (state.bookmarks[q.id]) delete state.bookmarks[q.id];
      else state.bookmarks[q.id] = true;
      document.getElementById('btn-bookmark').textContent = state.bookmarks[q.id] ? '★ Saved' : '☆ Save';
      renderSidebar();
      persistNow(true);
    });

    document.getElementById('preview-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ptab]');
      if (b) { ui.previewTab = b.dataset.ptab; renderPreview(); }
    });

    document.querySelectorAll('.assist-tab').forEach(b => b.addEventListener('click', () => {
      ui.assistTab = b.dataset.assist;
      renderAssist();
    }));

    document.getElementById('assist-body').addEventListener('click', (e) => {
      const q = currentQ();
      const rev = (state.revealed[q.id] = state.revealed[q.id] || {});
      if (e.target.id === 'btn-reveal-hint') { rev.hint = true; renderAssist(); persistNow(true); }
      else if (e.target.id === 'btn-next-step') { rev.partialSteps = (rev.partialSteps || 0) + 1; renderAssist(); persistNow(true); }
      else if (e.target.id === 'btn-all-steps') { rev.partialSteps = q.partial.steps.length; renderAssist(); persistNow(true); }
      else if (e.target.id === 'btn-show-skeleton') { rev.partialSkeleton = true; renderAssist(); persistNow(true); }
      else if (e.target.id === 'btn-insert-skeleton') {
        const ed = document.getElementById('arena-editor');
        ed.value = q.partial.scaffold;
        state.drafts[q.id] = q.partial.scaffold;
        touchFieldTs('draft', q.id);
        arenaEditorApi.sync();
        persistNow(true);
        showToast('Inserted incremental skeleton into editor');
      } else if (e.target.id === 'btn-reveal-solution') { rev.solution = true; renderAssist(); persistNow(true); }
      else if (e.target.id === 'btn-load-solution') {
        const ed = document.getElementById('arena-editor');
        ed.value = q.solution;
        state.drafts[q.id] = q.solution;
        touchFieldTs('draft', q.id);
        arenaEditorApi.sync();
        persistNow(true);
        showToast('Loaded complete solution into editor');
      }
    });

    document.getElementById('assist-body').addEventListener('input', (e) => {
      if (e.target.id === 'q-notes-input') {
        state.notes[currentQ().id] = e.target.value;
        touchFieldTs('note', currentQ().id);
        persistNow();
      }
    });

    document.querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => {
      ui.outputTab = b.dataset.out;
      renderOutput();
    }));

    document.getElementById('btn-run-code').addEventListener('click', () => runArena(false));
    document.getElementById('btn-submit-code').addEventListener('click', () => runArena(true));
    document.getElementById('btn-reset-code').addEventListener('click', () => {
      const q = currentQ();
      delete state.drafts[q.id];
      if (state.fieldTs) delete state.fieldTs[`draft:${q.id}`];
      document.getElementById('arena-editor').value = q.starterCode;
      arenaEditorApi.sync();
      persistNow(true);
      showToast('Reset to starter template');
    });
    document.getElementById('btn-copy-code').addEventListener('click', () => {
      navigator.clipboard?.writeText(document.getElementById('arena-editor').value);
      showToast('Copied code');
    });

    // Resizable Splitter
    const splitter = document.getElementById('arena-splitter');
    const leftPane = document.getElementById('arena-left');
    let dragging = false;
    splitter.addEventListener('mousedown', () => { dragging = true; document.body.style.userSelect = 'none'; });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const rect = leftPane.parentElement.getBoundingClientRect();
      const pct = Math.min(70, Math.max(25, ((e.clientX - rect.left) / rect.width) * 100));
      leftPane.style.width = `${pct}%`;
    });
    window.addEventListener('mouseup', () => { if (dragging) { dragging = false; document.body.style.userSelect = ''; } });

    // Playground bindings
    document.getElementById('pg-mode-sql').addEventListener('click', () => { state.pg.mode = 'sql'; renderPgSidebar(); persistNow(); });
    document.getElementById('pg-mode-py').addEventListener('click', () => { state.pg.mode = 'python'; renderPgSidebar(); persistNow(); });
    document.getElementById('pg-preset-select').addEventListener('change', (e) => {
      if (state.pg.mode === 'sql') { state.pg.sqlPresetId = e.target.value; initPlaygroundDb(e.target.value); }
      else { state.pg.pyPresetId = e.target.value; }
      renderPgSidebar();
      persistNow();
    });
    document.getElementById('pg-btn-reset-env').addEventListener('click', () => {
      if (state.pg.mode === 'sql') {
        delete state.pg.sqlCode[state.pg.sqlPresetId];
        initPlaygroundDb(state.pg.sqlPresetId);
      } else {
        delete state.pg.pyCode[state.pg.pyPresetId];
      }
      renderPgSidebar();
      persistNow(true);
      showToast('Playground reset');
    });
    document.getElementById('pg-btn-save-snip').addEventListener('click', () => {
      const name = prompt('Snippet name:', `${state.pg.mode.toUpperCase()} Snippet ${state.pg.snippets.length + 1}`);
      if (!name) return;
      state.pg.snippets.unshift({ id: String(Date.now()), mode: state.pg.mode, name, code: document.getElementById('pg-editor').value });
      renderPgExplorer();
      persistNow(true);
      showToast('Snippet saved to memory');
    });
    document.getElementById('pg-explorer').addEventListener('click', (e) => {
      const tbl = e.target.closest('[data-pg-table]');
      if (tbl) {
        const q = `SELECT * FROM "${tbl.dataset.pgTable}" LIMIT 50;`;
        document.getElementById('pg-editor').value = q;
        pgEditorApi.sync();
        runPlayground();
        return;
      }
      const sn = e.target.closest('[data-pg-snip]');
      if (sn) {
        const found = state.pg.snippets.find(x => x.id === sn.dataset.pgSnip);
        if (found) {
          document.getElementById('pg-editor').value = found.code;
          pgEditorApi.sync();
        }
      }
    });
    document.getElementById('pg-btn-run').addEventListener('click', runPlayground);
    document.getElementById('pg-btn-export-csv').addEventListener('click', () => {
      if (!pgLastResult || !pgLastResult.columns.length) return showToast('Run a SELECT query first');
      const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = [pgLastResult.columns.map(escCsv).join(','), ...pgLastResult.values.map(r => r.map(escCsv).join(','))].join('\n');
      downloadFile('playground_result.csv', csv, 'text/csv');
    });
    document.getElementById('pg-btn-export-json').addEventListener('click', () => {
      if (!pgLastResult || !pgLastResult.columns.length) return showToast('Run a SELECT query first');
      const objs = pgLastResult.values.map(r => Object.fromEntries(pgLastResult.columns.map((c, i) => [c, r[i]])));
      downloadFile('playground_result.json', JSON.stringify(objs, null, 2), 'application/json');
    });

    // Catalog & Drills
    ['cat-search', 'cat-lang', 'cat-track', 'cat-diff', 'cat-status'].forEach(id => {
      document.getElementById(id).addEventListener(id === 'cat-search' ? 'input' : 'change', renderCatalog);
    });
    document.getElementById('catalog-tbody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-open-q]');
      if (b) {
        switchView('arena');
        loadQuestion(b.dataset.openQ);
        document.querySelector('[data-mob-arena="problem"]')?.click();
      }
    });
    document.querySelectorAll('[data-drill]').forEach(b => b.addEventListener('click', () => startDrill(b.dataset.drill)));

    // Sprint controls
    document.getElementById('btn-sprint-prev').addEventListener('click', () => {
      if (!ui.sprint) return;
      ui.sprint.idx = Math.max(0, ui.sprint.idx - 1);
      loadQuestion(ui.sprint.ids[ui.sprint.idx]);
    });
    document.getElementById('btn-sprint-next').addEventListener('click', () => {
      if (!ui.sprint) return;
      ui.sprint.idx = Math.min(ui.sprint.ids.length - 1, ui.sprint.idx + 1);
      loadQuestion(ui.sprint.ids[ui.sprint.idx]);
    });
    document.getElementById('btn-sprint-finish').addEventListener('click', finishSprint);

    // Scorecard Memory Actions
    document.getElementById('scorecard-root').addEventListener('click', (e) => {
      if (e.target.id === 'btn-open-cloud-sync') {
        openCloudModal();
      } else if (e.target.id === 'btn-export-progress') {
        downloadFile(`dataops-progress-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
        showToast('Progress backup downloaded');
      } else if (e.target.id === 'btn-reset-progress') {
        if (confirm('Reset ALL solved scores, course completions, drafts, and notes?')) {
          const theme = state.theme;
          state = DEFAULT_STATE();
          state.theme = theme;
          persistNow(true);
          renderScorecard();
          updateHeaderStats();
          loadQuestion(state.activeId);
          renderCourseAll();
          showToast('Progress reset');
        }
      }
    });
    document.getElementById('scorecard-root').addEventListener('change', (e) => {
      if (e.target.id === 'input-import-progress' && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            const base = DEFAULT_STATE();
            state = {
              ...base,
              ...parsed,
              pg: { ...base.pg, ...(parsed.pg || {}) },
              course: { ...base.course, ...(parsed.course || {}) },
              reels: { ...base.reels, ...(parsed.reels || {}) }
            };
            courseUi.track = state.course.track || 'all';
            applyTheme(state.theme);
            persistNow(true);
            syncAndroidWidget();
            renderScorecard();
            updateHeaderStats();
            loadQuestion(state.activeId);
            renderCourseAll();
            showToast('Progress backup restored!');
          } catch (err) {
            alert('Invalid backup file: ' + err.message);
          }
        };
        reader.readAsText(e.target.files[0]);
      }
    });

    // Data Pipelines & DevOps Course Events
    document.querySelectorAll('[data-ctrack]').forEach(b => b.addEventListener('click', () => {
      courseUi.track = b.dataset.ctrack;
      state.course.track = courseUi.track;
      courseUi.moduleId = 'all';
      courseUi.latency = 'all';
      const firstMatch = filteredPipelines()[0];
      if (firstMatch && plTrack(currentPl()) !== courseUi.track && courseUi.track !== 'all') {
        state.course.activePlId = firstMatch.id;
        courseUi.selectedStage = 0;
      }
      renderCourseAll();
      persistNow();
    }));

    document.getElementById('btn-open-reels-from-course')?.addEventListener('click', () => {
      const trk = courseUi.track;
      state.reels.deck = (trk === 'de' || trk === 'devops') ? trk : 'smart';
      reelsUi.currentPlId = currentPl().id;
      switchView('reels');
    });

    document.getElementById('btn-course-fullscreen')?.addEventListener('click', () => {
      openDiagramFullscreen(currentPl().id, courseUi.selectedNode || '0');
    });

    document.getElementById('arena-mobile-q-ref')?.addEventListener('click', (e) => {
      if (e.target.closest('#btn-mob-ref-hints')) {
        document.querySelector('[data-mob-arena="problem"]')?.click();
      }
    });

    document.getElementById('course-search').addEventListener('input', (e) => { courseUi.search = e.target.value; renderCourseSidebar(); });
    document.getElementById('course-module-filter').addEventListener('change', (e) => { courseUi.moduleId = e.target.value; renderCourseSidebar(); });
    document.getElementById('course-latency-filter').addEventListener('change', (e) => { courseUi.latency = e.target.value; renderCourseSidebar(); });
    document.getElementById('course-status-filter').addEventListener('change', (e) => { courseUi.status = e.target.value; renderCourseSidebar(); });

    document.getElementById('course-list').addEventListener('click', (e) => {
      const item = e.target.closest('[data-plid]');
      if (item) loadPipelineLesson(item.dataset.plid);
    });

    document.querySelectorAll('[data-ctab]').forEach(b => b.addEventListener('click', () => {
      state.course.activeTab = b.dataset.ctab;
      renderCourseMain();
      persistNow();
    }));

    document.getElementById('btn-course-prev').addEventListener('click', () => {
      const pool = filteredPipelines();
      const idx = pool.findIndex(p => p.id === state.course.activePlId);
      if (idx > 0) loadPipelineLesson(pool[idx - 1].id);
      else {
        const gIdx = PIPELINES.findIndex(p => p.id === state.course.activePlId);
        if (gIdx > 0) loadPipelineLesson(PIPELINES[gIdx - 1].id);
      }
    });
    document.getElementById('btn-course-next').addEventListener('click', () => {
      const pool = filteredPipelines();
      const idx = pool.findIndex(p => p.id === state.course.activePlId);
      if (idx >= 0 && idx < pool.length - 1) loadPipelineLesson(pool[idx + 1].id);
      else {
        const gIdx = PIPELINES.findIndex(p => p.id === state.course.activePlId);
        if (gIdx >= 0 && gIdx < PIPELINES.length - 1) loadPipelineLesson(PIPELINES[gIdx + 1].id);
      }
    });

    // Full-Screen Swipe Reels Events
    document.getElementById('reels-deck-select')?.addEventListener('change', (e) => {
      state.reels.deck = e.target.value;
      reelsUi.currentPlId = null;
      reelsUi.sessionSkipped.clear();
      renderReelsView();
      persistNow();
    });
    document.getElementById('btn-swipe-left')?.addEventListener('click', () => animateAndSwipeReel('left'));
    document.getElementById('btn-swipe-right')?.addEventListener('click', () => animateAndSwipeReel('right'));
    document.getElementById('btn-reels-undo')?.addEventListener('click', undoReelSwipe);
    document.getElementById('btn-reels-fullscreen')?.addEventListener('click', () => toggleReelsFullscreen());
    document.getElementById('btn-reel-deepdive')?.addEventListener('click', () => {
      const id = reelsUi.currentPlId || state.course.activePlId;
      toggleReelsFullscreen(false);
      switchView('course');
      if (id) loadPipelineLesson(id);
    });
    document.getElementById('reels-stage')?.addEventListener('click', (e) => {
      if (e.target.id === 'btn-reels-smart-fallback') {
        state.reels.deck = 'smart';
        reelsUi.sessionSkipped.clear();
        renderReelsView();
        persistNow();
        return;
      }
      if (e.target.id === 'btn-reels-reset-deck') {
        reelsUi.sessionSkipped.clear();
        state.reels.learned = {};
        renderReelsView();
        persistNow(true);
        return;
      }
      const stEl = e.target.closest('[data-stage-idx]');
      if (stEl && !reelsUi.justSwiped && reelsUi.currentPlId) {
        openDiagramFullscreen(reelsUi.currentPlId, stEl.dataset.stageIdx);
      }
    });

    // Diagram Fullscreen Overlay + Shared Docked Knowledge Dialog Events
    document.getElementById('btn-fs-exit')?.addEventListener('click', closeDiagramFullscreen);
    document.getElementById('fs-diag-canvas')?.addEventListener('click', (e) => {
      const stEl = e.target.closest('[data-stage-idx]');
      if (stEl) {
        fsUi.nodeKey = stEl.dataset.stageIdx;
        renderFullscreenDiagram();
      }
    });
    document.getElementById('btn-fs-mark')?.addEventListener('click', () => {
      const pl = PL_MAP[fsUi.plId] || currentPl();
      if (!pl) return;
      const nowIso = new Date().toISOString();
      if (state.course.completed[pl.id]) {
        delete state.course.completed[pl.id];
        showToast(`Marked ${plNumBadge(pl)} unread`);
      } else {
        state.course.completed[pl.id] = nowIso;
        if (!(state.reels.learned || {})[pl.id]) {
          state.reels.learned[pl.id] = { at: nowIso, box: 1 };
          state.reels.xp = (state.reels.xp || 0) + 15;
        }
        showToast(`Marked ${plNumBadge(pl)} learned ✓`);
      }
      persistNow(true);
      syncAndroidWidget();
      renderFullscreenDiagram();
      renderCourseSidebar();
      if (state.activeView === 'reels') renderReelsView();
    });

    const wireKDialog = (dlgId, getPl, getKey, setKey, getMin, setMin, rerender) => {
      document.getElementById(dlgId)?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-kact]');
        if (!btn) return;
        const pl = getPl();
        if (!pl) return;
        const act = btn.dataset.kact;
        if (act === 'prev') setKey(stepDiagramNode(pl, getKey(), -1));
        else if (act === 'next') setKey(stepDiagramNode(pl, getKey(), 1));
        else if (act === 'min') setMin(!getMin());
        rerender();
      });
    };

    wireKDialog(
      'course-k-dialog',
      currentPl,
      () => courseUi.selectedNode,
      (k) => { courseUi.selectedNode = k; if (/^\d+$/.test(k)) courseUi.selectedStage = Number(k); },
      () => courseUi.dialogMin,
      (v) => { courseUi.dialogMin = v; },
      renderCourseMain
    );
    wireKDialog(
      'fs-k-dialog',
      () => PL_MAP[fsUi.plId] || currentPl(),
      () => fsUi.nodeKey,
      (k) => { fsUi.nodeKey = k; },
      () => fsUi.dialogMin,
      (v) => { fsUi.dialogMin = v; },
      renderFullscreenDiagram
    );

    window.addEventListener('keydown', (e) => {
      if (fsUi.open && e.key === 'Escape') {
        closeDiagramFullscreen();
        return;
      }
      if (state.activeView !== 'reels') return;
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); animateAndSwipeReel('right'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); animateAndSwipeReel('left'); }
      else if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); undoReelSwipe(); }
    });

    let resizeCompactFlag = window.innerWidth <= 760;
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const nowCompact = window.innerWidth <= 760;
        if (nowCompact !== resizeCompactFlag) {
          resizeCompactFlag = nowCompact;
          if (state.activeView === 'course' && state.course.activeTab === 'lesson') renderCourseMain();
        }
      }, 150);
    });

    const courseBody = document.getElementById('course-body');
    courseBody.addEventListener('click', (e) => {
      const stageEl = e.target.closest('[data-stage-idx]');
      if (stageEl) {
        const raw = stageEl.dataset.stageIdx;
        courseUi.selectedNode = raw;
        if (/^\d+$/.test(raw)) courseUi.selectedStage = Number(raw);
        renderCourseMain();
        return;
      }
      const mobDetBtn = e.target.closest('#btn-toggle-mob-details');
      if (mobDetBtn) {
        courseUi.showMobDetails = !courseUi.showMobDetails;
        renderCourseMain();
        return;
      }
      const openPlBtn = e.target.closest('[data-open-pl]');
      if (openPlBtn) {
        loadPipelineLesson(openPlBtn.dataset.openPl);
        return;
      }
      const duelBtn = e.target.closest('[data-duel-left]');
      if (duelBtn) {
        state.course.compareLeft = duelBtn.dataset.duelLeft;
        state.course.compareRight = duelBtn.dataset.duelRight;
        renderCourseMain();
        persistNow();
        return;
      }
      const cmpRightBtn = e.target.closest('[data-set-cmp-right]');
      if (cmpRightBtn) {
        state.course.compareLeft = state.course.activePlId;
        state.course.compareRight = cmpRightBtn.dataset.setCmpRight;
        state.course.activeTab = 'compare';
        renderCourseMain();
        persistNow();
        return;
      }
      const btn = e.target.closest('button');
      if (!btn) return;
      const pl = currentPl();
      if (btn.id === 'btn-pl-complete') {
        if (state.course.completed[pl.id]) delete state.course.completed[pl.id];
        else state.course.completed[pl.id] = new Date().toISOString();
        renderCourseAll();
        persistNow(true);
        syncAndroidWidget();
        showToast(state.course.completed[pl.id] ? `Marked ${plNumBadge(pl)} completed ✓` : `Marked ${plNumBadge(pl)} unread`);
      } else if (btn.id === 'btn-pl-bookmark') {
        if (state.course.bookmarks[pl.id]) delete state.course.bookmarks[pl.id];
        else state.course.bookmarks[pl.id] = true;
        renderCourseAll();
        persistNow(true);
      } else if (btn.id === 'btn-pl-compare') {
        state.course.compareLeft = pl.id;
        state.course.activeTab = 'compare';
        renderCourseMain();
        persistNow();
      } else if (btn.id === 'btn-toggle-mermaid') {
        courseUi.showMermaid = !courseUi.showMermaid;
        renderCourseMain();
      } else if (btn.id === 'btn-copy-mermaid') {
        navigator.clipboard?.writeText(toMermaidSource(pl));
        showToast('Mermaid pipeline diagram copied');
      } else if (btn.id === 'btn-cmp-swap') {
        const tmp = state.course.compareLeft;
        state.course.compareLeft = state.course.compareRight;
        state.course.compareRight = tmp;
        renderCourseMain();
        persistNow();
      }
    });

    courseBody.addEventListener('change', (e) => {
      if (e.target.id === 'cmp-left-sel') { state.course.compareLeft = e.target.value; renderCourseMain(); persistNow(); }
      else if (e.target.id === 'cmp-right-sel') { state.course.compareRight = e.target.value; renderCourseMain(); persistNow(); }
      else if (e.target.id === 'adv-lat-sel') {
        courseUi.advLatency = e.target.value;
        document.getElementById('adv-results').innerHTML = renderAdvisorCardsHtml(filterAdvisorMatches());
      } else if (e.target.id === 'adv-diff-sel') {
        courseUi.advDiff = e.target.value;
        document.getElementById('adv-results').innerHTML = renderAdvisorCardsHtml(filterAdvisorMatches());
      }
    });

    courseBody.addEventListener('input', (e) => {
      if (e.target.id === 'course-note-input') {
        state.course.notes[currentPl().id] = e.target.value;
        touchFieldTs('cnote', currentPl().id);
        persistNow();
      } else if (e.target.id === 'adv-kw-input') {
        courseUi.advKeyword = e.target.value;
        const advRes = document.getElementById('adv-results');
        if (advRes) advRes.innerHTML = renderAdvisorCardsHtml(filterAdvisorMatches());
      }
    });

    // Cloud Sync Modal Events
    document.getElementById('btn-cloud-auth').addEventListener('click', openCloudModal);
    document.getElementById('modal-body').addEventListener('click', async (e) => {
      const cloud = window.__DATAOPS_CLOUD__;
      if (!cloud) return;
      const authTabBtn = e.target.closest('[data-auth-tab]');
      if (authTabBtn) {
        cloudModalTab = authTabBtn.dataset.authTab;
        cloudBannerMsg = null;
        renderCloudModalBody();
        return;
      }
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'btn-cloud-save-cfg') {
        const u = document.getElementById('cloud-cfg-url').value;
        const k = document.getElementById('cloud-cfg-key').value;
        if (!u.trim() || !k.trim()) {
          cloudBannerMsg = { kind: 'err', text: 'Enter both your Supabase Project URL and Anon Key.' };
          renderCloudModalBody();
          return;
        }
        await cloud.configureRuntime(u, k);
        cloudBannerMsg = { kind: 'ok', text: 'Supabase project connected! Sign in or create an account below.' };
        renderCloudModalBody();
      } else if (btn.id === 'btn-cloud-clear-cfg') {
        await cloud.configureRuntime('', '');
        cloudBannerMsg = { kind: 'info', text: 'Returned to Local-Only mode.' };
        renderCloudModalBody();
      } else if (btn.id === 'btn-cloud-submit-auth') {
        const email = (document.getElementById('cloud-auth-email')?.value || '').trim();
        const pass = document.getElementById('cloud-auth-pass')?.value || '';
        if (!email) {
          cloudBannerMsg = { kind: 'err', text: 'Please enter an email address.' };
          renderCloudModalBody();
          return;
        }
        btn.disabled = true;
        let res;
        if (cloudModalTab === 'magic') {
          res = await cloud.signInWithMagicLink(email);
          cloudBannerMsg = res.error ? { kind: 'err', text: res.error } : { kind: 'ok', text: 'Magic login link sent to your email!' };
        } else if (cloudModalTab === 'signup') {
          res = await cloud.signUpWithPassword(email, pass);
          cloudBannerMsg = res.error
            ? { kind: 'err', text: res.error }
            : (res.needsEmailConfirm ? { kind: 'ok', text: 'Account created! Check your email inbox to confirm, then sign in.' } : { kind: 'ok', text: 'Account created and progress synced!' });
        } else {
          res = await cloud.signInWithPassword(email, pass);
          cloudBannerMsg = res.error ? { kind: 'err', text: res.error } : { kind: 'ok', text: 'Signed in and progress synced!' };
        }
        renderCloudModalBody();
      } else if (btn.id === 'btn-cloud-oauth-google' || btn.id === 'btn-cloud-oauth-github') {
        const prov = btn.id.endsWith('google') ? 'google' : 'github';
        const res = await cloud.signInWithOAuth(prov);
        if (res.error) {
          cloudBannerMsg = { kind: 'err', text: res.error };
          renderCloudModalBody();
        }
      } else if (btn.id === 'btn-cloud-sync-now') {
        const res = await cloud.syncNow();
        cloudBannerMsg = res.ok ? { kind: 'ok', text: 'Synced with cloud successfully!' } : { kind: 'err', text: res.error || 'Sync failed.' };
        renderCloudModalBody();
      } else if (btn.id === 'btn-cloud-signout') {
        await cloud.signOut();
        cloudBannerMsg = { kind: 'info', text: 'Signed out. Local browser progress stays saved.' };
        renderCloudModalBody();
      } else if (btn.id === 'btn-cloud-delete-acct') {
        if (!confirm('Permanently delete your cloud account and synced server progress? This cannot be undone.')) return;
        const res = await cloud.deleteAccount();
        cloudBannerMsg = res.error ? { kind: 'err', text: res.error } : { kind: 'ok', text: 'Cloud account and remote data deleted permanently.' };
        renderCloudModalBody();
      }
    });

    // Modal
    document.getElementById('modal-close').addEventListener('click', () => document.getElementById('modal-backdrop').classList.remove('open'));
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') document.getElementById('modal-backdrop').classList.remove('open');
    });
  }

  // --- Boot ---
  async function boot() {
    await hydrateState();

    arenaEditorApi = wireCodeEditor({
      textarea: document.getElementById('arena-editor'),
      highlight: document.getElementById('arena-highlight'),
      gutter: document.getElementById('arena-gutter'),
      getLang: () => currentQ().lang,
      onInput: (val) => { state.drafts[currentQ().id] = val; touchFieldTs('draft', currentQ().id); persistNow(); },
      onRun: () => runArena(false),
      onSubmit: () => runArena(true)
    });

    pgEditorApi = wireCodeEditor({
      textarea: document.getElementById('pg-editor'),
      highlight: document.getElementById('pg-highlight'),
      gutter: document.getElementById('pg-gutter'),
      getLang: () => state.pg.mode,
      onInput: (val) => {
        if (state.pg.mode === 'sql') {
          state.pg.sqlCode[state.pg.sqlPresetId] = val;
          touchFieldTs('pgsql', state.pg.sqlPresetId);
        } else {
          state.pg.pyCode[state.pg.pyPresetId] = val;
          touchFieldTs('pgpy', state.pg.pyPresetId);
        }
        persistNow();
      },
      onRun: () => runPlayground()
    });

    bindEvents();
    applyTheme(state.theme);
    ['arena-sidebar', 'pg-sidebar', 'course-sidebar'].forEach(id => {
      const sb = document.getElementById(id);
      if (sb) sb.classList.toggle('collapsed', !!state.sidebarCollapsed);
    });
    document.getElementById('btn-zen').textContent = state.zen ? 'Exit Focus' : 'Focus';

    window.__DATAOPS_OPEN_TOPIC__ = (topicId, mode = 'reels') => {
      if (!PL_MAP[topicId]) return false;
      state.course.activePlId = topicId;
      if (mode === 'course') {
        switchView('course');
        loadPipelineLesson(topicId);
      } else {
        reelsUi.currentPlId = topicId;
        switchView('reels');
      }
      return true;
    };

    updateHeaderStats();
    updateReelsBadges();
    loadQuestion(state.activeId);
    renderCourseAll();
    const urlTopic = new URLSearchParams(window.location.search).get('topic');
    if (urlTopic && PL_MAP[urlTopic]) {
      window.__DATAOPS_OPEN_TOPIC__(urlTopic, 'reels');
    } else {
      switchView(state.activeView || 'arena');
    }
    syncAndroidWidget();
    try { window.AndroidBridge?.onPageReady?.(); } catch (_) {}

    if (window.__DATAOPS_CLOUD__) {
      await window.__DATAOPS_CLOUD__.init({
        getState: () => state,
        getDefaults: DEFAULT_STATE,
        applyMergedState: (merged) => {
          const curQId = currentQ().id;
          const prevEditorVal = document.getElementById('arena-editor').value;
          const remoteVal = merged.drafts[curQId];
          state = merged;
          courseUi.track = state.course.track || 'all';
          const raw = JSON.stringify(state);
          try { localStorage.setItem(STORAGE_KEY, raw); } catch (_) {}
          saveToIdb(raw);
          updateHeaderStats();
          updateReelsBadges();
          renderSidebar();
          if (remoteVal !== undefined && remoteVal !== prevEditorVal && document.activeElement !== document.getElementById('arena-editor')) {
            document.getElementById('arena-editor').value = remoteVal;
            arenaEditorApi.sync();
          }
          renderCourseSidebar();
          syncAndroidWidget();
          if (state.activeView === 'scorecard') renderScorecard();
          else if (state.activeView === 'catalog') renderCatalog();
          else if (state.activeView === 'reels') renderReelsView();
        },
        onStatusChange: updateCloudStatusUi
      });
    }
    await initEngines();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
