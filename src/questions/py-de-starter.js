module.exports = [
  {
    id: "py-de-s-01",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Warmup Basics",
    tags: ["Lists", "sum"],
    title: "Sum Valid Positive Amounts",
    prompt: "Write `sum_positive(nums: list[float]) -> float` that returns the sum of all numbers strictly greater than `0`.",
    fnName: "sum_positive",
    starterCode: "def sum_positive(nums: list[float]) -> float:\n    pass\n",
    testCases: [
      { label: "Mixed positive and negative", code: "assert sum_positive([10, -5, 20, 0]) == 30" },
      { label: "All negative", code: "assert sum_positive([-1, -2]) == 0" }
    ],
    hint: "Use `sum(x for x in nums if x > 0)`.",
    partial: {
      concepts: ["sum()", "Generator Comprehension"],
      steps: ["Loop through `nums`.", "Keep only values `> 0` and return their sum."],
      scaffold: "def sum_positive(nums: list[float]) -> float:\n    return sum(x for x in nums if ___ > 0)\n"
    },
    solution: `def sum_positive(nums: list[float]) -> float:\n    return sum(x for x in nums if x > 0)`,
    explanation: "Filtering negative/refund placeholders cleanly in one generator expression."
  },
  {
    id: "py-de-s-02",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Warmup Basics",
    tags: ["None Filtering", "Counting"],
    title: "Count Non-Null Field Values",
    prompt: "Write `count_present(vals: list) -> int` returning the count of items that are not `None`.",
    fnName: "count_present",
    starterCode: "def count_present(vals: list) -> int:\n    pass\n",
    testCases: [
      { label: "Mixed None and values", code: "assert count_present(['a', None, '', None, 'b']) == 3" },
      { label: "Empty list", code: "assert count_present([]) == 0" }
    ],
    hint: "Count with `sum(1 for v in vals if v is not None)` — note empty string `''` counts as present!",
    partial: {
      concepts: ["is not None"],
      steps: ["Iterate values.", "Check `v is not None` explicitly rather than truthiness."],
      scaffold: "def count_present(vals: list) -> int:\n    return sum(1 for v in vals if v ___ None)\n"
    },
    solution: `def count_present(vals: list) -> int:\n    return sum(1 for v in vals if v is not None)`,
    explanation: "Checking `is not None` avoids accidentally dropping valid `0` or `''` values."
  },
  {
    id: "py-de-s-03",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Data Cleaning",
    tags: ["Strings", "strip/lower"],
    title: "Clean Email List",
    prompt: "Write `clean_emails(emails: list[str]) -> list[str]` that strips whitespace and lowercases every email.",
    fnName: "clean_emails",
    starterCode: "def clean_emails(emails: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Spaces and caps", code: "assert clean_emails([' Ana@Co.IO ', 'BOB@CO.IO']) == ['ana@co.io', 'bob@co.io']" }
    ],
    hint: "Use `[e.strip().lower() for e in emails]`.",
    partial: {
      concepts: ["strip()", "lower()"],
      steps: ["Call `.strip()` and `.lower()` on every string in `emails`."],
      scaffold: "def clean_emails(emails: list[str]) -> list[str]:\n    return [e.___().lower() for e in emails]\n"
    },
    solution: `def clean_emails(emails: list[str]) -> list[str]:\n    return [e.strip().lower() for e in emails]`,
    explanation: "Canonicalizing emails before hashing or joining prevents duplicate CRM user records."
  },
  {
    id: "py-de-s-04",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "ETL Basics",
    tags: ["Dicts", "Extraction"],
    title: "Extract Field List From Records",
    prompt: "Write `pluck_ids(rows: list[dict]) -> list` that returns the `'id'` value from each dict in order.",
    fnName: "pluck_ids",
    starterCode: "def pluck_ids(rows: list[dict]) -> list:\n    pass\n",
    testCases: [
      { label: "Extracts IDs", code: "assert pluck_ids([{'id': 1, 'v': 'x'}, {'id': 2, 'v': 'y'}]) == [1, 2]" },
      { label: "Empty", code: "assert pluck_ids([]) == []" }
    ],
    hint: "Return `[r['id'] for r in rows]`.",
    partial: {
      concepts: ["List Comprehension", "Dict Lookup"],
      steps: ["Access `r['id']` for each dict `r` in `rows`."],
      scaffold: "def pluck_ids(rows: list[dict]) -> list:\n    return [r[___] for r in rows]\n"
    },
    solution: `def pluck_ids(rows: list[dict]) -> list:\n    return [r['id'] for r in rows]`,
    explanation: "Columnar extraction from JSON row arrays is a daily ETL operation."
  },
  {
    id: "py-de-s-05",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "CSV Formatting",
    tags: ["join", "Strings"],
    title: "Build CSV Header Row",
    prompt: "Write `to_csv_row(values: list) -> str` converting all elements to strings and joining them with commas `','`.",
    fnName: "to_csv_row",
    starterCode: "def to_csv_row(values: list) -> str:\n    pass\n",
    testCases: [
      { label: "Mixed ints and strings", code: "assert to_csv_row([101, 'alice', 99.5]) == '101,alice,99.5'" }
    ],
    hint: "Use `','.join(str(v) for v in values)`.",
    partial: {
      concepts: ["str.join()", "str()"],
      steps: ["Convert each element with `str(v)`.", "Join with comma separator."],
      scaffold: "def to_csv_row(values: list) -> str:\n    return ','.join(___(v) for v in values)\n"
    },
    solution: `def to_csv_row(values: list) -> str:\n    return ','.join(str(v) for v in values)`,
    explanation: "`','.join(...)` builds delimited output strings quickly without trailing commas."
  },
  {
    id: "py-de-s-06",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Data Quality",
    tags: ["Dicts", "fillna"],
    title: "Fill Missing Numeric Default",
    prompt: "Write `fill_zero(vals: list) -> list[float]` replacing every `None` with `0` while keeping other items unchanged.",
    fnName: "fill_zero",
    starterCode: "def fill_zero(vals: list) -> list:\n    pass\n",
    testCases: [
      { label: "Replaces None only", code: "assert fill_zero([10, None, 0, None, 5]) == [10, 0, 0, 0, 5]" }
    ],
    hint: "Use `[0 if v is None else v for v in vals]`.",
    partial: {
      concepts: ["Ternary Expression", "is None"],
      steps: ["Check `v is None`.", "Yield `0` when missing, otherwise `v`."],
      scaffold: "def fill_zero(vals: list) -> list:\n    return [0 if v ___ None else v for v in vals]\n"
    },
    solution: `def fill_zero(vals: list) -> list:\n    return [0 if v is None else v for v in vals]`,
    explanation: "Explicit `None` checks cleanly replace SQL/JSON nulls before math pipelines."
  },
  {
    id: "py-de-s-07",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Data Cleaning",
    tags: ["Parsing", "Currency"],
    title: "Parse Dollar String to Float",
    prompt: "Write `parse_usd(text: str) -> float` stripping `'$'` and commas `','` and returning a `float` (e.g. `'$1,250.50'` -> `1250.5`).",
    fnName: "parse_usd",
    starterCode: "def parse_usd(text: str) -> float:\n    pass\n",
    testCases: [
      { label: "Currency with comma", code: "assert parse_usd('$1,250.50') == 1250.5" },
      { label: "Plain amount", code: "assert parse_usd('42.00') == 42.0" }
    ],
    hint: "Chain `.replace('$', '').replace(',', '')` before `float(...)`.",
    partial: {
      concepts: ["str.replace()", "float()"],
      steps: ["Strip `$` and `,` characters.", "Cast to `float()`."],
      scaffold: "def parse_usd(text: str) -> float:\n    return float(text.strip().replace('$', '').replace(___, ''))\n"
    },
    solution: `def parse_usd(text: str) -> float:\n    return float(text.strip().replace('$', '').replace(',', ''))`,
    explanation: "Raw spreadsheet currency strings must drop symbols and thousands commas before numeric storage."
  },
  {
    id: "py-de-s-08",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Schema Validation",
    tags: ["Sets", "Dicts"],
    title: "Check Missing Required Columns",
    prompt: "Write `missing_cols(row: dict, required: list[str]) -> list[str]` returning required column names not present in `row` in their original order.",
    fnName: "missing_cols",
    starterCode: "def missing_cols(row: dict, required: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Finds missing column", code: "assert missing_cols({'id': 1}, ['id', 'ts', 'amt']) == ['ts', 'amt']" },
      { label: "All present", code: "assert missing_cols({'id': 1, 'ts': 2}, ['id']) == []" }
    ],
    hint: "Use `[c for c in required if c not in row]`.",
    partial: {
      concepts: ["Membership Test not in"],
      steps: ["Check each `c` in `required`.", "Keep if `c not in row`."],
      scaffold: "def missing_cols(row: dict, required: list[str]) -> list[str]:\n    return [c for c in required if c ___ row]\n"
    },
    solution: `def missing_cols(row: dict, required: list[str]) -> list[str]:\n    return [c for c in required if c not in row]`,
    explanation: "Contract checks validate incoming webhook payloads before ingestion."
  },
  {
    id: "py-de-s-09",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Aggregations",
    tags: ["Dicts", "Counting"],
    title: "Count Events by Type",
    prompt: "Write `count_by_type(events: list[str]) -> dict[str, int]` returning a frequency dictionary of event names.",
    fnName: "count_by_type",
    starterCode: "def count_by_type(events: list[str]) -> dict:\n    pass\n",
    testCases: [
      { label: "Counts events", code: "assert count_by_type(['click', 'view', 'click']) == {'click': 2, 'view': 1}" },
      { label: "Empty", code: "assert count_by_type([]) == {}" }
    ],
    hint: "Use `counts[e] = counts.get(e, 0) + 1` in a simple `for` loop.",
    partial: {
      concepts: ["dict.get()"],
      steps: ["Start with `counts = {}`.", "Increment `counts.get(e, 0) + 1`."],
      scaffold: "def count_by_type(events: list[str]) -> dict:\n    counts = {}\n    for e in events:\n        counts[e] = counts.___(e, 0) + 1\n    return counts\n"
    },
    solution: `def count_by_type(events: list[str]) -> dict:\n    counts = {}\n    for e in events:\n        counts[e] = counts.get(e, 0) + 1\n    return counts`,
    explanation: "`dict.get(k, 0)` avoids `KeyError` without needing external imports."
  },
  {
    id: "py-de-s-10",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Dates",
    tags: ["Slicing", "Dates"],
    title: "Extract Year and Month From Date String",
    prompt: "Write `year_month(date_str: str) -> str` returning the first 7 chars `'YYYY-MM'` from `'YYYY-MM-DD'`.",
    fnName: "year_month",
    starterCode: "def year_month(date_str: str) -> str:\n    pass\n",
    testCases: [
      { label: "ISO slice", code: "assert year_month('2026-08-15') == '2026-08'" }
    ],
    hint: "Slice `date_str[:7]`.",
    partial: {
      concepts: ["String Slicing"],
      steps: ["Return the slice `date_str[:7]`."],
      scaffold: "def year_month(date_str: str) -> str:\n    return date_str[:___]\n"
    },
    solution: `def year_month(date_str: str) -> str:\n    return date_str[:7]`,
    explanation: "ISO strings slice cleanly into partition folder prefixes like `dt=2026-08`."
  },
  {
    id: "py-de-s-11",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Warmup Basics",
    tags: ["Lists", "max"],
    title: "Find Highest Transaction Record",
    prompt: "Write `max_order(orders: list[dict]) -> dict` returning the dict with the largest `'amount'` (assume non-empty).",
    fnName: "max_order",
    starterCode: "def max_order(orders: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Finds max amount dict", code: "assert max_order([{'id': 1, 'amount': 20}, {'id': 2, 'amount': 95}]) == {'id': 2, 'amount': 95}" }
    ],
    hint: "Pass `key=lambda r: r['amount']` to `max(...)`.",
    partial: {
      concepts: ["max(key=...)"],
      steps: ["Call `max(orders, key=lambda r: r['amount'])`."],
      scaffold: "def max_order(orders: list[dict]) -> dict:\n    return max(orders, key=lambda r: r[___])\n"
    },
    solution: `def max_order(orders: list[dict]) -> dict:\n    return max(orders, key=lambda r: r['amount'])`,
    explanation: "`max(..., key=...)` returns the whole record object instead of just the number."
  },
  {
    id: "py-de-s-12",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Data Cleaning",
    tags: ["Safe Parsing", "try/except"],
    title: "Safe Integer Conversion With Fallback",
    prompt: "Write `safe_int(val, default: int = 0) -> int` converting `val` with `int(val)`, returning `default` if conversion raises `ValueError` or `TypeError`.",
    fnName: "safe_int",
    starterCode: "def safe_int(val, default: int = 0) -> int:\n    pass\n",
    testCases: [
      { label: "Valid string", code: "assert safe_int('42') == 42" },
      { label: "Invalid string", code: "assert safe_int('abc', -1) == -1" },
      { label: "None fallback", code: "assert safe_int(None, 5) == 5" }
    ],
    hint: "Wrap `return int(val)` inside `try: ... except (ValueError, TypeError): return default`.",
    partial: {
      concepts: ["try/except", "Type Casting"],
      steps: ["Try `return int(val)`.", "Catch `(ValueError, TypeError)` and return `default`."],
      scaffold: "def safe_int(val, default: int = 0) -> int:\n    try:\n        return int(val)\n    except (ValueError, ___):\n        return default\n"
    },
    solution: `def safe_int(val, default: int = 0) -> int:\n    try:\n        return int(val)\n    except (ValueError, TypeError):\n        return default`,
    explanation: "Defensive parsing prevents a single malformed CSV row from crashing a batch job."
  },
  {
    id: "py-de-s-13",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Lists",
    tags: ["Flatten", "Nested Lists"],
    title: "Flatten One Level of Record Batches",
    prompt: "Write `flatten(batches: list[list]) -> list` turning `[[1, 2], [3], [4, 5]]` into `[1, 2, 3, 4, 5]`.",
    fnName: "flatten",
    starterCode: "def flatten(batches: list[list]) -> list:\n    pass\n",
    testCases: [
      { label: "Flattens chunks", code: "assert flatten([[1, 2], [], [3, 4]]) == [1, 2, 3, 4]" }
    ],
    hint: "Use `[item for batch in batches for item in batch]`.",
    partial: {
      concepts: ["Nested List Comprehension"],
      steps: ["Iterate `batch in batches` then `item in batch`."],
      scaffold: "def flatten(batches: list[list]) -> list:\n    return [item for batch in batches for item in ___]\n"
    },
    solution: `def flatten(batches: list[list]) -> list:\n    return [item for batch in batches for item in batch]`,
    explanation: "Merging API page chunks into one record list is a frequent ingestion step."
  },
  {
    id: "py-de-s-14",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Sets",
    tags: ["Unique", "Sorted"],
    title: "Sorted Unique Tags",
    prompt: "Write `unique_sorted(tags: list[str]) -> list[str]` returning sorted deduplicated tags.",
    fnName: "unique_sorted",
    starterCode: "def unique_sorted(tags: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Sorts and dedupes", code: "assert unique_sorted(['sql', 'dbt', 'sql', 'airflow']) == ['airflow', 'dbt', 'sql']" }
    ],
    hint: "Wrap `set(tags)` inside `sorted(...)`.",
    partial: {
      concepts: ["sorted()", "set()"],
      steps: ["Convert to `set(tags)` then call `sorted(...)`."],
      scaffold: "def unique_sorted(tags: list[str]) -> list[str]:\n    return ___(set(tags))\n"
    },
    solution: `def unique_sorted(tags: list[str]) -> list[str]:\n    return sorted(set(tags))`,
    explanation: "`sorted(set(x))` yields deterministic canonical lists cleanly."
  },
  {
    id: "py-de-s-15",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Dicts",
    tags: ["Merge Dicts", "Defaults"],
    title: "Merge Row With Default Values",
    prompt: "Write `with_defaults(row: dict, defaults: dict) -> dict` returning a new dict where `row` overrides `defaults` without mutating inputs.",
    fnName: "with_defaults",
    starterCode: "def with_defaults(row: dict, defaults: dict) -> dict:\n    pass\n",
    testCases: [
      { label: "Row overrides defaults", code: "assert with_defaults({'id': 1, 'env': 'prod'}, {'env': 'dev', 'region': 'us'}) == {'env': 'prod', 'region': 'us', 'id': 1}" }
    ],
    hint: "Use `{**defaults, **row}` (or `defaults | row`).",
    partial: {
      concepts: ["Dict Unpacking / Union |"],
      steps: ["Place `defaults` first so `row` keys overwrite matching keys cleanly."],
      scaffold: "def with_defaults(row: dict, defaults: dict) -> dict:\n    return {**defaults, **___}\n"
    },
    solution: `def with_defaults(row: dict, defaults: dict) -> dict:\n    return {**defaults, **row}`,
    explanation: "Combining `{**defaults, **row}` creates an immutable enriched copy."
  },
  {
    id: "py-de-s-16",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Strings",
    tags: ["split", "Names"],
    title: "Extract Email Domain Name",
    prompt: "Write `email_domain(email: str) -> str` returning the lowercase domain after `'@'` (e.g. `'Ana@Acme.COM'` -> `'acme.com'`).",
    fnName: "email_domain",
    starterCode: "def email_domain(email: str) -> str:\n    pass\n",
    testCases: [
      { label: "Extracts domain", code: "assert email_domain('Ana@Acme.COM') == 'acme.com'" }
    ],
    hint: "Split on `'@'` (`email.split('@')[1]`) and lowercase it.",
    partial: {
      concepts: ["str.split()", "lower()"],
      steps: ["Split string on `'@'`.", "Take element `[1]` and `.strip().lower()`."],
      scaffold: "def email_domain(email: str) -> str:\n    return email.strip().split('@')[___].lower()\n"
    },
    solution: `def email_domain(email: str) -> str:\n    return email.strip().split('@')[1].lower()`,
    explanation: "Extracting B2B corporate domains groups individual signups into enterprise accounts."
  },
  {
    id: "py-de-s-17",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Numbers",
    tags: ["round", "Percentages"],
    title: "Round Revenue Values to Two Decimals",
    prompt: "Write `round_all(nums: list[float]) -> list[float]` rounding each float to 2 decimal places.",
    fnName: "round_all",
    starterCode: "def round_all(nums: list[float]) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Rounds list", code: "assert round_all([1.234, 9.999, 5.0]) == [1.23, 10.0, 5.0]" }
    ],
    hint: "Use `[round(x, 2) for x in nums]`.",
    partial: {
      concepts: ["round(x, 2)"],
      steps: ["Map `round(x, 2)` across `nums`."],
      scaffold: "def round_all(nums: list[float]) -> list[float]:\n    return [round(x, ___) for x in nums]\n"
    },
    solution: `def round_all(nums: list[float]) -> list[float]:\n    return [round(x, 2) for x in nums]`,
    explanation: "Floating-point artifacts like `10.199999999` should be rounded consistently."
  },
  {
    id: "py-de-s-18",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "ETL Basics",
    tags: ["Filtering", "Dicts"],
    title: "Filter Records Above Minimum Spend",
    prompt: "Write `big_buyers(rows: list[dict], min_spend: float) -> list[dict]` returning only dicts where `r['spend'] >= min_spend`.",
    fnName: "big_buyers",
    starterCode: "def big_buyers(rows: list[dict], min_spend: float) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Keeps >= min_spend", code: "assert big_buyers([{'id': 1, 'spend': 50}, {'id': 2, 'spend': 100}], 100) == [{'id': 2, 'spend': 100}]" }
    ],
    hint: "Use `[r for r in rows if r['spend'] >= min_spend]`.",
    partial: {
      concepts: ["Filtered Comprehension"],
      steps: ["Check `r['spend'] >= min_spend` per dict."],
      scaffold: "def big_buyers(rows: list[dict], min_spend: float) -> list[dict]:\n    return [r for r in rows if r['spend'] >= ___]\n"
    },
    solution: `def big_buyers(rows: list[dict], min_spend: float) -> list[dict]:\n    return [r for r in rows if r['spend'] >= min_spend]`,
    explanation: "Simple predicate pushdowns shrink downstream payload size early."
  },
  {
    id: "py-de-s-19",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Data Structures",
    tags: ["Dicts", "Lookup"],
    title: "Build ID Lookup Dictionary",
    prompt: "Write `index_by_id(users: list[dict]) -> dict` mapping each `u['id']` to `u['name']`.",
    fnName: "index_by_id",
    starterCode: "def index_by_id(users: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Maps id -> name", code: "assert index_by_id([{'id': 1, 'name': 'Asha'}, {'id': 2, 'name': 'Raj'}]) == {1: 'Asha', 2: 'Raj'}" }
    ],
    hint: "Use a dict comprehension `{u['id']: u['name'] for u in users}`.",
    partial: {
      concepts: ["Dict Comprehension"],
      steps: ["Map `u['id']` key to `u['name']` value."],
      scaffold: "def index_by_id(users: list[dict]) -> dict:\n    return {u['id']: u[___] for u in users}\n"
    },
    solution: `def index_by_id(users: list[dict]) -> dict:\n    return {u['id']: u['name'] for u in users}`,
    explanation: "O(1) lookup tables avoid slow O(n^2) nested loops during stream enrichment."
  },
  {
    id: "py-de-s-20",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Lists",
    tags: ["zip", "Pairing"],
    title: "Zip Headers and Row Values Into Dict",
    prompt: "Write `make_record(cols: list[str], vals: list) -> dict` pairing column names and row values cleanly.",
    fnName: "make_record",
    starterCode: "def make_record(cols: list[str], vals: list) -> dict:\n    pass\n",
    testCases: [
      { label: "Builds row dict", code: "assert make_record(['id', 'city'], [7, 'Pune']) == {'id': 7, 'city': 'Pune'}" }
    ],
    hint: "`dict(zip(cols, vals))` handles pairing in one call.",
    partial: {
      concepts: ["zip()", "dict()"],
      steps: ["Zip `cols` and `vals`.", "Convert pairs with `dict(...)`."],
      scaffold: "def make_record(cols: list[str], vals: list) -> dict:\n    return dict(___(cols, vals))\n"
    },
    solution: `def make_record(cols: list[str], vals: list) -> dict:\n    return dict(zip(cols, vals))`,
    explanation: "`dict(zip(cols, row))` turns raw CSV/DB tuples into readable dicts."
  },
  {
    id: "py-de-s-21",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Batch Math",
    tags: ["math.ceil", "Pagination"],
    title: "Count API Pages Needed",
    prompt: "Write `total_pages(total_rows: int, page_size: int) -> int` returning total pages needed (e.g. `10` rows / `3` per page -> `4`, `0` rows -> `0`).",
    fnName: "total_pages",
    starterCode: "def total_pages(total_rows: int, page_size: int) -> int:\n    pass\n",
    testCases: [
      { label: "Remainder page", code: "assert total_pages(10, 3) == 4" },
      { label: "Exact fit", code: "assert total_pages(9, 3) == 3" },
      { label: "Empty", code: "assert total_pages(0, 5) == 0" }
    ],
    hint: "Compute `(total_rows + page_size - 1) // page_size` (or `math.ceil`).",
    partial: {
      concepts: ["Ceiling Integer Division"],
      steps: ["Use integer ceiling `(total_rows + page_size - 1) // page_size`."],
      scaffold: "def total_pages(total_rows: int, page_size: int) -> int:\n    return (total_rows + page_size - ___) // page_size\n"
    },
    solution: `def total_pages(total_rows: int, page_size: int) -> int:\n    return (total_rows + page_size - 1) // page_size`,
    explanation: "Ceiling integer division accurately calculates REST API pagination counts without float rounding issues."
  },
  {
    id: "py-de-s-22",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Warmup Basics",
    tags: ["Lists", "Average"],
    title: "Compute Simple Average Latency",
    prompt: "Write `avg_or_zero(vals: list[float]) -> float` returning the mean of `vals`, or `0.0` if `vals` is empty.",
    fnName: "avg_or_zero",
    starterCode: "def avg_or_zero(vals: list[float]) -> float:\n    pass\n",
    testCases: [
      { label: "Normal mean", code: "assert avg_or_zero([10, 20, 30]) == 20.0" },
      { label: "Empty list", code: "assert avg_or_zero([]) == 0.0" }
    ],
    hint: "Guard `if not vals: return 0.0` before `sum(vals) / len(vals)`.",
    partial: {
      concepts: ["ZeroDivisionError Guard"],
      steps: ["Return `0.0` on empty list.", "Else return `sum(vals) / len(vals)`."],
      scaffold: "def avg_or_zero(vals: list[float]) -> float:\n    return sum(vals) / len(vals) if ___ else 0.0\n"
    },
    solution: `def avg_or_zero(vals: list[float]) -> float:\n    return sum(vals) / len(vals) if vals else 0.0`,
    explanation: "Guarding empty batches avoids `ZeroDivisionError` in daily rollup scripts."
  },
  {
    id: "py-de-s-23",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Strings",
    tags: ["startswith", "Prefixes"],
    title: "Keep S3 Parquet File Keys Only",
    prompt: "Write `parquet_files(keys: list[str]) -> list[str]` returning only keys ending with `'.parquet'` (case-insensitive).",
    fnName: "parquet_files",
    starterCode: "def parquet_files(keys: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Filters suffix", code: "assert parquet_files(['a.parquet', 'b.csv', 'c.PARQUET']) == ['a.parquet', 'c.PARQUET']" }
    ],
    hint: "Check `k.lower().endswith('.parquet')`.",
    partial: {
      concepts: ["str.endswith()"],
      steps: ["Check lowercase key ends with `'.parquet'`."],
      scaffold: "def parquet_files(keys: list[str]) -> list[str]:\n    return [k for k in keys if k.lower().___('.parquet')]\n"
    },
    solution: `def parquet_files(keys: list[str]) -> list[str]:\n    return [k for k in keys if k.lower().endswith('.parquet')]`,
    explanation: "Object-storage listings include `_SUCCESS` or CSV markers you must filter out before reading."
  },
  {
    id: "py-de-s-24",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "Dicts",
    tags: ["Keys", "Drop Columns"],
    title: "Drop PII Fields From Event Dict",
    prompt: "Write `drop_keys(row: dict, cols: set[str]) -> dict` returning a copy of `row` excluding any key in `cols`.",
    fnName: "drop_keys",
    starterCode: "def drop_keys(row: dict, cols: set) -> dict:\n    pass\n",
    testCases: [
      { label: "Removes ssn and phone", code: "assert drop_keys({'id': 1, 'ssn': '999', 'city': 'NY'}, {'ssn', 'phone'}) == {'id': 1, 'city': 'NY'}" }
    ],
    hint: "Return `{k: v for k, v in row.items() if k not in cols}`.",
    partial: {
      concepts: ["Dict Comprehension", "PII Redaction"],
      steps: ["Keep `(k, v)` pairs where `k not in cols`."],
      scaffold: "def drop_keys(row: dict, cols: set) -> dict:\n    return {k: v for k, v in row.items() if k ___ cols}\n"
    },
    solution: `def drop_keys(row: dict, cols: set) -> dict:\n    return {k: v for k, v in row.items() if k not in cols}`,
    explanation: "Stripping PII columns prior to Bronze->Silver staging enforces privacy compliance."
  },
  {
    id: "py-de-s-25",
    lang: "python",
    track: "de",
    diff: "starter",
    style: "JSON Basics",
    tags: ["json.loads", "Parsing"],
    title: "Parse Valid JSON Lines Skip Blank",
    prompt: "Write `parse_jsonl(lines: list[str]) -> list[dict]` parsing non-empty stripped lines with `json.loads`.",
    fnName: "parse_jsonl",
    starterCode: "import json\ndef parse_jsonl(lines: list[str]) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Skips blank lines", code: "assert parse_jsonl(['{\"a\": 1}', '', '  ', '{\"a\": 2}']) == [{'a': 1}, {'a': 2}]" }
    ],
    hint: "Use `[json.loads(line) for line in lines if line.strip()]`.",
    partial: {
      concepts: ["json.loads()", "NDJSON"],
      steps: ["Skip empty/whitespace lines with `if line.strip()`.", "Parse JSON object."],
      scaffold: "import json\ndef parse_jsonl(lines: list[str]) -> list[dict]:\n    return [json.loads(ln) for ln in lines if ln.___()]\n"
    },
    solution: `import json\n\ndef parse_jsonl(lines: list[str]) -> list[dict]:\n    return [json.loads(ln) for ln in lines if ln.strip()]`,
    explanation: "NDJSON logs frequently end with trailing newlines that must be skipped before `json.loads`."
  }
];
