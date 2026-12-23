module.exports = [
  {
    id: "sql-de-e-01",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["COALESCE", "Aggregation"],
    title: "Net Revenue With Null Discounts",
    prompt: "From `fact_orders`, calculate total net revenue per `region` where `net_amount = gross_amount - COALESCE(discount, 0)`. Exclude rows with `status = 'cancelled'`. Return `region` and `net_revenue` rounded to 2 decimals, ordered by `net_revenue` DESC.",
    schemaSql: `CREATE TABLE fact_orders (order_id INT, region TEXT, gross_amount REAL, discount REAL, status TEXT);
INSERT INTO fact_orders VALUES
(1,'us-east',120.00,10.00,'completed'),
(2,'us-east',85.50,NULL,'completed'),
(3,'eu-west',200.00,25.00,'completed'),
(4,'eu-west',90.00,NULL,'cancelled'),
(5,'ap-south',150.00,NULL,'completed'),
(6,'ap-south',50.00,5.00,'completed');`,
    tables: ["fact_orders"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: region, net_revenue\nSELECT\n  \nFROM fact_orders;",
    hint: "In SQL, `100 - NULL` evaluates to `NULL`! Wrap `discount` in `COALESCE(discount, 0)` before subtracting and summing.",
    partial: {
      concepts: ["COALESCE()", "WHERE", "GROUP BY", "ROUND()"],
      steps: [
        "Filter out cancelled orders using `WHERE status <> 'cancelled'`.",
        "Compute each row's net value as `gross_amount - COALESCE(discount, 0)`.",
        "Sum by `region`, round to 2 decimal places, and sort descending."
      ],
      scaffold: "SELECT\n  region,\n  ROUND(SUM(gross_amount - COALESCE(___, 0)), 2) AS net_revenue\nFROM fact_orders\nWHERE status <> ___\nGROUP BY ___\nORDER BY net_revenue DESC;"
    },
    solution: `SELECT
  region,
  ROUND(SUM(gross_amount - COALESCE(discount, 0)), 2) AS net_revenue
FROM fact_orders
WHERE status <> 'cancelled'
GROUP BY region
ORDER BY net_revenue DESC;`,
    explanation: "`COALESCE(discount, 0)` prevents NULL propagation during subtraction so rows without discounts still contribute their full `gross_amount`."
  },
  {
    id: "sql-de-e-02",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["Data Quality", "HAVING"],
    title: "Duplicate Primary Keys in Staging",
    prompt: "Staging table `stg_customers` should have unique `customer_id` values before loading into the warehouse. Return all duplicate `customer_id` values along with their occurrence count as `dup_count`, ordered by `customer_id` ASC.",
    schemaSql: `CREATE TABLE stg_customers (customer_id INT, email TEXT, loaded_at TEXT);
INSERT INTO stg_customers VALUES
(101,'a@acme.io','2026-01-01'),
(102,'b@acme.io','2026-01-01'),
(102,'b@acme.io','2026-01-02'),
(103,'c@acme.io','2026-01-01'),
(104,'d@acme.io','2026-01-01'),
(104,'d2@acme.io','2026-01-02'),
(104,'d2@acme.io','2026-01-03');`,
    tables: ["stg_customers"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: customer_id, dup_count\nSELECT\n  \nFROM stg_customers;",
    hint: "Group rows by `customer_id` and filter aggregated groups with `HAVING COUNT(*) > 1`.",
    partial: {
      concepts: ["GROUP BY", "COUNT(*)", "HAVING"],
      steps: [
        "Group all rows by `customer_id`.",
        "Count occurrences per group with `COUNT(*) AS dup_count`.",
        "Keep only groups where `COUNT(*) > 1` and sort by `customer_id`."
      ],
      scaffold: "SELECT\n  customer_id,\n  COUNT(*) AS dup_count\nFROM stg_customers\nGROUP BY ___\nHAVING COUNT(*) > ___\nORDER BY customer_id ASC;"
    },
    solution: `SELECT
  customer_id,
  COUNT(*) AS dup_count
FROM stg_customers
GROUP BY customer_id
HAVING COUNT(*) > 1
ORDER BY customer_id ASC;`,
    explanation: "`HAVING` filters post-aggregation groups, making it the standard SQL data-quality assertion for primary-key uniqueness."
  },
  {
    id: "sql-de-e-03",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["LEFT JOIN", "Referential Integrity"],
    title: "Orphan Fact Records Without Dimension",
    prompt: "Find all orders in `fact_sales` whose `product_id` does not exist in `dim_products`. Return `order_id` and `product_id`, ordered by `order_id` ASC.",
    schemaSql: `CREATE TABLE fact_sales (order_id INT, product_id INT, amount REAL);
CREATE TABLE dim_products (product_id INT, product_name TEXT);
INSERT INTO dim_products VALUES (10,'ETL Core'),(20,'Stream Pro');
INSERT INTO fact_sales VALUES (1,10,99.0),(2,99,45.0),(3,20,120.0),(4,77,15.0),(5,10,50.0);`,
    tables: ["fact_sales", "dim_products"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: order_id, product_id\nSELECT\n  \nFROM fact_sales;",
    hint: "Perform a `LEFT JOIN` from `fact_sales` to `dim_products` and filter rows where the dimension key is `NULL`.",
    partial: {
      concepts: ["LEFT JOIN", "IS NULL"],
      steps: [
        "`LEFT JOIN dim_products d ON f.product_id = d.product_id`.",
        "Filter unmatched rows using `WHERE d.product_id IS NULL`.",
        "Select `f.order_id, f.product_id` ordered by `f.order_id`."
      ],
      scaffold: "SELECT\n  f.order_id,\n  f.product_id\nFROM fact_sales f\nLEFT JOIN dim_products d ON f.product_id = d.___\nWHERE d.product_id IS ___\nORDER BY f.order_id ASC;"
    },
    solution: `SELECT
  f.order_id,
  f.product_id
FROM fact_sales f
LEFT JOIN dim_products d ON f.product_id = d.product_id
WHERE d.product_id IS NULL
ORDER BY f.order_id ASC;`,
    explanation: "An anti-join (`LEFT JOIN` + `IS NULL`) catches late-arriving or broken foreign keys before warehouse constraints fail."
  },
  {
    id: "sql-de-e-04",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["CASE", "Metrics"],
    title: "Daily Pipeline Success Rate",
    prompt: "Given `dag_runs`, compute for each `run_date` the total runs (`total_runs`), succeeded runs (`succeeded_runs`), and `success_pct` (percentage 0-100 rounded to 2 decimals). Order by `run_date` ASC.",
    schemaSql: `CREATE TABLE dag_runs (run_id INT, run_date TEXT, status TEXT);
INSERT INTO dag_runs VALUES
(1,'2026-02-01','success'),
(2,'2026-02-01','failed'),
(3,'2026-02-01','success'),
(4,'2026-02-02','success'),
(5,'2026-02-02','success'),
(6,'2026-02-03','failed');`,
    tables: ["dag_runs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: run_date, total_runs, succeeded_runs, success_pct\nSELECT\n  \nFROM dag_runs;",
    hint: "Use `100.0 * SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) / COUNT(*)` so SQLite uses floating-point division instead of integer division.",
    partial: {
      concepts: ["CASE WHEN", "COUNT(*)", "Float Division"],
      steps: [
        "Group rows by `run_date`.",
        "Use `SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)` for `succeeded_runs`.",
        "Multiply numerator by `100.0` before dividing by `COUNT(*)` and round to 2 decimals."
      ],
      scaffold: "SELECT\n  run_date,\n  COUNT(*) AS total_runs,\n  SUM(CASE WHEN status = ___ THEN 1 ELSE 0 END) AS succeeded_runs,\n  ROUND(100.0 * SUM(CASE WHEN status = ___ THEN 1 ELSE 0 END) / COUNT(*), 2) AS success_pct\nFROM dag_runs\nGROUP BY ___\nORDER BY run_date ASC;"
    },
    solution: `SELECT
  run_date,
  COUNT(*) AS total_runs,
  SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS succeeded_runs,
  ROUND(100.0 * SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) / COUNT(*), 2) AS success_pct
FROM dag_runs
GROUP BY run_date
ORDER BY run_date ASC;`,
    explanation: "Multiplying by `100.0` forces floating-point arithmetic in SQLite, preventing `2 / 3` from truncating to `0`."
  },
  {
    id: "sql-de-e-05",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "pgexercises",
    tags: ["Strings", "Normalization"],
    title: "Normalize Emails & Count Domains",
    prompt: "Raw user signups in `raw_users` contain leading/trailing spaces and mixed-case emails. Normalize emails with `TRIM` and `LOWER`, extract the domain after `@` as `domain`, and return `domain` and `user_count` ordered by `user_count` DESC, `domain` ASC.",
    schemaSql: `CREATE TABLE raw_users (id INT, email TEXT);
INSERT INTO raw_users VALUES
(1,' Alice@Acme.COM '),
(2,'bob@acme.com'),
(3,'carol@DataCorp.io'),
(4,'  dan@DATACORP.IO'),
(5,'eve@acme.com'),
(6,'frank@gmail.com');`,
    tables: ["raw_users"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: domain, user_count\nSELECT\n  \nFROM raw_users;",
    hint: "In SQLite, `SUBSTR(s, INSTR(s, '@') + 1)` extracts everything after `@`. Apply `LOWER(TRIM(email))` first!",
    partial: {
      concepts: ["LOWER()", "TRIM()", "INSTR()", "SUBSTR()"],
      steps: [
        "Normalize `email` as `LOWER(TRIM(email))`.",
        "Find `@` with `INSTR(...)` and slice the substring starting at `INSTR(...) + 1`.",
        "Group by the extracted `domain` and count rows."
      ],
      scaffold: "SELECT\n  SUBSTR(LOWER(TRIM(email)), INSTR(LOWER(TRIM(email)), '@') + 1) AS domain,\n  COUNT(*) AS user_count\nFROM raw_users\nGROUP BY ___\nORDER BY user_count DESC, domain ASC;"
    },
    solution: `SELECT
  SUBSTR(LOWER(TRIM(email)), INSTR(LOWER(TRIM(email)), '@') + 1) AS domain,
  COUNT(*) AS user_count
FROM raw_users
GROUP BY domain
ORDER BY user_count DESC, domain ASC;`,
    explanation: "Standardizing case and whitespace before domain parsing avoids split groups like `Acme.COM` vs `acme.com`."
  },
  {
    id: "sql-de-e-06",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["GROUP BY", "CASE"],
    title: "Connector Health Summary by Warehouse",
    prompt: "From `ingestion_connectors`, summarize per `target_warehouse` how many connectors are `active` (`active_cnt`) vs `paused` (`paused_cnt`). Order by `target_warehouse` ASC.",
    schemaSql: `CREATE TABLE ingestion_connectors (connector_id TEXT, target_warehouse TEXT, state TEXT);
INSERT INTO ingestion_connectors VALUES
('pg-orders','snowflake','active'),
('s3-clicks','snowflake','paused'),
('stripe-inv','snowflake','active'),
('mysql-hr','bigquery','active'),
('kafka-logs','bigquery','paused'),
('hubspot','duckdb','paused');`,
    tables: ["ingestion_connectors"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: target_warehouse, active_cnt, paused_cnt\nSELECT\n  \nFROM ingestion_connectors;",
    hint: "Use conditional `SUM(CASE WHEN state = '...' THEN 1 ELSE 0 END)` inside a single `GROUP BY target_warehouse`.",
    partial: {
      concepts: ["Conditional Aggregation", "SUM(CASE...)"],
      steps: [
        "Group by `target_warehouse`.",
        "Count `'active'` rows using `SUM(CASE WHEN state = 'active' THEN 1 ELSE 0 END)`.",
        "Repeat for `'paused'` and order by `target_warehouse`."
      ],
      scaffold: "SELECT\n  target_warehouse,\n  SUM(CASE WHEN state = 'active' THEN 1 ELSE 0 END) AS active_cnt,\n  SUM(CASE WHEN state = 'paused' THEN 1 ELSE 0 END) AS paused_cnt\nFROM ingestion_connectors\nGROUP BY ___\nORDER BY target_warehouse ASC;"
    },
    solution: `SELECT
  target_warehouse,
  SUM(CASE WHEN state = 'active' THEN 1 ELSE 0 END) AS active_cnt,
  SUM(CASE WHEN state = 'paused' THEN 1 ELSE 0 END) AS paused_cnt
FROM ingestion_connectors
GROUP BY target_warehouse
ORDER BY target_warehouse ASC;`,
    explanation: "Conditional sums turn row-level statuses into pivot columns in a single table scan."
  },
  {
    id: "sql-de-e-07",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Dates", "Filtering"],
    title: "Late-Arriving Event Partitions",
    prompt: "Events in `stream_events` are late if `DATE(ingested_ts) > event_date`. Return `event_id`, `event_date`, and `DATE(ingested_ts) AS ingested_date` for all late events, ordered by `event_id` ASC.",
    schemaSql: `CREATE TABLE stream_events (event_id INT, event_date TEXT, ingested_ts TEXT);
INSERT INTO stream_events VALUES
(1,'2026-03-01','2026-03-01T23:55:00'),
(2,'2026-03-01','2026-03-02T00:12:00'),
(3,'2026-03-02','2026-03-02T14:00:00'),
(4,'2026-03-01','2026-03-04T09:30:00'),
(5,'2026-03-03','2026-03-03T18:10:00');`,
    tables: ["stream_events"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: event_id, event_date, ingested_date\nSELECT\n  \nFROM stream_events;",
    hint: "SQLite's `DATE(ingested_ts)` extracts the `YYYY-MM-DD` date part cleanly from ISO-8601 timestamps.",
    partial: {
      concepts: ["DATE()", "ISO-8601 Comparison"],
      steps: [
        "Extract `DATE(ingested_ts)` as `ingested_date`.",
        "Compare `DATE(ingested_ts) > event_date` in the `WHERE` clause.",
        "Order results by `event_id` ascending."
      ],
      scaffold: "SELECT\n  event_id,\n  event_date,\n  DATE(ingested_ts) AS ingested_date\nFROM stream_events\nWHERE DATE(ingested_ts) > ___\nORDER BY event_id ASC;"
    },
    solution: `SELECT
  event_id,
  event_date,
  DATE(ingested_ts) AS ingested_date
FROM stream_events
WHERE DATE(ingested_ts) > event_date
ORDER BY event_id ASC;`,
    explanation: "ISO-8601 `YYYY-MM-DD` strings sort lexicographically, so `DATE(ingested_ts) > event_date` accurately flags late arrivals."
  },
  {
    id: "sql-de-e-08",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["ORDER BY", "LIMIT"],
    title: "Top 3 Slowest ETL Jobs",
    prompt: "From `job_executions`, compute average `duration_sec` rounded to 1 decimal (`avg_sec`) per `job_name` for jobs with at least 2 runs. Return the top 3 slowest jobs ordered by `avg_sec` DESC, `job_name` ASC.",
    schemaSql: `CREATE TABLE job_executions (exec_id INT, job_name TEXT, duration_sec INT);
INSERT INTO job_executions VALUES
(1,'load_orders',120),(2,'load_orders',140),
(3,'build_features',900),
(4,'sync_crm',45),(5,'sync_crm',55),
(6,'agg_clicks',310),(7,'agg_clicks',290),
(8,'export_bi',200),(9,'export_bi',220);`,
    tables: ["job_executions"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: job_name, avg_sec\nSELECT\n  \nFROM job_executions;",
    hint: "Filter `HAVING COUNT(*) >= 2` to exclude single-run anomalies like `build_features` before applying `ORDER BY ... LIMIT 3`.",
    partial: {
      concepts: ["AVG()", "HAVING COUNT(*)", "LIMIT"],
      steps: [
        "Group by `job_name` and compute `ROUND(AVG(duration_sec), 1) AS avg_sec`.",
        "Keep only jobs with `HAVING COUNT(*) >= 2`.",
        "Sort by `avg_sec DESC, job_name ASC` and apply `LIMIT 3`."
      ],
      scaffold: "SELECT\n  job_name,\n  ROUND(AVG(duration_sec), 1) AS avg_sec\nFROM job_executions\nGROUP BY ___\nHAVING COUNT(*) >= ___\nORDER BY avg_sec DESC, job_name ASC\nLIMIT 3;"
    },
    solution: `SELECT
  job_name,
  ROUND(AVG(duration_sec), 1) AS avg_sec
FROM job_executions
GROUP BY job_name
HAVING COUNT(*) >= 2
ORDER BY avg_sec DESC, job_name ASC
LIMIT 3;`,
    explanation: "Requiring a minimum run count in `HAVING` prevents one-off backfill spikes from dominating bottleneck rankings."
  },
  {
    id: "sql-de-e-09",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["JSON", "Aggregation"],
    title: "Extract Event Counts From JSON Payload",
    prompt: "Table `webhook_events` stores JSON strings in `payload` (e.g. `{\"source\":\"stripe\",\"rows\":42}`). Extract `$.source` as `source` and sum `$.rows` as `total_rows` per source. Order by `total_rows` DESC.",
    schemaSql: `CREATE TABLE webhook_events (id INT, payload TEXT);
INSERT INTO webhook_events VALUES
(1,'{"source":"stripe","rows":40}'),
(2,'{"source":"github","rows":15}'),
(3,'{"source":"stripe","rows":60}'),
(4,'{"source":"shopify","rows":25}'),
(5,'{"source":"github","rows":35}');`,
    tables: ["webhook_events"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: source, total_rows\nSELECT\n  \nFROM webhook_events;",
    hint: "Use SQLite's `JSON_EXTRACT(payload, '$.source')` and `CAST(JSON_EXTRACT(payload, '$.rows') AS INT)`.",
    partial: {
      concepts: ["JSON_EXTRACT()", "SUM()", "GROUP BY"],
      steps: [
        "Extract `$.source` using `JSON_EXTRACT(payload, '$.source')`.",
        "Extract `$.rows` and sum across groups.",
        "Order descending by `total_rows`."
      ],
      scaffold: "SELECT\n  JSON_EXTRACT(payload, '$.source') AS source,\n  SUM(JSON_EXTRACT(payload, ___)) AS total_rows\nFROM webhook_events\nGROUP BY ___\nORDER BY total_rows DESC;"
    },
    solution: `SELECT
  JSON_EXTRACT(payload, '$.source') AS source,
  SUM(JSON_EXTRACT(payload, '$.rows')) AS total_rows
FROM webhook_events
GROUP BY source
ORDER BY total_rows DESC;`,
    explanation: "`JSON_EXTRACT` parses semi-structured JSON payloads natively inside SQLite without preprocessing."
  },
  {
    id: "sql-de-e-10",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["UNION ALL", "Staging"],
    title: "Combine Multi-Region Order Feeds",
    prompt: "Combine `orders_us` and `orders_eu` into a unified result with columns `region` (`'US'` or `'EU'`), `order_id`, and `amount_usd` (keep all rows, do not deduplicate). Order by `region` DESC, `order_id` ASC.",
    schemaSql: `CREATE TABLE orders_us (order_id INT, amount_usd REAL);
CREATE TABLE orders_eu (order_id INT, amount_usd REAL);
INSERT INTO orders_us VALUES (101, 50.0),(102, 75.0);
INSERT INTO orders_eu VALUES (101, 60.0),(205, 90.0);`,
    tables: ["orders_us", "orders_eu"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: region, order_id, amount_usd\n",
    hint: "Use `UNION ALL` instead of `UNION` so matching rows aren't accidentally dropped or slowed down by a sort.",
    partial: {
      concepts: ["UNION ALL", "Literal Column"],
      steps: [
        "Select `'US' AS region, order_id, amount_usd` from `orders_us`.",
        "Append `orders_eu` with `'EU' AS region` using `UNION ALL`.",
        "Apply `ORDER BY region DESC, order_id ASC` at the end."
      ],
      scaffold: "SELECT 'US' AS region, order_id, amount_usd FROM orders_us\nUNION ALL\nSELECT ___, order_id, amount_usd FROM orders_eu\nORDER BY region DESC, order_id ASC;"
    },
    solution: `SELECT 'US' AS region, order_id, amount_usd FROM orders_us
UNION ALL
SELECT 'EU' AS region, order_id, amount_usd FROM orders_eu
ORDER BY region DESC, order_id ASC;`,
    explanation: "`UNION ALL` preserves every row from both regional feeds without expensive duplicate hashing."
  },
  {
    id: "sql-de-e-11",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["COUNT DISTINCT", "Time Buckets"],
    title: "Monthly Active Pipeline Users",
    prompt: "From `query_logs`, count distinct `user_id` values per `YYYY-MM` month (`month`) as `mau`. Order by `month` ASC.",
    schemaSql: `CREATE TABLE query_logs (log_id INT, user_id INT, ran_at TEXT);
INSERT INTO query_logs VALUES
(1,10,'2026-01-05'),(2,10,'2026-01-19'),(3,11,'2026-01-20'),
(4,10,'2026-02-02'),(5,12,'2026-02-14'),(6,13,'2026-02-28'),(7,12,'2026-02-28');`,
    tables: ["query_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: month, mau\nSELECT\n  \nFROM query_logs;",
    hint: "Use `STRFTIME('%Y-%m', ran_at)` (or `SUBSTR(ran_at, 1, 7)`) to get `YYYY-MM` and `COUNT(DISTINCT user_id)`.",
    partial: {
      concepts: ["STRFTIME()", "COUNT(DISTINCT ...)"],
      steps: [
        "Truncate `ran_at` to `YYYY-MM` with `STRFTIME('%Y-%m', ran_at)`.",
        "Group by `month` and compute `COUNT(DISTINCT user_id) AS mau`.",
        "Sort ascending by `month`."
      ],
      scaffold: "SELECT\n  STRFTIME('%Y-%m', ran_at) AS month,\n  COUNT(DISTINCT ___) AS mau\nFROM query_logs\nGROUP BY ___\nORDER BY month ASC;"
    },
    solution: `SELECT
  STRFTIME('%Y-%m', ran_at) AS month,
  COUNT(DISTINCT user_id) AS mau
FROM query_logs
GROUP BY month
ORDER BY month ASC;`,
    explanation: "`COUNT(DISTINCT user_id)` deduplicates repeat runs within the same calendar month."
  },
  {
    id: "sql-de-e-12",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Data Quality", "GROUP BY"],
    title: "Dead-Letter Queue Summary by Reason",
    prompt: "From `dlq_records`, return `error_code`, number of failed rows (`err_count`), and latest `failed_at` (`last_seen`) for every error code with at least 2 occurrences. Order by `err_count` DESC, `error_code` ASC.",
    schemaSql: `CREATE TABLE dlq_records (msg_id INT, error_code TEXT, failed_at TEXT);
INSERT INTO dlq_records VALUES
(1,'SCHEMA_MISMATCH','2026-03-01 10:00'),
(2,'NULL_PK','2026-03-01 10:05'),
(3,'SCHEMA_MISMATCH','2026-03-01 11:15'),
(4,'TIMEOUT','2026-03-01 12:00'),
(5,'NULL_PK','2026-03-02 08:00'),
(6,'SCHEMA_MISMATCH','2026-03-02 09:00');`,
    tables: ["dlq_records"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: error_code, err_count, last_seen\nSELECT\n  \nFROM dlq_records;",
    hint: "Use `MAX(failed_at)` alongside `COUNT(*)` and filter with `HAVING COUNT(*) >= 2`.",
    partial: {
      concepts: ["MAX()", "COUNT(*)", "HAVING"],
      steps: [
        "Group rows by `error_code`.",
        "Aggregate `COUNT(*) AS err_count` and `MAX(failed_at) AS last_seen`.",
        "Apply `HAVING COUNT(*) >= 2` and order appropriately."
      ],
      scaffold: "SELECT\n  error_code,\n  COUNT(*) AS err_count,\n  MAX(___) AS last_seen\nFROM dlq_records\nGROUP BY error_code\nHAVING COUNT(*) >= ___\nORDER BY err_count DESC, error_code ASC;"
    },
    solution: `SELECT
  error_code,
  COUNT(*) AS err_count,
  MAX(failed_at) AS last_seen
FROM dlq_records
GROUP BY error_code
HAVING COUNT(*) >= 2
ORDER BY err_count DESC, error_code ASC;`,
    explanation: "Combining error frequency with `MAX(failed_at)` immediately tells data engineers whether a failure mode is still active."
  },
  {
    id: "sql-de-e-13",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["CASE", "Data Lake"],
    title: "Classify Parquet File Sizes",
    prompt: "Data lakes suffer from small-file overhead. Bucket files in `lake_files` into `size_tier`: `'small'` (< 32 MB), `'optimal'` (32 to 256 MB inclusive), and `'oversized'` (> 256 MB). Return `size_tier`, `file_count`, and `total_mb`. Order by `file_count` DESC, `size_tier` ASC.",
    schemaSql: `CREATE TABLE lake_files (file_name TEXT, size_mb INT);
INSERT INTO lake_files VALUES
('part-001.parquet',4),('part-002.parquet',12),('part-003.parquet',64),
('part-004.parquet',128),('part-005.parquet',256),('part-006.parquet',512),('part-007.parquet',8);`,
    tables: ["lake_files"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: size_tier, file_count, total_mb\nSELECT\n  \nFROM lake_files;",
    hint: "Compute the `CASE` expression as `size_tier` and group by `size_tier`.",
    partial: {
      concepts: ["CASE WHEN", "BETWEEN", "GROUP BY"],
      steps: [
        "Map `size_mb` using `CASE WHEN size_mb < 32 THEN 'small' WHEN size_mb <= 256 THEN 'optimal' ELSE 'oversized' END`.",
        "Count files and sum `size_mb` per tier.",
        "Sort by `file_count DESC, size_tier ASC`."
      ],
      scaffold: "SELECT\n  CASE\n    WHEN size_mb < 32 THEN 'small'\n    WHEN size_mb <= 256 THEN 'optimal'\n    ELSE 'oversized'\n  END AS size_tier,\n  COUNT(*) AS file_count,\n  SUM(size_mb) AS total_mb\nFROM lake_files\nGROUP BY ___\nORDER BY file_count DESC, size_tier ASC;"
    },
    solution: `SELECT
  CASE
    WHEN size_mb < 32 THEN 'small'
    WHEN size_mb <= 256 THEN 'optimal'
    ELSE 'oversized'
  END AS size_tier,
  COUNT(*) AS file_count,
  SUM(size_mb) AS total_mb
FROM lake_files
GROUP BY size_tier
ORDER BY file_count DESC, size_tier ASC;`,
    explanation: "Bucketing Parquet file sizes helps identify partitions that need compaction (`OPTIMIZE` / `VACUUM`)."
  },
  {
    id: "sql-de-e-14",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "pgexercises",
    tags: ["LEFT JOIN", "Completeness"],
    title: "Detect Missing Expected Hourly Partitions",
    prompt: "Compare `expected_hours` against `loaded_partitions` for table `'events'` and return any `hour_utc` that has NOT been loaded yet, ordered by `hour_utc` ASC.",
    schemaSql: `CREATE TABLE expected_hours (hour_utc TEXT);
CREATE TABLE loaded_partitions (table_name TEXT, hour_utc TEXT);
INSERT INTO expected_hours VALUES ('2026-03-01 00'),('2026-03-01 01'),('2026-03-01 02'),('2026-03-01 03');
INSERT INTO loaded_partitions VALUES ('events','2026-03-01 00'),('events','2026-03-01 02'),('users','2026-03-01 01');`,
    tables: ["expected_hours", "loaded_partitions"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: hour_utc\nSELECT\n  \nFROM expected_hours;",
    hint: "Put `l.table_name = 'events'` inside the `LEFT JOIN ... ON` condition, NOT in the `WHERE` clause (putting it in `WHERE` turns a `LEFT JOIN` into an `INNER JOIN`!).",
    partial: {
      concepts: ["LEFT JOIN Predicate Placement", "IS NULL"],
      steps: [
        "`LEFT JOIN loaded_partitions l ON e.hour_utc = l.hour_utc AND l.table_name = 'events'`.",
        "Filter missing partitions with `WHERE l.hour_utc IS NULL`.",
        "Return `e.hour_utc` sorted ascending."
      ],
      scaffold: "SELECT e.hour_utc\nFROM expected_hours e\nLEFT JOIN loaded_partitions l\n  ON e.hour_utc = l.hour_utc AND l.table_name = ___\nWHERE l.hour_utc IS ___\nORDER BY e.hour_utc ASC;"
    },
    solution: `SELECT e.hour_utc
FROM expected_hours e
LEFT JOIN loaded_partitions l
  ON e.hour_utc = l.hour_utc AND l.table_name = 'events'
WHERE l.hour_utc IS NULL
ORDER BY e.hour_utc ASC;`,
    explanation: "Notice how `'users'` loaded hour `01` — filtering `table_name = 'events'` inside the `JOIN` condition prevents non-matching tables from masking missing `'events'` hours."
  },
  {
    id: "sql-de-e-15",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["MIN/MAX", "GROUP BY"],
    title: "Customer First & Latest Order Summary",
    prompt: "From `orders`, return each `customer_id`, `first_order_date`, `last_order_date`, and `order_count` for customers with at least 2 orders. Order by `customer_id` ASC.",
    schemaSql: `CREATE TABLE orders (order_id INT, customer_id INT, order_date TEXT);
INSERT INTO orders VALUES
(1,10,'2026-01-03'),(2,10,'2026-02-15'),(3,10,'2026-03-01'),
(4,20,'2026-01-11'),
(5,30,'2026-02-01'),(6,30,'2026-02-10');`,
    tables: ["orders"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: customer_id, first_order_date, last_order_date, order_count\nSELECT\n  \nFROM orders;",
    hint: "Group by `customer_id`, take `MIN(order_date)`, `MAX(order_date)`, `COUNT(*)`, and apply `HAVING COUNT(*) >= 2`.",
    partial: {
      concepts: ["MIN()", "MAX()", "HAVING"],
      steps: [
        "Group rows by `customer_id`.",
        "Select `MIN(order_date)` and `MAX(order_date)`.",
        "Keep repeat buyers using `HAVING COUNT(*) >= 2`."
      ],
      scaffold: "SELECT\n  customer_id,\n  MIN(order_date) AS first_order_date,\n  MAX(order_date) AS last_order_date,\n  COUNT(*) AS order_count\nFROM orders\nGROUP BY ___\nHAVING COUNT(*) >= 2\nORDER BY customer_id ASC;"
    },
    solution: `SELECT
  customer_id,
  MIN(order_date) AS first_order_date,
  MAX(order_date) AS last_order_date,
  COUNT(*) AS order_count
FROM orders
GROUP BY customer_id
HAVING COUNT(*) >= 2
ORDER BY customer_id ASC;`,
    explanation: "`MIN`/`MAX` aggregations let you build customer lifetime dimensions directly from raw fact tables."
  },
  {
    id: "sql-de-e-16",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Streaming", "Filtering"],
    title: "High-Backlog Kafka Partitions",
    prompt: "From `kafka_offsets`, find partitions where `lag = log_end_offset - committed_offset` exceeds `1000`. Return `topic`, `partition_id`, and `lag`, ordered by `lag` DESC.",
    schemaSql: `CREATE TABLE kafka_offsets (topic TEXT, partition_id INT, log_end_offset INT, committed_offset INT);
INSERT INTO kafka_offsets VALUES
('orders.v1',0,50000,48200),
('orders.v1',1,51000,50800),
('clicks.v2',0,90000,85500),
('clicks.v2',1,90500,90450);`,
    tables: ["kafka_offsets"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: topic, partition_id, lag\nSELECT\n  \nFROM kafka_offsets;",
    hint: "Compute `log_end_offset - committed_offset AS lag` and filter `(log_end_offset - committed_offset) > 1000` in `WHERE`.",
    partial: {
      concepts: ["Calculated Expression", "WHERE", "ORDER BY"],
      steps: [
        "Compute `log_end_offset - committed_offset` as `lag`.",
        "Filter rows where the difference is strictly greater than `1000`.",
        "Order by `lag` descending."
      ],
      scaffold: "SELECT\n  topic,\n  partition_id,\n  (log_end_offset - committed_offset) AS lag\nFROM kafka_offsets\nWHERE (log_end_offset - committed_offset) > ___\nORDER BY lag DESC;"
    },
    solution: `SELECT
  topic,
  partition_id,
  (log_end_offset - committed_offset) AS lag
FROM kafka_offsets
WHERE (log_end_offset - committed_offset) > 1000
ORDER BY lag DESC;`,
    explanation: "Tracking `log_end_offset - committed_offset` quickly exposes stuck consumer partitions causing streaming SLA delay."
  },
  {
    id: "sql-de-e-17",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["FinOps", "Arithmetic"],
    title: "Warehouse Storage Cost Per Schema",
    prompt: "Given `table_storage` with `bytes_stored`, calculate total gigabytes (`gb_used = bytes_stored / 1000000000.0`) and monthly storage cost at `\$0.023` per GB (`monthly_cost`) per `schema_name`, both rounded to 2 decimals. Order by `monthly_cost` DESC.",
    schemaSql: `CREATE TABLE table_storage (schema_name TEXT, table_name TEXT, bytes_stored INT);
INSERT INTO table_storage VALUES
('raw','events',5000000000),
('raw','webhooks',2500000000),
('analytics','fct_orders',1200000000),
('staging','tmp_load',800000000);`,
    tables: ["table_storage"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: schema_name, gb_used, monthly_cost\nSELECT\n  \nFROM table_storage;",
    hint: "Sum `bytes_stored` per schema first, divide by `1000000000.0`, then multiply by `0.023` and `ROUND(..., 2)`.",
    partial: {
      concepts: ["SUM()", "Float Conversion", "ROUND()"],
      steps: [
        "Group by `schema_name` and sum `bytes_stored`.",
        "Divide summed bytes by `1000000000.0` to get GB.",
        "Multiply by `0.023` and round both output metrics to 2 decimals."
      ],
      scaffold: "SELECT\n  schema_name,\n  ROUND(SUM(bytes_stored) / 1000000000.0, 2) AS gb_used,\n  ROUND((SUM(bytes_stored) / 1000000000.0) * 0.023, 2) AS monthly_cost\nFROM table_storage\nGROUP BY ___\nORDER BY monthly_cost DESC;"
    },
    solution: `SELECT
  schema_name,
  ROUND(SUM(bytes_stored) / 1000000000.0, 2) AS gb_used,
  ROUND((SUM(bytes_stored) / 1000000000.0) * 0.023, 2) AS monthly_cost
FROM table_storage
GROUP BY schema_name
ORDER BY monthly_cost DESC;`,
    explanation: "Aggregating bytes before rounding avoids accumulating rounding drift across individual tables."
  },
  {
    id: "sql-de-e-18",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Filtering", "LIKE"],
    title: "Exclude Internal Test Traffic From Funnel",
    prompt: "From `page_views`, count total views (`view_count`) per `page_path` excluding internal QA traffic where `user_email LIKE '%@company.internal'` OR `is_bot = 1`. Order by `view_count` DESC, `page_path` ASC.",
    schemaSql: `CREATE TABLE page_views (id INT, user_email TEXT, page_path TEXT, is_bot INT);
INSERT INTO page_views VALUES
(1,'alice@gmail.com','/pricing',0),
(2,'qa@company.internal','/pricing',0),
(3,'crawler@bot.net','/docs',1),
(4,'bob@yahoo.com','/pricing',0),
(5,'carol@acme.io','/docs',0),
(6,'dev@company.internal','/checkout',0);`,
    tables: ["page_views"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: page_path, view_count\nSELECT\n  \nFROM page_views;",
    hint: "Be careful with `NOT (A OR B)` vs `NOT A AND NOT B` (De Morgan's Law) when filtering out both internal emails and bots.",
    partial: {
      concepts: ["NOT LIKE", "AND/OR Precedence"],
      steps: [
        "Exclude internal emails with `user_email NOT LIKE '%@company.internal'`.",
        "Exclude bots with `AND is_bot = 0`.",
        "Group by `page_path` and count views."
      ],
      scaffold: "SELECT\n  page_path,\n  COUNT(*) AS view_count\nFROM page_views\nWHERE user_email NOT LIKE '%@company.internal'\n  AND is_bot = ___\nGROUP BY ___\nORDER BY view_count DESC, page_path ASC;"
    },
    solution: `SELECT
  page_path,
  COUNT(*) AS view_count
FROM page_views
WHERE user_email NOT LIKE '%@company.internal'
  AND is_bot = 0
GROUP BY page_path
ORDER BY view_count DESC, page_path ASC;`,
    explanation: "Combining `NOT LIKE` and `is_bot = 0` keeps staging QA runs and crawlers out of production BI analytics."
  },
  {
    id: "sql-de-e-19",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["AVG", "Filtering"],
    title: "Average Non-Empty Micro-Batch Size",
    prompt: "Streaming micro-batches in `micro_batches` log empty heartbeat polls with `row_count = 0`. For each `stream_name`, return `non_empty_batches` and `avg_batch_rows` (rounded to 1 decimal) considering only batches with `row_count > 0`. Order by `stream_name` ASC.",
    schemaSql: `CREATE TABLE micro_batches (batch_id INT, stream_name TEXT, row_count INT);
INSERT INTO micro_batches VALUES
(1,'orders',0),(2,'orders',120),(3,'orders',180),
(4,'payments',0),(5,'payments',0),(6,'payments',45),(7,'payments',55);`,
    tables: ["micro_batches"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: stream_name, non_empty_batches, avg_batch_rows\nSELECT\n  \nFROM micro_batches;",
    hint: "Filtering `WHERE row_count > 0` before `GROUP BY` ensures empty heartbeats do not deflate `AVG(row_count)` or inflate `COUNT(*)`.",
    partial: {
      concepts: ["WHERE before GROUP BY", "AVG()"],
      steps: [
        "Filter `WHERE row_count > 0` first.",
        "Group by `stream_name`.",
        "Compute `COUNT(*)` and `ROUND(AVG(row_count), 1)`."
      ],
      scaffold: "SELECT\n  stream_name,\n  COUNT(*) AS non_empty_batches,\n  ROUND(AVG(row_count), 1) AS avg_batch_rows\nFROM micro_batches\nWHERE row_count > ___\nGROUP BY ___\nORDER BY stream_name ASC;"
    },
    solution: `SELECT
  stream_name,
  COUNT(*) AS non_empty_batches,
  ROUND(AVG(row_count), 1) AS avg_batch_rows
FROM micro_batches
WHERE row_count > 0
GROUP BY stream_name
ORDER BY stream_name ASC;`,
    explanation: "Dropping zero-row heartbeat polls in `WHERE` gives an accurate view of true payload throughput per batch."
  },
  {
    id: "sql-de-e-20",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["JOIN", "Aggregation"],
    title: "Revenue Share Percentage by Category",
    prompt: "Join `line_items` and `products` to calculate `category`, `category_revenue` (rounded to 2 decimals), and `pct_of_total` (percentage of grand total revenue, rounded to 2 decimals). Order by `category_revenue` DESC.",
    schemaSql: `CREATE TABLE products (product_id INT, category TEXT);
CREATE TABLE line_items (item_id INT, product_id INT, revenue REAL);
INSERT INTO products VALUES (1,'Compute'),(2,'Compute'),(3,'Storage'),(4,'Networking');
INSERT INTO line_items VALUES (1,1,400),(2,2,200),(3,3,250),(4,4,150);`,
    tables: ["products", "line_items"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: category, category_revenue, pct_of_total\nSELECT\n  \nFROM line_items;",
    hint: "Use a scalar subquery `(SELECT SUM(revenue) FROM line_items)` (or window `SUM(SUM(revenue)) OVER ()`) as the denominator.",
    partial: {
      concepts: ["JOIN", "Scalar Subquery", "ROUND()"],
      steps: [
        "Join `line_items l` to `products p` on `product_id`.",
        "Group by `p.category` and sum `l.revenue`.",
        "Divide each category sum by `(SELECT SUM(revenue) FROM line_items)` times `100.0`."
      ],
      scaffold: "SELECT\n  p.category,\n  ROUND(SUM(l.revenue), 2) AS category_revenue,\n  ROUND(100.0 * SUM(l.revenue) / (SELECT SUM(revenue) FROM line_items), 2) AS pct_of_total\nFROM line_items l\nJOIN products p ON l.product_id = p.___\nGROUP BY p.___\nORDER BY category_revenue DESC;"
    },
    solution: `SELECT
  p.category,
  ROUND(SUM(l.revenue), 2) AS category_revenue,
  ROUND(100.0 * SUM(l.revenue) / (SELECT SUM(revenue) FROM line_items), 2) AS pct_of_total
FROM line_items l
JOIN products p ON l.product_id = p.product_id
GROUP BY p.category
ORDER BY category_revenue DESC;`,
    explanation: "Combining a grouped sum with a scalar total subquery computes clean revenue share percentages in standard SQL."
  },
  {
    id: "sql-de-e-21",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "StrataScratch",
    tags: ["EXCEPT", "Schema Drift"],
    title: "Detect Newly Added Columns Across Snapshots",
    prompt: "Compare `schema_v2` against `schema_v1` and return `table_name`, `column_name` for columns present in `schema_v2` that did NOT exist in `schema_v1`. Order by `table_name` ASC, `column_name` ASC.",
    schemaSql: `CREATE TABLE schema_v1 (table_name TEXT, column_name TEXT);
CREATE TABLE schema_v2 (table_name TEXT, column_name TEXT);
INSERT INTO schema_v1 VALUES ('users','id'),('users','email'),('orders','id');
INSERT INTO schema_v2 VALUES ('users','id'),('users','email'),('users','phone'),('orders','id'),('orders','currency');`,
    tables: ["schema_v1", "schema_v2"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: table_name, column_name\n",
    hint: "SQL's `EXCEPT` set operator returns rows in the first query that do not appear in the second query!",
    partial: {
      concepts: ["EXCEPT", "Set Operations"],
      steps: [
        "Select `table_name, column_name` from `schema_v2`.",
        "Subtract `SELECT table_name, column_name FROM schema_v1` using `EXCEPT`.",
        "Order by `table_name ASC, column_name ASC`."
      ],
      scaffold: "SELECT table_name, column_name FROM schema_v2\nEXCEPT\nSELECT table_name, column_name FROM ___\nORDER BY table_name ASC, column_name ASC;"
    },
    solution: `SELECT table_name, column_name FROM schema_v2
EXCEPT
SELECT table_name, column_name FROM schema_v1
ORDER BY table_name ASC, column_name ASC;`,
    explanation: "`EXCEPT` cleanly computes set difference across multi-column tuples to spot additive schema drift."
  },
  {
    id: "sql-de-e-22",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "pgexercises",
    tags: ["CASE", "Data Cleaning"],
    title: "Clamp Corrupt Negative Telemetry Values",
    prompt: "Sensor ingestion recorded occasional negative `bytes_read` glitches. Return `sensor_id`, total valid/clamped bytes (`total_bytes`, where any negative `bytes_read` is treated as `0`), and `corrupt_rows` (count of negative rows) per `sensor_id`. Order by `sensor_id` ASC.",
    schemaSql: `CREATE TABLE sensor_metrics (sensor_id TEXT, bytes_read INT);
INSERT INTO sensor_metrics VALUES
('s1',500),('s1',-12),('s1',300),
('s2',-5),('s2',-1),
('s3',250);`,
    tables: ["sensor_metrics"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: sensor_id, total_bytes, corrupt_rows\nSELECT\n  \nFROM sensor_metrics;",
    hint: "Use `CASE WHEN bytes_read < 0 THEN 0 ELSE bytes_read END` inside `SUM(...)` so negative values do not reduce valid totals.",
    partial: {
      concepts: ["CASE Clamping", "SUM()"],
      steps: [
        "Clamp negative values with `CASE WHEN bytes_read < 0 THEN 0 ELSE bytes_read END`.",
        "Count corrupt rows with `SUM(CASE WHEN bytes_read < 0 THEN 1 ELSE 0 END)`.",
        "Group by `sensor_id` and order ascending."
      ],
      scaffold: "SELECT\n  sensor_id,\n  SUM(CASE WHEN bytes_read < 0 THEN 0 ELSE bytes_read END) AS total_bytes,\n  SUM(CASE WHEN bytes_read < 0 THEN 1 ELSE 0 END) AS corrupt_rows\nFROM sensor_metrics\nGROUP BY ___\nORDER BY sensor_id ASC;"
    },
    solution: `SELECT
  sensor_id,
  SUM(CASE WHEN bytes_read < 0 THEN 0 ELSE bytes_read END) AS total_bytes,
  SUM(CASE WHEN bytes_read < 0 THEN 1 ELSE 0 END) AS corrupt_rows
FROM sensor_metrics
GROUP BY sensor_id
ORDER BY sensor_id ASC;`,
    explanation: "Clamping corrupt values at aggregation time protects downstream KPIs while preserving an audit count of dirty rows."
  },
  {
    id: "sql-de-e-23",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "DataLemur",
    tags: ["Metrics", "Warehouse"],
    title: "Warehouse Query Cache Hit Ratio",
    prompt: "From `wh_queries`, compute per `team` the `total_queries` and `cache_hit_pct` (percentage of queries where `from_cache = 1`, rounded to 1 decimal). Only include teams with `total_queries >= 3`. Order by `cache_hit_pct` DESC, `team` ASC.",
    schemaSql: `CREATE TABLE wh_queries (qid INT, team TEXT, from_cache INT);
INSERT INTO wh_queries VALUES
(1,'bi',1),(2,'bi',1),(3,'bi',0),(4,'bi',1),
(5,'ml',0),(6,'ml',0),(7,'ml',1),
(8,'ops',1),(9,'ops',1);`,
    tables: ["wh_queries"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: team, total_queries, cache_hit_pct\nSELECT\n  \nFROM wh_queries;",
    hint: "Because `from_cache` is `0` or `1`, `AVG(from_cache) * 100.0` (or `100.0 * SUM(from_cache) / COUNT(*)`) directly gives the hit percentage!",
    partial: {
      concepts: ["AVG(boolean_int)", "HAVING"],
      steps: [
        "Group by `team`.",
        "Compute `COUNT(*) AS total_queries` and `ROUND(100.0 * SUM(from_cache) / COUNT(*), 1) AS cache_hit_pct`.",
        "Filter `HAVING COUNT(*) >= 3`."
      ],
      scaffold: "SELECT\n  team,\n  COUNT(*) AS total_queries,\n  ROUND(100.0 * SUM(from_cache) / COUNT(*), 1) AS cache_hit_pct\nFROM wh_queries\nGROUP BY ___\nHAVING COUNT(*) >= 3\nORDER BY cache_hit_pct DESC, team ASC;"
    },
    solution: `SELECT
  team,
  COUNT(*) AS total_queries,
  ROUND(100.0 * SUM(from_cache) / COUNT(*), 1) AS cache_hit_pct
FROM wh_queries
GROUP BY team
HAVING COUNT(*) >= 3
ORDER BY cache_hit_pct DESC, team ASC;`,
    explanation: "Boolean 0/1 flags make ratio calculations concise without needing nested `CASE` statements."
  },
  {
    id: "sql-de-e-24",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Timestamps", "julianday"],
    title: "CDC Replication Lag in Minutes",
    prompt: "From `cdc_sync_log`, compute `lag_minutes` as `(julianday(applied_at) - julianday(committed_at)) * 1440` rounded to 1 decimal for every row where `lag_minutes > 5.0`. Return `table_name`, `batch_id`, and `lag_minutes`, ordered by `lag_minutes` DESC.",
    schemaSql: `CREATE TABLE cdc_sync_log (batch_id INT, table_name TEXT, committed_at TEXT, applied_at TEXT);
INSERT INTO cdc_sync_log VALUES
(1,'orders','2026-03-01 10:00:00','2026-03-01 10:02:30'),
(2,'payments','2026-03-01 10:00:00','2026-03-01 10:12:00'),
(3,'users','2026-03-01 10:05:00','2026-03-01 10:10:30'),
(4,'inventory','2026-03-01 10:00:00','2026-03-01 10:04:00');`,
    tables: ["cdc_sync_log"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: table_name, batch_id, lag_minutes\nSELECT\n  \nFROM cdc_sync_log;",
    hint: "In SQLite, `julianday(t2) - julianday(t1)` returns elapsed days; multiply by `1440` (`24 * 60`) for minutes.",
    partial: {
      concepts: ["julianday()", "Time Difference"],
      steps: [
        "Compute `ROUND((julianday(applied_at) - julianday(committed_at)) * 1440, 1) AS lag_minutes`.",
        "Filter rows where `(julianday(applied_at) - julianday(committed_at)) * 1440 > 5.0`.",
        "Order descending by `lag_minutes`."
      ],
      scaffold: "SELECT\n  table_name,\n  batch_id,\n  ROUND((julianday(applied_at) - julianday(committed_at)) * 1440, 1) AS lag_minutes\nFROM cdc_sync_log\nWHERE (julianday(applied_at) - julianday(committed_at)) * 1440 > ___\nORDER BY lag_minutes DESC;"
    },
    solution: `SELECT
  table_name,
  batch_id,
  ROUND((julianday(applied_at) - julianday(committed_at)) * 1440, 1) AS lag_minutes
FROM cdc_sync_log
WHERE (julianday(applied_at) - julianday(committed_at)) * 1440 > 5.0
ORDER BY lag_minutes DESC;`,
    explanation: "`julianday()` handles sub-minute timestamps accurately, making it ideal for SLA lag checks in SQLite."
  },
  {
    id: "sql-de-e-25",
    lang: "sql",
    track: "de",
    diff: "easy",
    style: "HackerRank",
    tags: ["GROUP_CONCAT", "String Aggregation"],
    title: "Aggregate Failed Tasks Per DAG Run",
    prompt: "From `task_instances`, for each `dag_run_id` that had at least one `'failed'` task, return `dag_run_id`, `failed_count`, and `failed_tasks` (comma-separated alphabetically sorted task names, e.g. `'extract,load'`). Order by `dag_run_id` ASC.",
    schemaSql: `CREATE TABLE task_instances (dag_run_id TEXT, task_name TEXT, state TEXT);
INSERT INTO task_instances VALUES
('run_1','load','failed'),('run_1','extract','failed'),('run_1','notify','success'),
('run_2','extract','success'),('run_2','transform','success'),
('run_3','transform','failed'),('run_3','extract','success');`,
    tables: ["task_instances"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: dag_run_id, failed_count, failed_tasks\nSELECT\n  \nFROM task_instances;",
    hint: "In SQLite 3.44+, `GROUP_CONCAT(task_name, ',' ORDER BY task_name)` or a sorted subquery feeds ordered values into `GROUP_CONCAT(task_name)`.",
    partial: {
      concepts: ["GROUP_CONCAT()", "Ordered Subquery", "WHERE"],
      steps: [
        "Filter `WHERE state = 'failed'`.",
        "Sort rows by `dag_run_id, task_name` in a subquery (or `ORDER BY task_name` inside `GROUP_CONCAT`) so task names concatenate alphabetically.",
        "Group by `dag_run_id` and return `COUNT(*)` and `GROUP_CONCAT(task_name)`."
      ],
      scaffold: "SELECT\n  dag_run_id,\n  COUNT(*) AS failed_count,\n  GROUP_CONCAT(task_name) AS failed_tasks\nFROM (\n  SELECT dag_run_id, task_name\n  FROM task_instances\n  WHERE state = 'failed'\n  ORDER BY dag_run_id, task_name ASC\n)\nGROUP BY ___\nORDER BY dag_run_id ASC;"
    },
    solution: `SELECT
  dag_run_id,
  COUNT(*) AS failed_count,
  GROUP_CONCAT(task_name) AS failed_tasks
FROM (
  SELECT dag_run_id, task_name
  FROM task_instances
  WHERE state = 'failed'
  ORDER BY dag_run_id, task_name ASC
)
GROUP BY dag_run_id
ORDER BY dag_run_id ASC;`,
    explanation: "Pre-sorting in a subquery guarantees deterministic ordering inside `GROUP_CONCAT` across all SQLite builds."
  }
];
