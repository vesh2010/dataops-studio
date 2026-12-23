module.exports = [
  {
    id: "sql-devops-s-01",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "SRE Incident SQL",
    tags: ["Logs", "WHERE"],
    title: "Filter HTTP 500 Server Errors",
    prompt: "From `http_logs`, return `req_id` and `path` where `status_code = 500`, ordered by `req_id` ASC.",
    schemaSql: `CREATE TABLE http_logs (req_id INT, path TEXT, status_code INT);
INSERT INTO http_logs VALUES (1,'/health',200),(2,'/checkout',500),(3,'/login',401),(4,'/pay',500);`,
    tables: ["http_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: req_id, path\nSELECT\n  \nFROM http_logs;",
    hint: "Filter with `WHERE status_code = 500`.",
    partial: {
      concepts: ["WHERE ="],
      steps: ["Select `req_id, path`.", "Keep only `status_code = 500`.", "Order by `req_id ASC`."],
      scaffold: "SELECT req_id, path\nFROM http_logs\nWHERE status_code = ___\nORDER BY req_id ASC;"
    },
    solution: `SELECT req_id, path\nFROM http_logs\nWHERE status_code = 500\nORDER BY req_id ASC;`,
    explanation: "Isolating 5xx responses is the first query during an API outage."
  },
  {
    id: "sql-devops-s-02",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["Pods", "Comparison"],
    title: "Find High-CPU Pods Above 80%",
    prompt: "From `pod_metrics`, return `pod_name` and `cpu_pct` for pods where `cpu_pct > 80`, ordered by `cpu_pct` DESC.",
    schemaSql: `CREATE TABLE pod_metrics (pod_name TEXT, cpu_pct INT);
INSERT INTO pod_metrics VALUES ('api-1',45),('api-2',92),('worker-1',84),('db-1',60);`,
    tables: ["pod_metrics"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: pod_name, cpu_pct\nSELECT\n  \nFROM pod_metrics;",
    hint: "Use `WHERE cpu_pct > 80` and `ORDER BY cpu_pct DESC`.",
    partial: {
      concepts: ["Threshold Filter", "ORDER BY DESC"],
      steps: ["Select `pod_name, cpu_pct`.", "Filter `cpu_pct > 80`.", "Sort hottest pods first."],
      scaffold: "SELECT pod_name, cpu_pct\nFROM pod_metrics\nWHERE cpu_pct > ___\nORDER BY cpu_pct DESC;"
    },
    solution: `SELECT pod_name, cpu_pct\nFROM pod_metrics\nWHERE cpu_pct > 80\nORDER BY cpu_pct DESC;`,
    explanation: "Quick CPU threshold queries spot saturated Kubernetes pods before throttling kicks in."
  },
  {
    id: "sql-devops-s-03",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Monitoring SQL",
    tags: ["COUNT", "Healthchecks"],
    title: "Count Unhealthy Service Targets",
    prompt: "From `targets`, return `down_count` showing how many targets have `is_up = 0`.",
    schemaSql: `CREATE TABLE targets (target_id INT, service TEXT, is_up INT);
INSERT INTO targets VALUES (1,'auth',1),(2,'billing',0),(3,'search',0),(4,'edge',1);`,
    tables: ["targets"],
    expectedOrderMatters: false,
    starterCode: "-- Return column: down_count\nSELECT\n  \nFROM targets;",
    hint: "Count rows with `WHERE is_up = 0`.",
    partial: {
      concepts: ["COUNT(*)", "WHERE"],
      steps: ["Select `COUNT(*) AS down_count`.", "Filter `is_up = 0`."],
      scaffold: "SELECT COUNT(*) AS down_count\nFROM targets\nWHERE is_up = ___;"
    },
    solution: `SELECT COUNT(*) AS down_count\nFROM targets\nWHERE is_up = 0;`,
    explanation: "Prometheus-style health counts show active service outages immediately."
  },
  {
    id: "sql-devops-s-04",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "APM Traces",
    tags: ["LIMIT", "Latency"],
    title: "Top 3 Slowest API Spans",
    prompt: "From `spans`, return `span_id` and `latency_ms` for the 3 slowest spans (`ORDER BY latency_ms DESC LIMIT 3`).",
    schemaSql: `CREATE TABLE spans (span_id INT, latency_ms INT);
INSERT INTO spans VALUES (10,12),(11,840),(12,410),(13,1200),(14,95);`,
    tables: ["spans"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: span_id, latency_ms\nSELECT\n  \nFROM spans;",
    hint: "Order by `latency_ms DESC` and limit to 3 rows.",
    partial: {
      concepts: ["ORDER BY DESC", "LIMIT"],
      steps: ["Order descending by `latency_ms`.", "Apply `LIMIT 3`."],
      scaffold: "SELECT span_id, latency_ms\nFROM spans\nORDER BY latency_ms DESC\nLIMIT ___;"
    },
    solution: `SELECT span_id, latency_ms\nFROM spans\nORDER BY latency_ms DESC\nLIMIT 3;`,
    explanation: "Grabbing slowest tail traces pinpoints database locks or slow upstreams fast."
  },
  {
    id: "sql-devops-s-05",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Cloud Inventory",
    tags: ["DISTINCT", "Regions"],
    title: "List Distinct Cloud Regions",
    prompt: "From `ec2_hosts`, return unique `region` names sorted alphabetically (`ASC`).",
    schemaSql: `CREATE TABLE ec2_hosts (host_id TEXT, region TEXT);
INSERT INTO ec2_hosts VALUES ('i-1','ap-south-1'),('i-2','us-east-1'),('i-3','ap-south-1'),('i-4','eu-west-1');`,
    tables: ["ec2_hosts"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: region\nSELECT\n  \nFROM ec2_hosts;",
    hint: "Use `SELECT DISTINCT region` with `ORDER BY region ASC`.",
    partial: {
      concepts: ["DISTINCT"],
      steps: ["Use `DISTINCT region`.", "Sort alphabetically."],
      scaffold: "SELECT ___ region\nFROM ec2_hosts\nORDER BY region ASC;"
    },
    solution: `SELECT DISTINCT region\nFROM ec2_hosts\nORDER BY region ASC;`,
    explanation: "Auditing active regions ensures FinOps teams check unused cloud footprints."
  },
  {
    id: "sql-devops-s-06",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "SRE Incident SQL",
    tags: ["IS NULL", "Incidents"],
    title: "Find Open Unresolved Incidents",
    prompt: "From `incidents`, return `inc_id` and `title` where `resolved_at IS NULL`, ordered by `inc_id` ASC.",
    schemaSql: `CREATE TABLE incidents (inc_id INT, title TEXT, resolved_at TEXT);
INSERT INTO incidents VALUES (1,'DNS timeout','2026-03-01'),(2,'Redis OOM',NULL),(3,'Cert expiry',NULL);`,
    tables: ["incidents"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: inc_id, title\nSELECT\n  \nFROM incidents;",
    hint: "Use `WHERE resolved_at IS NULL`.",
    partial: {
      concepts: ["IS NULL"],
      steps: ["Select `inc_id, title`.", "Filter `resolved_at IS NULL`.", "Sort ascending."],
      scaffold: "SELECT inc_id, title\nFROM incidents\nWHERE resolved_at ___\nORDER BY inc_id ASC;"
    },
    solution: `SELECT inc_id, title\nFROM incidents\nWHERE resolved_at IS NULL\nORDER BY inc_id ASC;`,
    explanation: "PagerDuty/incident tables use `NULL` timestamps to represent currently active outages."
  },
  {
    id: "sql-devops-s-07",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["GROUP BY", "COUNT"],
    title: "Count Pods Per Namespace",
    prompt: "From `k8s_pods`, return `namespace` and `pod_count`, ordered by `namespace` ASC.",
    schemaSql: `CREATE TABLE k8s_pods (pod_id INT, namespace TEXT);
INSERT INTO k8s_pods VALUES (1,'default'),(2,'kube-system'),(3,'payments'),(4,'payments');`,
    tables: ["k8s_pods"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: namespace, pod_count\nSELECT\n  \nFROM k8s_pods;",
    hint: "Group by `namespace` with `COUNT(*) AS pod_count`.",
    partial: {
      concepts: ["GROUP BY", "COUNT(*)"],
      steps: ["Select `namespace, COUNT(*) AS pod_count`.", "Group by `namespace` and sort ASC."],
      scaffold: "SELECT namespace, COUNT(*) AS pod_count\nFROM k8s_pods\nGROUP BY ___\nORDER BY namespace ASC;"
    },
    solution: `SELECT namespace, COUNT(*) AS pod_count\nFROM k8s_pods\nGROUP BY namespace\nORDER BY namespace ASC;`,
    explanation: "Namespace counts reveal workload density across multi-tenant clusters."
  },
  {
    id: "sql-devops-s-08",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "FinOps SQL",
    tags: ["SUM", "Costs"],
    title: "Sum Monthly Cloud Spend by Environment",
    prompt: "From `cloud_bills`, return `env` and total `cost_usd` as `total_cost`, ordered by `total_cost` DESC.",
    schemaSql: `CREATE TABLE cloud_bills (svc TEXT, env TEXT, cost_usd REAL);
INSERT INTO cloud_bills VALUES ('db','prod',400),('api','dev',60),('k8s','prod',550),('cache','dev',40);`,
    tables: ["cloud_bills"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: env, total_cost\nSELECT\n  \nFROM cloud_bills;",
    hint: "Use `SUM(cost_usd) AS total_cost` with `GROUP BY env`.",
    partial: {
      concepts: ["GROUP BY", "SUM()"],
      steps: ["Group rows by `env`.", "Sum `cost_usd` into `total_cost`.", "Order largest spend first."],
      scaffold: "SELECT env, ___(cost_usd) AS total_cost\nFROM cloud_bills\nGROUP BY env\nORDER BY total_cost DESC;"
    },
    solution: `SELECT env, SUM(cost_usd) AS total_cost\nFROM cloud_bills\nGROUP BY env\nORDER BY total_cost DESC;`,
    explanation: "Breaking cloud costs down by `env` catches runaway non-prod clusters fast."
  },
  {
    id: "sql-devops-s-09",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Monitoring SQL",
    tags: ["AVG", "Memory"],
    title: "Average Container Memory MB",
    prompt: "From `containers`, calculate average `mem_mb` rounded to 1 decimal place as `avg_mem_mb`.",
    schemaSql: `CREATE TABLE containers (cid INT, mem_mb INT);
INSERT INTO containers VALUES (1,256),(2,512),(3,1024);`,
    tables: ["containers"],
    expectedOrderMatters: false,
    starterCode: "-- Return column: avg_mem_mb\nSELECT\n  \nFROM containers;",
    hint: "Use `ROUND(AVG(mem_mb), 1) AS avg_mem_mb`.",
    partial: {
      concepts: ["AVG()", "ROUND()"],
      steps: ["Compute `AVG(mem_mb)`.", "Round to 1 decimal place."],
      scaffold: "SELECT ROUND(___(mem_mb), 1) AS avg_mem_mb\nFROM containers;"
    },
    solution: `SELECT ROUND(AVG(mem_mb), 1) AS avg_mem_mb\nFROM containers;`,
    explanation: "Memory averages inform right-sizing Kubernetes resource requests."
  },
  {
    id: "sql-devops-s-10",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "CI/CD Metrics",
    tags: ["AND", "Deploys"],
    title: "Failed Production Deployments",
    prompt: "From `deploys`, return `deploy_id` and `service` where `env = 'prod'` AND `status = 'failed'`. Order by `deploy_id` ASC.",
    schemaSql: `CREATE TABLE deploys (deploy_id INT, service TEXT, env TEXT, status TEXT);
INSERT INTO deploys VALUES (1,'api','prod','success'),(2,'auth','prod','failed'),(3,'auth','stage','failed'),(4,'web','prod','failed');`,
    tables: ["deploys"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: deploy_id, service\nSELECT\n  \nFROM deploys;",
    hint: "Combine both filters with `AND`.",
    partial: {
      concepts: ["WHERE ... AND ..."],
      steps: ["Filter `env = 'prod'` AND `status = 'failed'`.", "Sort ASC."],
      scaffold: "SELECT deploy_id, service\nFROM deploys\nWHERE env = 'prod' AND status = ___\nORDER BY deploy_id ASC;"
    },
    solution: `SELECT deploy_id, service\nFROM deploys\nWHERE env = 'prod' AND status = 'failed'\nORDER BY deploy_id ASC;`,
    explanation: "Tracking failed prod releases feeds DORA Change Failure Rate metrics."
  },
  {
    id: "sql-devops-s-11",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Security Audit",
    tags: ["IN", "Ports"],
    title: "Check Exposed Sensitive Firewall Ports",
    prompt: "From `fw_rules`, return `rule_id` and `port` where `port` is in `(22, 3389, 5432)`, ordered by `rule_id` ASC.",
    schemaSql: `CREATE TABLE fw_rules (rule_id INT, port INT);
INSERT INTO fw_rules VALUES (1,443),(2,22),(3,80),(4,5432),(5,3389);`,
    tables: ["fw_rules"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: rule_id, port\nSELECT\n  \nFROM fw_rules;",
    hint: "Use `WHERE port IN (22, 3389, 5432)`.",
    partial: {
      concepts: ["IN List"],
      steps: ["Select `rule_id, port`.", "Filter sensitive ports via `IN (22, 3389, 5432)`."],
      scaffold: "SELECT rule_id, port\nFROM fw_rules\nWHERE port ___ (22, 3389, 5432)\nORDER BY rule_id ASC;"
    },
    solution: `SELECT rule_id, port\nFROM fw_rules\nWHERE port IN (22, 3389, 5432)\nORDER BY rule_id ASC;`,
    explanation: "Automated CSPM audits flag public SSH, RDP, and database ports."
  },
  {
    id: "sql-devops-s-12",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "APM Traces",
    tags: ["BETWEEN", "Status Codes"],
    title: "Find Client Error 4xx Logs",
    prompt: "From `gateway_logs`, return `req_id` and `status` where `status` is between `400` and `499`, ordered by `req_id` ASC.",
    schemaSql: `CREATE TABLE gateway_logs (req_id INT, status INT);
INSERT INTO gateway_logs VALUES (1,200),(2,404),(3,429),(4,502);`,
    tables: ["gateway_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: req_id, status\nSELECT\n  \nFROM gateway_logs;",
    hint: "Use `WHERE status BETWEEN 400 AND 499`.",
    partial: {
      concepts: ["BETWEEN"],
      steps: ["Filter `status BETWEEN 400 AND 499`.", "Sort by `req_id ASC`."],
      scaffold: "SELECT req_id, status\nFROM gateway_logs\nWHERE status ___ 400 AND 499\nORDER BY req_id ASC;"
    },
    solution: `SELECT req_id, status\nFROM gateway_logs\nWHERE status BETWEEN 400 AND 499\nORDER BY req_id ASC;`,
    explanation: "Distinguishing 4xx caller/auth issues from 5xx backend outages prevents false alerts."
  },
  {
    id: "sql-devops-s-13",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["LIKE", "Service Discovery"],
    title: "Services Matching Auth Prefix",
    prompt: "From `svc_registry`, return `svc_name` where `svc_name` starts with `'auth'`, ordered alphabetically (`ASC`).",
    schemaSql: `CREATE TABLE svc_registry (svc_name TEXT);
INSERT INTO svc_registry VALUES ('auth-api'),('orders-api'),('auth-worker'),('billing-cron');`,
    tables: ["svc_registry"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: svc_name\nSELECT\n  \nFROM svc_registry;",
    hint: "Use `WHERE svc_name LIKE 'auth%'`.",
    partial: {
      concepts: ["LIKE Prefix"],
      steps: ["Select `svc_name`.", "Match `LIKE 'auth%'`.", "Order alphabetically."],
      scaffold: "SELECT svc_name\nFROM svc_registry\nWHERE svc_name ___ 'auth%'\nORDER BY svc_name ASC;"
    },
    solution: `SELECT svc_name\nFROM svc_registry\nWHERE svc_name LIKE 'auth%'\nORDER BY svc_name ASC;`,
    explanation: "`LIKE 'auth%'` discovers related microservices during dependency mapping."
  },
  {
    id: "sql-devops-s-14",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Monitoring SQL",
    tags: ["MAX", "MIN"],
    title: "Peak and Minimum Pod Restarts",
    prompt: "From `pod_status`, return `min_restarts` and `max_restarts` across all pods.",
    schemaSql: `CREATE TABLE pod_status (pod TEXT, restarts INT);
INSERT INTO pod_status VALUES ('p1',0),('p2',3),('p3',14),('p4',1);`,
    tables: ["pod_status"],
    expectedOrderMatters: false,
    starterCode: "-- Return columns: min_restarts, max_restarts\nSELECT\n  \nFROM pod_status;",
    hint: "Use `MIN(restarts)` and `MAX(restarts)`.",
    partial: {
      concepts: ["MIN()", "MAX()"],
      steps: ["Compute `MIN(restarts) AS min_restarts`.", "Compute `MAX(restarts) AS max_restarts`."],
      scaffold: "SELECT MIN(restarts) AS min_restarts, ___(restarts) AS max_restarts\nFROM pod_status;"
    },
    solution: `SELECT MIN(restarts) AS min_restarts, MAX(restarts) AS max_restarts\nFROM pod_status;`,
    explanation: "High max restarts indicate CrashLoopBackOff issues on at least one pod."
  },
  {
    id: "sql-devops-s-15",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Storage Ops",
    tags: ["Arithmetic", "ROUND"],
    title: "Calculate Disk Usage Percentage",
    prompt: "From `volumes`, return `vol_id` and `used_pct` computed as `ROUND(used_gb * 100.0 / total_gb, 1)`. Order by `vol_id` ASC.",
    schemaSql: `CREATE TABLE volumes (vol_id TEXT, used_gb INT, total_gb INT);
INSERT INTO volumes VALUES ('vol-a',45,100),('vol-b',90,120);`,
    tables: ["volumes"],
    expectedOrderMatters: true,
    starterCode: "-- Multiply by 100.0 to avoid integer division!\nSELECT\n  \nFROM volumes;",
    hint: "Multiply by `100.0` (not `100`) before dividing integers in SQLite.",
    partial: {
      concepts: ["Float Division", "ROUND()"],
      steps: ["Compute `used_gb * 100.0 / total_gb`.", "Round to 1 decimal and order ASC."],
      scaffold: "SELECT vol_id, ROUND(used_gb * ___ / total_gb, 1) AS used_pct\nFROM volumes\nORDER BY vol_id ASC;"
    },
    solution: `SELECT vol_id, ROUND(used_gb * 100.0 / total_gb, 1) AS used_pct\nFROM volumes\nORDER BY vol_id ASC;`,
    explanation: "Integer division truncates `45 / 100` to `0`; multiplying by `100.0` ensures float precision."
  },
  {
    id: "sql-devops-s-16",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["INNER JOIN", "Nodes"],
    title: "List Pods With Node Instance Type",
    prompt: "Join `pods_tbl` (`p`) with `nodes_tbl` (`n`) on `p.node_id = n.node_id`. Return `p.pod_name` and `n.instance_type`, ordered by `p.pod_name` ASC.",
    schemaSql: `CREATE TABLE nodes_tbl (node_id TEXT, instance_type TEXT);
CREATE TABLE pods_tbl (pod_name TEXT, node_id TEXT);
INSERT INTO nodes_tbl VALUES ('n1','m6i.large'),('n2','c6i.xlarge');
INSERT INTO pods_tbl VALUES ('api-a','n1'),('ml-b','n2');`,
    tables: ["nodes_tbl", "pods_tbl"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: pod_name, instance_type\nSELECT\n  \nFROM pods_tbl p;",
    hint: "Use `JOIN nodes_tbl n ON p.node_id = n.node_id`.",
    partial: {
      concepts: ["JOIN"],
      steps: ["Join `pods_tbl p` to `nodes_tbl n` on `node_id`.", "Return `p.pod_name, n.instance_type`."],
      scaffold: "SELECT p.pod_name, n.instance_type\nFROM pods_tbl p\nJOIN nodes_tbl n ON p.node_id = ___\nORDER BY p.pod_name ASC;"
    },
    solution: `SELECT p.pod_name, n.instance_type\nFROM pods_tbl p\nJOIN nodes_tbl n ON p.node_id = n.node_id\nORDER BY p.pod_name ASC;`,
    explanation: "Mapping pods to underlying EC2/VM instance types reveals scheduling mismatches."
  },
  {
    id: "sql-devops-s-17",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "SRE Incident SQL",
    tags: ["CASE WHEN", "Severity"],
    title: "Classify HTTP Latency Health",
    prompt: "From `api_times`, return `endpoint` and `health`: `'Slow'` if `ms >= 500` else `'OK'`. Order by `endpoint` ASC.",
    schemaSql: `CREATE TABLE api_times (endpoint TEXT, ms INT);
INSERT INTO api_times VALUES ('/health',12),('/report',780),('/users',95);`,
    tables: ["api_times"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: endpoint, health\nSELECT\n  \nFROM api_times;",
    hint: "Use `CASE WHEN ms >= 500 THEN 'Slow' ELSE 'OK' END AS health`.",
    partial: {
      concepts: ["CASE WHEN"],
      steps: ["Label `ms >= 500` as `'Slow'`, else `'OK'`.", "Order by `endpoint ASC`."],
      scaffold: "SELECT endpoint,\n  CASE WHEN ms >= ___ THEN 'Slow' ELSE 'OK' END AS health\nFROM api_times\nORDER BY endpoint ASC;"
    },
    solution: `SELECT endpoint,\n  CASE WHEN ms >= 500 THEN 'Slow' ELSE 'OK' END AS health\nFROM api_times\nORDER BY endpoint ASC;`,
    explanation: "Inline SLO threshold labels make incident summary tables scannable."
  },
  {
    id: "sql-devops-s-18",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Monitoring SQL",
    tags: ["HAVING", "Alerts"],
    title: "Services Firing More Than 2 Alerts",
    prompt: "From `alerts`, return `service` and `alert_cnt` for services having `COUNT(*) > 2`. Order by `alert_cnt` DESC.",
    schemaSql: `CREATE TABLE alerts (alert_id INT, service TEXT);
INSERT INTO alerts VALUES (1,'redis'),(2,'redis'),(3,'redis'),(4,'kafka'),(5,'auth'),(6,'auth');`,
    tables: ["alerts"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service, alert_cnt\nSELECT\n  \nFROM alerts;",
    hint: "Group by `service` and add `HAVING COUNT(*) > 2`.",
    partial: {
      concepts: ["GROUP BY", "HAVING"],
      steps: ["Count alerts per service.", "Filter groups with `HAVING COUNT(*) > 2`."],
      scaffold: "SELECT service, COUNT(*) AS alert_cnt\nFROM alerts\nGROUP BY service\nHAVING COUNT(*) > ___\nORDER BY alert_cnt DESC;"
    },
    solution: `SELECT service, COUNT(*) AS alert_cnt\nFROM alerts\nGROUP BY service\nHAVING COUNT(*) > 2\nORDER BY alert_cnt DESC;`,
    explanation: "Identifying noisy services prevents on-call alert fatigue."
  },
  {
    id: "sql-devops-s-19",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Cloud Inventory",
    tags: ["!= / <>", "Cleanup"],
    title: "Find Non-Production Running Instances",
    prompt: "From `vms`, return `vm_id` and `env` where `env <> 'prod'` AND `state = 'running'`. Order by `vm_id` ASC.",
    schemaSql: `CREATE TABLE vms (vm_id TEXT, env TEXT, state TEXT);
INSERT INTO vms VALUES ('vm-1','prod','running'),('vm-2','dev','running'),('vm-3','dev','stopped'),('vm-4','qa','running');`,
    tables: ["vms"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: vm_id, env\nSELECT\n  \nFROM vms;",
    hint: "Filter `WHERE env <> 'prod' AND state = 'running'`.",
    partial: {
      concepts: ["<> AND ="],
      steps: ["Exclude `'prod'`.", "Keep only `'running'` VMs."],
      scaffold: "SELECT vm_id, env\nFROM vms\nWHERE env <> 'prod' AND state = ___\nORDER BY vm_id ASC;"
    },
    solution: `SELECT vm_id, env\nFROM vms\nWHERE env <> 'prod' AND state = 'running'\nORDER BY vm_id ASC;`,
    explanation: "Nightly scripts query running non-prod VMs to auto-stop idle dev instances."
  },
  {
    id: "sql-devops-s-20",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Security Audit",
    tags: ["COALESCE", "Ownership"],
    title: "Default Unassigned Bucket Owner",
    prompt: "From `s3_buckets`, return `bucket` and `owner_team` using `'unassigned'` when `owner` is `NULL`. Order by `bucket` ASC.",
    schemaSql: `CREATE TABLE s3_buckets (bucket TEXT, owner TEXT);
INSERT INTO s3_buckets VALUES ('logs-raw','platform'),('tmp-exports',NULL),('ml-weights','ai');`,
    tables: ["s3_buckets"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: bucket, owner_team\nSELECT\n  \nFROM s3_buckets;",
    hint: "Use `COALESCE(owner, 'unassigned') AS owner_team`.",
    partial: {
      concepts: ["COALESCE()"],
      steps: ["Fallback missing `owner` to `'unassigned'`.", "Sort by `bucket ASC`."],
      scaffold: "SELECT bucket, ___(owner, 'unassigned') AS owner_team\nFROM s3_buckets\nORDER BY bucket ASC;"
    },
    solution: `SELECT bucket, COALESCE(owner, 'unassigned') AS owner_team\nFROM s3_buckets\nORDER BY bucket ASC;`,
    explanation: "Tagging and ownership audits flag untagged cloud storage buckets."
  },
  {
    id: "sql-devops-s-21",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "CI/CD Metrics",
    tags: ["ORDER BY", "Recent"],
    title: "Latest 2 Successful Builds",
    prompt: "From `ci_builds`, return `build_id` and `finished_at` for rows with `result = 'pass'`, ordered newest first (`finished_at DESC LIMIT 2`).",
    schemaSql: `CREATE TABLE ci_builds (build_id INT, result TEXT, finished_at TEXT);
INSERT INTO ci_builds VALUES (1,'pass','2026-04-01T08:00'),(2,'fail','2026-04-01T09:00'),(3,'pass','2026-04-01T10:00'),(4,'pass','2026-04-01T11:00');`,
    tables: ["ci_builds"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: build_id, finished_at\nSELECT\n  \nFROM ci_builds;",
    hint: "Filter `result = 'pass'`, sort `finished_at DESC`, and apply `LIMIT 2`.",
    partial: {
      concepts: ["WHERE", "ORDER BY DESC", "LIMIT"],
      steps: ["Keep `'pass'` builds.", "Sort newest first.", "Limit to 2."],
      scaffold: "SELECT build_id, finished_at\nFROM ci_builds\nWHERE result = 'pass'\nORDER BY finished_at DESC\nLIMIT ___;"
    },
    solution: `SELECT build_id, finished_at\nFROM ci_builds\nWHERE result = 'pass'\nORDER BY finished_at DESC\nLIMIT 2;`,
    explanation: "Rollbacks immediately look up the most recent passing artifact timestamps."
  },
  {
    id: "sql-devops-s-22",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Containers",
    tags: ["String Trim/Upper"],
    title: "Normalize Environment Labels",
    prompt: "From `svc_tags`, return `svc_id` and uppercased `env_code` via `UPPER(TRIM(env))`. Order by `svc_id` ASC.",
    schemaSql: `CREATE TABLE svc_tags (svc_id INT, env TEXT);
INSERT INTO svc_tags VALUES (1,' prod '),(2,'stage'),(3,' Dev');`,
    tables: ["svc_tags"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: svc_id, env_code\nSELECT\n  \nFROM svc_tags;",
    hint: "Wrap `TRIM(env)` inside `UPPER(...)`.",
    partial: {
      concepts: ["UPPER()", "TRIM()"],
      steps: ["Trim whitespace around `env`.", "Convert to uppercase."],
      scaffold: "SELECT svc_id, UPPER(___(env)) AS env_code\nFROM svc_tags\nORDER BY svc_id ASC;"
    },
    solution: `SELECT svc_id, UPPER(TRIM(env)) AS env_code\nFROM svc_tags\nORDER BY svc_id ASC;`,
    explanation: "Consistent tag casing keeps FinOps chargeback reports accurate."
  },
  {
    id: "sql-devops-s-23",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["WHERE", "Comparison"],
    title: "Namespaces Close to Quota Limit",
    prompt: "From `ns_quota`, return `ns` where `used_pods >= max_pods - 2`, ordered by `ns` ASC.",
    schemaSql: `CREATE TABLE ns_quota (ns TEXT, used_pods INT, max_pods INT);
INSERT INTO ns_quota VALUES ('api',18,20),('batch',5,20),('ml',10,10);`,
    tables: ["ns_quota"],
    expectedOrderMatters: true,
    starterCode: "-- Return column: ns\nSELECT\n  \nFROM ns_quota;",
    hint: "Compare column expressions directly: `WHERE used_pods >= max_pods - 2`.",
    partial: {
      concepts: ["Column Comparison"],
      steps: ["Select `ns`.", "Filter `used_pods >= max_pods - 2`."],
      scaffold: "SELECT ns\nFROM ns_quota\nWHERE used_pods >= max_pods - ___\nORDER BY ns ASC;"
    },
    solution: `SELECT ns\nFROM ns_quota\nWHERE used_pods >= max_pods - 2\nORDER BY ns ASC;`,
    explanation: "Alerting right before quota exhaustion stops failed HorizontalPodAutoscaler scale-ups."
  },
  {
    id: "sql-devops-s-24",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Logs",
    tags: ["GROUP BY", "SUM"],
    title: "Total Egress GB Per Load Balancer",
    prompt: "From `lb_traffic`, return `lb_name` and total `egress_gb` as `total_gb`, ordered by `lb_name` ASC.",
    schemaSql: `CREATE TABLE lb_traffic (lb_name TEXT, egress_gb REAL);
INSERT INTO lb_traffic VALUES ('alb-main',120.5),('alb-admin',10.0),('alb-main',80.0);`,
    tables: ["lb_traffic"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: lb_name, total_gb\nSELECT\n  \nFROM lb_traffic;",
    hint: "Group by `lb_name` with `SUM(egress_gb) AS total_gb`.",
    partial: {
      concepts: ["GROUP BY", "SUM()"],
      steps: ["Group by `lb_name`.", "Sum `egress_gb` into `total_gb`."],
      scaffold: "SELECT lb_name, ___(egress_gb) AS total_gb\nFROM lb_traffic\nGROUP BY lb_name\nORDER BY lb_name ASC;"
    },
    solution: `SELECT lb_name, SUM(egress_gb) AS total_gb\nFROM lb_traffic\nGROUP BY lb_name\nORDER BY lb_name ASC;`,
    explanation: "Cloud NAT and ALB egress aggregation finds unexpected cross-AZ transfer costs."
  },
  {
    id: "sql-devops-s-25",
    lang: "sql",
    track: "devops",
    diff: "starter",
    style: "Certificates",
    tags: ["ORDER BY", "Filtering"],
    title: "TLS Certificates Expiring Within 14 Days",
    prompt: "From `certs`, return `domain` and `days_left` where `days_left <= 14`, ordered by `days_left` ASC.",
    schemaSql: `CREATE TABLE certs (domain TEXT, days_left INT);
INSERT INTO certs VALUES ('api.co',45),('auth.co',3),('cdn.co',14),('docs.co',90);`,
    tables: ["certs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: domain, days_left\nSELECT\n  \nFROM certs;",
    hint: "Filter `WHERE days_left <= 14` and sort urgent certs (`days_left ASC`) first.",
    partial: {
      concepts: ["<= Comparison", "ORDER BY ASC"],
      steps: ["Filter `days_left <= 14`.", "Order smallest `days_left` first."],
      scaffold: "SELECT domain, days_left\nFROM certs\nWHERE days_left <= ___\nORDER BY days_left ASC;"
    },
    solution: `SELECT domain, days_left\nFROM certs\nWHERE days_left <= 14\nORDER BY days_left ASC;`,
    explanation: "Checking upcoming certificate renewals prevents avoidable HTTPS outages."
  }
];
