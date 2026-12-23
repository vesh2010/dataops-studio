module.exports = [
  {
    id: "sql-de-s-01",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLBolt",
    tags: ["SELECT", "WHERE"],
    title: "Select Active Customer Emails",
    prompt: "From `customers`, return `customer_id` and `email` for rows where `is_active = 1`. Order results by `customer_id` ASC.",
    schemaSql: `CREATE TABLE customers (customer_id INT, email TEXT, is_active INT);
INSERT INTO customers VALUES (1,'ana@acme.io',1),(2,'bob@acme.io',0),(3,'cara@acme.io',1),(4,'dan@acme.io',1);`,
    tables: ["customers"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: customer_id, email\nSELECT\n  \nFROM customers;",
    hint: "Filter with `WHERE is_active = 1` and sort with `ORDER BY customer_id ASC`.",
    partial: {
      concepts: ["SELECT", "WHERE", "ORDER BY"],
      steps: ["Select `customer_id` and `email`.", "Keep only rows with `is_active = 1`.", "Sort ascending by `customer_id`."],
      scaffold: "SELECT customer_id, email\nFROM customers\nWHERE is_active = ___\nORDER BY customer_id ASC;"
    },
    solution: `SELECT customer_id, email\nFROM customers\nWHERE is_active = 1\nORDER BY customer_id ASC;`,
    explanation: "Basic `WHERE` equality filters keep only active rows before downstream SaaS exports."
  },
  {
    id: "sql-de-s-02",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "Mode Analytics",
    tags: ["WHERE", "Comparison"],
    title: "High-Value Orders Over $100",
    prompt: "From `orders`, list `order_id` and `total_usd` where `total_usd > 100`. Order by `total_usd` DESC.",
    schemaSql: `CREATE TABLE orders (order_id INT, total_usd REAL);
INSERT INTO orders VALUES (10,45.0),(11,150.0),(12,99.9),(13,280.5);`,
    tables: ["orders"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: order_id, total_usd\nSELECT\n  \nFROM orders;",
    hint: "Use `WHERE total_usd > 100` followed by `ORDER BY total_usd DESC`.",
    partial: {
      concepts: ["WHERE >", "ORDER BY DESC"],
      steps: ["Project `order_id, total_usd`.", "Filter rows with `total_usd > 100`.", "Order largest totals first."],
      scaffold: "SELECT order_id, total_usd\nFROM orders\nWHERE total_usd > ___\nORDER BY total_usd DESC;"
    },
    solution: `SELECT order_id, total_usd\nFROM orders\nWHERE total_usd > 100\nORDER BY total_usd DESC;`,
    explanation: "Numeric comparisons (`>`) isolate high-value transactions quickly."
  },
  {
    id: "sql-de-s-03",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "W3Schools SQL",
    tags: ["DISTINCT", "Sorting"],
    title: "Unique Warehouse Countries",
    prompt: "Return each distinct `country` from `shipments`, sorted alphabetically (`ASC`).",
    schemaSql: `CREATE TABLE shipments (shipment_id INT, country TEXT);
INSERT INTO shipments VALUES (1,'India'),(2,'USA'),(3,'India'),(4,'Germany'),(5,'USA');`,
    tables: ["shipments"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: country\nSELECT\n  \nFROM shipments;",
    hint: "Use `SELECT DISTINCT country` and sort with `ORDER BY country ASC`.",
    partial: {
      concepts: ["DISTINCT", "ORDER BY"],
      steps: ["Deduplicate countries using `DISTINCT`.", "Order alphabetically."],
      scaffold: "SELECT ___ country\nFROM shipments\nORDER BY country ASC;"
    },
    solution: `SELECT DISTINCT country\nFROM shipments\nORDER BY country ASC;`,
    explanation: "`DISTINCT` removes duplicate values when building clean lookup lists."
  },
  {
    id: "sql-de-s-04",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "PGExercises",
    tags: ["ORDER BY", "LIMIT"],
    title: "Top 3 Largest Sales Transactions",
    prompt: "From `sales`, return `sale_id` and `amount` for the top 3 highest sales amounts, ordered by `amount` DESC.",
    schemaSql: `CREATE TABLE sales (sale_id INT, amount REAL);
INSERT INTO sales VALUES (1,40),(2,210),(3,155),(4,390),(5,85);`,
    tables: ["sales"],
    expectedOrderMatters: true,
    starterCode: "-- Return top 3 rows by amount DESC\nSELECT\n  \nFROM sales;",
    hint: "Sort with `ORDER BY amount DESC` and cap output rows using `LIMIT 3`.",
    partial: {
      concepts: ["ORDER BY DESC", "LIMIT"],
      steps: ["Select `sale_id, amount`.", "Order descending by `amount`.", "Add `LIMIT 3`."],
      scaffold: "SELECT sale_id, amount\nFROM sales\nORDER BY amount DESC\nLIMIT ___;"
    },
    solution: `SELECT sale_id, amount\nFROM sales\nORDER BY amount DESC\nLIMIT 3;`,
    explanation: "`ORDER BY ... LIMIT N` is the simplest SQL top-N pattern."
  },
  {
    id: "sql-de-s-05",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLZoo",
    tags: ["COUNT", "Aggregation"],
    title: "Count Total Paid Invoices",
    prompt: "From `invoices`, return a single column `paid_count` showing how many invoices have `status = 'paid'`.",
    schemaSql: `CREATE TABLE invoices (inv_id INT, status TEXT);
INSERT INTO invoices VALUES (1,'paid'),(2,'pending'),(3,'paid'),(4,'void'),(5,'paid');`,
    tables: ["invoices"],
    expectedOrderMatters: false,
    starterCode: "-- Return column: paid_count\nSELECT\n  \nFROM invoices;",
    hint: "Filter with `WHERE status = 'paid'` and count rows using `COUNT(*) AS paid_count`.",
    partial: {
      concepts: ["COUNT(*)", "AS Alias", "WHERE"],
      steps: ["Use `COUNT(*) AS paid_count`.", "Restrict rows with `WHERE status = 'paid'`."],
      scaffold: "SELECT COUNT(*) AS paid_count\nFROM invoices\nWHERE status = ___;"
    },
    solution: `SELECT COUNT(*) AS paid_count\nFROM invoices\nWHERE status = 'paid';`,
    explanation: "`COUNT(*)` summarizes filtered table rows into a single metric."
  },
  {
    id: "sql-de-s-06",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "DataLemur",
    tags: ["SUM", "Aggregation"],
    title: "Total Units Sold Today",
    prompt: "From `order_items`, calculate the total quantity across all rows as `total_units`.",
    schemaSql: `CREATE TABLE order_items (line_id INT, qty INT);
INSERT INTO order_items VALUES (1,3),(2,5),(3,2),(4,10);`,
    tables: ["order_items"],
    expectedOrderMatters: false,
    starterCode: "-- Return column: total_units\nSELECT\n  \nFROM order_items;",
    hint: "Use `SUM(qty) AS total_units`.",
    partial: {
      concepts: ["SUM()", "Alias"],
      steps: ["Sum the `qty` column.", "Alias the result as `total_units`."],
      scaffold: "SELECT ___(qty) AS total_units\nFROM order_items;"
    },
    solution: `SELECT SUM(qty) AS total_units\nFROM order_items;`,
    explanation: "`SUM()` aggregates all numeric column values across matching rows."
  },
  {
    id: "sql-de-s-07",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "Mode Analytics",
    tags: ["AVG", "ROUND"],
    title: "Average Product Price",
    prompt: "From `products`, compute the average `price` rounded to 2 decimal places as `avg_price`.",
    schemaSql: `CREATE TABLE products (product_id INT, price REAL);
INSERT INTO products VALUES (1,10.0),(2,20.0),(3,25.0);`,
    tables: ["products"],
    expectedOrderMatters: false,
    starterCode: "-- Return column: avg_price\nSELECT\n  \nFROM products;",
    hint: "Wrap `AVG(price)` inside `ROUND(..., 2)`.",
    partial: {
      concepts: ["AVG()", "ROUND()"],
      steps: ["Take `AVG(price)`.", "Round to 2 decimals with `ROUND(..., 2)`."],
      scaffold: "SELECT ROUND(___(price), 2) AS avg_price\nFROM products;"
    },
    solution: `SELECT ROUND(AVG(price), 2) AS avg_price\nFROM products;`,
    explanation: "Nesting `ROUND(AVG(col), 2)` keeps KPI reporting clean."
  },
  {
    id: "sql-de-s-08",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLBolt",
    tags: ["MIN", "MAX"],
    title: "Earliest and Latest Event Dates",
    prompt: "From `events_raw`, return `first_date` (minimum `event_date`) and `last_date` (maximum `event_date`).",
    schemaSql: `CREATE TABLE events_raw (event_id INT, event_date TEXT);
INSERT INTO events_raw VALUES (1,'2026-01-05'),(2,'2026-01-02'),(3,'2026-01-19');`,
    tables: ["events_raw"],
    expectedOrderMatters: false,
    starterCode: "-- Return columns: first_date, last_date\nSELECT\n  \nFROM events_raw;",
    hint: "ISO dates `'YYYY-MM-DD'` sort chronologically with `MIN(event_date)` and `MAX(event_date)`.",
    partial: {
      concepts: ["MIN()", "MAX()", "ISO Dates"],
      steps: ["Select `MIN(event_date) AS first_date`.", "Select `MAX(event_date) AS last_date`."],
      scaffold: "SELECT MIN(event_date) AS first_date, ___(event_date) AS last_date\nFROM events_raw;"
    },
    solution: `SELECT MIN(event_date) AS first_date, MAX(event_date) AS last_date\nFROM events_raw;`,
    explanation: "ISO-8601 date strings compare lexicographically in exact chronological order."
  },
  {
    id: "sql-de-s-09",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "LeetCode DB",
    tags: ["IS NULL", "Data Quality"],
    title: "Find Records Missing Email",
    prompt: "From `leads`, return `lead_id` and `full_name` for any lead where `email` is missing (`NULL`), ordered by `lead_id` ASC.",
    schemaSql: `CREATE TABLE leads (lead_id INT, full_name TEXT, email TEXT);
INSERT INTO leads VALUES (1,'Riya','riya@co.com'),(2,'Sam',NULL),(3,'Tina',''),(4,'Vikram',NULL);`,
    tables: ["leads"],
    expectedOrderMatters: true,
    starterCode: "-- Return rows where email IS NULL\nSELECT\n  \nFROM leads;",
    hint: "In SQL, never write `= NULL`; always use `IS NULL`.",
    partial: {
      concepts: ["IS NULL", "Null Safety"],
      steps: ["Select `lead_id, full_name`.", "Filter `WHERE email IS NULL`.", "Sort by `lead_id ASC`."],
      scaffold: "SELECT lead_id, full_name\nFROM leads\nWHERE email ___\nORDER BY lead_id ASC;"
    },
    solution: `SELECT lead_id, full_name\nFROM leads\nWHERE email IS NULL\nORDER BY lead_id ASC;`,
    explanation: "`IS NULL` properly catches missing SQL values where `= NULL` always evaluates unknown."
  },
  {
    id: "sql-de-s-10",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "StrataScratch",
    tags: ["IS NOT NULL", "Filtering"],
    title: "Rows With Completed Checkout Time",
    prompt: "From `checkouts`, return `session_id` and `completed_at` where `completed_at` is NOT NULL, ordered by `session_id` ASC.",
    schemaSql: `CREATE TABLE checkouts (session_id INT, completed_at TEXT);
INSERT INTO checkouts VALUES (101,'2026-02-01T10:00Z'),(102,NULL),(103,'2026-02-01T11:20Z');`,
    tables: ["checkouts"],
    expectedOrderMatters: true,
    starterCode: "-- Filter non-null completed_at rows\nSELECT\n  \nFROM checkouts;",
    hint: "Use `WHERE completed_at IS NOT NULL`.",
    partial: {
      concepts: ["IS NOT NULL"],
      steps: ["Select `session_id, completed_at`.", "Filter `IS NOT NULL`.", "Sort ascending."],
      scaffold: "SELECT session_id, completed_at\nFROM checkouts\nWHERE completed_at ___\nORDER BY session_id ASC;"
    },
    solution: `SELECT session_id, completed_at\nFROM checkouts\nWHERE completed_at IS NOT NULL\nORDER BY session_id ASC;`,
    explanation: "`IS NOT NULL` isolates completed funnel events before warehouse insertion."
  },
  {
    id: "sql-de-s-11",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLBolt",
    tags: ["IN", "Filtering"],
    title: "Filter Orders in Specific Warehouses",
    prompt: "From `dispatch`, return `order_id` and `hub` for orders in hubs `'DEL'` or `'BOM'`, ordered by `order_id` ASC.",
    schemaSql: `CREATE TABLE dispatch (order_id INT, hub TEXT);
INSERT INTO dispatch VALUES (1,'BLR'),(2,'DEL'),(3,'BOM'),(4,'HYD');`,
    tables: ["dispatch"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: order_id, hub\nSELECT\n  \nFROM dispatch;",
    hint: "Use `WHERE hub IN ('DEL', 'BOM')`.",
    partial: {
      concepts: ["IN List"],
      steps: ["Select `order_id, hub`.", "Filter using `hub IN ('DEL', 'BOM')`.", "Sort ascending."],
      scaffold: "SELECT order_id, hub\nFROM dispatch\nWHERE hub ___ ('DEL', 'BOM')\nORDER BY order_id ASC;"
    },
    solution: `SELECT order_id, hub\nFROM dispatch\nWHERE hub IN ('DEL', 'BOM')\nORDER BY order_id ASC;`,
    explanation: "`IN (...)` replaces chained `OR` clauses cleanly."
  },
  {
    id: "sql-de-s-12",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "W3Schools SQL",
    tags: ["BETWEEN", "Dates"],
    title: "Events in First Week of January",
    prompt: "From `daily_runs`, return `run_id` and `run_date` where `run_date` is between `'2026-01-01'` and `'2026-01-07'` (inclusive). Order by `run_date` ASC.",
    schemaSql: `CREATE TABLE daily_runs (run_id INT, run_date TEXT);
INSERT INTO daily_runs VALUES (1,'2025-12-31'),(2,'2026-01-01'),(3,'2026-01-05'),(4,'2026-01-07'),(5,'2026-01-09');`,
    tables: ["daily_runs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: run_id, run_date\nSELECT\n  \nFROM daily_runs;",
    hint: "`BETWEEN '2026-01-01' AND '2026-01-07'` includes both boundary dates.",
    partial: {
      concepts: ["BETWEEN ... AND ..."],
      steps: ["Select `run_id, run_date`.", "Use `BETWEEN` for the inclusive date range.", "Order by `run_date ASC`."],
      scaffold: "SELECT run_id, run_date\nFROM daily_runs\nWHERE run_date ___ '2026-01-01' AND '2026-01-07'\nORDER BY run_date ASC;"
    },
    solution: `SELECT run_id, run_date\nFROM daily_runs\nWHERE run_date BETWEEN '2026-01-01' AND '2026-01-07'\nORDER BY run_date ASC;`,
    explanation: "`BETWEEN` includes both start and end boundaries cleanly for date partitions."
  },
  {
    id: "sql-de-s-13",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLZoo",
    tags: ["LIKE", "Strings"],
    title: "Match Staging Table Names",
    prompt: "From `table_catalog`, return `table_name` for every table starting with `'stg_'`, ordered alphabetically (`ASC`).",
    schemaSql: `CREATE TABLE table_catalog (table_name TEXT);
INSERT INTO table_catalog VALUES ('dim_users'),('stg_orders'),('stg_payments'),('fact_sales');`,
    tables: ["table_catalog"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: table_name\nSELECT\n  \nFROM table_catalog;",
    hint: "In SQL `LIKE`, `'%'` matches any trailing characters (`LIKE 'stg_%'` — escape or remember `_` matches 1 char so `'stg\\_%' ESCAPE '\\'` or simply `'stg%'`). Here `'stg\\_%' ESCAPE '\\'` or `'stg_%'` both match `'stg_orders'`, write `LIKE 'stg\\_%' ESCAPE '\\'` or `LIKE 'stg%'`.",
    partial: {
      concepts: ["LIKE Prefix Match"],
      steps: ["Select `table_name`.", "Filter prefix with `LIKE 'stg%'` (since no non-underscore `stg*` exists, `LIKE 'stg_%'` or `LIKE 'stg%'` matches cleanly).", "Sort ASC."],
      scaffold: "SELECT table_name\nFROM table_catalog\nWHERE table_name ___ 'stg%'\nORDER BY table_name ASC;"
    },
    solution: `SELECT table_name\nFROM table_catalog\nWHERE table_name LIKE 'stg_%' AND SUBSTR(table_name, 4, 1) = '_'\nORDER BY table_name ASC;`,
    explanation: "`LIKE` filters table prefixes rapidly; note `_` in `LIKE` is a single-char wildcard unless escaped or checked explicitly."
  },
  {
    id: "sql-de-s-14",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "DataLemur",
    tags: ["Arithmetic", "Aliases"],
    title: "Calculate Line Item Revenue",
    prompt: "From `line_items`, return `item_id` and `line_total` computed as `qty * unit_price`. Order by `item_id` ASC.",
    schemaSql: `CREATE TABLE line_items (item_id INT, qty INT, unit_price REAL);
INSERT INTO line_items VALUES (1,4,12.5),(2,1,50.0),(3,3,15.0);`,
    tables: ["line_items"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: item_id, line_total\nSELECT\n  \nFROM line_items;",
    hint: "Multiply columns inline: `qty * unit_price AS line_total`.",
    partial: {
      concepts: ["Calculated Columns", "AS Alias"],
      steps: ["Select `item_id` and `qty * unit_price AS line_total`.", "Order by `item_id ASC`."],
      scaffold: "SELECT item_id, qty * ___ AS line_total\nFROM line_items\nORDER BY item_id ASC;"
    },
    solution: `SELECT item_id, qty * unit_price AS line_total\nFROM line_items\nORDER BY item_id ASC;`,
    explanation: "Derived metrics in Bronze->Silver views are built with straightforward column arithmetic."
  },
  {
    id: "sql-de-s-15",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "Mode Analytics",
    tags: ["Strings", "LOWER", "TRIM"],
    title: "Clean Raw Country Codes",
    prompt: "From `raw_geo`, return `id` and normalized lowercase trimmed `country` as `clean_country`. Order by `id` ASC.",
    schemaSql: `CREATE TABLE raw_geo (id INT, country TEXT);
INSERT INTO raw_geo VALUES (1,'  IN '),(2,'US'),(3,' uk  ');`,
    tables: ["raw_geo"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: id, clean_country\nSELECT\n  \nFROM raw_geo;",
    hint: "Combine `LOWER(TRIM(country)) AS clean_country`.",
    partial: {
      concepts: ["LOWER()", "TRIM()"],
      steps: ["Trim leading/trailing spaces with `TRIM(country)`.", "Convert to lowercase using `LOWER(...)`."],
      scaffold: "SELECT id, LOWER(___(country)) AS clean_country\nFROM raw_geo\nORDER BY id ASC;"
    },
    solution: `SELECT id, LOWER(TRIM(country)) AS clean_country\nFROM raw_geo\nORDER BY id ASC;`,
    explanation: "Normalizing whitespace and casing avoids broken dimension joins later."
  },
  {
    id: "sql-de-s-16",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "PGExercises",
    tags: ["AND", "OR"],
    title: "Filter Premium Paid US Users",
    prompt: "From `accounts`, return `acct_id` where `country = 'US'` AND (`plan = 'pro'` OR `plan = 'enterprise'`). Order by `acct_id` ASC.",
    schemaSql: `CREATE TABLE accounts (acct_id INT, country TEXT, plan TEXT);
INSERT INTO accounts VALUES (1,'US','free'),(2,'US','pro'),(3,'CA','pro'),(4,'US','enterprise');`,
    tables: ["accounts"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: acct_id\nSELECT\n  \nFROM accounts;",
    hint: "Always group `OR` conditions inside parentheses `(...)` when combined with `AND`.",
    partial: {
      concepts: ["Boolean Precedence", "Parentheses"],
      steps: ["Match `country = 'US'`.", "Parenthesize `(plan = 'pro' OR plan = 'enterprise')` (or use `IN`).", "Sort ASC."],
      scaffold: "SELECT acct_id\nFROM accounts\nWHERE country = 'US' AND (plan = 'pro' OR plan = ___)\nORDER BY acct_id ASC;"
    },
    solution: `SELECT acct_id\nFROM accounts\nWHERE country = 'US' AND (plan = 'pro' OR plan = 'enterprise')\nORDER BY acct_id ASC;`,
    explanation: "Parentheses prevent SQL operator precedence bugs (`AND` binds tighter than `OR`)."
  },
  {
    id: "sql-de-s-17",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "DataLemur",
    tags: ["GROUP BY", "COUNT"],
    title: "Orders Count Per Payment Method",
    prompt: "From `payments`, count how many rows exist for each `method`. Return `method` and `pay_count`, ordered by `pay_count` DESC.",
    schemaSql: `CREATE TABLE payments (pay_id INT, method TEXT);
INSERT INTO payments VALUES (1,'card'),(2,'upi'),(3,'card'),(4,'upi'),(5,'card'),(6,'wallet');`,
    tables: ["payments"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: method, pay_count\nSELECT\n  \nFROM payments;",
    hint: "Group by `method` and count with `COUNT(*) AS pay_count`.",
    partial: {
      concepts: ["GROUP BY", "COUNT(*)"],
      steps: ["Select `method, COUNT(*) AS pay_count`.", "Add `GROUP BY method`.", "Order by `pay_count DESC`."],
      scaffold: "SELECT method, COUNT(*) AS pay_count\nFROM payments\nGROUP BY ___\nORDER BY pay_count DESC;"
    },
    solution: `SELECT method, COUNT(*) AS pay_count\nFROM payments\nGROUP BY method\nORDER BY pay_count DESC;`,
    explanation: "`GROUP BY` splits rows into buckets before running aggregate counts."
  },
  {
    id: "sql-de-s-18",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "LeetCode DB",
    tags: ["GROUP BY", "SUM"],
    title: "Total Spend Per Customer",
    prompt: "From `txn`, calculate total `amount` per `customer_id` as `total_spend`. Return `customer_id, total_spend`, ordered by `customer_id` ASC.",
    schemaSql: `CREATE TABLE txn (txn_id INT, customer_id INT, amount REAL);
INSERT INTO txn VALUES (1,10,25.0),(2,20,40.0),(3,10,75.0);`,
    tables: ["txn"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: customer_id, total_spend\nSELECT\n  \nFROM txn;",
    hint: "Use `SUM(amount) AS total_spend` paired with `GROUP BY customer_id`.",
    partial: {
      concepts: ["GROUP BY", "SUM()"],
      steps: ["Sum `amount` per `customer_id`.", "Sort by `customer_id ASC`."],
      scaffold: "SELECT customer_id, ___(amount) AS total_spend\nFROM txn\nGROUP BY customer_id\nORDER BY customer_id ASC;"
    },
    solution: `SELECT customer_id, SUM(amount) AS total_spend\nFROM txn\nGROUP BY customer_id\nORDER BY customer_id ASC;`,
    explanation: "Customer lifetime spend tables start with `GROUP BY customer_id`."
  },
  {
    id: "sql-de-s-19",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLBolt",
    tags: ["INNER JOIN"],
    title: "Join Orders With Customer Names",
    prompt: "Join `orders_mini` (`o`) and `users_mini` (`u`) on `o.user_id = u.id`. Return `o.order_id` and `u.name`, ordered by `o.order_id` ASC.",
    schemaSql: `CREATE TABLE users_mini (id INT, name TEXT);
CREATE TABLE orders_mini (order_id INT, user_id INT);
INSERT INTO users_mini VALUES (1,'Asha'),(2,'Dev');
INSERT INTO orders_mini VALUES (501,2),(502,1),(503,2);`,
    tables: ["users_mini", "orders_mini"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: order_id, name\nSELECT\n  \nFROM orders_mini o;",
    hint: "Use `JOIN users_mini u ON o.user_id = u.id`.",
    partial: {
      concepts: ["INNER JOIN", "Table Aliases"],
      steps: ["Alias `orders_mini o` and `users_mini u`.", "Join `ON o.user_id = u.id`.", "Order by `o.order_id ASC`."],
      scaffold: "SELECT o.order_id, u.name\nFROM orders_mini o\nJOIN users_mini u ON o.user_id = ___\nORDER BY o.order_id ASC;"
    },
    solution: `SELECT o.order_id, u.name\nFROM orders_mini o\nJOIN users_mini u ON o.user_id = u.id\nORDER BY o.order_id ASC;`,
    explanation: "Joining fact IDs with dimension names enriches analytics marts."
  },
  {
    id: "sql-de-s-20",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "Mode Analytics",
    tags: ["CASE WHEN", "Bucketing"],
    title: "Label Small vs Large Orders",
    prompt: "From `cart`, return `cart_id` and `size_tier`: `'Large'` when `total >= 100`, otherwise `'Small'`. Order by `cart_id` ASC.",
    schemaSql: `CREATE TABLE cart (cart_id INT, total REAL);
INSERT INTO cart VALUES (1,45),(2,100),(3,220),(4,80);`,
    tables: ["cart"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: cart_id, size_tier\nSELECT\n  \nFROM cart;",
    hint: "Use `CASE WHEN total >= 100 THEN 'Large' ELSE 'Small' END AS size_tier`.",
    partial: {
      concepts: ["CASE WHEN ... ELSE ... END"],
      steps: ["Keep `cart_id`.", "Classify `total >= 100` as `'Large'` else `'Small'`.", "Order ASC."],
      scaffold: "SELECT cart_id,\n  CASE WHEN total >= ___ THEN 'Large' ELSE 'Small' END AS size_tier\nFROM cart\nORDER BY cart_id ASC;"
    },
    solution: `SELECT cart_id,\n  CASE WHEN total >= 100 THEN 'Large' ELSE 'Small' END AS size_tier\nFROM cart\nORDER BY cart_id ASC;`,
    explanation: "`CASE` expressions create crisp dimensional tiers directly inside SQL."
  },
  {
    id: "sql-de-s-21",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "SQLZoo",
    tags: ["Strings", "Concatenation"],
    title: "Combine First and Last Name",
    prompt: "From `employees`, return `emp_id` and `full_name` by joining `first_name`, a space `' '`, and `last_name`. Order by `emp_id` ASC.",
    schemaSql: `CREATE TABLE employees (emp_id INT, first_name TEXT, last_name TEXT);
INSERT INTO employees VALUES (1,'Maya','Rao'),(2,'Neil','Shah');`,
    tables: ["employees"],
    expectedOrderMatters: true,
    starterCode: "-- Use || to concatenate strings in SQLite\nSELECT\n  \nFROM employees;",
    hint: "In SQLite/Postgres, join strings with `first_name || ' ' || last_name AS full_name`.",
    partial: {
      concepts: ["String Concatenation ||"],
      steps: ["Select `emp_id`.", "Join `first_name || ' ' || last_name AS full_name`."],
      scaffold: "SELECT emp_id, first_name || ___ || last_name AS full_name\nFROM employees\nORDER BY emp_id ASC;"
    },
    solution: `SELECT emp_id, first_name || ' ' || last_name AS full_name\nFROM employees\nORDER BY emp_id ASC;`,
    explanation: "Standard ANSI SQL uses `||` to combine text columns cleanly."
  },
  {
    id: "sql-de-s-22",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "StrataScratch",
    tags: ["WHERE", "Not Equal"],
    title: "Exclude Test User Accounts",
    prompt: "From `signups`, return `user_id` and `org` where `org <> 'internal_test'`. Order by `user_id` ASC.",
    schemaSql: `CREATE TABLE signups (user_id INT, org TEXT);
INSERT INTO signups VALUES (1,'acme'),(2,'internal_test'),(3,'globex');`,
    tables: ["signups"],
    expectedOrderMatters: true,
    starterCode: "-- Exclude internal_test\nSELECT\n  \nFROM signups;",
    hint: "Use `WHERE org <> 'internal_test'` (or `!=`).",
    partial: {
      concepts: ["<> Inequality Filter"],
      steps: ["Project `user_id, org`.", "Exclude `'internal_test'`.", "Order by `user_id ASC`."],
      scaffold: "SELECT user_id, org\nFROM signups\nWHERE org <> ___\nORDER BY user_id ASC;"
    },
    solution: `SELECT user_id, org\nFROM signups\nWHERE org <> 'internal_test'\nORDER BY user_id ASC;`,
    explanation: "Filtering synthetic QA/test accounts keeps conversion metrics accurate."
  },
  {
    id: "sql-de-s-23",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "DataLemur",
    tags: ["SUBSTR", "Dates"],
    title: "Extract Year-Month From Date",
    prompt: "From `monthly_logs`, return `log_id` and the 7-character month prefix `ym` (e.g. `'2026-04'`) using `SUBSTR(log_date, 1, 7)`. Order by `log_id` ASC.",
    schemaSql: `CREATE TABLE monthly_logs (log_id INT, log_date TEXT);
INSERT INTO monthly_logs VALUES (1,'2026-04-02'),(2,'2026-04-18'),(3,'2026-05-01');`,
    tables: ["monthly_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: log_id, ym\nSELECT\n  \nFROM monthly_logs;",
    hint: "Slice index 1, length 7 with `SUBSTR(log_date, 1, 7) AS ym`.",
    partial: {
      concepts: ["SUBSTR()", "Monthly Partition Key"],
      steps: ["Select `log_id`.", "Extract first 7 chars using `SUBSTR(log_date, 1, 7)`."],
      scaffold: "SELECT log_id, SUBSTR(log_date, 1, ___) AS ym\nFROM monthly_logs\nORDER BY log_id ASC;"
    },
    solution: `SELECT log_id, SUBSTR(log_date, 1, 7) AS ym\nFROM monthly_logs\nORDER BY log_id ASC;`,
    explanation: "Extracting `'YYYY-MM'` keys powers monthly rollup aggregations and directory partitioning."
  },
  {
    id: "sql-de-s-24",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "PGExercises",
    tags: ["GROUP BY", "HAVING"],
    title: "Categories With 2 or More Products",
    prompt: "From `items`, return `category` and `item_count` only for categories having at least 2 items. Order by `category` ASC.",
    schemaSql: `CREATE TABLE items (item_id INT, category TEXT);
INSERT INTO items VALUES (1,'Books'),(2,'Books'),(3,'Toys'),(4,'Tech'),(5,'Tech'),(6,'Tech');`,
    tables: ["items"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: category, item_count\nSELECT\n  \nFROM items;",
    hint: "Group by `category`, then filter counts using `HAVING COUNT(*) >= 2`.",
    partial: {
      concepts: ["GROUP BY", "HAVING COUNT(*)"],
      steps: ["Count rows per `category`.", "Filter groups via `HAVING COUNT(*) >= 2`.", "Order alphabetically."],
      scaffold: "SELECT category, COUNT(*) AS item_count\nFROM items\nGROUP BY category\nHAVING COUNT(*) >= ___\nORDER BY category ASC;"
    },
    solution: `SELECT category, COUNT(*) AS item_count\nFROM items\nGROUP BY category\nHAVING COUNT(*) >= 2\nORDER BY category ASC;`,
    explanation: "`WHERE` filters rows before grouping; `HAVING` filters groups after `COUNT(*)`."
  },
  {
    id: "sql-de-s-25",
    lang: "sql",
    track: "de",
    diff: "starter",
    style: "Mode Analytics",
    tags: ["COALESCE", "Simple Defaults"],
    title: "Replace Missing Coupon Name",
    prompt: "From `promos`, return `order_id` and `coupon_label` where `NULL` in `coupon` becomes `'NONE'`. Order by `order_id` ASC.",
    schemaSql: `CREATE TABLE promos (order_id INT, coupon TEXT);
INSERT INTO promos VALUES (1,'SAVE10'),(2,NULL),(3,'VIP20');`,
    tables: ["promos"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: order_id, coupon_label\nSELECT\n  \nFROM promos;",
    hint: "Use `COALESCE(coupon, 'NONE') AS coupon_label`.",
    partial: {
      concepts: ["COALESCE()"],
      steps: ["Project `order_id`.", "Provide `'NONE'` fallback via `COALESCE(coupon, 'NONE')`."],
      scaffold: "SELECT order_id, ___(coupon, 'NONE') AS coupon_label\nFROM promos\nORDER BY order_id ASC;"
    },
    solution: `SELECT order_id, COALESCE(coupon, 'NONE') AS coupon_label\nFROM promos\nORDER BY order_id ASC;`,
    explanation: "`COALESCE` replaces missing dimension attributes cleanly for BI dashboards."
  }
];
