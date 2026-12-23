/**
 * Client-side Cloud Auth & Cross-Device Progress Sync (Supabase PostgreSQL + RLS).
 * Designed to fail safe offline/local-only with zero runtime errors when unconfigured.
 */
(() => {
  const CFG_OVERRIDE_KEY = 'dataops_cloud_cfg_v1';

  function inMemoryLock(_name, _acquireTimeout, fn) {
    return fn();
  }

  function readConfig() {
    let override = {};
    try {
      const raw = localStorage.getItem(CFG_OVERRIDE_KEY);
      if (raw) override = JSON.parse(raw) || {};
    } catch (_) {}
    const base = window.__DATAOPS_CLOUD_CONFIG__ || {};
    const url = String(override.supabaseUrl || base.supabaseUrl || '').trim().replace(/\/+$/, '');
    const key = String(override.supabaseAnonKey || base.supabaseAnonKey || '').trim();
    return {
      configured: Boolean(url && key),
      url,
      key,
      hasOverride: Boolean(override.supabaseUrl || override.supabaseAnonKey),
      providerName: base.providerName || 'Supabase Cloud Sync'
    };
  }

  function saveRuntimeConfig(url, key) {
    const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
    const cleanKey = String(key || '').trim();
    if (!cleanUrl && !cleanKey) {
      localStorage.removeItem(CFG_OVERRIDE_KEY);
    } else {
      localStorage.setItem(CFG_OVERRIDE_KEY, JSON.stringify({
        supabaseUrl: cleanUrl,
        supabaseAnonKey: cleanKey
      }));
    }
  }

  const SOLVE_MODE_RANK = { clean: 3, hint: 2, solution: 1 };

  function mergeTimestampedMap(localMap = {}, remoteMap = {}, localTs = {}, remoteTs = {}, prefix = '') {
    const merged = { ...remoteMap };
    const mergedTs = {};
    const keys = new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]);
    for (const k of keys) {
      const tsKey = prefix + k;
      const lt = Number(localTs[tsKey] || 0);
      const rt = Number(remoteTs[tsKey] || 0);
      const hasL = Object.prototype.hasOwnProperty.call(localMap, k);
      const hasR = Object.prototype.hasOwnProperty.call(remoteMap, k);
      if (hasL && !hasR) {
        merged[k] = localMap[k];
        if (lt) mergedTs[tsKey] = lt;
      } else if (hasR && !hasL) {
        merged[k] = remoteMap[k];
        if (rt) mergedTs[tsKey] = rt;
      } else if (lt >= rt) {
        merged[k] = localMap[k];
        if (lt || rt) mergedTs[tsKey] = Math.max(lt, rt);
      } else {
        merged[k] = remoteMap[k];
        if (rt) mergedTs[tsKey] = rt;
      }
    }
    return { map: merged, ts: mergedTs };
  }

  /**
   * Conflict-free union & max-score merge across devices so offline work is never lost.
   */
  function mergeProgressStates(localState, remoteState, defaultsFn) {
    const base = defaultsFn();
    const loc = {
      ...base, ...(localState || {}),
      pg: { ...base.pg, ...((localState && localState.pg) || {}) },
      course: { ...base.course, ...((localState && localState.course) || {}) },
      reels: { ...base.reels, ...((localState && localState.reels) || {}) }
    };
    const rem = {
      ...base, ...(remoteState || {}),
      pg: { ...base.pg, ...((remoteState && remoteState.pg) || {}) },
      course: { ...base.course, ...((remoteState && remoteState.course) || {}) },
      reels: { ...base.reels, ...((remoteState && remoteState.reels) || {}) }
    };

    // 1. Solved questions: keep highest points, then cleaner solve mode
    const solved = { ...rem.solved };
    for (const [qid, lv] of Object.entries(loc.solved || {})) {
      const rv = solved[qid];
      if (!rv || lv.pts > rv.pts || (lv.pts === rv.pts && (SOLVE_MODE_RANK[lv.mode] || 0) > (SOLVE_MODE_RANK[rv.mode] || 0))) {
        solved[qid] = lv;
      }
    }

    // 2. Attempt counts & activity dates: take max per key
    const attempted = { ...rem.attempted };
    for (const [k, v] of Object.entries(loc.attempted || {})) {
      attempted[k] = Math.max(Number(attempted[k] || 0), Number(v || 0));
    }
    const activityDates = { ...rem.activityDates };
    for (const [d, v] of Object.entries(loc.activityDates || {})) {
      activityDates[d] = Math.max(Number(activityDates[d] || 0), Number(v || 0));
    }

    // 3. Revealed assistance flags: logical OR / max steps
    const revealed = { ...rem.revealed };
    for (const [qid, lr] of Object.entries(loc.revealed || {})) {
      const rr = revealed[qid] || {};
      revealed[qid] = {
        hint: Boolean(lr.hint || rr.hint),
        partialSkeleton: Boolean(lr.partialSkeleton || rr.partialSkeleton),
        solution: Boolean(lr.solution || rr.solution),
        partialSteps: Math.max(Number(lr.partialSteps || 0), Number(rr.partialSteps || 0))
      };
    }

    // 4. Drafts & notes merged per-item by edit timestamp
    const lTs = loc.fieldTs || {};
    const rTs = rem.fieldTs || {};
    const mDrafts = mergeTimestampedMap(loc.drafts, rem.drafts, lTs, rTs, 'draft:');
    const mNotes = mergeTimestampedMap(loc.notes, rem.notes, lTs, rTs, 'note:');
    const mCourseNotes = mergeTimestampedMap(loc.course.notes, rem.course.notes, lTs, rTs, 'cnote:');
    const mPgSql = mergeTimestampedMap(loc.pg.sqlCode, rem.pg.sqlCode, lTs, rTs, 'pgsql:');
    const mPgPy = mergeTimestampedMap(loc.pg.pyCode, rem.pg.pyCode, lTs, rTs, 'pgpy:');

    const fieldTs = { ...mDrafts.ts, ...mNotes.ts, ...mCourseNotes.ts, ...mPgSql.ts, ...mPgPy.ts };

    // 5. Snippets deduplicated
    const seenSnip = new Set();
    const snippets = [];
    for (const s of [...(loc.pg.snippets || []), ...(rem.pg.snippets || [])]) {
      const sig = `${s.mode}:${s.title}:${s.code}`;
      if (!seenSnip.has(sig)) { seenSnip.add(sig); snippets.push(s); }
    }

    const locIsFreshEmpty = Object.keys(loc.solved || {}).length === 0 && Object.keys(loc.course.completed || {}).length === 0;
    return {
      ...base,
      theme: locIsFreshEmpty && rem.theme ? rem.theme : loc.theme,
      activeView: loc.activeView,
      activeId: locIsFreshEmpty && rem.activeId ? rem.activeId : loc.activeId,
      sidebarCollapsed: loc.sidebarCollapsed,
      zen: loc.zen,
      drafts: mDrafts.map,
      notes: mNotes.map,
      bookmarks: { ...(rem.bookmarks || {}), ...(loc.bookmarks || {}) },
      revealed,
      solved,
      attempted,
      activityDates,
      fieldTs,
      pg: {
        mode: loc.pg.mode,
        sqlPresetId: loc.pg.sqlPresetId,
        pyPresetId: loc.pg.pyPresetId,
        sqlCode: mPgSql.map,
        pyCode: mPgPy.map,
        snippets: snippets.slice(0, 50)
      },
      course: {
        activePlId: locIsFreshEmpty && rem.course.activePlId ? rem.course.activePlId : loc.course.activePlId,
        track: loc.course.track || 'all',
        completed: { ...(rem.course.completed || {}), ...(loc.course.completed || {}) },
        bookmarks: { ...(rem.course.bookmarks || {}), ...(loc.course.bookmarks || {}) },
        notes: mCourseNotes.map,
        activeTab: loc.course.activeTab,
        compareLeft: loc.course.compareLeft,
        compareRight: loc.course.compareRight
      },
      reels: {
        deck: loc.reels.deck || rem.reels.deck || 'smart',
        streakDays: Math.max(Number(loc.reels.streakDays || 0), Number(rem.reels.streakDays || 0)),
        streakLastDate: (loc.reels.streakLastDate || '') >= (rem.reels.streakLastDate || '') ? (loc.reels.streakLastDate || '') : (rem.reels.streakLastDate || ''),
        freezes: Math.max(Number(loc.reels.freezes || 0), Number(rem.reels.freezes || 0)),
        dailyDate: (loc.reels.dailyDate || '') >= (rem.reels.dailyDate || '') ? (loc.reels.dailyDate || '') : (rem.reels.dailyDate || ''),
        dailyDone: loc.reels.dailyDate === rem.reels.dailyDate
          ? Math.max(Number(loc.reels.dailyDone || 0), Number(rem.reels.dailyDone || 0))
          : ((loc.reels.dailyDate || '') >= (rem.reels.dailyDate || '') ? Number(loc.reels.dailyDone || 0) : Number(rem.reels.dailyDone || 0)),
        xp: Math.max(Number(loc.reels.xp || 0), Number(rem.reels.xp || 0)),
        learned: { ...(rem.reels.learned || {}), ...(loc.reels.learned || {}) },
        reviewQueue: { ...(rem.reels.reviewQueue || {}), ...(loc.reels.reviewQueue || {}) }
      }
    };
  }

  function createController() {
    let client = null;
    let user = null;
    let syncing = false;
    let lastSyncedAt = null;
    let lastError = null;
    let syncTimer = null;
    let handlers = {
      getState: () => ({}),
      getDefaults: () => ({}),
      applyMergedState: () => {},
      onStatusChange: () => {}
    };

    const status = () => ({
      ...readConfig(),
      sdkAvailable: Boolean(window.supabase && typeof window.supabase.createClient === 'function'),
      user,
      syncing,
      lastSyncedAt,
      lastError
    });

    const emit = () => {
      try { handlers.onStatusChange(status()); } catch (_) {}
    };

    async function buildClient() {
      const cfg = readConfig();
      if (!cfg.configured || !window.supabase || typeof window.supabase.createClient !== 'function') {
        client = null;
        user = null;
        emit();
        return null;
      }
      const needsSafeLock = location.protocol === 'file:' || !window.navigator?.locks;
      client = window.supabase.createClient(cfg.url, cfg.key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: location.protocol !== 'file:',
          ...(needsSafeLock ? { lock: inMemoryLock } : {})
        }
      });
      client.auth.onAuthStateChange(async (event, session) => {
        const nextUser = session ? session.user : null;
        const justSignedIn = nextUser && (!user || user.id !== nextUser.id);
        user = nextUser;
        if (!user) {
          lastSyncedAt = null;
          lastError = null;
          emit();
          return;
        }
        emit();
        if (justSignedIn || event === 'SIGNED_IN') {
          await syncNow();
        }
      });
      try {
        const { data } = await client.auth.getSession();
        user = data && data.session ? data.session.user : null;
        emit();
        if (user) await syncNow();
      } catch (e) {
        lastError = e.message || String(e);
        emit();
      }
      return client;
    }

    async function init(opts) {
      handlers = { ...handlers, ...(opts || {}) };
      window.addEventListener('online', () => { if (user) syncNow(); });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && syncTimer && user) {
          clearTimeout(syncTimer);
          syncTimer = null;
          syncNow();
        }
      });
      await buildClient();
    }

    async function syncNow() {
      if (!client || !user || syncing) return { ok: false, reason: 'unavailable' };
      syncing = true;
      lastError = null;
      emit();
      try {
        const { data: remoteRow, error: selErr } = await client
          .from('user_progress')
          .select('state, updated_at')
          .eq('user_id', user.id)
          .maybeSingle();
        if (selErr) throw selErr;

        const localState = handlers.getState();
        const merged = remoteRow && remoteRow.state
          ? mergeProgressStates(localState, remoteRow.state, handlers.getDefaults)
          : localState;

        handlers.applyMergedState(merged);

        const { error: upErr } = await client
          .from('user_progress')
          .upsert({
            user_id: user.id,
            state: merged,
            updated_at: new Date().toISOString()
          }, { onConflict: 'user_id' });
        if (upErr) throw upErr;

        lastSyncedAt = new Date().toISOString();
        syncing = false;
        emit();
        return { ok: true, merged };
      } catch (e) {
        lastError = e && e.message ? e.message : String(e);
        syncing = false;
        emit();
        return { ok: false, error: lastError };
      }
    }

    function scheduleSync(fast = false) {
      if (!client || !user) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncTimer = null;
        syncNow();
      }, fast ? 600 : 4000);
    }

    async function signInWithPassword(email, password) {
      if (!client) return { error: 'Cloud backend not configured.' };
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      user = data.user;
      emit();
      await syncNow();
      return { user };
    }

    async function signUpWithPassword(email, password) {
      if (!client) return { error: 'Cloud backend not configured.' };
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) return { error: error.message };
      const needsEmailConfirm = Boolean(data.user && !data.session);
      if (data.session) {
        user = data.user;
        emit();
        await syncNow();
      }
      return { user: data.user, needsEmailConfirm };
    }

    async function signInWithMagicLink(email) {
      if (!client) return { error: 'Cloud backend not configured.' };
      const redirect = location.protocol === 'file:' ? undefined : window.location.origin + window.location.pathname;
      const { error } = await client.auth.signInWithOtp({
        email,
        options: redirect ? { emailRedirectTo: redirect } : undefined
      });
      if (error) return { error: error.message };
      return { sent: true };
    }

    async function signInWithOAuth(provider) {
      if (!client) return { error: 'Cloud backend not configured.' };
      if (location.protocol === 'file:') {
        return { error: 'OAuth sign-in requires https:// hosting (or localhost). Use Email + Password on local file://, or deploy dist-web/ to Cloudflare Pages.' };
      }
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + window.location.pathname }
      });
      if (error) return { error: error.message };
      return { redirecting: true };
    }

    async function signOut() {
      clearTimeout(syncTimer);
      if (client) {
        try { await client.auth.signOut(); } catch (_) {}
      }
      user = null;
      lastSyncedAt = null;
      lastError = null;
      emit();
    }

    async function deleteAccount() {
      if (!client || !user) return { error: 'Must be signed in.' };
      const fnRes = await client.functions.invoke('delete-account', { method: 'POST' });
      if (!fnRes || fnRes.error || (fnRes.data && fnRes.data.error)) {
        const rpcRes = await client.rpc('delete_own_account');
        if (rpcRes.error) {
          const msg = (fnRes && fnRes.error && fnRes.error.message)
            || (fnRes && fnRes.data && fnRes.data.error)
            || rpcRes.error.message;
          return { error: msg };
        }
      }
      await signOut();
      return { deleted: true };
    }

    async function configureRuntime(url, anonKey) {
      saveRuntimeConfig(url, anonKey);
      lastError = null;
      await buildClient();
      return status();
    }

    return {
      init,
      status,
      syncNow,
      scheduleSync,
      signInWithPassword,
      signUpWithPassword,
      signInWithMagicLink,
      signInWithOAuth,
      signOut,
      deleteAccount,
      configureRuntime,
      mergeProgressStates
    };
  }

  window.__DATAOPS_CLOUD__ = createController();
})();
