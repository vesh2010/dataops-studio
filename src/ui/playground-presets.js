module.exports = {
  sqlDatabases: [
    {
      id: "de-warehouse",
      name: "Data Engineering Lakehouse (Orders, CDC, Lineage)",
      schemaSql: `
CREATE TABLE dim_customers (customer_id INT PRIMARY KEY, org_name TEXT, tier TEXT, country TEXT, created_at TEXT);
CREATE TABLE fact_orders (order_id INT PRIMARY KEY, customer_id INT, order_ts TEXT, gross_usd REAL, discount_usd REAL, status TEXT);
CREATE TABLE cdc_log (pk INT, lsn INT, op TEXT, payload TEXT, ts TEXT);
CREATE TABLE dag_lineage (upstream TEXT, downstream TEXT);

INSERT INTO dim_customers VALUES
(1,'Acme Cloud','enterprise','US','2025-11-01'),
(2,'Nova AI','pro','DE','2026-01-12'),
(3,'Orbit Labs','free','IN','2026-02-04'),
(4,'Pulse IoT','pro','US','2026-02-19');

INSERT INTO fact_orders VALUES
(101,1,'2026-03-01 09:15:00',1200.0,100.0,'completed'),
(102,1,'2026-03-03 14:20:00',800.0,NULL,'completed'),
(103,2,'2026-03-03 16:00:00',450.0,50.0,'completed'),
(104,3,'2026-03-04 11:05:00',120.0,0.0,'cancelled'),
(105,4,'2026-03-05 08:40:00',600.0,NULL,'completed'),
(106,2,'2026-03-06 19:10:00',950.0,75.0,'completed');

INSERT INTO cdc_log VALUES
(1,10,'I','{"tier":"pro"}','2026-03-01 00:00:00'),
(1,11,'U','{"tier":"enterprise"}','2026-03-01 02:00:00'),
(2,12,'I','{"tier":"free"}','2026-03-01 03:00:00'),
(2,13,'D',NULL,'2026-03-02 01:00:00');

INSERT INTO dag_lineage VALUES
('raw_orders','stg_orders'),('raw_customers','stg_customers'),
('stg_orders','fct_orders'),('stg_customers','dim_customers'),
('fct_orders','mart_revenue'),('dim_customers','mart_revenue');`,
      starterSql: `-- Explore the Data Engineering Lakehouse!\n-- Click any table on the left to preview rows, or run window/CTE queries:\nWITH ranked AS (\n  SELECT\n    c.org_name,\n    o.order_id,\n    o.gross_usd - COALESCE(o.discount_usd, 0) AS net_usd,\n    ROW_NUMBER() OVER (PARTITION BY c.customer_id ORDER BY o.order_ts DESC) AS rn\n  FROM fact_orders o\n  JOIN dim_customers c ON o.customer_id = c.customer_id\n  WHERE o.status = 'completed'\n)\nSELECT * FROM ranked ORDER BY net_usd DESC;`
    },
    {
      id: "devops-cluster",
      name: "DevOps & SRE Telemetry (K8s, Deploys, Incidents)",
      schemaSql: `
CREATE TABLE k8s_pods (pod_name TEXT, namespace TEXT, node_name TEXT, cpu_req REAL, mem_gi REAL, restarts INT, phase TEXT);
CREATE TABLE deployments (deploy_id INT, service TEXT, version TEXT, deployed_at TEXT, status TEXT);
CREATE TABLE incidents (inc_id INT, service TEXT, severity TEXT, triggered_at TEXT, resolved_at TEXT);
CREATE TABLE http_logs (id INT, service TEXT, status_code INT, latency_ms INT, ts TEXT);

INSERT INTO k8s_pods VALUES
('api-7f8d','prod','node-1',1.5,2.0,0,'Running'),
('api-9c2a','prod','node-2',1.5,2.0,1,'Running'),
('worker-11a','data','node-2',4.0,8.0,9,'CrashLoopBackOff'),
('auth-5b1e','prod','node-3',0.5,1.0,0,'Running'),
('cron-etl-1','data','node-1',2.0,4.0,0,'Succeeded');

INSERT INTO deployments VALUES
(1,'api','v2.4.0','2026-03-01 10:00:00','succeeded'),
(2,'api','v2.4.1','2026-03-02 14:00:00','succeeded'),
(3,'worker','v1.9.0','2026-03-02 15:00:00','failed');

INSERT INTO incidents VALUES
(10,'api','P1','2026-03-02 14:40:00','2026-03-02 15:05:00'),
(11,'worker','P2','2026-03-02 15:10:00','2026-03-02 16:30:00');

INSERT INTO http_logs VALUES
(1,'api',200,18,'2026-03-02 14:35:00'),
(2,'api',502,410,'2026-03-02 14:41:00'),
(3,'api',503,520,'2026-03-02 14:42:00'),
(4,'auth',200,9,'2026-03-02 14:42:00');`,
      starterSql: `-- SRE Cluster & Incident Correlation Playground\nSELECT\n  d.service,\n  d.version,\n  d.deployed_at,\n  i.inc_id,\n  ROUND((julianday(i.resolved_at) - julianday(i.triggered_at)) * 1440, 1) AS mttr_min\nFROM deployments d\nLEFT JOIN incidents i\n  ON d.service = i.service\n AND i.triggered_at BETWEEN d.deployed_at AND DATETIME(d.deployed_at, '+2 hours')\nORDER BY d.deployed_at;`
    },
    {
      id: "blank-sql",
      name: "Blank SQLite Scratchpad (Create Your Own Tables)",
      schemaSql: `CREATE TABLE demo (id INT PRIMARY KEY, label TEXT, val REAL);\nINSERT INTO demo VALUES (1, 'alpha', 42.5), (2, 'beta', 99.0);`,
      starterSql: `-- Full SQLite 3 DDL + DML + Window Functions + CTEs supported!\nCREATE TEMP TABLE events (user_id INT, ts TEXT);\nINSERT INTO events VALUES (1,'10:00'),(1,'10:05'),(2,'10:10');\nSELECT user_id, COUNT(*) AS cnt FROM events GROUP BY user_id;`
    }
  ],
  pythonTemplates: [
    {
      id: "py-de-etl",
      name: "DE: Streaming CDC & JSONL Compactor",
      code: `import json
from collections import Counter

raw_jsonl = """
{"pk": 1, "op": "I", "ts": 100, "tier": "free"}
{"pk": 2, "op": "I", "ts": 101, "tier": "pro"}
{"pk": 1, "op": "U", "ts": 105, "tier": "enterprise"}
{"pk": 2, "op": "D", "ts": 110}
"""

state = {}
for line in raw_jsonl.strip().splitlines():
    ev = json.loads(line)
    if ev["op"] in ("I", "U"):
        state[ev["pk"]] = ev
    elif ev["op"] == "D":
        state.pop(ev["pk"], None)

print("Active state:", json.dumps(state, indent=2))
print("Tier counts:", dict(Counter(v["tier"] for v in state.values())))`
    },
    {
      id: "py-ops-k8s",
      name: "DevOps: CIDR Subnet Allocator & K8s Bin Packer",
      code: `import ipaddress

vpc = ipaddress.IPv4Network("10.20.0.0/21")
used = [ipaddress.IPv4Network("10.20.0.0/23"), ipaddress.IPv4Network("10.20.2.0/24")]
free_24s = [str(s) for s in vpc.subnets(new_prefix=24) if not any(s.overlaps(u) for u in used)]
print("Available /24 subnets:", free_24s)

# First-Fit Decreasing pod packer
pods = [("ml-train", 4), ("api", 2), ("worker", 2), ("auth", 1)]
nodes = []
for name, cpu in sorted(pods, key=lambda x: -x[1]):
    for node in nodes:
        if node["free"] >= cpu:
            node["free"] -= cpu
            node["pods"].append(name)
            break
    else:
        nodes.append({"free": 4 - cpu, "pods": [name]})
print("Packed nodes:", nodes)`
    },
    {
      id: "py-blank",
      name: "Blank Python 3 Scratchpad",
      code: `import collections, itertools, heapq, datetime, json, re

# Full offline Python 3 stdlib ready!
print("DataOps Studio Python Playground ready.")`
    }
  ],
  famousSites: [
    { name: "DataLemur", focus: "SQL & Data Science Interview Questions (FAANG / Analytics)", url: "https://datalemur.com" },
    { name: "StrataScratch", focus: "Real-world Data Engineering & SQL/Python Company Cases", url: "https://www.stratascratch.com" },
    { name: "LeetCode Database", focus: "SQL Window Functions, Joins & Algorithmic Python", url: "https://leetcode.com/problemset/database/" },
    { name: "PostgreSQL Exercises", focus: "Deep Relational Joins, Aggregates & Recursive CTEs", url: "https://pgexercises.com" },
    { name: "Exercism Python", focus: "Clean Idiomatic Python Mentored Tracks", url: "https://exercism.org/tracks/python" },
    { name: "Mode SQL Tutorial", focus: "Analytical SQL & BI Cohort Patterns", url: "https://mode.com/sql-tutorial/" }
  ]
};
