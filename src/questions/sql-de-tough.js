module.exports = [
  {
    "id": "sql-de-t-01",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Gaps & Islands",
      "Sessionization"
    ],
    "title": "Sessionize Clickstream Events With 30-Min Inactivity Timeout",
    "prompt": "Assign sequential `session_id`s per `user_id` (`1, 2, ...`) in `clickstream(user_id, ts)` where a new session starts whenever the gap from the user's prior event exceeds `30` minutes (`> 30.0` min). Return `user_id`, `session_id`, `start_ts`, `end_ts`, and `event_cnt`, ordered by `user_id` ASC, `session_id` ASC.",
    "schemaSql": "CREATE TABLE clickstream (user_id INT, ts TEXT);\nINSERT INTO clickstream VALUES\n(1,'2026-03-01 10:00:00'),(1,'2026-03-01 10:15:00'),(1,'2026-03-01 10:40:00'),\n(1,'2026-03-01 11:20:00'),(1,'2026-03-01 11:30:00'),\n(2,'2026-03-01 09:00:00'),(2,'2026-03-01 10:00:00');",
    "tables": [
      "clickstream"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, session_id, start_ts, end_ts, event_cnt\n",
    "hint": "Compute `LAG(ts)` per user, flag `is_new = 1` when `prev_ts IS NULL` or gap `> 30` min, then take a running `SUM(is_new) OVER (PARTITION BY user_id ORDER BY ts)` as `session_id`!",
    "partial": {
      "concepts": [
        "LAG() + Running SUM()",
        "Sessionization"
      ],
      "steps": [
        "CTE 1: Fetch `prev_ts = LAG(ts) OVER (PARTITION BY user_id ORDER BY ts)`.",
        "CTE 2: Flag `is_new = CASE WHEN prev_ts IS NULL OR (julianday(ts)-julianday(prev_ts))*1440 > 30.0 THEN 1 ELSE 0 END`.",
        "CTE 3: `session_id = SUM(is_new) OVER (PARTITION BY user_id ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.",
        "Group by `user_id, session_id` to output `MIN(ts)`, `MAX(ts)`, `COUNT(*)`."
      ],
      "scaffold": "WITH lagged AS (\n  SELECT user_id, ts, LAG(ts) OVER (___) AS prev_ts FROM clickstream\n),\nflags AS (\n  SELECT user_id, ts,\n    CASE WHEN ___ THEN 1 ELSE 0 END AS is_new\n  FROM lagged\n),\nsessions AS (\n  SELECT user_id, ts,\n    SUM(is_new) OVER (PARTITION BY user_id ORDER BY ts ROWS BETWEEN ___) AS session_id\n  FROM flags\n)\nSELECT user_id, session_id, MIN(ts) AS start_ts, MAX(ts) AS end_ts, COUNT(*) AS event_cnt\nFROM sessions GROUP BY user_id, session_id ORDER BY user_id ASC, session_id ASC;"
    },
    "solution": "WITH lagged AS (\n  SELECT user_id, ts, LAG(ts) OVER (PARTITION BY user_id ORDER BY ts) AS prev_ts FROM clickstream\n),\nflags AS (\n  SELECT user_id, ts,\n    CASE WHEN prev_ts IS NULL OR (julianday(ts) - julianday(prev_ts)) * 1440 > 30.0 THEN 1 ELSE 0 END AS is_new\n  FROM lagged\n),\nsessions AS (\n  SELECT user_id, ts,\n    SUM(is_new) OVER (PARTITION BY user_id ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS session_id\n  FROM flags\n)\nSELECT user_id, session_id, MIN(ts) AS start_ts, MAX(ts) AS end_ts, COUNT(*) AS event_cnt\nFROM sessions GROUP BY user_id, session_id ORDER BY user_id ASC, session_id ASC;",
    "explanation": "The `LAG()` -> boundary flag -> running `SUM()` pattern is the canonical SQL idiom for sliding-timeout sessionization."
  },
  {
    "id": "sql-de-t-02",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Recursive CTE",
      "DAG Lineage"
    ],
    "title": "Full Recursive Downstream DAG Blast Radius",
    "prompt": "Using `WITH RECURSIVE` on `dag_edges(upstream, downstream)`, find all tables downstream of `'raw_users'` at ANY depth, returning each `table_name` and its shortest `min_depth` (`1, 2, ...`). Guard against cycles (`path NOT LIKE '%,' || downstream || ',%'`). Order by `min_depth` ASC, `table_name` ASC.",
    "schemaSql": "CREATE TABLE dag_edges (upstream TEXT, downstream TEXT);\nINSERT INTO dag_edges VALUES\n('raw_users','stg_users'),\n('stg_users','dim_users'),\n('stg_users','fct_sessions'),\n('dim_users','mart_retention'),\n('fct_sessions','mart_retention'),\n('mart_retention','exec_kpi'),\n('raw_orders','stg_orders');",
    "tables": [
      "dag_edges"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: table_name, min_depth\nWITH RECURSIVE reach AS (\n  \n)\n",
    "hint": "Diamond DAGs (like `mart_retention` reachable in 3 hops via `dim_users` and `fct_sessions`, or asymmetrical paths) can reach the same node at multiple depths — aggregate `MIN(depth)` in the outer query!",
    "partial": {
      "concepts": [
        "WITH RECURSIVE",
        "Cycle Guard",
        "MIN(depth)"
      ],
      "steps": [
        "Base case: `SELECT downstream AS tbl, 1 AS depth, ',' || upstream || ',' || downstream || ',' AS path FROM dag_edges WHERE upstream = 'raw_users'`.",
        "Recursive step: Join `reach r` to `dag_edges e ON r.tbl = e.upstream` with cycle guard `INSTR(r.path, ',' || e.downstream || ',') = 0`.",
        "Group outer result by `tbl AS table_name` taking `MIN(depth) AS min_depth`."
      ],
      "scaffold": "WITH RECURSIVE reach(tbl, depth, path) AS (\n  SELECT downstream, 1, ',' || upstream || ',' || downstream || ','\n  FROM dag_edges WHERE ___\n  UNION ALL\n  SELECT e.downstream, r.depth + 1, r.path || e.downstream || ','\n  FROM reach r JOIN dag_edges e ON r.tbl = e.upstream\n  WHERE ___\n)\nSELECT tbl AS table_name, MIN(depth) AS min_depth\nFROM reach GROUP BY tbl ORDER BY min_depth ASC, table_name ASC;"
    },
    "solution": "WITH RECURSIVE reach(tbl, depth, path) AS (\n  SELECT downstream, 1, ',' || upstream || ',' || downstream || ','\n  FROM dag_edges WHERE upstream = 'raw_users'\n  UNION ALL\n  SELECT e.downstream, r.depth + 1, r.path || e.downstream || ','\n  FROM reach r JOIN dag_edges e ON r.tbl = e.upstream\n  WHERE INSTR(r.path, ',' || e.downstream || ',') = 0\n)\nSELECT tbl AS table_name, MIN(depth) AS min_depth\nFROM reach GROUP BY tbl ORDER BY min_depth ASC, table_name ASC;",
    "explanation": "Materializing a delimiter-wrapped `path` prevents infinite recursion if misconfigured pipeline edges form cycles."
  },
  {
    "id": "sql-de-t-03",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Intervals",
      "Merge Overlaps"
    ],
    "title": "Merge Overlapping & Adjacent SCD2 Availability Intervals",
    "prompt": "From `active_windows(account_id, start_dt, end_dt)` (inclusive dates), merge overlapping or consecutive-day adjacent (`next_start <= DATE(running_max_end, '+1 day')`) intervals per `account_id` into minimal disjoint `[start_dt, end_dt]` periods. Order by `account_id` ASC, `start_dt` ASC.",
    "schemaSql": "CREATE TABLE active_windows (account_id INT, start_dt TEXT, end_dt TEXT);\nINSERT INTO active_windows VALUES\n(1,'2026-01-01','2026-01-10'),\n(1,'2026-01-05','2026-01-15'),\n(1,'2026-01-16','2026-01-20'),\n(1,'2026-02-01','2026-02-05'),\n(2,'2026-01-01','2026-01-31'),\n(2,'2026-01-10','2026-01-12');",
    "tables": [
      "active_windows"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: account_id, start_dt, end_dt\n",
    "hint": "Watch row `(2, 2026-01-10, 2026-01-12)` completely contained inside `(2, 2026-01-01, 2026-01-31)`! You MUST compare `start_dt` against `MAX(end_dt) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)`, NOT just `LAG(end_dt)`!",
    "partial": {
      "concepts": [
        "Running MAX(end_dt) Interval Merge",
        "Islands"
      ],
      "steps": [
        "Compute `prev_max_end = MAX(end_dt) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)`.",
        "Flag `is_new = 1` when `prev_max_end IS NULL OR start_dt > DATE(prev_max_end, '+1 day')`.",
        "Assign island ID `SUM(is_new) OVER (...)` and group by `(account_id, island)` taking `MIN(start_dt)` and `MAX(end_dt)`."
      ],
      "scaffold": "WITH prev AS (\n  SELECT account_id, start_dt, end_dt,\n    MAX(end_dt) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN ___) AS prev_max_end\n  FROM active_windows\n),\nflags AS (\n  SELECT account_id, start_dt, end_dt,\n    CASE WHEN ___ THEN 1 ELSE 0 END AS is_new\n  FROM prev\n),\nislands AS (\n  SELECT account_id, start_dt, end_dt,\n    SUM(is_new) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN ___) AS grp\n  FROM flags\n)\nSELECT account_id, MIN(start_dt) AS start_dt, MAX(end_dt) AS end_dt\nFROM islands GROUP BY account_id, grp ORDER BY account_id ASC, start_dt ASC;"
    },
    "solution": "WITH prev AS (\n  SELECT account_id, start_dt, end_dt,\n    MAX(end_dt) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS prev_max_end\n  FROM active_windows\n),\nflags AS (\n  SELECT account_id, start_dt, end_dt,\n    CASE WHEN prev_max_end IS NULL OR start_dt > DATE(prev_max_end, '+1 day') THEN 1 ELSE 0 END AS is_new\n  FROM prev\n),\nislands AS (\n  SELECT account_id, start_dt, end_dt,\n    SUM(is_new) OVER (PARTITION BY account_id ORDER BY start_dt, end_dt ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS grp\n  FROM flags\n)\nSELECT account_id, MIN(start_dt) AS start_dt, MAX(end_dt) AS end_dt\nFROM islands GROUP BY account_id, grp ORDER BY account_id ASC, start_dt ASC;",
    "explanation": "Using `MAX(end_dt) OVER (... 1 PRECEDING)` solves nested intervals accurately in a single `O(n log n)` pass."
  },
  {
    "id": "sql-de-t-04",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Median",
      "Window Functions"
    ],
    "title": "Exact Median Query Duration Per Warehouse Without PERCENTILE_CONT",
    "prompt": "SQLite has no built-in `MEDIAN()` or `PERCENTILE_CONT()`. From `wh_runs(wh_name, sec)`, compute the exact statistical `median_sec` per `wh_name` (middle value for odd counts, average of two middle values for even counts, rounded to 1 decimal). Order by `wh_name` ASC.",
    "schemaSql": "CREATE TABLE wh_runs (wh_name TEXT, sec INT);\nINSERT INTO wh_runs VALUES\n('xs',10),('xs',20),('xs',100),\n('m',10),('m',20),('m',30),('m',100);",
    "tables": [
      "wh_runs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: wh_name, median_sec\n",
    "hint": "Sort with `rn = ROW_NUMBER() OVER (PARTITION BY wh_name ORDER BY sec ASC)` and `cnt = COUNT(*) OVER (PARTITION BY wh_name)`. Notice the middle 1 or 2 elements always satisfy `rn IN ((cnt + 1) / 2, (cnt + 2) / 2)` in integer division!!",
    "partial": {
      "concepts": [
        "Pure SQL Exact Median",
        "Integer Division Trick"
      ],
      "steps": [
        "Compute `rn = ROW_NUMBER() OVER (PARTITION BY wh_name ORDER BY sec ASC)` and `cnt = COUNT(*) OVER (PARTITION BY wh_name)`.",
        "Filter `WHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2)`.",
        "Group by `wh_name` and return `ROUND(AVG(sec * 1.0), 1) AS median_sec`."
      ],
      "scaffold": "WITH r AS (\n  SELECT wh_name, sec,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn,\n    COUNT(*) OVER (PARTITION BY wh_name) AS cnt\n  FROM wh_runs\n)\nSELECT wh_name, ROUND(AVG(sec * 1.0), 1) AS median_sec\nFROM r WHERE ___\nGROUP BY wh_name ORDER BY wh_name ASC;"
    },
    "solution": "WITH r AS (\n  SELECT wh_name, sec,\n    ROW_NUMBER() OVER (PARTITION BY wh_name ORDER BY sec ASC) AS rn,\n    COUNT(*) OVER (PARTITION BY wh_name) AS cnt\n  FROM wh_runs\n)\nSELECT wh_name, ROUND(AVG(sec * 1.0), 1) AS median_sec\nFROM r WHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2)\nGROUP BY wh_name ORDER BY wh_name ASC;",
    "explanation": "For `cnt = 3`, `(4/2, 5/2) -> (2, 2)`; for `cnt = 4`, `(5/2, 6/2) -> (2, 3)`. Averaging those rows gives the exact mathematical median in standard SQL."
  },
  {
    "id": "sql-de-t-05",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "ASOF Join",
      "FX Conversion"
    ],
    "title": "ASOF Currency Conversion Using Latest Prior Exchange Rate",
    "prompt": "Convert every order in `fx_orders(order_id, currency, order_ts, local_amt)` to USD using the MOST RECENT rate in `fx_rates(currency, rate_ts, usd_rate)` where `rate_ts <= order_ts`. Return `order_id`, `usd_amt = ROUND(local_amt * usd_rate, 2)`, ordered by `order_id` ASC.",
    "schemaSql": "CREATE TABLE fx_orders (order_id INT, currency TEXT, order_ts TEXT, local_amt REAL);\nCREATE TABLE fx_rates (currency TEXT, rate_ts TEXT, usd_rate REAL);\nINSERT INTO fx_rates VALUES\n('EUR','2026-03-01 08:00',1.08),\n('EUR','2026-03-01 12:00',1.10),\n('GBP','2026-03-01 09:00',1.26);\nINSERT INTO fx_orders VALUES\n(1,'EUR','2026-03-01 10:00',100),\n(2,'EUR','2026-03-01 14:00',100),\n(3,'GBP','2026-03-01 09:00',50);",
    "tables": [
      "fx_orders",
      "fx_rates"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: order_id, usd_amt\n",
    "hint": "Join `fx_orders` to all matching prior `fx_rates` (`r.rate_ts <= o.order_ts`), then rank by `r.rate_ts DESC` per `o.order_id` with `ROW_NUMBER()` and take `rn = 1`!",
    "partial": {
      "concepts": [
        "ASOF Join Emulation",
        "ROW_NUMBER()"
      ],
      "steps": [
        "Join `fx_orders o` and `fx_rates r` on `o.currency = r.currency AND r.rate_ts <= o.order_ts`.",
        "Assign `ROW_NUMBER() OVER (PARTITION BY o.order_id ORDER BY r.rate_ts DESC) AS rn`.",
        "Keep `rn = 1` and multiply `local_amt * usd_rate`."
      ],
      "scaffold": "WITH matched AS (\n  SELECT o.order_id, o.local_amt, r.usd_rate,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM fx_orders o JOIN fx_rates r ON o.currency = r.currency AND r.rate_ts <= o.order_ts\n)\nSELECT order_id, ROUND(local_amt * usd_rate, 2) AS usd_amt FROM matched WHERE rn = 1 ORDER BY order_id ASC;"
    },
    "solution": "WITH matched AS (\n  SELECT o.order_id, o.local_amt, r.usd_rate,\n    ROW_NUMBER() OVER (PARTITION BY o.order_id ORDER BY r.rate_ts DESC) AS rn\n  FROM fx_orders o JOIN fx_rates r ON o.currency = r.currency AND r.rate_ts <= o.order_ts\n)\nSELECT order_id, ROUND(local_amt * usd_rate, 2) AS usd_amt FROM matched WHERE rn = 1 ORDER BY order_id ASC;",
    "explanation": "Emulating `ASOF JOIN` via range join + `ROW_NUMBER() OVER (... ORDER BY rate_ts DESC)` handles irregular FX ticks cleanly."
  },
  {
    "id": "sql-de-t-06",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "SCD2",
      "Compression"
    ],
    "title": "Collapse Redundant Consecutive SCD2 Snapshots",
    "prompt": "Daily snapshots `dim_snap(acct_id, dt, plan)` have redundant days where `plan` did not change. Merge consecutive days with the SAME `plan` for each `acct_id` into true SCD2 intervals `[valid_from, valid_to]` (`MIN(dt)` to `MAX(dt)` of each run!). Return `acct_id`, `plan`, `valid_from`, and `valid_to`, ordered by `acct_id` ASC, `valid_from` ASC.",
    "schemaSql": "CREATE TABLE dim_snap (acct_id INT, dt TEXT, plan TEXT);\nINSERT INTO dim_snap VALUES\n(1,'2026-03-01','free'),(1,'2026-03-02','free'),(1,'2026-03-03','pro'),\n(1,'2026-03-04','pro'),(1,'2026-03-05','free');",
    "tables": [
      "dim_snap"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: acct_id, plan, valid_from, valid_to\n",
    "hint": "Watch `acct 1` switching `free -> pro -> free`! Simply doing `GROUP BY acct_id, plan` would wrongly merge March 1-2 with March 5! Use `ROW_NUMBER() OVER (PARTITION BY acct_id ORDER BY dt) - ROW_NUMBER() OVER (PARTITION BY acct_id, plan ORDER BY dt)` OR `LAG(plan)` + running `SUM`!",
    "partial": {
      "concepts": [
        "Double ROW_NUMBER Islands",
        "SCD2 Compression"
      ],
      "steps": [
        "Compute `rn1 = ROW_NUMBER() OVER (PARTITION BY acct_id ORDER BY dt)` and `rn2 = ROW_NUMBER() OVER (PARTITION BY acct_id, plan ORDER BY dt)`.",
        "Notice `(rn1 - rn2)` is constant for consecutive identical plans, yet strictly jumps when the plan reverts back later!",
        "Group by `acct_id, plan, (rn1 - rn2)`."
      ],
      "scaffold": "WITH g AS (\n  SELECT acct_id, dt, plan,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) -\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS grp\n  FROM dim_snap\n)\nSELECT acct_id, plan, MIN(dt) AS valid_from, MAX(dt) AS valid_to\nFROM g GROUP BY acct_id, plan, grp ORDER BY acct_id ASC, valid_from ASC;"
    },
    "solution": "WITH g AS (\n  SELECT acct_id, dt, plan,\n    ROW_NUMBER() OVER (PARTITION BY acct_id ORDER BY dt) -\n    ROW_NUMBER() OVER (PARTITION BY acct_id, plan ORDER BY dt) AS grp\n  FROM dim_snap\n)\nSELECT acct_id, plan, MIN(dt) AS valid_from, MAX(dt) AS valid_to\nFROM g GROUP BY acct_id, plan, grp ORDER BY acct_id ASC, valid_from ASC;",
    "explanation": "Subtracting the partition-by-value row number from the global partition row number cleanly separates oscillating state islands like `free -> pro -> free`."
  },
  {
    "id": "sql-de-t-07",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Sweep-Line",
      "Concurrency"
    ],
    "title": "Peak Concurrent Running ETL Pipelines",
    "prompt": "From `pipeline_runs(run_id, started_at, finished_at)`, find the maximum number of pipelines running simultaneously at any instant (`max_concurrent`), and the earliest timestamp when that peak was reached (`peak_ts`). Assume an interval `[started_at, finished_at)` is half-open (finishing at `T` frees the slot before another starting at `T`).",
    "schemaSql": "CREATE TABLE pipeline_runs (run_id INT, started_at TEXT, finished_at TEXT);\nINSERT INTO pipeline_runs VALUES\n(1,'2026-03-01 10:00','2026-03-01 10:30'),\n(2,'2026-03-01 10:10','2026-03-01 10:40'),\n(3,'2026-03-01 10:20','2026-03-01 10:25'),\n(4,'2026-03-01 10:25','2026-03-01 10:50');",
    "tables": [
      "pipeline_runs"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return columns: max_concurrent, peak_ts\n",
    "hint": "Unpivot starts as `+1` (`delta = 1`) and finishes as `-1` (`delta = -1`), order by `ts ASC, delta ASC` so `-1` frees slots BEFORE `+1` at equal timestamps (`10:25`), then compute running `SUM(delta)`!",
    "partial": {
      "concepts": [
        "Sweep-Line +1/-1",
        "Half-Open Boundary Tie-Break"
      ],
      "steps": [
        "CTE `events`: `SELECT started_at AS ts, 1 AS delta ... UNION ALL SELECT finished_at, -1 ...`.",
        "Compute `concurrent = SUM(delta) OVER (ORDER BY ts ASC, delta ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.",
        "Order by `concurrent DESC, ts ASC LIMIT 1`."
      ],
      "scaffold": "WITH ev AS (\n  SELECT started_at AS ts, 1 AS d FROM pipeline_runs\n  UNION ALL\n  SELECT finished_at AS ts, -1 AS d FROM pipeline_runs\n),\nrun AS (\n  SELECT ts, SUM(d) OVER (ORDER BY ts ASC, d ASC ROWS BETWEEN ___) AS conc FROM ev\n)\nSELECT conc AS max_concurrent, ts AS peak_ts FROM run ORDER BY conc DESC, ts ASC LIMIT 1;"
    },
    "solution": "WITH ev AS (\n  SELECT started_at AS ts, 1 AS d FROM pipeline_runs\n  UNION ALL\n  SELECT finished_at AS ts, -1 AS d FROM pipeline_runs\n),\nrun AS (\n  SELECT ts, SUM(d) OVER (ORDER BY ts ASC, d ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS conc FROM ev\n)\nSELECT conc AS max_concurrent, ts AS peak_ts FROM run ORDER BY conc DESC, ts ASC LIMIT 1;",
    "explanation": "Sorting `d ASC` (`-1` before `+1`) at `10:25` accurately keeps peak concurrency at `3` instead of falsely spiking to `4`."
  },
  {
    "id": "sql-de-t-08",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "pgexercises",
    "tags": [
      "Recursive CTE",
      "Calendar Fill"
    ],
    "title": "Fill Missing Days in Sparse Revenue Series Recursively",
    "prompt": "Using `WITH RECURSIVE` (no external calendar table!), generate every date from `'2026-03-01'` to `'2026-03-05'` inclusive, left-join `daily_rev(dt, rev)`, and compute `rev` (`0` if missing) plus 3-day trailing average `avg_3d` (current day + 2 prior calendar days, rounded to 2 decimals). Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE daily_rev (dt TEXT, rev REAL);\nINSERT INTO daily_rev VALUES ('2026-03-01',100),('2026-03-03',200),('2026-03-05',300);",
    "tables": [
      "daily_rev"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, rev, avg_3d\n",
    "hint": "Generate `dates(dt)` recursively with `DATE(dt, '+1 day')` while `dt < '2026-03-05'`, then join `daily_rev` and apply `AVG(COALESCE(rev, 0)) OVER (ORDER BY dt ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`.",
    "partial": {
      "concepts": [
        "Recursive Date Spine",
        "Window Moving Average"
      ],
      "steps": [
        "Recursive CTE starting `'2026-03-01'` stepping `DATE(dt, '+1 day')` until `'2026-03-05'`.",
        "Left join `daily_rev` using `COALESCE(rev, 0)`.",
        "Apply 3-row window `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`."
      ],
      "scaffold": "WITH RECURSIVE cal(dt) AS (\n  SELECT '2026-03-01'\n  UNION ALL\n  SELECT DATE(dt, '+1 day') FROM cal WHERE ___\n),\nfilled AS (\n  SELECT c.dt, COALESCE(r.rev, 0) AS rev FROM cal c LEFT JOIN daily_rev r ON c.dt = r.dt\n)\nSELECT dt, rev,\n  ROUND(AVG(rev) OVER (ORDER BY dt ROWS BETWEEN ___), 2) AS avg_3d\nFROM filled ORDER BY dt ASC;"
    },
    "solution": "WITH RECURSIVE cal(dt) AS (\n  SELECT '2026-03-01'\n  UNION ALL\n  SELECT DATE(dt, '+1 day') FROM cal WHERE dt < '2026-03-05'\n),\nfilled AS (\n  SELECT c.dt, COALESCE(r.rev, 0) AS rev FROM cal c LEFT JOIN daily_rev r ON c.dt = r.dt\n)\nSELECT dt, rev,\n  ROUND(AVG(rev) OVER (ORDER BY dt ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS avg_3d\nFROM filled ORDER BY dt ASC;",
    "explanation": "Zero-filling sparse time series via a recursive calendar prevents `ROWS BETWEEN 2 PRECEDING` from accidentally averaging across multi-day gaps."
  },
  {
    "id": "sql-de-t-09",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Funnel",
      "Sequential"
    ],
    "title": "Strict 3-Step Chronological Funnel (View -> Cart -> Buy, Never Refund)",
    "prompt": "From `shop_events(user_id, event_type, ts)`, find `user_id`s who completed `'view'` followed strictly later by `'cart'` followed strictly later by `'buy'`, AND never had a `'refund'` event at any time. Order by `user_id` ASC.",
    "schemaSql": "CREATE TABLE shop_events (user_id INT, event_type TEXT, ts TEXT);\nINSERT INTO shop_events VALUES\n(1,'view','10:00'),(1,'cart','10:05'),(1,'buy','10:10'),\n(2,'buy','10:00'),(2,'view','10:05'),(2,'cart','10:10'),\n(3,'view','10:00'),(3,'cart','10:05'),(3,'buy','10:10'),(3,'refund','10:15'),\n(4,'view','10:00'),(4,'cart','10:05'),(4,'view','10:08'),(4,'buy','10:12');",
    "tables": [
      "shop_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: user_id\n",
    "hint": "Join `v`, `c`, `b` (`v.ts < c.ts AND c.ts < b.ts`) and check `NOT EXISTS` for `'refund'`, using `SELECT DISTINCT v.user_id`!",
    "partial": {
      "concepts": [
        "Ordered Multi-Step Funnel",
        "NOT EXISTS"
      ],
      "steps": [
        "Match `v` (`view`), `c` (`cart`), `b` (`buy`) on same `user_id` with `v.ts < c.ts AND c.ts < b.ts`.",
        "Exclude users with `NOT EXISTS (SELECT 1 FROM shop_events r WHERE r.user_id = v.user_id AND r.event_type = 'refund')`.",
        "Return `DISTINCT v.user_id` ordered ASC."
      ],
      "scaffold": "SELECT DISTINCT v.user_id\nFROM shop_events v\nJOIN shop_events c ON v.user_id = c.user_id AND v.event_type = 'view' AND c.event_type = 'cart' AND v.ts < c.ts\nJOIN shop_events b ON v.user_id = b.user_id AND b.event_type = 'buy' AND c.ts < b.ts\nWHERE ___\nORDER BY v.user_id ASC;"
    },
    "solution": "SELECT DISTINCT v.user_id\nFROM shop_events v\nJOIN shop_events c ON v.user_id = c.user_id AND v.event_type = 'view' AND c.event_type = 'cart' AND v.ts < c.ts\nJOIN shop_events b ON v.user_id = b.user_id AND b.event_type = 'buy' AND c.ts < b.ts\nWHERE NOT EXISTS (SELECT 1 FROM shop_events r WHERE r.user_id = v.user_id AND r.event_type = 'refund')\nORDER BY v.user_id ASC;",
    "explanation": "Self-joining by event step handles repeated earlier events (like user 4's second `'view'`) without rejecting valid ordered sequences."
  },
  {
    "id": "sql-de-t-10",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Retention",
      "Cohort Matrix"
    ],
    "title": "Cohort Week-0, Week-1, Week-2 Retention Percentages",
    "prompt": "From `weekly_logins(user_id, week_num)` (integer weeks `0, 1, 2...`), define each user's `cohort_week = MIN(week_num)`. For each `cohort_week`, compute `cohort_size`, `w1_pct`, and `w2_pct` (% of that cohort active in `cohort_week + 1` and `cohort_week + 2`, rounded to 1 decimal). Order by `cohort_week` ASC.",
    "schemaSql": "CREATE TABLE weekly_logins (user_id INT, week_num INT);\nINSERT INTO weekly_logins VALUES\n(1,1),(1,2),(1,3),\n(2,1),(2,2),\n(3,1),\n(4,2),(4,4);",
    "tables": [
      "weekly_logins"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: cohort_week, cohort_size, w1_pct, w2_pct\n",
    "hint": "Compute `cohort_week` per user in a CTE, join back to distinct `(user_id, week_num)` pairs, and pivot `week_num - cohort_week = 1` vs `= 2`!",
    "partial": {
      "concepts": [
        "Cohort Retention Table",
        "Conditional COUNT(DISTINCT)"
      ],
      "steps": [
        "CTE `cohorts`: `MIN(week_num) AS cohort_week` per `user_id`.",
        "Join `cohorts c` to `weekly_logins l` on `c.user_id = l.user_id`.",
        "Group by `c.cohort_week` using `COUNT(DISTINCT CASE WHEN l.week_num = c.cohort_week + 1 THEN c.user_id END)`."
      ],
      "scaffold": "WITH cohorts AS (SELECT user_id, MIN(week_num) AS cohort_week FROM weekly_logins GROUP BY user_id)\nSELECT c.cohort_week, COUNT(DISTINCT c.user_id) AS cohort_size,\n  ROUND(100.0 * COUNT(DISTINCT CASE WHEN ___ THEN c.user_id END) / COUNT(DISTINCT c.user_id), 1) AS w1_pct,\n  ROUND(100.0 * COUNT(DISTINCT CASE WHEN ___ THEN c.user_id END) / COUNT(DISTINCT c.user_id), 1) AS w2_pct\nFROM cohorts c JOIN weekly_logins l ON c.user_id = l.user_id\nGROUP BY c.cohort_week ORDER BY c.cohort_week ASC;"
    },
    "solution": "WITH cohorts AS (SELECT user_id, MIN(week_num) AS cohort_week FROM weekly_logins GROUP BY user_id)\nSELECT c.cohort_week, COUNT(DISTINCT c.user_id) AS cohort_size,\n  ROUND(100.0 * COUNT(DISTINCT CASE WHEN l.week_num = c.cohort_week + 1 THEN c.user_id END) / COUNT(DISTINCT c.user_id), 1) AS w1_pct,\n  ROUND(100.0 * COUNT(DISTINCT CASE WHEN l.week_num = c.cohort_week + 2 THEN c.user_id END) / COUNT(DISTINCT c.user_id), 1) AS w2_pct\nFROM cohorts c JOIN weekly_logins l ON c.user_id = l.user_id\nGROUP BY c.cohort_week ORDER BY c.cohort_week ASC;",
    "explanation": "`COUNT(DISTINCT CASE WHEN ...)` handles users with duplicate weekly login logs safely while pivoting cohort retention periods."
  },
  {
    "id": "sql-de-t-11",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Attribution",
      "7-Day Window"
    ],
    "title": "Last-Touch 7-Day Ad Conversion Attribution",
    "prompt": "Attribute each purchase in `conversions(conv_id, user_id, conv_ts, rev)` to the SINGLE most recent ad click in `ad_touches(user_id, channel, click_ts)` occurring within `[conv_ts - 7 days, conv_ts]` (inclusive). If no click falls in the 7-day window, attribute to `'unattributed'`. Return `channel`, `conv_count`, and `total_rev`, ordered by `total_rev` DESC, `channel` ASC.",
    "schemaSql": "CREATE TABLE conversions (conv_id INT, user_id INT, conv_ts TEXT, rev REAL);\nCREATE TABLE ad_touches (user_id INT, channel TEXT, click_ts TEXT);\nINSERT INTO ad_touches VALUES\n(1,'search','2026-03-01 10:00'),(1,'social','2026-03-03 10:00'),\n(2,'email','2026-02-01 10:00');\nINSERT INTO conversions VALUES\n(101,1,'2026-03-05 12:00',200),\n(102,2,'2026-03-05 12:00',100);",
    "tables": [
      "conversions",
      "ad_touches"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: channel, conv_count, total_rev\n",
    "hint": "`LEFT JOIN` `conversions c` to `ad_touches a` on `c.user_id = a.user_id AND a.click_ts BETWEEN DATETIME(c.conv_ts, '-7 days') AND c.conv_ts`, rank by `a.click_ts DESC` per `c.conv_id`, keep `rn = 1`, and `COALESCE(channel, 'unattributed')`!",
    "partial": {
      "concepts": [
        "7-Day Lookback LEFT JOIN",
        "ROW_NUMBER()"
      ],
      "steps": [
        "Left join `conversions` with `ad_touches` using `DATETIME(c.conv_ts, '-7 days') AND c.conv_ts`.",
        "Assign `ROW_NUMBER() OVER (PARTITION BY c.conv_id ORDER BY a.click_ts DESC) AS rn`.",
        "Filter `rn = 1` and group by `COALESCE(channel, 'unattributed')`."
      ],
      "scaffold": "WITH matched AS (\n  SELECT c.conv_id, c.rev, COALESCE(a.channel, 'unattributed') AS channel,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM conversions c\n  LEFT JOIN ad_touches a ON c.user_id = a.user_id\n    AND a.click_ts BETWEEN DATETIME(c.conv_ts, '-7 days') AND c.conv_ts\n)\nSELECT channel, COUNT(*) AS conv_count, SUM(rev) AS total_rev\nFROM matched WHERE rn = 1 GROUP BY channel ORDER BY total_rev DESC, channel ASC;"
    },
    "solution": "WITH matched AS (\n  SELECT c.conv_id, c.rev, COALESCE(a.channel, 'unattributed') AS channel,\n    ROW_NUMBER() OVER (PARTITION BY c.conv_id ORDER BY a.click_ts DESC) AS rn\n  FROM conversions c\n  LEFT JOIN ad_touches a ON c.user_id = a.user_id\n    AND a.click_ts BETWEEN DATETIME(c.conv_ts, '-7 days') AND c.conv_ts\n)\nSELECT channel, COUNT(*) AS conv_count, SUM(rev) AS total_rev\nFROM matched WHERE rn = 1 GROUP BY channel ORDER BY total_rev DESC, channel ASC;",
    "explanation": "`LEFT JOIN` preserves organic/unattributed conversions whose only prior clicks fell outside the 7-day attribution lookback window."
  },
  {
    "id": "sql-de-t-12",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Recursive CTE",
      "Cost Rollup"
    ],
    "title": "Hierarchical Org Compute Cost Rollup (Manager Tree)",
    "prompt": "Teams form a tree in `org_units(unit_id, parent_id, direct_cost)` (`parent_id IS NULL` for root). Using `WITH RECURSIVE`, compute each `unit_id`'s `total_cost` = its own `direct_cost` PLUS the `direct_cost` of ALL descendant units at any depth. Return `unit_id` and `total_cost`, ordered by `total_cost` DESC, `unit_id` ASC.",
    "schemaSql": "CREATE TABLE org_units (unit_id TEXT, parent_id TEXT, direct_cost INT);\nINSERT INTO org_units VALUES\n('eng',NULL,100),\n('data','eng',200),\n('infra','eng',150),\n('etl','data',300),\n('ml','data',250);",
    "tables": [
      "org_units"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: unit_id, total_cost\n",
    "hint": "Generate all `(ancestor, descendant)` pairs recursively (starting with every node as its own ancestor `(unit_id, unit_id)`), then sum `descendant.direct_cost` grouped by `ancestor`!",
    "partial": {
      "concepts": [
        "Transitive Closure CTE",
        "Tree Rollup"
      ],
      "steps": [
        "Base case: `SELECT unit_id AS anc, unit_id AS desc_id FROM org_units`.",
        "Recursive step: Join `tree.desc_id = u.parent_id` to append `(tree.anc, u.unit_id)`.",
        "Join `tree` back to `org_units` on `desc_id` and sum `direct_cost` per `anc`."
      ],
      "scaffold": "WITH RECURSIVE tree(anc, desc_id) AS (\n  SELECT unit_id, unit_id FROM org_units\n  UNION ALL\n  SELECT t.anc, u.unit_id FROM tree t JOIN org_units u ON t.desc_id = u.parent_id\n)\nSELECT t.anc AS unit_id, SUM(u.direct_cost) AS total_cost\nFROM tree t JOIN org_units u ON t.desc_id = u.unit_id\nGROUP BY ___"
    },
    "solution": "WITH RECURSIVE tree(anc, desc_id) AS (\n  SELECT unit_id, unit_id FROM org_units\n  UNION ALL\n  SELECT t.anc, u.unit_id FROM tree t JOIN org_units u ON t.desc_id = u.parent_id\n)\nSELECT t.anc AS unit_id, SUM(u.direct_cost) AS total_cost\nFROM tree t JOIN org_units u ON t.desc_id = u.unit_id\nGROUP BY t.anc ORDER BY total_cost DESC, unit_id ASC;",
    "explanation": "Computing the reflexive transitive closure `(ancestor, descendant)` rolls up arbitrary-depth hierarchy costs in one clean aggregation."
  },
  {
    "id": "sql-de-t-13",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "CDC",
      "Late Events"
    ],
    "title": "CDC Replay With Out-of-Order Tombstones & Recreations",
    "prompt": "In `cdc_wal(pk, lsn, op, val)` (`op` in `'I','U','D'`), events arrived out of order. First resolve state at `lsn` order per `pk`: if a key is deleted (`D`) at `lsn=2` and re-inserted (`I`) at `lsn=5`, it IS active with `lsn=5`'s `val`; also ignore corrupt `'U'` rows that occur immediately after `'D'` with no intervening `'I'`! Return currently active rows `pk` and `val` ordered by `pk` ASC.",
    "schemaSql": "CREATE TABLE cdc_wal (pk INT, lsn INT, op TEXT, val TEXT);\nINSERT INTO cdc_wal VALUES\n(1,1,'I','v1'),(1,3,'D',NULL),(1,2,'U','v2'),\n(2,1,'I','a'),(2,2,'D',NULL),(2,3,'U','ghost'),(2,5,'I','reborn'),\n(3,1,'I','x'),(3,2,'D',NULL),(3,4,'U','zombie');",
    "tables": [
      "cdc_wal"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pk, val\n",
    "hint": "Compute `last_insert_or_del` or `last_non_u_op`: an `'U'` is valid ONLY if the most recent `'I'` or `'D'` before or at its `lsn` is `'I'`! Wait: look at `pk=3` — latest `'I'/'D'` is `'D'` at `lsn=2`, so `lsn=4 ('U', 'zombie')` is ignored!",
    "partial": {
      "concepts": [
        "CDC Stateful Replay",
        "Last Valid I/D Anchor"
      ],
      "steps": [
        "Find `last_id_lsn` = max `lsn` where `op IN ('I', 'D')` per `pk` (or track running `MAX(CASE WHEN op IN ('I','D') THEN lsn END)`).",
        "Identify the latest `I/D` op per `pk` (`anchor_op`): if `anchor_op = 'D'`, the row is currently deleted (even if stale `'U'` arrived later!).",
        "If `anchor_op = 'I'`, take the value from the highest `lsn` >= `anchor_lsn`."
      ],
      "scaffold": "WITH anchors AS (\n  SELECT pk, lsn AS anchor_lsn, op AS anchor_op,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM cdc_wal WHERE ___\n),\nlive AS (\n  SELECT pk, anchor_lsn FROM anchors WHERE rn = 1 AND anchor_op = 'I'\n),\nlatest_val AS (\n  SELECT w.pk, w.val, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM cdc_wal w JOIN live l ON w.pk = l.pk AND w.lsn >= l.anchor_lsn\n)\nSELECT pk, val FROM latest_val WHERE rn = 1 ORDER BY pk ASC;"
    },
    "solution": "WITH anchors AS (\n  SELECT pk, lsn AS anchor_lsn, op AS anchor_op,\n    ROW_NUMBER() OVER (PARTITION BY pk ORDER BY lsn DESC) AS rn\n  FROM cdc_wal WHERE op IN ('I', 'D')\n),\nlive AS (\n  SELECT pk, anchor_lsn FROM anchors WHERE rn = 1 AND anchor_op = 'I'\n),\nlatest_val AS (\n  SELECT w.pk, w.val, ROW_NUMBER() OVER (PARTITION BY w.pk ORDER BY w.lsn DESC) AS rn\n  FROM cdc_wal w JOIN live l ON w.pk = l.pk AND w.lsn >= l.anchor_lsn\n)\nSELECT pk, val FROM latest_val WHERE rn = 1 ORDER BY pk ASC;",
    "explanation": "Anchoring on the latest `I/D` operation prevents out-of-order late updates (`zombie` rows) from resurrecting deleted entities while allowing legitimate delete-then-recreate (`reborn`)."
  },
  {
    "id": "sql-de-t-14",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Watermarks",
      "Idempotency"
    ],
    "title": "Watermark-Safe Incremental Hourly Fact Aggregation",
    "prompt": "Streaming table `raw_orders_stream(order_id, event_ts, ingest_ts, amount)` may have duplicate `order_id` retries and late arrivals. Given watermark cutoff `ingest_ts <= '2026-03-01 12:00:00'`, deduplicate by `order_id` keeping earliest `ingest_ts` (tie-break smallest `amount`), then sum `amount` per event hour (`STRFTIME('%Y-%m-%d %H:00', event_ts) AS event_hour`). Order by `event_hour` ASC.",
    "schemaSql": "CREATE TABLE raw_orders_stream (order_id INT, event_ts TEXT, ingest_ts TEXT, amount REAL);\nINSERT INTO raw_orders_stream VALUES\n(1,'2026-03-01 10:15:00','2026-03-01 10:16:00',50),\n(1,'2026-03-01 10:15:00','2026-03-01 10:18:00',50),\n(2,'2026-03-01 10:50:00','2026-03-01 11:10:00',80),\n(3,'2026-03-01 11:30:00','2026-03-01 12:05:00',999),\n(4,'2026-03-01 11:40:00','2026-03-01 11:45:00',40);",
    "tables": [
      "raw_orders_stream"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: event_hour, total_amount\n",
    "hint": "Filter `WHERE ingest_ts <= '2026-03-01 12:00:00'` BEFORE deduplicating `order_id`, then aggregate by `event_ts` hour (NOT `ingest_ts` hour!).",
    "partial": {
      "concepts": [
        "Event Time vs Ingest Time",
        "Watermark + Dedup"
      ],
      "steps": [
        "Filter `WHERE ingest_ts <= '2026-03-01 12:00:00'`.",
        "Deduplicate `order_id` with `ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingest_ts ASC, amount ASC)`.",
        "Group `rn = 1` by `STRFTIME('%Y-%m-%d %H:00', event_ts)`."
      ],
      "scaffold": "WITH bounded AS (\n  SELECT order_id, event_ts, amount,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM raw_orders_stream WHERE ___\n)\nSELECT STRFTIME('%Y-%m-%d %H:00', event_ts) AS event_hour, SUM(amount) AS total_amount\nFROM bounded WHERE rn = 1 GROUP BY event_hour ORDER BY event_hour ASC;"
    },
    "solution": "WITH bounded AS (\n  SELECT order_id, event_ts, amount,\n    ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingest_ts ASC, amount ASC) AS rn\n  FROM raw_orders_stream WHERE ingest_ts <= '2026-03-01 12:00:00'\n)\nSELECT STRFTIME('%Y-%m-%d %H:00', event_ts) AS event_hour, SUM(amount) AS total_amount\nFROM bounded WHERE rn = 1 GROUP BY event_hour ORDER BY event_hour ASC;",
    "explanation": "Incremental pipelines filter by `ingest_ts` watermark for reproducibility while grouping KPIs by `event_ts` for business accuracy."
  },
  {
    "id": "sql-de-t-15",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Gaps & Islands",
      "Sequence"
    ],
    "title": "Detect Missing Batch IDs in Sequential Ingestion Log",
    "prompt": "Batch numbers in `batch_log(batch_id)` should form a contiguous sequence from `MIN(batch_id)` to `MAX(batch_id)`, yet some failed loads never wrote a row. Using `WITH RECURSIVE` to generate `[min_id, max_id]`, return all missing `batch_id`s ordered ASC.",
    "schemaSql": "CREATE TABLE batch_log (batch_id INT);\nINSERT INTO batch_log VALUES (100),(101),(103),(104),(107);",
    "tables": [
      "batch_log"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: missing_id\n",
    "hint": "Use a recursive CTE starting at `(SELECT MIN(batch_id) FROM batch_log)` incrementing by `+1` up to `(SELECT MAX(batch_id) FROM batch_log)`, then anti-join against `batch_log`.",
    "partial": {
      "concepts": [
        "Recursive Range Generator",
        "LEFT JOIN / NOT EXISTS"
      ],
      "steps": [
        "Compute `bounds` (`MIN(batch_id) AS lo, MAX(batch_id) AS hi`).",
        "Recursive CTE `seq(id)` from `lo` while `id < hi`.",
        "Return `id AS missing_id` where `NOT EXISTS (SELECT 1 FROM batch_log b WHERE b.batch_id = seq.id)`."
      ],
      "scaffold": "WITH RECURSIVE bounds AS (SELECT MIN(batch_id) AS lo, MAX(batch_id) AS hi FROM batch_log),\nseq(id) AS (\n  SELECT lo FROM bounds\n  UNION ALL\n  SELECT id + 1 FROM seq, bounds WHERE ___\n)\nSELECT s.id AS missing_id FROM seq s\nLEFT JOIN batch_log b ON s.id = b.batch_id\nWHERE ___"
    },
    "solution": "WITH RECURSIVE bounds AS (SELECT MIN(batch_id) AS lo, MAX(batch_id) AS hi FROM batch_log),\nseq(id) AS (\n  SELECT lo FROM bounds\n  UNION ALL\n  SELECT id + 1 FROM seq, bounds WHERE id < bounds.hi\n)\nSELECT s.id AS missing_id FROM seq s\nLEFT JOIN batch_log b ON s.id = b.batch_id\nWHERE b.batch_id IS NULL ORDER BY missing_id ASC;",
    "explanation": "Detecting sequence gaps catches dropped micro-batches in incremental offset-based extraction."
  },
  {
    "id": "sql-de-t-16",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Rolling Distinct",
      "Self-Join"
    ],
    "title": "Rolling 7-Day Unique Active Users Per Day",
    "prompt": "From `daily_activity(dt, user_id)` (dates `'2026-03-01'`..`'2026-03-09'`), compute for each distinct `dt` present in the table the number of distinct `user_id`s active at any time in `[DATE(dt, '-6 days'), dt]` (`wau`). Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE daily_activity (dt TEXT, user_id INT);\nINSERT INTO daily_activity VALUES\n('2026-03-01',1),('2026-03-01',2),\n('2026-03-03',1),('2026-03-03',3),\n('2026-03-08',2),('2026-03-09',4);",
    "tables": [
      "daily_activity"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, wau\n",
    "hint": "Because `COUNT(DISTINCT user_id)` isn't supported over `RANGE` windows, join `SELECT DISTINCT dt FROM daily_activity` (`d`) to `daily_activity a` with `a.dt BETWEEN DATE(d.dt, '-6 days') AND d.dt` and compute `COUNT(DISTINCT a.user_id)`!",
    "partial": {
      "concepts": [
        "7-Day Rolling WAU",
        "Non-Equi Self-Join"
      ],
      "steps": [
        "Build `days` CTE with `SELECT DISTINCT dt FROM daily_activity`.",
        "Join `days d` to `daily_activity a` on `a.dt BETWEEN DATE(d.dt, '-6 days') AND d.dt`.",
        "Group by `d.dt` and count `COUNT(DISTINCT a.user_id) AS wau`."
      ],
      "scaffold": "WITH days AS (SELECT DISTINCT dt FROM daily_activity)\nSELECT d.dt, COUNT(DISTINCT a.user_id) AS wau\nFROM days d JOIN daily_activity a ON a.dt BETWEEN DATE(d.dt, '-6 days') AND d.dt\nGROUP BY ___"
    },
    "solution": "WITH days AS (SELECT DISTINCT dt FROM daily_activity)\nSELECT d.dt, COUNT(DISTINCT a.user_id) AS wau\nFROM days d JOIN daily_activity a ON a.dt BETWEEN DATE(d.dt, '-6 days') AND d.dt\nGROUP BY d.dt ORDER BY d.dt ASC;",
    "explanation": "Notice on `'2026-03-08'`, user `1` from `'2026-03-01'` has fallen out of the `[Mar 2..Mar 8]` window while user `3` (`Mar 3`) and `2` (`Mar 8`) remain active."
  },
  {
    "id": "sql-de-t-17",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Top-K",
      "Window Functions"
    ],
    "title": "Rolling Top-Selling Product Per Month (Cumulative YTD)",
    "prompt": "From `monthly_sku_sales(month, sku, rev)`, compute each SKU's cumulative year-to-date revenue (`ytd_rev`) at EVERY distinct `month` (even if a SKU had 0 sales in that month — carry forward its prior YTD!) and return the single #1 YTD SKU per `month` (tie-break `sku` ASC): `month`, `sku`, `ytd_rev`. Order by `month` ASC.",
    "schemaSql": "CREATE TABLE monthly_sku_sales (month TEXT, sku TEXT, rev INT);\nINSERT INTO monthly_sku_sales VALUES\n('2026-01','A',100),('2026-01','B',80),\n('2026-02','B',60),\n('2026-03','A',50);",
    "tables": [
      "monthly_sku_sales"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: month, sku, ytd_rev\n",
    "hint": "Notice `'A'` had no row in `2026-02`, yet its YTD in `2026-02` is still `100` (beating `'B'`'s `80+60=140`, wait: `140 > 100` so `'B'` leads in Feb, then `'A'` reaches `150` in Mar!). Cross-join `months × skus` first so missing months are filled with 0 before running `SUM()`!",
    "partial": {
      "concepts": [
        "Cross-Join Dense Grid",
        "Cumulative YTD + ROW_NUMBER"
      ],
      "steps": [
        "Cross-join `DISTINCT month` and `DISTINCT sku`.",
        "Left join `monthly_sku_sales` coalescing missing sales to `0`.",
        "Compute `SUM(rev) OVER (PARTITION BY sku ORDER BY month)` and rank per `month`."
      ],
      "scaffold": "WITH months AS (SELECT DISTINCT month FROM monthly_sku_sales),\nskus AS (SELECT DISTINCT sku FROM monthly_sku_sales),\ngrid AS (\n  SELECT m.month, s.sku, COALESCE(x.rev, 0) AS rev\n  FROM months m CROSS JOIN skus s\n  LEFT JOIN monthly_sku_sales x ON m.month = x.month AND s.sku = x.sku\n),\nytd AS (\n  SELECT month, sku, SUM(rev) OVER (PARTITION BY sku ORDER BY month) AS ytd_rev FROM grid\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn FROM ytd\n)\nSELECT month, sku, ytd_rev FROM r WHERE rn = 1 ORDER BY month ASC;"
    },
    "solution": "WITH months AS (SELECT DISTINCT month FROM monthly_sku_sales),\nskus AS (SELECT DISTINCT sku FROM monthly_sku_sales),\ngrid AS (\n  SELECT m.month, s.sku, COALESCE(x.rev, 0) AS rev\n  FROM months m CROSS JOIN skus s\n  LEFT JOIN monthly_sku_sales x ON m.month = x.month AND s.sku = x.sku\n),\nytd AS (\n  SELECT month, sku, SUM(rev) OVER (PARTITION BY sku ORDER BY month) AS ytd_rev FROM grid\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY month ORDER BY ytd_rev DESC, sku ASC) AS rn FROM ytd\n)\nSELECT month, sku, ytd_rev FROM r WHERE rn = 1 ORDER BY month ASC;",
    "explanation": "Materializing the dense `(month × sku)` grid prevents missing rows from hiding historical leaders on quiet months."
  },
  {
    "id": "sql-de-t-18",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Graph",
      "Mutual / Symmetry"
    ],
    "title": "Detect Bidirectional Circular Table Dependencies",
    "prompt": "Pipeline lineage `lineage_deps(src_table, dst_table)` shouldn't contain direct or 2-step cycles. Using `WITH RECURSIVE`, find every distinct `src_table` that can reach ITSELF in `1` or more hops (`cycle_tables`). Return `table_name` ordered ASC.",
    "schemaSql": "CREATE TABLE lineage_deps (src_table TEXT, dst_table TEXT);\nINSERT INTO lineage_deps VALUES\n('A','B'),('B','C'),('C','A'),\n('D','E'),('E','F');",
    "tables": [
      "lineage_deps"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: table_name\n",
    "hint": "Start each edge `(src_table, dst_table)` keeping `origin = src_table` and tracking visited `path`; stop expanding once `curr = origin` OR when `curr` is already in `path` (non-origin cycle), then select `DISTINCT origin WHERE curr = origin`!",
    "partial": {
      "concepts": [
        "Recursive Cycle Detection"
      ],
      "steps": [
        "Base: `SELECT src_table AS origin, dst_table AS curr, ',' || src_table || ',' AS path FROM lineage_deps`.",
        "Recurse while `curr <> origin AND INSTR(path, ',' || curr || ',') = 0`.",
        "Select `DISTINCT origin AS table_name WHERE curr = origin`."
      ],
      "scaffold": "WITH RECURSIVE walk(origin, curr, path) AS (\n  SELECT src_table, dst_table, ',' || src_table || ',' FROM lineage_deps\n  UNION ALL\n  SELECT w.origin, d.dst_table, w.path || w.curr || ','\n  FROM walk w JOIN lineage_deps d ON w.curr = d.src_table\n  WHERE ___\n)\nSELECT DISTINCT origin AS table_name FROM walk WHERE ___"
    },
    "solution": "WITH RECURSIVE walk(origin, curr, path) AS (\n  SELECT src_table, dst_table, ',' || src_table || ',' FROM lineage_deps\n  UNION ALL\n  SELECT w.origin, d.dst_table, w.path || w.curr || ','\n  FROM walk w JOIN lineage_deps d ON w.curr = d.src_table\n  WHERE w.curr <> w.origin AND INSTR(w.path, ',' || w.curr || ',') = 0\n)\nSELECT DISTINCT origin AS table_name FROM walk WHERE curr = origin ORDER BY table_name ASC;",
    "explanation": "Stopping recursion as soon as `curr = origin` or a previously visited node is hit safely detects arbitrary-length DAG cycles."
  },
  {
    "id": "sql-de-t-19",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Anomalies"
    ],
    "title": "Weekday-Adjusted Completeness Anomaly Detection",
    "prompt": "Traffic differs on weekends vs weekdays! From `ingest_history(dt, rows_cnt)`, compare the latest day `'2026-03-08'` (Sunday, `STRFTIME('%w', dt) = '0'`) ONLY against prior days sharing the SAME day-of-week (`STRFTIME('%w', dt)`). Compute `latest_rows`, `same_dow_avg` (prior matching-weekday avg, rounded to 1 decimal), and `drop_pct = ROUND(100.0 * (same_dow_avg - latest_rows) / same_dow_avg, 1)`.",
    "schemaSql": "CREATE TABLE ingest_history (dt TEXT, rows_cnt INT);\nINSERT INTO ingest_history VALUES\n('2026-02-22',500),('2026-02-23',1000),('2026-03-01',520),('2026-03-02',1020),('2026-03-08',255);",
    "tables": [
      "ingest_history"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return columns: latest_rows, same_dow_avg, drop_pct\n",
    "hint": "Compute `dow = STRFTIME('%w', dt)` and filter to `dow = (SELECT STRFTIME('%w', MAX(dt)) FROM ingest_history)`!",
    "partial": {
      "concepts": [
        "Day-of-Week Seasonality",
        "STRFTIME('%w')"
      ],
      "steps": [
        "Find `max_dt` and its day-of-week `STRFTIME('%w', max_dt)`.",
        "Take `latest_rows` at `dt = max_dt` and `same_dow_avg` over `dt < max_dt` with matching `%w`.",
        "Compute `drop_pct`."
      ],
      "scaffold": "WITH meta AS (SELECT MAX(dt) AS max_dt, STRFTIME('%w', MAX(dt)) AS dow FROM ingest_history)\nSELECT\n  MAX(CASE WHEN ___ THEN i.rows_cnt END) AS latest_rows,\n  ROUND(AVG(CASE WHEN ___ THEN i.rows_cnt END), 1) AS same_dow_avg,\n  ROUND(100.0 * (AVG(CASE WHEN ___ THEN i.rows_cnt END) - MAX(CASE WHEN ___ THEN i.rows_cnt END)) / AVG(CASE WHEN ___ THEN i.rows_cnt END), 1) AS drop_pct\nFROM ingest_history i CROSS JOIN meta m\nWHERE ___"
    },
    "solution": "WITH meta AS (SELECT MAX(dt) AS max_dt, STRFTIME('%w', MAX(dt)) AS dow FROM ingest_history)\nSELECT\n  MAX(CASE WHEN i.dt = m.max_dt THEN i.rows_cnt END) AS latest_rows,\n  ROUND(AVG(CASE WHEN i.dt < m.max_dt THEN i.rows_cnt END), 1) AS same_dow_avg,\n  ROUND(100.0 * (AVG(CASE WHEN i.dt < m.max_dt THEN i.rows_cnt END) - MAX(CASE WHEN i.dt = m.max_dt THEN i.rows_cnt END)) / AVG(CASE WHEN i.dt < m.max_dt THEN i.rows_cnt END), 1) AS drop_pct\nFROM ingest_history i CROSS JOIN meta m\nWHERE STRFTIME('%w', i.dt) = m.dow;",
    "explanation": "Day-of-week seasonal baselines prevent Sunday traffic dips from triggering false weekend outage alerts."
  },
  {
    "id": "sql-de-t-20",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "pgexercises",
    "tags": [
      "Relational Division",
      "Exact Match"
    ],
    "title": "Datasets Matching an Exact Required Schema Column Set",
    "prompt": "Compare `required_cols(col_name)` against `dataset_cols(dataset_name, col_name)`. Return `dataset_name`s whose columns are an EXACT match with `required_cols` (contains ALL required columns AND NO extra columns!). Order by `dataset_name` ASC.",
    "schemaSql": "CREATE TABLE required_cols (col_name TEXT);\nCREATE TABLE dataset_cols (dataset_name TEXT, col_name TEXT);\nINSERT INTO required_cols VALUES ('id'),('ts'),('amount');\nINSERT INTO dataset_cols VALUES\n('ds_exact','id'),('ds_exact','ts'),('ds_exact','amount'),\n('ds_extra','id'),('ds_extra','ts'),('ds_extra','amount'),('ds_extra','currency'),\n('ds_missing','id'),('ds_missing','ts'),\n('ds_wrong','id'),('ds_wrong','ts'),('ds_wrong','qty');",
    "tables": [
      "required_cols",
      "dataset_cols"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: dataset_name\n",
    "hint": "Left join `dataset_cols` to `required_cols`: total distinct columns in dataset must equal `(SELECT COUNT(*) FROM required_cols)` AND matched required columns `COUNT(DISTINCT r.col_name)` must ALSO equal `(SELECT COUNT(*) FROM required_cols)`!",
    "partial": {
      "concepts": [
        "Exact Relational Division",
        "Schema Contract Check"
      ],
      "steps": [
        "Left join `dataset_cols d` to `required_cols r` on `d.col_name = r.col_name`.",
        "Group by `d.dataset_name`.",
        "Assert `COUNT(DISTINCT d.col_name) = (SELECT COUNT(*) FROM required_cols) AND COUNT(DISTINCT r.col_name) = (SELECT COUNT(*) FROM required_cols)`."
      ],
      "scaffold": "SELECT d.dataset_name\nFROM dataset_cols d\nLEFT JOIN required_cols r ON d.col_name = r.col_name\nGROUP BY d.dataset_name\nHAVING ___\n   AND COUNT(DISTINCT r.col_name) = (SELECT COUNT(*) FROM required_cols)\nORDER BY d.dataset_name ASC;"
    },
    "solution": "SELECT d.dataset_name\nFROM dataset_cols d\nLEFT JOIN required_cols r ON d.col_name = r.col_name\nGROUP BY d.dataset_name\nHAVING COUNT(DISTINCT d.col_name) = (SELECT COUNT(*) FROM required_cols)\n   AND COUNT(DISTINCT r.col_name) = (SELECT COUNT(*) FROM required_cols)\nORDER BY d.dataset_name ASC;",
    "explanation": "Checking both total set cardinality and matched cardinality rejects subsets (`ds_missing`), supersets (`ds_extra`), and mismatched equal-size sets (`ds_wrong`)."
  },
  {
    "id": "sql-de-t-21",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Bin Packing",
      "Window Functions"
    ],
    "title": "Greedy Parquet File Compaction Group Assignment",
    "prompt": "Small files in `small_files(file_id, mb)` (ordered by `file_id` ASC) must be packed into compacted output files of at most `100` MB each, WITHOUT splitting individual files (`<= 100`). Assign `batch_no` (`1, 2, ...`) greedily in `file_id` order? Wait: pure SQL can check a clean recursive bin-packing state! Using `WITH RECURSIVE`, step through `file_id` 1..N keeping `running_mb`: if `running_mb + mb <= 100` keep same `batch_no`, else increment `batch_no` and reset `running_mb = mb`. Return `batch_no`, `file_count`, and `batch_mb`, ordered by `batch_no` ASC.",
    "schemaSql": "CREATE TABLE small_files (file_id INT, mb INT);\nINSERT INTO small_files VALUES (1,40),(2,45),(3,30),(4,50),(5,40),(6,25);",
    "tables": [
      "small_files"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: batch_no, file_count, batch_mb\n",
    "hint": "Order files into sequential `rn = 1..N` in a CTE, then step from `rn = 1` to `rn + 1` in `WITH RECURSIVE`, resetting `running_mb` whenever `running_mb + next_mb > 100`!",
    "partial": {
      "concepts": [
        "Recursive Stateful Scan",
        "File Compaction"
      ],
      "steps": [
        "CTE `ordered`: assign `rn = ROW_NUMBER() OVER (ORDER BY file_id)`.",
        "Base case: `rn = 1`, `batch_no = 1`, `cur_mb = mb`.",
        "Recursive step: join `rn = prev.rn + 1`; if `prev.cur_mb + nxt.mb <= 100` keep `batch_no` and add `mb`, else `batch_no + 1` and `nxt.mb`."
      ],
      "scaffold": "WITH RECURSIVE ordered AS (\n  SELECT file_id, mb, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn FROM small_files\n),\npack(rn, mb, batch_no, cur_mb) AS (\n  SELECT rn, mb, 1, mb FROM ordered WHERE rn = 1\n  UNION ALL\n  SELECT o.rn, o.mb,\n    CASE WHEN ___ THEN p.batch_no ELSE p.batch_no + 1 END,\n    CASE WHEN ___ THEN p.cur_mb + o.mb ELSE o.mb END\n  FROM pack p JOIN ordered o ON o.rn = p.rn + 1\n)\nSELECT batch_no, COUNT(*) AS file_count, SUM(mb) AS batch_mb FROM pack GROUP BY batch_no ORDER BY batch_no ASC;"
    },
    "solution": "WITH RECURSIVE ordered AS (\n  SELECT file_id, mb, ROW_NUMBER() OVER (ORDER BY file_id) AS rn FROM small_files\n),\npack(rn, mb, batch_no, cur_mb) AS (\n  SELECT rn, mb, 1, mb FROM ordered WHERE rn = 1\n  UNION ALL\n  SELECT o.rn, o.mb,\n    CASE WHEN p.cur_mb + o.mb <= 100 THEN p.batch_no ELSE p.batch_no + 1 END,\n    CASE WHEN p.cur_mb + o.mb <= 100 THEN p.cur_mb + o.mb ELSE o.mb END\n  FROM pack p JOIN ordered o ON o.rn = p.rn + 1\n)\nSELECT batch_no, COUNT(*) AS file_count, SUM(mb) AS batch_mb FROM pack GROUP BY batch_no ORDER BY batch_no ASC;",
    "explanation": "Recursive stateful scans implement greedy bin-packing/elevator-capacity problems that cannot be expressed with non-recursive window sums alone."
  },
  {
    "id": "sql-de-t-22",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Joins",
      "SCD2 Reconciliation"
    ],
    "title": "Detect Gap Dates Inside SCD Type 2 Dimension History",
    "prompt": "In `dim_emp_scd2(emp_id, valid_from, valid_to)`, every employee's history between their earliest `valid_from` and latest `valid_to` should be contiguous (`next_valid_from = DATE(valid_to, '+1 day')`). Find any gaps where `next_valid_from > DATE(valid_to, '+1 day')`. Return `emp_id`, `gap_start = DATE(valid_to, '+1 day')`, and `gap_end = DATE(next_valid_from, '-1 day')`, ordered by `emp_id` ASC, `gap_start` ASC.",
    "schemaSql": "CREATE TABLE dim_emp_scd2 (emp_id INT, valid_from TEXT, valid_to TEXT);\nINSERT INTO dim_emp_scd2 VALUES\n(1,'2026-01-01','2026-01-15'),\n(1,'2026-01-16','2026-01-31'),\n(1,'2026-02-05','2026-02-28'),\n(2,'2026-01-01','2026-01-10'),\n(2,'2026-01-12','2026-01-20');",
    "tables": [
      "dim_emp_scd2"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: emp_id, gap_start, gap_end\n",
    "hint": "Compute `LEAD(valid_from) OVER (PARTITION BY emp_id ORDER BY valid_from) AS next_from` and check `next_from > DATE(valid_to, '+1 day')`.",
    "partial": {
      "concepts": [
        "LEAD()",
        "DATE Arithmetic",
        "SCD2 QA"
      ],
      "steps": [
        "Fetch `next_from = LEAD(valid_from) OVER (PARTITION BY emp_id ORDER BY valid_from)`.",
        "Filter `WHERE next_from > DATE(valid_to, '+1 day')`.",
        "Output `DATE(valid_to, '+1 day') AS gap_start` and `DATE(next_from, '-1 day') AS gap_end`."
      ],
      "scaffold": "WITH s AS (\n  SELECT emp_id, valid_to,\n    LEAD(valid_from) OVER (___) AS next_from\n  FROM dim_emp_scd2\n)\nSELECT emp_id, DATE(valid_to, '+1 day') AS gap_start, DATE(next_from, '-1 day') AS gap_end\nFROM s WHERE ___\nORDER BY emp_id ASC, gap_start ASC;"
    },
    "solution": "WITH s AS (\n  SELECT emp_id, valid_to,\n    LEAD(valid_from) OVER (PARTITION BY emp_id ORDER BY valid_from) AS next_from\n  FROM dim_emp_scd2\n)\nSELECT emp_id, DATE(valid_to, '+1 day') AS gap_start, DATE(next_from, '-1 day') AS gap_end\nFROM s WHERE next_from > DATE(valid_to, '+1 day')\nORDER BY emp_id ASC, gap_start ASC;",
    "explanation": "Verifying zero gaps (`gap_start..gap_end`) and zero overlaps ensures SCD2 joins never drop fact rows."
  },
  {
    "id": "sql-de-t-23",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Top-K",
      "Window Functions"
    ],
    "title": "Longest Continuous Daily Active Streak Per User",
    "prompt": "From `user_activity(user_id, dt)` (note: a user may have multiple rows on the SAME `dt`!), compute each user's longest streak of consecutive active calendar days (`max_streak`). Return `user_id` and `max_streak`, ordered by `max_streak` DESC, `user_id` ASC.",
    "schemaSql": "CREATE TABLE user_activity (user_id INT, dt TEXT);\nINSERT INTO user_activity VALUES\n(1,'2026-03-01'),(1,'2026-03-01'),(1,'2026-03-02'),(1,'2026-03-03'),(1,'2026-03-05'),\n(2,'2026-03-01'),(2,'2026-03-03'),(2,'2026-03-04'),\n(3,'2026-03-02');",
    "tables": [
      "user_activity"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, max_streak\n",
    "hint": "Deduplicate `(user_id, dt)` in a CTE FIRST! Otherwise duplicate same-day logins break `julianday(dt) - ROW_NUMBER()`!",
    "partial": {
      "concepts": [
        "Distinct Date Pre-Dedup",
        "Gaps & Islands"
      ],
      "steps": [
        "CTE `uniq`: `SELECT DISTINCT user_id, dt FROM user_activity`.",
        "CTE `islands`: compute `CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY dt) AS grp`.",
        "Group by `(user_id, grp)` to get streak lengths, then `MAX(streak)` per `user_id`."
      ],
      "scaffold": "WITH uniq AS (SELECT DISTINCT user_id, dt FROM user_activity),\nislands AS (\n  SELECT user_id, CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS grp\n  FROM uniq\n),\nstreaks AS (SELECT user_id, COUNT(*) AS streak FROM islands GROUP BY user_id, grp)\nSELECT user_id, MAX(streak) AS max_streak FROM streaks GROUP BY user_id ORDER BY max_streak DESC, user_id ASC;"
    },
    "solution": "WITH uniq AS (SELECT DISTINCT user_id, dt FROM user_activity),\nislands AS (\n  SELECT user_id, CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY dt) AS grp\n  FROM uniq\n),\nstreaks AS (SELECT user_id, COUNT(*) AS streak FROM islands GROUP BY user_id, grp)\nSELECT user_id, MAX(streak) AS max_streak FROM streaks GROUP BY user_id ORDER BY max_streak DESC, user_id ASC;",
    "explanation": "Deduplicating `(user_id, dt)` before applying `julianday(dt) - ROW_NUMBER()` is a classic data engineering interview trap."
  },
  {
    "id": "sql-de-t-24",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Joins",
      "Inventory FIFO"
    ],
    "title": "FIFO Warehouse Stock Consumption Accounting",
    "prompt": "Inventory receipts arrive in `stock_in(batch_id, qty, unit_cost)` (ordered by `batch_id` ASC). Total units sold is `15` (stored in `sales_total(qty_sold)`). Using cumulative `SUM(qty) OVER (ORDER BY batch_id)` to compute how many units from each batch are consumed under FIFO (`MAX(0, MIN(qty, qty_sold - prev_cum_qty))`), calculate total FIFO Cost of Goods Sold (`fifo_cogs`).",
    "schemaSql": "CREATE TABLE stock_in (batch_id INT, qty INT, unit_cost REAL);\nCREATE TABLE sales_total (qty_sold INT);\nINSERT INTO stock_in VALUES (1,10,5.0),(2,10,8.0),(3,10,12.0);\nINSERT INTO sales_total VALUES (15);",
    "tables": [
      "stock_in",
      "sales_total"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return column: fifo_cogs\n",
    "hint": "For each batch, compute `prev_cum = COALESCE(SUM(qty) OVER (ORDER BY batch_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0)`. Units consumed from that batch = `MAX(0, MIN(qty, qty_sold - prev_cum))`!",
    "partial": {
      "concepts": [
        "Window Running Bounds",
        "FIFO Accounting"
      ],
      "steps": [
        "Compute `prev_cum = COALESCE(SUM(qty) OVER (ORDER BY batch_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0)`.",
        "Cross join `sales_total`.",
        "Sum `MAX(0, MIN(qty, qty_sold - prev_cum)) * unit_cost`."
      ],
      "scaffold": "WITH c AS (\n  SELECT qty, unit_cost,\n    COALESCE(SUM(qty) OVER (ORDER BY batch_id ROWS BETWEEN ___), 0) AS prev_cum\n  FROM stock_in\n)\nSELECT ROUND(SUM(MAX(0, MIN(c.qty, s.qty_sold - c.prev_cum)) * c.unit_cost), 2) AS fifo_cogs\nFROM c CROSS JOIN sales_total s;"
    },
    "solution": "WITH c AS (\n  SELECT qty, unit_cost,\n    COALESCE(SUM(qty) OVER (ORDER BY batch_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS prev_cum\n  FROM stock_in\n)\nSELECT ROUND(SUM(MAX(0, MIN(c.qty, s.qty_sold - c.prev_cum)) * c.unit_cost), 2) AS fifo_cogs\nFROM c CROSS JOIN sales_total s;",
    "explanation": "Windowed cumulative bounds compute exact FIFO inventory valuation (`10*5 + 5*8 = 90.0`) without procedural loops."
  },
  {
    "id": "sql-de-t-25",
    "lang": "sql",
    "track": "de",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Pivoting",
      "Rolling Window"
    ],
    "title": "Detect First Day Cumulative Revenue Crossed $1,000 Per Tenant",
    "prompt": "From `tenant_txns(tenant_id, tx_date, amount)` (multiple transactions possible on the same day!), aggregate daily totals first, then find the exact first `tx_date` on which each tenant's cumulative revenue reached `>= 1000`. Include only tenants that crossed `1000`. Return `tenant_id`, `milestone_date`, and `cum_rev_on_date`, ordered by `milestone_date` ASC, `tenant_id` ASC.",
    "schemaSql": "CREATE TABLE tenant_txns (tenant_id TEXT, tx_date TEXT, amount REAL);\nINSERT INTO tenant_txns VALUES\n('T1','2026-03-01',400),('T1','2026-03-01',300),('T1','2026-03-02',350),('T1','2026-03-03',200),\n('T2','2026-03-01',900),('T2','2026-03-05',50),\n('T3','2026-03-01',1200);",
    "tables": [
      "tenant_txns"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: tenant_id, milestone_date, cum_rev_on_date\n",
    "hint": "Group by `(tenant_id, tx_date)` BEFORE computing cumulative `SUM()`, otherwise multiple same-day transactions create misleading intra-day cumulative thresholds!",
    "partial": {
      "concepts": [
        "Daily Pre-Aggregation + Milestone Window"
      ],
      "steps": [
        "CTE 1: Group by `tenant_id, tx_date` summing `amount`.",
        "CTE 2: Compute `cum_rev = SUM(day_amt) OVER (PARTITION BY tenant_id ORDER BY tx_date)`.",
        "Filter `cum_rev >= 1000`, rank by `tx_date ASC` per `tenant_id`, and keep `rn = 1`."
      ],
      "scaffold": "WITH daily AS (SELECT tenant_id, tx_date, SUM(amount) AS day_amt FROM tenant_txns GROUP BY tenant_id, tx_date),\ncum AS (SELECT tenant_id, tx_date, SUM(day_amt) OVER (PARTITION BY tenant_id ORDER BY tx_date) AS cum_rev FROM daily),\nhit AS (SELECT tenant_id, tx_date AS milestone_date, cum_rev AS cum_rev_on_date, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn FROM cum WHERE cum_rev >= 1000)\nSELECT tenant_id, milestone_date, cum_rev_on_date FROM hit WHERE rn = 1 ORDER BY milestone_date ASC, tenant_id ASC;"
    },
    "solution": "WITH daily AS (SELECT tenant_id, tx_date, SUM(amount) AS day_amt FROM tenant_txns GROUP BY tenant_id, tx_date),\ncum AS (SELECT tenant_id, tx_date, SUM(day_amt) OVER (PARTITION BY tenant_id ORDER BY tx_date) AS cum_rev FROM daily),\nhit AS (SELECT tenant_id, tx_date AS milestone_date, cum_rev AS cum_rev_on_date, ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY tx_date) AS rn FROM cum WHERE cum_rev >= 1000)\nSELECT tenant_id, milestone_date, cum_rev_on_date FROM hit WHERE rn = 1 ORDER BY milestone_date ASC, tenant_id ASC;",
    "explanation": "Aggregating to daily grain before running window sums ensures deterministic date-level milestone attribution."
  }
];
