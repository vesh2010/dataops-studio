module.exports = [
  {
    id: "py-de-t-01",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Two Heaps", "Streaming"],
    title: "Exact Streaming Median Maintenance (Two Heaps)",
    prompt: "Implement `StreamingMedian` with `.add(num: float) -> None` and `.median() -> float` maintaining the exact median after each insertion in O(log n) time using a max-heap (`lo`, negated values) and a min-heap (`hi`).",
    fnName: "StreamingMedian",
    starterCode: "class StreamingMedian:\n    def __init__(self):\n        pass\n\n    def add(self, num: float) -> None:\n        pass\n\n    def median(self) -> float:\n        pass\n",
    testCases: [
      { label: "Maintains odd and even streaming medians", code: "sm = StreamingMedian()\nsm.add(10); assert sm.median() == 10.0\nsm.add(20); assert sm.median() == 15.0\nsm.add(5); assert sm.median() == 10.0\nsm.add(30); assert sm.median() == 15.0" }
    ],
    hint: "Keep `len(lo) >= len(hi)` and `len(lo) - len(hi) <= 1`. Always push to `lo` (negated), pop max of `lo` to `hi`, and if `len(hi) > len(lo)` pop min of `hi` back to `lo`!",
    partial: {
      concepts: ["Min-Heap + Max-Heap", "O(log N) Streaming"],
      steps: [
        "Store lower half negated in `self.lo` and upper half in `self.hi`.",
        "On `add`: `heappush(lo, -num)`, move `-heappop(lo)` to `hi`, rebalance if `len(hi) > len(lo)`.",
        "In `median`: return `-lo[0]` if `len(lo) > len(hi)` else `(-lo[0] + hi[0]) / 2.0`."
      ],
      scaffold: "import heapq\nclass StreamingMedian:\n    def __init__(self):\n        self.lo, self.hi = [], []\n    def add(self, num: float) -> None:\n        heapq.heappush(self.lo, -num)\n        heapq.heappush(self.hi, -heapq.heappop(self.lo))\n        if len(self.hi) > len(self.lo):\n            heapq.heappush(self.lo, -heapq.heappop(___))\n    def median(self) -> float:\n        if len(self.lo) > len(self.hi): return float(-self.lo[0])\n        return (-self.lo[0] + self.hi[0]) / 2.0\n"
    },
    solution: `import heapq

class StreamingMedian:
    def __init__(self):
        self.lo, self.hi = [], []

    def add(self, num: float) -> None:
        heapq.heappush(self.lo, -num)
        heapq.heappush(self.hi, -heapq.heappop(self.lo))
        if len(self.hi) > len(self.lo):
            heapq.heappush(self.lo, -heapq.heappop(self.hi))

    def median(self) -> float:
        if len(self.lo) > len(self.hi):
            return float(-self.lo[0])
        return (-self.lo[0] + self.hi[0]) / 2.0`,
    explanation: "The two-heap invariant maintains O(log N) insertion and O(1) exact median queries for unbounded telemetry streams."
  },
  {
    id: "py-de-t-02",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["External Sort", "Heap"],
    title: "K-Way External Spill Merge With Timestamp Deduplication",
    prompt: "Write `merge_sorted_spills(shards: list[list[tuple[int, str, str]]]) -> list[tuple[int, str, str]]` merging `K` sorted spill files of `(ts, key, val)` (sorted by `(ts, key)` ascending). Merge them in O(N log K) using a min-heap, AND deduplicate consecutive identical `(ts, key)` keeping the record from the HIGHER shard index (`shard_id` DESC)!",
    fnName: "merge_sorted_spills",
    starterCode: "def merge_sorted_spills(shards: list[list[tuple[int, str, str]]]) -> list[tuple[int, str, str]]:\n    pass\n",
    testCases: [
      { label: "Merges K sorted streams and resolves ties by higher shard", code: "s0 = [(1,'a','old'),(3,'b','x')]\ns1 = [(1,'a','new'),(2,'c','y')]\nassert merge_sorted_spills([s0, s1]) == [(1,'a','new'),(2,'c','y'),(3,'b','x')]\nassert merge_sorted_spills([[], []]) == []" }
    ],
    hint: "Push `(ts, key, -shard_idx, idx_in_shard, val)` into `heapq`! Negative `shard_idx` makes higher shard index pop FIRST for equal `(ts, key)`, so you simply skip duplicates matching `out[-1][:2]`!",
    partial: {
      concepts: ["K-Way Heap Merge O(N log K)", "Negative Tie-Breaker"],
      steps: [
        "Seed min-heap with index 0 of each non-empty shard: `(ts, key, -shard_i, 0, val)`.",
        "Pop smallest item, push next element from `shard_i` if available.",
        "Append `(ts, key, val)` to `out` iff `(ts, key) != last_key`."
      ],
      scaffold: "import heapq\ndef merge_sorted_spills(shards: list[list[tuple[int, str, str]]]) -> list[tuple[int, str, str]]:\n    h = []\n    for si, sh in enumerate(shards):\n        if sh:\n            ts, k, v = sh[0]\n            heapq.heappush(h, (ts, k, -si, 0, v))\n    out = []\n    while h:\n        ts, k, neg_si, idx, v = heapq.heappop(h)\n        si = -neg_si\n        if not out or (out[-1][0], out[-1][1]) != ___:\n            out.append((ts, k, v))\n        if idx + 1 < len(shards[si]):\n            nts, nk, nv = shards[si][idx + 1]\n            heapq.heappush(h, (nts, nk, -si, idx + 1, nv))\n    return out\n"
    },
    solution: `import heapq

def merge_sorted_spills(shards: list[list[tuple[int, str, str]]]) -> list[tuple[int, str, str]]:
    h = []
    for si, sh in enumerate(shards):
        if sh:
            ts, k, v = sh[0]
            heapq.heappush(h, (ts, k, -si, 0, v))
    out = []
    while h:
        ts, k, neg_si, idx, v = heapq.heappop(h)
        si = -neg_si
        if not out or (out[-1][0], out[-1][1]) != (ts, k):
            out.append((ts, k, v))
        if idx + 1 < len(shards[si]):
            nts, nk, nv = shards[si][idx + 1]
            heapq.heappush(h, (nts, nk, -si, idx + 1, nv))
    return out`,
    explanation: "LSM-tree SSTable compaction uses negative shard/generation priority inside a K-way merge heap so newer SSTables win on duplicate keys in one pass."
  },
  {
    id: "py-de-t-03",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["ASOF Join", "Binary Search"],
    title: "ASOF Nearest-Prior Time-Series Join Using Bisect",
    prompt: "Write `asof_join(trades: list[dict], quotes: list[dict]) -> list[dict]` given `trades = [{'id': 1, 'sym': 'AAPL', 'ts': 105}]` and `quotes = [{'sym': 'AAPL', 'ts': 100, 'px': 150.0}, ...]`. Enrich each trade (preserving `trades` order) with `'quote_px'` from the latest quote of the SAME `'sym'` having `q['ts'] <= t['ts']` (`None` if none exists). Run in O((T + Q) log Q) using `bisect`.",
    fnName: "asof_join",
    starterCode: "def asof_join(trades: list[dict], quotes: list[dict]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Matches nearest prior quote per symbol", code: "tr = [{'id':1,'sym':'A','ts':105},{'id':2,'sym':'A','ts':90},{'id':3,'sym':'B','ts':50}]\nqt = [{'sym':'A','ts':100,'px':10.0},{'sym':'A','ts':105,'px':11.0},{'sym':'A','ts':110,'px':12.0}]\nassert asof_join(tr, qt) == [{'id':1,'sym':'A','ts':105,'quote_px':11.0},{'id':2,'sym':'A','ts':90,'quote_px':None},{'id':3,'sym':'B','ts':50,'quote_px':None}]" }
    ],
    hint: "Group quotes by `'sym'`, sort by `'ts'`, extract parallel `ts_list` and `px_list`, and use `idx = bisect.bisect_right(ts_list, trade['ts']) - 1`!",
    partial: {
      concepts: ["bisect.bisect_right()", "ASOF Join O(log Q)"],
      steps: [
        "Group and sort quotes per `sym` into `(timestamps, prices)`.",
        "For each trade, find `idx = bisect_right(timestamps, t['ts']) - 1`.",
        "Attach `prices[idx]` if `idx >= 0` else `None`."
      ],
      scaffold: "import bisect\nfrom collections import defaultdict\ndef asof_join(trades: list[dict], quotes: list[dict]) -> list[dict]:\n    by_sym = defaultdict(list)\n    for q in quotes: by_sym[q['sym']].append((q['ts'], q['px']))\n    idx_map = {}\n    for sym, pairs in by_sym.items():\n        pairs.sort()\n        idx_map[sym] = ([p[0] for p in pairs], [p[1] for p in pairs])\n    out = []\n    for t in trades:\n        ts_l, px_l = idx_map.get(t['sym'], ([], []))\n        i = bisect.bisect_right(ts_l, t['ts']) - ___\n        out.append({**t, 'quote_px': px_l[i] if i >= 0 else None})\n    return out\n"
    },
    solution: `import bisect
from collections import defaultdict

def asof_join(trades: list[dict], quotes: list[dict]) -> list[dict]:
    by_sym = defaultdict(list)
    for q in quotes:
        by_sym[q['sym']].append((q['ts'], q['px']))
    idx_map = {}
    for sym, pairs in by_sym.items():
        pairs.sort()
        idx_map[sym] = ([p[0] for p in pairs], [p[1] for p in pairs])
    out = []
    for t in trades:
        ts_l, px_l = idx_map.get(t['sym'], ([], []))
        i = bisect.bisect_right(ts_l, t['ts']) - 1
        out.append({**t, 'quote_px': px_l[i] if i >= 0 else None})
    return out`,
    explanation: "`bisect_right(ts_l, t['ts']) - 1` handles exact timestamp matches (`ts == 105`) as well as strictly prior quotes in O(log Q)."
  },
  {
    id: "py-de-t-04",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["DAG", "Scheduling"],
    title: "Bounded-Worker DAG Pipeline Makespan Simulator",
    prompt: "Write `dag_makespan(durations: dict[str, int], deps: list[tuple[str, str]], workers: int) -> int` where `(task, depends_on)` means `task` cannot start until `depends_on` finishes. At most `workers` tasks run in parallel; whenever workers are free and multiple tasks are ready, pick alphabetically smallest task names first. Return total time until all tasks complete.",
    fnName: "dag_makespan",
    starterCode: "def dag_makespan(durations: dict[str, int], deps: list[tuple[str, str]], workers: int) -> int:\n    pass\n",
    testCases: [
      { label: "Simulates worker pool constraint across DAG", code: "d = {'A':3,'B':2,'C':4,'D':2}\nedges = [('D','A'),('D','B'),('D','C')]\nassert dag_makespan(d, edges, 2) == 8\nassert dag_makespan(d, edges, 3) == 6\nassert dag_makespan({'A':3,'B':2,'C':4}, [], 2) == 6" }
    ],
    hint: "Simulate discrete event jumping using an `active` min-heap `(finish_time, task)` and a `ready` min-heap `[task]`! Advance clock `now = finish_time` on completion, unlock newly ready tasks, and dispatch up to `workers - len(active)` tasks!",
    partial: {
      concepts: ["Event-Driven DAG Simulator", "Dual Min-Heaps"],
      steps: [
        "Build `children` and `indeg`, push `indeg == 0` into `ready` min-heap.",
        "Fill `active` heap with `(now + durations[t], t)` while `ready and len(active) < workers`.",
        "Pop earliest `(end_t, done)` from `active` (and all tied at `end_t`), set `now = end_t`, unlock newly ready tasks, repeat."
      ],
      scaffold: "import heapq\nfrom collections import defaultdict\ndef dag_makespan(durations: dict[str, int], deps: list[tuple[str, str]], workers: int) -> int:\n    kids, indeg = defaultdict(list), {t: 0 for t in durations}\n    for t, pre in set(deps): kids[pre].append(t); indeg[t] += 1\n    ready = [t for t, d in indeg.items() if d == 0]\n    heapq.heapify(ready)\n    active, now = [], 0\n    while ready or active:\n        while ready and len(active) < ___:\n            t = heapq.heappop(ready)\n            heapq.heappush(active, (now + durations[t], t))\n        now = active[0][0]\n        while active and active[0][0] == now:\n            _, done = heapq.heappop(active)\n            for nxt in kids[done]:\n                indeg[nxt] -= 1\n                if indeg[nxt] == 0: heapq.heappush(ready, nxt)\n    return now\n"
    },
    solution: `import heapq
from collections import defaultdict

def dag_makespan(durations: dict[str, int], deps: list[tuple[str, str]], workers: int) -> int:
    kids, indeg = defaultdict(list), {t: 0 for t in durations}
    for t, pre in set(deps):
        kids[pre].append(t)
        indeg[t] += 1
    ready = [t for t, d in indeg.items() if d == 0]
    heapq.heapify(ready)
    active, now = [], 0
    while ready or active:
        while ready and len(active) < workers:
            t = heapq.heappop(ready)
            heapq.heappush(active, (now + durations[t], t))
        now = active[0][0]
        while active and active[0][0] == now:
            _, done = heapq.heappop(active)
            for nxt in kids[done]:
                indeg[nxt] -= 1
                if indeg[nxt] == 0:
                    heapq.heappush(ready, nxt)
    return now`,
    explanation: "Event-driven simulation jumps directly across task completion timestamps instead of ticking 1 second at a time."
  },
  {
    id: "py-de-t-05",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["DAG", "Materialized Views"],
    title: "Incremental Materialized-View Refresh Order After Source Updates",
    prompt: "Given `deps: dict[str, list[str]]` mapping each model to its upstream sources (`model -> [upstream]`), and `changed: set[str]` of updated base tables, write `refresh_plan(deps: dict[str, list[str]], changed: set[str]) -> list[str]` returning a valid topological refresh order containing ONLY downstream models affected by `changed` (excluding `changed` base tables themselves, breaking ready ties alphabetically).",
    fnName: "refresh_plan",
    starterCode: "def refresh_plan(deps: dict[str, list[str]], changed: set[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Prunes unaffected subgraphs and keeps topological order", code: "d = {'stg_a':['raw_a'],'stg_b':['raw_b'],'fct':['stg_a','stg_b'],'mart':['fct']}\nassert refresh_plan(d, {'raw_a'}) == ['stg_a', 'fct', 'mart']" }
    ],
    hint: "First find all reachable downstream models starting from `changed` via BFS (`dirty` set), then run alphabetical Kahn's topological sort RESTRICTED to `dirty` models!",
    partial: {
      concepts: ["dbt State-Modified Selection", "Subgraph Kahn's Sort"],
      steps: [
        "Build reverse graph `downstream[up].append(model)`.",
        "BFS from `changed` to collect `dirty` set (excluding `changed`).",
        "Compute `indeg` within `dirty` (ignoring edges from outside `dirty`), run min-heap Kahn's."
      ],
      scaffold: "import heapq\nfrom collections import defaultdict, deque\ndef refresh_plan(deps: dict[str, list[str]], changed: set[str]) -> list[str]:\n    down = defaultdict(list)\n    for m, ups in deps.items():\n        for u in ups: down[u].append(m)\n    dirty, q = set(), deque(changed)\n    while q:\n        u = q.popleft()\n        for v in down[u]:\n            if v not in dirty and v not in changed: dirty.add(v); q.append(v)\n    indeg = {m: sum(1 for u in set(deps[m]) if u in dirty) for m in dirty}\n    h = [m for m, d in indeg.items() if d == 0]\n    heapq.heapify(h)\n    order = []\n    while h:\n        u = heapq.heappop(h); order.append(u)\n        for v in down[u]:\n            if v in indeg:\n                indeg[v] -= 1\n                if indeg[v] == 0: heapq.heappush(h, ___)\n    return order\n"
    },
    solution: `import heapq
from collections import defaultdict, deque

def refresh_plan(deps: dict[str, list[str]], changed: set[str]) -> list[str]:
    down = defaultdict(list)
    for m, ups in deps.items():
        for u in ups:
            down[u].append(m)
    dirty, q = set(), deque(changed)
    while q:
        u = q.popleft()
        for v in down[u]:
            if v not in dirty and v not in changed:
                dirty.add(v)
                q.append(v)
    indeg = {m: sum(1 for u in set(deps[m]) if u in dirty) for m in dirty}
    h = [m for m, d in indeg.items() if d == 0]
    heapq.heapify(h)
    order = []
    while h:
        u = heapq.heappop(h)
        order.append(u)
        for v in down[u]:
            if v in indeg:
                indeg[v] -= 1
                if indeg[v] == 0:
                    heapq.heappush(h, v)
    return order`,
    explanation: "Notice `fct` depends on `stg_b` (clean) and `stg_a` (dirty) — restricting in-degrees to `dirty` models runs `fct` immediately after `stg_a` without skipping or blocking on `stg_b`."
  },
  {
    id: "py-de-t-06",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Stream Join", "Two Pointers"],
    title: "Bounded Time-Window Stream-to-Stream Join",
    prompt: "Write `window_stream_join(left: list[tuple[str, int, str]], right: list[tuple[str, int, str]], max_diff: int) -> list[tuple[str, int, str, int, str]]` given `(key, ts, val)` streams. Join pairs sharing `key` where `abs(l_ts - r_ts) <= max_diff`, returning `(key, l_ts, l_val, r_ts, r_val)` sorted lexicographically.",
    fnName: "window_stream_join",
    starterCode: "def window_stream_join(left: list[tuple[str, int, str]], right: list[tuple[str, int, str]], max_diff: int) -> list[tuple[str, int, str, int, str]]:\n    pass\n",
    testCases: [
      { label: "Joins events within symmetric time tolerance", code: "l = [('k1', 10, 'L1'), ('k1', 30, 'L2')]\nr = [('k1', 12, 'R1'), ('k1', 26, 'R2'), ('k2', 10, 'R3')]\nassert window_stream_join(l, r, 5) == [('k1', 10, 'L1', 12, 'R1'), ('k1', 30, 'L2', 26, 'R2')]" }
    ],
    hint: "Group and sort by `key`, then use `bisect_left(r_ts_list, l_ts - max_diff)` to scan only the matching slice `r_ts <= l_ts + max_diff`!",
    partial: {
      concepts: ["Symmetric Window Join", "Bisect Range Scan"],
      steps: [
        "Group `right` by `key` and sort by `ts`.",
        "For each `(k, l_ts, l_val)` in `left`, find lower bound `bisect_left(r_times, l_ts - max_diff)`.",
        "Scan forward while `r_ts <= l_ts + max_diff` emitting matches."
      ],
      scaffold: "import bisect\nfrom collections import defaultdict\ndef window_stream_join(left: list[tuple[str, int, str]], right: list[tuple[str, int, str]], max_diff: int) -> list[tuple[str, int, str, int, str]]:\n    rmap = defaultdict(list)\n    for k, ts, v in right: rmap[k].append((ts, v))\n    ridx = {k: (sorted(ps), [p[0] for p in sorted(ps)]) for k, ps in rmap.items()}\n    out = []\n    for k, lts, lv in left:\n        if k not in ridx: continue\n        pairs, times = ridx[k]\n        j = bisect.bisect_left(times, lts - max_diff)\n        while j < len(pairs) and pairs[j][0] <= lts + ___:\n            out.append((k, lts, lv, pairs[j][0], pairs[j][1])); j += 1\n    return sorted(out)\n"
    },
    solution: `import bisect
from collections import defaultdict

def window_stream_join(left: list[tuple[str, int, str]], right: list[tuple[str, int, str]], max_diff: int) -> list[tuple[str, int, str, int, str]]:
    rmap = defaultdict(list)
    for k, ts, v in right:
        rmap[k].append((ts, v))
    ridx = {}
    for k, ps in rmap.items():
        ps.sort()
        ridx[k] = (ps, [p[0] for p in ps])
    out = []
    for k, lts, lv in left:
        if k not in ridx:
            continue
        pairs, times = ridx[k]
        j = bisect.bisect_left(times, lts - max_diff)
        while j < len(pairs) and pairs[j][0] <= lts + max_diff:
            out.append((k, lts, lv, pairs[j][0], pairs[j][1]))
            j += 1
    return sorted(out)`,
    explanation: "Indexed interval joining simulates Flink/Kafka Streams interval joins (`|t1 - t2| <= W`) cleanly without quadratic comparisons."
  },
  {
    id: "py-de-t-07",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Sweep-Line", "Capacity"],
    title: "Peak Concurrent Pipeline Memory Consumption (Sweep-Line)",
    prompt: "Write `peak_memory_gb(jobs: list[tuple[int, int, int]]) -> tuple[int, int]` given `(start_sec, end_sec, mem_gb)` half-open `[start, end)` jobs. Return `(max_mem_gb, earliest_peak_ts)`. If `jobs` is empty, return `(0, 0)`.",
    fnName: "peak_memory_gb",
    starterCode: "def peak_memory_gb(jobs: list[tuple[int, int, int]]) -> tuple[int, int]:\n    pass\n",
    testCases: [
      { label: "Handles simultaneous starts and frees at boundary", code: "j = [(0, 10, 8), (5, 15, 16), (10, 20, 12)]\nassert peak_memory_gb(j) == (28, 10)" },
      { label: "Empty", code: "assert peak_memory_gb([]) == (0, 0)" }
    ],
    hint: "Wait: at `ts = 10` in `(0,10,8), (5,15,16), (10,20,12)`, job 1 (`-8`) ends BEFORE job 3 (`+12`) starts -> `16 + 12 = 28`! Aggregate net delta per timestamp `delta_map[ts] += ...` and scan sorted timestamps!",
    partial: {
      concepts: ["Sweep-Line Net Deltas", "Half-Open Intervals"],
      steps: [
        "Build `deltas = defaultdict(int)` adding `+mem` at `start` and `-mem` at `end`.",
        "Walk `sorted(deltas.items())`, updating `cur += d`.",
        "Track `if cur > best_mem: best_mem, best_ts = cur, ts`."
      ],
      scaffold: "from collections import defaultdict\ndef peak_memory_gb(jobs: list[tuple[int, int, int]]) -> tuple[int, int]:\n    if not jobs: return (0, 0)\n    deltas = defaultdict(int)\n    for s, e, m in jobs: deltas[s] += m; deltas[e] -= m\n    cur, best_m, best_t = 0, -1, 0\n    for ts, d in sorted(deltas.items()):\n        cur += d\n        if cur > best_m: best_m, best_t = cur, ___\n    return (best_m, best_t)\n"
    },
    solution: `from collections import defaultdict

def peak_memory_gb(jobs: list[tuple[int, int, int]]) -> tuple[int, int]:
    if not jobs:
        return (0, 0)
    deltas = defaultdict(int)
    for s, e, m in jobs:
        deltas[s] += m
        deltas[e] -= m
    cur, best_m, best_t = 0, -1, 0
    for ts, d in sorted(deltas.items()):
        cur += d
        if cur > best_m:
            best_m, best_t = cur, ts
    return (best_m, best_t)`,
    explanation: "Collapsing events by timestamp naturally resolves simultaneous job finishes and starts before checking peak memory."
  },
  {
    id: "py-de-t-08",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Huffman / Greedy", "Compaction"],
    title: "Minimum I/O Cost Binary File Merge (Optimal Compaction Tree)",
    prompt: "To compact sorted Parquet files of sizes `sizes: list[int]`, merging any two files `a` and `b` writes `a + b` bytes of I/O and yields one file of size `a + b`. Write `min_merge_io(sizes: list[int]) -> int` returning the minimum total I/O bytes needed to merge all files into 1 (return `0` if `len(sizes) <= 1`).",
    fnName: "min_merge_io",
    starterCode: "def min_merge_io(sizes: list[int]) -> int:\n    pass\n",
    testCases: [
      { label: "Optimal Huffman merge cost", code: "assert min_merge_io([10, 20, 30, 40]) == 190\nassert min_merge_io([50]) == 0\nassert min_merge_io([]) == 0" }
    ],
    hint: "Always merge the TWO smallest remaining files (`heapq.heappop` twice, add `cost = a + b`, `heapq.heappush(cost)`)!",
    partial: {
      concepts: ["Optimal Merge Pattern (Huffman)", "Min-Heap"],
      steps: [
        "Heapify a copy of `sizes`.",
        "While `len(h) > 1`: pop smallest `a` and `b`, add `a + b` to `total`, push `a + b` back.",
        "Return `total`."
      ],
      scaffold: "import heapq\ndef min_merge_io(sizes: list[int]) -> int:\n    if len(sizes) <= 1: return 0\n    h = list(sizes)\n    heapq.heapify(h)\n    tot = 0\n    while len(h) > 1:\n        s = heapq.heappop(h) + heapq.heappop(h)\n        tot += s\n        heapq.heappush(h, ___)\n    return tot\n"
    },
    solution: `import heapq

def min_merge_io(sizes: list[int]) -> int:
    if len(sizes) <= 1:
        return 0
    h = list(sizes)
    heapq.heapify(h)
    tot = 0
    while len(h) > 1:
        s = heapq.heappop(h) + heapq.heappop(h)
        tot += s
        heapq.heappush(h, s)
    return tot`,
    explanation: "Notice greedy merging smallest-first beats naive sequential merging (`10+20=30, 30+30=60, 60+40=100 -> 190` vs `[10, 40, 50]` cases where `[10,20,30,40]` happens to tie 190 while `[5,5,20,20]` gives `10+30+50=90` vs `10+30+50` or `[1,2,100]` gives `3+103=106` vs `101+103=204`)."
  },
  {
    id: "py-de-t-09",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Schema Registry", "Compatibility"],
    title: "Avro-Style Schema Compatibility Checker (BACKWARD / FORWARD / FULL)",
    prompt: "Represent a table schema as `dict[str, dict]` mapping column name -> `{'type': 'int'|'str'|'float', 'default': bool}` (`default=True` means optional/has default). Write `check_compat(old: dict, new: dict, mode: str) -> bool`: type changes are NEVER allowed; under `'BACKWARD'` (new reader reads old data): any ADDED column must have `'default': True` (removing old columns is ok!); under `'FORWARD'` (old reader reads new data): any REMOVED column must have `'default': True` (adding new columns is ok!); under `'FULL'`: BOTH rules must hold!",
    fnName: "check_compat",
    starterCode: "def check_compat(old: dict, new: dict, mode: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Checks BACKWARD, FORWARD, and FULL rules", code: "o = {'id':{'type':'int','default':False},'old_opt':{'type':'str','default':True}}\nn = {'id':{'type':'int','default':False},'new_opt':{'type':'str','default':True}}\nassert check_compat(o, n, 'FULL') is True\nassert check_compat(o, {'id':{'type':'int','default':False},'req':{'type':'str','default':False}}, 'BACKWARD') is False\nassert check_compat(o, {'id':{'type':'int','default':False},'req':{'type':'str','default':False}}, 'FORWARD') is True" }
    ],
    hint: "Check type mismatch across `old.keys() & new.keys()` first; then check `'default'` on `new - old` for `BACKWARD`/`FULL` and on `old - new` for `FORWARD`/`FULL`.",
    partial: {
      concepts: ["Confluent Schema Registry Rules", "Compatibility Modes"],
      steps: [
        "Reject if any shared column changed `'type'`.",
        "If `mode in ('BACKWARD', 'FULL')`, ensure all `new - old` columns have `default == True`.",
        "If `mode in ('FORWARD', 'FULL')`, ensure all `old - new` columns have `default == True`."
      ],
      scaffold: "def check_compat(old: dict, new: dict, mode: str) -> bool:\n    for k in old.keys() & new.keys():\n        if old[k]['type'] != new[k]['type']: return False\n    if mode in ('BACKWARD', 'FULL') and any(not new[k].get('default') for k in new.keys() - old.keys()):\n        return False\n    if mode in ('FORWARD', 'FULL') and any(not old[k].get('default') for k in ___):\n        return False\n    return True\n"
    },
    solution: `def check_compat(old: dict, new: dict, mode: str) -> bool:
    for k in old.keys() & new.keys():
        if old[k]['type'] != new[k]['type']:
            return False
    if mode in ('BACKWARD', 'FULL') and any(not new[k].get('default') for k in new.keys() - old.keys()):
        return False
    if mode in ('FORWARD', 'FULL') and any(not old[k].get('default') for k in old.keys() - new.keys()):
        return False
    return True`,
    explanation: "Confluent Schema Registry prevents broken Kafka consumer deserialization by enforcing explicit BACKWARD/FORWARD/FULL compatibility gates."
  },
  {
    id: "py-de-t-10",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Streaming", "Windows"],
    title: "Tumbling Window Emitter With Watermark Trigger & Late Side-Output",
    prompt: "Write `window_emit(events: list[tuple[int, float]], win_size: int, watermark_lag: int) -> dict`. Stream events `(event_ts, val)` sequentially. Track `hwm = max(hwm, event_ts)` and `wm = hwm - watermark_lag`. If `event_ts` belongs to a window `[w, w + win_size)` whose `w + win_size <= wm` (already closed!), route `(event_ts, val)` to `'late'`. Otherwise add `val` to window `w = (event_ts // win_size) * win_size`, and emit any open windows with `w + win_size <= wm` (in sorted `w` order) into `'emitted'` as `[(w, round(sum, 2))]`. Flush remaining open windows at end-of-stream into `'emitted'` too!",
    fnName: "window_emit",
    starterCode: "def window_emit(events: list[tuple[int, float]], win_size: int, watermark_lag: int) -> dict:\n    pass\n",
    testCases: [
      { label: "Emits closed windows and routes late records", code: "evs = [(2, 10), (8, 5), (16, 20), (4, 99), (25, 3)]\nres = window_emit(evs, 10, 5)\nassert res == {'emitted': [(0, 15.0), (10, 20.0), (20, 3.0)], 'late': [(4, 99)]}" }
    ],
    hint: "Update `hwm` and `wm` on each incoming event: first check if `w + win_size <= wm` BEFORE adding (Wait: look at `(16, 20)`! `16 -> hwm=16, wm=11`: window `[0, 10)` closes (`10 <= 11`), while `(16, 20)` is in window `[10, 20)` (`20 > 11`) so it opens `[10, 20)`! Then `(4, 99)` falls in `[0, 10)` where `10 <= 11`, so `(4, 99)` goes to `'late'`!).",
    partial: {
      concepts: ["Flink Event-Time Trigger", "Late Side Output"],
      steps: [
        "Update `hwm = max(hwm, ts)` and `wm = hwm - watermark_lag`.",
        "Compute `w = (ts // win_size) * win_size`; if `w + win_size <= wm`, append `(ts, val)` to `late`; else `open_wins[w] += val`.",
        "Emit any keys in `open_wins` with `k + win_size <= wm`, and flush remainder at EOF."
      ],
      scaffold: "from collections import defaultdict\ndef window_emit(events: list[tuple[int, float]], win_size: int, watermark_lag: int) -> dict:\n    hwm, open_w, emitted, late = None, defaultdict(float), [], []\n    for ts, val in events:\n        hwm = ts if hwm is None else max(hwm, ts)\n        wm = hwm - watermark_lag\n        w = (ts // win_size) * win_size\n        if w + win_size <= wm:\n            late.append((ts, val))\n        else:\n            open_w[w] += val\n        for k in sorted(list(open_w)):\n            if k + win_size <= ___:\n                emitted.append((k, round(open_w.pop(k), 2)))\n    for k in sorted(open_w):\n        emitted.append((k, round(open_w[k], 2)))\n    return {'emitted': emitted, 'late': late}\n"
    },
    solution: `from collections import defaultdict

def window_emit(events: list[tuple[int, float]], win_size: int, watermark_lag: int) -> dict:
    hwm, open_w, emitted, late = None, defaultdict(float), [], []
    for ts, val in events:
        hwm = ts if hwm is None else max(hwm, ts)
        wm = hwm - watermark_lag
        w = (ts // win_size) * win_size
        if w + win_size <= wm:
            late.append((ts, val))
        else:
            open_w[w] += val
        for k in sorted(list(open_w)):
            if k + win_size <= wm:
                emitted.append((k, round(open_w.pop(k), 2)))
    for k in sorted(open_w):
        emitted.append((k, round(open_w[k], 2)))
    return {'emitted': emitted, 'late': late}`,
    explanation: "This captures the core Flink/Spark Structured Streaming `withWatermark` + window-trigger + allowed-lateness side-output lifecycle."
  },
  {
    id: "py-de-t-11",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["CDC", "Patch Merge"],
    title: "Replay Out-of-Order Partial CDC Column Patches",
    prompt: "CDC events `[{'pk': 1, 'lsn': 2, 'op': 'U', 'fields': {'tier': 'pro'}}, ...]` arrive out of order. Sort by `lsn` ASC per `pk`: `'I'` creates row with `fields`, `'U'` merges `fields` into existing row (ignoring `'U'` if row is currently deleted/non-existent!), `'D'` deletes the row. Return `{pk: final_dict}` for currently alive rows.",
    fnName: "replay_partial_cdc",
    starterCode: "def replay_partial_cdc(events: list[dict]) -> dict[int, dict]:\n    pass\n",
    testCases: [
      { label: "Applies partial column updates ignoring zombie updates", code: "evs = [{'pk':1,'lsn':2,'op':'U','fields':{'tier':'pro'}},{'pk':1,'lsn':1,'op':'I','fields':{'name':'Ada','tier':'free'}},{'pk':2,'lsn':1,'op':'I','fields':{'a':1}},{'pk':2,'lsn':2,'op':'D','fields':{}},{'pk':2,'lsn':3,'op':'U','fields':{'a':9}}]\nassert replay_partial_cdc(evs) == {1: {'name': 'Ada', 'tier': 'pro'}}" }
    ],
    hint: "Sort by `e['lsn']` ASC; keep `state = {}` and only apply `'U'` (`state[pk].update(e['fields'])`) when `pk in state`!",
    partial: {
      concepts: ["Stateful WAL Replay", "Partial Field Merge"],
      steps: [
        "Sort events by `e['lsn']` ascending.",
        "On `'I'`: set `state[pk] = dict(e['fields'])`.",
        "On `'U'`: if `pk in state`, `state[pk].update(e['fields'])`. On `'D'`: `state.pop(pk, None)`."
      ],
      scaffold: "def replay_partial_cdc(events: list[dict]) -> dict[int, dict]:\n    state = {}\n    for e in sorted(events, key=lambda x: x['lsn']):\n        pk, op = e['pk'], e['op']\n        if op == 'I': state[pk] = dict(e['fields'])\n        elif op == 'U' and pk in ___: state[pk].update(e['fields'])\n        elif op == 'D': state.pop(pk, None)\n    return state\n"
    },
    solution: `def replay_partial_cdc(events: list[dict]) -> dict[int, dict]:
    state = {}
    for e in sorted(events, key=lambda x: x['lsn']):
        pk, op = e['pk'], e['op']
        if op == 'I':
            state[pk] = dict(e['fields'])
        elif op == 'U' and pk in state:
            state[pk].update(e['fields'])
        elif op == 'D':
            state.pop(pk, None)
    return state`,
    explanation: "Checking `pk in state` prevents partial binlog updates from creating corrupt half-populated ghost rows after deletes."
  },
  {
    id: "py-de-t-12",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Sampling", "Streaming"],
    title: "Vitter's Algorithm R Reservoir Sampling",
    prompt: "Write `reservoir_sample(stream, k: int, seed: int = 0) -> list` that consumes an arbitrary iterator `stream` in ONE pass using O(`k`) memory (`rng = random.Random(seed)`): put the first `k` items into `res`, and for 0-based index `i >= k`, pick `j = rng.randint(0, i)` and replace `res[j] = item` if `j < k`.",
    fnName: "reservoir_sample",
    starterCode: "def reservoir_sample(stream, k: int, seed: int = 0) -> list:\n    pass\n",
    testCases: [
      { label: "Deterministic uniform sample of size k from iterator", code: "s1 = reservoir_sample(iter(range(1000)), 5, seed=42)\ns2 = reservoir_sample(iter(range(1000)), 5, seed=42)\nassert s1 == s2 and len(s1) == 5 and len(set(s1)) == 5\nassert reservoir_sample(iter([1, 2]), 5, seed=1) == [1, 2]" }
    ],
    hint: "Iterate `for i, item in enumerate(stream)`: fill `res` while `i < k`, else draw `j = rng.randint(0, i)` and replace if `j < k`.",
    partial: {
      concepts: ["Reservoir Sampling O(N) / O(K)", "Single-Pass Stream"],
      steps: [
        "Guard `k <= 0` -> `[]`.",
        "Initialize `rng = random.Random(seed)` and `res = []`.",
        "For `i < k` append; else `j = rng.randint(0, i)` and if `j < k`, set `res[j] = item`."
      ],
      scaffold: "import random\ndef reservoir_sample(stream, k: int, seed: int = 0) -> list:\n    if k <= 0: return []\n    rng, res = random.Random(seed), []\n    for i, item in enumerate(stream):\n        if i < k: res.append(item)\n        else:\n            j = rng.randint(0, ___)\n            if j < k: res[j] = item\n    return res\n"
    },
    solution: `import random

def reservoir_sample(stream, k: int, seed: int = 0) -> list:
    if k <= 0:
        return []
    rng, res = random.Random(seed), []
    for i, item in enumerate(stream):
        if i < k:
            res.append(item)
        else:
            j = rng.randint(0, i)
            if j < k:
                res[j] = item
    return res`,
    explanation: "Each stream element has exact probability `k / N` of surviving in the reservoir without knowing `N` in advance."
  },
  {
    id: "py-de-t-13",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Probabilistic", "Bloom Filter"],
    title: "Implement Probabilistic Bloom Filter With K Hash Functions",
    prompt: "Implement `BloomFilter(size_bits: int, num_hashes: int)` with `.add(key: str)` and `.might_contain(key: str) -> bool`. Compute `k` bit positions using double-hashing `h1, h2` from `hashlib.sha256(key.encode()).digest()`: `h1 = int.from_bytes(d[:8], 'big')`, `h2 = int.from_bytes(d[8:16], 'big') | 1`, position `i = (h1 + i * h2) % size_bits`.",
    fnName: "BloomFilter",
    starterCode: "class BloomFilter:\n    def __init__(self, size_bits: int, num_hashes: int):\n        pass\n\n    def add(self, key: str) -> None:\n        pass\n\n    def might_contain(self, key: str) -> bool:\n        pass\n",
    testCases: [
      { label: "Zero false negatives and handles unseen keys", code: "bf = BloomFilter(256, 3)\nfor i in range(20): bf.add(f'k:{i}')\nassert all(bf.might_contain(f'k:{i}') for i in range(20))\nassert bf.might_contain('definitely-not-added-xyz') is False" }
    ],
    hint: "Use a `bytearray(size_bits)` (or integer bitmask `self.bits |= 1 << pos`!) and helper `_positions(key)` yielding `(h1 + i * h2) % self.m`.",
    partial: {
      concepts: ["Double-Hashing Bloom Filter", "Zero False Negatives"],
      steps: [
        "Store `self.bits = bytearray(size_bits)`.",
        "Derive `h1, h2` from SHA-256 digest slices.",
        "Set bits to `1` on `add`, return `all(self.bits[p] for p in _pos(key))` on `might_contain`."
      ],
      scaffold: "import hashlib\nclass BloomFilter:\n    def __init__(self, size_bits: int, num_hashes: int):\n        self.m, self.k = size_bits, num_hashes\n        self.bits = bytearray(size_bits)\n    def _pos(self, key: str):\n        d = hashlib.sha256(key.encode('utf-8')).digest()\n        h1 = int.from_bytes(d[:8], 'big')\n        h2 = int.from_bytes(d[8:16], 'big') | 1\n        return [(h1 + i * h2) % self.m for i in range(self.k)]\n    def add(self, key: str) -> None:\n        for p in self._pos(key): self.bits[p] = 1\n    def might_contain(self, key: str) -> bool:\n        return all(self.bits[p] == ___ for p in self._pos(key))\n"
    },
    solution: `import hashlib

class BloomFilter:
    def __init__(self, size_bits: int, num_hashes: int):
        self.m, self.k = size_bits, num_hashes
        self.bits = bytearray(size_bits)

    def _pos(self, key: str):
        d = hashlib.sha256(key.encode('utf-8')).digest()
        h1 = int.from_bytes(d[:8], 'big')
        h2 = int.from_bytes(d[8:16], 'big') | 1
        return [(h1 + i * h2) % self.m for i in range(self.k)]

    def add(self, key: str) -> None:
        for p in self._pos(key):
            self.bits[p] = 1

    def might_contain(self, key: str) -> bool:
        return all(self.bits[p] == 1 for p in self._pos(key))`,
    explanation: "Lakehouses (Delta/Iceberg/RocksDB) attach compact Bloom filters to Parquet files to skip disk reads on point-lookup queries."
  },
  {
    id: "py-de-t-14",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Sliding Window", "Streaks"],
    title: "Longest Active Streak Allowing K Grace Gap Days",
    prompt: "Write `longest_streak_with_grace(active_days: list[int], grace_days: int) -> int` given unique sorted integer day numbers `active_days` (e.g. `[1, 2, 4, 5, 8]`). You may bridge at most `grace_days` missing gap days inside a contiguous span. Return the maximum number of active days contained in any valid span requiring `<= grace_days` gap fills.",
    fnName: "longest_streak_with_grace",
    starterCode: "def longest_streak_with_grace(active_days: list[int], grace_days: int) -> int:\n    pass\n",
    testCases: [
      { label: "Bridges up to grace_days missing days", code: "assert longest_streak_with_grace([1, 2, 4, 5, 9], 1) == 4\nassert longest_streak_with_grace([1, 5, 10], 2) == 1\nassert longest_streak_with_grace([], 2) == 0" }
    ],
    hint: "In a `[l..r]` window on sorted unique `active_days`, the number of missing days strictly inside `[days[l] .. days[r]]` is `(days[r] - days[l] + 1) - (r - l + 1)`. Shrink `l` while missing > `grace_days` and maximize `r - l + 1`!",
    partial: {
      concepts: ["Two-Pointer Window", "Gap Counting"],
      steps: [
        "Initialize `l = 0, best = 0`.",
        "For `r` from `0` to `len(days) - 1`: while `(days[r] - days[l] + 1) - (r - l + 1) > grace_days`, increment `l`.",
        "Update `best = max(best, r - l + 1)`."
      ],
      scaffold: "def longest_streak_with_grace(active_days: list[int], grace_days: int) -> int:\n    l, best = 0, 0\n    for r in range(len(active_days)):\n        while (active_days[r] - active_days[l] + 1) - (r - l + 1) > ___:\n            l += 1\n        best = max(best, r - l + 1)\n    return best\n"
    },
    solution: `def longest_streak_with_grace(active_days: list[int], grace_days: int) -> int:
    l, best = 0, 0
    for r in range(len(active_days)):
        while (active_days[r] - active_days[l] + 1) - (r - l + 1) > grace_days:
            l += 1
        best = max(best, r - l + 1)
    return best`,
    explanation: "Sliding two pointers finds the longest active user streak forgiving up to `k` missed days in O(N) time."
  },
  {
    id: "py-de-t-15",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Streaming", "Heavy Hitters"],
    title: "Misra-Gries Majority / Heavy Hitters (> N / K Frequency)",
    prompt: "Write `heavy_hitters(stream: list[str], k: int) -> list[str]` finding ALL elements appearing strictly more than `len(stream) // k` times (`> N / k`), returning them sorted alphabetically. Use Misra-Gries O(k) space candidates + verification pass!",
    fnName: "heavy_hitters",
    starterCode: "def heavy_hitters(stream: list[str], k: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Finds all > N/k elements", code: "assert heavy_hitters(['a','b','a','c','a','b','b','d'], 3) == ['a', 'b']\nassert heavy_hitters([], 3) == []" }
    ],
    hint: "Maintain at most `k - 1` candidate counters; when a new item arrives and `len(cands) == k - 1`, decrement EVERY candidate by 1 and prune zeroes! Then do a second verification pass counting true frequencies of surviving candidates.",
    partial: {
      concepts: ["Misra-Gries Heavy Hitters", "Boyer-Moore Generalized"],
      steps: [
        "Pass 1: keep dict `cands` of size `< k`; increment if present or room left, else decrement all and remove `0`s.",
        "Pass 2: count exact occurrences only for keys in `cands`.",
        "Return sorted keys with `count > len(stream) // k`."
      ],
      scaffold: "def heavy_hitters(stream: list[str], k: int) -> list[str]:\n    if not stream or k < 2: return sorted(set(stream)) if k == 1 and stream else []\n    cands = {}\n    for x in stream:\n        if x in cands: cands[x] += 1\n        elif len(cands) < k - 1: cands[x] = 1\n        else:\n            for y in list(cands):\n                cands[y] -= 1\n                if cands[y] == 0: del cands[y]\n    actual = {c: 0 for c in cands}\n    for x in stream:\n        if x in actual: actual[x] += 1\n    return sorted(c for c, cnt in actual.items() if cnt > len(stream) // ___)\n"
    },
    solution: `def heavy_hitters(stream: list[str], k: int) -> list[str]:
    if not stream:
        return []
    cands = {}
    for x in stream:
        if x in cands:
            cands[x] += 1
        elif len(cands) < k - 1:
            cands[x] = 1
        else:
            for y in list(cands):
                cands[y] -= 1
                if cands[y] == 0:
                    del cands[y]
    actual = {c: 0 for c in cands}
    for x in stream:
        if x in actual:
            actual[x] += 1
    return sorted(c for c, cnt in actual.items() if cnt > len(stream) // k)`,
    explanation: "Misra-Gries guarantees zero false negatives for skewed partition keys (`> N/k`) using only O(k) memory."
  },
  {
    id: "py-de-t-16",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Lineage", "Column Graph"],
    title: "Column-Level Data Lineage Impact Propagation",
    prompt: "Given column lineage edges `edges = [('raw.orders.amt', 'stg.orders.amt'), ('stg.orders.amt', 'fct.rev.gross'), ...]` and source PII/breaking columns `changed_cols: set[str]`, write `column_impact(edges: list[tuple[str, str]], changed_cols: set[str]) -> dict[str, list[str]]` returning `{table_name: sorted_impacted_column_names}` for ALL downstream tables impacted (excluding `changed_cols` themselves unless reachable again, wait: exclude `changed_cols`, return impacted downstream `'table.col'` grouped by `table = col_ref.rsplit('.', 1)[0]` and `col = col_ref.rsplit('.', 1)[1]`).",
    fnName: "column_impact",
    starterCode: "def column_impact(edges: list[tuple[str, str]], changed_cols: set[str]) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Propagates column-level lineage across schemas", code: "e = [('raw.u.email','stg.u.email'),('stg.u.email','dim.u.contact'),('dim.u.id','mart.kpi.uid')]\nassert column_impact(e, {'raw.u.email'}) == {'dim.u': ['contact'], 'stg.u': ['email']}" }
    ],
    hint: "BFS from `changed_cols` over `adj[src].append(dst)`, collect visited downstream nodes (excluding initial `changed_cols`), and group by `rsplit('.', 1)`.",
    partial: {
      concepts: ["Column-Level Lineage BFS", "rsplit('.', 1)"],
      steps: [
        "Build `adj` mapping source column -> list of downstream columns.",
        "BFS from `changed_cols` tracking `impacted` (excluding original seeds unless cycled).",
        "Group `tbl, col = node.rsplit('.', 1)` into sorted lists."
      ],
      scaffold: "from collections import defaultdict, deque\ndef column_impact(edges: list[tuple[str, str]], changed_cols: set[str]) -> dict[str, list[str]]:\n    adj = defaultdict(list)\n    for u, v in edges: adj[u].append(v)\n    seen, q = set(), deque(changed_cols)\n    while q:\n        u = q.popleft()\n        for v in adj[u]:\n            if v not in seen: seen.add(v); q.append(v)\n    out = defaultdict(list)\n    for ref in seen - changed_cols:\n        tbl, col = ref.rsplit('.', ___)\n        out[tbl].append(col)\n    return {t: sorted(cs) for t, cs in sorted(out.items())}\n"
    },
    solution: `from collections import defaultdict, deque

def column_impact(edges: list[tuple[str, str]], changed_cols: set[str]) -> dict[str, list[str]]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    seen, q = set(), deque(changed_cols)
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                q.append(v)
    out = defaultdict(list)
    for ref in seen - changed_cols:
        tbl, col = ref.rsplit('.', 1)
        out[tbl].append(col)
    return {t: sorted(cs) for t, cs in sorted(out.items())}`,
    explanation: "Fine-grained column lineage alerts downstream BI owners when upstream PII or schema semantics change without flagging unrelated columns."
  },
  {
    id: "py-de-t-17",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Funnels", "State Machine"],
    title: "Multi-Step Timed Funnel Conversion Counter",
    prompt: "Write `count_timed_funnel(events: list[tuple[int, str, int]], steps: list[str], max_span_sec: int) -> int` given `(user_id, event_name, ts)` (possibly unsorted!). Count how many distinct `user_id`s completed ALL `steps` in strict chronological order (`t0 < t1 < ... < tk-1`) such that the total funnel span `tk-1 - t0 <= max_span_sec`.",
    fnName: "count_timed_funnel",
    starterCode: "def count_timed_funnel(events: list[tuple[int, str, int]], steps: list[str], max_span_sec: int) -> int:\n    pass\n",
    testCases: [
      { label: "Handles out-of-order noise and strict time window", code: "evs = [(1,'view',10),(1,'cart',20),(1,'buy',35),(2,'view',10),(2,'cart',15),(2,'buy',50),(3,'view',100),(3,'cart',110),(3,'view',115),(3,'buy',120)]\nassert count_timed_funnel(evs, ['view','cart','buy'], 30) == 2" }
    ],
    hint: "Watch user 3: `view(100) -> cart(110) -> view(115) -> buy(120)`! For each user sorted by `ts`, track `dp[step_idx]` = MOST RECENT `ts` at which step 0 started for the chain reaching `step_idx`! At `step 0`, `dp[0] = ts`; at `step i > 0`, if `dp[i - 1]` exists and `ts > prev_step_ts`, propagate `dp[i] = max(dp[i], dp[i - 1])` (keep LATEST start timestamp so total span `ts - start_ts` is MINIMIZED!!).",
    partial: {
      concepts: ["DP Funnel Start Propagation", "Time-Bounded Sequence"],
      steps: [
        "Group `(ts, event)` per `user_id` and sort by `ts`.",
        "Maintain `start_at[i]` = latest start timestamp of a prefix completing `steps[0..i]` ending before current `ts`.",
        "On hitting `steps[-1]` at `ts`, check `ts - start_at[-2] <= max_span_sec`."
      ],
      scaffold: "from collections import defaultdict\ndef count_timed_funnel(events: list[tuple[int, str, int]], steps: list[str], max_span_sec: int) -> int:\n    by_u = defaultdict(list)\n    for u, ev, ts in events: by_u[u].append((ts, ev))\n    idx_map = {s: i for i, s in enumerate(steps)}\n    converted = 0\n    for u, evs in by_u.items():\n        evs.sort()\n        last_ts = [-1] * len(steps)\n        start_ts = [-1] * len(steps)\n        for ts, ev in evs:\n            if ev not in idx_map: continue\n            i = idx_map[ev]\n            if i == 0:\n                last_ts[0] = ts; start_ts[0] = ts\n            elif last_ts[i - 1] != -1 and ts > last_ts[i - 1]:\n                last_ts[i] = ts; start_ts[i] = start_ts[i - 1]\n                if i == len(steps) - 1 and ts - start_ts[i] <= ___:\n                    converted += 1; break\n    return converted\n"
    },
    solution: `from collections import defaultdict

def count_timed_funnel(events: list[tuple[int, str, int]], steps: list[str], max_span_sec: int) -> int:
    if not steps:
        return 0
    by_u = defaultdict(list)
    for u, ev, ts in events:
        by_u[u].append((ts, ev))
    idx_map = {s: i for i, s in enumerate(steps)}
    converted = 0
    for evs in by_u.values():
        evs.sort()
        last_ts = [-1] * len(steps)
        start_ts = [-1] * len(steps)
        for ts, ev in evs:
            if ev not in idx_map:
                continue
            i = idx_map[ev]
            if i == 0:
                last_ts[0] = ts
                start_ts[0] = ts
                if len(steps) == 1:
                    converted += 1
                    break
            elif last_ts[i - 1] != -1 and ts > last_ts[i - 1]:
                last_ts[i] = ts
                start_ts[i] = start_ts[i - 1]
                if i == len(steps) - 1 and ts - start_ts[i] <= max_span_sec:
                    converted += 1
                    break
    return converted`,
    explanation: "Propagating the latest valid step-0 timestamp minimizes elapsed funnel duration in O(N log N) time even when earlier steps repeat."
  },
  {
    id: "py-de-t-18",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["DAG", "Failure Propagation"],
    title: "Propagate Failure & Upstream-Failed Skips Across Pipeline DAG",
    prompt: "Given `tasks: list[str]`, `deps: list[tuple[str, str]]` (`(task, upstream)`), and `failed: set[str]` of tasks that directly crashed, write `dag_outcome(tasks: list[str], deps: list[tuple[str, str]], failed: set[str]) -> dict[str, str]` classifying EVERY task as `'FAILED'` (in `failed`), `'UPSTREAM_FAILED'` (not in `failed`, yet has at least one upstream in `FAILED` or `UPSTREAM_FAILED`), or `'SUCCESS'`.",
    fnName: "dag_outcome",
    starterCode: "def dag_outcome(tasks: list[str], deps: list[tuple[str, str]], failed: set[str]) -> dict[str, str]:\n    pass\n",
    testCases: [
      { label: "Marks direct failures, transitive skips, and unaffected successes", code: "t = ['A','B','C','D','E']\nd = [('B','A'),('C','B'),('D','E')]\nassert dag_outcome(t, d, {'A'}) == {'A':'FAILED','B':'UPSTREAM_FAILED','C':'UPSTREAM_FAILED','D':'SUCCESS','E':'SUCCESS'}" }
    ],
    hint: "BFS downstream from `failed` to mark every reachable downstream task (not in `failed`) as `'UPSTREAM_FAILED'`, and all remaining tasks as `'SUCCESS'`!",
    partial: {
      concepts: ["Airflow TriggerRule Propagation", "BFS"],
      steps: [
        "Build `downstream[up].append(task)`.",
        "Run BFS starting from `failed` to find all reachable tasks.",
        "Assign `'FAILED'`, `'UPSTREAM_FAILED'`, or `'SUCCESS'` per task."
      ],
      scaffold: "from collections import defaultdict, deque\ndef dag_outcome(tasks: list[str], deps: list[tuple[str, str]], failed: set[str]) -> dict[str, str]:\n    down = defaultdict(list)\n    for t, up in deps: down[up].append(t)\n    blocked, q = set(), deque(failed)\n    while q:\n        u = q.popleft()\n        for v in down[u]:\n            if v not in failed and v not in blocked:\n                blocked.add(v); q.append(v)\n    return {t: ('FAILED' if t in failed else ('UPSTREAM_FAILED' if t in ___ else 'SUCCESS')) for t in tasks}\n"
    },
    solution: `from collections import defaultdict, deque

def dag_outcome(tasks: list[str], deps: list[tuple[str, str]], failed: set[str]) -> dict[str, str]:
    down = defaultdict(list)
    for t, up in deps:
        down[up].append(t)
    blocked, q = set(), deque(failed)
    while q:
        u = q.popleft()
        for v in down[u]:
            if v not in failed and v not in blocked:
                blocked.add(v)
                q.append(v)
    return {
        t: ('FAILED' if t in failed else ('UPSTREAM_FAILED' if t in blocked else 'SUCCESS'))
        for t in tasks
    }`,
    explanation: "Accurately distinguishing root `'FAILED'` tasks from cascaded `'UPSTREAM_FAILED'` tasks speeds up Airflow backfill triage."
  },
  {
    id: "py-de-t-19",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Hashing", "Consistent Rebalance"],
    title: "Minimize Data Movement When Adding Warehouse Shards",
    prompt: "Write `rebalance_partitions(keys: list[str], old_shards: list[str], new_shards: list[str]) -> dict` using Rendezvous (Highest Random Weight) Hashing! For any shard list `S`, a key maps to `max(S, key=lambda s: hashlib.sha256(f'{s}:{key}'.encode()).hexdigest())`. Return `{'moved_count': int, 'moved_pct': float, 'assignments': {key: new_shard}}` (`moved_pct` rounded to 2 decimals).",
    fnName: "rebalance_partitions",
    starterCode: "def rebalance_partitions(keys: list[str], old_shards: list[str], new_shards: list[str]) -> dict:\n    pass\n",
    testCases: [
      { label: "Rendezvous hashing moves only ~1/N keys on shard addition", code: "keys = [f'k{i}' for i in range(100)]\nres = rebalance_partitions(keys, ['s0','s1','s2'], ['s0','s1','s2','s3'])\nassert 10 <= res['moved_count'] <= 40\nassert res['moved_pct'] == round(100.0 * res['moved_count'] / 100, 2)" }
    ],
    hint: "Define `pick(key, shards)` using `max(shards, key=lambda s: sha256(...).hexdigest())`, then compare `pick(k, old_shards) != pick(k, new_shards)`!",
    partial: {
      concepts: ["Rendezvous (HRW) Hashing", "Minimal Key Migration"],
      steps: [
        "Implement HRW `pick(k, shards)` picking shard with highest SHA-256 hex score.",
        "Assign every key on both `old_shards` and `new_shards`.",
        "Count keys whose owner changed."
      ],
      scaffold: "import hashlib\ndef rebalance_partitions(keys: list[str], old_shards: list[str], new_shards: list[str]) -> dict:\n    def pick(k, shards):\n        return max(shards, key=lambda s: hashlib.sha256(f'{s}:{k}'.encode()).hexdigest())\n    moved, assign = 0, {}\n    for k in keys:\n        o, n = pick(k, old_shards), pick(k, new_shards)\n        if o != ___: moved += 1\n        assign[k] = n\n    pct = round(100.0 * moved / len(keys), 2) if keys else 0.0\n    return {'moved_count': moved, 'moved_pct': pct, 'assignments': assign}\n"
    },
    solution: `import hashlib

def rebalance_partitions(keys: list[str], old_shards: list[str], new_shards: list[str]) -> dict:
    def pick(k, shards):
        return max(shards, key=lambda s: hashlib.sha256(f"{s}:{k}".encode()).hexdigest())
    moved, assign = 0, {}
    for k in keys:
        o, n = pick(k, old_shards), pick(k, new_shards)
        if o != n:
            moved += 1
        assign[k] = n
    pct = round(100.0 * moved / len(keys), 2) if keys else 0.0
    return {'moved_count': moved, 'moved_pct': pct, 'assignments': assign}`,
    explanation: "Rendezvous hashing achieves optimal `1 / (K + 1)` key migration without managing ring virtual-node metadata."
  },
  {
    id: "py-de-t-20",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Compression", "Trie"],
    title: "Prefix-Trie Path Compression Ratio for S3 Keys",
    prompt: "Build a Trie over `s3_keys: list[str]` split by `'/'` (`key.split('/')`). Write `count_trie_segments(s3_keys: list[str]) -> dict` returning `{'raw_segments': int, 'trie_nodes': int, 'savings_pct': float}` where `raw_segments` = total path segments across all keys, `trie_nodes` = unique prefix nodes created (excluding empty root), and `savings_pct` = `round(100.0 * (raw - nodes) / raw, 2)` (`0.0` if empty).",
    fnName: "count_trie_segments",
    starterCode: "def count_trie_segments(s3_keys: list[str]) -> dict:\n    pass\n",
    testCases: [
      { label: "Counts shared directory prefix compression", code: "keys = ['lake/events/dt=2026-03-01/a.pq', 'lake/events/dt=2026-03-01/b.pq', 'lake/events/dt=2026-03-02/a.pq']\nassert count_trie_segments(keys) == {'raw_segments': 12, 'trie_nodes': 7, 'savings_pct': 41.67}" }
    ],
    hint: "Insert each `key.split('/')` into nested dict `root = {}`, counting a new node whenever a segment isn't already in `cur`!",
    partial: {
      concepts: ["Prefix Trie", "S3 Key Deduplication"],
      steps: [
        "Initialize `root = {}`, `raw = 0`, `nodes = 0`.",
        "For each path segment: increment `raw`; if segment not in `cur`, set `cur[seg] = {}` and increment `nodes`.",
        "Compute `savings_pct`."
      ],
      scaffold: "def count_trie_segments(s3_keys: list[str]) -> dict:\n    root, raw, nodes = {}, 0, 0\n    for k in s3_keys:\n        cur = root\n        for seg in k.split('/'):\n            raw += 1\n            if seg not in cur:\n                cur[seg] = {}; nodes += ___\n            cur = cur[seg]\n    sav = round(100.0 * (raw - nodes) / raw, 2) if raw else 0.0\n    return {'raw_segments': raw, 'trie_nodes': nodes, 'savings_pct': sav}\n"
    },
    solution: `def count_trie_segments(s3_keys: list[str]) -> dict:
    root, raw, nodes = {}, 0, 0
    for k in s3_keys:
        if not k:
            continue
        cur = root
        for seg in k.split('/'):
            raw += 1
            if seg not in cur:
                cur[seg] = {}
                nodes += 1
            cur = cur[seg]
    sav = round(100.0 * (raw - nodes) / raw, 2) if raw else 0.0
    return {'raw_segments': raw, 'trie_nodes': nodes, 'savings_pct': sav}`,
    explanation: "Prefix tries dramatically cut catalog memory footprint when indexing millions of deeply nested object keys."
  },
  {
    id: "py-de-t-21",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["SQL Engine", "Window Functions"],
    title: "Implement SQL Window Frame Aggregator (ROWS BETWEEN)",
    prompt: "Write `eval_window_sum(rows: list[dict], part_col: str, order_col: str, val_col: str, preceding: int, following: int) -> list[dict]` sorting rows stably by `(part_col, order_col)` and adding `'win_sum'` = sum of `val_col` over `ROWS BETWEEN preceding PRECEDING AND following FOLLOWING` within each partition (`preceding` or `following` >= 0).",
    fnName: "eval_window_sum",
    starterCode: "def eval_window_sum(rows: list[dict], part_col: str, order_col: str, val_col: str, preceding: int, following: int) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Computes partitioned sliding frame sums", code: "r = [{'d':'A','t':1,'v':10},{'d':'A','t':2,'v':20},{'d':'A','t':3,'v':30},{'d':'B','t':1,'v':5}]\nres = eval_window_sum(r, 'd', 't', 'v', 1, 1)\nassert [x['win_sum'] for x in res] == [30, 60, 50, 5]" }
    ],
    hint: "Group rows by `part_col`, sort each partition by `order_col`, build a prefix sum array `pref` of length `m + 1`, and compute any window `[lo, hi]` in O(1) via `pref[hi + 1] - pref[lo]`!",
    partial: {
      concepts: ["Prefix Sums O(N)", "SQL Window Semantics"],
      steps: [
        "Group rows by `part_col` and sort groups by `part_col` key.",
        "Within each sorted partition, compute prefix sums `pref`.",
        "For index `i`: `lo = max(0, i - preceding)`, `hi = min(m - 1, i + following)`, `win_sum = pref[hi + 1] - pref[lo]`."
      ],
      scaffold: "from collections import defaultdict\ndef eval_window_sum(rows: list[dict], part_col: str, order_col: str, val_col: str, preceding: int, following: int) -> list[dict]:\n    parts = defaultdict(list)\n    for r in rows: parts[r[part_col]].append(r)\n    out = []\n    for p in sorted(parts):\n        grp = sorted(parts[p], key=lambda x: x[order_col])\n        pref = [0]\n        for r in grp: pref.append(pref[-1] + r[val_col])\n        m = len(grp)\n        for i, r in enumerate(grp):\n            lo, hi = max(0, i - preceding), min(m - 1, i + ___)\n            out.append({**r, 'win_sum': pref[hi + 1] - pref[lo]})\n    return out\n"
    },
    solution: `from collections import defaultdict

def eval_window_sum(rows: list[dict], part_col: str, order_col: str, val_col: str, preceding: int, following: int) -> list[dict]:
    parts = defaultdict(list)
    for r in rows:
        parts[r[part_col]].append(r)
    out = []
    for p in sorted(parts):
        grp = sorted(parts[p], key=lambda x: x[order_col])
        pref = [0]
        for r in grp:
            pref.append(pref[-1] + r[val_col])
        m = len(grp)
        for i, r in enumerate(grp):
            lo, hi = max(0, i - preceding), min(m - 1, i + following)
            out.append({**r, 'win_sum': pref[hi + 1] - pref[lo]})
    return out`,
    explanation: "Prefix sums evaluate arbitrary `ROWS BETWEEN A PRECEDING AND B FOLLOWING` SQL window frames in O(N) regardless of frame width."
  },
  {
    id: "py-de-t-22",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Query Planner", "Joins"],
    title: "Greedy Star-Schema Join Ordering Estimator",
    prompt: "Given table cardinalities `sizes: dict[str, int]` and equijoin pairs `edges: list[tuple[str, str]]` forming a connected join graph, simulate a simple greedy join-order planner: start with the smallest table (`min` by `(sizes[t], t)`), and at each step pick the adjacent unjoined table with the smallest `sizes[t]` (`min` by `(sizes[t], t)`). Return the ordered list of table names.",
    fnName: "greedy_join_order",
    starterCode: "def greedy_join_order(sizes: dict[str, int], edges: list[tuple[str, str]]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Expands smallest connected dimensions first", code: "sz = {'fact':1000000,'dim_a':50,'dim_b':200,'dim_c':10}\nedges = [('fact','dim_a'),('fact','dim_b'),('dim_b','dim_c')]\nassert greedy_join_order(sz, edges) == ['dim_c', 'dim_b', 'fact', 'dim_a']" }
    ],
    hint: "Use Prim's-style expansion with a min-heap `(sizes[tbl], tbl)` of frontier neighbors adjacent to already-joined tables!",
    partial: {
      concepts: ["Prim-Style Join Frontier", "Min-Heap"],
      steps: [
        "Build undirected adjacency `adj` from `edges`.",
        "Start at `root = min(sizes, key=lambda t: (sizes[t], t))`.",
        "Maintain min-heap `frontier` of unjoined neighbor tables; pop smallest not yet in `joined` and push its unjoined neighbors."
      ],
      scaffold: "import heapq\nfrom collections import defaultdict\ndef greedy_join_order(sizes: dict[str, int], edges: list[tuple[str, str]]) -> list[str]:\n    if not sizes: return []\n    adj = defaultdict(set)\n    for a, b in edges: adj[a].add(b); adj[b].add(a)\n    start = min(sizes, key=lambda t: (sizes[t], t))\n    joined, order, h = set(), [], [(sizes[start], start)]\n    while h:\n        _, t = heapq.heappop(h)\n        if t in joined: continue\n        joined.add(t); order.append(t)\n        for nb in adj[t]:\n            if nb not in joined: heapq.heappush(h, (sizes[___], nb))\n    return order\n"
    },
    solution: `import heapq
from collections import defaultdict

def greedy_join_order(sizes: dict[str, int], edges: list[tuple[str, str]]) -> list[str]:
    if not sizes:
        return []
    adj = defaultdict(set)
    for a, b in edges:
        adj[a].add(b)
        adj[b].add(a)
    start = min(sizes, key=lambda t: (sizes[t], t))
    joined, order, h = set(), [], [(sizes[start], start)]
    while h:
        _, t = heapq.heappop(h)
        if t in joined:
            continue
        joined.add(t)
        order.append(t)
        for nb in adj[t]:
            if nb not in joined:
                heapq.heappush(h, (sizes[nb], nb))
    return order`,
    explanation: "Expanding connected joins via smallest-table frontier avoids accidental Cartesian cross-products while minimizing intermediate hash-table memory."
  },
  {
    id: "py-de-t-23",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "LeetCode",
    tags: ["Intervals", "Sweep-Line"],
    title: "Weighted Interval Scheduling for Single-Cluster Batch Jobs",
    prompt: "A dedicated ETL cluster runs at most 1 job at a time. Given `jobs: list[tuple[int, int, int]]` as `(start, end, profit)` (half-open `[start, end)`), write `max_batch_profit(jobs: list[tuple[int, int, int]]) -> int` returning the maximum achievable total profit from non-overlapping jobs!",
    fnName: "max_batch_profit",
    starterCode: "def max_batch_profit(jobs: list[tuple[int, int, int]]) -> int:\n    pass\n",
    testCases: [
      { label: "Dynamic programming weighted job scheduling", code: "assert max_batch_profit([(1,3,50),(2,5,20),(4,6,70),(6,8,60)]) == 180\nassert max_batch_profit([(1,4,100),(2,3,40),(3,5,70)]) == 110\nassert max_batch_profit([]) == 0" }
    ],
    hint: "Sort jobs by `end` time! Maintain `dp[i]` = max profit using first `i` jobs, and find the latest non-overlapping job (`end <= cur_start`) using `bisect_right(ends, start) - 1`!",
    partial: {
      concepts: ["DP + Binary Search O(N log N)", "Weighted Interval Scheduling"],
      steps: [
        "Sort `jobs` by `(end, start)` and extract `ends = [j[1] for j in jobs]`.",
        "Initialize `dp = [0] * (n + 1)`.",
        "At job `i`, find `prev = bisect_right(ends, start, 0, i)` (count of compatible prior jobs) and set `dp[i+1] = max(dp[i], profit + dp[prev])`."
      ],
      scaffold: "import bisect\ndef max_batch_profit(jobs: list[tuple[int, int, int]]) -> int:\n    if not jobs: return 0\n    jobs = sorted(jobs, key=lambda x: x[1])\n    ends = [j[1] for j in jobs]\n    dp = [0] * (len(jobs) + 1)\n    for i, (s, e, p) in enumerate(jobs):\n        prev = bisect.bisect_right(ends, s, 0, i)\n        dp[i + 1] = max(dp[i], p + dp[___])\n    return dp[-1]\n"
    },
    solution: `import bisect

def max_batch_profit(jobs: list[tuple[int, int, int]]) -> int:
    if not jobs:
        return 0
    jobs = sorted(jobs, key=lambda x: x[1])
    ends = [j[1] for j in jobs]
    dp = [0] * (len(jobs) + 1)
    for i, (s, e, p) in enumerate(jobs):
        prev = bisect.bisect_right(ends, s, 0, i)
        dp[i + 1] = max(dp[i], p + dp[prev])
    return dp[-1]`,
    explanation: "`bisect_right(ends, s)` finds exact count of jobs ending `<= s`, making weighted batch scheduling O(N log N)."
  },
  {
    id: "py-de-t-24",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Compression", "Encoding"],
    title: "Delta-of-Delta & ZigZag Integer Encoding for Time-Series",
    prompt: "Prometheus TSDB / Parquet `DELTA_BINARY_PACKED` encodes monotonic timestamps using Delta-of-Delta (`d[0] = ts[0]`, `d[1] = ts[1] - ts[0]`, `d[i] = (ts[i] - ts[i-1]) - (ts[i-1] - ts[i-2])`), then ZigZag maps signed integers to unsigned (`(n << 1) ^ (n >> 63)` in fixed width, or in arbitrary-precision Python: `2 * n if n >= 0 else -2 * n - 1`). Write `dod_encode(ts: list[int]) -> list[int]` and `dod_decode(encoded: list[int]) -> list[int]`.",
    fnName: "dod_encode",
    starterCode: "def dod_encode(ts: list[int]) -> list[int]:\n    pass\n\ndef dod_decode(encoded: list[int]) -> list[int]:\n    pass\n",
    testCases: [
      { label: "Encodes regular intervals to zeroes and round-trips", code: "t = [1000, 1060, 1120, 1185, 1245]\nenc = dod_encode(t)\nassert enc == [2000, 120, 0, 10, 9]\nassert dod_decode(enc) == t\nassert dod_encode([]) == [] and dod_decode([]) == []" }
    ],
    hint: "ZigZag inverse is `(u >> 1) ^ -(u & 1)` (e.g. `10 -> 5`, `9 -> -5`)! Reconstruct `prev_delta` step-by-step on decode.",
    partial: {
      concepts: ["Gorilla / Parquet Delta-of-Delta", "ZigZag Encoding"],
      steps: [
        "Encode helpers: `zz(n) = 2*n if n >= 0 else -2*n - 1`; `unzz(u) = (u >> 1) ^ -(u & 1)`.",
        "Compute `ts[0]`, `ts[1]-ts[0]`, and `dod = (ts[i]-ts[i-1]) - (ts[i-1]-ts[i-2])`.",
        "Reverse delta-of-delta cleanly on decode."
      ],
      scaffold: "def _zz(n: int) -> int: return 2 * n if n >= 0 else -2 * n - 1\ndef _unzz(u: int) -> int: return (u >> 1) ^ -(u & 1)\ndef dod_encode(ts: list[int]) -> list[int]:\n    if not ts: return []\n    raw = [ts[0]]\n    if len(ts) >= 2: raw.append(ts[1] - ts[0])\n    for i in range(2, len(ts)): raw.append((ts[i] - ts[i-1]) - (ts[i-1] - ___))\n    return [_zz(x) for x in raw]\ndef dod_decode(encoded: list[int]) -> list[int]:\n    if not encoded: return []\n    raw = [_unzz(u) for u in encoded]\n    out = [raw[0]]\n    if len(raw) >= 2: out.append(out[0] + raw[1])\n    for i in range(2, len(raw)):\n        prev_d = out[-1] - out[-2]\n        out.append(out[-1] + prev_d + raw[i])\n    return out\n"
    },
    solution: `def _zz(n: int) -> int:
    return 2 * n if n >= 0 else -2 * n - 1

def _unzz(u: int) -> int:
    return (u >> 1) ^ -(u & 1)

def dod_encode(ts: list[int]) -> list[int]:
    if not ts:
        return []
    raw = [ts[0]]
    if len(ts) >= 2:
        raw.append(ts[1] - ts[0])
    for i in range(2, len(ts)):
        raw.append((ts[i] - ts[i - 1]) - (ts[i - 1] - ts[i - 2]))
    return [_zz(x) for x in raw]

def dod_decode(encoded: list[int]) -> list[int]:
    if not encoded:
        return []
    raw = [_unzz(u) for u in encoded]
    out = [raw[0]]
    if len(raw) >= 2:
        out.append(out[0] + raw[1])
    for i in range(2, len(raw)):
        prev_d = out[-1] - out[-2]
        out.append(out[-1] + prev_d + raw[i])
    return out`,
    explanation: "Facebook Gorilla / Prometheus / Parquet compress periodic metric timestamps down to ~1 bit per sample by encoding delta-of-deltas around zero."
  },
  {
    id: "py-de-t-25",
    lang: "python",
    track: "de",
    diff: "tough",
    style: "DataLemur",
    tags: ["Graph", "Topological"],
    title: "Compute Data Freshness SLA Propagation (Min-Slack Critical Path)",
    prompt: "Pipeline tables form a DAG `edges = [('raw', 'stg'), ('stg', 'mart')]` (`u -> v` means `v` depends on `u`), each task taking `dur[t]` minutes. A final table `'mart'` has a deadline `D` minutes from midnight. Write `latest_start_times(dur: dict[str, int], edges: list[tuple[str, str]], target: str, deadline: int) -> dict[str, int]` returning the LATEST start time for every upstream ancestor of `target` (plus `target` itself) so `target` finishes `<= deadline` (`latest_finish[target] = deadline`, `latest_start[u] = latest_finish[u] - dur[u]`, and `latest_finish[u] = min(latest_start[v] for downstream v in ancestor subgraph)`).",
    fnName: "latest_start_times",
    starterCode: "def latest_start_times(dur: dict[str, int], edges: list[tuple[str, str]], target: str, deadline: int) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Backward CPM pass computes latest start times", code: "dur = {'raw':10,'stg1':20,'stg2':5,'mart':15}\nedges = [('raw','stg1'),('raw','stg2'),('stg1','mart'),('stg2','mart')]\nassert latest_start_times(dur, edges, 'mart', 50) == {'mart':35,'stg1':15,'stg2':30,'raw':5}" }
    ],
    hint: "1) BFS backward from `target` to collect relevant ancestors `rel`. 2) Run topological sort on `rel` (or memoized recursion `lf(u)` returning `deadline` if `u == target` else `min(lf(v) - dur[v] for v in kids[u] & rel)`!).",
    partial: {
      concepts: ["Backward Critical-Path Pass", "Memoized DAG Recursion"],
      steps: [
        "Build reverse graph `parents[v].append(u)` and BFS from `target` to find `rel` ancestors.",
        "Build forward `kids[u]` restricted to `rel`.",
        "Memoize `ls(u)`: `deadline - dur[target]` if `u == target`, else `min(ls(v) for v in kids[u]) - dur[u]`."
      ],
      scaffold: "from collections import defaultdict, deque\nfrom functools import lru_cache\ndef latest_start_times(dur: dict[str, int], edges: list[tuple[str, str]], target: str, deadline: int) -> dict[str, int]:\n    par, kids = defaultdict(list), defaultdict(list)\n    for u, v in edges: par[v].append(u); kids[u].append(v)\n    rel, q = {target}, deque([target])\n    while q:\n        v = q.popleft()\n        for u in par[v]:\n            if u not in rel: rel.add(u); q.append(u)\n    @lru_cache(maxsize=None)\n    def ls(u):\n        if u == target: return deadline - dur[u]\n        return min(ls(v) for v in kids[u] if v in rel) - dur[___]\n    return {t: ls(t) for t in rel}\n"
    },
    solution: `from collections import defaultdict, deque
from functools import lru_cache

def latest_start_times(dur: dict[str, int], edges: list[tuple[str, str]], target: str, deadline: int) -> dict[str, int]:
    par, kids = defaultdict(list), defaultdict(list)
    for u, v in edges:
        par[v].append(u)
        kids[u].append(v)
    rel, q = {target}, deque([target])
    while q:
        v = q.popleft()
        for u in par[v]:
            if u not in rel:
                rel.add(u)
                q.append(u)
    @lru_cache(maxsize=None)
    def ls(u):
        if u == target:
            return deadline - dur[u]
        return min(ls(v) for v in kids[u] if v in rel) - dur[u]
    return {t: ls(t) for t in rel}`,
    explanation: "Backward critical-path passes calculate exact upstream SLA deadlines (`raw` must finish by minute 15 -> latest start minute 5) so data observability tools alert on time."
  }
];
