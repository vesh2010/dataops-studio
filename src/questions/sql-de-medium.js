module.exports = [
  {
    "id": "sql-de-m-01",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "CDC"
    ],
    "title": "Latest CDC State Per Primary Key",
    "prompt": "From `cdc_customers`, resolve the current non-deleted customer state: keep only the latest row per `customer_id` ordered by `updated_at DESC, seq_no DESC`, then exclude rows where the latest `op = 'D'`. Return `customer_id`, `tier`, and `updated_at`, ordered by `customer_id` ASC.",
    "schemaSql": "CREATE TABLE cdc_customers (customer_id INT, op TEXT, tier TEXT, updated_at TEXT, seq_no INT);\nINSERT INTO cdc_customers VALUES\n(1,'I','free','2026-01-01 10:00:00',1),\n(1,'U','pro','2026-01-01 10:00:00',2),\n(2,'I','pro','2026-01-01 09:00:00',1),\n(2,'D','pro','2026-01-02 08:00:00',1),\n(3,'I','enterprise','2026-01-01 12:00:00',1);",
    "tables": [
      "cdc_customers"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: customer_id, tier, updated_at\nWITH ranked AS (\n  \n)\nSELECT\n  \nFROM ranked;",
    "hint": "Rank per `customer_id` using `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC, seq_no DESC)` BEFORE filtering `op <> 'D'`! Filtering deletes before ranking would resurrect older rows.",
    "partial": {
      "concepts": [
        "ROW_NUMBER()",
        "CDC Compaction",
        "CTE"
      ],
      "steps": [
        "Use a CTE to assign `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC, seq_no DESC) AS rn`.",
        "Filter `WHERE rn = 1 AND op <> 'D'` in the outer query.",
        "Order by `customer_id ASC`."
      ],
      "scaffold": "WITH ranked AS (\n  SELECT\n    customer_id, op, tier, updated_at,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ___ DESC, ___ DESC) AS rn\n  FROM cdc_customers\n)\nSELECT customer_id, tier, updated_at\nFROM ranked\nWHERE rn = 1 AND op <> 'D'\nORDER BY customer_id ASC;"
    },
    "solution": "WITH ranked AS (\n  SELECT\n    customer_id, op, tier, updated_at,\n    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC, seq_no DESC) AS rn\n  FROM cdc_customers\n)\nSELECT customer_id, tier, updated_at\nFROM ranked\nWHERE rn = 1 AND op <> 'D'\nORDER BY customer_id ASC;",
    "explanation": "Applying `op <> 'D'` after picking `rn = 1` ensures tombstones delete the entity instead of exposing historical `I`/`U` records."
  },
  {
    "id": "sql-de-m-02",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Window Functions",
      "Top-K"
    ],
    "title": "Top 2 Highest-Spending Accounts Per Region",
    "prompt": "From `account_spend`, find the top 2 accounts with the highest `spend` in each `region` (use `DENSE_RANK()` so ties share rank). Return `region`, `account_id`, `spend`, and `rnk`, ordered by `region` ASC, `rnk` ASC, `account_id` ASC.",
    "schemaSql": "CREATE TABLE account_spend (region TEXT, account_id TEXT, spend REAL);\nINSERT INTO account_spend VALUES\n('NA','a1',500),('NA','a2',800),('NA','a3',800),('NA','a4',300),\n('EU','e1',400),('EU','e2',950),('EU','e3',250);",
    "tables": [
      "account_spend"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: region, account_id, spend, rnk\n",
    "hint": "Compute `DENSE_RANK() OVER (PARTITION BY region ORDER BY spend DESC) AS rnk` inside a CTE, then filter `rnk <= 2`.",
    "partial": {
      "concepts": [
        "DENSE_RANK()",
        "PARTITION BY",
        "CTE"
      ],
      "steps": [
        "Partition by `region`, ordering by `spend DESC`.",
        "Assign `DENSE_RANK() AS rnk`.",
        "Select rows with `rnk <= 2`."
      ],
      "scaffold": "WITH r AS (\n  SELECT region, account_id, spend,\n    DENSE_RANK() OVER (PARTITION BY ___ ORDER BY spend DESC) AS rnk\n  FROM account_spend\n)\nSELECT region, account_id, spend, rnk\nFROM r\nWHERE rnk <= ___\nORDER BY region ASC, rnk ASC, account_id ASC;"
    },
    "solution": "WITH r AS (\n  SELECT region, account_id, spend,\n    DENSE_RANK() OVER (PARTITION BY region ORDER BY spend DESC) AS rnk\n  FROM account_spend\n)\nSELECT region, account_id, spend, rnk\nFROM r\nWHERE rnk <= 2\nORDER BY region ASC, rnk ASC, account_id ASC;",
    "explanation": "`DENSE_RANK` keeps tied top spenders (`a2`, `a3` at 800) at rank 1 without skipping rank 2 (`a1` at 500)."
  },
  {
    "id": "sql-de-m-03",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "LAG",
      "Time Series"
    ],
    "title": "Month-over-Month Warehouse Revenue Growth",
    "prompt": "From `monthly_rev`, compute each month's MoM percentage growth (`mom_pct`) rounded to 2 decimals: `100.0 * (revenue - prev_rev) / prev_rev`. Return `month`, `revenue`, and `mom_pct` (NULL for the first month), ordered by `month` ASC.",
    "schemaSql": "CREATE TABLE monthly_rev (month TEXT, revenue REAL);\nINSERT INTO monthly_rev VALUES\n('2026-01',1000.0),('2026-02',1250.0),('2026-03',1125.0),('2026-04',1500.0);",
    "tables": [
      "monthly_rev"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: month, revenue, mom_pct\n",
    "hint": "Use `LAG(revenue) OVER (ORDER BY month)` to access the prior month's revenue.",
    "partial": {
      "concepts": [
        "LAG()",
        "Growth Rate"
      ],
      "steps": [
        "Fetch `LAG(revenue) OVER (ORDER BY month) AS prev_rev` in a CTE.",
        "Compute `ROUND(100.0 * (revenue - prev_rev) / prev_rev, 2) AS mom_pct`.",
        "Order by `month ASC`."
      ],
      "scaffold": "WITH m AS (\n  SELECT month, revenue,\n    LAG(revenue) OVER (ORDER BY ___) AS prev_rev\n  FROM monthly_rev\n)\nSELECT month, revenue,\n  ROUND(100.0 * (revenue - prev_rev) / prev_rev, 2) AS mom_pct\nFROM m\nORDER BY month ASC;"
    },
    "solution": "WITH m AS (\n  SELECT month, revenue,\n    LAG(revenue) OVER (ORDER BY month) AS prev_rev\n  FROM monthly_rev\n)\nSELECT month, revenue,\n  ROUND(100.0 * (revenue - prev_rev) / prev_rev, 2) AS mom_pct\nFROM m\nORDER BY month ASC;",
    "explanation": "`LAG()` compares consecutive periods cleanly without self-joins; dividing by `NULL` on the first row naturally yields `NULL`."
  },
  {
    "id": "sql-de-m-04",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "SCD Type 2",
      "Temporal Join"
    ],
    "title": "As-Of Lookup Against SCD Type 2 Dimension",
    "prompt": "Enrich each order in `fact_orders` with the customer's `tier` active at `order_date` from `dim_customer_scd2` (`order_date BETWEEN valid_from AND COALESCE(valid_to, '9999-12-31')`). Return `order_id`, `customer_id`, `order_date`, and `tier`, ordered by `order_id` ASC.",
    "schemaSql": "CREATE TABLE fact_orders (order_id INT, customer_id INT, order_date TEXT);\nCREATE TABLE dim_customer_scd2 (customer_id INT, tier TEXT, valid_from TEXT, valid_to TEXT);\nINSERT INTO dim_customer_scd2 VALUES\n(10,'free','2026-01-01','2026-01-31'),\n(10,'pro','2026-02-01',NULL),\n(20,'pro','2026-01-15',NULL);\nINSERT INTO fact_orders VALUES\n(1,10,'2026-01-20'),(2,10,'2026-02-15'),(3,20,'2026-01-25');",
    "tables": [
      "fact_orders",
      "dim_customer_scd2"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: order_id, customer_id, order_date, tier\n",
    "hint": "Open-ended current SCD2 rows have `valid_to IS NULL` — coalesce `valid_to` to `'9999-12-31'` in the range join predicate.",
    "partial": {
      "concepts": [
        "SCD Type 2",
        "Range Join",
        "COALESCE()"
      ],
      "steps": [
        "Join `fact_orders f` to `dim_customer_scd2 d` on `f.customer_id = d.customer_id`.",
        "Add `AND f.order_date BETWEEN d.valid_from AND COALESCE(d.valid_to, '9999-12-31')`.",
        "Order by `f.order_id ASC`."
      ],
      "scaffold": "SELECT f.order_id, f.customer_id, f.order_date, d.tier\nFROM fact_orders f\nJOIN dim_customer_scd2 d\n  ON f.customer_id = d.customer_id\n AND f.order_date BETWEEN d.valid_from AND COALESCE(d.___, '9999-12-31')\nORDER BY f.order_id ASC;"
    },
    "solution": "SELECT f.order_id, f.customer_id, f.order_date, d.tier\nFROM fact_orders f\nJOIN dim_customer_scd2 d\n  ON f.customer_id = d.customer_id\n AND f.order_date BETWEEN d.valid_from AND COALESCE(d.valid_to, '9999-12-31')\nORDER BY f.order_id ASC;",
    "explanation": "Point-in-time temporal joins reconstruct historical dimensional attributes accurately for backfills and audits."
  },
  {
    "id": "sql-de-m-05",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Moving Average"
    ],
    "title": "7-Day Rolling Average Event Volume",
    "prompt": "From daily `event_counts`, calculate each `dt`'s `events` and 7-day rolling average `rolling_7d_avg` (current day plus up to 6 preceding rows, rounded to 2 decimals). Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE event_counts (dt TEXT, events INT);\nINSERT INTO event_counts VALUES\n('2026-03-01',100),('2026-03-02',120),('2026-03-03',140),\n('2026-03-04',160),('2026-03-05',180),('2026-03-06',200),\n('2026-03-07',220),('2026-03-08',240);",
    "tables": [
      "event_counts"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, events, rolling_7d_avg\n",
    "hint": "Use window frame `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` inside `AVG(events) OVER (...)`.",
    "partial": {
      "concepts": [
        "Window Frame",
        "ROWS BETWEEN"
      ],
      "steps": [
        "Use `AVG(events) OVER (ORDER BY dt ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`.",
        "Wrap in `ROUND(..., 2)`.",
        "Order by `dt ASC`."
      ],
      "scaffold": "SELECT\n  dt,\n  events,\n  ROUND(AVG(events) OVER (ORDER BY dt ROWS BETWEEN ___ PRECEDING AND CURRENT ROW), 2) AS rolling_7d_avg\nFROM event_counts\nORDER BY dt ASC;"
    },
    "solution": "SELECT\n  dt,\n  events,\n  ROUND(AVG(events) OVER (ORDER BY dt ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) AS rolling_7d_avg\nFROM event_counts\nORDER BY dt ASC;",
    "explanation": "`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` creates a 7-row sliding window for continuous daily series."
  },
  {
    "id": "sql-de-m-06",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Retention",
      "Cohorts"
    ],
    "title": "Day-1 User Retention Rate",
    "prompt": "Using `user_logins(user_id, login_date)` (at most 1 row per user/day), define each user's cohort date as `MIN(login_date)`. Compute overall Day-1 retention percentage (`d1_retention_pct` = % of users who logged in on `cohort_date + 1 day`, rounded to 2 decimals).",
    "schemaSql": "CREATE TABLE user_logins (user_id INT, login_date TEXT);\nINSERT INTO user_logins VALUES\n(1,'2026-03-01'),(1,'2026-03-02'),\n(2,'2026-03-01'),(2,'2026-03-03'),\n(3,'2026-03-02'),(3,'2026-03-03'),\n(4,'2026-03-02');",
    "tables": [
      "user_logins"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return column: d1_retention_pct\n",
    "hint": "Find `MIN(login_date)` per user in a CTE `cohorts`, then `LEFT JOIN user_logins l ON c.user_id = l.user_id AND l.login_date = DATE(c.first_date, '+1 day')`.",
    "partial": {
      "concepts": [
        "CTE",
        "DATE(..., '+1 day')",
        "LEFT JOIN Retention"
      ],
      "steps": [
        "Compute `first_date = MIN(login_date)` per `user_id`.",
        "Left join `user_logins` matching `user_id` and `DATE(first_date, '+1 day')`.",
        "Return `ROUND(100.0 * COUNT(l.user_id) / COUNT(c.user_id), 2) AS d1_retention_pct`."
      ],
      "scaffold": "WITH cohorts AS (\n  SELECT user_id, MIN(login_date) AS first_date\n  FROM user_logins\n  GROUP BY user_id\n)\nSELECT ROUND(100.0 * COUNT(l.user_id) / COUNT(c.user_id), 2) AS d1_retention_pct\nFROM cohorts c\nLEFT JOIN user_logins l\n  ON c.user_id = l.user_id AND l.login_date = DATE(c.first_date, ___);"
    },
    "solution": "WITH cohorts AS (\n  SELECT user_id, MIN(login_date) AS first_date\n  FROM user_logins\n  GROUP BY user_id\n)\nSELECT ROUND(100.0 * COUNT(l.user_id) / COUNT(c.user_id), 2) AS d1_retention_pct\nFROM cohorts c\nLEFT JOIN user_logins l\n  ON c.user_id = l.user_id AND l.login_date = DATE(c.first_date, '+1 day');",
    "explanation": "Because `COUNT(l.user_id)` skips NULLs while `COUNT(c.user_id)` counts all cohort users, the single query computes exact D1 retention."
  },
  {
    "id": "sql-de-m-07",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Reconciliation",
      "FULL OUTER JOIN"
    ],
    "title": "Source vs Warehouse Row Reconciliation Diff",
    "prompt": "Compare `src_totals(batch_id, row_cnt)` with `dst_totals(batch_id, row_cnt)`. Find all `batch_id`s that exist in only one table OR have mismatched `row_cnt`. Return `batch_id`, `src_cnt` (0 if missing), and `dst_cnt` (0 if missing), ordered by `batch_id` ASC.",
    "schemaSql": "CREATE TABLE src_totals (batch_id INT, row_cnt INT);\nCREATE TABLE dst_totals (batch_id INT, row_cnt INT);\nINSERT INTO src_totals VALUES (1,100),(2,200),(3,300);\nINSERT INTO dst_totals VALUES (1,100),(2,195),(4,50);",
    "tables": [
      "src_totals",
      "dst_totals"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: batch_id, src_cnt, dst_cnt\n",
    "hint": "SQLite 3.39+ supports `FULL OUTER JOIN`, OR you can `UNION` all `batch_id` keys and `LEFT JOIN` both tables!",
    "partial": {
      "concepts": [
        "FULL OUTER JOIN / Union Keys",
        "COALESCE()",
        "Reconciliation"
      ],
      "steps": [
        "Gather all distinct `batch_id`s via `SELECT batch_id FROM src_totals UNION SELECT batch_id FROM dst_totals`.",
        "Left join both `src_totals` and `dst_totals` using `COALESCE(cnt, 0)`.",
        "Keep rows where `src_cnt <> dst_cnt`."
      ],
      "scaffold": "WITH keys AS (\n  SELECT batch_id FROM src_totals\n  UNION\n  SELECT batch_id FROM dst_totals\n)\nSELECT k.batch_id, COALESCE(s.row_cnt, 0) AS src_cnt, COALESCE(d.row_cnt, 0) AS dst_cnt\nFROM keys k\nLEFT JOIN src_totals s ON k.batch_id = s.batch_id\nLEFT JOIN dst_totals d ON k.batch_id = d.batch_id\nWHERE ___\nORDER BY k.batch_id ASC;"
    },
    "solution": "WITH keys AS (\n  SELECT batch_id FROM src_totals\n  UNION\n  SELECT batch_id FROM dst_totals\n)\nSELECT k.batch_id, COALESCE(s.row_cnt, 0) AS src_cnt, COALESCE(d.row_cnt, 0) AS dst_cnt\nFROM keys k\nLEFT JOIN src_totals s ON k.batch_id = s.batch_id\nLEFT JOIN dst_totals d ON k.batch_id = d.batch_id\nWHERE COALESCE(s.row_cnt, 0) <> COALESCE(d.row_cnt, 0)\nORDER BY k.batch_id ASC;",
    "explanation": "The `UNION` + dual `LEFT JOIN` pattern works across every SQL dialect (including older warehouses without `FULL OUTER JOIN`)."
  },
  {
    "id": "sql-de-m-08",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "FIRST_VALUE",
      "Attribution"
    ],
    "title": "First-Touch Channel Attribution Per Converting User",
    "prompt": "From `touchpoints(user_id, event_ts, channel, converted)`, find every user who has at least one row with `converted = 1` and return `user_id` and their very first touch `channel` (`first_channel`, ordered by `event_ts ASC`). Order output by `user_id` ASC.",
    "schemaSql": "CREATE TABLE touchpoints (user_id INT, event_ts TEXT, channel TEXT, converted INT);\nINSERT INTO touchpoints VALUES\n(1,'2026-01-01 10:00','organic',0),\n(1,'2026-01-03 14:00','paid_search',1),\n(2,'2026-01-02 09:00','social',0),\n(2,'2026-01-05 11:00','email',0),\n(3,'2026-01-04 08:00','referral',1);",
    "tables": [
      "touchpoints"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, first_channel\n",
    "hint": "Compute `FIRST_VALUE(channel) OVER (PARTITION BY user_id ORDER BY event_ts ASC)` and `MAX(converted) OVER (PARTITION BY user_id)` or filter converting users cleanly.",
    "partial": {
      "concepts": [
        "ROW_NUMBER() / FIRST_VALUE()",
        "Semi-Join / EXISTS"
      ],
      "steps": [
        "Find users where `converted = 1` exists (e.g., `GROUP BY user_id HAVING MAX(converted) = 1` or `EXISTS`).",
        "Rank each user's touchpoints by `event_ts ASC`.",
        "Keep `rn = 1` for converting users."
      ],
      "scaffold": "WITH ranked AS (\n  SELECT user_id, channel,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn,\n    MAX(converted) OVER (PARTITION BY user_id) AS has_conv\n  FROM touchpoints\n)\nSELECT user_id, channel AS first_channel\nFROM ranked\nWHERE rn = 1 AND has_conv = 1\nORDER BY user_id ASC;"
    },
    "solution": "WITH ranked AS (\n  SELECT user_id, channel,\n    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_ts ASC) AS rn,\n    MAX(converted) OVER (PARTITION BY user_id) AS has_conv\n  FROM touchpoints\n)\nSELECT user_id, channel AS first_channel\nFROM ranked\nWHERE rn = 1 AND has_conv = 1\nORDER BY user_id ASC;",
    "explanation": "Using two window functions in a single pass identifies both the earliest touchpoint and whether the user ever converted."
  },
  {
    "id": "sql-de-m-09",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Cumulative Sum",
      "Window Functions"
    ],
    "title": "Running Cumulative Data Ingestion Volume",
    "prompt": "From `daily_ingest(pipeline, dt, gb)`, compute per `pipeline` the cumulative `gb` ingested up to each `dt` (`cum_gb`). Return `pipeline`, `dt`, `gb`, and `cum_gb`, ordered by `pipeline` ASC, `dt` ASC.",
    "schemaSql": "CREATE TABLE daily_ingest (pipeline TEXT, dt TEXT, gb REAL);\nINSERT INTO daily_ingest VALUES\n('clicks','2026-03-01',12.5),('clicks','2026-03-02',15.0),('clicks','2026-03-03',10.0),\n('orders','2026-03-01',4.0),('orders','2026-03-02',6.5);",
    "tables": [
      "daily_ingest"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pipeline, dt, gb, cum_gb\n",
    "hint": "Use `SUM(gb) OVER (PARTITION BY pipeline ORDER BY dt ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`.",
    "partial": {
      "concepts": [
        "SUM() OVER",
        "Running Total"
      ],
      "steps": [
        "Partition by `pipeline` and order by `dt`.",
        "Use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.",
        "Sort output by `pipeline ASC, dt ASC`."
      ],
      "scaffold": "SELECT\n  pipeline, dt, gb,\n  SUM(gb) OVER (PARTITION BY ___ ORDER BY dt ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS cum_gb\nFROM daily_ingest\nORDER BY pipeline ASC, dt ASC;"
    },
    "solution": "SELECT\n  pipeline, dt, gb,\n  SUM(gb) OVER (PARTITION BY pipeline ORDER BY dt ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS cum_gb\nFROM daily_ingest\nORDER BY pipeline ASC, dt ASC;",
    "explanation": "Explicit `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` prevents peer-tie bugs when duplicate timestamps exist."
  },
  {
    "id": "sql-de-m-10",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Data Skew",
      "Subquery"
    ],
    "title": "Detect Skewed Spark Partitions",
    "prompt": "A Spark job suffers from partition skew if a partition's `row_count` exceeds `2.5 * AVG(row_count)` across all partitions. From `spark_partitions`, return `partition_id`, `row_count`, and `skew_ratio` (`ROUND(row_count / avg_rows, 2)`), ordered by `row_count` DESC.",
    "schemaSql": "CREATE TABLE spark_partitions (partition_id INT, row_count INT);\nINSERT INTO spark_partitions VALUES\n(0,100),(1,110),(2,95),(3,105),(4,900),(5,100);",
    "tables": [
      "spark_partitions"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: partition_id, row_count, skew_ratio\n",
    "hint": "Compute `AVG(row_count * 1.0) OVER ()` in a CTE, then filter `row_count > 2.5 * avg_rows`.",
    "partial": {
      "concepts": [
        "Window AVG() OVER ()",
        "Skew Detection"
      ],
      "steps": [
        "Compute global `AVG(row_count * 1.0) OVER () AS avg_rows` in a CTE.",
        "Filter `WHERE row_count > 2.5 * avg_rows`.",
        "Compute `ROUND(row_count / avg_rows, 2) AS skew_ratio`."
      ],
      "scaffold": "WITH stats AS (\n  SELECT partition_id, row_count,\n    AVG(row_count * 1.0) OVER () AS avg_rows\n  FROM spark_partitions\n)\nSELECT partition_id, row_count, ROUND(row_count / avg_rows, 2) AS skew_ratio\nFROM stats\nWHERE row_count > 2.5 * ___\nORDER BY row_count DESC;"
    },
    "solution": "WITH stats AS (\n  SELECT partition_id, row_count,\n    AVG(row_count * 1.0) OVER () AS avg_rows\n  FROM spark_partitions\n)\nSELECT partition_id, row_count, ROUND(row_count / avg_rows, 2) AS skew_ratio\nFROM stats\nWHERE row_count > 2.5 * avg_rows\nORDER BY row_count DESC;",
    "explanation": "`AVG(...) OVER ()` exposes dataset-wide statistics alongside every row in one scan."
  },
  {
    "id": "sql-de-m-11",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "JSON",
      "json_each"
    ],
    "title": "Explode JSON Tag Arrays Into Rows",
    "prompt": "Table `datasets(dataset_name, tags_json)` stores JSON arrays like `'[\"pii\",\"gold\"]'`. Using SQLite's `json_each`, explode tags and count how many datasets carry each `tag`. Return `tag` and `dataset_count`, ordered by `dataset_count` DESC, `tag` ASC.",
    "schemaSql": "CREATE TABLE datasets (dataset_name TEXT, tags_json TEXT);\nINSERT INTO datasets VALUES\n('fct_orders','[\"gold\",\"finance\",\"pii\"]'),\n('dim_users','[\"gold\",\"pii\"]'),\n('stg_clicks','[\"bronze\",\"clickstream\"]'),\n('fct_invoices','[\"gold\",\"finance\"]');",
    "tables": [
      "datasets"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: tag, dataset_count\n",
    "hint": "`FROM datasets, json_each(datasets.tags_json) AS j` exposes each array element as `j.value`!",
    "partial": {
      "concepts": [
        "json_each()",
        "Array Unnesting"
      ],
      "steps": [
        "Cross join `datasets` with `json_each(datasets.tags_json) j`.",
        "Group by `j.value` as `tag`.",
        "Count `COUNT(*)` and sort."
      ],
      "scaffold": "SELECT j.value AS tag, COUNT(*) AS dataset_count\nFROM datasets, json_each(datasets.tags_json) AS j\nGROUP BY ___\nORDER BY dataset_count DESC, tag ASC;"
    },
    "solution": "SELECT j.value AS tag, COUNT(*) AS dataset_count\nFROM datasets, json_each(datasets.tags_json) AS j\nGROUP BY tag\nORDER BY dataset_count DESC, tag ASC;",
    "explanation": "`json_each()` is SQLite's equivalent of Snowflake `FLATTEN` / BigQuery `UNNEST` / Postgres `jsonb_array_elements_text`."
  },
  {
    "id": "sql-de-m-12",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Self-Join / LAG",
      "Gaps"
    ],
    "title": "Consecutive 3-Day Pipeline Failure Streak",
    "prompt": "From `daily_pipeline_status(dt, status)` (1 row per calendar day), find all distinct dates `dt` that belong to a streak of at least 3 consecutive `'failed'` days. Return `dt` ordered ascending.",
    "schemaSql": "CREATE TABLE daily_pipeline_status (dt TEXT, status TEXT);\nINSERT INTO daily_pipeline_status VALUES\n('2026-03-01','ok'),('2026-03-02','failed'),('2026-03-03','failed'),\n('2026-03-04','failed'),('2026-03-05','failed'),('2026-03-06','ok'),\n('2026-03-07','failed'),('2026-03-08','failed');",
    "tables": [
      "daily_pipeline_status"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: dt\n",
    "hint": "Compute `julianday(dt) - ROW_NUMBER() OVER (ORDER BY dt)` for `'failed'` rows — consecutive dates share the exact same group key! Then `COUNT(*) OVER (PARTITION BY grp) >= 3`.",
    "partial": {
      "concepts": [
        "Gaps & Islands",
        "julianday() - ROW_NUMBER()"
      ],
      "steps": [
        "Filter `WHERE status = 'failed'`.",
        "Assign `grp = CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (ORDER BY dt)`.",
        "Keep islands where `COUNT(*) OVER (PARTITION BY grp) >= 3`."
      ],
      "scaffold": "WITH failed AS (\n  SELECT dt,\n    CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS grp\n  FROM daily_pipeline_status\n  WHERE ___\n),\nflagged AS (\n  SELECT dt, COUNT(*) OVER (PARTITION BY grp) AS streak_len\n  FROM failed\n)\nSELECT dt FROM flagged WHERE ___"
    },
    "solution": "WITH failed AS (\n  SELECT dt,\n    CAST(julianday(dt) AS INT) - ROW_NUMBER() OVER (ORDER BY dt) AS grp\n  FROM daily_pipeline_status\n  WHERE status = 'failed'\n),\nflagged AS (\n  SELECT dt, COUNT(*) OVER (PARTITION BY grp) AS streak_len\n  FROM failed\n)\nSELECT dt FROM flagged WHERE streak_len >= 3 ORDER BY dt ASC;",
    "explanation": "Subtracting `ROW_NUMBER()` from an integer day number produces an invariant island ID across contiguous dates."
  },
  {
    "id": "sql-de-m-13",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "NTILE",
      "Quartiles"
    ],
    "title": "Top Quartile Heavy-Hitter Warehouse Queries",
    "prompt": "Assign each query in `wh_query_hist(qid, user_id, credits_used)` into 4 equal-count quartiles (`NTILE(4) OVER (ORDER BY credits_used ASC)`) and return total `credits_used` per quartile (`quartile`, `total_credits`) rounded to 2 decimals. Order by `quartile` ASC.",
    "schemaSql": "CREATE TABLE wh_query_hist (qid INT, user_id INT, credits_used REAL);\nINSERT INTO wh_query_hist VALUES\n(1,10,0.5),(2,11,1.0),(3,12,2.0),(4,13,3.5),\n(5,10,8.0),(6,11,12.0),(7,12,25.0),(8,13,40.0);",
    "tables": [
      "wh_query_hist"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: quartile, total_credits\n",
    "hint": "Compute `NTILE(4) OVER (ORDER BY credits_used ASC) AS quartile` in a CTE, then aggregate `SUM(credits_used)` per `quartile`.",
    "partial": {
      "concepts": [
        "NTILE(4)",
        "CTE",
        "SUM()"
      ],
      "steps": [
        "Use `NTILE(4) OVER (ORDER BY credits_used ASC)` in a CTE.",
        "Group outer query by `quartile` and sum `credits_used`.",
        "Sort by `quartile ASC`."
      ],
      "scaffold": "WITH q AS (\n  SELECT credits_used,\n    NTILE(4) OVER (ORDER BY credits_used ASC) AS quartile\n  FROM wh_query_hist\n)\nSELECT quartile, ROUND(SUM(credits_used), 2) AS total_credits\nFROM q\nGROUP BY ___\nORDER BY quartile ASC;"
    },
    "solution": "WITH q AS (\n  SELECT credits_used,\n    NTILE(4) OVER (ORDER BY credits_used ASC) AS quartile\n  FROM wh_query_hist\n)\nSELECT quartile, ROUND(SUM(credits_used), 2) AS total_credits\nFROM q\nGROUP BY quartile\nORDER BY quartile ASC;",
    "explanation": "`NTILE(4)` reveals Pareto skew in warehouse compute: quartile 4 typically consumes the vast majority of credits."
  },
  {
    "id": "sql-de-m-14",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Deduplication",
      "Tie-Breaker"
    ],
    "title": "Deduplicate Streaming Events Keeping Earliest Ingestion",
    "prompt": "At-least-once Kafka delivery created duplicate `event_uuid` rows in `raw_events(id, event_uuid, payload, ingested_at)`. Keep exactly one row per `event_uuid`: the earliest `ingested_at`, breaking ties by smallest `id`. Return `id`, `event_uuid`, and `payload`, ordered by `id` ASC.",
    "schemaSql": "CREATE TABLE raw_events (id INT, event_uuid TEXT, payload TEXT, ingested_at TEXT);\nINSERT INTO raw_events VALUES\n(10,'u-1','a','2026-03-01 10:00:00'),\n(11,'u-1','a','2026-03-01 10:00:05'),\n(15,'u-2','b','2026-03-01 10:01:00'),\n(12,'u-2','b','2026-03-01 10:01:00'),\n(20,'u-3','c','2026-03-01 10:02:00');",
    "tables": [
      "raw_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: id, event_uuid, payload\n",
    "hint": "Use `ROW_NUMBER() OVER (PARTITION BY event_uuid ORDER BY ingested_at ASC, id ASC)` and select `rn = 1`.",
    "partial": {
      "concepts": [
        "ROW_NUMBER()",
        "Idempotent Dedup"
      ],
      "steps": [
        "Partition by `event_uuid`.",
        "Order by `ingested_at ASC, id ASC` for deterministic tie-breaking.",
        "Select rows where `rn = 1` and order by `id ASC`."
      ],
      "scaffold": "WITH dedup AS (\n  SELECT id, event_uuid, payload,\n    ROW_NUMBER() OVER (PARTITION BY event_uuid ORDER BY ingested_at ASC, ___ ASC) AS rn\n  FROM raw_events\n)\nSELECT id, event_uuid, payload FROM dedup WHERE rn = 1 ORDER BY id ASC;"
    },
    "solution": "WITH dedup AS (\n  SELECT id, event_uuid, payload,\n    ROW_NUMBER() OVER (PARTITION BY event_uuid ORDER BY ingested_at ASC, id ASC) AS rn\n  FROM raw_events\n)\nSELECT id, event_uuid, payload FROM dedup WHERE rn = 1 ORDER BY id ASC;",
    "explanation": "Adding `id ASC` as a secondary sort key guarantees deterministic deduplication even when two consumers ingest duplicates at the identical timestamp."
  },
  {
    "id": "sql-de-m-15",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "LAG",
      "Funnel"
    ],
    "title": "Duration Between Pipeline Stages",
    "prompt": "From `pipeline_stages(run_id, stage_order, stage_name, completed_at)`, compute `stage_sec` as the elapsed seconds since the previous stage of the same `run_id` (`CAST(ROUND((julianday(completed_at) - julianday(prev_ts)) * 86400) AS INT)`). Skip stage 1 (`prev_ts IS NOT NULL`). Return `run_id`, `stage_name`, and `stage_sec`, ordered by `run_id` ASC, `stage_order` ASC.",
    "schemaSql": "CREATE TABLE pipeline_stages (run_id INT, stage_order INT, stage_name TEXT, completed_at TEXT);\nINSERT INTO pipeline_stages VALUES\n(1,1,'extract','2026-03-01 00:00:00'),\n(1,2,'validate','2026-03-01 00:01:30'),\n(1,3,'load','2026-03-01 00:04:00'),\n(2,1,'extract','2026-03-01 01:00:00'),\n(2,2,'validate','2026-03-01 01:00:45');",
    "tables": [
      "pipeline_stages"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: run_id, stage_name, stage_sec\n",
    "hint": "Compute `LAG(completed_at) OVER (PARTITION BY run_id ORDER BY stage_order ASC) AS prev_ts`, then filter `WHERE prev_ts IS NOT NULL`.",
    "partial": {
      "concepts": [
        "LAG() PARTITION BY",
        "julianday() * 86400"
      ],
      "steps": [
        "Use `LAG(completed_at) OVER (PARTITION BY run_id ORDER BY stage_order)`.",
        "Filter `WHERE prev_ts IS NOT NULL`.",
        "Convert day diff to seconds via `* 86400` and round to INT."
      ],
      "scaffold": "WITH s AS (\n  SELECT run_id, stage_order, stage_name, completed_at,\n    LAG(completed_at) OVER (___) AS prev_ts\n  FROM pipeline_stages\n)\nSELECT run_id, stage_name,\n  CAST(ROUND((julianday(completed_at) - julianday(prev_ts)) * 86400) AS INT) AS stage_sec\nFROM s\nWHERE ___\nORDER BY run_id ASC, stage_order ASC;"
    },
    "solution": "WITH s AS (\n  SELECT run_id, stage_order, stage_name, completed_at,\n    LAG(completed_at) OVER (PARTITION BY run_id ORDER BY stage_order) AS prev_ts\n  FROM pipeline_stages\n)\nSELECT run_id, stage_name,\n  CAST(ROUND((julianday(completed_at) - julianday(prev_ts)) * 86400) AS INT) AS stage_sec\nFROM s\nWHERE prev_ts IS NOT NULL\nORDER BY run_id ASC, stage_order ASC;",
    "explanation": "`LAG()` partitioned by `run_id` converts milestone timestamps into per-stage duration metrics."
  },
  {
    "id": "sql-de-m-16",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Pivoting",
      "Conditional Aggregation"
    ],
    "title": "Monthly Revenue Pivot by Region",
    "prompt": "From `regional_sales(month, region, amount)`, pivot regional totals into one row per `month` with columns `month`, `na_rev`, `eu_rev`, and `apac_rev` (0 if no sales for a region in that month). Order by `month` ASC.",
    "schemaSql": "CREATE TABLE regional_sales (month TEXT, region TEXT, amount REAL);\nINSERT INTO regional_sales VALUES\n('2026-01','NA',100),('2026-01','EU',50),('2026-01','NA',25),\n('2026-02','EU',80),('2026-02','APAC',120);",
    "tables": [
      "regional_sales"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: month, na_rev, eu_rev, apac_rev\n",
    "hint": "Use `SUM(CASE WHEN region = 'NA' THEN amount ELSE 0 END)` so missing regions in a month default to `0` rather than `NULL`.",
    "partial": {
      "concepts": [
        "SQL Pivot",
        "SUM(CASE ... ELSE 0)"
      ],
      "steps": [
        "Group by `month`.",
        "Create three `SUM(CASE WHEN region = '...' THEN amount ELSE 0 END)` expressions.",
        "Order by `month ASC`."
      ],
      "scaffold": "SELECT\n  month,\n  SUM(CASE WHEN region = 'NA' THEN amount ELSE 0 END) AS na_rev,\n  SUM(CASE WHEN region = 'EU' THEN amount ELSE 0 END) AS eu_rev,\n  SUM(CASE WHEN region = 'APAC' THEN amount ELSE 0 END) AS apac_rev\nFROM regional_sales\nGROUP BY ___\nORDER BY month ASC;"
    },
    "solution": "SELECT\n  month,\n  SUM(CASE WHEN region = 'NA' THEN amount ELSE 0 END) AS na_rev,\n  SUM(CASE WHEN region = 'EU' THEN amount ELSE 0 END) AS eu_rev,\n  SUM(CASE WHEN region = 'APAC' THEN amount ELSE 0 END) AS apac_rev\nFROM regional_sales\nGROUP BY month\nORDER BY month ASC;",
    "explanation": "Portable conditional `SUM(CASE ... ELSE 0)` creates BI-ready pivot tables without vendor-specific `PIVOT` syntax."
  },
  {
    "id": "sql-de-m-17",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "EXISTS",
      "Anti-Join"
    ],
    "title": "Customers Who Ordered Every Month in Q1",
    "prompt": "From `q1_orders(customer_id, order_date)` containing dates in `2026-01`, `2026-02`, and `2026-03`, return `customer_id` for customers who placed at least one order in all 3 months (`2026-01`, `2026-02`, `2026-03`). Order by `customer_id` ASC.",
    "schemaSql": "CREATE TABLE q1_orders (customer_id INT, order_date TEXT);\nINSERT INTO q1_orders VALUES\n(1,'2026-01-05'),(1,'2026-01-20'),(1,'2026-02-11'),(1,'2026-03-04'),\n(2,'2026-01-10'),(2,'2026-03-15'),\n(3,'2026-01-01'),(3,'2026-02-01'),(3,'2026-03-01');",
    "tables": [
      "q1_orders"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: customer_id\n",
    "hint": "Filter `STRFTIME('%Y-%m', order_date) IN ('2026-01','2026-02','2026-03')` and use `HAVING COUNT(DISTINCT STRFTIME('%Y-%m', order_date)) = 3`.",
    "partial": {
      "concepts": [
        "Relational Division",
        "COUNT(DISTINCT ...)"
      ],
      "steps": [
        "Restrict dates to Q1 months via `WHERE STRFTIME('%Y-%m', order_date) IN ('2026-01','2026-02','2026-03')`.",
        "Group by `customer_id`.",
        "Apply `HAVING COUNT(DISTINCT STRFTIME('%Y-%m', order_date)) = 3`."
      ],
      "scaffold": "SELECT customer_id\nFROM q1_orders\nWHERE STRFTIME('%Y-%m', order_date) IN ('2026-01','2026-02','2026-03')\nGROUP BY ___\nHAVING COUNT(DISTINCT STRFTIME('%Y-%m', order_date)) = ___\nORDER BY customer_id ASC;"
    },
    "solution": "SELECT customer_id\nFROM q1_orders\nWHERE STRFTIME('%Y-%m', order_date) IN ('2026-01','2026-02','2026-03')\nGROUP BY customer_id\nHAVING COUNT(DISTINCT STRFTIME('%Y-%m', order_date)) = 3\nORDER BY customer_id ASC;",
    "explanation": "`COUNT(DISTINCT month) = 3` performs relational division cleanly even when a customer places multiple orders in the same month."
  },
  {
    "id": "sql-de-m-18",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Nth Value"
    ],
    "title": "Second Highest Latency Run Per Job",
    "prompt": "From `etl_runs(job_name, run_id, duration_sec)`, find each `job_name`'s second-highest distinct `duration_sec` (`second_max_sec`, or `NULL` if the job has fewer than 2 distinct durations). Order by `job_name` ASC.",
    "schemaSql": "CREATE TABLE etl_runs (job_name TEXT, run_id INT, duration_sec INT);\nINSERT INTO etl_runs VALUES\n('ingest',1,100),('ingest',2,200),('ingest',3,200),('ingest',4,150),\n('sync',5,80),('sync',6,80),\n('load',7,300),('load',8,120);",
    "tables": [
      "etl_runs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: job_name, second_max_sec\n",
    "hint": "Deduplicate `(job_name, duration_sec)` first or use `DENSE_RANK()`, then `MAX(CASE WHEN dr = 2 THEN duration_sec END)` per `job_name` so jobs with < 2 distinct durations still appear with `NULL`!",
    "partial": {
      "concepts": [
        "DENSE_RANK()",
        "Conditional MAX()"
      ],
      "steps": [
        "Compute `DENSE_RANK() OVER (PARTITION BY job_name ORDER BY duration_sec DESC) AS dr`.",
        "Group by `job_name` in outer query.",
        "Use `MAX(CASE WHEN dr = 2 THEN duration_sec END) AS second_max_sec`."
      ],
      "scaffold": "WITH r AS (\n  SELECT job_name, duration_sec,\n    DENSE_RANK() OVER (PARTITION BY job_name ORDER BY duration_sec DESC) AS dr\n  FROM etl_runs\n)\nSELECT job_name,\n  MAX(CASE WHEN dr = ___ THEN duration_sec END) AS second_max_sec\nFROM r\nGROUP BY job_name\nORDER BY job_name ASC;"
    },
    "solution": "WITH r AS (\n  SELECT job_name, duration_sec,\n    DENSE_RANK() OVER (PARTITION BY job_name ORDER BY duration_sec DESC) AS dr\n  FROM etl_runs\n)\nSELECT job_name,\n  MAX(CASE WHEN dr = 2 THEN duration_sec END) AS second_max_sec\nFROM r\nGROUP BY job_name\nORDER BY job_name ASC;",
    "explanation": "Grouping by `job_name` with `MAX(CASE WHEN dr = 2 ...)` preserves jobs like `'sync'` that only have 1 distinct value, emitting `NULL` instead of dropping them."
  },
  {
    "id": "sql-de-m-19",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "SCD Type 2",
      "Data Quality"
    ],
    "title": "Detect Overlapping SCD Type 2 Validity Ranges",
    "prompt": "In `dim_pricing_scd2(plan_id, valid_from, valid_to, price)`, find `plan_id` pairs `(id_a, id_b)` or overlapping `plan_id`s where a plan has two rows whose `[valid_from, valid_to]` intervals overlap (inclusive on start, exclusive/adjacent check: `a.valid_from < b.valid_to` or check `a.valid_from <= b.valid_to AND b.valid_from <= a.valid_to` with `a.rowid < b.rowid`). Return distinct `plan_id`s having overlapping intervals, ordered by `plan_id` ASC.",
    "schemaSql": "CREATE TABLE dim_pricing_scd2 (plan_id TEXT, valid_from TEXT, valid_to TEXT, price REAL);\nINSERT INTO dim_pricing_scd2 VALUES\n('basic','2026-01-01','2026-01-31',10),\n('basic','2026-02-01','2026-12-31',12),\n('pro','2026-01-01','2026-02-15',50),\n('pro','2026-02-10','2026-12-31',60),\n('ent','2026-01-01','2026-03-01',200),\n('ent','2026-03-02','2026-12-31',220);",
    "tables": [
      "dim_pricing_scd2"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: plan_id\n",
    "hint": "Two closed intervals `[s1, e1]` and `[s2, e2]` overlap iff `s1 <= e2 AND s2 <= e1` (or with `LEAD(valid_from)` after sorting by `valid_from`: `next_valid_from <= valid_to`)!",
    "partial": {
      "concepts": [
        "LEAD()",
        "Interval Overlap Detection"
      ],
      "steps": [
        "Sort rows per `plan_id` by `valid_from ASC`.",
        "Fetch `LEAD(valid_from) OVER (PARTITION BY plan_id ORDER BY valid_from) AS next_from`.",
        "Flag `WHERE next_from <= valid_to` and return distinct `plan_id`."
      ],
      "scaffold": "WITH ordered AS (\n  SELECT plan_id, valid_from, valid_to,\n    LEAD(valid_from) OVER (PARTITION BY plan_id ORDER BY valid_from) AS next_from\n  FROM dim_pricing_scd2\n)\nSELECT DISTINCT plan_id\nFROM ordered\nWHERE next_from <= ___\nORDER BY plan_id ASC;"
    },
    "solution": "WITH ordered AS (\n  SELECT plan_id, valid_from, valid_to,\n    LEAD(valid_from) OVER (PARTITION BY plan_id ORDER BY valid_from) AS next_from\n  FROM dim_pricing_scd2\n)\nSELECT DISTINCT plan_id\nFROM ordered\nWHERE next_from <= valid_to\nORDER BY plan_id ASC;",
    "explanation": "Checking `next_from <= valid_to` in a single `LEAD()` pass detects overlapping SCD2 dimensions in `O(n log n)` instead of an `O(n^2)` self-join."
  },
  {
    "id": "sql-de-m-20",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "FinOps",
      "Tiered Pricing"
    ],
    "title": "Tiered Warehouse Credit Billing",
    "prompt": "Compute total monthly bill per `org_id` from `usage_gb(org_id, gb_scanned)`: first 100 GB cost `$0.50/GB`, next 400 GB (101–500) cost `$0.40/GB`, and anything above 500 GB costs `$0.30/GB`. Return `org_id` and `bill_usd` rounded to 2 decimals, ordered by `bill_usd` DESC.",
    "schemaSql": "CREATE TABLE usage_gb (org_id TEXT, gb_scanned REAL);\nINSERT INTO usage_gb VALUES ('org_a',80),('org_b',250),('org_c',700);",
    "tables": [
      "usage_gb"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: org_id, bill_usd\n",
    "hint": "Compute progressive bracket math cleanly with `MIN`/`MAX` or `CASE`: tier 1 = `MIN(gb, 100)*0.5`, tier 2 = `MAX(0, MIN(gb, 500) - 100)*0.4`, tier 3 = `MAX(0, gb - 500)*0.3`.",
    "partial": {
      "concepts": [
        "MIN/MAX Tier Math",
        "Billing Logic"
      ],
      "steps": [
        "Tier 1: `MIN(gb_scanned, 100) * 0.50`.",
        "Tier 2: `MAX(0, MIN(gb_scanned, 500) - 100) * 0.40`.",
        "Tier 3: `MAX(0, gb_scanned - 500) * 0.30`."
      ],
      "scaffold": "SELECT org_id,\n  ROUND(___, ___) * 0.50 +\n    MAX(0, MIN(gb_scanned, 500) - 100) * 0.40 +\n    MAX(0, gb_scanned - 500) * 0.30,\n  2) AS bill_usd\nFROM usage_gb\nORDER BY bill_usd DESC;"
    },
    "solution": "SELECT org_id,\n  ROUND(\n    MIN(gb_scanned, 100) * 0.50 +\n    MAX(0, MIN(gb_scanned, 500) - 100) * 0.40 +\n    MAX(0, gb_scanned - 500) * 0.30,\n  2) AS bill_usd\nFROM usage_gb\nORDER BY bill_usd DESC;",
    "explanation": "Note: SQLite's scalar `MIN(a, b)` and `MAX(a, b)` make progressive tax/cloud pricing brackets clean and branchless."
  },
  {
    "id": "sql-de-m-21",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "LEAD",
      "Anomaly Detection"
    ],
    "title": "Detect Out-of-Order Event Timestamps",
    "prompt": "Events in `kafka_stream(partition_id, offset_id, event_ts)` should arrive monotonically (`event_ts >= prev_event_ts` per `partition_id` ordered by `offset_id`). Return `partition_id`, `offset_id`, `event_ts`, and `prev_event_ts` for any row whose `event_ts < prev_event_ts`. Order by `partition_id` ASC, `offset_id` ASC.",
    "schemaSql": "CREATE TABLE kafka_stream (partition_id INT, offset_id INT, event_ts TEXT);\nINSERT INTO kafka_stream VALUES\n(0,1,'2026-03-01 10:00:00'),(0,2,'2026-03-01 10:02:00'),(0,3,'2026-03-01 10:01:30'),\n(1,1,'2026-03-01 11:00:00'),(1,2,'2026-03-01 11:00:00'),(1,3,'2026-03-01 10:59:00');",
    "tables": [
      "kafka_stream"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: partition_id, offset_id, event_ts, prev_event_ts\n",
    "hint": "Use `LAG(event_ts) OVER (PARTITION BY partition_id ORDER BY offset_id ASC)` and filter `event_ts < prev_event_ts`.",
    "partial": {
      "concepts": [
        "LAG()",
        "Stream Watermark Check"
      ],
      "steps": [
        "Compute `LAG(event_ts) OVER (PARTITION BY partition_id ORDER BY offset_id ASC) AS prev_event_ts`.",
        "Filter `WHERE event_ts < prev_event_ts`.",
        "Order by `partition_id ASC, offset_id ASC`."
      ],
      "scaffold": "WITH lagged AS (\n  SELECT partition_id, offset_id, event_ts,\n    LAG(event_ts) OVER (PARTITION BY partition_id ORDER BY offset_id ASC) AS prev_event_ts\n  FROM kafka_stream\n)\nSELECT partition_id, offset_id, event_ts, prev_event_ts\nFROM lagged\nWHERE event_ts < ___\nORDER BY partition_id ASC, offset_id ASC;"
    },
    "solution": "WITH lagged AS (\n  SELECT partition_id, offset_id, event_ts,\n    LAG(event_ts) OVER (PARTITION BY partition_id ORDER BY offset_id ASC) AS prev_event_ts\n  FROM kafka_stream\n)\nSELECT partition_id, offset_id, event_ts, prev_event_ts\nFROM lagged\nWHERE event_ts < prev_event_ts\nORDER BY partition_id ASC, offset_id ASC;",
    "explanation": "Checking monotonic event time against Kafka partition offsets spots producer clock drift and late events requiring watermarks."
  },
  {
    "id": "sql-de-m-22",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Aggregations",
      "Market Basket"
    ],
    "title": "Most Frequently Co-Purchased Product Pairs",
    "prompt": "From `order_items(order_id, product)`, find pairs of distinct products bought together in the same order (`prod_a < prod_b`) with `pair_count >= 2`. Return `prod_a`, `prod_b`, and `pair_count`, ordered by `pair_count` DESC, `prod_a` ASC, `prod_b` ASC.",
    "schemaSql": "CREATE TABLE order_items (order_id INT, product TEXT);\nINSERT INTO order_items VALUES\n(1,'dbt'),(1,'snowflake'),(1,'airflow'),\n(2,'dbt'),(2,'snowflake'),\n(3,'dbt'),(3,'airflow'),\n(4,'dbt'),(4,'snowflake');",
    "tables": [
      "order_items"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: prod_a, prod_b, pair_count\n",
    "hint": "Self-join `order_items a` and `order_items b` on `a.order_id = b.order_id AND a.product < b.product` to prevent `(A,B)` + `(B,A)` duplicates and self-pairs `(A,A)`.",
    "partial": {
      "concepts": [
        "Self-Join Inequality",
        "HAVING"
      ],
      "steps": [
        "Self-join on `a.order_id = b.order_id AND a.product < b.product`.",
        "Group by `a.product, b.product`.",
        "Count `COUNT(*) AS pair_count` and keep `HAVING COUNT(*) >= 2`."
      ],
      "scaffold": "SELECT a.product AS prod_a, b.product AS prod_b, COUNT(*) AS pair_count\nFROM order_items a\nJOIN order_items b ON a.order_id = b.order_id AND a.product < ___\nGROUP BY a.product, b.product\nHAVING COUNT(*) >= 2\nORDER BY pair_count DESC, prod_a ASC, prod_b ASC;"
    },
    "solution": "SELECT a.product AS prod_a, b.product AS prod_b, COUNT(*) AS pair_count\nFROM order_items a\nJOIN order_items b ON a.order_id = b.order_id AND a.product < b.product\nGROUP BY a.product, b.product\nHAVING COUNT(*) >= 2\nORDER BY pair_count DESC, prod_a ASC, prod_b ASC;",
    "explanation": "The strict inequality `a.product < b.product` produces canonical sorted pairs in a single join."
  },
  {
    "id": "sql-de-m-23",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Subquery",
      "Completeness"
    ],
    "title": "Tables Failing Daily Row-Count SLA vs 3-Day Average",
    "prompt": "From `daily_loads(table_name, dt, row_cnt)` where the latest date is `'2026-03-04'`, compare `'2026-03-04'`'s `row_cnt` (`today_rows`) against the average `row_cnt` across `'2026-03-01'` to `'2026-03-03'` (`baseline_avg`). Return tables where `today_rows < 0.5 * baseline_avg` with `table_name`, `today_rows`, and `ROUND(baseline_avg, 1) AS baseline_avg`, ordered by `table_name` ASC.",
    "schemaSql": "CREATE TABLE daily_loads (table_name TEXT, dt TEXT, row_cnt INT);\nINSERT INTO daily_loads VALUES\n('orders','2026-03-01',1000),('orders','2026-03-02',1100),('orders','2026-03-03',900),('orders','2026-03-04',200),\n('users','2026-03-01',500),('users','2026-03-02',520),('users','2026-03-03',480),('users','2026-03-04',490),\n('clicks','2026-03-01',4000),('clicks','2026-03-02',4200),('clicks','2026-03-03',3800),('clicks','2026-03-04',1500);",
    "tables": [
      "daily_loads"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: table_name, today_rows, baseline_avg\n",
    "hint": "Compute both `today_rows` and `baseline_avg` in one `GROUP BY table_name` using `CASE WHEN dt = '2026-03-04'` and `CASE WHEN dt < '2026-03-04'`!",
    "partial": {
      "concepts": [
        "Conditional AVG()",
        "Anomaly Check"
      ],
      "steps": [
        "Aggregate `MAX(CASE WHEN dt = '2026-03-04' THEN row_cnt END) AS today_rows`.",
        "Aggregate `AVG(CASE WHEN dt BETWEEN '2026-03-01' AND '2026-03-03' THEN row_cnt END) AS baseline_avg`.",
        "Filter `HAVING today_rows < 0.5 * baseline_avg`."
      ],
      "scaffold": "SELECT\n  table_name,\n  MAX(CASE WHEN ___ THEN row_cnt END) AS today_rows,\n  ROUND(AVG(CASE WHEN ___ THEN row_cnt END), 1) AS baseline_avg\nFROM daily_loads\nGROUP BY table_name\nHAVING ___\nORDER BY table_name ASC;"
    },
    "solution": "SELECT\n  table_name,\n  MAX(CASE WHEN dt = '2026-03-04' THEN row_cnt END) AS today_rows,\n  ROUND(AVG(CASE WHEN dt BETWEEN '2026-03-01' AND '2026-03-03' THEN row_cnt END), 1) AS baseline_avg\nFROM daily_loads\nGROUP BY table_name\nHAVING today_rows < 0.5 * AVG(CASE WHEN dt BETWEEN '2026-03-01' AND '2026-03-03' THEN row_cnt END)\nORDER BY table_name ASC;",
    "explanation": "`AVG(CASE ... END)` ignores `NULL`s for non-matching dates, letting you compare today against a trailing baseline in one table pass."
  },
  {
    "id": "sql-de-m-24",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Lineage",
      "Multi-Join"
    ],
    "title": "Two-Hop Downstream Table Impact Analysis",
    "prompt": "Given `table_lineage(upstream_table, downstream_table)`, find all distinct tables impacted within 1 OR 2 hops downstream of `'raw_orders'` (exclude `'raw_orders'` itself). Return `impacted_table` and `min_hops` (`1` or `2`), ordered by `min_hops` ASC, `impacted_table` ASC.",
    "schemaSql": "CREATE TABLE table_lineage (upstream_table TEXT, downstream_table TEXT);\nINSERT INTO table_lineage VALUES\n('raw_orders','stg_orders'),\n('stg_orders','fct_orders'),\n('stg_orders','dim_order_flags'),\n('fct_orders','mart_rev'),\n('raw_users','stg_users');",
    "tables": [
      "table_lineage"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: impacted_table, min_hops\n",
    "hint": "Union 1-hop (`WHERE upstream_table = 'raw_orders'`) with 2-hop (joining `table_lineage` to itself), then take `MIN(hops)` per `impacted_table`.",
    "partial": {
      "concepts": [
        "UNION ALL",
        "Self-Join",
        "MIN()"
      ],
      "steps": [
        "Select 1-hop targets with `1 AS hops`.",
        "`UNION ALL` 2-hop targets by joining `l1.downstream_table = l2.upstream_table` with `2 AS hops`.",
        "Group by `impacted_table` taking `MIN(hops)`."
      ],
      "scaffold": "WITH hops AS (\n  SELECT downstream_table AS impacted_table, 1 AS hop\n  FROM table_lineage WHERE ___\n  UNION ALL\n  SELECT l2.downstream_table, 2 AS hop\n  FROM table_lineage l1\n  JOIN table_lineage l2 ON l1.downstream_table = l2.upstream_table\n  WHERE ___\n)\nSELECT impacted_table, MIN(hop) AS min_hops\nFROM hops\nWHERE ___\nGROUP BY impacted_table\nORDER BY min_hops ASC, impacted_table ASC;"
    },
    "solution": "WITH hops AS (\n  SELECT downstream_table AS impacted_table, 1 AS hop\n  FROM table_lineage WHERE upstream_table = 'raw_orders'\n  UNION ALL\n  SELECT l2.downstream_table, 2 AS hop\n  FROM table_lineage l1\n  JOIN table_lineage l2 ON l1.downstream_table = l2.upstream_table\n  WHERE l1.upstream_table = 'raw_orders'\n)\nSELECT impacted_table, MIN(hop) AS min_hops\nFROM hops\nWHERE impacted_table <> 'raw_orders'\nGROUP BY impacted_table\nORDER BY min_hops ASC, impacted_table ASC;",
    "explanation": "Fixed-hop self-joins map immediate downstream dbt/warehouse dependencies before a breaking schema migration."
  },
  {
    "id": "sql-de-m-25",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Cohort",
      "Window Functions"
    ],
    "title": "Percentage of Total Warehouse Cost by Top Query Tag",
    "prompt": "From `query_costs(team, query_tag, cost_usd)`, rank `query_tag`s within each `team` by total `cost_usd` (`SUM(cost_usd)`) and compute each tag's `team_cost_pct` (percentage of that team's total cost, rounded to 1 decimal). Return only each team's #1 most expensive `query_tag`: `team`, `query_tag`, `tag_cost`, `team_cost_pct`. Order by `tag_cost` DESC.",
    "schemaSql": "CREATE TABLE query_costs (team TEXT, query_tag TEXT, cost_usd REAL);\nINSERT INTO query_costs VALUES\n('bi','dashboard',40),('bi','dashboard',60),('bi','adhoc',25),\n('ml','training',300),('ml','scoring',100),('ml','scoring',100);",
    "tables": [
      "query_costs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: team, query_tag, tag_cost, team_cost_pct\n",
    "hint": "First aggregate `(team, query_tag)` in a CTE, then apply `SUM(tag_cost) OVER (PARTITION BY team)` and `ROW_NUMBER() OVER (PARTITION BY team ORDER BY tag_cost DESC)` in a second CTE!",
    "partial": {
      "concepts": [
        "Aggregated CTE + Window",
        "ROW_NUMBER()"
      ],
      "steps": [
        "CTE 1: Group by `team, query_tag` to get `tag_cost`.",
        "CTE 2: Compute `SUM(tag_cost) OVER (PARTITION BY team)` and `ROW_NUMBER() OVER (PARTITION BY team ORDER BY tag_cost DESC)`.",
        "Select `rn = 1` and compute `ROUND(100.0 * tag_cost / team_total, 1)`."
      ],
      "scaffold": "WITH per_tag AS (\n  SELECT team, query_tag, SUM(cost_usd) AS tag_cost\n  FROM query_costs GROUP BY team, query_tag\n),\nranked AS (\n  SELECT team, query_tag, tag_cost,\n    SUM(tag_cost) OVER (PARTITION BY team) AS team_total,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM per_tag\n)\nSELECT team, query_tag, tag_cost, ROUND(100.0 * tag_cost / team_total, 1) AS team_cost_pct\nFROM ranked WHERE rn = 1 ORDER BY tag_cost DESC;"
    },
    "solution": "WITH per_tag AS (\n  SELECT team, query_tag, SUM(cost_usd) AS tag_cost\n  FROM query_costs GROUP BY team, query_tag\n),\nranked AS (\n  SELECT team, query_tag, tag_cost,\n    SUM(tag_cost) OVER (PARTITION BY team) AS team_total,\n    ROW_NUMBER() OVER (PARTITION BY team ORDER BY tag_cost DESC) AS rn\n  FROM per_tag\n)\nSELECT team, query_tag, tag_cost, ROUND(100.0 * tag_cost / team_total, 1) AS team_cost_pct\nFROM ranked WHERE rn = 1 ORDER BY tag_cost DESC;",
    "explanation": "Window functions evaluate after `GROUP BY`, so chaining a grouped CTE into a windowed CTE is clean and readable."
  },
  {
    "id": "sql-de-m-26",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Consecutive",
      "Window Functions"
    ],
    "title": "3 Consecutive Identical Sensor Readings (Stuck Sensor)",
    "prompt": "From `sensor_readings(sensor_id, seq, reading)` where `seq` increments by 1 per sensor, find any `sensor_id` that emitted the exact same `reading` at least 3 consecutive times (`seq`, `seq+1`, `seq+2`). Return distinct `sensor_id`s ordered ASC.",
    "schemaSql": "CREATE TABLE sensor_readings (sensor_id TEXT, seq INT, reading INT);\nINSERT INTO sensor_readings VALUES\n('s1',1,50),('s1',2,50),('s1',3,50),('s1',4,52),\n('s2',1,10),('s2',2,20),('s2',3,10),('s2',4,10),\n('s3',1,99),('s3',2,99),('s3',3,99);",
    "tables": [
      "sensor_readings"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: sensor_id\n",
    "hint": "Use `LAG(reading, 1)` and `LAG(reading, 2)` partitioned by `sensor_id` ordered by `seq` (and verify `seq - prev2_seq = 2` if gaps are possible!).",
    "partial": {
      "concepts": [
        "LAG(col, 1) & LAG(col, 2)",
        "Telemetry QA"
      ],
      "steps": [
        "Fetch `LAG(reading, 1)` and `LAG(reading, 2)` partitioned by `sensor_id`.",
        "Check `reading = r1 AND reading = r2`.",
        "Return distinct `sensor_id`s ordered ASC."
      ],
      "scaffold": "WITH w AS (\n  SELECT sensor_id, reading,\n    LAG(reading, 1) OVER (___) AS r1,\n    LAG(reading, 2) OVER (___) AS r2\n  FROM sensor_readings\n)\nSELECT DISTINCT sensor_id FROM w WHERE ___"
    },
    "solution": "WITH w AS (\n  SELECT sensor_id, reading,\n    LAG(reading, 1) OVER (PARTITION BY sensor_id ORDER BY seq) AS r1,\n    LAG(reading, 2) OVER (PARTITION BY sensor_id ORDER BY seq) AS r2\n  FROM sensor_readings\n)\nSELECT DISTINCT sensor_id FROM w WHERE reading = r1 AND reading = r2 ORDER BY sensor_id ASC;",
    "explanation": "`LAG(col, k)` checks k-consecutive identical states in a single sorted scan without three-way self-joins."
  },
  {
    "id": "sql-de-m-27",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Data Quality",
      "Null Rate"
    ],
    "title": "Column Null-Rate Profiling Report",
    "prompt": "Profile `dim_users_raw(id, email, country, phone)` by unpivoting into 3 rows (`column_name`: `'email'`, `'country'`, `'phone'`) with `null_pct` (percentage of rows where that column is `NULL` or empty `''`, rounded to 1 decimal). Order by `null_pct` DESC, `column_name` ASC.",
    "schemaSql": "CREATE TABLE dim_users_raw (id INT, email TEXT, country TEXT, phone TEXT);\nINSERT INTO dim_users_raw VALUES\n(1,'a@x.io','US','555-1'),\n(2,NULL,'CA',NULL),\n(3,'c@x.io','','555-3'),\n(4,'d@x.io',NULL,'');",
    "tables": [
      "dim_users_raw"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: column_name, null_pct\n",
    "hint": "Compute the 3 metrics in a single scan CTE or use `UNION ALL` for `'email'`, `'country'`, `'phone'` checking `TRIM(COALESCE(col, '')) = ''`.",
    "partial": {
      "concepts": [
        "Unpivot via UNION ALL",
        "Data Profiling"
      ],
      "steps": [
        "Write one `SELECT 'email' AS column_name, ...` per profiled column.",
        "Use `100.0 * SUM(CASE WHEN COALESCE(col, '') = '' THEN 1 ELSE 0 END) / COUNT(*)`.",
        "Combine with `UNION ALL` and sort."
      ],
      "scaffold": "SELECT 'email' AS column_name, ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) AS null_pct FROM dim_users_raw\nUNION ALL\nSELECT 'country', ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) FROM dim_users_raw\nUNION ALL\nSELECT 'phone', ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) FROM dim_users_raw\nORDER BY null_pct DESC, column_name ASC;"
    },
    "solution": "SELECT 'email' AS column_name, ROUND(100.0 * SUM(CASE WHEN COALESCE(email,'')='' THEN 1 ELSE 0 END) / COUNT(*), 1) AS null_pct FROM dim_users_raw\nUNION ALL\nSELECT 'country', ROUND(100.0 * SUM(CASE WHEN COALESCE(country,'')='' THEN 1 ELSE 0 END) / COUNT(*), 1) FROM dim_users_raw\nUNION ALL\nSELECT 'phone', ROUND(100.0 * SUM(CASE WHEN COALESCE(phone,'')='' THEN 1 ELSE 0 END) / COUNT(*), 1) FROM dim_users_raw\nORDER BY null_pct DESC, column_name ASC;",
    "explanation": "Unpivoting column completeness metrics produces standardized data-observability profiles."
  },
  {
    "id": "sql-de-m-28",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Retention",
      "Rolling Distinct"
    ],
    "title": "Daily Cumulative Unique Users",
    "prompt": "From `app_events(user_id, dt)`, for every date `dt` present in the table, calculate `new_users` (users whose very first event was on `dt`) and `cum_unique_users` (running total of distinct users seen up to `dt`). Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE app_events (user_id INT, dt TEXT);\nINSERT INTO app_events VALUES\n(1,'2026-03-01'),(2,'2026-03-01'),\n(1,'2026-03-02'),(3,'2026-03-02'),\n(2,'2026-03-03'),(4,'2026-03-03'),(5,'2026-03-03');",
    "tables": [
      "app_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, new_users, cum_unique_users\n",
    "hint": "Find each user's `first_dt = MIN(dt)` first! Counting how many users have `first_dt = dt` gives `new_users`, and taking a running `SUM(new_users)` gives `cum_unique_users`!",
    "partial": {
      "concepts": [
        "First-Seen Cohort",
        "Running SUM()"
      ],
      "steps": [
        "CTE 1: Find `first_dt = MIN(dt)` per `user_id`.",
        "CTE 2: Group by `first_dt` to get `new_users` per day (join with distinct `dt` if any day had 0 new users).",
        "Outer query: `SUM(new_users) OVER (ORDER BY dt)`."
      ],
      "scaffold": "WITH firsts AS (\n  SELECT user_id, MIN(dt) AS first_dt FROM app_events GROUP BY ___\n),\ndates AS (SELECT DISTINCT dt FROM app_events),\ndaily AS (\n  SELECT d.dt, COUNT(f.user_id) AS new_users\n  FROM dates d LEFT JOIN firsts f ON d.dt = f.first_dt\n  GROUP BY ___\n)\nSELECT dt, new_users, SUM(new_users) OVER (ORDER BY dt) AS cum_unique_users\nFROM daily ORDER BY dt ASC;"
    },
    "solution": "WITH firsts AS (\n  SELECT user_id, MIN(dt) AS first_dt FROM app_events GROUP BY user_id\n),\ndates AS (SELECT DISTINCT dt FROM app_events),\ndaily AS (\n  SELECT d.dt, COUNT(f.user_id) AS new_users\n  FROM dates d LEFT JOIN firsts f ON d.dt = f.first_dt\n  GROUP BY d.dt\n)\nSELECT dt, new_users, SUM(new_users) OVER (ORDER BY dt) AS cum_unique_users\nFROM daily ORDER BY dt ASC;",
    "explanation": "Because `COUNT(DISTINCT)` isn't supported as an ordered running window frame in standard SQL, counting each user once on their `MIN(dt)` and taking a running `SUM` solves cumulative distinct users in `O(n log n)`."
  },
  {
    "id": "sql-de-m-29",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Subquery",
      "Threshold"
    ],
    "title": "Departments With Above-Average Order Value",
    "prompt": "From `store_orders(order_id, dept, amount)`, return each `dept` whose `AVG(amount)` is strictly higher than the overall global average order `amount`. Return `dept` and `ROUND(AVG(amount), 2) AS dept_avg`, ordered by `dept_avg` DESC.",
    "schemaSql": "CREATE TABLE store_orders (order_id INT, dept TEXT, amount REAL);\nINSERT INTO store_orders VALUES\n(1,'electronics',500),(2,'electronics',300),\n(3,'books',20),(4,'books',40),\n(5,'cloud',250),(6,'cloud',230);",
    "tables": [
      "store_orders"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dept, dept_avg\n",
    "hint": "Use `HAVING AVG(amount) > (SELECT AVG(amount) FROM store_orders)`.",
    "partial": {
      "concepts": [
        "HAVING + Scalar Subquery"
      ],
      "steps": [
        "Group by `dept`.",
        "Compute `ROUND(AVG(amount), 2) AS dept_avg`.",
        "Filter `HAVING AVG(amount) > (SELECT AVG(amount) FROM store_orders)`."
      ],
      "scaffold": "SELECT dept, ROUND(AVG(amount), 2) AS dept_avg\nFROM store_orders\nGROUP BY dept\nHAVING ___\nORDER BY dept_avg DESC;"
    },
    "solution": "SELECT dept, ROUND(AVG(amount), 2) AS dept_avg\nFROM store_orders\nGROUP BY dept\nHAVING AVG(amount) > (SELECT AVG(amount) FROM store_orders)\nORDER BY dept_avg DESC;",
    "explanation": "Comparing group averages against the unweighted global row average avoids Simpson's paradox."
  },
  {
    "id": "sql-de-m-30",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Calendar",
      "Backfill"
    ],
    "title": "Zero-Fill Sparse Daily Metric Series",
    "prompt": "Using `calendar_days(dt)` and sparse `ingest_daily(dt, rows_loaded)`, return all calendar days with `COALESCE(rows_loaded, 0) AS rows_loaded` and `7-day` or `3-day`? Wait: compute `rows_loaded` and cumulative `cum_rows` across all calendar days ordered by `dt` ASC.",
    "schemaSql": "CREATE TABLE calendar_days (dt TEXT);\nCREATE TABLE ingest_daily (dt TEXT, rows_loaded INT);\nINSERT INTO calendar_days VALUES ('2026-03-01'),('2026-03-02'),('2026-03-03'),('2026-03-04');\nINSERT INTO ingest_daily VALUES ('2026-03-01',100),('2026-03-03',250);",
    "tables": [
      "calendar_days",
      "ingest_daily"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, rows_loaded, cum_rows\n",
    "hint": "`LEFT JOIN` `ingest_daily` onto `calendar_days`, coalesce missing days to `0`, then apply `SUM(...) OVER (ORDER BY c.dt)`.",
    "partial": {
      "concepts": [
        "Date Spine LEFT JOIN",
        "COALESCE",
        "Running SUM"
      ],
      "steps": [
        "`LEFT JOIN ingest_daily i ON c.dt = i.dt`.",
        "Replace NULLs with `COALESCE(i.rows_loaded, 0)`.",
        "Apply `SUM(COALESCE(i.rows_loaded, 0)) OVER (ORDER BY c.dt)`."
      ],
      "scaffold": "SELECT c.dt,\n  COALESCE(i.rows_loaded, 0) AS rows_loaded,\n  SUM(COALESCE(i.rows_loaded, 0)) OVER (ORDER BY ___\nFROM  /* complete WHERE / GROUP BY / ORDER BY */ c\nLEFT JOIN ingest_daily i ON c.dt = i.dt\nORDER BY c.dt ASC;"
    },
    "solution": "SELECT c.dt,\n  COALESCE(i.rows_loaded, 0) AS rows_loaded,\n  SUM(COALESCE(i.rows_loaded, 0)) OVER (ORDER BY c.dt) AS cum_rows\nFROM calendar_days c\nLEFT JOIN ingest_daily i ON c.dt = i.dt\nORDER BY c.dt ASC;",
    "explanation": "Joining sparse fact metrics to a dense date spine guarantees downstream dashboards and moving windows never skip quiet days."
  },
  {
    "id": "sql-de-m-31",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Strings",
      "Parsing"
    ],
    "title": "Parse S3 Partition Keys From Object Paths",
    "prompt": "Object keys in `s3_objects(key_path, size_bytes)` follow `'s3://lake/events/dt=YYYY-MM-DD/file.parquet'`. Extract the `YYYY-MM-DD` partition date (`dt`) and sum `size_bytes` (`total_bytes`) per `dt`. Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE s3_objects (key_path TEXT, size_bytes INT);\nINSERT INTO s3_objects VALUES\n('s3://lake/events/dt=2026-03-01/part-0.parquet',1000),\n('s3://lake/events/dt=2026-03-01/part-1.parquet',1500),\n('s3://lake/events/dt=2026-03-02/part-0.parquet',2200);",
    "tables": [
      "s3_objects"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, total_bytes\n",
    "hint": "Locate `'dt='` using `INSTR(key_path, 'dt=')` and take the next 10 characters with `SUBSTR(key_path, INSTR(key_path, 'dt=') + 3, 10)`!",
    "partial": {
      "concepts": [
        "INSTR()",
        "SUBSTR()",
        "Hive Partitioning"
      ],
      "steps": [
        "Find `'dt='` offset with `INSTR(key_path, 'dt=')`.",
        "Slice 10 characters starting at `offset + 3`.",
        "Group by `dt` and sum `size_bytes`."
      ],
      "scaffold": "SELECT\n  SUBSTR(key_path, INSTR(key_path, 'dt=') + 3, 10) AS dt,\n  SUM(size_bytes) AS total_bytes\nFROM s3_objects\nGROUP BY ___\nORDER BY dt ASC;"
    },
    "solution": "SELECT\n  SUBSTR(key_path, INSTR(key_path, 'dt=') + 3, 10) AS dt,\n  SUM(size_bytes) AS total_bytes\nFROM s3_objects\nGROUP BY dt\nORDER BY dt ASC;",
    "explanation": "Extracting Hive-style `dt=YYYY-MM-DD` partition keys directly from S3 inventory manifests lets you audit partition growth without scanning Parquet files."
  },
  {
    "id": "sql-de-m-32",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Window Functions",
      "Percent Change"
    ],
    "title": "Largest Single-Day Drop in Daily Active Users",
    "prompt": "From `dau_metrics(dt, dau)`, compute day-over-day change `delta = dau - prev_dau` and find the single date with the largest negative drop (most negative `delta`). Return `dt`, `prev_dau`, `dau`, and `delta`.",
    "schemaSql": "CREATE TABLE dau_metrics (dt TEXT, dau INT);\nINSERT INTO dau_metrics VALUES\n('2026-03-01',1000),('2026-03-02',1150),('2026-03-03',720),\n('2026-03-04',850),('2026-03-05',600);",
    "tables": [
      "dau_metrics"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return columns: dt, prev_dau, dau, delta\n",
    "hint": "Use `LAG(dau) OVER (ORDER BY dt)` in a CTE, exclude the first day (`prev_dau IS NOT NULL`), sort by `delta ASC`, and take `LIMIT 1`.",
    "partial": {
      "concepts": [
        "LAG()",
        "ORDER BY ... LIMIT 1"
      ],
      "steps": [
        "Fetch `LAG(dau) OVER (ORDER BY dt) AS prev_dau`.",
        "Filter `WHERE prev_dau IS NOT NULL AND dau - prev_dau < 0`.",
        "Order by `(dau - prev_dau) ASC LIMIT 1`."
      ],
      "scaffold": "WITH d AS (\n  SELECT dt, dau, LAG(dau) OVER (___) AS prev_dau\n  FROM dau_metrics\n)\nSELECT dt, prev_dau, dau, (dau - prev_dau) AS delta\nFROM d\nWHERE ___\nORDER BY delta ASC LIMIT 1;"
    },
    "solution": "WITH d AS (\n  SELECT dt, dau, LAG(dau) OVER (ORDER BY dt) AS prev_dau\n  FROM dau_metrics\n)\nSELECT dt, prev_dau, dau, (dau - prev_dau) AS delta\nFROM d\nWHERE prev_dau IS NOT NULL AND dau < prev_dau\nORDER BY delta ASC LIMIT 1;",
    "explanation": "`LAG()` paired with `ORDER BY delta ASC LIMIT 1` immediately isolates the sharpest telemetry drop."
  },
  {
    "id": "sql-de-m-33",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Aggregations",
      "Data Quality"
    ],
    "title": "Detect Conflicting Customer Emails Across Sources",
    "prompt": "Master Data Management (`mdm_records(customer_id, source_sys, email)`) merges CRM and Billing feeds. Find every `customer_id` that has more than 1 distinct non-null normalized email (`LOWER(TRIM(email))`). Return `customer_id` and `distinct_emails`, ordered by `customer_id` ASC.",
    "schemaSql": "CREATE TABLE mdm_records (customer_id INT, source_sys TEXT, email TEXT);\nINSERT INTO mdm_records VALUES\n(1,'crm','Alice@Acme.io'),(1,'billing','alice@acme.io'),\n(2,'crm','bob@acme.io'),(2,'billing','bob.work@acme.io'),\n(3,'crm','carol@acme.io'),(3,'billing',NULL);",
    "tables": [
      "mdm_records"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: customer_id, distinct_emails\n",
    "hint": "`COUNT(DISTINCT LOWER(TRIM(email)))` ignores `NULL`s and case/whitespace differences, catching only genuine email conflicts.",
    "partial": {
      "concepts": [
        "COUNT(DISTINCT ...)",
        "Normalization"
      ],
      "steps": [
        "Normalize email inside `COUNT(DISTINCT LOWER(TRIM(email)))`.",
        "Group by `customer_id`.",
        "Keep `HAVING COUNT(DISTINCT LOWER(TRIM(email))) > 1`."
      ],
      "scaffold": "SELECT customer_id,\n  COUNT(DISTINCT LOWER(TRIM(email))) AS distinct_emails\nFROM mdm_records\nGROUP BY customer_id\nHAVING ___\nORDER BY customer_id ASC;"
    },
    "solution": "SELECT customer_id,\n  COUNT(DISTINCT LOWER(TRIM(email))) AS distinct_emails\nFROM mdm_records\nGROUP BY customer_id\nHAVING COUNT(DISTINCT LOWER(TRIM(email))) > 1\nORDER BY customer_id ASC;",
    "explanation": "Normalizing inside `COUNT(DISTINCT ...)` ensures casing discrepancies don't produce false MDM conflict alerts."
  },
  {
    "id": "sql-de-m-34",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Share"
    ],
    "title": "Pipeline Cost Allocation Including Shared Overhead",
    "prompt": "Compute costs in `compute_jobs(team, job_type, cost_usd)` where `team = 'SHARED'` overhead must be split proportionally across non-shared teams based on their direct `cost_usd` share. Return `team`, `direct_cost`, and `allocated_total` rounded to 2 decimals, ordered by `allocated_total` DESC.",
    "schemaSql": "CREATE TABLE compute_jobs (team TEXT, job_type TEXT, cost_usd REAL);\nINSERT INTO compute_jobs VALUES\n('data','etl',300),('ml','train',700),('SHARED','metastore',200);",
    "tables": [
      "compute_jobs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: team, direct_cost, allocated_total\n",
    "hint": "Compute each non-shared team's `direct_cost`, divide by `SUM(direct_cost) OVER ()` to get its proportion, and add `proportion * shared_cost`!",
    "partial": {
      "concepts": [
        "FinOps Cost Allocation",
        "SUM() OVER ()"
      ],
      "steps": [
        "Sum direct costs for `team <> 'SHARED'` per team.",
        "Get total shared pool from `WHERE team = 'SHARED'`.",
        "Allocate `direct_cost + shared_pool * (direct_cost / SUM(direct_cost) OVER ())`."
      ],
      "scaffold": "WITH direct AS (\n  SELECT team, SUM(cost_usd) AS direct_cost\n  FROM compute_jobs WHERE ___\n),\nshared AS (\n  SELECT COALESCE(SUM(cost_usd), 0) AS pool FROM compute_jobs WHERE ___\n)\nSELECT d.team, ROUND(d.direct_cost, 2) AS direct_cost,\n  ROUND(d.direct_cost + s.pool * (d.direct_cost / SUM(d.direct_cost) OVER ()), 2) AS allocated_total\nFROM direct d CROSS JOIN shared s\nORDER BY allocated_total DESC;"
    },
    "solution": "WITH direct AS (\n  SELECT team, SUM(cost_usd) AS direct_cost\n  FROM compute_jobs WHERE team <> 'SHARED' GROUP BY team\n),\nshared AS (\n  SELECT COALESCE(SUM(cost_usd), 0) AS pool FROM compute_jobs WHERE team = 'SHARED'\n)\nSELECT d.team, ROUND(d.direct_cost, 2) AS direct_cost,\n  ROUND(d.direct_cost + s.pool * (d.direct_cost / SUM(d.direct_cost) OVER ()), 2) AS allocated_total\nFROM direct d CROSS JOIN shared s\nORDER BY allocated_total DESC;",
    "explanation": "Proportional FinOps showback splits shared platform infrastructure fairly using each team's share of direct compute."
  },
  {
    "id": "sql-de-m-35",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Funnel",
      "Conditional Join"
    ],
    "title": "Two-Step Ordered User Conversion Funnel",
    "prompt": "From `funnel_events(user_id, step, ts)` (`'signup'` then `'activated'`), count total `signup_users` and `activated_after_signup` (users whose `'activated'` timestamp is strictly AFTER their earliest `'signup'` timestamp). Return `signup_users`, `activated_after_signup`, and `conv_pct` rounded to 2 decimals.",
    "schemaSql": "CREATE TABLE funnel_events (user_id INT, step TEXT, ts TEXT);\nINSERT INTO funnel_events VALUES\n(1,'signup','2026-03-01 10:00'),(1,'activated','2026-03-01 10:05'),\n(2,'signup','2026-03-01 11:00'),\n(3,'activated','2026-03-01 09:00'),(3,'signup','2026-03-01 12:00'),\n(4,'signup','2026-03-02 08:00'),(4,'activated','2026-03-02 08:10');",
    "tables": [
      "funnel_events"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return columns: signup_users, activated_after_signup, conv_pct\n",
    "hint": "Compute `MIN(CASE WHEN step='signup' THEN ts END)` and `MAX(CASE WHEN step='activated' THEN ts END)` per `user_id`!",
    "partial": {
      "concepts": [
        "Ordered Funnel",
        "Conditional MIN/MAX"
      ],
      "steps": [
        "Aggregate per `user_id` to find `signup_ts = MIN(CASE WHEN step='signup' THEN ts END)` and `act_ts = MAX(CASE WHEN step='activated' THEN ts END)`.",
        "Filter `WHERE signup_ts IS NOT NULL`.",
        "Count users where `act_ts > signup_ts`."
      ],
      "scaffold": "WITH u AS (\n  SELECT user_id,\n    MIN(CASE WHEN ___ THEN ts END) AS signup_ts,\n    MAX(CASE WHEN ___ THEN ts END) AS act_ts\n  FROM funnel_events GROUP BY user_id\n)\nSELECT\n  COUNT(signup_ts) AS signup_users,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS activated_after_signup,\n  ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(signup_ts), 2) AS conv_pct\nFROM u WHERE ___"
    },
    "solution": "WITH u AS (\n  SELECT user_id,\n    MIN(CASE WHEN step = 'signup' THEN ts END) AS signup_ts,\n    MAX(CASE WHEN step = 'activated' THEN ts END) AS act_ts\n  FROM funnel_events GROUP BY user_id\n)\nSELECT\n  COUNT(signup_ts) AS signup_users,\n  SUM(CASE WHEN act_ts > signup_ts THEN 1 ELSE 0 END) AS activated_after_signup,\n  ROUND(100.0 * SUM(CASE WHEN act_ts > signup_ts THEN 1 ELSE 0 END) / COUNT(signup_ts), 2) AS conv_pct\nFROM u WHERE signup_ts IS NOT NULL;",
    "explanation": "Notice user 3 activated before signing up (clock anomaly/backfill) — comparing `act_ts > signup_ts` prevents bogus funnel conversions."
  },
  {
    "id": "sql-de-m-36",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Window Functions",
      "Change Detection"
    ],
    "title": "Keep Only State-Transition Rows From Telemetry Stream",
    "prompt": "Sensor `device_states(device_id, ts, state)` emits periodic heartbeats even when `state` hasn't changed. Compress the table by keeping only the initial row per `device_id` and rows where `state` changed from the immediately preceding timestamp. Return `device_id`, `ts`, and `state`, ordered by `device_id` ASC, `ts` ASC.",
    "schemaSql": "CREATE TABLE device_states (device_id TEXT, ts TEXT, state TEXT);\nINSERT INTO device_states VALUES\n('d1','10:00','IDLE'),('d1','10:05','IDLE'),('d1','10:10','BUSY'),\n('d1','10:15','BUSY'),('d1','10:20','IDLE'),\n('d2','10:00','BUSY'),('d2','10:05','BUSY');",
    "tables": [
      "device_states"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: device_id, ts, state\n",
    "hint": "Compute `LAG(state) OVER (PARTITION BY device_id ORDER BY ts) AS prev_state` and keep rows where `prev_state IS NULL OR state <> prev_state`.",
    "partial": {
      "concepts": [
        "LAG() Run-Length Compression"
      ],
      "steps": [
        "Use `LAG(state) OVER (PARTITION BY device_id ORDER BY ts) AS prev_state`.",
        "Keep `WHERE prev_state IS NULL OR state <> prev_state`.",
        "Sort by `device_id ASC, ts ASC`."
      ],
      "scaffold": "WITH s AS (\n  SELECT device_id, ts, state,\n    LAG(state) OVER (PARTITION BY device_id ORDER BY ts) AS prev_state\n  FROM device_states\n)\nSELECT device_id, ts, state FROM s\nWHERE prev_state IS NULL OR state <> ___\nORDER BY device_id ASC, ts ASC;"
    },
    "solution": "WITH s AS (\n  SELECT device_id, ts, state,\n    LAG(state) OVER (PARTITION BY device_id ORDER BY ts) AS prev_state\n  FROM device_states\n)\nSELECT device_id, ts, state FROM s\nWHERE prev_state IS NULL OR state <> prev_state\nORDER BY device_id ASC, ts ASC;",
    "explanation": "Change-only compression drastically reduces IoT/CDC storage while retaining complete state history."
  },
  {
    "id": "sql-de-m-37",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Joins",
      "Top-K"
    ],
    "title": "Highest-Grossing Product Per Category",
    "prompt": "Join `sales(product_id, qty)` with `catalog(product_id, product_name, category, unit_price)` to compute total revenue (`SUM(qty * unit_price)`) per product and return the single highest-revenue product per `category` (tie-break by `product_id` ASC). Return `category`, `product_name`, and `revenue` rounded to 2 decimals, ordered by `category` ASC.",
    "schemaSql": "CREATE TABLE catalog (product_id INT, product_name TEXT, category TEXT, unit_price REAL);\nCREATE TABLE sales (product_id INT, qty INT);\nINSERT INTO catalog VALUES (1,'Spark','Compute',10),(2,'Flink','Compute',25),(3,'Iceberg','Storage',15),(4,'Delta','Storage',20);\nINSERT INTO sales VALUES (1,10),(2,6),(2,2),(3,10),(4,5);",
    "tables": [
      "catalog",
      "sales"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: category, product_name, revenue\n",
    "hint": "Aggregate revenue per product first, then apply `ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, product_id ASC)`.",
    "partial": {
      "concepts": [
        "JOIN + GROUP BY + ROW_NUMBER()"
      ],
      "steps": [
        "Join `catalog` and `sales`, grouping by `product_id, product_name, category`.",
        "Rank per `category` by `revenue DESC, product_id ASC`.",
        "Filter `rn = 1`."
      ],
      "scaffold": "WITH prod_rev AS (\n  SELECT c.product_id, c.product_name, c.category, ROUND(SUM(s.qty * c.unit_price), 2) AS revenue\n  FROM catalog c JOIN sales s ON c.product_id = s.product_id\n  GROUP BY c.product_id, c.product_name, c.category\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn FROM prod_rev\n)\nSELECT category, product_name, revenue FROM r WHERE rn = 1 ORDER BY category ASC;"
    },
    "solution": "WITH prod_rev AS (\n  SELECT c.product_id, c.product_name, c.category, ROUND(SUM(s.qty * c.unit_price), 2) AS revenue\n  FROM catalog c JOIN sales s ON c.product_id = s.product_id\n  GROUP BY c.product_id, c.product_name, c.category\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, product_id ASC) AS rn FROM prod_rev\n)\nSELECT category, product_name, revenue FROM r WHERE rn = 1 ORDER BY category ASC;",
    "explanation": "Notice `(3, Iceberg): 150` vs `(4, Delta): 100` and `(2, Flink): 200` — aggregating before ranking guarantees accurate totals across multiple sale rows."
  },
  {
    "id": "sql-de-m-38",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Strings",
      "URL Parsing"
    ],
    "title": "UTM Campaign Attribution From Referral URLs",
    "prompt": "From `web_hits(hit_id, url)`, extract the `utm_source=` query parameter value (if present; `'direct'` if missing). Return `utm_source` and `hit_count`, ordered by `hit_count` DESC, `utm_source` ASC.",
    "schemaSql": "CREATE TABLE web_hits (hit_id INT, url TEXT);\nINSERT INTO web_hits VALUES\n(1,'https://acme.io/?utm_source=google&utm_medium=cpc'),\n(2,'https://acme.io/pricing?utm_source=linkedin'),\n(3,'https://acme.io/docs'),\n(4,'https://acme.io/?ref=hn&utm_source=google'),\n(5,'https://acme.io/');",
    "tables": [
      "web_hits"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: utm_source, hit_count\n",
    "hint": "Slice starting after `'utm_source='`, then if `&` appears in that remainder, take up to `INSTR(..., '&') - 1`, else take the whole remainder!",
    "partial": {
      "concepts": [
        "INSTR()",
        "SUBSTR()",
        "CASE"
      ],
      "steps": [
        "Check `INSTR(url, 'utm_source=') > 0`.",
        "Slice suffix starting at `INSTR(url, 'utm_source=') + 11`.",
        "Trim at first `&` if present using `CASE WHEN INSTR(sub, '&') > 0 THEN SUBSTR(sub, 1, INSTR(sub, '&')-1) ELSE sub END`."
      ],
      "scaffold": "WITH raw AS (\n  SELECT CASE WHEN INSTR(url, 'utm_source=') > 0\n    THEN SUBSTR(url, INSTR(url, 'utm_source=') + 11) ELSE NULL END AS rest\n  FROM web_hits\n),\nclean AS (\n  SELECT CASE WHEN ___ THEN 'direct'\n    WHEN INSTR(rest, '&') > 0 THEN SUBSTR(rest, 1, INSTR(rest, '&') - 1)\n    ELSE rest END AS utm_source\n  FROM raw\n)\nSELECT utm_source, COUNT(*) AS hit_count FROM clean GROUP BY utm_source ORDER BY hit_count DESC, utm_source ASC;"
    },
    "solution": "WITH raw AS (\n  SELECT CASE WHEN INSTR(url, 'utm_source=') > 0\n    THEN SUBSTR(url, INSTR(url, 'utm_source=') + 11) ELSE NULL END AS rest\n  FROM web_hits\n),\nclean AS (\n  SELECT CASE WHEN rest IS NULL THEN 'direct'\n    WHEN INSTR(rest, '&') > 0 THEN SUBSTR(rest, 1, INSTR(rest, '&') - 1)\n    ELSE rest END AS utm_source\n  FROM raw\n)\nSELECT utm_source, COUNT(*) AS hit_count FROM clean GROUP BY utm_source ORDER BY hit_count DESC, utm_source ASC;",
    "explanation": "Handling both trailing `&param` and end-of-URL cases is essential when extracting query strings in pure SQL."
  },
  {
    "id": "sql-de-m-39",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Data Quality",
      "Referential"
    ],
    "title": "Detect Orphaned Warehouse Partitions Not in Catalog",
    "prompt": "Compare `storage_dirs(table_name, part_dt, mb)` against `catalog_partitions(table_name, part_dt)`. Return `table_name` and total `orphan_mb` (sum of `mb` for storage directories missing from the catalog), excluding tables with 0 orphan MB. Order by `orphan_mb` DESC.",
    "schemaSql": "CREATE TABLE storage_dirs (table_name TEXT, part_dt TEXT, mb INT);\nCREATE TABLE catalog_partitions (table_name TEXT, part_dt TEXT);\nINSERT INTO catalog_partitions VALUES ('events','2026-03-01'),('orders','2026-03-01');\nINSERT INTO storage_dirs VALUES\n('events','2026-03-01',500),('events','2026-02-28',300),\n('events','2026-02-27',200),('orders','2026-03-01',100),('tmp','2026-03-01',80);",
    "tables": [
      "storage_dirs",
      "catalog_partitions"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: table_name, orphan_mb\n",
    "hint": "Left anti-join `storage_dirs s` with `catalog_partitions c` on BOTH `table_name` AND `part_dt`, keeping `c.table_name IS NULL`.",
    "partial": {
      "concepts": [
        "Composite Key Anti-Join",
        "SUM()"
      ],
      "steps": [
        "`LEFT JOIN catalog_partitions c ON s.table_name = c.table_name AND s.part_dt = c.part_dt`.",
        "Filter `WHERE c.table_name IS NULL`.",
        "Group by `s.table_name` and sum `s.mb`."
      ],
      "scaffold": "SELECT s.table_name, SUM(s.mb) AS orphan_mb\nFROM storage_dirs s\nLEFT JOIN catalog_partitions c ON s.table_name = c.table_name AND s.part_dt = c.part_dt\nWHERE c.table_name IS ___\nGROUP BY s.table_name\nORDER BY orphan_mb DESC;"
    },
    "solution": "SELECT s.table_name, SUM(s.mb) AS orphan_mb\nFROM storage_dirs s\nLEFT JOIN catalog_partitions c ON s.table_name = c.table_name AND s.part_dt = c.part_dt\nWHERE c.table_name IS NULL\nGROUP BY s.table_name\nORDER BY orphan_mb DESC;",
    "explanation": "Failed `DROP PARTITION` or aborted Spark writes leave uncatalogued orphan directories in S3/GCS consuming storage budget."
  },
  {
    "id": "sql-de-m-40",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Share of Parent"
    ],
    "title": "Pareto Top-N Share (Cumulative % Contribution)",
    "prompt": "From `sku_sales(sku, revenue)`, sort SKUs by `revenue` DESC and calculate `cum_pct` = cumulative share of total revenue up to and including that SKU (rounded to 2 decimals). Return `sku`, `revenue`, and `cum_pct`, ordered by `revenue` DESC, `sku` ASC.",
    "schemaSql": "CREATE TABLE sku_sales (sku TEXT, revenue REAL);\nINSERT INTO sku_sales VALUES ('S1',500),('S2',300),('S3',150),('S4',50);",
    "tables": [
      "sku_sales"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: sku, revenue, cum_pct\n",
    "hint": "Divide `SUM(revenue) OVER (ORDER BY revenue DESC, sku ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)` by `SUM(revenue) OVER ()`.",
    "partial": {
      "concepts": [
        "ABC / Pareto Analysis",
        "Window Division"
      ],
      "steps": [
        "Compute running sum ordered by `revenue DESC, sku ASC`.",
        "Divide by grand total `SUM(revenue) OVER ()` times `100.0`.",
        "Round to 2 decimals."
      ],
      "scaffold": "SELECT sku, revenue,\n  ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC, sku ASC ROWS BETWEEN ___)\n    / SUM(revenue) OVER (), 2) AS cum_pct\nFROM sku_sales\nORDER BY revenue DESC, sku ASC;"
    },
    "solution": "SELECT sku, revenue,\n  ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC, sku ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\n    / SUM(revenue) OVER (), 2) AS cum_pct\nFROM sku_sales\nORDER BY revenue DESC, sku ASC;",
    "explanation": "ABC/Pareto classification uses running ratio windows to spot the 20% of SKUs driving 80% of revenue."
  },
  {
    "id": "sql-de-m-41",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Data Quality",
      "Checksums"
    ],
    "title": "Partition Checksum Mismatch Between Bronze & Silver",
    "prompt": "Compare `bronze_agg(dt, row_cnt, sum_amt)` and `silver_agg(dt, row_cnt, sum_amt)`. Return `dt` for partitions present in both tables where either `row_cnt` differs OR `ABS(b.sum_amt - s.sum_amt) > 0.01`. Also return `row_diff = s.row_cnt - b.row_cnt` and `amt_diff = ROUND(s.sum_amt - b.sum_amt, 2)`. Order by `dt` ASC.",
    "schemaSql": "CREATE TABLE bronze_agg (dt TEXT, row_cnt INT, sum_amt REAL);\nCREATE TABLE silver_agg (dt TEXT, row_cnt INT, sum_amt REAL);\nINSERT INTO bronze_agg VALUES ('2026-03-01',100,5000.00),('2026-03-02',200,8000.00),('2026-03-03',150,6000.00);\nINSERT INTO silver_agg VALUES ('2026-03-01',100,5000.00),('2026-03-02',198,8000.00),('2026-03-03',150,5950.50);",
    "tables": [
      "bronze_agg",
      "silver_agg"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: dt, row_diff, amt_diff\n",
    "hint": "Inner join on `dt` and filter `WHERE b.row_cnt <> s.row_cnt OR ABS(b.sum_amt - s.sum_amt) > 0.01`.",
    "partial": {
      "concepts": [
        "Medallion Audit",
        "Floating Tolerance"
      ],
      "steps": [
        "Join `bronze_agg b` and `silver_agg s` on `dt`.",
        "Filter `b.row_cnt <> s.row_cnt OR ABS(b.sum_amt - s.sum_amt) > 0.01`.",
        "Compute `s.row_cnt - b.row_cnt` and `ROUND(s.sum_amt - b.sum_amt, 2)`."
      ],
      "scaffold": "SELECT b.dt, (s.row_cnt - b.row_cnt) AS row_diff, ROUND(s.sum_amt - b.sum_amt, 2) AS amt_diff\nFROM bronze_agg b JOIN silver_agg s ON b.dt = s.dt\nWHERE ___\nORDER BY b.dt ASC;"
    },
    "solution": "SELECT b.dt, (s.row_cnt - b.row_cnt) AS row_diff, ROUND(s.sum_amt - b.sum_amt, 2) AS amt_diff\nFROM bronze_agg b JOIN silver_agg s ON b.dt = s.dt\nWHERE b.row_cnt <> s.row_cnt OR ABS(b.sum_amt - s.sum_amt) > 0.01\nORDER BY b.dt ASC;",
    "explanation": "Using `ABS(...) > 0.01` prevents IEEE-754 float noise from triggering false medallion reconciliation failures."
  },
  {
    "id": "sql-de-m-42",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Cohort",
      "AVG"
    ],
    "title": "Repeat Buyers Within 7 Days of First Purchase",
    "prompt": "From `purchases(user_id, purchase_date)` (1 row per purchase), find the percentage of users (`repeat_7d_pct`, rounded to 2 decimals) who made a second distinct purchase within 1 to 7 days inclusive after their `first_purchase_date`.",
    "schemaSql": "CREATE TABLE purchases (user_id INT, purchase_date TEXT);\nINSERT INTO purchases VALUES\n(1,'2026-03-01'),(1,'2026-03-05'),\n(2,'2026-03-01'),(2,'2026-03-20'),\n(3,'2026-03-02'),\n(4,'2026-03-02'),(4,'2026-03-09');",
    "tables": [
      "purchases"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return column: repeat_7d_pct\n",
    "hint": "Use `MIN(purchase_date)` per user, join back on `p.purchase_date > f.first_dt AND p.purchase_date <= DATE(f.first_dt, '+7 days')`, and divide distinct returning users by total distinct users.",
    "partial": {
      "concepts": [
        "7-Day Window Repeat",
        "COUNT(DISTINCT ...)"
      ],
      "steps": [
        "Find `first_dt = MIN(purchase_date)` per user.",
        "Left join `purchases p` where `p.purchase_date BETWEEN DATE(f.first_dt, '+1 day') AND DATE(f.first_dt, '+7 days')`.",
        "Compute `ROUND(100.0 * COUNT(DISTINCT p.user_id) / COUNT(DISTINCT f.user_id), 2)`."
      ],
      "scaffold": "WITH f AS (\n  SELECT user_id, MIN(purchase_date) AS first_dt FROM purchases GROUP BY ___\n)\nSELECT ROUND(___, ___) / COUNT(DISTINCT f.user_id), 2) AS repeat_7d_pct\nFROM f\nLEFT JOIN purchases p\n  ON f.user_id = p.user_id\n AND p.purchase_date BETWEEN DATE(f.first_dt, '+1 day') AND DATE(f.first_dt, '+7 days');"
    },
    "solution": "WITH f AS (\n  SELECT user_id, MIN(purchase_date) AS first_dt FROM purchases GROUP BY user_id\n)\nSELECT ROUND(100.0 * COUNT(DISTINCT p.user_id) / COUNT(DISTINCT f.user_id), 2) AS repeat_7d_pct\nFROM f\nLEFT JOIN purchases p\n  ON f.user_id = p.user_id\n AND p.purchase_date BETWEEN DATE(f.first_dt, '+1 day') AND DATE(f.first_dt, '+7 days');",
    "explanation": "Notice user 4 (`2026-03-02` -> `2026-03-09`) is exactly 7 days later so `BETWEEN '+1 day' AND '+7 days'` counts them accurately without counting multiple same-week purchases twice."
  },
  {
    "id": "sql-de-m-43",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Difference"
    ],
    "title": "Largest Gap Between Consecutive Pipeline Runs",
    "prompt": "From `job_runs(job_name, started_at)` (each job has >= 2 runs), compute the maximum gap in hours (`max_gap_hours`, rounded to 2 decimals) between any two consecutive runs of each `job_name`. Order by `max_gap_hours` DESC.",
    "schemaSql": "CREATE TABLE job_runs (job_name TEXT, started_at TEXT);\nINSERT INTO job_runs VALUES\n('etl_a','2026-03-01 00:00:00'),('etl_a','2026-03-01 06:00:00'),('etl_a','2026-03-02 12:00:00'),\n('etl_b','2026-03-01 01:00:00'),('etl_b','2026-03-01 13:00:00');",
    "tables": [
      "job_runs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: job_name, max_gap_hours\n",
    "hint": "Take `LAG(started_at) OVER (PARTITION BY job_name ORDER BY started_at)` and aggregate `MAX((julianday(started_at) - julianday(prev_ts)) * 24)` per `job_name`.",
    "partial": {
      "concepts": [
        "LAG()",
        "MAX() over Window Diff"
      ],
      "steps": [
        "Use `LAG(started_at)` per `job_name`.",
        "Multiply `julianday` difference by `24`.",
        "Group by `job_name` taking `ROUND(MAX(...), 2)`."
      ],
      "scaffold": "WITH g AS (\n  SELECT job_name, started_at,\n    LAG(started_at) OVER (___) AS prev_ts\n  FROM job_runs\n)\nSELECT job_name, ROUND(MAX((julianday(started_at) - julianday(prev_ts)) * 24), 2) AS max_gap_hours\nFROM g WHERE ___"
    },
    "solution": "WITH g AS (\n  SELECT job_name, started_at,\n    LAG(started_at) OVER (PARTITION BY job_name ORDER BY started_at) AS prev_ts\n  FROM job_runs\n)\nSELECT job_name, ROUND(MAX((julianday(started_at) - julianday(prev_ts)) * 24), 2) AS max_gap_hours\nFROM g WHERE prev_ts IS NOT NULL GROUP BY job_name ORDER BY max_gap_hours DESC;",
    "explanation": "Finding the widest inter-run gap catches silent scheduler stalls and missed cron triggers."
  },
  {
    "id": "sql-de-m-44",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Aggregations",
      "Top Contributor"
    ],
    "title": "Most Frequent Event Type Per User",
    "prompt": "From `user_events(user_id, event_type)`, find each user's single most frequent `event_type` (break ties alphabetically by `event_type` ASC). Return `user_id`, `top_event`, and `event_cnt`, ordered by `user_id` ASC.",
    "schemaSql": "CREATE TABLE user_events (user_id INT, event_type TEXT);\nINSERT INTO user_events VALUES\n(1,'click'),(1,'click'),(1,'view'),\n(2,'purchase'),(2,'view'),(2,'click');",
    "tables": [
      "user_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, top_event, event_cnt\n",
    "hint": "Group by `user_id, event_type` first, then rank per `user_id` by `event_cnt DESC, event_type ASC`.",
    "partial": {
      "concepts": [
        "GROUP BY + ROW_NUMBER()",
        "Deterministic Tie-Break"
      ],
      "steps": [
        "Count occurrences per `(user_id, event_type)`.",
        "Assign `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_cnt DESC, event_type ASC)`.",
        "Filter `rn = 1`."
      ],
      "scaffold": "WITH cnts AS (\n  SELECT user_id, event_type, COUNT(*) AS event_cnt\n  FROM user_events GROUP BY user_id, event_type\n),\nr AS (\n  SELECT user_id, event_type AS top_event, event_cnt,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM cnts\n)\nSELECT user_id, top_event, event_cnt FROM r WHERE rn = 1 ORDER BY user_id ASC;"
    },
    "solution": "WITH cnts AS (\n  SELECT user_id, event_type, COUNT(*) AS event_cnt\n  FROM user_events GROUP BY user_id, event_type\n),\nr AS (\n  SELECT user_id, event_type AS top_event, event_cnt,\n    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_cnt DESC, event_type ASC) AS rn\n  FROM cnts\n)\nSELECT user_id, top_event, event_cnt FROM r WHERE rn = 1 ORDER BY user_id ASC;",
    "explanation": "Adding `event_type ASC` as tie-breaker ensures user 2 (1 each of click/purchase/view) deterministically selects `'click'`."
  },
  {
    "id": "sql-de-m-45",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Joins",
      "Exclusion"
    ],
    "title": "Unused Dimension Attributes (Cold Columns/Records)",
    "prompt": "From `dim_campaigns(campaign_id, campaign_name, budget)` and `ad_clicks(click_id, campaign_id, dt)`, find campaigns with `budget >= 1000` that received ZERO clicks in `'2026-03'`. Return `campaign_id`, `campaign_name`, and `budget`, ordered by `budget` DESC.",
    "schemaSql": "CREATE TABLE dim_campaigns (campaign_id INT, campaign_name TEXT, budget REAL);\nCREATE TABLE ad_clicks (click_id INT, campaign_id INT, dt TEXT);\nINSERT INTO dim_campaigns VALUES (1,'Spring Launch',5000),(2,'Retargeting',2000),(3,'Legacy',500),(4,'Brand',3000);\nINSERT INTO ad_clicks VALUES (10,1,'2026-03-02'),(11,2,'2026-02-15');",
    "tables": [
      "dim_campaigns",
      "ad_clicks"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: campaign_id, campaign_name, budget\n",
    "hint": "Watch campaign 2: it has a click in `2026-02-15`, NOT `2026-03`! Put `a.dt LIKE '2026-03%'` inside the `LEFT JOIN` or `NOT EXISTS` predicate.",
    "partial": {
      "concepts": [
        "NOT EXISTS",
        "Date-Scoped Anti-Join"
      ],
      "steps": [
        "Filter `c.budget >= 1000`.",
        "Use `NOT EXISTS (SELECT 1 FROM ad_clicks a WHERE a.campaign_id = c.campaign_id AND a.dt LIKE '2026-03%')`.",
        "Order by `budget DESC`."
      ],
      "scaffold": "SELECT c.campaign_id, c.campaign_name, c.budget\nFROM dim_campaigns c\nWHERE ___\n  AND NOT EXISTS (\n    SELECT 1 FROM ad_clicks a\n    WHERE ___\n  )\nORDER BY c.budget DESC;"
    },
    "solution": "SELECT c.campaign_id, c.campaign_name, c.budget\nFROM dim_campaigns c\nWHERE c.budget >= 1000\n  AND NOT EXISTS (\n    SELECT 1 FROM ad_clicks a\n    WHERE a.campaign_id = c.campaign_id AND a.dt LIKE '2026-03%'\n  )\nORDER BY c.budget DESC;",
    "explanation": "`NOT EXISTS` avoids duplicate rows and makes temporal anti-join scoping unmistakable."
  },
  {
    "id": "sql-de-m-46",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Lead"
    ],
    "title": "Compute End Date for Open SCD Type 2 Records",
    "prompt": "Transform snapshot table `user_tier_snapshots(user_id, effective_from, tier)` into valid `[valid_from, valid_to]` SCD2 intervals where `valid_to` is 1 day before the next snapshot (`DATE(next_from, '-1 day')`) or `'9999-12-31'` for the latest row. Return `user_id`, `tier`, `valid_from`, and `valid_to`, ordered by `user_id` ASC, `valid_from` ASC.",
    "schemaSql": "CREATE TABLE user_tier_snapshots (user_id INT, effective_from TEXT, tier TEXT);\nINSERT INTO user_tier_snapshots VALUES\n(1,'2026-01-01','free'),(1,'2026-02-15','pro'),(1,'2026-03-10','enterprise'),\n(2,'2026-01-10','free');",
    "tables": [
      "user_tier_snapshots"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, tier, valid_from, valid_to\n",
    "hint": "Use `LEAD(effective_from) OVER (PARTITION BY user_id ORDER BY effective_from)` and `COALESCE(DATE(next_from, '-1 day'), '9999-12-31')`.",
    "partial": {
      "concepts": [
        "LEAD()",
        "SCD2 Construction"
      ],
      "steps": [
        "Fetch `LEAD(effective_from) OVER (PARTITION BY user_id ORDER BY effective_from)`.",
        "Compute `COALESCE(DATE(next_from, '-1 day'), '9999-12-31') AS valid_to`.",
        "Order by `user_id ASC, valid_from ASC`."
      ],
      "scaffold": "WITH s AS (\n  SELECT user_id, tier, effective_from AS valid_from,\n    LEAD(effective_from) OVER (___) AS next_from\n  FROM user_tier_snapshots\n)\nSELECT user_id, tier, valid_from,\n  COALESCE(DATE(next_from, '-1 day'), '9999-12-31') AS valid_to\nFROM s\nORDER BY user_id ASC, valid_from ASC;"
    },
    "solution": "WITH s AS (\n  SELECT user_id, tier, effective_from AS valid_from,\n    LEAD(effective_from) OVER (PARTITION BY user_id ORDER BY effective_from) AS next_from\n  FROM user_tier_snapshots\n)\nSELECT user_id, tier, valid_from,\n  COALESCE(DATE(next_from, '-1 day'), '9999-12-31') AS valid_to\nFROM s\nORDER BY user_id ASC, valid_from ASC;",
    "explanation": "Idempotent dbt/warehouse snapshots build full SCD2 validity windows declaratively with `LEAD()`."
  },
  {
    "id": "sql-de-m-47",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Aggregations",
      "Data Quality"
    ],
    "title": "Detect Cross-Partition Duplicate Business Keys",
    "prompt": "Partitioned table `fact_invoices_part(part_dt, invoice_no, amount)` should never contain the same `invoice_no` across multiple `part_dt` partitions. Find `invoice_no`s appearing in >= 2 distinct `part_dt` partitions, returning `invoice_no`, `part_count`, and `total_amount`. Order by `invoice_no` ASC.",
    "schemaSql": "CREATE TABLE fact_invoices_part (part_dt TEXT, invoice_no TEXT, amount REAL);\nINSERT INTO fact_invoices_part VALUES\n('2026-03-01','INV-1',100),('2026-03-01','INV-1',100),\n('2026-03-01','INV-2',200),('2026-03-02','INV-2',200),\n('2026-03-02','INV-3',150),('2026-03-03','INV-3',150);",
    "tables": [
      "fact_invoices_part"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: invoice_no, part_count, total_amount\n",
    "hint": "Watch `INV-1`: it appears twice in the SAME partition (`2026-03-01`), so `COUNT(DISTINCT part_dt)` is 1! Only `HAVING COUNT(DISTINCT part_dt) >= 2` catches cross-partition leaks.",
    "partial": {
      "concepts": [
        "COUNT(DISTINCT part_dt)",
        "HAVING"
      ],
      "steps": [
        "Group by `invoice_no`.",
        "Count `COUNT(DISTINCT part_dt) AS part_count` and `SUM(amount) AS total_amount`.",
        "Filter `HAVING COUNT(DISTINCT part_dt) >= 2`."
      ],
      "scaffold": "SELECT invoice_no,\n  COUNT(DISTINCT part_dt) AS part_count,\n  SUM(amount) AS total_amount\nFROM fact_invoices_part\nGROUP BY invoice_no\nHAVING ___\nORDER BY invoice_no ASC;"
    },
    "solution": "SELECT invoice_no,\n  COUNT(DISTINCT part_dt) AS part_count,\n  SUM(amount) AS total_amount\nFROM fact_invoices_part\nGROUP BY invoice_no\nHAVING COUNT(DISTINCT part_dt) >= 2\nORDER BY invoice_no ASC;",
    "explanation": "`INSERT OVERWRITE` per date partition fails to protect against late-updated records landing in a new date partition; `COUNT(DISTINCT part_dt) >= 2` exposes them immediately."
  },
  {
    "id": "sql-de-m-48",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Window Functions",
      "Moving Sum"
    ],
    "title": "Rolling 3-Month Customer Spend & High-Value Flag",
    "prompt": "From monthly `cust_monthly_spend(customer_id, month, spend)`, calculate `rolling_3m_spend` (current month + 2 preceding rows per customer) and `is_vip` (`1` if `rolling_3m_spend >= 500`, else `0`). Return `customer_id`, `month`, `rolling_3m_spend`, and `is_vip`, ordered by `customer_id` ASC, `month` ASC.",
    "schemaSql": "CREATE TABLE cust_monthly_spend (customer_id INT, month TEXT, spend REAL);\nINSERT INTO cust_monthly_spend VALUES\n(1,'2026-01',150),(1,'2026-02',200),(1,'2026-03',200),(1,'2026-04',100),\n(2,'2026-01',400),(2,'2026-02',150);",
    "tables": [
      "cust_monthly_spend"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: customer_id, month, rolling_3m_spend, is_vip\n",
    "hint": "Use a CTE with `SUM(spend) OVER (PARTITION BY customer_id ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` then apply `CASE WHEN rolling_3m_spend >= 500 THEN 1 ELSE 0 END`.",
    "partial": {
      "concepts": [
        "ROWS BETWEEN 2 PRECEDING",
        "CTE"
      ],
      "steps": [
        "Compute `rolling_3m_spend` in a CTE.",
        "Derive `is_vip` flag in outer query.",
        "Sort by `customer_id ASC, month ASC`."
      ],
      "scaffold": "WITH r AS (\n  SELECT customer_id, month,\n    SUM(spend) OVER (PARTITION BY customer_id ORDER BY month ROWS BETWEEN ___) AS rolling_3m_spend\n  FROM cust_monthly_spend\n)\nSELECT customer_id, month, rolling_3m_spend,\n  CASE WHEN ___ THEN 1 ELSE 0 END AS is_vip\nFROM r ORDER BY customer_id ASC, month ASC;"
    },
    "solution": "WITH r AS (\n  SELECT customer_id, month,\n    SUM(spend) OVER (PARTITION BY customer_id ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS rolling_3m_spend\n  FROM cust_monthly_spend\n)\nSELECT customer_id, month, rolling_3m_spend,\n  CASE WHEN rolling_3m_spend >= 500 THEN 1 ELSE 0 END AS is_vip\nFROM r ORDER BY customer_id ASC, month ASC;",
    "explanation": "Rolling tier evaluations smooth monthly spend volatility for loyalty and churn scoring."
  },
  {
    "id": "sql-de-m-49",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "JSON",
      "Aggregation"
    ],
    "title": "Extract & Aggregate Nested Line Items From Order JSON",
    "prompt": "Each row in `orders_json(order_id, payload)` contains `{\"items\":[{\"sku\":\"A\",\"qty\":2,\"price\":10}]}`. Use `json_each(payload, '$.items')` to compute total revenue (`SUM(qty * price)`) per `sku`. Return `sku` and `revenue`, ordered by `revenue` DESC, `sku` ASC.",
    "schemaSql": "CREATE TABLE orders_json (order_id INT, payload TEXT);\nINSERT INTO orders_json VALUES\n(1,'{\"items\":[{\"sku\":\"SSD\",\"qty\":2,\"price\":50},{\"sku\":\"RAM\",\"qty\":1,\"price\":40}]}'),\n(2,'{\"items\":[{\"sku\":\"SSD\",\"qty\":1,\"price\":50},{\"sku\":\"NIC\",\"qty\":3,\"price\":20}]}');",
    "tables": [
      "orders_json"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: sku, revenue\n",
    "hint": "In `FROM orders_json, json_each(payload, '$.items') item`, extract fields via `JSON_EXTRACT(item.value, '$.sku')` etc.",
    "partial": {
      "concepts": [
        "json_each(doc, path)",
        "JSON_EXTRACT()"
      ],
      "steps": [
        "Flatten `$.items` using `json_each(payload, '$.items') AS it`.",
        "Extract `$.sku`, `$.qty`, and `$.price` from `it.value`.",
        "Group by `sku` and sum `qty * price`."
      ],
      "scaffold": "SELECT\n  JSON_EXTRACT(it.value, '$.sku') AS sku,\n  SUM(JSON_EXTRACT(it.value, '$.qty') * JSON_EXTRACT(it.value, '$.price')) AS revenue\nFROM orders_json, json_each(payload, '$.items') AS it\nGROUP BY ___\nORDER BY revenue DESC, sku ASC;"
    },
    "solution": "SELECT\n  JSON_EXTRACT(it.value, '$.sku') AS sku,\n  SUM(JSON_EXTRACT(it.value, '$.qty') * JSON_EXTRACT(it.value, '$.price')) AS revenue\nFROM orders_json, json_each(payload, '$.items') AS it\nGROUP BY sku\nORDER BY revenue DESC, sku ASC;",
    "explanation": "Two-argument `json_each(doc, '$.items')` unnests nested JSON arrays directly into normalized warehouse fact rows."
  },
  {
    "id": "sql-de-m-50",
    "lang": "sql",
    "track": "de",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Ratio",
      "Subquery"
    ],
    "title": "Warehouses Consuming Over 30% of Organization Compute",
    "prompt": "From `wh_credits(wh_name, credits)` where each row is a query execution, find every warehouse whose summed credits exceed `30%` of the organization's grand total credits. Return `wh_name`, `wh_credits`, and `pct_share` rounded to 2 decimals, ordered by `wh_credits` DESC.",
    "schemaSql": "CREATE TABLE wh_credits (wh_name TEXT, credits REAL);\nINSERT INTO wh_credits VALUES\n('ETL_XL',150),('ETL_XL',250),('BI_M',200),('ML_L',300),('ADHOC_S',100);",
    "tables": [
      "wh_credits"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: wh_name, wh_credits, pct_share\n",
    "hint": "Group by `wh_name` in a CTE, compute `SUM(wh_credits) OVER ()` as total, and filter `pct_share > 30.0`.",
    "partial": {
      "concepts": [
        "Grouped CTE + Window Total"
      ],
      "steps": [
        "Sum `credits` per `wh_name` in a CTE.",
        "Compute `100.0 * wh_credits / SUM(wh_credits) OVER ()`.",
        "Filter `pct_share > 30.0` and order DESC."
      ],
      "scaffold": "WITH w AS (\n  SELECT wh_name, SUM(credits) AS wh_credits FROM wh_credits GROUP BY wh_name\n),\np AS (\n  SELECT wh_name, wh_credits, ROUND(100.0 * wh_credits / SUM(wh_credits) OVER (), 2) AS pct_share FROM w\n)\nSELECT wh_name, wh_credits, pct_share FROM p WHERE ___"
    },
    "solution": "WITH w AS (\n  SELECT wh_name, SUM(credits) AS wh_credits FROM wh_credits GROUP BY wh_name\n),\np AS (\n  SELECT wh_name, wh_credits, ROUND(100.0 * wh_credits / SUM(wh_credits) OVER (), 2) AS pct_share FROM w\n)\nSELECT wh_name, wh_credits, pct_share FROM p WHERE pct_share > 30.0 ORDER BY wh_credits DESC;",
    "explanation": "Notice `ML_L` is exactly `30.0%`, so strictly `> 30.0` cleanly isolates `ETL_XL` (`40.0%`)."
  }
];
