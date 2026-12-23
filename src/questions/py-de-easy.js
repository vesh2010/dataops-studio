module.exports = [
  {
    id: "py-de-e-01",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Deduplication", "Lists"],
    title: "Deduplicate Event IDs Preserving Order",
    prompt: "Write `dedupe_events(events: list[str]) -> list[str]` that removes duplicate event IDs while preserving the exact order of first appearance.",
    fnName: "dedupe_events",
    starterCode: "def dedupe_events(events: list[str]) -> list[str]:\n    # Your code here\n    pass\n",
    testCases: [
      { label: "Preserves first-seen order", code: "assert dedupe_events(['e2', 'e1', 'e2', 'e3', 'e1']) == ['e2', 'e1', 'e3']" },
      { label: "Empty input", code: "assert dedupe_events([]) == []" },
      { label: "All unique", code: "assert dedupe_events(['a', 'b', 'c']) == ['a', 'b', 'c']" }
    ],
    hint: "Use `dict.fromkeys(events)` (or track a `seen` `set` while iterating) — Python `dict` preserves insertion order in O(n) time.",
    partial: {
      concepts: ["set()", "Insertion-Order Preservation"],
      steps: [
        "Maintain a `seen = set()` and `out = []`.",
        "For each item in `events`, if not in `seen`, add to both `seen` and `out`.",
        "Return `out`."
      ],
      scaffold: "def dedupe_events(events: list[str]) -> list[str]:\n    seen = set()\n    out = []\n    for e in events:\n        if e not in ___:\n            seen.add(e)\n            out.append(___)\n    return out\n"
    },
    solution: `def dedupe_events(events: list[str]) -> list[str]:
    return list(dict.fromkeys(events))`,
    explanation: "`list(dict.fromkeys(events))` runs in O(n) and preserves first-seen insertion order unlike `list(set(events))`."
  },
  {
    id: "py-de-e-02",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Strings", "Schema Normalization"],
    title: "Normalize Column Headers to snake_case",
    prompt: "Write `normalize_columns(cols: list[str]) -> list[str]` that strips whitespace, lowercases, replaces spaces or hyphens (`' '` or `'-'`) with `'_'`, and collapses repeated underscores `'__'` into single `'_'`.",
    fnName: "normalize_columns",
    starterCode: "def normalize_columns(cols: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Mixed spaces and hyphens", code: "assert normalize_columns([' First Name ', 'Order-ID', 'Total  Amount']) == ['first_name', 'order_id', 'total_amount']" },
      { label: "Leading/trailing symbols", code: "assert normalize_columns(['-user--name-']) == ['user_name']" }
    ],
    hint: "Use `re.sub(r'[\\s-]+', '_', col.strip().lower()).strip('_')` to normalize separators cleanly.",
    partial: {
      concepts: ["re.sub()", "String Cleaning"],
      steps: [
        "Strip outer whitespace and lowercase each column.",
        "Replace runs of spaces or hyphens with a single `_`.",
        "Strip any leading/trailing `_`."
      ],
      scaffold: "import re\ndef normalize_columns(cols: list[str]) -> list[str]:\n    return [re.sub(r'___', '_', c.strip().lower()).strip('_') for c in cols]\n"
    },
    solution: `import re

def normalize_columns(cols: list[str]) -> list[str]:
    return [re.sub(r'[\\s_-]+', '_', c.strip().lower()).strip('_') for c in cols]`,
    explanation: "Standardizing raw CSV/Excel column headers to `snake_case` prevents downstream SQL warehouse quoting issues."
  },
  {
    id: "py-de-e-03",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Batching", "Generators"],
    title: "Split Records Into Fixed-Size Warehouse Batches",
    prompt: "Write `chunk_records(records: list, batch_size: int) -> list[list]` that splits `records` into consecutive chunks of length `batch_size` (the last chunk may be shorter). Raise `ValueError` if `batch_size <= 0`.",
    fnName: "chunk_records",
    starterCode: "def chunk_records(records: list, batch_size: int) -> list[list]:\n    pass\n",
    testCases: [
      { label: "Uneven split", code: "assert chunk_records([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]" },
      { label: "Empty records", code: "assert chunk_records([], 3) == []" },
      { label: "Invalid batch size", code: "raised = False\ntry:\n    chunk_records([1], 0)\nexcept ValueError:\n    raised = True\nassert raised" }
    ],
    hint: "Validate `batch_size <= 0` first, then slice `[records[i:i + batch_size] for i in range(0, len(records), batch_size)]`.",
    partial: {
      concepts: ["List Slicing", "range(start, stop, step)"],
      steps: [
        "Raise `ValueError` if `batch_size <= 0`.",
        "Step `i` from `0` to `len(records)` by `batch_size`.",
        "Collect `records[i:i + batch_size]`."
      ],
      scaffold: "def chunk_records(records: list, batch_size: int) -> list[list]:\n    if batch_size <= 0:\n        raise ValueError('batch_size must be positive')\n    return [records[___:___] for i in range(0, len(records), batch_size)]\n"
    },
    solution: `def chunk_records(records: list, batch_size: int) -> list[list]:
    if batch_size <= 0:
        raise ValueError("batch_size must be positive")
    return [records[i:i + batch_size] for i in range(0, len(records), batch_size)]`,
    explanation: "Micro-batching API writes (`bulk_insert`, SQS `SendMessageBatch`) respects endpoint payload limits."
  },
  {
    id: "py-de-e-04",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Dictionaries", "JSON"],
    title: "Safe Nested Dictionary Lookup With Default",
    prompt: "Write `deep_get(doc: dict, path: str, default=None)` that navigates dot-separated keys (e.g. `'user.profile.country'`) in nested dictionaries, returning `default` if any key is missing or an intermediate value is not a `dict`.",
    fnName: "deep_get",
    starterCode: "def deep_get(doc: dict, path: str, default=None):\n    pass\n",
    testCases: [
      { label: "Existing nested path", code: "assert deep_get({'user': {'profile': {'country': 'US'}}}, 'user.profile.country') == 'US'" },
      { label: "Missing intermediate key", code: "assert deep_get({'user': {}}, 'user.profile.country', 'N/A') == 'N/A'" },
      { label: "Non-dict intermediate value", code: "assert deep_get({'user': 'bob'}, 'user.profile', 'fallback') == 'fallback'" }
    ],
    hint: "Iterate over `path.split('.')`; at each step check `isinstance(cur, dict) and key in cur`.",
    partial: {
      concepts: ["isinstance(cur, dict)", "Path Traversal"],
      steps: [
        "Set `cur = doc`.",
        "Loop `for key in path.split('.')`: check `isinstance(cur, dict) and key in cur`.",
        "Return `default` on mismatch; return `cur` at the end."
      ],
      scaffold: "def deep_get(doc: dict, path: str, default=None):\n    cur = doc\n    for key in path.split('.'):\n        if isinstance(cur, ___) and key in cur:\n            cur = cur[___]\n        else:\n            return default\n    return cur\n"
    },
    solution: `def deep_get(doc: dict, path: str, default=None):
    cur = doc
    for key in path.split('.'):
        if isinstance(cur, dict) and key in cur:
            cur = cur[key]
        else:
            return default
    return cur`,
    explanation: "Guarding `isinstance(cur, dict)` prevents `TypeError` or `AttributeError` when semi-structured webhook payloads change type unexpectedly."
  },
  {
    id: "py-de-e-05",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Aggregation", "Dictionaries"],
    title: "Sum Event Revenue Per Region Ignoring Invalid Rows",
    prompt: "Write `sum_revenue(rows: list[dict]) -> dict[str, float]` given rows like `{'region': 'US', 'amount': 12.5}`. Skip rows where `'region'` is empty/None or `'amount'` is None or `< 0`. Round each region's total to 2 decimals.",
    fnName: "sum_revenue",
    starterCode: "def sum_revenue(rows: list[dict]) -> dict[str, float]:\n    pass\n",
    testCases: [
      { label: "Filters invalid and aggregates", code: "data = [{'region':'US','amount':10.125},{'region':'US','amount':5.0},{'region':'','amount':99},{'region':'EU','amount':-5},{'region':'EU','amount':None},{'region':'EU','amount':20.0}]\nassert sum_revenue(data) == {'US': 15.12, 'EU': 20.0}" },
      { label: "Empty input", code: "assert sum_revenue([]) == {}" }
    ],
    hint: "Use `collections.defaultdict(float)`, guard `region` truthiness and `amount is not None and amount >= 0`, then `round(v, 2)` at the end.",
    partial: {
      concepts: ["defaultdict(float)", "Null & Negative Guards"],
      steps: [
        "Initialize `totals = defaultdict(float)`.",
        "Skip rows missing valid `region` or with `amount is None or amount < 0`.",
        "Return `{k: round(v, 2) for k, v in totals.items()}`."
      ],
      scaffold: "from collections import defaultdict\ndef sum_revenue(rows: list[dict]) -> dict[str, float]:\n    totals = defaultdict(float)\n    for r in rows:\n        reg, amt = r.get('region'), r.get('amount')\n        if reg and ___:\n            totals[reg] += amt\n    return {k: round(v, 2) for k, v in totals.items()}\n"
    },
    solution: `from collections import defaultdict

def sum_revenue(rows: list[dict]) -> dict[str, float]:
    totals = defaultdict(float)
    for r in rows:
        reg, amt = r.get('region'), r.get('amount')
        if reg and amt is not None and amt >= 0:
            totals[reg] += amt
    return {k: round(v, 2) for k, v in totals.items()}`,
    explanation: "Checking `amt is not None` explicitly preserves `0.0` amounts while rejecting `None` and negatives."
  },
  {
    id: "py-de-e-06",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "Exercism",
    tags: ["PII", "Privacy"],
    title: "Redact PII Emails Before Bronze-to-Silver Load",
    prompt: "Write `mask_email(email: str) -> str` that keeps the first character of the local part, replaces remaining local-part characters with `'*'` (always at least 1 `'*'` if local part has length 1, or exact `len(local)-1` stars if length > 1? Wait: keep first char + `'***'` fixed? Let's specify exact rule: keep first char of local part + `'***'` + `'@'` + full domain! e.g. `'alice@acme.io'` -> `'a***@acme.io'`, `'x@acme.io'` -> `'x***@acme.io'`). Lowercase the output.",
    fnName: "mask_email",
    starterCode: "def mask_email(email: str) -> str:\n    pass\n",
    testCases: [
      { label: "Standard email", code: "assert mask_email('Alice@Acme.IO') == 'a***@acme.io'" },
      { label: "Single-char local part", code: "assert mask_email('x@example.org') == 'x***@example.org'" }
    ],
    hint: "Split `email.strip().lower()` on `'@'` into `local, domain` and format `f\"{local[0]}***@{domain}\"`.",
    partial: {
      concepts: ["str.split('@', 1)", "PII Redaction"],
      steps: [
        "Normalize with `.strip().lower()`.",
        "Split into `local, domain = clean.split('@', 1)`.",
        "Return `f'{local[0]}***@{domain}'`."
      ],
      scaffold: "def mask_email(email: str) -> str:\n    local, domain = email.strip().lower().split('@', 1)\n    return f'{___}***@{___}'\n"
    },
    solution: `def mask_email(email: str) -> str:
    local, domain = email.strip().lower().split('@', 1)
    return f"{local[0]}***@{domain}"`,
    explanation: "Fixed-length masking (`***`) hides even the length of the local username while retaining domain analytics."
  },
  {
    id: "py-de-e-07",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Data Quality", "Validation"],
    title: "Split Ingestion Batch Into Valid & Dead-Letter Queue",
    prompt: "Write `route_dlq(records: list[dict], required: list[str]) -> tuple[list[dict], list[dict]]` returning `(valid, dlq)`. A record is valid iff EVERY key in `required` is present and its value is not `None` and not `''`.",
    fnName: "route_dlq",
    starterCode: "def route_dlq(records: list[dict], required: list[str]) -> tuple[list[dict], list[dict]]:\n    pass\n",
    testCases: [
      { label: "Splits valid and DLQ", code: "recs = [{'id':1,'ts':'2026'},{'id':2,'ts':''},{'id':0,'ts':'2026'},{'ts':'2026'}]\nv, d = route_dlq(recs, ['id','ts'])\nassert v == [{'id':1,'ts':'2026'},{'id':0,'ts':'2026'}]\nassert len(d) == 2" }
    ],
    hint: "Note `id = 0` IS valid (`0` is falsy in Python, so do NOT write `if r.get(k)`!). Explicitly check `k in r and r[k] is not None and r[k] != ''`.",
    partial: {
      concepts: ["all()", "Falsy 0 Trap"],
      steps: [
        "Define `valid = []`, `dlq = []`.",
        "Check `all(k in r and r[k] is not None and r[k] != '' for k in required)`.",
        "Append to `valid` or `dlq` accordingly."
      ],
      scaffold: "def route_dlq(records: list[dict], required: list[str]) -> tuple[list[dict], list[dict]]:\n    valid, dlq = [], []\n    for r in records:\n        if all(k in r and r[k] is not ___ and r[k] != '' for k in required):\n            valid.append(r)\n        else:\n            dlq.append(r)\n    return valid, dlq\n"
    },
    solution: `def route_dlq(records: list[dict], required: list[str]) -> tuple[list[dict], list[dict]]:
    valid, dlq = [], []
    for r in records:
        if all(k in r and r[k] is not None and r[k] != '' for k in required):
            valid.append(r)
        else:
            dlq.append(r)
    return valid, dlq`,
    explanation: "Explicit `is not None and != ''` keeps legitimate `0` or `False` values out of the dead-letter queue."
  },
  {
    id: "py-de-e-08",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Datetime", "Partitioning"],
    title: "Generate Hive S3 Partition Paths From ISO Timestamps",
    prompt: "Write `hive_partition_path(prefix: str, iso_ts: str) -> str` that parses an ISO timestamp like `'2026-03-05T14:22:10Z'` (or without `Z`) and returns `'<prefix>/year=YYYY/month=MM/day=DD/hour=HH'` (stripping any trailing `'/'` on `prefix`).",
    fnName: "hive_partition_path",
    starterCode: "def hive_partition_path(prefix: str, iso_ts: str) -> str:\n    pass\n",
    testCases: [
      { label: "With trailing Z and slash", code: "assert hive_partition_path('s3://lake/events/', '2026-03-05T07:09:10Z') == 's3://lake/events/year=2026/month=03/day=05/hour=07'" },
      { label: "Without Z", code: "assert hive_partition_path('gs://bkt/raw', '2026-12-31T23:00:00') == 'gs://bkt/raw/year=2026/month=12/day=31/hour=23'" }
    ],
    hint: "Replace trailing `'Z'` with `'+00:00'` (or strip `'Z'`) before `datetime.fromisoformat(...)`, then format `%Y`, `%m`, `%d`, `%H`.",
    partial: {
      concepts: ["datetime.fromisoformat()", "Hive Partitioning"],
      steps: [
        "Strip trailing `'Z'` (or replace with `'+00:00'`) and parse via `datetime.fromisoformat`.",
        "Strip trailing `'/'` from `prefix`.",
        "Return `f'{base}/year={dt:%Y}/month={dt:%m}/day={dt:%d}/hour={dt:%H}'`."
      ],
      scaffold: "from datetime import datetime\ndef hive_partition_path(prefix: str, iso_ts: str) -> str:\n    dt = datetime.fromisoformat(iso_ts.rstrip('Z'))\n    return f\"{prefix.rstrip('/')}/year={dt:%Y}/month=___/day=___/hour=___\"\n"
    },
    solution: `from datetime import datetime

def hive_partition_path(prefix: str, iso_ts: str) -> str:
    dt = datetime.fromisoformat(iso_ts.rstrip('Z'))
    return f"{prefix.rstrip('/')}/year={dt:%Y}/month={dt:%m}/day={dt:%d}/hour={dt:%H}"`,
    explanation: "Zero-padded `year=.../month=.../day=.../hour=...` paths enable Spark/Athena/Trino partition pruning."
  },
  {
    id: "py-de-e-09",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Strings", "Parsing"],
    title: "Parse Currency Strings Into Floats",
    prompt: "Write `parse_currency(values: list[str]) -> list[float]` that converts dirty currency strings like `'$1,234.50'`, `'($40.00)'` (accounting negative!), `' 85 '` into floats (`[1234.5, -40.0, 85.0]`).",
    fnName: "parse_currency",
    starterCode: "def parse_currency(values: list[str]) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Commas, dollars, and negative parens", code: "assert parse_currency(['$1,234.50', '($40.00)', ' 85 ', '-$12.25']) == [1234.5, -40.0, 85.0, -12.25]" }
    ],
    hint: "If the stripped string starts with `'('` and ends with `')'`, mark `neg = True` and strip the parentheses before removing `'$'`, `','`, and spaces.",
    partial: {
      concepts: ["Accounting Negatives", "String Sanitization"],
      steps: [
        "Trim whitespace; check if wrapped in `(...)` -> negate sign.",
        "Strip `$` and `,` characters.",
        "Cast to `float` and apply sign."
      ],
      scaffold: "def parse_currency(values: list[str]) -> list[float]:\n    out = []\n    for v in values:\n        s = v.strip()\n        neg = s.startswith('(') and s.endswith(')')\n        s = s.strip('()').replace('$', '').replace(',', '').strip()\n        out.append(-float(s) if ___ else float(s))\n    return out\n"
    },
    solution: `def parse_currency(values: list[str]) -> list[float]:
    out = []
    for v in values:
        s = v.strip()
        neg = s.startswith('(') and s.endswith(')')
        s = s.strip('()').replace('$', '').replace(',', '').strip()
        out.append(-float(s) if neg else float(s))
    return out`,
    explanation: "Financial ERP CSV exports frequently represent refunds/debits in parentheses `($40.00)` rather than minus signs."
  },
  {
    id: "py-de-e-10",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Collections", "Top-K"],
    title: "Top K Most Frequent Event Types",
    prompt: "Write `top_events(events: list[str], k: int) -> list[tuple[str, int]]` returning the `k` most frequent event names as `(name, count)` tuples, sorted by count descending and ties broken alphabetically ascending.",
    fnName: "top_events",
    starterCode: "def top_events(events: list[str], k: int) -> list[tuple[str, int]]:\n    pass\n",
    testCases: [
      { label: "Tie breaking alphabetically", code: "assert top_events(['view','click','view','buy','click','scroll'], 2) == [('click', 2), ('view', 2)]" },
      { label: "Empty", code: "assert top_events([], 3) == []" }
    ],
    hint: "`Counter.most_common()` breaks ties by insertion order, NOT alphabetically! Sort `Counter(events).items()` with `key=lambda kv: (-kv[1], kv[0])` and slice `[:k]`.",
    partial: {
      concepts: ["Counter", "Multi-Key Sort (-count, name)"],
      steps: [
        "Count occurrences with `collections.Counter(events)`.",
        "Sort `.items()` by `(-count, name)`.",
        "Slice `[:k]`."
      ],
      scaffold: "from collections import Counter\ndef top_events(events: list[str], k: int) -> list[tuple[str, int]]:\n    return sorted(Counter(events).items(), key=lambda kv: (___, ___))[:k]\n"
    },
    solution: `from collections import Counter

def top_events(events: list[str], k: int) -> list[tuple[str, int]]:
    return sorted(Counter(events).items(), key=lambda kv: (-kv[1], kv[0]))[:k]`,
    explanation: "Negating the numeric count `(-kv[1], kv[0])` achieves descending count + ascending alphabetical tie-break in a single `sorted()` call."
  },
  {
    id: "py-de-e-11",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Missing Data", "Sequences"],
    title: "Find Missing Sequential Batch IDs",
    prompt: "Write `find_missing_batches(ids: list[int]) -> list[int]` given a list of received batch IDs (may be unsorted or contain duplicates). Return all missing integers strictly between `min(ids)` and `max(ids)` in ascending order (return `[]` if `ids` is empty).",
    fnName: "find_missing_batches",
    starterCode: "def find_missing_batches(ids: list[int]) -> list[int]:\n    pass\n",
    testCases: [
      { label: "Unsorted with duplicates and gaps", code: "assert find_missing_batches([105, 101, 101, 102]) == [103, 104]" },
      { label: "Contiguous", code: "assert find_missing_batches([1, 2, 3]) == []" },
      { label: "Empty", code: "assert find_missing_batches([]) == []" }
    ],
    hint: "Convert `ids` to a `set` (`present = set(ids)`), then list comprehension over `range(min(present), max(present) + 1)`.",
    partial: {
      concepts: ["Set Membership O(1)", "Range Scan"],
      steps: [
        "Return `[]` if `not ids`.",
        "Build `present = set(ids)`.",
        "Return `[x for x in range(min(present), max(present) + 1) if x not in present]`."
      ],
      scaffold: "def find_missing_batches(ids: list[int]) -> list[int]:\n    if not ids:\n        return []\n    s = set(ids)\n    return [x for x in range(___, ___) if x not in s]\n"
    },
    solution: `def find_missing_batches(ids: list[int]) -> list[int]:
    if not ids:
        return []
    s = set(ids)
    return [x for x in range(min(s), max(s) + 1) if x not in s]`,
    explanation: "Checking `x not in s` against a `set` runs in O(N + range) rather than O(N^2)."
  },
  {
    id: "py-de-e-12",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Imputation", "Data Cleaning"],
    title: "Mean-Impute Missing Numeric Metrics",
    prompt: "Write `impute_mean(values: list[float | None]) -> list[float]` that replaces every `None` with the arithmetic mean (rounded to 2 decimals) of all non-`None` values. If all values are `None` or the list is empty, replace `None` with `0.0`.",
    fnName: "impute_mean",
    starterCode: "def impute_mean(values: list[float | None]) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Imputes mean", code: "assert impute_mean([10.0, None, 20.0, 30.0]) == [10.0, 20.0, 20.0, 30.0]" },
      { label: "All None fallback", code: "assert impute_mean([None, None]) == [0.0, 0.0]" },
      { label: "Empty", code: "assert impute_mean([]) == []" }
    ],
    hint: "Extract `valid = [v for v in values if v is not None]`, compute `fill = round(sum(valid) / len(valid), 2) if valid else 0.0`.",
    partial: {
      concepts: ["List Comprehension", "Zero-Division Guard"],
      steps: [
        "Filter non-`None` numbers into `valid`.",
        "Compute `fill = round(sum(valid) / len(valid), 2) if valid else 0.0`.",
        "Return `[fill if v is None else float(v) for v in values]`."
      ],
      scaffold: "def impute_mean(values: list[float | None]) -> list[float]:\n    valid = [v for v in values if v is not None]\n    fill = round(sum(valid) / len(valid), 2) if ___ else 0.0\n    return [fill if v is None else float(v) for v in values]\n"
    },
    solution: `def impute_mean(values: list[float | None]) -> list[float]:
    valid = [v for v in values if v is not None]
    fill = round(sum(valid) / len(valid), 2) if valid else 0.0
    return [fill if v is None else float(v) for v in values]`,
    explanation: "Handling empty/all-None vectors safely prevents `ZeroDivisionError` in automated feature pipelines."
  },
  {
    id: "py-de-e-13",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["JSON", "Flattening"],
    title: "Flatten 1-Level Nested Dict With Underscore Keys",
    prompt: "Write `flatten_once(record: dict) -> dict` that flattens one level of nested dictionaries: e.g., `{'id': 1, 'meta': {'src': 's3', 'fmt': 'csv'}}` becomes `{'id': 1, 'meta_src': 's3', 'meta_fmt': 'csv'}`.",
    fnName: "flatten_once",
    starterCode: "def flatten_once(record: dict) -> dict:\n    pass\n",
    testCases: [
      { label: "Flattens nested dict", code: "assert flatten_once({'id': 1, 'meta': {'src': 's3', 'fmt': 'csv'}}) == {'id': 1, 'meta_src': 's3', 'meta_fmt': 'csv'}" },
      { label: "Empty nested dict", code: "assert flatten_once({'id': 1, 'meta': {}}) == {'id': 1}" }
    ],
    hint: "Iterate `for k, v in record.items()`; if `isinstance(v, dict)`, expand `{f'{k}_{sk}': sv}`; else keep `{k: v}`.",
    partial: {
      concepts: ["isinstance(v, dict)", "Dictionary Unpacking"],
      steps: [
        "Create `out = {}`.",
        "If `isinstance(v, dict)`, loop `sk, sv in v.items()` setting `out[f'{k}_{sk}'] = sv`.",
        "Else set `out[k] = v`."
      ],
      scaffold: "def flatten_once(record: dict) -> dict:\n    out = {}\n    for k, v in record.items():\n        if isinstance(v, dict):\n            for sk, sv in v.items():\n                out[f'{___}_{___}'] = sv\n        else:\n            out[k] = v\n    return out\n"
    },
    solution: `def flatten_once(record: dict) -> dict:
    out = {}
    for k, v in record.items():
        if isinstance(v, dict):
            for sk, sv in v.items():
                out[f"{k}_{sk}"] = sv
        else:
            out[k] = v
    return out`,
    explanation: "Flattening nested JSON structs prepares semi-structured API responses for columnar warehouse tables."
  },
  {
    id: "py-de-e-14",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "HackerRank",
    tags: ["URL", "Parsing"],
    title: "Extract Query Parameters From URLs",
    prompt: "Write `parse_utm(url: str) -> dict[str, str]` that extracts query parameters whose keys start with `'utm_'` from a URL (e.g. `'https://x.io/?ref=a&utm_source=fb&utm_medium=cpc'` -> `{'utm_source': 'fb', 'utm_medium': 'cpc'}`).",
    fnName: "parse_utm",
    starterCode: "def parse_utm(url: str) -> dict[str, str]:\n    pass\n",
    testCases: [
      { label: "Filters utm keys", code: "assert parse_utm('https://x.io/?ref=a&utm_source=fb&utm_medium=cpc') == {'utm_source': 'fb', 'utm_medium': 'cpc'}" },
      { label: "No query string", code: "assert parse_utm('https://x.io/home') == {}" }
    ],
    hint: "Use `urllib.parse.urlsplit` + `urllib.parse.parse_qs` (note `parse_qs` wraps values in lists, so take `vals[0]`)!",
    partial: {
      concepts: ["urllib.parse.urlsplit", "parse_qs"],
      steps: [
        "Extract `query = urlsplit(url).query`.",
        "Parse into dict via `parse_qs(query)`.",
        "Keep `{k: v[0] for k, v in ... if k.startswith('utm_')}`."
      ],
      scaffold: "from urllib.parse import urlsplit, parse_qs\ndef parse_utm(url: str) -> dict[str, str]:\n    qs = parse_qs(urlsplit(url).query)\n    return {k: v[0] for k, v in qs.items() if k.startswith(___)}\n"
    },
    solution: `from urllib.parse import urlsplit, parse_qs

def parse_utm(url: str) -> dict[str, str]:
    qs = parse_qs(urlsplit(url).query)
    return {k: v[0] for k, v in qs.items() if k.startswith('utm_')}`,
    explanation: "`urllib.parse` handles URL-encoded characters and missing query strings safely."
  },
  {
    id: "py-de-e-15",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Joins", "Lookup"],
    title: "Enrich Fact Events With Dimension Lookup",
    prompt: "Write `enrich_orders(orders: list[dict], dim_users: dict[int, str]) -> list[dict]` that returns a new list of order dicts with `'country'` added from `dim_users.get(order['user_id'], 'UNKNOWN')` without mutating the input `orders` dicts.",
    fnName: "enrich_orders",
    starterCode: "def enrich_orders(orders: list[dict], dim_users: dict[int, str]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Enriches without mutation", code: "src = [{'id':1,'user_id':10},{'id':2,'user_id':99}]\nres = enrich_orders(src, {10:'CA'})\nassert res == [{'id':1,'user_id':10,'country':'CA'},{'id':2,'user_id':99,'country':'UNKNOWN'}]\nassert 'country' not in src[0]" }
    ],
    hint: "Return `[{**o, 'country': dim_users.get(o['user_id'], 'UNKNOWN')} for o in orders]` so original dicts stay untouched.",
    partial: {
      concepts: ["Dict Unpacking {**o, ...}", "Non-Mutating Transform"],
      steps: [
        "Copy each dict via `{**o, ...}`.",
        "Lookup `dim_users.get(o['user_id'], 'UNKNOWN')`.",
        "Return the new list."
      ],
      scaffold: "def enrich_orders(orders: list[dict], dim_users: dict[int, str]) -> list[dict]:\n    return [{**o, 'country': dim_users.get(o['user_id'], ___)} for o in orders]\n"
    },
    solution: `def enrich_orders(orders: list[dict], dim_users: dict[int, str]) -> list[dict]:
    return [{**o, 'country': dim_users.get(o['user_id'], 'UNKNOWN')} for o in orders]`,
    explanation: "Pure non-mutating transformations (`{**o, ...}`) prevent subtle shared-reference side effects in multi-step Python ETL pipelines."
  },
  {
    id: "py-de-e-16",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Storage", "Formatting"],
    title: "Convert Human Storage Strings to Bytes",
    prompt: "Write `to_bytes(size_str: str) -> int` supporting decimal SI units `'B'`, `'KB'`, `'MB'`, `'GB'`, `'TB'` (powers of `1000`, e.g. `'1.5GB'` -> `1500000000`, `'500 MB'` -> `500000000`, case-insensitive). Round to nearest int.",
    fnName: "to_bytes",
    starterCode: "def to_bytes(size_str: str) -> int:\n    pass\n",
    testCases: [
      { label: "Handles units and spaces", code: "assert to_bytes('1.5GB') == 1500000000\nassert to_bytes('500 mb') == 500000000\nassert to_bytes('2TB') == 2000000000000\nassert to_bytes('512B') == 512" }
    ],
    hint: "Match number + unit with regex `r'^([\\d.]+)\\s*([a-zA-Z]+)$'` and multiply by `{'B':1, 'KB':10**3, 'MB':10**6, 'GB':10**9, 'TB':10**12}`.",
    partial: {
      concepts: ["Regex Extraction", "Unit Multiplier Map"],
      steps: [
        "Parse numeric prefix and unit suffix via `re.match`.",
        "Look up multiplier in `UNITS[unit.upper()]`.",
        "Return `round(float(num) * multiplier)`."
      ],
      scaffold: "import re\nUNITS = {'B': 1, 'KB': 10**3, 'MB': 10**6, 'GB': 10**9, 'TB': 10**12}\ndef to_bytes(size_str: str) -> int:\n    m = re.match(r'^([\\d.]+)\\s*([a-zA-Z]+)$', size_str.strip())\n    return round(float(m.group(1)) * UNITS[m.group(2).___()])\n"
    },
    solution: `import re

UNITS = {'B': 1, 'KB': 10**3, 'MB': 10**6, 'GB': 10**9, 'TB': 10**12}

def to_bytes(size_str: str) -> int:
    m = re.match(r'^([\\d.]+)\\s*([a-zA-Z]+)$', size_str.strip())
    if not m:
        raise ValueError(f"Invalid size: {size_str}")
    return round(float(m.group(1)) * UNITS[m.group(2).upper()])`,
    explanation: "Normalizing storage strings into integer bytes allows accurate file compaction and quota aggregation."
  },
  {
    id: "py-de-e-17",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Index", "Dictionaries"],
    title: "Invert Pipeline-to-Tags Mapping to Tag-to-Pipelines",
    prompt: "Write `invert_tags(pipeline_tags: dict[str, list[str]]) -> dict[str, list[str]]` that maps each tag to a sorted list of pipeline names carrying that tag.",
    fnName: "invert_tags",
    starterCode: "def invert_tags(pipeline_tags: dict[str, list[str]]) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Builds sorted inverted index", code: "src = {'etl_b': ['pii', 'daily'], 'etl_a': ['daily', 'gold']}\nassert invert_tags(src) == {'pii': ['etl_b'], 'daily': ['etl_a', 'etl_b'], 'gold': ['etl_a']}" },
      { label: "Empty", code: "assert invert_tags({}) == {}" }
    ],
    hint: "Populate `defaultdict(list)`, then sort each value list `sorted(v)` in the returned dict.",
    partial: {
      concepts: ["Inverted Index", "defaultdict(list)"],
      steps: [
        "Loop `for pipe, tags in pipeline_tags.items()` and `for t in tags: inv[t].append(pipe)`.",
        "Return `{t: sorted(pipes) for t, pipes in inv.items()}`."
      ],
      scaffold: "from collections import defaultdict\ndef invert_tags(pipeline_tags: dict[str, list[str]]) -> dict[str, list[str]]:\n    inv = defaultdict(list)\n    for pipe, tags in pipeline_tags.items():\n        for t in tags:\n            inv[___].append(___)\n    return {t: sorted(ps) for t, ps in inv.items()}\n"
    },
    solution: `from collections import defaultdict

def invert_tags(pipeline_tags: dict[str, list[str]]) -> dict[str, list[str]]:
    inv = defaultdict(list)
    for pipe, tags in pipeline_tags.items():
        for t in tags:
            inv[t].append(pipe)
    return {t: sorted(ps) for t, ps in inv.items()}`,
    explanation: "Building inverted tag indexes enables instant selection like `dbt run --select tag:daily`."
  },
  {
    id: "py-de-e-18",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Time Series", "Moving Average"],
    title: "Simple Trailing Moving Average of Throughput",
    prompt: "Write `moving_avg(nums: list[float], window: int) -> list[float]` returning a list of the same length as `nums`, where index `i` is the mean of `nums[max(0, i - window + 1) : i + 1]` rounded to 2 decimals.",
    fnName: "moving_avg",
    starterCode: "def moving_avg(nums: list[float], window: int) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Window 3", code: "assert moving_avg([10, 20, 30, 40], 3) == [10.0, 15.0, 20.0, 30.0]" },
      { label: "Empty", code: "assert moving_avg([], 3) == []" }
    ],
    hint: "Use slice `nums[max(0, i - window + 1) : i + 1]` or maintain a running sum subtracting `nums[i - window]` once `i >= window`.",
    partial: {
      concepts: ["Sliding Window Sum O(n)"],
      steps: [
        "Track `cur_sum = 0.0` and `out = []`.",
        "Add `nums[i]`; if `i >= window`, subtract `nums[i - window]`.",
        "Divide by `min(i + 1, window)` and round to 2 decimals."
      ],
      scaffold: "def moving_avg(nums: list[float], window: int) -> list[float]:\n    cur_sum, out = 0.0, []\n    for i, x in enumerate(nums):\n        cur_sum += x\n        if i >= window:\n            cur_sum -= nums[___]\n        out.append(round(cur_sum / min(i + 1, ___), 2))\n    return out\n"
    },
    solution: `def moving_avg(nums: list[float], window: int) -> list[float]:
    cur_sum, out = 0.0, []
    for i, x in enumerate(nums):
        cur_sum += x
        if i >= window:
            cur_sum -= nums[i - window]
        out.append(round(cur_sum / min(i + 1, window), 2))
    return out`,
    explanation: "Incremental running sum runs in O(n) regardless of window size."
  },
  {
    id: "py-de-e-19",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Deduplication", "Composite Key"],
    title: "Deduplicate Rows by Composite Business Key (Keep Latest)",
    prompt: "Write `latest_by_key(rows: list[dict], key_cols: list[str], ts_col: str) -> list[dict]` that keeps only the latest row (max `ts_col` string) per tuple of `key_cols`, returning kept rows sorted by `ts_col` ascending.",
    fnName: "latest_by_key",
    starterCode: "def latest_by_key(rows: list[dict], key_cols: list[str], ts_col: str) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Keeps latest per composite key", code: "rows = [{'org':'a','id':1,'ts':'2026-01-01','v':1},{'org':'a','id':1,'ts':'2026-01-03','v':2},{'org':'b','id':1,'ts':'2026-01-02','v':9}]\nassert latest_by_key(rows, ['org','id'], 'ts') == [{'org':'b','id':1,'ts':'2026-01-02','v':9},{'org':'a','id':1,'ts':'2026-01-03','v':2}]" }
    ],
    hint: "Build tuple key `tuple(r[k] for k in key_cols)` and overwrite `best[k] = r` whenever `k not in best or r[ts_col] > best[k][ts_col]`.",
    partial: {
      concepts: ["Tuple Dictionary Key", "Watermark Deduplication"],
      steps: [
        "Construct `key = tuple(r[c] for c in key_cols)`.",
        "Update `best[key] = r` if `key not in best or r[ts_col] >= best[key][ts_col]`.",
        "Sort `best.values()` by `r[ts_col]`."
      ],
      scaffold: "def latest_by_key(rows: list[dict], key_cols: list[str], ts_col: str) -> list[dict]:\n    best = {}\n    for r in rows:\n        k = tuple(r[c] for c in key_cols)\n        if k not in best or r[ts_col] > best[k][___]:\n            best[k] = r\n    return sorted(best.values(), key=lambda r: r[ts_col])\n"
    },
    solution: `def latest_by_key(rows: list[dict], key_cols: list[str], ts_col: str) -> list[dict]:
    best = {}
    for r in rows:
        k = tuple(r[c] for c in key_cols)
        if k not in best or r[ts_col] > best[k][ts_col]:
            best[k] = r
    return sorted(best.values(), key=lambda r: r[ts_col])`,
    explanation: "Tuple composite keys hash cleanly in Python dictionaries for multi-tenant upsert compaction."
  },
  {
    id: "py-de-e-20",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "Exercism",
    tags: ["CSV", "Parsing"],
    title: "Parse Quoted CSV Lines Into Dict Records",
    prompt: "Write `parse_csv_records(csv_text: str) -> list[dict[str, str]]` using Python's `csv.DictReader` (handling quoted fields containing commas!), stripping whitespace around `csv_text` first. Return `[]` if `csv_text` has no data rows.",
    fnName: "parse_csv_records",
    starterCode: "def parse_csv_records(csv_text: str) -> list[dict[str, str]]:\n    pass\n",
    testCases: [
      { label: "Handles commas inside quotes", code: "raw = 'id,city,note\\n1,\"Austin, TX\",ok\\n2,NYC,\"fast, clean\"'\nassert parse_csv_records(raw) == [{'id':'1','city':'Austin, TX','note':'ok'},{'id':'2','city':'NYC','note':'fast, clean'}]" },
      { label: "Header only", code: "assert parse_csv_records('id,city\\n') == []" }
    ],
    hint: "Wrap `csv_text.strip()` in `io.StringIO(...)` and pass it to `csv.DictReader(...)`!",
    partial: {
      concepts: ["io.StringIO", "csv.DictReader"],
      steps: [
        "If `not csv_text.strip()`, return `[]`.",
        "Pass `io.StringIO(csv_text.strip())` to `csv.DictReader`.",
        "Return `list(reader)`."
      ],
      scaffold: "import csv, io\ndef parse_csv_records(csv_text: str) -> list[dict[str, str]]:\n    s = csv_text.strip()\n    if not s:\n        return []\n    return list(csv.DictReader(io.___(s)))\n"
    },
    solution: `import csv
import io

def parse_csv_records(csv_text: str) -> list[dict[str, str]]:
    s = csv_text.strip()
    if not s:
        return []
    return list(csv.DictReader(io.StringIO(s)))`,
    explanation: "Never use `.split(',')` on CSV data — `csv.DictReader` properly parses RFC-4180 quoted commas and escaped quotes."
  },
  {
    id: "py-de-e-21",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Retention", "Dates"],
    title: "Filter Records Older Than Retention Cutoff Days",
    prompt: "Write `prune_expired(rows: list[dict], date_col: str, ref_date: str, keep_days: int) -> list[dict]` returning only rows whose `YYYY-MM-DD` date is within `keep_days` inclusive of `ref_date` (`(ref - row_dt).days <= keep_days`).",
    fnName: "prune_expired",
    starterCode: "def prune_expired(rows: list[dict], date_col: str, ref_date: str, keep_days: int) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Keeps exact boundary", code: "rows = [{'id':1,'dt':'2026-03-01'},{'id':2,'dt':'2026-02-20'},{'id':3,'dt':'2026-02-22'}]\nassert prune_expired(rows, 'dt', '2026-03-01', 7) == [{'id':1,'dt':'2026-03-01'},{'id':3,'dt':'2026-02-22'}]" }
    ],
    hint: "Compute `cutoff = date.fromisoformat(ref_date) - timedelta(days=keep_days)` and keep `date.fromisoformat(r[date_col]) >= cutoff`.",
    partial: {
      concepts: ["datetime.date", "timedelta"],
      steps: [
        "Compute `cutoff = date.fromisoformat(ref_date) - timedelta(days=keep_days)`.",
        "Keep rows where `date.fromisoformat(r[date_col]) >= cutoff`."
      ],
      scaffold: "from datetime import date, timedelta\ndef prune_expired(rows: list[dict], date_col: str, ref_date: str, keep_days: int) -> list[dict]:\n    cutoff = date.fromisoformat(ref_date) - timedelta(days=___)\n    return [r for r in rows if date.fromisoformat(r[date_col]) >= ___]\n"
    },
    solution: `from datetime import date, timedelta

def prune_expired(rows: list[dict], date_col: str, ref_date: str, keep_days: int) -> list[dict]:
    cutoff = date.fromisoformat(ref_date) - timedelta(days=keep_days)
    return [r for r in rows if date.fromisoformat(r[date_col]) >= cutoff]`,
    explanation: "GDPR / data-retention TTL jobs use `timedelta` cutoffs to filter cold records before table rewrite."
  },
  {
    id: "py-de-e-22",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Metrics", "Summary"],
    title: "Compute Min, Max, Mean & Null Count Profile",
    prompt: "Write `profile_column(values: list[float | None]) -> dict` returning `{'count': int, 'nulls': int, 'min': float|None, 'max': float|None, 'mean': float|None}` (`mean` rounded to 2 decimals; `min`/`max`/`mean` are `None` if zero non-null values).",
    fnName: "profile_column",
    starterCode: "def profile_column(values: list[float | None]) -> dict:\n    pass\n",
    testCases: [
      { label: "Mixed values and None", code: "assert profile_column([10, None, 20, 30]) == {'count': 4, 'nulls': 1, 'min': 10, 'max': 30, 'mean': 20.0}" },
      { label: "All nulls", code: "assert profile_column([None]) == {'count': 1, 'nulls': 1, 'min': None, 'max': None, 'mean': None}" }
    ],
    hint: "Separate `valid = [v for v in values if v is not None]` and compute `nulls = len(values) - len(valid)`.",
    partial: {
      concepts: ["Column Profiling", "Null Safe Aggregates"],
      steps: [
        "Filter non-`None` elements into `valid`.",
        "Compute `count` and `nulls`.",
        "If `valid` is non-empty, compute `min`, `max`, `round(sum/len, 2)`; else `None`."
      ],
      scaffold: "def profile_column(values: list[float | None]) -> dict:\n    valid = [v for v in values if v is not None]\n    return {\n        'count': len(values),\n        'nulls': len(values) - len(valid),\n        'min': min(valid) if valid else ___,\n        'max': max(valid) if valid else None,\n        'mean': round(sum(valid) / len(valid), 2) if valid else None\n    }\n"
    },
    solution: `def profile_column(values: list[float | None]) -> dict:
    valid = [v for v in values if v is not None]
    return {
        'count': len(values),
        'nulls': len(values) - len(valid),
        'min': min(valid) if valid else None,
        'max': max(valid) if valid else None,
        'mean': round(sum(valid) / len(valid), 2) if valid else None,
    }`,
    explanation: "Automated data-quality profilers compute summary statistics alongside null rates on every ingested Parquet batch."
  },
  {
    id: "py-de-e-23",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "LeetCode",
    tags: ["Regex", "Validation"],
    title: "Validate UUIDv4 Strings in Ingestion Payload",
    prompt: "Write `is_valid_uuid4(val: str) -> bool` checking canonical lowercase/uppercase 8-4-4-4-12 UUIDv4 format where the version nibble (13th hex char) is `'4'` and variant nibble (17th hex char) is in `8, 9, a, b`.",
    fnName: "is_valid_uuid4",
    starterCode: "def is_valid_uuid4(val: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Valid v4", code: "assert is_valid_uuid4('550e8400-e29b-41d4-a716-446655440000') is True" },
      { label: "Wrong version or variant", code: "assert is_valid_uuid4('550e8400-e29b-11d4-a716-446655440000') is False\nassert is_valid_uuid4('550e8400-e29b-41d4-c716-446655440000') is False" },
      { label: "Bad format", code: "assert is_valid_uuid4('not-a-uuid') is False" }
    ],
    hint: "Compile regex `r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'` with `re.IGNORECASE` (and `fullmatch`!).",
    partial: {
      concepts: ["re.fullmatch()", "UUIDv4 Spec"],
      steps: [
        "Match `8-4-4-4-12` hex blocks.",
        "Enforce `4` at start of 3rd group and `[89ab]` at start of 4th group.",
        "Return `bool(pattern.fullmatch(val))`."
      ],
      scaffold: "import re\n_UUID4_RE = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-___[0-9a-f]{3}-[___][0-9a-f]{3}-[0-9a-f]{12}\\Z', re.I)\ndef is_valid_uuid4(val: str) -> bool:\n    return bool(_UUID4_RE.match(val))\n"
    },
    solution: `import re

_UUID4_RE = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\Z', re.I)

def is_valid_uuid4(val: str) -> bool:
    return bool(isinstance(val, str) and _UUID4_RE.match(val))`,
    explanation: "Using `fullmatch` prevents trailing newline bypasses common when using `re.match(..., '$')`."
  },
  {
    id: "py-de-e-24",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["JSONL", "Parsing"],
    title: "Resilient JSONL Parser Separating Malformed Lines",
    prompt: "Write `parse_jsonl(raw: str) -> tuple[list[dict], list[str]]` that splits `raw` by lines, ignores blank lines, parses valid JSON objects into `records`, and puts unparseable or non-dict JSON lines into `bad_lines` (stripped).",
    fnName: "parse_jsonl",
    starterCode: "def parse_jsonl(raw: str) -> tuple[list[dict], list[str]]:\n    pass\n",
    testCases: [
      { label: "Separates valid objects and bad lines", code: "txt = '{\"a\": 1}\\nbad json\\n\\n[1, 2]\\n{\"b\": 2}'\nrecs, bad = parse_jsonl(txt)\nassert recs == [{'a': 1}, {'b': 2}]\nassert bad == ['bad json', '[1, 2]']" }
    ],
    hint: "Wrap `json.loads(line)` in `try ... except json.JSONDecodeError`, and also verify `isinstance(obj, dict)`!",
    partial: {
      concepts: ["json.loads()", "try/except JSONDecodeError"],
      steps: [
        "Loop over `raw.splitlines()` skipping blank lines.",
        "Attempt `obj = json.loads(line)` inside `try/except`.",
        "Verify `isinstance(obj, dict)`; otherwise append `line` to `bad_lines`."
      ],
      scaffold: "import json\ndef parse_jsonl(raw: str) -> tuple[list[dict], list[str]]:\n    recs, bad = [], []\n    for line in raw.splitlines():\n        s = line.strip()\n        if not s: continue\n        try:\n            obj = json.loads(s)\n            if isinstance(obj, ___): recs.append(obj)\n            else: bad.append(s)\n        except json.JSONDecodeError:\n            bad.append(s)\n    return recs, bad\n"
    },
    solution: `import json

def parse_jsonl(raw: str) -> tuple[list[dict], list[str]]:
    recs, bad = [], []
    for line in raw.splitlines():
        s = line.strip()
        if not s:
            continue
        try:
            obj = json.loads(s)
            if isinstance(obj, dict):
                recs.append(obj)
            else:
                bad.append(s)
        except json.JSONDecodeError:
            bad.append(s)
    return recs, bad`,
    explanation: "Streaming ingestion jobs isolate single corrupt JSONL rows instead of aborting the entire batch file."
  },
  {
    id: "py-de-e-25",
    lang: "python",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Dictionaries", "Aggregation"],
    title: "Group Orders by Date & Count Unique Customers",
    prompt: "Write `daily_unique_buyers(orders: list[dict]) -> dict[str, int]` given dicts `{'date': '2026-03-01', 'customer_id': 42}`, returning a dict sorted by `date` ascending mapping each date to its distinct customer count.",
    fnName: "daily_unique_buyers",
    starterCode: "def daily_unique_buyers(orders: list[dict]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Counts distinct customers per date sorted", code: "data = [{'date':'2026-03-02','customer_id':1},{'date':'2026-03-01','customer_id':2},{'date':'2026-03-01','customer_id':2},{'date':'2026-03-01','customer_id':3}]\nassert list(daily_unique_buyers(data).items()) == [('2026-03-01', 2), ('2026-03-02', 1)]" }
    ],
    hint: "Collect customer IDs per date in `defaultdict(set)`, then return `{d: len(s) for d, s in sorted(groups.items())}`.",
    partial: {
      concepts: ["defaultdict(set)", "Sorted Dict Comprehension"],
      steps: [
        "Initialize `groups = defaultdict(set)`.",
        "Add `o['customer_id']` to `groups[o['date']]`.",
        "Return `{d: len(ids) for d, ids in sorted(groups.items())}`."
      ],
      scaffold: "from collections import defaultdict\ndef daily_unique_buyers(orders: list[dict]) -> dict[str, int]:\n    groups = defaultdict(set)\n    for o in orders:\n        groups[o['date']].add(o[___])\n    return {d: len(ids) for d, ids in sorted(groups.items())}\n"
    },
    solution: `from collections import defaultdict

def daily_unique_buyers(orders: list[dict]) -> dict[str, int]:
    groups = defaultdict(set)
    for o in orders:
        groups[o['date']].add(o['customer_id'])
    return {d: len(ids) for d, ids in sorted(groups.items())}`,
    explanation: "`defaultdict(set)` computes distinct cardinality aggregations in clean O(n) Python."
  }
];
