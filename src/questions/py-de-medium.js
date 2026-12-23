module.exports = [
  {
    id: "py-de-m-01",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["JSON", "Recursion"],
    title: "Deep Flatten Nested JSON Payload Into Dot-Notation Dict",
    prompt: "Write `flatten_json(obj: dict, sep: str = '.') -> dict` that recursively flattens nested dicts using `sep`, and flattens lists using 0-based string indices (`'items.0.sku'`). Empty nested dicts/lists should be omitted.",
    fnName: "flatten_json",
    starterCode: "def flatten_json(obj: dict, sep: str = '.') -> dict:\n    pass\n",
    testCases: [
      { label: "Nested dicts and lists", code: "src = {'id': 1, 'user': {'name': 'Ada', 'roles': ['eng', 'ml']}, 'meta': {}}\nassert flatten_json(src) == {'id': 1, 'user.name': 'Ada', 'user.roles.0': 'eng', 'user.roles.1': 'ml'}" },
      { label: "Custom separator", code: "assert flatten_json({'a': {'b': 2}}, '_') == {'a_b': 2}" }
    ],
    hint: "Use a recursive helper `_walk(val, prefix)` handling `dict`, `list`, and scalar leaf values.",
    partial: {
      concepts: ["Recursive Tree Walk", "JSON Flattening"],
      steps: [
        "Define recursive `_walk(node, prefix, out)`.",
        "If `isinstance(node, dict)`: recurse on `k, v` with `f'{prefix}{sep}{k}' if prefix else k`.",
        "If `isinstance(node, list)`: recurse on `enumerate(node)`; else store `out[prefix] = node`."
      ],
      scaffold: "def flatten_json(obj: dict, sep: str = '.') -> dict:\n    out = {}\n    def walk(node, prefix):\n        if isinstance(node, dict):\n            for k, v in node.items(): walk(v, f'{prefix}{sep}{k}' if prefix else str(k))\n        elif isinstance(node, list):\n            for i, v in enumerate(node): walk(v, ___)\n        else:\n            out[prefix] = node\n    walk(obj, '')\n    return out\n"
    },
    solution: `def flatten_json(obj: dict, sep: str = '.') -> dict:
    out = {}
    def walk(node, prefix):
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, f"{prefix}{sep}{k}" if prefix else str(k))
        elif isinstance(node, list):
            for i, v in enumerate(node):
                walk(v, f"{prefix}{sep}{i}" if prefix else str(i))
        else:
            out[prefix] = node
    walk(obj, '')
    return out`,
    explanation: "Recursive key-path flattening converts arbitrarily deep REST/Kafka JSON events into flat schema columns."
  },
  {
    id: "py-de-m-02",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["CDC", "Compaction"],
    title: "Compact CDC Event Stream Into Final Active State",
    prompt: "Write `compact_cdc(events: list[dict]) -> dict[int, dict]` given events `[{'pk': 1, 'op': 'I'|'U'|'D', 'ts': int, 'seq': int, 'data': dict|None}]`. Process events sorted by `(ts, seq)` ascending per `pk`: `'I'`/`'U'` sets/overwrites `data`, `'D'` deletes the key. Return `{pk: data}` for surviving keys.",
    fnName: "compact_cdc",
    starterCode: "def compact_cdc(events: list[dict]) -> dict[int, dict]:\n    pass\n",
    testCases: [
      { label: "Handles out-of-order upserts, deletes, and recreations", code: "evs = [{'pk':1,'op':'D','ts':20,'seq':1,'data':None},{'pk':1,'op':'I','ts':10,'seq':1,'data':{'v':1}},{'pk':2,'op':'I','ts':10,'seq':1,'data':{'v':1}},{'pk':2,'op':'U','ts':10,'seq':2,'data':{'v':2}}]\nassert compact_cdc(evs) == {2: {'v': 2}}" }
    ],
    hint: "Sort all events by `(e['ts'], e['seq'])` first, then replay state into a `state = {}` dict using `pop(pk, None)` on `'D'`.",
    partial: {
      concepts: ["Deterministic Event Replay", "Sort by (ts, seq)"],
      steps: [
        "Sort events by `(e['ts'], e['seq'])`.",
        "If `op in ('I', 'U')`, set `state[pk] = e['data']`.",
        "If `op == 'D'`, remove `pk` via `state.pop(pk, None)`."
      ],
      scaffold: "def compact_cdc(events: list[dict]) -> dict[int, dict]:\n    state = {}\n    for e in sorted(events, key=lambda x: (x['ts'], x[___])):\n        if e['op'] in ('I', 'U'): state[e['pk']] = e['data']\n        elif e['op'] == 'D': state.pop(e['pk'], ___)\n    return state\n"
    },
    solution: `def compact_cdc(events: list[dict]) -> dict[int, dict]:
    state = {}
    for e in sorted(events, key=lambda x: (x['ts'], x['seq'])):
        if e['op'] in ('I', 'U'):
            state[e['pk']] = e['data']
        elif e['op'] == 'D':
            state.pop(e['pk'], None)
    return state`,
    explanation: "Sorting by `(ts, seq)` handles out-of-order Debezium/WAL delivery deterministically."
  },
  {
    id: "py-de-m-03",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Sessions", "Time Series"],
    title: "Sessionize User Event Streams by 30-Min Gap",
    prompt: "Write `sessionize(events: list[tuple[str, int]], timeout: int = 1800) -> dict[str, list[list[int]]]` given unsorted `(user_id, epoch_sec)` events. Group into sorted lists of timestamps per `user_id` where a gap `> timeout` starts a new session.",
    fnName: "sessionize",
    starterCode: "def sessionize(events: list[tuple[str, int]], timeout: int = 1800) -> dict[str, list[list[int]]]:\n    pass\n",
    testCases: [
      { label: "Splits sessions across timeout boundary", code: "evs = [('u1', 100), ('u1', 1900), ('u1', 3701), ('u2', 500)]\nassert sessionize(evs, 1800) == {'u1': [[100, 1900], [3701]], 'u2': [[500]]}" }
    ],
    hint: "Group timestamps per `user_id`, sort each user's timestamps, and start a new inner list whenever `ts - sessions[-1][-1] > timeout`.",
    partial: {
      concepts: ["Event Sessionization", "defaultdict(list)"],
      steps: [
        "Collect timestamps per user in `by_user`.",
        "Sort each user's timestamps.",
        "Append to `cur[-1]` if `ts - cur[-1][-1] <= timeout`, else start `[ts]`."
      ],
      scaffold: "from collections import defaultdict\ndef sessionize(events: list[tuple[str, int]], timeout: int = 1800) -> dict[str, list[list[int]]]:\n    by_u = defaultdict(list)\n    for u, ts in events: by_u[u].append(ts)\n    res = {}\n    for u, times in by_u.items():\n        sess = []\n        for ts in sorted(times):\n            if not sess or ts - sess[-1][-1] > ___: sess.append([ts])\n            else: sess[-1].append(ts)\n        res[u] = sess\n    return res\n"
    },
    solution: `from collections import defaultdict

def sessionize(events: list[tuple[str, int]], timeout: int = 1800) -> dict[str, list[list[int]]]:
    by_u = defaultdict(list)
    for u, ts in events:
        by_u[u].append(ts)
    res = {}
    for u, times in by_u.items():
        sess = []
        for ts in sorted(times):
            if not sess or ts - sess[-1][-1] > timeout:
                sess.append([ts])
            else:
                sess[-1].append(ts)
        res[u] = sess
    return res`,
    explanation: "Notice `1900 - 100 = 1800` stays in the first session (`<= timeout`), whereas `3701 - 1900 = 1801` opens a new session."
  },
  {
    id: "py-de-m-04",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Intervals", "Scheduling"],
    title: "Merge Overlapping Partition Availability Windows",
    prompt: "Write `merge_windows(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]` that merges overlapping OR touching (`s <= prev_end`) `[start, end]` intervals and returns sorted disjoint intervals.",
    fnName: "merge_windows",
    starterCode: "def merge_windows(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:\n    pass\n",
    testCases: [
      { label: "Merges overlaps and touching bounds", code: "assert merge_windows([(5, 10), (1, 3), (3, 6), (12, 15)]) == [(1, 10), (12, 15)]" },
      { label: "Empty", code: "assert merge_windows([]) == []" }
    ],
    hint: "Sort intervals by `(start, end)`, then merge `cur_s <= last_e` via `(last_s, max(last_e, cur_e))`.",
    partial: {
      concepts: ["Interval Sorting & Sweep"],
      steps: [
        "Return `[]` if empty.",
        "Sort by `(start, end)`.",
        "Compare `s <= out[-1][1]` to extend `out[-1]` with `max(out[-1][1], e)`."
      ],
      scaffold: "def merge_windows(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:\n    if not intervals: return []\n    out = []\n    for s, e in sorted(intervals):\n        if not out or s > out[-1][1]: out.append((s, e))\n        else: out[-1] = (out[-1][0], max(out[-1][1], ___))\n    return out\n"
    },
    solution: `def merge_windows(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    out = []
    for s, e in sorted(intervals):
        if not out or s > out[-1][1]:
            out.append((s, e))
        else:
            out[-1] = (out[-1][0], max(out[-1][1], e))
    return out`,
    explanation: "Coalescing overlapping backfill intervals avoids scanning the same data lake partitions redundantly."
  },
  {
    id: "py-de-m-05",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Schema Evolution", "Diff"],
    title: "Detect Breaking vs Safe Schema Evolution Changes",
    prompt: "Write `diff_schemas(old_schema: dict[str, str], new_schema: dict[str, str]) -> dict` returning `{'added': sorted_keys, 'removed': sorted_keys, 'type_changed': sorted_keys, 'is_breaking': bool}`. A change is breaking iff any column was removed OR changed type.",
    fnName: "diff_schemas",
    starterCode: "def diff_schemas(old_schema: dict[str, str], new_schema: dict[str, str]) -> dict:\n    pass\n",
    testCases: [
      { label: "Detects additive vs breaking changes", code: "old = {'id':'int','email':'str','age':'int'}\nnew = {'id':'int','email':'str','age':'str','tier':'str'}\nassert diff_schemas(old, new) == {'added':['tier'],'removed':[],'type_changed':['age'],'is_breaking':True}\nassert diff_schemas({'id':'int'}, {'id':'int','x':'str'})['is_breaking'] is False" }
    ],
    hint: "Compute set differences `new_keys - old_keys`, `old_keys - new_keys`, and `k in (old_keys & new_keys)` where `old_schema[k] != new_schema[k]`.",
    partial: {
      concepts: ["Set Operations", "Schema Registry"],
      steps: [
        "Compute `added = sorted(new_schema.keys() - old_schema.keys())`.",
        "Compute `removed = sorted(old_schema.keys() - new_schema.keys())`.",
        "Find `type_changed` across common keys; `is_breaking = bool(removed or type_changed)`."
      ],
      scaffold: "def diff_schemas(old_schema: dict[str, str], new_schema: dict[str, str]) -> dict:\n    added = sorted(new_schema.keys() - old_schema.keys())\n    removed = sorted(old_schema.keys() - new_schema.keys())\n    changed = sorted(k for k in (old_schema.keys() & new_schema.keys()) if old_schema[k] != new_schema[k])\n    return {'added': added, 'removed': removed, 'type_changed': changed, 'is_breaking': bool(___)}\n"
    },
    solution: `def diff_schemas(old_schema: dict[str, str], new_schema: dict[str, str]) -> dict:
    added = sorted(new_schema.keys() - old_schema.keys())
    removed = sorted(old_schema.keys() - new_schema.keys())
    changed = sorted(k for k in (old_schema.keys() & new_schema.keys()) if old_schema[k] != new_schema[k])
    return {'added': added, 'removed': removed, 'type_changed': changed, 'is_breaking': bool(removed or changed)}`,
    explanation: "Backward-compatible schema gates allow nullable column additions while blocking column drops or type mutations."
  },
  {
    id: "py-de-m-06",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["SCD Type 2", "Snapshots"],
    title: "Compute SCD Type 2 Delta Rows Between Two Snapshots",
    prompt: "Write `compute_scd2_delta(old_rows: dict[int, str], new_rows: dict[int, str], dt: str) -> dict` comparing `{pk: tier}` snapshots on `dt`. Return `{'insert': sorted_pks, 'update': sorted_pks, 'expire': sorted_pks}` where `'insert'` = new PKs, `'update'` = existing PKs whose tier changed, and `'expire'` = PKs missing in `new_rows`.",
    fnName: "compute_scd2_delta",
    starterCode: "def compute_scd2_delta(old_rows: dict[int, str], new_rows: dict[int, str], dt: str) -> dict:\n    pass\n",
    testCases: [
      { label: "Classifies inserts, updates, and expirations", code: "old = {1:'free', 2:'pro', 3:'free'}\nnew = {1:'pro', 2:'pro', 4:'enterprise'}\nassert compute_scd2_delta(old, new, '2026-03-01') == {'insert': [4], 'update': [1], 'expire': [3]}" }
    ],
    hint: "Compare key sets `new_rows.keys() - old_rows.keys()`, `old_rows.keys() - new_rows.keys()`, and changed values in `old_rows.keys() & new_rows.keys()`.",
    partial: {
      concepts: ["SCD2 Change Detection", "Set Algebra"],
      steps: [
        "`insert`: keys in `new_rows` not in `old_rows`.",
        "`expire`: keys in `old_rows` not in `new_rows`.",
        "`update`: common keys where `old_rows[k] != new_rows[k]`."
      ],
      scaffold: "def compute_scd2_delta(old_rows: dict[int, str], new_rows: dict[int, str], dt: str) -> dict:\n    return {\n        'insert': sorted(new_rows.keys() - old_rows.keys()),\n        'update': sorted(k for k in (old_rows.keys() & new_rows.keys()) if old_rows[k] != ___),\n        'expire': sorted(old_rows.keys() - new_rows.keys()),\n    }\n"
    },
    solution: `def compute_scd2_delta(old_rows: dict[int, str], new_rows: dict[int, str], dt: str) -> dict:
    return {
        'insert': sorted(new_rows.keys() - old_rows.keys()),
        'update': sorted(k for k in (old_rows.keys() & new_rows.keys()) if old_rows[k] != new_rows[k]),
        'expire': sorted(old_rows.keys() - new_rows.keys()),
    }`,
    explanation: "Separating unchanged rows (`2:'pro'`) from changed/inserted/expired keys prevents unnecessary SCD2 version churn."
  },
  {
    id: "py-de-m-07",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Joins", "Hash Join"],
    title: "Implement In-Memory Inner & Left Hash Join",
    prompt: "Write `hash_join(left: list[dict], right: list[dict], key: str, how: str = 'inner') -> list[dict]` joining two record lists on `key`. Right keys override left keys on collision EXCEPT keep left values when right has no match (`how == 'left'`, filling nothing extra or merging `{**l, **r}`). Return joined records preserving `left` order.",
    fnName: "hash_join",
    starterCode: "def hash_join(left: list[dict], right: list[dict], key: str, how: str = 'inner') -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Inner and left join with 1-to-many right rows", code: "l = [{'id':1,'n':'A'},{'id':2,'n':'B'}]\nr = [{'id':1,'c':'US'},{'id':1,'c':'CA'}]\nassert hash_join(l, r, 'id', 'inner') == [{'id':1,'n':'A','c':'US'},{'id':1,'n':'A','c':'CA'}]\nassert hash_join(l, r, 'id', 'left') == [{'id':1,'n':'A','c':'US'},{'id':1,'n':'A','c':'CA'},{'id':2,'n':'B'}]" }
    ],
    hint: "Build a hash index `idx = defaultdict(list)` on `right` keyed by `r[key]` (handling 1-to-many matches!), then stream `left` once in O(L + R) time!",
    partial: {
      concepts: ["Hash Join O(N + M)", "defaultdict(list)"],
      steps: [
        "Build `idx = defaultdict(list)` mapping `r[key] -> list of right rows`.",
        "For each `row` in `left`, look up `matches = idx.get(row[key], [])`.",
        "Emit `{**row, **m}` for each match, or `{**row}` if `not matches and how == 'left'`."
      ],
      scaffold: "from collections import defaultdict\ndef hash_join(left: list[dict], right: list[dict], key: str, how: str = 'inner') -> list[dict]:\n    idx = defaultdict(list)\n    for r in right: idx[r[key]].append(r)\n    out = []\n    for l in left:\n        matches = idx.get(l[key], [])\n        if matches:\n            for m in matches: out.append({**l, **m})\n        elif how == ___:\n            out.append({**l})\n    return out\n"
    },
    solution: `from collections import defaultdict

def hash_join(left: list[dict], right: list[dict], key: str, how: str = 'inner') -> list[dict]:
    idx = defaultdict(list)
    for r in right:
        idx[r[key]].append(r)
    out = []
    for l in left:
        matches = idx.get(l[key], [])
        if matches:
            for m in matches:
                out.append({**l, **m})
        elif how == 'left':
            out.append({**l})
    return out`,
    explanation: "Building the hash table on `right` avoids O(L * R) nested loops and naturally handles duplicate join keys."
  },
  {
    id: "py-de-m-08",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Statistics", "Percentiles"],
    title: "Compute Nearest-Rank P50, P95, P99 Percentiles",
    prompt: "Write `percentiles(vals: list[float]) -> dict[str, float]` returning `{'p50': ..., 'p95': ..., 'p99': ...}` using nearest-rank index `math.ceil(p * len(sorted_vals)) - 1` (return `{}` if empty).",
    fnName: "percentiles",
    starterCode: "def percentiles(vals: list[float]) -> dict[str, float]:\n    pass\n",
    testCases: [
      { label: "Computes exact nearest-rank percentiles", code: "assert percentiles(list(range(1, 101))) == {'p50': 50, 'p95': 95, 'p99': 99}\nassert percentiles([10, 50, 20]) == {'p50': 20, 'p95': 50, 'p99': 50}\nassert percentiles([]) == {}" }
    ],
    hint: "Sort a copy `s = sorted(vals)` and index `s[max(0, math.ceil(q * len(s)) - 1)]` for `q in (0.50, 0.95, 0.99)`.",
    partial: {
      concepts: ["Nearest-Rank Percentile", "math.ceil()"],
      steps: [
        "Guard empty input returning `{}`.",
        "Sort `s = sorted(vals)`.",
        "Pick `s[math.ceil(q * len(s)) - 1]` for `p50`, `p95`, `p99`."
      ],
      scaffold: "import math\ndef percentiles(vals: list[float]) -> dict[str, float]:\n    if not vals: return {}\n    s = sorted(vals)\n    n = len(s)\n    return {f'p{int(q*100)}': s[math.ceil(q * n) - ___] for q in (0.50, 0.95, 0.99)}\n"
    },
    solution: `import math

def percentiles(vals: list[float]) -> dict[str, float]:
    if not vals:
        return {}
    s = sorted(vals)
    n = len(s)
    return {f"p{int(q * 100)}": s[math.ceil(q * n) - 1] for q in (0.50, 0.95, 0.99)}`,
    explanation: "Nearest-rank indexing avoids interpolation artifacts when reporting discrete byte counts or latency buckets."
  },
  {
    id: "py-de-m-09",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Parquet", "Query Pruning"],
    title: "Parquet Row-Group Min-Max Partition Pruning",
    prompt: "Parquet files store `row_groups = [{'id': 0, 'min_ts': 100, 'max_ts': 200}, ...]`. Write `prune_row_groups(row_groups: list[dict], q_start: int, q_end: int) -> list[int]` returning sorted IDs of row groups that MAY overlap query predicate `[q_start, q_end]` (skip groups strictly outside).",
    fnName: "prune_row_groups",
    starterCode: "def prune_row_groups(row_groups: list[dict], q_start: int, q_end: int) -> list[int]:\n    pass\n",
    testCases: [
      { label: "Skips disjoint row groups", code: "rgs = [{'id':0,'min_ts':10,'max_ts':50},{'id':1,'min_ts':51,'max_ts':100},{'id':2,'min_ts':101,'max_ts':150},{'id':3,'min_ts':40,'max_ts':60}]\nassert prune_row_groups(rgs, 55, 95) == [1, 3]" }
    ],
    hint: "Two closed ranges `[min_ts, max_ts]` and `[q_start, q_end]` overlap iff `max_ts >= q_start and min_ts <= q_end`!",
    partial: {
      concepts: ["Zone-Map Pruning", "Interval Intersection"],
      steps: [
        "Filter groups satisfying `rg['max_ts'] >= q_start and rg['min_ts'] <= q_end`.",
        "Return sorted `[rg['id'] for rg in ...]`."
      ],
      scaffold: "def prune_row_groups(row_groups: list[dict], q_start: int, q_end: int) -> list[int]:\n    return sorted(rg['id'] for rg in row_groups if rg['max_ts'] >= ___ and rg['min_ts'] <= ___)\n"
    },
    solution: `def prune_row_groups(row_groups: list[dict], q_start: int, q_end: int) -> list[int]:
    return sorted(rg['id'] for rg in row_groups if rg['max_ts'] >= q_start and rg['min_ts'] <= q_end)`,
    explanation: "Min-max zone-map statistics let DuckDB/Spark/Snowflake skip reading 90%+ of irrelevant Parquet row groups."
  },
  {
    id: "py-de-m-10",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Heap", "Top-K"],
    title: "Streaming Top-K Heavy Hitters Using Min-Heap",
    prompt: "Write `top_k_pipelines(runs: list[tuple[str, int]], k: int) -> list[str]` given `(pipeline_name, bytes_processed)` (multiple entries per pipeline). Sum total bytes per pipeline, and return the top `k` pipeline names sorted descending by total bytes (ties broken alphabetically ascending).",
    fnName: "top_k_pipelines",
    starterCode: "def top_k_pipelines(runs: list[tuple[str, int]], k: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Aggregates and returns top K", code: "r = [('p2', 50), ('p1', 100), ('p2', 50), ('p3', 200), ('p4', 10)]\nassert top_k_pipelines(r, 3) == ['p3', 'p1', 'p2']" },
      { label: "k=0", code: "assert top_k_pipelines([('a',10)], 0) == []" }
    ],
    hint: "Aggregate sums with `defaultdict(int)` and use `heapq.nsmallest(k, totals.items(), key=lambda x: (-x[1], x[0]))`!",
    partial: {
      concepts: ["heapq.nsmallest()", "Tie-Break Tuple"],
      steps: [
        "Sum `bytes_processed` per `pipeline_name` in `totals`.",
        "Use `heapq.nsmallest(k, totals.items(), key=lambda kv: (-kv[1], kv[0]))`.",
        "Return `[name for name, _ in ...]`."
      ],
      scaffold: "import heapq\nfrom collections import defaultdict\ndef top_k_pipelines(runs: list[tuple[str, int]], k: int) -> list[str]:\n    if k <= 0: return []\n    totals = defaultdict(int)\n    for p, b in runs: totals[p] += b\n    top = heapq.nsmallest(k, totals.items(), key=lambda kv: (___, ___))\n    return [name for name, _ in top]\n"
    },
    solution: `import heapq
from collections import defaultdict

def top_k_pipelines(runs: list[tuple[str, int]], k: int) -> list[str]:
    if k <= 0:
        return []
    totals = defaultdict(int)
    for p, b in runs:
        totals[p] += b
    top = heapq.nsmallest(k, totals.items(), key=lambda kv: (-kv[1], kv[0]))
    return [name for name, _ in top]`,
    explanation: "`heapq.nsmallest` runs in O(N log K) without sorting all N pipelines when K is small."
  },
  {
    id: "py-de-m-11",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Hashing", "Experiments"],
    title: "Deterministic Consistent A/B Bucket Assignment",
    prompt: "Write `assign_bucket(user_id: str, experiment: str, pct_treatment: int) -> str` returning `'treatment'` or `'control'` deterministically using `hashlib.sha256(f'{experiment}:{user_id}'.encode()).hexdigest()`. Take the first 8 hex characters as an integer mod `100`: if `< pct_treatment` return `'treatment'`, else `'control'`.",
    fnName: "assign_bucket",
    starterCode: "def assign_bucket(user_id: str, experiment: str, pct_treatment: int) -> str:\n    pass\n",
    testCases: [
      { label: "Deterministic and bounds safe", code: "b1 = assign_bucket('u123', 'checkout_v2', 50)\nb2 = assign_bucket('u123', 'checkout_v2', 50)\nassert b1 == b2 and b1 in ('treatment', 'control')\nassert assign_bucket('u123', 'exp', 0) == 'control'\nassert assign_bucket('u123', 'exp', 100) == 'treatment'" }
    ],
    hint: "Compute `h = int(hashlib.sha256(f'{experiment}:{user_id}'.encode('utf-8')).hexdigest()[:8], 16) % 100`.",
    partial: {
      concepts: ["SHA-256 Deterministic Bucketing", "Modulo 100"],
      steps: [
        "Hash `f'{experiment}:{user_id}'.encode('utf-8')` with `hashlib.sha256`.",
        "Parse `int(digest[:8], 16) % 100`.",
        "Return `'treatment' if bucket < pct_treatment else 'control'`."
      ],
      scaffold: "import hashlib\ndef assign_bucket(user_id: str, experiment: str, pct_treatment: int) -> str:\n    h = hashlib.sha256(f'{experiment}:{user_id}'.encode('utf-8')).hexdigest()\n    return 'treatment' if (int(h[:8], 16) % 100) < ___ else 'control'\n"
    },
    solution: `import hashlib

def assign_bucket(user_id: str, experiment: str, pct_treatment: int) -> str:
    h = hashlib.sha256(f"{experiment}:{user_id}".encode('utf-8')).hexdigest()
    return 'treatment' if (int(h[:8], 16) % 100) < pct_treatment else 'control'`,
    explanation: "Cryptographic hashing with an experiment salt avoids correlated user bucketing across simultaneous experiments (unlike Python's randomized `hash()`)."
  },
  {
    id: "py-de-m-12",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Watermark", "Streaming"],
    title: "Route Streaming Events Against Watermark Cutoff",
    prompt: "Write `process_watermark(events: list[dict], allowed_lateness: int) -> dict` where each event has `{'id': str, 'event_ts': int}`. Track running `max_ts` seen so far; an event is `'late_dropped'` if `event_ts < max_ts - allowed_lateness`, otherwise `'accepted'` (and updates `max_ts = max(max_ts, event_ts)`). Return `{'accepted': [ids], 'dropped': [ids], 'watermark': int}`.",
    fnName: "process_watermark",
    starterCode: "def process_watermark(events: list[dict], allowed_lateness: int) -> dict:\n    pass\n",
    testCases: [
      { label: "Drops late events past watermark", code: "evs = [{'id':'e1','event_ts':100},{'id':'e2','event_ts':110},{'id':'e3','event_ts':106},{'id':'e4','event_ts':102}]\nassert process_watermark(evs, 5) == {'accepted':['e1','e2','e3'],'dropped':['e4'],'watermark':105}" }
    ],
    hint: "Update `max_ts = max(max_ts, ts)` BEFORE checking? Wait: if `e1=100` (`max=100`), `e2=110` (`max=110`, watermark `105`), `e3=106 >= 105` (accepted), `e4=102 < 105` (dropped)! Compute `watermark = max_ts - allowed_lateness` at the end (or `0` if empty).",
    partial: {
      concepts: ["Stateful Watermark Tracking", "Flink/Spark Streaming"],
      steps: [
        "Initialize `max_ts = None`, `accepted = []`, `dropped = []`.",
        "For each event: if `max_ts is not None and ts < max_ts - allowed_lateness` -> drop; else accept and update `max_ts`.",
        "Return `watermark = (max_ts - allowed_lateness) if max_ts is not None else 0`."
      ],
      scaffold: "def process_watermark(events: list[dict], allowed_lateness: int) -> dict:\n    max_ts, acc, drop = None, [], []\n    for e in events:\n        ts = e['event_ts']\n        if max_ts is not None and ts < max_ts - ___:\n            drop.append(e['id'])\n        else:\n            acc.append(e['id'])\n            max_ts = ts if max_ts is None else max(max_ts, ts)\n    return {'accepted': acc, 'dropped': drop, 'watermark': (max_ts - allowed_lateness) if max_ts is not None else 0}\n"
    },
    solution: `def process_watermark(events: list[dict], allowed_lateness: int) -> dict:
    max_ts, acc, drop = None, [], []
    for e in events:
        ts = e['event_ts']
        if max_ts is not None and ts < max_ts - allowed_lateness:
            drop.append(e['id'])
        else:
            acc.append(e['id'])
            max_ts = ts if max_ts is None else max(max_ts, ts)
    return {
        'accepted': acc,
        'dropped': drop,
        'watermark': (max_ts - allowed_lateness) if max_ts is not None else 0,
    }`,
    explanation: "Event-time watermarks bound state memory in stream processors by discarding records older than `max_event_ts - allowed_lateness`."
  },
  {
    id: "py-de-m-13",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["SQL Parsing", "Lineage"],
    title: "Extract Referenced Source Tables From SQL Queries",
    prompt: "Write `extract_sql_tables(sql: str) -> list[str]` that extracts unique lowercased table identifiers appearing right after `FROM` or `JOIN` (ignoring subqueries starting with `'('`, ignoring SQL comments `--...` and string literals `'...'`). Return sorted list.",
    fnName: "extract_sql_tables",
    starterCode: "def extract_sql_tables(sql: str) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Extracts FROM and JOIN tables ignoring subqueries/comments", code: "q = \"-- FROM fake_tbl\\nSELECT * FROM raw.orders o LEFT JOIN (SELECT 1 FROM dim_a) s ON 1=1 JOIN dim_users u ON o.u = u.id WHERE x = 'FROM str_tbl'\"\nassert extract_sql_tables(q) == ['dim_a', 'dim_users', 'raw.orders']" }
    ],
    hint: "First strip `--[^\\n]*` comments and `'[^']*'` string literals via `re.sub`, then find `\\b(?:FROM|JOIN)\\s+([a-zA-Z_][a-zA-Z0-9_.]*)` (`re.IGNORECASE`)!",
    partial: {
      concepts: ["Regex Sanitization", "SQL Lineage"],
      steps: [
        "Remove `--[^\\n]*` comments and `'[^']*'` literals first.",
        "Find all `re.findall(r'\\b(?:FROM|JOIN)\\s+([a-zA-Z_][a-zA-Z0-9_.]*)', cleaned, re.I)`.",
        "Lowercase, deduplicate, and sort."
      ],
      scaffold: "import re\ndef extract_sql_tables(sql: str) -> list[str]:\n    cleaned = re.sub(r\"--[^\\n]*|'[^']*'\", ' ', sql)\n    tbls = re.findall(r'\\b(?:FROM|JOIN)\\s+([a-zA-Z_][a-zA-Z0-9_.]*)', cleaned, ___)\n    return sorted({t.lower() for t in tbls})\n"
    },
    solution: `import re

def extract_sql_tables(sql: str) -> list[str]:
    cleaned = re.sub(r"--[^\\n]*|'[^']*'", ' ', sql)
    tbls = re.findall(r'\\b(?:FROM|JOIN)\\s+([a-zA-Z_][a-zA-Z0-9_.]*)', cleaned, re.I)
    return sorted({t.lower() for t in tbls})`,
    explanation: "Stripping SQL comments and string literals first eliminates false-positive lineage edges from text constants."
  },
  {
    id: "py-de-m-14",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Backfill", "Dates"],
    title: "Group Missing Backfill Dates Into Contiguous Date Ranges",
    prompt: "Write `backfill_ranges(expected_start: str, expected_end: str, loaded_dates: set[str]) -> list[tuple[str, str]]` returning contiguous `(start_dt, end_dt)` ranges of missing `YYYY-MM-DD` dates between `expected_start` and `expected_end` inclusive.",
    fnName: "backfill_ranges",
    starterCode: "def backfill_ranges(expected_start: str, expected_end: str, loaded_dates: set[str]) -> list[tuple[str, str]]:\n    pass\n",
    testCases: [
      { label: "Groups missing days into ranges", code: "assert backfill_ranges('2026-03-01', '2026-03-07', {'2026-03-02', '2026-03-05'}) == [('2026-03-01','2026-03-01'), ('2026-03-03','2026-03-04'), ('2026-03-06','2026-03-07')]" },
      { label: "Nothing missing", code: "assert backfill_ranges('2026-03-01', '2026-03-02', {'2026-03-01', '2026-03-02'}) == []" }
    ],
    hint: "Walk day-by-day from `start` to `end` using `timedelta(days=1)`; whenever a day is missing, extend the current open range or start a new one.",
    partial: {
      concepts: ["Date Walk", "Range Coalescing"],
      steps: [
        "Walk `cur` from `start` to `end` inclusive.",
        "If `cur.isoformat() not in loaded_dates`, extend `cur_range` if contiguous (`cur == prev + 1 day`), else append new range.",
        "Format ranges as `(s.isoformat(), e.isoformat())`."
      ],
      scaffold: "from datetime import date, timedelta\ndef backfill_ranges(expected_start: str, expected_end: str, loaded_dates: set[str]) -> list[tuple[str, str]]:\n    cur, end = date.fromisoformat(expected_start), date.fromisoformat(expected_end)\n    ranges = []\n    while cur <= end:\n        iso = cur.isoformat()\n        if iso not in loaded_dates:\n            if ranges and date.fromisoformat(ranges[-1][1]) + timedelta(days=1) == ___:\n                ranges[-1] = (ranges[-1][0], iso)\n            else:\n                ranges.append((iso, iso))\n        cur += timedelta(days=1)\n    return ranges\n"
    },
    solution: `from datetime import date, timedelta

def backfill_ranges(expected_start: str, expected_end: str, loaded_dates: set[str]) -> list[tuple[str, str]]:
    cur, end = date.fromisoformat(expected_start), date.fromisoformat(expected_end)
    ranges = []
    while cur <= end:
        iso = cur.isoformat()
        if iso not in loaded_dates:
            if ranges and date.fromisoformat(ranges[-1][1]) + timedelta(days=1) == cur:
                ranges[-1] = (ranges[-1][0], iso)
            else:
                ranges.append((iso, iso))
        cur += timedelta(days=1)
    return ranges`,
    explanation: "Coalescing individual missing partitions into contiguous `[start, end]` backfill jobs minimizes Airflow/Dagster DAG task overhead."
  },
  {
    id: "py-de-m-15",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Trees", "Hierarchy"],
    title: "Build Nested Category Tree From Flat Adjacency List",
    prompt: "Write `build_tree(nodes: list[dict]) -> list[dict]` given `[{'id': 1, 'parent_id': None, 'name': 'root'}, ...]`. Return top-level roots sorted by `'id'`, each node containing `'id'`, `'name'`, and `'children'` (recursively sorted by `'id'`).",
    fnName: "build_tree",
    starterCode: "def build_tree(nodes: list[dict]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Builds sorted recursive tree", code: "n = [{'id':3,'parent_id':1,'name':'c'},{'id':1,'parent_id':None,'name':'a'},{'id':2,'parent_id':1,'name':'b'}]\nassert build_tree(n) == [{'id':1,'name':'a','children':[{'id':2,'name':'b','children':[]},{'id':3,'name':'c','children':[]}]}]" }
    ],
    hint: "Group children by `parent_id` in `defaultdict(list)` so each level expands in O(1) lookup without scanning `nodes` repeatedly!",
    partial: {
      concepts: ["Adjacency List -> Tree O(n)", "Recursion"],
      steps: [
        "Index `by_parent = defaultdict(list)`.",
        "Define `make_node(n)` calling `make_node(c)` for sorted `by_parent[n['id']]`.",
        "Return `[make_node(r) for r in sorted(by_parent[None], key=lambda x: x['id'])]`."
      ],
      scaffold: "from collections import defaultdict\ndef build_tree(nodes: list[dict]) -> list[dict]:\n    by_p = defaultdict(list)\n    for n in nodes: by_p[n['parent_id']].append(n)\n    def build(n):\n        kids = [build(c) for c in sorted(by_p[n['id']], key=lambda x: x['id'])]\n        return {'id': n['id'], 'name': n['name'], 'children': ___}\n    return [build(r) for r in sorted(by_p[None], key=lambda x: x['id'])]\n"
    },
    solution: `from collections import defaultdict

def build_tree(nodes: list[dict]) -> list[dict]:
    by_p = defaultdict(list)
    for n in nodes:
        by_p[n['parent_id']].append(n)
    def build(n):
        kids = [build(c) for c in sorted(by_p[n['id']], key=lambda x: x['id'])]
        return {'id': n['id'], 'name': n['name'], 'children': kids}
    return [build(r) for r in sorted(by_p[None], key=lambda x: x['id'])]`,
    explanation: "Indexing by `parent_id` builds arbitrary-depth dimensional hierarchies in linear time."
  },
  {
    id: "py-de-m-16",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Data Quality", "Rules Engine"],
    title: "Run Declarative Data Quality Expectation Suite",
    prompt: "Write `run_dq_checks(rows: list[dict], rules: list[dict]) -> dict[str, bool]` supporting rule types: `{'name': str, 'type': 'not_null', 'col': str}`, `{'name': str, 'type': 'unique', 'col': str}`, and `{'name': str, 'type': 'range', 'col': str, 'min': num, 'max': num}`. Return `{rule_name: passed_bool}`.",
    fnName: "run_dq_checks",
    starterCode: "def run_dq_checks(rows: list[dict], rules: list[dict]) -> dict[str, bool]:\n    pass\n",
    testCases: [
      { label: "Evaluates not_null, unique, and range checks", code: "rows = [{'id':1,'age':25},{'id':2,'age':130}]\nrules = [{'name':'pk_nn','type':'not_null','col':'id'},{'name':'pk_uniq','type':'unique','col':'id'},{'name':'age_ok','type':'range','col':'age','min':0,'max':120}]\nassert run_dq_checks(rows, rules) == {'pk_nn':True,'pk_uniq':True,'age_ok':False}" }
    ],
    hint: "Dispatch rule evaluators via a clean dictionary of handler functions keyed by `rule['type']` (`not_null`, `unique`, `range`)!",
    partial: {
      concepts: ["Dispatch Table Pattern", "Great Expectations Style"],
      steps: [
        "Handle `'not_null'`: all `r.get(col) is not None`.",
        "Handle `'unique'`: `len(vals) == len(set(vals))`.",
        "Handle `'range'`: all `v is not None and mn <= v <= mx`."
      ],
      scaffold: "def run_dq_checks(rows: list[dict], rules: list[dict]) -> dict[str, bool]:\n    res = {}\n    for rule in rules:\n        col, t = rule['col'], rule['type']\n        vals = [r.get(col) for r in rows]\n        if t == 'not_null': res[rule['name']] = all(v is not None for v in vals)\n        elif t == 'unique': res[rule['name']] = len(vals) == len(___)\n        elif t == 'range': res[rule['name']] = all(v is not None and rule['min'] <= v <= rule['max'] for v in vals)\n    return res\n"
    },
    solution: `def run_dq_checks(rows: list[dict], rules: list[dict]) -> dict[str, bool]:
    checks = {
        'not_null': lambda vals, _: all(v is not None for v in vals),
        'unique': lambda vals, _: len(vals) == len(set(vals)),
        'range': lambda vals, rule: all(v is not None and rule['min'] <= v <= rule['max'] for v in vals),
    }
    return {
        rule['name']: checks[rule['type']]([r.get(rule['col']) for r in rows], rule)
        for rule in rules
    }`,
    explanation: "Data-quality frameworks (Great Expectations / Soda) decouple declarative rule specs from engine evaluators via dispatch maps."
  },
  {
    id: "py-de-m-17",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Outliers", "Statistics"],
    title: "IQR Outlier Detection for Warehouse Telemetry",
    prompt: "Write `detect_outliers_iqr(values: list[float]) -> list[float]` returning sorted values outside `[Q1 - 1.5 * IQR, Q3 + 1.5 * IQR]` where for sorted `s` of length `n`, `Q1` is median of lower half `s[:n//2]` and `Q3` is median of upper half `s[(n+1)//2:]` (Tukey's hinges). Return `[]` if `n < 4`.",
    fnName: "detect_outliers_iqr",
    starterCode: "def detect_outliers_iqr(values: list[float]) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Detects extreme high and low outliers", code: "assert detect_outliers_iqr([10, 12, 12, 13, 14, 15, 16, 100]) == [100]\nassert detect_outliers_iqr([1, 2, 3]) == []" }
    ],
    hint: "Use `statistics.median` on `s[:n//2]` and `s[(n+1)//2:]`, compute `iqr = q3 - q1`, and filter outside `[q1 - 1.5*iqr, q3 + 1.5*iqr]`.",
    partial: {
      concepts: ["Tukey IQR Hinges", "statistics.median()"],
      steps: [
        "Return `[]` if `len(values) < 4`.",
        "Sort `s`; compute `q1 = median(s[:n//2])` and `q3 = median(s[(n+1)//2:])`.",
        "Return `[x for x in s if x < q1 - 1.5*iqr or x > q3 + 1.5*iqr]`."
      ],
      scaffold: "from statistics import median\ndef detect_outliers_iqr(values: list[float]) -> list[float]:\n    if len(values) < 4: return []\n    s = sorted(values)\n    n = len(s)\n    q1, q3 = median(s[:n // 2]), median(s[(n + 1) // 2:])\n    iqr = q3 - q1\n    return [x for x in s if x < q1 - 1.5 * iqr or x > ___]\n"
    },
    solution: `from statistics import median

def detect_outliers_iqr(values: list[float]) -> list[float]:
    if len(values) < 4:
        return []
    s = sorted(values)
    n = len(s)
    q1, q3 = median(s[:n // 2]), median(s[(n + 1) // 2:])
    iqr = q3 - q1
    lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    return [x for x in s if x < lo or x > hi]`,
    explanation: "IQR fences resist extreme spikes far better than Z-score (`mean +/- 3*std`), which can be masked by the outlier itself."
  },
  {
    id: "py-de-m-18",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Tumbling Windows", "Aggregation"],
    title: "Tumbling Fixed-Time Window Event Aggregator",
    prompt: "Write `tumble_sum(events: list[tuple[int, float]], win_sec: int) -> list[tuple[int, float]]` aggregating `(epoch_sec, value)` into `[window_start, window_start + win_sec)` buckets (`window_start = (ts // win_sec) * win_sec`). Return sorted `[(window_start, round(total, 2))]`.",
    fnName: "tumble_sum",
    starterCode: "def tumble_sum(events: list[tuple[int, float]], win_sec: int) -> list[tuple[int, float]]:\n    pass\n",
    testCases: [
      { label: "Buckets aligned tumbling windows", code: "assert tumble_sum([(65, 10), (119, 5), (120, 7), (10, 3)], 60) == [(0, 3.0), (60, 15.0), (120, 7.0)]" }
    ],
    hint: "Compute `win_start = (ts // win_sec) * win_sec`, sum into `defaultdict(float)`, and return sorted rounded tuples.",
    partial: {
      concepts: ["Tumbling Window Alignment", "Floor Division //"],
      steps: [
        "Map each timestamp `ts` to `(ts // win_sec) * win_sec`.",
        "Accumulate values in `defaultdict(float)`.",
        "Return sorted `[(w, round(v, 2)) for w, v in ...]`."
      ],
      scaffold: "from collections import defaultdict\ndef tumble_sum(events: list[tuple[int, float]], win_sec: int) -> list[tuple[int, float]]:\n    buckets = defaultdict(float)\n    for ts, val in events:\n        buckets[(ts // ___) * win_sec] += val\n    return sorted((w, round(v, 2)) for w, v in buckets.items())\n"
    },
    solution: `from collections import defaultdict

def tumble_sum(events: list[tuple[int, float]], win_sec: int) -> list[tuple[int, float]]:
    buckets = defaultdict(float)
    for ts, val in events:
        buckets[(ts // win_sec) * win_sec] += val
    return sorted((w, round(v, 2)) for w, v in buckets.items())`,
    explanation: "`(ts // win_sec) * win_sec` aligns arbitrary out-of-order streaming events cleanly to epoch-aligned tumbling windows."
  },
  {
    id: "py-de-m-19",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Idempotency", "Deduplication"],
    title: "Stateful TTL Idempotency Filter for Micro-Batches",
    prompt: "Write `dedup_with_ttl(events: list[tuple[str, int]], ttl: int) -> list[tuple[str, int]]` given time-ordered `(key, ts)` events. Accept an event iff `key` has never been seen OR `ts - last_accepted_ts >= ttl` (updating `last_accepted_ts`).",
    fnName: "dedup_with_ttl",
    starterCode: "def dedup_with_ttl(events: list[tuple[str, int]], ttl: int) -> list[tuple[str, int]]:\n    pass\n",
    testCases: [
      { label: "Drops duplicates within TTL and accepts after expiry", code: "assert dedup_with_ttl([('a',10),('a',15),('a',20),('b',12),('a',25)], 10) == [('a',10),('a',20),('b',12)]" }
    ],
    hint: "Maintain `last_seen = {}` storing the last ACCEPTED timestamp per key; check `k not in last_seen or ts - last_seen[k] >= ttl`.",
    partial: {
      concepts: ["TTL Idempotency Window", "Stateful Stream Filter"],
      steps: [
        "Initialize `last_seen = {}` and `out = []`.",
        "For `(k, ts)` check `k not in last_seen or ts - last_seen[k] >= ttl`.",
        "If accepted, update `last_seen[k] = ts` and append `(k, ts)`."
      ],
      scaffold: "def dedup_with_ttl(events: list[tuple[str, int]], ttl: int) -> list[tuple[str, int]]:\n    last, out = {}, []\n    for k, ts in events:\n        if k not in last or ts - last[k] >= ___:\n            last[k] = ts\n            out.append((k, ts))\n    return out\n"
    },
    solution: `def dedup_with_ttl(events: list[tuple[str, int]], ttl: int) -> list[tuple[str, int]]:
    last, out = {}, []
    for k, ts in events:
        if k not in last or ts - last[k] >= ttl:
            last[k] = ts
            out.append((k, ts))
    return out`,
    explanation: "Tracking only the last accepted timestamp bounds deduplication state to O(active keys) while eliminating duplicate retries."
  },
  {
    id: "py-de-m-20",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Partitioning", "File Sizing"],
    title: "Plan Coalesced Compaction Batches Respecting Max Bytes",
    prompt: "Write `plan_compaction(files: list[tuple[str, int]], max_bytes: int) -> list[list[str]]` that packs `(file_name, size_bytes)` sequentially (in given order!) into batches where each batch's total bytes `<= max_bytes`. Assume each individual file `<= max_bytes`.",
    fnName: "plan_compaction",
    starterCode: "def plan_compaction(files: list[tuple[str, int]], max_bytes: int) -> list[list[str]]:\n    pass\n",
    testCases: [
      { label: "Sequential bin packing", code: "f = [('a',40),('b',50),('c',30),('d',70),('e',20)]\nassert plan_compaction(f, 100) == [['a','b'],['c','d'],['e']]" },
      { label: "Empty", code: "assert plan_compaction([], 100) == []" }
    ],
    hint: "Keep `cur_batch` and `cur_sum`; start a new batch whenever `cur_sum + size > max_bytes`.",
    partial: {
      concepts: ["Ordered Compaction Packing", "Streaming Accumulation"],
      steps: [
        "Initialize `batches = []`, `cur = []`, `cur_sz = 0`.",
        "If `cur and cur_sz + sz > max_bytes`, flush `cur` to `batches` and reset.",
        "Append remaining `cur` at the end if non-empty."
      ],
      scaffold: "def plan_compaction(files: list[tuple[str, int]], max_bytes: int) -> list[list[str]]:\n    batches, cur, cur_sz = [], [], 0\n    for name, sz in files:\n        if cur and cur_sz + sz > ___:\n            batches.append(cur)\n            cur, cur_sz = [], 0\n        cur.append(name)\n        cur_sz += sz\n    if cur: batches.append(cur)\n    return batches\n"
    },
    solution: `def plan_compaction(files: list[tuple[str, int]], max_bytes: int) -> list[list[str]]:
    batches, cur, cur_sz = [], [], 0
    for name, sz in files:
        if cur and cur_sz + sz > max_bytes:
            batches.append(cur)
            cur, cur_sz = [], 0
        cur.append(name)
        cur_sz += sz
    if cur:
        batches.append(cur)
    return batches`,
    explanation: "Sequential Iceberg/Delta compaction bin-packing preserves clustering/sort order while targeting optimal ~128–256 MB Parquet files."
  },
  {
    id: "py-de-m-21",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["DAG", "Prioritization"],
    title: "Compute Effective Downstream Weight of ETL Tasks",
    prompt: "Given `tasks = {'A': 10, 'B': 20, ...}` (task duration) and `deps = [('A', 'B'), ('B', 'C')]` (`A` feeds `B`, `B` feeds `C`, DAG), write `downstream_counts(tasks: dict, deps: list[tuple[str, str]]) -> dict[str, int]` returning for EVERY task the count of ALL distinct downstream tasks reachable from it (direct + indirect).",
    fnName: "downstream_counts",
    starterCode: "def downstream_counts(tasks: dict, deps: list[tuple[str, str]]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Counts transitive downstream tasks in diamond DAG", code: "t = {'A':1,'B':1,'C':1,'D':1,'E':1}\nd = [('A','B'),('A','C'),('B','D'),('C','D')]\nassert downstream_counts(t, d) == {'A': 3, 'B': 1, 'C': 1, 'D': 0, 'E': 0}" }
    ],
    hint: "Use memoized DFS returning the `set` of downstream nodes (`reach(u) = union over v of ({v} | reach(v))`) so diamond DAGs like `A->B->D` and `A->C->D` don't double-count `D`!",
    partial: {
      concepts: ["Memoized DAG Reachability", "Set Union"],
      steps: [
        "Build adjacency `adj[u].append(v)`.",
        "Define `@lru_cache` or memo dict `reach(u)` returning `frozenset` of downstream nodes.",
        "Return `{t: len(reach(t)) for t in tasks}`."
      ],
      scaffold: "from collections import defaultdict\nfrom functools import lru_cache\ndef downstream_counts(tasks: dict, deps: list[tuple[str, str]]) -> dict[str, int]:\n    adj = defaultdict(list)\n    for u, v in deps: adj[u].append(v)\n    @lru_cache(maxsize=None)\n    def reach(u):\n        s = set()\n        for v in adj[u]:\n            s.add(v)\n            s.update(reach(___))\n        return frozenset(s)\n    return {t: len(reach(t)) for t in tasks}\n"
    },
    solution: `from collections import defaultdict
from functools import lru_cache

def downstream_counts(tasks: dict, deps: list[tuple[str, str]]) -> dict[str, int]:
    adj = defaultdict(list)
    for u, v in deps:
        adj[u].append(v)
    @lru_cache(maxsize=None)
    def reach(u):
        s = set()
        for v in adj[u]:
            s.add(v)
            s.update(reach(v))
        return frozenset(s)
    return {t: len(reach(t)) for t in tasks}`,
    explanation: "Memoizing transitive reachability sets prioritizes root ETL jobs whose failure blocks the most downstream warehouse tables."
  },
  {
    id: "py-de-m-22",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "Exercism",
    tags: ["Compression", "Run-Length"],
    title: "Columnar Run-Length Encoding (RLE) & Decoding",
    prompt: "Write `rle_encode(col: list) -> list[tuple]` returning `[(value, count), ...]` for consecutive runs, AND `rle_decode(encoded: list[tuple]) -> list` reconstructing the exact original list.",
    fnName: "rle_encode",
    starterCode: "def rle_encode(col: list) -> list[tuple]:\n    pass\n\ndef rle_decode(encoded: list[tuple]) -> list:\n    pass\n",
    testCases: [
      { label: "Encode and round-trip decode", code: "src = ['US','US','US','CA','US','US']\nenc = rle_encode(src)\nassert enc == [('US',3),('CA',1),('US',2)]\nassert rle_decode(enc) == src\nassert rle_encode([]) == [] and rle_decode([]) == []" }
    ],
    hint: "Use `itertools.groupby(col)` (`[(k, sum(1 for _ in g)) for k, g in itertools.groupby(col)]`) or a simple loop!",
    partial: {
      concepts: ["itertools.groupby()", "Columnar Compression"],
      steps: [
        "`rle_encode`: group consecutive equal values via `itertools.groupby(col)`.",
        "`rle_decode`: expand `[val for val, cnt in encoded for _ in range(cnt)]`."
      ],
      scaffold: "from itertools import groupby\ndef rle_encode(col: list) -> list[tuple]:\n    return [(k, sum(1 for _ in g)) for k, g in groupby(___)]\n\ndef rle_decode(encoded: list[tuple]) -> list:\n    return [val for val, cnt in encoded for _ in range(___)]\n"
    },
    solution: `from itertools import groupby

def rle_encode(col: list) -> list[tuple]:
    return [(k, sum(1 for _ in g)) for k, g in groupby(col)]

def rle_decode(encoded: list[tuple]) -> list:
    return [val for val, cnt in encoded for _ in range(cnt)]`,
    explanation: "Sorted Parquet/ORC columns achieve massive compression ratios using RLE on low-cardinality fields like country or status."
  },
  {
    id: "py-de-m-23",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Generators", "Memory"],
    title: "Memory-Efficient Streaming Batch Aggregator Generator",
    prompt: "Write generator `stream_batch_sums(records, batch_size: int)` that yields `{'batch_no': int, 'count': int, 'sum': float}` (1-based `batch_no`, `sum` rounded to 2 decimals) from an arbitrary iterator `records` of numbers WITHOUT materializing the full input in memory (`list(records)`).",
    fnName: "stream_batch_sums",
    starterCode: "def stream_batch_sums(records, batch_size: int):\n    pass\n",
    testCases: [
      { label: "Works lazily on generator input", code: "gen = (x * 1.5 for x in range(1, 6))\nassert list(stream_batch_sums(gen, 2)) == [{'batch_no':1,'count':2,'sum':4.5},{'batch_no':2,'count':2,'sum':10.5},{'batch_no':3,'count':1,'sum':7.5}]\nassert list(stream_batch_sums(iter([]), 3)) == []" }
    ],
    hint: "Pull slices from the iterator using `itertools.islice(it, batch_size)` in a `while` loop until empty!",
    partial: {
      concepts: ["itertools.islice()", "Lazy Generator"],
      steps: [
        "Convert `it = iter(records)`.",
        "Loop pulling `chunk = list(islice(it, batch_size))`; break if empty.",
        "Increment `batch_no` and `yield` summary dict."
      ],
      scaffold: "from itertools import islice\ndef stream_batch_sums(records, batch_size: int):\n    it = iter(records)\n    no = 0\n    while True:\n        chunk = list(islice(it, ___))\n        if not chunk: break\n        no += 1\n        yield {'batch_no': no, 'count': len(chunk), 'sum': round(sum(chunk), 2)}\n"
    },
    solution: `from itertools import islice

def stream_batch_sums(records, batch_size: int):
    it = iter(records)
    no = 0
    while True:
        chunk = list(islice(it, batch_size))
        if not chunk:
            break
        no += 1
        yield {'batch_no': no, 'count': len(chunk), 'sum': round(sum(chunk), 2)}`,
    explanation: "`itertools.islice` keeps peak memory O(`batch_size`) even when streaming multi-gigabyte S3 files."
  },
  {
    id: "py-de-m-24",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Reconciliation", "Diff"],
    title: "Reconcile Source vs Target Records by Checksum",
    prompt: "Write `reconcile_tables(src: list[dict], dst: list[dict], pk: str) -> dict` comparing records with same `pk`. Return `{'missing_in_dst': sorted_pks, 'extra_in_dst': sorted_pks, 'mismatched': sorted_pks}` where `'mismatched'` lists shared PKs whose non-PK key/value payloads differ.",
    fnName: "reconcile_tables",
    starterCode: "def reconcile_tables(src: list[dict], dst: list[dict], pk: str) -> dict:\n    pass\n",
    testCases: [
      { label: "Detects missing, extra, and mutated rows", code: "s = [{'id':1,'v':'a'},{'id':2,'v':'b'},{'id':3,'v':'c'}]\nd = [{'id':1,'v':'a'},{'id':2,'v':'X'},{'id':4,'v':'d'}]\nassert reconcile_tables(s, d, 'id') == {'missing_in_dst':[3],'extra_in_dst':[4],'mismatched':[2]}" }
    ],
    hint: "Index both lists into `{r[pk]: r}` dicts, then compare key sets and equality `s_map[k] != d_map[k]`!",
    partial: {
      concepts: ["Dict Indexing", "Symmetric Table Diff"],
      steps: [
        "Build `s_map = {r[pk]: r for r in src}` and `d_map = {r[pk]: r for r in dst}`.",
        "Find `s_keys - d_keys` and `d_keys - s_keys`.",
        "Check `s_map[k] != d_map[k]` on `s_keys & d_keys`."
      ],
      scaffold: "def reconcile_tables(src: list[dict], dst: list[dict], pk: str) -> dict:\n    sm = {r[pk]: r for r in src}\n    dm = {r[pk]: r for r in dst}\n    return {\n        'missing_in_dst': sorted(sm.keys() - dm.keys()),\n        'extra_in_dst': sorted(dm.keys() - sm.keys()),\n        'mismatched': sorted(k for k in (sm.keys() & dm.keys()) if sm[k] != ___),\n    }\n"
    },
    solution: `def reconcile_tables(src: list[dict], dst: list[dict], pk: str) -> dict:
    sm = {r[pk]: r for r in src}
    dm = {r[pk]: r for r in dst}
    return {
        'missing_in_dst': sorted(sm.keys() - dm.keys()),
        'extra_in_dst': sorted(dm.keys() - sm.keys()),
        'mismatched': sorted(k for k in (sm.keys() & dm.keys()) if sm[k] != dm[k]),
    }`,
    explanation: "Post-migration data-diff harnesses verify 100% row-level parity between legacy databases and cloud warehouses."
  },
  {
    id: "py-de-m-25",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Filtering", "Partition Pruning"],
    title: "Select S3 Hive Partitions Overlapping Query Date Range",
    prompt: "Write `prune_date_partitions(paths: list[str], start_dt: str, end_dt: str) -> list[str]` given paths containing `dt=YYYY-MM-DD` (e.g. `'s3://lake/orders/dt=2026-03-02/part.parquet'`). Return sorted paths whose `dt` falls within `[start_dt, end_dt]` inclusive.",
    fnName: "prune_date_partitions",
    starterCode: "def prune_date_partitions(paths: list[str], start_dt: str, end_dt: str) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Prunes out-of-range partitions", code: "ps = ['s3://b/dt=2026-02-28/a.pq','s3://b/dt=2026-03-01/a.pq','s3://b/dt=2026-03-05/a.pq','s3://b/dt=2026-03-06/a.pq']\nassert prune_date_partitions(ps, '2026-03-01', '2026-03-05') == ['s3://b/dt=2026-03-01/a.pq','s3://b/dt=2026-03-05/a.pq']" }
    ],
    hint: "Extract `dt` using regex `r'dt=(\\d{4}-\\d{2}-\\d{2})'` and compare ISO strings `start_dt <= dt <= end_dt`.",
    partial: {
      concepts: ["Regex Partition Extraction", "Lexicographic ISO Dates"],
      steps: [
        "Search each path with `re.search(r'dt=(\\d{4}-\\d{2}-\\d{2})', p)`.",
        "Keep paths where `m` matches and `start_dt <= m.group(1) <= end_dt`.",
        "Return sorted matching paths."
      ],
      scaffold: "import re\ndef prune_date_partitions(paths: list[str], start_dt: str, end_dt: str) -> list[str]:\n    out = []\n    for p in paths:\n        m = re.search(r'dt=(\\d{4}-\\d{2}-\\d{2})', p)\n        if m and start_dt <= ___ <= end_dt:\n            out.append(p)\n    return sorted(out)\n"
    },
    solution: `import re

def prune_date_partitions(paths: list[str], start_dt: str, end_dt: str) -> list[str]:
    out = []
    for p in paths:
        m = re.search(r'dt=(\\d{4}-\\d{2}-\\d{2})', p)
        if m and start_dt <= m.group(1) <= end_dt:
            out.append(p)
    return sorted(out)`,
    explanation: "Explicit partition-key filtering before boto3/S3 `GetObject` avoids costly object listings and scans."
  },
  {
    id: "py-de-m-26",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Sliding Window", "Streaming"],
    title: "Sliding Window Unique Active Users Per Timestamp",
    prompt: "Write `sliding_unique_users(events: list[tuple[int, str]], window: int) -> list[tuple[int, int]]` given sorted `(ts, user_id)` pairs. For each unique timestamp `ts` in the stream, return `(ts, distinct_users_in_[ts - window, ts])`.",
    fnName: "sliding_unique_users",
    starterCode: "def sliding_unique_users(events: list[tuple[int, str]], window: int) -> list[tuple[int, int]]:\n    pass\n",
    testCases: [
      { label: "Maintains deque + reference counts", code: "evs = [(1,'u1'),(2,'u2'),(5,'u1'),(10,'u3'),(12,'u2')]\nassert sliding_unique_users(evs, 5) == [(1,1),(2,2),(5,2),(10,2),(12,2)]" }
    ],
    hint: "Use a `collections.deque` storing `(ts, user)` and a `Counter` tracking active counts per user inside the window; pop old pairs where `q[0][0] < cur_ts - window`!",
    partial: {
      concepts: ["deque + Counter Sliding Window", "O(N) Amortization"],
      steps: [
        "Group or process events by timestamp.",
        "Push `(ts, user)` to `q` and increment `counts[user]`.",
        "Pop while `q[0][0] < ts - window`, decrementing and deleting zero counts before recording `len(counts)`."
      ],
      scaffold: "from collections import deque, Counter\ndef sliding_unique_users(events: list[tuple[int, str]], window: int) -> list[tuple[int, int]]:\n    q, cnt = deque(), Counter()\n    res, i, n = [], 0, len(events)\n    while i < n:\n        ts = events[i][0]\n        while i < n and events[i][0] == ts:\n            q.append(events[i]); cnt[events[i][1]] += 1; i += 1\n        while q and q[0][0] < ts - ___:\n            _, u = q.popleft()\n            cnt[u] -= 1\n            if cnt[u] == 0: del cnt[u]\n        res.append((ts, len(cnt)))\n    return res\n"
    },
    solution: `from collections import deque, Counter

def sliding_unique_users(events: list[tuple[int, str]], window: int) -> list[tuple[int, int]]:
    q, cnt = deque(), Counter()
    res, i, n = [], 0, len(events)
    while i < n:
        ts = events[i][0]
        while i < n and events[i][0] == ts:
            q.append(events[i])
            cnt[events[i][1]] += 1
            i += 1
        while q and q[0][0] < ts - window:
            _, u = q.popleft()
            cnt[u] -= 1
            if cnt[u] == 0:
                del cnt[u]
        res.append((ts, len(cnt)))
    return res`,
    explanation: "Pairing a `deque` with a reference-count `Counter` computes sliding distinct counts in amortized O(1) per event."
  },
  {
    id: "py-de-m-27",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Joins", "Anti-Join"],
    title: "Implement Left-Anti Join for Incremental Loads",
    prompt: "Write `left_anti_join(left: list[dict], right: list[dict], key: str) -> list[dict]` returning only rows from `left` whose `key` value does NOT exist in `right` (preserving order).",
    fnName: "left_anti_join",
    starterCode: "def left_anti_join(left: list[dict], right: list[dict], key: str) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Filters unmatched rows", code: "l = [{'id':1},{'id':2},{'id':3}]\nr = [{'id':2},{'id':4}]\nassert left_anti_join(l, r, 'id') == [{'id':1},{'id':3}]" }
    ],
    hint: "Build `seen = {r[key] for r in right}` first for O(1) membership checks!",
    partial: {
      concepts: ["Hash Anti-Join O(L + R)"],
      steps: [
        "Extract `right_keys = {r[key] for r in right}`.",
        "Return `[l for l in left if l[key] not in right_keys]`."
      ],
      scaffold: "def left_anti_join(left: list[dict], right: list[dict], key: str) -> list[dict]:\n    rk = {r[key] for r in right}\n    return [l for l in left if l[key] not in ___]\n"
    },
    solution: `def left_anti_join(left: list[dict], right: list[dict], key: str) -> list[dict]:
    rk = {r[key] for r in right}
    return [l for l in left if l[key] not in rk]`,
    explanation: "Incremental ETL loads use hash anti-joins to isolate net-new records not yet present in the target warehouse."
  },
  {
    id: "py-de-m-28",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Pivoting", "Reshaping"],
    title: "Pivot Long Entity-Attribute-Value Rows to Wide Table",
    prompt: "Write `pivot_eav(rows: list[dict]) -> list[dict]` given `[{'id': 1, 'attr': 'cpu', 'val': 4}, ...]`. Return one dict per unique `'id'` (sorted ascending by `'id'`), containing `'id'` plus every observed `'attr'` key (filling missing attrs with `None`).",
    fnName: "pivot_eav",
    starterCode: "def pivot_eav(rows: list[dict]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Pivots sparse attributes with None fill", code: "r = [{'id':2,'attr':'ram','val':16},{'id':1,'attr':'cpu','val':4},{'id':1,'attr':'ram','val':8}]\nassert pivot_eav(r) == [{'id':1,'cpu':4,'ram':8},{'id':2,'cpu':None,'ram':16}]" }
    ],
    hint: "Collect all distinct `attrs` and group `{attr: val}` by `id` first, then build uniform dicts across `sorted(attrs)`.",
    partial: {
      concepts: ["EAV Pivot", "Uniform Schema Dicts"],
      steps: [
        "Collect `attrs = sorted({r['attr'] for r in rows})` and `by_id = defaultdict(dict)`.",
        "For each sorted `id`, emit `{'id': k, **{a: by_id[k].get(a) for a in attrs}}`."
      ],
      scaffold: "from collections import defaultdict\ndef pivot_eav(rows: list[dict]) -> list[dict]:\n    attrs = sorted({r['attr'] for r in rows})\n    by_id = defaultdict(dict)\n    for r in rows: by_id[r['id']][r['attr']] = r['val']\n    return [{'id': k, **{a: by_id[k].get(a) for a in ___}} for k in sorted(by_id)]\n"
    },
    solution: `from collections import defaultdict

def pivot_eav(rows: list[dict]) -> list[dict]:
    attrs = sorted({r['attr'] for r in rows})
    by_id = defaultdict(dict)
    for r in rows:
        by_id[r['id']][r['attr']] = r['val']
    return [{'id': k, **{a: by_id[k].get(a) for a in attrs}} for k in sorted(by_id)]`,
    explanation: "Normalizing sparse EAV logs into uniform-key wide records prepares data for Pandas/Parquet columnar export."
  },
  {
    id: "py-de-m-29",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Unpivot", "Reshaping"],
    title: "Unpivot Wide Quarterly Columns Into Tidy Rows",
    prompt: "Write `unpivot_quarters(rows: list[dict], id_col: str, val_cols: list[str]) -> list[dict]` converting `[{'org': 'A', 'q1': 10, 'q2': 20}]` into `[{'org': 'A', 'period': 'q1', 'value': 10}, {'org': 'A', 'period': 'q2', 'value': 20}]` (skip `val_col` if value is `None`).",
    fnName: "unpivot_quarters",
    starterCode: "def unpivot_quarters(rows: list[dict], id_col: str, val_cols: list[str]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Melts columns skipping None", code: "r = [{'org':'A','q1':10,'q2':None,'q3':30}]\nassert unpivot_quarters(r, 'org', ['q1','q2','q3']) == [{'org':'A','period':'q1','value':10},{'org':'A','period':'q3','value':30}]" }
    ],
    hint: "Iterate `for r in rows` and `for c in val_cols`, emitting `{id_col: r[id_col], 'period': c, 'value': r[c]}` whenever `r.get(c) is not None`.",
    partial: {
      concepts: ["Melt / Unpivot", "Tidy Data"],
      steps: [
        "Loop over each row and each column in `val_cols`.",
        "Skip `None` values.",
        "Append normalized tidy dict."
      ],
      scaffold: "def unpivot_quarters(rows: list[dict], id_col: str, val_cols: list[str]) -> list[dict]:\n    return [{id_col: r[id_col], 'period': c, 'value': r[c]} for r in rows for c in val_cols if r.get(c) is not ___]\n"
    },
    solution: `def unpivot_quarters(rows: list[dict], id_col: str, val_cols: list[str]) -> list[dict]:
    return [
        {id_col: r[id_col], 'period': c, 'value': r[c]}
        for r in rows
        for c in val_cols
        if r.get(c) is not None
    ]`,
    explanation: "Unpivoting wide spreadsheet exports into tidy `(entity, period, value)` rows makes SQL time-series queries trivial."
  },
  {
    id: "py-de-m-30",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Time Series", "EMA"],
    title: "Compute Exponential Moving Average (EMA) Over Metric Stream",
    prompt: "Write `ema(values: list[float], alpha: float) -> list[float]` where `ema[0] = values[0]`, and `ema[i] = alpha * values[i] + (1 - alpha) * ema[i - 1]`. Round each output value to 2 decimals.",
    fnName: "ema",
    starterCode: "def ema(values: list[float], alpha: float) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Computes recursive EMA rounded to 2 decimals", code: "assert ema([10, 20, 30], 0.5) == [10.0, 15.0, 22.5]\nassert ema([], 0.5) == []" }
    ],
    hint: "Keep unrounded `cur` state across iterations and only `round(cur, 2)` when appending to `out` so rounding error doesn't drift!",
    partial: {
      concepts: ["Exponential Smoothing", "Floating Precision"],
      steps: [
        "Return `[]` if empty.",
        "Initialize `cur = float(values[0])`, `out = [round(cur, 2)]`.",
        "Update `cur = alpha * v + (1 - alpha) * cur` for remaining items."
      ],
      scaffold: "def ema(values: list[float], alpha: float) -> list[float]:\n    if not values: return []\n    cur = float(values[0])\n    out = [round(cur, 2)]\n    for v in values[1:]:\n        cur = alpha * v + (1 - alpha) * ___\n        out.append(round(cur, 2))\n    return out\n"
    },
    solution: `def ema(values: list[float], alpha: float) -> list[float]:
    if not values:
        return []
    cur = float(values[0])
    out = [round(cur, 2)]
    for v in values[1:]:
        cur = alpha * v + (1 - alpha) * cur
        out.append(round(cur, 2))
    return out`,
    explanation: "Maintaining full floating-point precision in `cur` avoids cumulative rounding drift in streaming EWMA detectors."
  },
  {
    id: "py-de-m-31",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Partitioning", "Sharding"],
    title: "Deterministic Hash Partitioner for Distributed Sink",
    prompt: "Write `partition_records(records: list[dict], key: str, num_buckets: int) -> list[list[dict]]` assigning each record to bucket `int(hashlib.md5(str(r[key]).encode()).hexdigest(), 16) % num_buckets`. Return `num_buckets` lists preserving relative order.",
    fnName: "partition_records",
    starterCode: "def partition_records(records: list[dict], key: str, num_buckets: int) -> list[list[dict]]:\n    pass\n",
    testCases: [
      { label: "Partitions deterministically across buckets", code: "recs = [{'id':i} for i in range(10)]\nb = partition_records(recs, 'id', 4)\nassert len(b) == 4 and sum(len(x) for x in b) == 10\nassert b == partition_records(recs, 'id', 4)" }
    ],
    hint: "Pre-allocate `buckets = [[] for _ in range(num_buckets)]` and compute MD5 digest mod `num_buckets`.",
    partial: {
      concepts: ["Hash Partitioning", "MD5 Mod N"],
      steps: [
        "Initialize `[[] for _ in range(num_buckets)]`.",
        "Hash `str(r[key]).encode('utf-8')` with `hashlib.md5`.",
        "Append to `buckets[int(digest, 16) % num_buckets]`."
      ],
      scaffold: "import hashlib\ndef partition_records(records: list[dict], key: str, num_buckets: int) -> list[list[dict]]:\n    buckets = [[] for _ in range(num_buckets)]\n    for r in records:\n        h = int(hashlib.md5(str(r[key]).encode('utf-8')).hexdigest(), 16) % ___\n        buckets[h].append(r)\n    return buckets\n"
    },
    solution: `import hashlib

def partition_records(records: list[dict], key: str, num_buckets: int) -> list[list[dict]]:
    buckets = [[] for _ in range(num_buckets)]
    for r in records:
        h = int(hashlib.md5(str(r[key]).encode('utf-8')).hexdigest(), 16) % num_buckets
        buckets[h].append(r)
    return buckets`,
    explanation: "Hash-bucketed sinks co-locate identical join keys into matching worker shards for shuffle-free downstream joins."
  },
  {
    id: "py-de-m-32",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Unnesting", "ETL"],
    title: "Explode Nested Array Attribute Into Normalized Rows",
    prompt: "Write `explode_column(rows: list[dict], list_col: str, item_col: str) -> list[dict]` that duplicates each row for every element in `row[list_col]`, replacing `list_col` with `item_col` (skipping rows where `row[list_col]` is empty or None).",
    fnName: "explode_column",
    starterCode: "def explode_column(rows: list[dict], list_col: str, item_col: str) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Explodes nested list cleanly", code: "src = [{'id':1,'tags':['a','b']},{'id':2,'tags':[]},{'id':3,'tags':['c']}]\nassert explode_column(src, 'tags', 'tag') == [{'id':1,'tag':'a'},{'id':1,'tag':'b'},{'id':3,'tag':'c'}]" }
    ],
    hint: "For each row, build `base = {k: v for k, v in r.items() if k != list_col}`, then emit `{**base, item_col: item}` for each `item`.",
    partial: {
      concepts: ["Spark explode() Pattern", "Dict Unpacking"],
      steps: [
        "Copy non-list columns into `base`.",
        "Iterate `for item in (r.get(list_col) or [])`.",
        "Append `{**base, item_col: item}`."
      ],
      scaffold: "def explode_column(rows: list[dict], list_col: str, item_col: str) -> list[dict]:\n    out = []\n    for r in rows:\n        base = {k: v for k, v in r.items() if k != list_col}\n        for item in (r.get(list_col) or []):\n            out.append({**base, ___: item})\n    return out\n"
    },
    solution: `def explode_column(rows: list[dict], list_col: str, item_col: str) -> list[dict]:
    out = []
    for r in rows:
        base = {k: v for k, v in r.items() if k != list_col}
        for item in (r.get(list_col) or []):
            out.append({**base, item_col: item})
    return out`,
    explanation: "Exploding array columns normalizes nested 1-to-many JSON payloads into relational child tables."
  },
  {
    id: "py-de-m-33",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Cohorts", "Retention"],
    title: "Build Monthly Retention Cohort Count Matrix",
    prompt: "Write `cohort_matrix(events: list[tuple[int, int]]) -> dict[int, dict[int, int]]` given `(user_id, period_idx)` pairs (e.g., `(10, 0), (10, 1)`). Define each user's `cohort = min(periods)` and return `{cohort: {offset: unique_users}}` where `offset = period_idx - cohort`.",
    fnName: "cohort_matrix",
    starterCode: "def cohort_matrix(events: list[tuple[int, int]]) -> dict[int, dict[int, int]]:\n    pass\n",
    testCases: [
      { label: "Counts unique cohort offsets", code: "evs = [(1,0),(1,0),(1,1),(2,0),(3,1),(3,2)]\nassert cohort_matrix(evs) == {0: {0: 2, 1: 1}, 1: {0: 1, 1: 1}}" }
    ],
    hint: "Deduplicate `(user_id, period)` into `user_periods = defaultdict(set)` first, find `cohort = min(ps)`, then tally unique users per `(cohort, p - cohort)`!",
    partial: {
      concepts: ["Cohort Aggregation", "defaultdict(set)"],
      steps: [
        "Collect `user_periods[u].add(p)`.",
        "For each user's period set, `c = min(ps)`; increment `counts[c][p - c]` for every `p in ps`.",
        "Return sorted plain dicts."
      ],
      scaffold: "from collections import defaultdict\ndef cohort_matrix(events: list[tuple[int, int]]) -> dict[int, dict[int, int]]:\n    up = defaultdict(set)\n    for u, p in events: up[u].add(p)\n    mat = defaultdict(lambda: defaultdict(int))\n    for ps in up.values():\n        c = min(ps)\n        for p in ps: mat[c][p - ___] += 1\n    return {c: dict(sorted(offs.items())) for c, offs in sorted(mat.items())}\n"
    },
    solution: `from collections import defaultdict

def cohort_matrix(events: list[tuple[int, int]]) -> dict[int, dict[int, int]]:
    up = defaultdict(set)
    for u, p in events:
        up[u].add(p)
    mat = defaultdict(lambda: defaultdict(int))
    for ps in up.values():
        c = min(ps)
        for p in ps:
            mat[c][p - c] += 1
    return {c: dict(sorted(offs.items())) for c, offs in sorted(mat.items())}`,
    explanation: "Deduplicating `(user, period)` into sets before counting guarantees same-period repeat logins never inflate cohort retention above 100%."
  },
  {
    id: "py-de-m-34",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Schema Inference", "Typing"],
    title: "Infer Merged Table Schema From Heterogenous JSON Records",
    prompt: "Write `infer_schema(records: list[dict]) -> dict[str, dict]` inspecting all records. For every key seen anywhere, return `{col: {'types': sorted_type_names, 'nullable': bool}}` where type names are `type(v).__name__` (excluding `'NoneType'`), and `'nullable'` is `True` if any record omits the key OR has value `None`.",
    fnName: "infer_schema",
    starterCode: "def infer_schema(records: list[dict]) -> dict[str, dict]:\n    pass\n",
    testCases: [
      { label: "Detects nullable, missing, and mixed types", code: "recs = [{'id':1,'v':10},{'id':2,'v':None,'extra':'x'},{'id':3,'v':10.5}]\nassert infer_schema(recs) == {'id':{'types':['int'],'nullable':False},'v':{'types':['float','int'],'nullable':True},'extra':{'types':['str'],'nullable':True}}" }
    ],
    hint: "Gather `all_keys` across all records first, then loop over `(records × all_keys)` checking `k not in r or r[k] is None`!",
    partial: {
      concepts: ["Schema Discovery", "Type Union"],
      steps: [
        "Collect `keys = sorted({k for r in records for k in r})`.",
        "For each key, track `types = set()` and `nullable = False` across `records`.",
        "Mark `nullable = True` whenever `r.get(k) is None`."
      ],
      scaffold: "def infer_schema(records: list[dict]) -> dict[str, dict]:\n    keys = sorted({k for r in records for k in r})\n    out = {}\n    for k in keys:\n        ts, nullable = set(), False\n        for r in records:\n            v = r.get(k)\n            if v is None: nullable = ___\n            else: ts.add(type(v).__name__)\n        out[k] = {'types': sorted(ts), 'nullable': nullable}\n    return out\n"
    },
    solution: `def infer_schema(records: list[dict]) -> dict[str, dict]:
    keys = sorted({k for r in records for k in r})
    out = {}
    for k in keys:
        ts, nullable = set(), False
        for r in records:
            v = r.get(k)
            if v is None:
                nullable = True
            else:
                ts.add(type(v).__name__)
        out[k] = {'types': sorted(ts), 'nullable': nullable}
    return out`,
    explanation: "Inferring schema union + nullability flags before `CREATE TABLE` catches `int`/`float` or optional-key schema drift."
  },
  {
    id: "py-de-m-35",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["CDC", "Compression"],
    title: "Compress Consecutive Unchanged Telemetry States Per Device",
    prompt: "Write `compress_state_changes(events: list[dict]) -> list[dict]` given `[{'device': 'd1', 'ts': 1, 'state': 'ON'}, ...]` (possibly unsorted across devices). Sort by `ts` per device and keep only transitions where `state` changed from that device's previous event, returning kept events sorted by `(device, ts)`.",
    fnName: "compress_state_changes",
    starterCode: "def compress_state_changes(events: list[dict]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Drops redundant consecutive heartbeats per device", code: "evs = [{'device':'d1','ts':2,'state':'ON'},{'device':'d1','ts':1,'state':'ON'},{'device':'d1','ts':3,'state':'OFF'},{'device':'d1','ts':4,'state':'ON'}]\nassert compress_state_changes(evs) == [{'device':'d1','ts':1,'state':'ON'},{'device':'d1','ts':3,'state':'OFF'},{'device':'d1','ts':4,'state':'ON'}]" }
    ],
    hint: "Sort all events by `(e['device'], e['ts'])` first, then track `last_state` per device (`last.get(dev) != state`).",
    partial: {
      concepts: ["Sort by (device, ts)", "Change-Only Compression"],
      steps: [
        "Sort events by `(e['device'], e['ts'])`.",
        "Maintain `last = {}` mapping `device -> last_state`.",
        "Keep event iff `e['device'] not in last or last[e['device']] != e['state']`."
      ],
      scaffold: "def compress_state_changes(events: list[dict]) -> list[dict]:\n    last, out = {}, []\n    for e in sorted(events, key=lambda x: (x['device'], x['ts'])):\n        d, st = e['device'], e['state']\n        if d not in last or last[d] != ___:\n            last[d] = st\n            out.append(e)\n    return out\n"
    },
    solution: `def compress_state_changes(events: list[dict]) -> list[dict]:
    last, out = {}, []
    for e in sorted(events, key=lambda x: (x['device'], x['ts'])):
        d, st = e['device'], e['state']
        if d not in last or last[d] != st:
            last[d] = st
            out.append(e)
    return out`,
    explanation: "Notice `d1` reverts `ON -> OFF -> ON` — tracking per-device previous state preserves genuine state reversions while dropping duplicates."
  },
  {
    id: "py-de-m-36",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "Exercism",
    tags: ["Datetime", "Timezones"],
    title: "Convert Apache CLF Timestamps With Offsets to UTC ISO-8601",
    prompt: "Write `clf_to_utc_iso(ts_str: str) -> str` converting Apache Combined Log timestamps like `'10/Mar/2026:14:22:05 +0200'` into UTC ISO string `'2026-03-10T12:22:05Z'`.",
    fnName: "clf_to_utc_iso",
    starterCode: "def clf_to_utc_iso(ts_str: str) -> str:\n    pass\n",
    testCases: [
      { label: "Handles positive and negative timezone offsets", code: "assert clf_to_utc_iso('10/Mar/2026:14:22:05 +0200') == '2026-03-10T12:22:05Z'\nassert clf_to_utc_iso('01/Jan/2026:23:30:00 -0500') == '2026-01-02T04:30:00Z'" }
    ],
    hint: "Parse with `datetime.strptime(ts_str.strip(), '%d/%b/%Y:%H:%M:%S %z')` then convert via `.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')`.",
    partial: {
      concepts: ["datetime.strptime(%z)", "timezone.utc"],
      steps: [
        "Parse using format `'%d/%b/%Y:%H:%M:%S %z'`.",
        "Convert timezone using `.astimezone(timezone.utc)`.",
        "Format as `'%Y-%m-%dT%H:%M:%SZ'`."
      ],
      scaffold: "from datetime import datetime, timezone\ndef clf_to_utc_iso(ts_str: str) -> str:\n    dt = datetime.strptime(ts_str.strip(), '%d/%b/%Y:%H:%M:%S %z')\n    return dt.astimezone(timezone.___).strftime('%Y-%m-%dT%H:%M:%SZ')\n"
    },
    solution: `from datetime import datetime, timezone

def clf_to_utc_iso(ts_str: str) -> str:
    dt = datetime.strptime(ts_str.strip(), '%d/%b/%Y:%H:%M:%S %z')
    return dt.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')`,
    explanation: "Normalizing timezone offsets to UTC on ingestion prevents midnight partition boundary bugs across global edge servers."
  },
  {
    id: "py-de-m-37",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Statistics", "Anomaly Detection"],
    title: "Detect Z-Score Metric Anomalies",
    prompt: "Write `zscore_anomalies(vals: list[float], z_thresh: float = 2.0) -> list[tuple[int, float]]` returning `(index, value)` for elements where `abs(val - mean) / pstdev > z_thresh` (using population std dev `statistics.pstdev`). Return `[]` if `len(vals) < 2` or `pstdev == 0`.",
    fnName: "zscore_anomalies",
    starterCode: "def zscore_anomalies(vals: list[float], z_thresh: float = 2.0) -> list[tuple[int, float]]:\n    pass\n",
    testCases: [
      { label: "Detects high Z-score spike", code: "assert zscore_anomalies([10, 10, 10, 10, 10, 10, 10, 10, 10, 100], 2.0) == [(9, 100)]\nassert zscore_anomalies([5, 5, 5], 2.0) == []" }
    ],
    hint: "Compute `mu = statistics.mean(vals)` and `sd = statistics.pstdev(vals)`, guarding `sd == 0`!",
    partial: {
      concepts: ["statistics.mean & pstdev", "Zero-Variance Guard"],
      steps: [
        "Guard `len(vals) < 2`.",
        "Compute `mu = mean(vals)` and `sd = pstdev(vals)`; return `[]` if `sd == 0`.",
        "Return `[(i, v) for i, v in enumerate(vals) if abs(v - mu) / sd > z_thresh]`."
      ],
      scaffold: "from statistics import mean, pstdev\ndef zscore_anomalies(vals: list[float], z_thresh: float = 2.0) -> list[tuple[int, float]]:\n    if len(vals) < 2: return []\n    mu, sd = mean(vals), pstdev(vals)\n    if sd == 0: return []\n    return [(i, v) for i, v in enumerate(vals) if abs(v - mu) / sd > ___]\n"
    },
    solution: `from statistics import mean, pstdev

def zscore_anomalies(vals: list[float], z_thresh: float = 2.0) -> list[tuple[int, float]]:
    if len(vals) < 2:
        return []
    mu, sd = mean(vals), pstdev(vals)
    if sd == 0:
        return []
    return [(i, v) for i, v in enumerate(vals) if abs(v - mu) / sd > z_thresh]`,
    explanation: "Zero-variance guarding prevents division-by-zero when monitoring flat/constant telemetry streams."
  },
  {
    id: "py-de-m-38",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Aggregation", "Weighted Average"],
    title: "Compute Volume-Weighted Average Price (VWAP) Per Ticker",
    prompt: "Write `compute_vwap(trades: list[dict]) -> dict[str, float]` given `[{'sym': 'AAPL', 'price': 150.0, 'qty': 10}, ...]`. Return `{sym: round(sum(price*qty) / sum(qty), 4)}` skipping rows with `qty <= 0`.",
    fnName: "compute_vwap",
    starterCode: "def compute_vwap(trades: list[dict]) -> dict[str, float]:\n    pass\n",
    testCases: [
      { label: "Computes weighted price per symbol", code: "t = [{'sym':'A','price':10,'qty':100},{'sym':'A','price':20,'qty':300},{'sym':'B','price':50,'qty':0}]\nassert compute_vwap(t) == {'A': 17.5}" }
    ],
    hint: "Accumulate `[notional, qty]` per symbol using `defaultdict(lambda: [0.0, 0])` and divide at the end.",
    partial: {
      concepts: ["VWAP Accumulation", "defaultdict"],
      steps: [
        "Filter `t['qty'] > 0`.",
        "Accumulate `sum(price * qty)` and `sum(qty)` per `sym`.",
        "Divide and round to 4 decimals."
      ],
      scaffold: "from collections import defaultdict\ndef compute_vwap(trades: list[dict]) -> dict[str, float]:\n    acc = defaultdict(lambda: [0.0, 0])\n    for t in trades:\n        if t['qty'] > 0:\n            acc[t['sym']][0] += t['price'] * t['qty']\n            acc[t['sym']][1] += t['qty']\n    return {s: round(tot / ___, 4) for s, (tot, q) in acc.items()}\n"
    },
    solution: `from collections import defaultdict

def compute_vwap(trades: list[dict]) -> dict[str, float]:
    acc = defaultdict(lambda: [0.0, 0])
    for t in trades:
        if t['qty'] > 0:
            acc[t['sym']][0] += t['price'] * t['qty']
            acc[t['sym']][1] += t['qty']
    return {s: round(tot / q, 4) for s, (tot, q) in acc.items()}`,
    explanation: "Weighted averages require tracking numerator and denominator sums separately before final division."
  },
  {
    id: "py-de-m-39",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["API Pagination", "Base64"],
    title: "Keyset Cursor Pagination Encoder & Decoder",
    prompt: "Write `paginate_keyset(rows: list[dict], cursor: str | None, limit: int) -> dict` given rows sorted by `(ts, id)` (or unsorted — sort them by `(r['ts'], r['id'])`!). Decode opaque base64 JSON `cursor` (`{'ts': ..., 'id': ...}`), return the next `limit` rows with `(r['ts'], r['id']) > (c['ts'], c['id'])`, plus `'next_cursor'` (base64 string of last returned row's `(ts, id)` if more rows remain, else `None`).",
    fnName: "paginate_keyset",
    starterCode: "def paginate_keyset(rows: list[dict], cursor: str | None, limit: int) -> dict:\n    pass\n",
    testCases: [
      { label: "Multi-page cursor traversal", code: "rows = [{'ts':1,'id':2},{'ts':1,'id':1},{'ts':2,'id':1}]\np1 = paginate_keyset(rows, None, 2)\nassert p1['items'] == [{'ts':1,'id':1},{'ts':1,'id':2}] and p1['next_cursor'] is not None\np2 = paginate_keyset(rows, p1['next_cursor'], 2)\nassert p2['items'] == [{'ts':2,'id':1}] and p2['next_cursor'] is None" }
    ],
    hint: "Use `base64.urlsafe_b64encode(json.dumps({'ts': ..., 'id': ...}).encode()).decode()` and `urlsafe_b64decode`!",
    partial: {
      concepts: ["Keyset Pagination", "base64 + JSON Cursor"],
      steps: [
        "Sort `rows` by `(r['ts'], r['id'])`.",
        "If `cursor` is provided, decode JSON `c` and filter `(r['ts'], r['id']) > (c['ts'], c['id'])`.",
        "Slice `items = filtered[:limit]` and encode `next_cursor` iff `len(filtered) > limit`."
      ],
      scaffold: "import base64, json\ndef paginate_keyset(rows: list[dict], cursor: str | None, limit: int) -> dict:\n    ordered = sorted(rows, key=lambda r: (r['ts'], r['id']))\n    if cursor:\n        c = json.loads(base64.urlsafe_b64decode(cursor.encode()).decode())\n        ordered = [r for r in ordered if (r['ts'], r['id']) > (c['ts'], c['id'])]\n    items = ordered[:limit]\n    nxt = None\n    if len(ordered) > limit:\n        last = items[-1]\n        nxt = base64.urlsafe_b64encode(json.dumps({'ts': last['ts'], 'id': last['id']}).encode()).decode()\n    return {'items': items, 'next_cursor': ___}\n"
    },
    solution: `import base64
import json

def paginate_keyset(rows: list[dict], cursor: str | None, limit: int) -> dict:
    ordered = sorted(rows, key=lambda r: (r['ts'], r['id']))
    if cursor:
        c = json.loads(base64.urlsafe_b64decode(cursor.encode()).decode())
        ordered = [r for r in ordered if (r['ts'], r['id']) > (c['ts'], c['id'])]
    items = ordered[:limit]
    nxt = None
    if len(ordered) > limit:
        last = items[-1]
        nxt = base64.urlsafe_b64encode(json.dumps({'ts': last['ts'], 'id': last['id']}).encode()).decode()
    return {'items': items, 'next_cursor': nxt}`,
    explanation: "Keyset pagination prevents skipped/duplicate rows during concurrent ingestion, unlike `OFFSET` pagination."
  },
  {
    id: "py-de-m-40",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Normalization", "Entity Resolution"],
    title: "Normalize & Deduplicate Dirty US Phone Numbers",
    prompt: "Write `clean_phones(raw_phones: list[str]) -> list[str]` that strips non-digits, removes a leading `'1'` if 11 digits long, keeps only valid 10-digit numbers formatted as `'(XXX) XXX-XXXX'`, deduplicates preserving first-seen order.",
    fnName: "clean_phones",
    starterCode: "def clean_phones(raw_phones: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Normalizes formats and rejects invalid lengths", code: "src = ['+1 (415) 555-0199', '415.555.0199', '12345', '1-212-555-0100']\nassert clean_phones(src) == ['(415) 555-0199', '(212) 555-0100']" }
    ],
    hint: "Extract digits with `re.sub(r'\\D', '', s)`, strip leading `'1'` when `len == 11`, validate `len == 10`, format, and use `dict.fromkeys`.",
    partial: {
      concepts: ["re.sub(r'\\D', '')", "dict.fromkeys()"],
      steps: [
        "Strip non-digits via `re.sub(r'\\D', '', p)`.",
        "If `len(d) == 11 and d.startswith('1')`, slice `d = d[1:]`.",
        "If `len(d) == 10`, format `f'({d[:3]}) {d[3:6]}-{d[6:]}'` and deduplicate."
      ],
      scaffold: "import re\ndef clean_phones(raw_phones: list[str]) -> list[str]:\n    out = []\n    for p in raw_phones:\n        d = re.sub(r'\\D', '', p)\n        if len(d) == 11 and d.startswith('1'): d = d[1:]\n        if len(d) == 10:\n            out.append(f'({d[:3]}) {d[3:6]}-{d[6:]}')\n    return list(dict.___(out))\n"
    },
    solution: `import re

def clean_phones(raw_phones: list[str]) -> list[str]:
    out = []
    for p in raw_phones:
        d = re.sub(r'\\D', '', p)
        if len(d) == 11 and d.startswith('1'):
            d = d[1:]
        if len(d) == 10:
            out.append(f"({d[:3]}) {d[3:6]}-{d[6:]}")
    return list(dict.fromkeys(out))`,
    explanation: "Standardizing phone identifiers into E.164 or `(XXX) XXX-XXXX` canonical forms unlocks accurate CRM deduplication."
  },
  {
    id: "py-de-m-41",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Referential Integrity", "Data Quality"],
    title: "Foreign-Key Orphan Check Across Multi-Column Keys",
    prompt: "Write `find_orphan_fks(facts: list[dict], dims: list[dict], fk_cols: list[str]) -> list[dict]` returning rows from `facts` whose composite `fk_cols` tuple does NOT exist in `dims`.",
    fnName: "find_orphan_fks",
    starterCode: "def find_orphan_fks(facts: list[dict], dims: list[dict], fk_cols: list[str]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Checks multi-tenant composite foreign keys", code: "f = [{'org':'a','uid':1},{'org':'a','uid':2},{'org':'b','uid':1}]\nd = [{'org':'a','uid':1}]\nassert find_orphan_fks(f, d, ['org','uid']) == [{'org':'a','uid':2},{'org':'b','uid':1}]" }
    ],
    hint: "Build `valid = {tuple(r.get(c) for c in fk_cols) for r in dims}` and filter `facts`.",
    partial: {
      concepts: ["Composite Tuple Set", "dbt Relationships Test"],
      steps: [
        "Construct `valid_keys = {tuple(d.get(c) for c in fk_cols) for d in dims}`.",
        "Return `[f for f in facts if tuple(f.get(c) for c in fk_cols) not in valid_keys]`."
      ],
      scaffold: "def find_orphan_fks(facts: list[dict], dims: list[dict], fk_cols: list[str]) -> list[dict]:\n    valid = {tuple(d.get(c) for c in fk_cols) for d in dims}\n    return [f for f in facts if tuple(f.get(c) for c in fk_cols) not in ___]\n"
    },
    solution: `def find_orphan_fks(facts: list[dict], dims: list[dict], fk_cols: list[str]) -> list[dict]:
    valid = {tuple(d.get(c) for c in fk_cols) for d in dims}
    return [f for f in facts if tuple(f.get(c) for c in fk_cols) not in valid]`,
    explanation: "Multi-tenant warehouses enforce composite `(org_id, entity_id)` referential checks before publishing gold marts."
  },
  {
    id: "py-de-m-42",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["DAG", "Cycle Detection"],
    title: "Detect Cycles in Airflow/dbt Pipeline Graph",
    prompt: "Write `has_dag_cycle(nodes: list[str], edges: list[tuple[str, str]]) -> bool` returning `True` iff directed graph `(u, v)` contains any cycle (including self-loops `('A', 'A')`).",
    fnName: "has_dag_cycle",
    starterCode: "def has_dag_cycle(nodes: list[str], edges: list[tuple[str, str]]) -> bool:\n    pass\n",
    testCases: [
      { label: "Detects cycle and allows valid diamond DAG", code: "assert has_dag_cycle(['A','B','C'], [('A','B'),('B','C'),('C','A')]) is True\nassert has_dag_cycle(['A','B','C','D'], [('A','B'),('A','C'),('B','D'),('C','D')]) is False\nassert has_dag_cycle(['A'], [('A','A')]) is True" }
    ],
    hint: "Use Kahn's topological BFS (`in_deg == 0` queue) and check `visited_count != len(nodes)` (making sure edges referencing nodes not in `nodes` or duplicate edges don't miscount!).",
    partial: {
      concepts: ["Kahn's Algorithm", "Topological Sort"],
      steps: [
        "Build `adj` and `indeg` for all `nodes` (deduplicate `set(edges)` first!).",
        "Push all nodes with `indeg == 0` onto `deque`.",
        "Pop, count `visited`, decrement neighbors; return `visited != len(nodes)`."
      ],
      scaffold: "from collections import defaultdict, deque\ndef has_dag_cycle(nodes: list[str], edges: list[tuple[str, str]]) -> bool:\n    adj, indeg = defaultdict(list), {n: 0 for n in nodes}\n    for u, v in set(edges):\n        adj[u].append(v)\n        indeg[v] = indeg.get(v, 0) + 1\n    q = deque(n for n, d in indeg.items() if d == 0)\n    seen = 0\n    while q:\n        u = q.popleft(); seen += 1\n        for v in adj[u]:\n            indeg[v] -= 1\n            if indeg[v] == 0: q.append(v)\n    return seen != len(___)\n"
    },
    solution: `from collections import defaultdict, deque

def has_dag_cycle(nodes: list[str], edges: list[tuple[str, str]]) -> bool:
    adj = defaultdict(list)
    indeg = {n: 0 for n in nodes}
    for u, v in set(edges):
        adj[u].append(v)
        indeg[v] = indeg.get(v, 0) + 1
    q = deque(n for n, d in indeg.items() if d == 0)
    seen = 0
    while q:
        u = q.popleft()
        seen += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return seen != len(indeg)`,
    explanation: "Deduplicating `set(edges)` prevents duplicate dependencies from inflating `indeg` and falsely triggering cycle errors."
  },
  {
    id: "py-de-m-43",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Retention", "Time Series"],
    title: "Compute Rolling 7-Day Active Users (WAU) Over Daily Events",
    prompt: "Write `rolling_wau(events: list[tuple[str, int]]) -> dict[str, int]` given `(YYYY-MM-DD, user_id)` pairs. For every distinct date present in `events`, compute count of distinct `user_id`s active within `[dt - 6 days, dt]` inclusive, sorted by date.",
    fnName: "rolling_wau",
    starterCode: "def rolling_wau(events: list[tuple[str, int]]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Slides 7-day distinct window", code: "evs = [('2026-03-01',1),('2026-03-01',2),('2026-03-04',3),('2026-03-08',2)]\nassert rolling_wau(evs) == {'2026-03-01': 2, '2026-03-04': 3, '2026-03-08': 2}" }
    ],
    hint: "Group users per date first (`by_dt[date.fromisoformat(d)].add(u)`), then slide a deque of `(dt, user_set)` or check `cur - d <= timedelta(days=6)`!",
    partial: {
      concepts: ["Date Indexing", "Sliding Distinct Window"],
      steps: [
        "Map each date `date.fromisoformat(d)` to its `set` of users.",
        "For each sorted date `d`, union sets of dates `x` where `timedelta(0) <= d - x <= timedelta(days=6)`.",
        "Store `d.isoformat(): len(union_set)`."
      ],
      scaffold: "from collections import defaultdict\nfrom datetime import date, timedelta\ndef rolling_wau(events: list[tuple[str, int]]) -> dict[str, int]:\n    by_d = defaultdict(set)\n    for d, u in events: by_d[date.fromisoformat(d)].add(u)\n    days = sorted(by_d)\n    out = {}\n    for d in days:\n        u = set()\n        for x in days:\n            if timedelta(0) <= d - x <= timedelta(days=___): u.update(by_d[x])\n        out[d.isoformat()] = len(u)\n    return out\n"
    },
    solution: `from collections import defaultdict
from datetime import date, timedelta

def rolling_wau(events: list[tuple[str, int]]) -> dict[str, int]:
    by_d = defaultdict(set)
    for d, u in events:
        by_d[date.fromisoformat(d)].add(u)
    days = sorted(by_d)
    out = {}
    for d in days:
        u = set()
        for x in days:
            if timedelta(0) <= d - x <= timedelta(days=6):
                u.update(by_d[x])
        out[d.isoformat()] = len(u)
    return out`,
    explanation: "Notice on `2026-03-08`, user `1` from `2026-03-01` (`7` days earlier) drops out of the 7-day `[Mar 2..Mar 8]` window."
  },
  {
    id: "py-de-m-44",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Parsing", "Logfmt"],
    title: "Parse Logfmt Key-Value Lines With Quoted Values",
    prompt: "Write `parse_logfmt(line: str) -> dict[str, str]` parsing lines like `ts=2026-03-01 level=info msg=\"request served\" status=200` (quoted values may contain spaces!).",
    fnName: "parse_logfmt",
    starterCode: "def parse_logfmt(line: str) -> dict[str, str]:\n    pass\n",
    testCases: [
      { label: "Handles quoted strings with spaces", code: "s = 'level=warn msg=\"slow query detected\" ms=420 host=db-1'\nassert parse_logfmt(s) == {'level':'warn','msg':'slow query detected','ms':'420','host':'db-1'}" }
    ],
    hint: "Match `(key, quoted_or_unquoted)` via `re.findall(r'([a-zA-Z0-9_.-]+)=(?:\"([^\"]*)\"|(\\S+))', line)`!",
    partial: {
      concepts: ["Regex Alternation", "Logfmt Parser"],
      steps: [
        "Match `key=\"...\"` OR `key=nonspace`.",
        "Pick whichever capture group matched (`q or uq`).",
        "Return dict mapping `key -> val`."
      ],
      scaffold: "import re\n_RE = re.compile(r'([a-zA-Z0-9_.-]+)=(?:\"([^\"]*)\"|(\\S+))')\ndef parse_logfmt(line: str) -> dict[str, str]:\n    return {k: (q if ___ else uq) for k, q, uq in _RE.findall(line)}\n"
    },
    solution: `import re

_RE = re.compile(r'([a-zA-Z0-9_.-]+)=(?:"([^"]*)"|(\\S+))')

def parse_logfmt(line: str) -> dict[str, str]:
    out = {}
    for k, q, uq in _RE.findall(line):
        out[k] = q if uq == '' else uq
    return out`,
    explanation: "Alternating `\"([^\"]*)\"|(\\S+)` cleanly handles both quoted multi-word messages and empty quoted values `msg=\"\"`."
  },
  {
    id: "py-de-m-45",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Similarity", "Entity Resolution"],
    title: "Compute Jaccard Similarity for Record Linkage",
    prompt: "Write `jaccard(a: set, b: set) -> float` returning `len(a & b) / len(a | b)` rounded to 4 decimals (return `1.0` if both sets are empty!).",
    fnName: "jaccard",
    starterCode: "def jaccard(a: set, b: set) -> float:\n    pass\n",
    testCases: [
      { label: "Standard and empty sets", code: "assert jaccard({'a','b','c'}, {'b','c','d'}) == 0.5\nassert jaccard(set(), set()) == 1.0\nassert jaccard({'a'}, set()) == 0.0" }
    ],
    hint: "Handle `if not a and not b: return 1.0` before computing `round(len(a & b) / len(a | b), 4)`.",
    partial: {
      concepts: ["Set Intersection & Union", "Jaccard Index"],
      steps: [
        "Return `1.0` if both `a` and `b` are empty.",
        "Divide `len(a & b) / len(a | b)` and round to 4 decimals."
      ],
      scaffold: "def jaccard(a: set, b: set) -> float:\n    if not a and not b: return 1.0\n    return round(len(a & b) / len(___), 4)\n"
    },
    solution: `def jaccard(a: set, b: set) -> float:
    if not a and not b:
        return 1.0
    return round(len(a & b) / len(a | b), 4)`,
    explanation: "Token Jaccard similarity powers fuzzy product/company entity matching in master data management pipelines."
  },
  {
    id: "py-de-m-46",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["JSON", "Deep Merge"],
    title: "Deep Merge Nested Config / CDC Patch Dictionaries",
    prompt: "Write `deep_merge(base: dict, patch: dict) -> dict` returning a NEW dictionary where nested `dict` keys are merged recursively, while scalar/list keys in `patch` overwrite `base` (and `None` in `patch` overwrites to `None`). Do NOT mutate inputs.",
    fnName: "deep_merge",
    starterCode: "def deep_merge(base: dict, patch: dict) -> dict:\n    pass\n",
    testCases: [
      { label: "Recursive merge without mutating base", code: "b = {'db':{'host':'h1','port':5432},'tags':['a']}\np = {'db':{'port':5433,'ssl':True},'tags':['b']}\nres = deep_merge(b, p)\nassert res == {'db':{'host':'h1','port':5433,'ssl':True},'tags':['b']}\nassert b['db']['port'] == 5432" }
    ],
    hint: "Copy `base` (`out = dict(base)` or recursive copy), and when BOTH `out.get(k)` and `v` are `dict`, set `out[k] = deep_merge(out[k], v)`!",
    partial: {
      concepts: ["Immutable Recursive Merge"],
      steps: [
        "Copy `base` values deeply so nested dicts aren't aliased.",
        "For `k, v` in `patch`: if both `out.get(k)` and `v` are `dict`, recurse; else copy `v`."
      ],
      scaffold: "def deep_merge(base: dict, patch: dict) -> dict:\n    out = {k: (deep_merge(v, {}) if isinstance(v, dict) else v) for k, v in base.items()}\n    for k, v in patch.items():\n        if isinstance(v, dict) and isinstance(out.get(k), dict):\n            out[k] = deep_merge(out[k], ___)\n        else:\n            out[k] = deep_merge(v, {}) if isinstance(v, dict) else v\n    return out\n"
    },
    solution: `def deep_merge(base: dict, patch: dict) -> dict:
    out = {k: (deep_merge(v, {}) if isinstance(v, dict) else v) for k, v in base.items()}
    for k, v in patch.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = deep_merge(out[k], v)
        else:
            out[k] = deep_merge(v, {}) if isinstance(v, dict) else v
    return out`,
    explanation: "Recursive deep-merging applies environment overrides and partial CDC JSON patches cleanly without aliasing."
  },
  {
    id: "py-de-m-47",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Partitioning", "Load Balancing"],
    title: "Balanced N-Way Round-Robin / Quantile Partition Split",
    prompt: "Write `split_balanced(items: list, n: int) -> list[list]` that splits sorted/ordered `items` into `n` contiguous chunks whose lengths differ by at most `1` (the first `len % n` chunks get 1 extra item!).",
    fnName: "split_balanced",
    starterCode: "def split_balanced(items: list, n: int) -> list[list]:\n    pass\n",
    testCases: [
      { label: "Balances remainder across first chunks", code: "assert split_balanced([1,2,3,4,5,6,7], 3) == [[1,2,3],[4,5],[6,7]]\nassert split_balanced([1,2], 4) == [[1],[2],[],[]]" }
    ],
    hint: "Compute `q, rem = divmod(len(items), n)`; slice chunk `i` with size `q + (1 if i < rem else 0)`!",
    partial: {
      concepts: ["divmod()", "Balanced Range Partitioning"],
      steps: [
        "Compute `q, rem = divmod(len(items), n)`.",
        "Walk index `idx = 0`, stepping `step = q + (1 if i < rem else 0)`."
      ],
      scaffold: "def split_balanced(items: list, n: int) -> list[list]:\n    q, rem = divmod(len(items), n)\n    out, idx = [], 0\n    for i in range(n):\n        step = q + (1 if i < ___ else 0)\n        out.append(items[idx:idx + step])\n        idx += step\n    return out\n"
    },
    solution: `def split_balanced(items: list, n: int) -> list[list]:
    q, rem = divmod(len(items), n)
    out, idx = [], 0
    for i in range(n):
        step = q + (1 if i < rem else 0)
        out.append(items[idx:idx + step])
        idx += step
    return out`,
    explanation: "Equalizing partition sizes (`divmod`) avoids trailing straggler Spark/worker tasks compared to naive `ceil(len/n)` chunking."
  },
  {
    id: "py-de-m-48",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "DataLemur",
    tags: ["Streaming", "Invariants"],
    title: "Count Out-of-Order Events Against High-Water Mark",
    prompt: "Write `count_out_of_order(timestamps: list[int]) -> int` that scans `timestamps` left-to-right maintaining the maximum timestamp seen so far (`hwm`). Count how many elements are strictly less than `hwm` at arrival time.",
    fnName: "count_out_of_order",
    starterCode: "def count_out_of_order(timestamps: list[int]) -> int:\n    pass\n",
    testCases: [
      { label: "Counts elements below running max", code: "assert count_out_of_order([10, 12, 11, 15, 13, 14]) == 3\nassert count_out_of_order([1, 2, 3]) == 0\nassert count_out_of_order([]) == 0" }
    ],
    hint: "Track `hwm = timestamps[0]` and increment `late` whenever `ts < hwm`; otherwise update `hwm = ts`.",
    partial: {
      concepts: ["High-Water Mark Scan", "O(n) O(1) Space"],
      steps: [
        "Return `0` if empty.",
        "Maintain `hwm`; if `t < hwm`, increment counter, else update `hwm = t`."
      ],
      scaffold: "def count_out_of_order(timestamps: list[int]) -> int:\n    if not timestamps: return 0\n    hwm, late = timestamps[0], 0\n    for t in timestamps[1:]:\n        if t < hwm: late += 1\n        else: hwm = ___\n    return late\n"
    },
    solution: `def count_out_of_order(timestamps: list[int]) -> int:
    if not timestamps:
        return 0
    hwm, late = timestamps[0], 0
    for t in timestamps[1:]:
        if t < hwm:
            late += 1
        else:
            hwm = t
    return late`,
    explanation: "Measuring out-of-order arrival rate informs Kafka/Flink watermark slack tuning."
  },
  {
    id: "py-de-m-49",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "Exercism",
    tags: ["SQL", "Codegen"],
    title: "Build Parameterized Bulk SQL Upsert Statement",
    prompt: "Write `build_upsert_sql(table: str, cols: list[str], pk: str) -> str` returning Postgres-style parameterized SQL: `'INSERT INTO <table> (<c1>, <c2>) VALUES (%s, %s) ON CONFLICT (<pk>) DO UPDATE SET <non_pk1>=EXCLUDED.<non_pk1>, ...'` (excluding `pk` from `DO UPDATE SET`).",
    fnName: "build_upsert_sql",
    starterCode: "def build_upsert_sql(table: str, cols: list[str], pk: str) -> str:\n    pass\n",
    testCases: [
      { label: "Builds valid ON CONFLICT statement", code: "assert build_upsert_sql('users', ['id', 'email', 'tier'], 'id') == 'INSERT INTO users (id, email, tier) VALUES (%s, %s, %s) ON CONFLICT (id) DO UPDATE SET email=EXCLUDED.email, tier=EXCLUDED.tier'" }
    ],
    hint: "Join column list, `%s` placeholders (`', '.join(['%s'] * len(cols))`), and `[f'{c}=EXCLUDED.{c}' for c in cols if c != pk]`.",
    partial: {
      concepts: ["Parameterized SQL Generation", "ON CONFLICT Upsert"],
      steps: [
        "Format `col_list = ', '.join(cols)` and `placeholders = ', '.join(['%s'] * len(cols))`.",
        "Build `updates = ', '.join(f'{c}=EXCLUDED.{c}' for c in cols if c != pk)`.",
        "Combine into the exact `INSERT INTO ... ON CONFLICT ... DO UPDATE SET ...` string."
      ],
      scaffold: "def build_upsert_sql(table: str, cols: list[str], pk: str) -> str:\n    c_str = ', '.join(cols)\n    ph = ', '.join(['%s'] * len(cols))\n    upd = ', '.join(f'{c}=EXCLUDED.{c}' for c in cols if c != ___)\n    return f'INSERT INTO {table} ({c_str}) VALUES ({ph}) ON CONFLICT ({pk}) DO UPDATE SET {upd}'\n"
    },
    solution: `def build_upsert_sql(table: str, cols: list[str], pk: str) -> str:
    c_str = ', '.join(cols)
    ph = ', '.join(['%s'] * len(cols))
    upd = ', '.join(f"{c}=EXCLUDED.{c}" for c in cols if c != pk)
    return f"INSERT INTO {table} ({c_str}) VALUES ({ph}) ON CONFLICT ({pk}) DO UPDATE SET {upd}"`,
    explanation: "Generating parameterized `%s` statements avoids SQL injection while enabling fast batch `executemany` upserts."
  },
  {
    id: "py-de-m-50",
    lang: "python",
    track: "de",
    diff: "medium",
    style: "LeetCode",
    tags: ["Compression", "Columnar"],
    title: "Dictionary Encoding & Decoding for Columnar Storage",
    prompt: "Write `dict_encode(values: list[str]) -> tuple[list[str], list[int]]` returning `(dictionary, codes)` where `dictionary` contains unique values sorted by frequency DESC then value ASC (so hottest strings get smallest integer codes `0, 1, ...`), and `codes` maps each element of `values` to its integer index in `dictionary`.",
    fnName: "dict_encode",
    starterCode: "def dict_encode(values: list[str]) -> tuple[list[str], list[int]]:\n    pass\n",
    testCases: [
      { label: "Encodes most frequent values with smallest codes", code: "d, c = dict_encode(['EU', 'US', 'US', 'APAC', 'US', 'EU'])\nassert d == ['US', 'EU', 'APAC']\nassert c == [1, 0, 0, 2, 0, 1]\nassert [d[i] for i in c] == ['EU', 'US', 'US', 'APAC', 'US', 'EU']" }
    ],
    hint: "Count frequencies with `Counter(values)`, sort unique keys by `(-freq, val)` to form `dictionary`, build `idx = {v: i for i, v in enumerate(dictionary)}`, and encode!",
    partial: {
      concepts: ["Dictionary Compression", "Parquet Encoding"],
      steps: [
        "Count occurrences with `Counter(values)`.",
        "Sort keys by `(-count, key)` into `dictionary`.",
        "Map each input value via `{val: i for i, val in enumerate(dictionary)}`."
      ],
      scaffold: "from collections import Counter\ndef dict_encode(values: list[str]) -> tuple[list[str], list[int]]:\n    cnt = Counter(values)\n    dictionary = sorted(cnt.keys(), key=lambda k: (-cnt[k], ___))\n    idx = {v: i for i, v in enumerate(dictionary)}\n    return dictionary, [idx[v] for v in values]\n"
    },
    solution: `from collections import Counter

def dict_encode(values: list[str]) -> tuple[list[str], list[int]]:
    cnt = Counter(values)
    dictionary = sorted(cnt.keys(), key=lambda k: (-cnt[k], k))
    idx = {v: i for i, v in enumerate(dictionary)}
    return dictionary, [idx[v] for v in values]`,
    explanation: "Assigning lowest bit-width codes (`0, 1, ...`) to the highest-frequency strings maximizes bit-packing compression in Parquet/Arrow."
  }
];

