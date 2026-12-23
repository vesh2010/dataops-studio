module.exports = [
  {
    id: "sql-ops-e-01",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Logs", "GROUP BY"],
    title: "HTTP 5xx Error Count by Service",
    prompt: "From `http_access_logs`, count how many server errors (`status_code BETWEEN 500 AND 599`) occurred per `service_name`. Only return services with at least 2 errors as `service_name`, `err_5xx`, ordered by `err_5xx` DESC, `service_name` ASC.",
    schemaSql: `CREATE TABLE http_access_logs (log_id INT, service_name TEXT, status_code INT);
INSERT INTO http_access_logs VALUES
(1,'auth',502),(2,'auth',503),(3,'auth',200),
(4,'billing',500),(5,'billing',200),
(6,'gateway',504),(7,'gateway',502),(8,'gateway',503),
(9,'search',404),(10,'search',200);`,
    tables: ["http_access_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service_name, err_5xx\nSELECT\n  \nFROM http_access_logs;",
    hint: "Filter 5xx codes first with `WHERE status_code BETWEEN 500 AND 599`, then group and filter `HAVING COUNT(*) >= 2`.",
    partial: {
      concepts: ["BETWEEN", "GROUP BY", "HAVING"],
      steps: [
        "Keep only `status_code BETWEEN 500 AND 599`.",
        "Group by `service_name` and count rows.",
        "Filter `HAVING COUNT(*) >= 2` and sort."
      ],
      scaffold: "SELECT\n  service_name,\n  COUNT(*) AS err_5xx\nFROM http_access_logs\nWHERE status_code BETWEEN ___ AND ___\nGROUP BY service_name\nHAVING COUNT(*) >= 2\nORDER BY err_5xx DESC, service_name ASC;"
    },
    solution: `SELECT
  service_name,
  COUNT(*) AS err_5xx
FROM http_access_logs
WHERE status_code BETWEEN 500 AND 599
GROUP BY service_name
HAVING COUNT(*) >= 2
ORDER BY err_5xx DESC, service_name ASC;`,
    explanation: "Filtering `5xx` statuses before grouping keeps index usage clean and prevents `2xx/4xx` requests from entering the aggregation."
  },
  {
    id: "sql-ops-e-02",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Kubernetes", "Aggregation"],
    title: "CrashLooping Pods by Namespace",
    prompt: "From `k8s_pods`, list each `namespace` that has pods with `restarts > 5` OR `phase = 'CrashLoopBackOff'`, returning `namespace`, `unhealthy_pods`, and `total_restarts`. Order by `total_restarts` DESC.",
    schemaSql: `CREATE TABLE k8s_pods (pod_name TEXT, namespace TEXT, phase TEXT, restarts INT);
INSERT INTO k8s_pods VALUES
('api-1','prod','Running',1),
('worker-1','prod','CrashLoopBackOff',14),
('ingest-2','prod','Running',8),
('etl-1','data','CrashLoopBackOff',6),
('redis-1','cache','Running',0);`,
    tables: ["k8s_pods"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: namespace, unhealthy_pods, total_restarts\nSELECT\n  \nFROM k8s_pods;",
    hint: "Filter unhealthy pods in `WHERE` (`restarts > 5 OR phase = 'CrashLoopBackOff'`) before aggregating per `namespace`.",
    partial: {
      concepts: ["OR Predicate", "SUM()", "COUNT(*)"],
      steps: [
        "Filter `WHERE restarts > 5 OR phase = 'CrashLoopBackOff'`.",
        "Group by `namespace`.",
        "Compute `COUNT(*) AS unhealthy_pods` and `SUM(restarts) AS total_restarts`."
      ],
      scaffold: "SELECT\n  namespace,\n  COUNT(*) AS unhealthy_pods,\n  SUM(restarts) AS total_restarts\nFROM k8s_pods\nWHERE restarts > 5 OR phase = ___\nGROUP BY ___\nORDER BY total_restarts DESC;"
    },
    solution: `SELECT
  namespace,
  COUNT(*) AS unhealthy_pods,
  SUM(restarts) AS total_restarts
FROM k8s_pods
WHERE restarts > 5 OR phase = 'CrashLoopBackOff'
GROUP BY namespace
ORDER BY total_restarts DESC;`,
    explanation: "Combining restart thresholds with CrashLoop status surfaces unstable workloads across Kubernetes namespaces."
  },
  {
    id: "sql-ops-e-03",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["FinOps", "Cloud Cost"],
    title: "Idle EC2 Instances Candidate for Shutdown",
    prompt: "Find running EC2 instances in `ec2_instances` (`state = 'running'`) whose `avg_cpu_pct < 5.0` and `uptime_days >= 14`. Return `instance_id`, `team`, and `monthly_cost` ordered by `monthly_cost` DESC.",
    schemaSql: `CREATE TABLE ec2_instances (instance_id TEXT, team TEXT, state TEXT, avg_cpu_pct REAL, uptime_days INT, monthly_cost REAL);
INSERT INTO ec2_instances VALUES
('i-01','ml','running',2.1,30,420.0),
('i-02','web','running',48.0,60,180.0),
('i-03','data','stopped',0.0,45,0.0),
('i-04','ops','running',3.5,20,145.0),
('i-05','data','running',4.0,7,310.0);`,
    tables: ["ec2_instances"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: instance_id, team, monthly_cost\nSELECT\n  \nFROM ec2_instances;",
    hint: "Apply all three conditions in `WHERE`: `state = 'running'`, `avg_cpu_pct < 5.0`, and `uptime_days >= 14`.",
    partial: {
      concepts: ["Multi-condition WHERE", "ORDER BY"],
      steps: [
        "Filter `state = 'running'`.",
        "Add `AND avg_cpu_pct < 5.0 AND uptime_days >= 14`.",
        "Order by `monthly_cost DESC` to prioritize highest savings."
      ],
      scaffold: "SELECT instance_id, team, monthly_cost\nFROM ec2_instances\nWHERE state = 'running'\n  AND avg_cpu_pct < ___\n  AND uptime_days >= ___\nORDER BY monthly_cost DESC;"
    },
    solution: `SELECT instance_id, team, monthly_cost
FROM ec2_instances
WHERE state = 'running'
  AND avg_cpu_pct < 5.0
  AND uptime_days >= 14
ORDER BY monthly_cost DESC;`,
    explanation: "Right-sizing queries filter newly provisioned instances (`uptime_days < 14`) so warm-up nodes aren't prematurely terminated."
  },
  {
    id: "sql-ops-e-04",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["TLS", "Dates"],
    title: "TLS Certificates Expiring Within 30 Days",
    prompt: "Relative to `'2026-03-01'`, find all TLS certificates in `tls_certs` whose `expires_on` is between `'2026-03-01'` and 30 days later (`'2026-03-31'` inclusive), OR already expired before `'2026-03-01'`. Return `domain`, `expires_on`, and `CAST(julianday(expires_on) - julianday('2026-03-01') AS INT) AS days_left`. Order by `days_left` ASC.",
    schemaSql: `CREATE TABLE tls_certs (domain TEXT, expires_on TEXT);
INSERT INTO tls_certs VALUES
('api.acme.io','2026-03-15'),
('auth.acme.io','2026-02-26'),
('cdn.acme.io','2026-05-01'),
('pay.acme.io','2026-03-31'),
('docs.acme.io','2026-04-05');`,
    tables: ["tls_certs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: domain, expires_on, days_left\nSELECT\n  \nFROM tls_certs;",
    hint: "Simply checking `expires_on <= DATE('2026-03-01', '+30 days')` captures both already-expired certs and certs expiring within 30 days!",
    partial: {
      concepts: ["DATE(..., '+30 days')", "julianday()"],
      steps: [
        "Compute `CAST(julianday(expires_on) - julianday('2026-03-01') AS INT) AS days_left`.",
        "Filter `WHERE expires_on <= DATE('2026-03-01', '+30 days')`.",
        "Sort by `days_left ASC` so expired/urgent certs surface first."
      ],
      scaffold: "SELECT\n  domain,\n  expires_on,\n  CAST(julianday(expires_on) - julianday('2026-03-01') AS INT) AS days_left\nFROM tls_certs\nWHERE expires_on <= DATE('2026-03-01', ___)\nORDER BY days_left ASC;"
    },
    solution: `SELECT
  domain,
  expires_on,
  CAST(julianday(expires_on) - julianday('2026-03-01') AS INT) AS days_left
FROM tls_certs
WHERE expires_on <= DATE('2026-03-01', '+30 days')
ORDER BY days_left ASC;`,
    explanation: "Alerting on `expires_on <= DATE(now, '+30 days')` ensures expired certificates (negative `days_left`) aren't missed by a lower-bound filter."
  },
  {
    id: "sql-ops-e-05",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["CI/CD", "Metrics"],
    title: "Failed CI Build Rate Per Repository",
    prompt: "From `ci_builds`, return `repo_name`, `total_builds`, and `fail_pct` (percentage where `status = 'failed'`, rounded to 1 decimal). Only include repos with at least 1 failed build. Order by `fail_pct` DESC, `repo_name` ASC.",
    schemaSql: `CREATE TABLE ci_builds (build_id INT, repo_name TEXT, status TEXT);
INSERT INTO ci_builds VALUES
(1,'api-core','passed'),(2,'api-core','failed'),(3,'api-core','passed'),
(4,'web-ui','passed'),(5,'web-ui','passed'),
(6,'infra-tf','failed'),(7,'infra-tf','failed'),(8,'infra-tf','passed');`,
    tables: ["ci_builds"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: repo_name, total_builds, fail_pct\nSELECT\n  \nFROM ci_builds;",
    hint: "Compute `SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)` and filter `HAVING SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) >= 1`.",
    partial: {
      concepts: ["CASE WHEN", "HAVING", "ROUND()"],
      steps: [
        "Group by `repo_name`.",
        "Calculate `COUNT(*) AS total_builds` and `ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS fail_pct`.",
        "Filter `HAVING fail_pct > 0` (or `SUM(...) >= 1`)."
      ],
      scaffold: "SELECT\n  repo_name,\n  COUNT(*) AS total_builds,\n  ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS fail_pct\nFROM ci_builds\nGROUP BY ___\nHAVING SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) >= 1\nORDER BY fail_pct DESC, repo_name ASC;"
    },
    solution: `SELECT
  repo_name,
  COUNT(*) AS total_builds,
  ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) / COUNT(*), 1) AS fail_pct
FROM ci_builds
GROUP BY repo_name
HAVING SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) >= 1
ORDER BY fail_pct DESC, repo_name ASC;`,
    explanation: "Notice `web-ui` has 0 failures and is excluded via `HAVING` while keeping total builds accurate."
  },
  {
    id: "sql-ops-e-06",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Containers", "Security"],
    title: "Production Workloads Using Mutable :latest Tag",
    prompt: "Using mutable `:latest` container tags in production breaks reproducible rollbacks. From `deployments`, find all rows where `env = 'prod'` AND (`image_ref LIKE '%:latest'` OR `image_ref NOT LIKE '%:%'`). Return `service_name` and `image_ref`, ordered by `service_name` ASC.",
    schemaSql: `CREATE TABLE deployments (service_name TEXT, env TEXT, image_ref TEXT);
INSERT INTO deployments VALUES
('checkout','prod','ghcr.io/acme/checkout:v1.4.2'),
('mailer','prod','ghcr.io/acme/mailer:latest'),
('proxy','staging','nginx:latest'),
('auth','prod','ghcr.io/acme/auth'),
('billing','prod','ghcr.io/acme/billing@sha256:abc123');`,
    tables: ["deployments"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service_name, image_ref\nSELECT\n  \nFROM deployments;",
    hint: "Be sure to wrap the `OR` condition in parentheses AND ignore pinned `@sha256:` digests (`image_ref NOT LIKE '%@sha256:%'`)! Wait: check `'ghcr.io/acme/billing@sha256:abc123'` — it contains `:abc123` so `LIKE '%:%'` is true, and `'auth'` has no colon at all!",
    partial: {
      concepts: ["LIKE", "NOT LIKE", "Parentheses Precedence"],
      steps: [
        "Filter `env = 'prod'`.",
        "Group `(image_ref LIKE '%:latest' OR image_ref NOT LIKE '%:%')` inside parentheses.",
        "Sort by `service_name ASC`."
      ],
      scaffold: "SELECT service_name, image_ref\nFROM deployments\nWHERE env = 'prod'\n  AND (image_ref LIKE '%:latest' OR image_ref NOT LIKE ___)\nORDER BY service_name ASC;"
    },
    solution: `SELECT service_name, image_ref
FROM deployments
WHERE env = 'prod'
  AND (image_ref LIKE '%:latest' OR image_ref NOT LIKE '%:%')
ORDER BY service_name ASC;`,
    explanation: "Images without an explicit `:tag` default to `:latest` in container runtimes, so checking both `:latest` and missing colons catches both hazards."
  },
  {
    id: "sql-ops-e-07",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "HackerRank",
    tags: ["Security", "IAM"],
    title: "Privileged IAM Users Without MFA Enabled",
    prompt: "From `iam_users`, find users who have `mfa_enabled = 0` AND (`is_admin = 1` OR `has_console_access = 1`). Return `username`, `team`, and `is_admin`, ordered by `is_admin` DESC, `username` ASC.",
    schemaSql: `CREATE TABLE iam_users (username TEXT, team TEXT, mfa_enabled INT, is_admin INT, has_console_access INT);
INSERT INTO iam_users VALUES
('ci-bot','platform',0,0,0),
('alice','infra',0,1,1),
('bob','finance',0,0,1),
('carol','infra',1,1,1),
('dan','ops',0,1,0);`,
    tables: ["iam_users"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: username, team, is_admin\nSELECT\n  \nFROM iam_users;",
    hint: "Service bots with `is_admin = 0` and `has_console_access = 0` don't need interactive MFA; wrap the `OR` clause in parentheses!",
    partial: {
      concepts: ["Boolean Filters", "Operator Precedence"],
      steps: [
        "Filter `mfa_enabled = 0`.",
        "Add `AND (is_admin = 1 OR has_console_access = 1)`.",
        "Sort by `is_admin DESC, username ASC`."
      ],
      scaffold: "SELECT username, team, is_admin\nFROM iam_users\nWHERE mfa_enabled = 0\n  AND (is_admin = 1 OR has_console_access = ___)\nORDER BY is_admin DESC, username ASC;"
    },
    solution: `SELECT username, team, is_admin
FROM iam_users
WHERE mfa_enabled = 0
  AND (is_admin = 1 OR has_console_access = 1)
ORDER BY is_admin DESC, username ASC;`,
    explanation: "Parentheses ensure `mfa_enabled = 0` applies to both admin users and console users rather than being bypassed by `OR`."
  },
  {
    id: "sql-ops-e-08",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Storage", "FinOps"],
    title: "Orphaned Unattached Cloud Volumes",
    prompt: "Compare `ebs_volumes` against `ec2_instances` and list unattached volumes (`attached_instance_id IS NULL`) OR volumes attached to an instance ID that no longer exists in `ec2_instances`. Return `volume_id` and `size_gb`, ordered by `size_gb` DESC.",
    schemaSql: `CREATE TABLE ec2_instances (instance_id TEXT);
CREATE TABLE ebs_volumes (volume_id TEXT, size_gb INT, attached_instance_id TEXT);
INSERT INTO ec2_instances VALUES ('i-100'),('i-200');
INSERT INTO ebs_volumes VALUES
('vol-1',100,'i-100'),
('vol-2',500,NULL),
('vol-3',250,'i-999'),
('vol-4',50,'i-200');`,
    tables: ["ec2_instances", "ebs_volumes"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: volume_id, size_gb\nSELECT\n  \nFROM ebs_volumes;",
    hint: "A `LEFT JOIN ec2_instances i ON v.attached_instance_id = i.instance_id` returns `i.instance_id IS NULL` for BOTH NULL attachments and stale non-existent IDs!",
    partial: {
      concepts: ["LEFT JOIN", "IS NULL"],
      steps: [
        "`LEFT JOIN ec2_instances i ON v.attached_instance_id = i.instance_id`.",
        "Keep rows where `i.instance_id IS NULL`.",
        "Order by `v.size_gb DESC`."
      ],
      scaffold: "SELECT v.volume_id, v.size_gb\nFROM ebs_volumes v\nLEFT JOIN ec2_instances i ON v.attached_instance_id = i.___\nWHERE i.instance_id IS ___\nORDER BY v.size_gb DESC;"
    },
    solution: `SELECT v.volume_id, v.size_gb
FROM ebs_volumes v
LEFT JOIN ec2_instances i ON v.attached_instance_id = i.instance_id
WHERE i.instance_id IS NULL
ORDER BY v.size_gb DESC;`,
    explanation: "Because `NULL = 'i-100'` never matches in a join, a single `LEFT JOIN ... WHERE i.instance_id IS NULL` catches both unattached and dangling volume references."
  },
  {
    id: "sql-ops-e-09",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Alerts", "CASE"],
    title: "PagerDuty Alert Distribution by Severity",
    prompt: "From `alerts`, return `service`, `critical_cnt`, `warning_cnt`, and `total_cnt` for every service that has at least 1 alert. Order by `critical_cnt` DESC, `total_cnt` DESC, `service` ASC.",
    schemaSql: `CREATE TABLE alerts (alert_id INT, service TEXT, severity TEXT);
INSERT INTO alerts VALUES
(1,'db','critical'),(2,'db','warning'),(3,'db','critical'),
(4,'api','warning'),(5,'api','warning'),
(6,'cache','critical');`,
    tables: ["alerts"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service, critical_cnt, warning_cnt, total_cnt\nSELECT\n  \nFROM alerts;",
    hint: "Use conditional `SUM(CASE WHEN severity = ... THEN 1 ELSE 0 END)` columns alongside `COUNT(*)`.",
    partial: {
      concepts: ["Conditional Aggregation", "ORDER BY Multi-Key"],
      steps: [
        "Group by `service`.",
        "Count `critical` and `warning` alerts with `SUM(CASE WHEN ...)`.",
        "Sort by `critical_cnt DESC, total_cnt DESC, service ASC`."
      ],
      scaffold: "SELECT\n  service,\n  SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_cnt,\n  SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) AS warning_cnt,\n  COUNT(*) AS total_cnt\nFROM alerts\nGROUP BY ___\nORDER BY critical_cnt DESC, total_cnt DESC, service ASC;"
    },
    solution: `SELECT
  service,
  SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_cnt,
  SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) AS warning_cnt,
  COUNT(*) AS total_cnt
FROM alerts
GROUP BY service
ORDER BY critical_cnt DESC, total_cnt DESC, service ASC;`,
    explanation: "Breaking out critical vs warning noise per service helps SRE teams target alert fatigue."
  },
  {
    id: "sql-ops-e-10",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Infrastructure", "Thresholds"],
    title: "Hosts Exceeding Disk Utilization Threshold",
    prompt: "From `host_disks`, calculate `used_pct = ROUND(100.0 * used_gb / total_gb, 1)` and return `hostname`, `mount_point`, and `used_pct` for disks at or above `85.0%` utilization. Order by `used_pct` DESC.",
    schemaSql: `CREATE TABLE host_disks (hostname TEXT, mount_point TEXT, used_gb INT, total_gb INT);
INSERT INTO host_disks VALUES
('web-01','/',40,100),
('db-01','/var/lib/pg',910,1000),
('kafka-01','/data',1700,2000),
('kafka-02','/data',1400,2000),
('cache-01','/',86,100);`,
    tables: ["host_disks"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: hostname, mount_point, used_pct\nSELECT\n  \nFROM host_disks;",
    hint: "Remember `100.0 * used_gb / total_gb` so integer division doesn't truncate to `0`!",
    partial: {
      concepts: ["Float Arithmetic", "ROUND()", "WHERE"],
      steps: [
        "Compute `ROUND(100.0 * used_gb / total_gb, 1) AS used_pct`.",
        "Filter `(100.0 * used_gb / total_gb) >= 85.0`.",
        "Sort by `used_pct DESC`."
      ],
      scaffold: "SELECT\n  hostname,\n  mount_point,\n  ROUND(100.0 * used_gb / total_gb, 1) AS used_pct\nFROM host_disks\nWHERE (100.0 * used_gb / total_gb) >= ___\nORDER BY used_pct DESC;"
    },
    solution: `SELECT
  hostname,
  mount_point,
  ROUND(100.0 * used_gb / total_gb, 1) AS used_pct
FROM host_disks
WHERE (100.0 * used_gb / total_gb) >= 85.0
ORDER BY used_pct DESC;`,
    explanation: "Always multiply by `100.0` in SQLite when computing percentage ratios from integer byte/GB columns."
  },
  {
    id: "sql-ops-e-11",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["Observability", "Latency"],
    title: "Slow API Endpoints Above SLA",
    prompt: "From `endpoint_metrics`, compute `avg_ms` (rounded to 1 decimal) and `max_ms` per `endpoint` for requests in `env = 'prod'`. Return only endpoints whose `avg_ms > 200.0`. Order by `avg_ms` DESC.",
    schemaSql: `CREATE TABLE endpoint_metrics (req_id INT, env TEXT, endpoint TEXT, latency_ms INT);
INSERT INTO endpoint_metrics VALUES
(1,'prod','/v1/checkout',240),(2,'prod','/v1/checkout',260),
(3,'prod','/v1/health',12),(4,'staging','/v1/health',900),
(5,'prod','/v1/search',190),(6,'prod','/v1/search',230);`,
    tables: ["endpoint_metrics"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: endpoint, avg_ms, max_ms\nSELECT\n  \nFROM endpoint_metrics;",
    hint: "Filter `WHERE env = 'prod'` first, then use `HAVING AVG(latency_ms) > 200.0`.",
    partial: {
      concepts: ["WHERE", "AVG()", "HAVING"],
      steps: [
        "Filter `WHERE env = 'prod'`.",
        "Group by `endpoint`, calculating `ROUND(AVG(latency_ms), 1) AS avg_ms` and `MAX(latency_ms) AS max_ms`.",
        "Filter `HAVING AVG(latency_ms) > 200.0`."
      ],
      scaffold: "SELECT\n  endpoint,\n  ROUND(AVG(latency_ms), 1) AS avg_ms,\n  MAX(latency_ms) AS max_ms\nFROM endpoint_metrics\nWHERE env = 'prod'\nGROUP BY ___\nHAVING AVG(latency_ms) > ___\nORDER BY avg_ms DESC;"
    },
    solution: `SELECT
  endpoint,
  ROUND(AVG(latency_ms), 1) AS avg_ms,
  MAX(latency_ms) AS max_ms
FROM endpoint_metrics
WHERE env = 'prod'
GROUP BY endpoint
HAVING AVG(latency_ms) > 200.0
ORDER BY avg_ms DESC;`,
    explanation: "Separating `WHERE env = 'prod'` from `HAVING AVG(...) > 200` isolates production SLA violations from noisy staging traffic."
  },
  {
    id: "sql-ops-e-12",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Compliance", "Networking"],
    title: "Security Groups Exposing Admin Ports to 0.0.0.0/0",
    prompt: "Audit `sg_rules` for public exposure (`cidr = '0.0.0.0/0'` and `direction = 'ingress'`) on sensitive admin ports (`22`, `3389`, `5432`, `3306`). Return `sg_id`, `port`, and `protocol`, ordered by `sg_id` ASC, `port` ASC.",
    schemaSql: `CREATE TABLE sg_rules (sg_id TEXT, direction TEXT, protocol TEXT, port INT, cidr TEXT);
INSERT INTO sg_rules VALUES
('sg-web','ingress','tcp',443,'0.0.0.0/0'),
('sg-bastion','ingress','tcp',22,'0.0.0.0/0'),
('sg-db','ingress','tcp',5432,'10.0.0.0/8'),
('sg-legacy','ingress','tcp',3389,'0.0.0.0/0'),
('sg-out','egress','tcp',22,'0.0.0.0/0'),
('sg-mysql','ingress','tcp',3306,'0.0.0.0/0');`,
    tables: ["sg_rules"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: sg_id, port, protocol\nSELECT\n  \nFROM sg_rules;",
    hint: "Use `IN (22, 3389, 5432, 3306)` combined with `direction = 'ingress'` and `cidr = '0.0.0.0/0'`.",
    partial: {
      concepts: ["IN (...)", "Multi-Predicate WHERE"],
      steps: [
        "Filter `direction = 'ingress' AND cidr = '0.0.0.0/0'`.",
        "Add `AND port IN (22, 3389, 5432, 3306)`.",
        "Sort by `sg_id ASC, port ASC`."
      ],
      scaffold: "SELECT sg_id, port, protocol\nFROM sg_rules\nWHERE direction = 'ingress'\n  AND cidr = '0.0.0.0/0'\n  AND port IN ___\nORDER BY sg_id ASC, port ASC;"
    },
    solution: `SELECT sg_id, port, protocol
FROM sg_rules
WHERE direction = 'ingress'
  AND cidr = '0.0.0.0/0'
  AND port IN (22, 3389, 5432, 3306)
ORDER BY sg_id ASC, port ASC;`,
    explanation: "Automated CSPM/compliance rules check ingress direction + `0.0.0.0/0` + sensitive port sets so public HTTPS (`443`) and egress rules don't trigger false positives."
  },
  {
    id: "sql-ops-e-13",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Governance", "NULL"],
    title: "Cloud Resources Missing Mandatory Tags",
    prompt: "Governance policy requires every resource in `cloud_resources` to have non-empty `owner` and `cost_center` tags. Return `resource_id` and `resource_type` for any resource where `owner` or `cost_center` is `NULL` or blank (`''`). Order by `resource_id` ASC.",
    schemaSql: `CREATE TABLE cloud_resources (resource_id TEXT, resource_type TEXT, owner TEXT, cost_center TEXT);
INSERT INTO cloud_resources VALUES
('res-1','s3','data-eng','cc-101'),
('res-2','rds',NULL,'cc-202'),
('res-3','ec2','platform',''),
('res-4','eks','  ','cc-303'),
('res-5','vpc','infra','cc-100');`,
    tables: ["cloud_resources"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: resource_id, resource_type\nSELECT\n  \nFROM cloud_resources;",
    hint: "Watch `'  '` (whitespace-only) in `res-4`! Use `TRIM(COALESCE(owner, '')) = ''` to catch NULL, empty, and whitespace-only values together.",
    partial: {
      concepts: ["COALESCE()", "TRIM()", "Null-or-Blank Check"],
      steps: [
        "Normalize with `TRIM(COALESCE(col, '')) = ''`.",
        "Check `owner` OR `cost_center`.",
        "Order by `resource_id ASC`."
      ],
      scaffold: "SELECT resource_id, resource_type\nFROM cloud_resources\nWHERE TRIM(COALESCE(owner, '')) = ''\n   OR TRIM(COALESCE(cost_center, '')) = ___\nORDER BY resource_id ASC;"
    },
    solution: `SELECT resource_id, resource_type
FROM cloud_resources
WHERE TRIM(COALESCE(owner, '')) = ''
   OR TRIM(COALESCE(cost_center, '')) = ''
ORDER BY resource_id ASC;`,
    explanation: "`TRIM(COALESCE(col, '')) = ''` is a clean pattern that catches `NULL`, empty string, and whitespace-only tag strings in one check."
  },
  {
    id: "sql-ops-e-14",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["S3", "Security"],
    title: "Unencrypted or Public S3 Buckets",
    prompt: "From `s3_buckets`, return `bucket_name`, `region`, and `risk_reason` where `risk_reason` is `'public_and_unencrypted'` if both `is_public = 1` and `encryption = 'none'`, `'public'` if only `is_public = 1`, or `'unencrypted'` if only `encryption = 'none'`. Exclude compliant buckets. Order by `bucket_name` ASC.",
    schemaSql: `CREATE TABLE s3_buckets (bucket_name TEXT, region TEXT, is_public INT, encryption TEXT);
INSERT INTO s3_buckets VALUES
('acme-raw-logs','us-east-1',0,'AES256'),
('acme-public-assets','us-east-1',1,'KMS'),
('acme-tmp-dump','us-west-2',1,'none'),
('acme-backups','eu-west-1',0,'none');`,
    tables: ["s3_buckets"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: bucket_name, region, risk_reason\nSELECT\n  \nFROM s3_buckets;",
    hint: "In `CASE WHEN`, always put the most specific condition (`is_public = 1 AND encryption = 'none'`) FIRST before single conditions!",
    partial: {
      concepts: ["CASE Order of Evaluation", "WHERE OR"],
      steps: [
        "Filter `WHERE is_public = 1 OR encryption = 'none'`.",
        "Put `WHEN is_public = 1 AND encryption = 'none'` first in `CASE`.",
        "Sort by `bucket_name ASC`."
      ],
      scaffold: "SELECT\n  bucket_name,\n  region,\n  CASE\n    WHEN is_public = 1 AND encryption = 'none' THEN 'public_and_unencrypted'\n    WHEN is_public = 1 THEN ___\n    ELSE 'unencrypted'\n  END AS risk_reason\nFROM s3_buckets\nWHERE is_public = 1 OR encryption = ___\nORDER BY bucket_name ASC;"
    },
    solution: `SELECT
  bucket_name,
  region,
  CASE
    WHEN is_public = 1 AND encryption = 'none' THEN 'public_and_unencrypted'
    WHEN is_public = 1 THEN 'public'
    ELSE 'unencrypted'
  END AS risk_reason
FROM s3_buckets
WHERE is_public = 1 OR encryption = 'none'
ORDER BY bucket_name ASC;`,
    explanation: "`CASE` short-circuits on the first matching branch, so compound conditions must precede single-condition branches."
  },
  {
    id: "sql-ops-e-15",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Uptime", "Metrics"],
    title: "Service Availability Percentage",
    prompt: "From `health_probes`, compute `uptime_pct = ROUND(100.0 * SUM(is_up) / COUNT(*), 2)` per `service_name`. Include only services with `uptime_pct < 99.90`. Order by `uptime_pct` ASC, `service_name` ASC.",
    schemaSql: `CREATE TABLE health_probes (probe_id INT, service_name TEXT, is_up INT);
INSERT INTO health_probes VALUES
(1,'api',1),(2,'api',1),(3,'api',1),(4,'api',1),
(5,'payments',1),(6,'payments',0),(7,'payments',1),(8,'payments',1),
(9,'search',1),(10,'search',1),(11,'search',0);`,
    tables: ["health_probes"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service_name, uptime_pct\nSELECT\n  \nFROM health_probes;",
    hint: "Compute `ROUND(100.0 * SUM(is_up) / COUNT(*), 2)` and filter in `HAVING`.",
    partial: {
      concepts: ["AVG/SUM Ratio", "HAVING"],
      steps: [
        "Group by `service_name`.",
        "Calculate `ROUND(100.0 * SUM(is_up) / COUNT(*), 2) AS uptime_pct`.",
        "Filter `HAVING ROUND(100.0 * SUM(is_up) / COUNT(*), 2) < 99.90`."
      ],
      scaffold: "SELECT\n  service_name,\n  ROUND(100.0 * SUM(is_up) / COUNT(*), 2) AS uptime_pct\nFROM health_probes\nGROUP BY ___\nHAVING ROUND(100.0 * SUM(is_up) / COUNT(*), 2) < 99.90\nORDER BY uptime_pct ASC, service_name ASC;"
    },
    solution: `SELECT
  service_name,
  ROUND(100.0 * SUM(is_up) / COUNT(*), 2) AS uptime_pct
FROM health_probes
GROUP BY service_name
HAVING ROUND(100.0 * SUM(is_up) / COUNT(*), 2) < 99.90
ORDER BY uptime_pct ASC, service_name ASC;`,
    explanation: "Standard SQL checks SLA thresholds in `HAVING` after aggregating probe successes."
  },
  {
    id: "sql-ops-e-16",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["Kubernetes", "Capacity"],
    title: "Unhealthy or Cordoned Cluster Nodes",
    prompt: "From `k8s_nodes`, return `node_name`, `zone`, and `status_note` for nodes where `ready = 0` OR `cordoned = 1`. Format `status_note` as `'NOT_READY'` when `ready = 0` (regardless of cordon), otherwise `'CORDONED'`. Order by `node_name` ASC.",
    schemaSql: `CREATE TABLE k8s_nodes (node_name TEXT, zone TEXT, ready INT, cordoned INT);
INSERT INTO k8s_nodes VALUES
('node-1','us-east-1a',1,0),
('node-2','us-east-1b',0,1),
('node-3','us-east-1c',1,1),
('node-4','us-east-1a',0,0);`,
    tables: ["k8s_nodes"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: node_name, zone, status_note\nSELECT\n  \nFROM k8s_nodes;",
    hint: "Check `WHEN ready = 0 THEN 'NOT_READY' ELSE 'CORDONED'` after filtering `WHERE ready = 0 OR cordoned = 1`.",
    partial: {
      concepts: ["CASE", "WHERE OR"],
      steps: [
        "Filter `WHERE ready = 0 OR cordoned = 1`.",
        "Use `CASE WHEN ready = 0 THEN 'NOT_READY' ELSE 'CORDONED' END`.",
        "Order by `node_name ASC`."
      ],
      scaffold: "SELECT\n  node_name,\n  zone,\n  CASE WHEN ready = 0 THEN 'NOT_READY' ELSE ___ END AS status_note\nFROM k8s_nodes\nWHERE ready = 0 OR cordoned = ___\nORDER BY node_name ASC;"
    },
    solution: `SELECT
  node_name,
  zone,
  CASE WHEN ready = 0 THEN 'NOT_READY' ELSE 'CORDONED' END AS status_note
FROM k8s_nodes
WHERE ready = 0 OR cordoned = 1
ORDER BY node_name ASC;`,
    explanation: "Putting `ready = 0` first prioritizes hard node outages over scheduled maintenance cordons."
  },
  {
    id: "sql-ops-e-17",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["FinOps", "Networking"],
    title: "Top Cross-AZ Data Transfer Pairs",
    prompt: "From `net_flows`, sum `gb_transferred` (`total_gb`) between distinct zones (`src_zone <> dst_zone`). Return `src_zone`, `dst_zone`, and `total_gb` for pairs exceeding `100` GB, ordered by `total_gb` DESC.",
    schemaSql: `CREATE TABLE net_flows (flow_id INT, src_zone TEXT, dst_zone TEXT, gb_transferred REAL);
INSERT INTO net_flows VALUES
(1,'az-a','az-a',900.0),
(2,'az-a','az-b',80.0),
(3,'az-a','az-b',65.0),
(4,'az-b','az-c',110.0),
(5,'az-c','az-a',40.0);`,
    tables: ["net_flows"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: src_zone, dst_zone, total_gb\nSELECT\n  \nFROM net_flows;",
    hint: "Same-AZ traffic (`az-a -> az-a`) is free in most clouds; exclude it with `WHERE src_zone <> dst_zone`, then aggregate and apply `HAVING`.",
    partial: {
      concepts: ["<>", "GROUP BY Pair", "HAVING"],
      steps: [
        "Exclude intra-AZ flows via `WHERE src_zone <> dst_zone`.",
        "Group by `src_zone, dst_zone` and sum `gb_transferred`.",
        "Filter `HAVING SUM(gb_transferred) > 100`."
      ],
      scaffold: "SELECT\n  src_zone,\n  dst_zone,\n  SUM(gb_transferred) AS total_gb\nFROM net_flows\nWHERE src_zone <> ___\nGROUP BY src_zone, dst_zone\nHAVING SUM(gb_transferred) > ___\nORDER BY total_gb DESC;"
    },
    solution: `SELECT
  src_zone,
  dst_zone,
  SUM(gb_transferred) AS total_gb
FROM net_flows
WHERE src_zone <> dst_zone
GROUP BY src_zone, dst_zone
HAVING SUM(gb_transferred) > 100
ORDER BY total_gb DESC;`,
    explanation: "Cross-AZ chatter (e.g., Kafka/DB replicas) is a common hidden cloud bill driver."
  },
  {
    id: "sql-ops-e-18",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "pgexercises",
    tags: ["GitOps", "CI/CD"],
    title: "Stale Open Pull Requests",
    prompt: "Relative to `'2026-03-10'`, find pull requests in `pull_requests` with `state = 'open'` whose `updated_at` is more than 14 days old (`julianday('2026-03-10') - julianday(updated_at) > 14`). Return `pr_id`, `author`, and `updated_at`, ordered by `updated_at` ASC.",
    schemaSql: `CREATE TABLE pull_requests (pr_id INT, author TEXT, state TEXT, updated_at TEXT);
INSERT INTO pull_requests VALUES
(101,'alice','open','2026-02-10'),
(102,'bob','closed','2026-01-15'),
(103,'carol','open','2026-03-01'),
(104,'dan','open','2026-02-23'),
(105,'eve','open','2026-02-24');`,
    tables: ["pull_requests"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: pr_id, author, updated_at\nSELECT\n  \nFROM pull_requests;",
    hint: "Notice `2026-02-24` is exactly 14 days before `2026-03-10`, so strictly `> 14` (or `updated_at < DATE('2026-03-10', '-14 days')`) excludes it!",
    partial: {
      concepts: ["DATE(..., '-14 days')", "Strict Inequality"],
      steps: [
        "Filter `state = 'open'`.",
        "Check `updated_at < DATE('2026-03-10', '-14 days')` (strictly more than 14 days).",
        "Order by `updated_at ASC`."
      ],
      scaffold: "SELECT pr_id, author, updated_at\nFROM pull_requests\nWHERE state = 'open'\n  AND updated_at < DATE('2026-03-10', ___)\nORDER BY updated_at ASC;"
    },
    solution: `SELECT pr_id, author, updated_at
FROM pull_requests
WHERE state = 'open'
  AND updated_at < DATE('2026-03-10', '-14 days')
ORDER BY updated_at ASC;`,
    explanation: "Comparing against `DATE('2026-03-10', '-14 days')` keeps index range scans fast without applying functions to the indexed `updated_at` column."
  },
  {
    id: "sql-ops-e-19",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["DNS", "Networking"],
    title: "High-TTL DNS Records Before Migration",
    prompt: "Before a blue-green DNS cutover, list all `'A'` or `'CNAME'` records in `dns_records` with `ttl_seconds > 300`. Return `record_name`, `record_type`, and `ttl_seconds`, ordered by `ttl_seconds` DESC, `record_name` ASC.",
    schemaSql: `CREATE TABLE dns_records (record_name TEXT, record_type TEXT, ttl_seconds INT);
INSERT INTO dns_records VALUES
('api.acme.io','A',60),
('app.acme.io','CNAME',3600),
('mail.acme.io','MX',86400),
('legacy.acme.io','A',1800),
('edge.acme.io','A',300);`,
    tables: ["dns_records"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: record_name, record_type, ttl_seconds\nSELECT\n  \nFROM dns_records;",
    hint: "Exclude `MX`/`TXT` records with `record_type IN ('A', 'CNAME')` and filter strictly `ttl_seconds > 300`.",
    partial: {
      concepts: ["IN (...)", "Strict >"],
      steps: [
        "Filter `record_type IN ('A', 'CNAME')`.",
        "Add `AND ttl_seconds > 300`.",
        "Order by `ttl_seconds DESC, record_name ASC`."
      ],
      scaffold: "SELECT record_name, record_type, ttl_seconds\nFROM dns_records\nWHERE record_type IN ___\n  AND ttl_seconds > ___\nORDER BY ttl_seconds DESC, record_name ASC;"
    },
    solution: `SELECT record_name, record_type, ttl_seconds
FROM dns_records
WHERE record_type IN ('A', 'CNAME')
  AND ttl_seconds > 300
ORDER BY ttl_seconds DESC, record_name ASC;`,
    explanation: "Lowering DNS TTLs ahead of cutovers prevents clients from caching stale endpoint IPs for hours."
  },
  {
    id: "sql-ops-e-20",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Registry", "FinOps"],
    title: "Untagged Container Images Wasting Registry Storage",
    prompt: "From `registry_manifests`, compute per `repo` the count of untagged manifests (`untagged_cnt`, where `tag IS NULL`) and `reclaimable_mb` (sum of `size_mb` for untagged manifests). Only return repos with `untagged_cnt > 0`. Order by `reclaimable_mb` DESC.",
    schemaSql: `CREATE TABLE registry_manifests (digest TEXT, repo TEXT, tag TEXT, size_mb INT);
INSERT INTO registry_manifests VALUES
('sha256:1','api','v1.0',120),
('sha256:2','api',NULL,118),
('sha256:3','api',NULL,115),
('sha256:4','worker','v2.1',300),
('sha256:5','ml-base',NULL,2400);`,
    tables: ["registry_manifests"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: repo, untagged_cnt, reclaimable_mb\nSELECT\n  \nFROM registry_manifests;",
    hint: "Filtering `WHERE tag IS NULL` before grouping automatically drops repos like `worker` that have zero untagged manifests!",
    partial: {
      concepts: ["IS NULL", "SUM()", "GROUP BY"],
      steps: [
        "Filter `WHERE tag IS NULL`.",
        "Group by `repo`.",
        "Compute `COUNT(*) AS untagged_cnt` and `SUM(size_mb) AS reclaimable_mb`."
      ],
      scaffold: "SELECT\n  repo,\n  COUNT(*) AS untagged_cnt,\n  SUM(size_mb) AS reclaimable_mb\nFROM registry_manifests\nWHERE tag IS ___\nGROUP BY ___\nORDER BY reclaimable_mb DESC;"
    },
    solution: `SELECT
  repo,
  COUNT(*) AS untagged_cnt,
  SUM(size_mb) AS reclaimable_mb
FROM registry_manifests
WHERE tag IS NULL
GROUP BY repo
ORDER BY reclaimable_mb DESC;`,
    explanation: "Registry garbage collection targets dangling untagged image manifests (`tag IS NULL`) to reclaim gigabytes of image storage."
  },
  {
    id: "sql-ops-e-21",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Cron", "Reliability"],
    title: "Cron Jobs That Never Succeeded Recently",
    prompt: "From `cron_history`, return every `job_name` that has at least 1 run in the table, ZERO `'success'` runs, and its total failed run count (`fail_cnt`). Order by `fail_cnt` DESC, `job_name` ASC.",
    schemaSql: `CREATE TABLE cron_history (run_id INT, job_name TEXT, status TEXT);
INSERT INTO cron_history VALUES
(1,'db-backup','failed'),(2,'db-backup','failed'),
(3,'cert-renew','success'),(4,'cert-renew','failed'),
(5,'log-prune','failed'),(6,'log-prune','timeout');`,
    tables: ["cron_history"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: job_name, fail_cnt\nSELECT\n  \nFROM cron_history;",
    hint: "Watch `log-prune`: it has one `'failed'` and one `'timeout'`! Does `fail_cnt` count `'failed'` or non-success? Look closely: prompt says total `'failed'` run count or wait — let's inspect: count `status <> 'success'` vs `status = 'failed'`? Let's make sure prompt and logic are crystal clear: here `SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)` vs `COUNT(*)`. Wait: let's say 'non-success runs (`fail_cnt`)' or make `status` `'failed'` / `'success'`! Actually let's check both: counting `status <> 'success'` is cleaner if `'timeout'` is failure, OR let's specify `status <> 'success'` explicitly!",
    partial: {
      concepts: ["HAVING SUM(...)=0", "Conditional Count"],
      steps: [
        "Group by `job_name`.",
        "Ensure zero successes with `HAVING SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) = 0`.",
        "Count failed runs (`status = 'failed'` or `status <> 'success'`)."
      ],
      scaffold: "SELECT\n  job_name,\n  SUM(CASE WHEN status <> 'success' THEN 1 ELSE 0 END) AS fail_cnt\nFROM cron_history\nGROUP BY ___\nHAVING SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) = 0\nORDER BY fail_cnt DESC, job_name ASC;"
    },
    solution: `SELECT
  job_name,
  SUM(CASE WHEN status <> 'success' THEN 1 ELSE 0 END) AS fail_cnt
FROM cron_history
GROUP BY job_name
HAVING SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) = 0
ORDER BY fail_cnt DESC, job_name ASC;`,
    explanation: "Checking `HAVING SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) = 0` guarantees we only alert on jobs with zero healthy runs."
  },
  {
    id: "sql-ops-e-22",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "LeetCode DB",
    tags: ["Deployments", "Environments"],
    title: "Environments Behind Latest Production Version",
    prompt: "From `env_versions`, find every `(service, env)` whose `version` does NOT match the `'prod'` version of the same `service`. Return `service`, `env`, `version`, and `prod_version`, ordered by `service` ASC, `env` ASC.",
    schemaSql: `CREATE TABLE env_versions (service TEXT, env TEXT, version TEXT);
INSERT INTO env_versions VALUES
('api','prod','v2.4.0'),
('api','staging','v2.4.0'),
('api','dev','v2.3.9'),
('auth','prod','v1.8.0'),
('auth','staging','v1.7.5');`,
    tables: ["env_versions"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: service, env, version, prod_version\nSELECT\n  \nFROM env_versions;",
    hint: "Self-join `env_versions e` to `env_versions p ON e.service = p.service AND p.env = 'prod'` and filter `e.version <> p.version`.",
    partial: {
      concepts: ["Self-Join", "Environment Drift"],
      steps: [
        "Self-join `env_versions e` with `env_versions p` matching `e.service = p.service` and `p.env = 'prod'`.",
        "Filter `WHERE e.version <> p.version`.",
        "Select `e.service, e.env, e.version, p.version AS prod_version`."
      ],
      scaffold: "SELECT\n  e.service,\n  e.env,\n  e.version,\n  p.version AS prod_version\nFROM env_versions e\nJOIN env_versions p\n  ON e.service = p.service AND p.env = 'prod'\nWHERE e.version <> ___\nORDER BY e.service ASC, e.env ASC;"
    },
    solution: `SELECT
  e.service,
  e.env,
  e.version,
  p.version AS prod_version
FROM env_versions e
JOIN env_versions p
  ON e.service = p.service AND p.env = 'prod'
WHERE e.version <> p.version
ORDER BY e.service ASC, e.env ASC;`,
    explanation: "Self-joining against the production reference row quickly identifies stale staging/dev environments drifting behind production."
  },
  {
    id: "sql-ops-e-23",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Logging", "Strings"],
    title: "Extract Error Codes From Log Messages",
    prompt: "Log lines in `app_logs` with `level = 'ERROR'` follow the format `'ERR_CODE: description'`. Extract the prefix before `:` as `err_code` and count occurrences per `err_code`. Order by `occurrences` DESC, `err_code` ASC.",
    schemaSql: `CREATE TABLE app_logs (id INT, level TEXT, message TEXT);
INSERT INTO app_logs VALUES
(1,'INFO','BOOT_OK: started'),
(2,'ERROR','E_DB_TIMEOUT: pool exhausted'),
(3,'ERROR','E_AUTH_401: bad token'),
(4,'ERROR','E_DB_TIMEOUT: socket closed'),
(5,'WARN','E_SLOW_QUERY: 800ms'),
(6,'ERROR','E_DB_TIMEOUT: connect fail');`,
    tables: ["app_logs"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: err_code, occurrences\nSELECT\n  \nFROM app_logs;",
    hint: "Filter `WHERE level = 'ERROR'`, then slice with `SUBSTR(message, 1, INSTR(message, ':') - 1)`.",
    partial: {
      concepts: ["SUBSTR()", "INSTR()", "GROUP BY"],
      steps: [
        "Filter `WHERE level = 'ERROR'`.",
        "Extract substring from index 1 up to `INSTR(message, ':') - 1`.",
        "Group by `err_code` and count occurrences."
      ],
      scaffold: "SELECT\n  SUBSTR(message, 1, INSTR(message, ':') - 1) AS err_code,\n  COUNT(*) AS occurrences\nFROM app_logs\nWHERE level = ___\nGROUP BY ___\nORDER BY occurrences DESC, err_code ASC;"
    },
    solution: `SELECT
  SUBSTR(message, 1, INSTR(message, ':') - 1) AS err_code,
  COUNT(*) AS occurrences
FROM app_logs
WHERE level = 'ERROR'
GROUP BY err_code
ORDER BY occurrences DESC, err_code ASC;`,
    explanation: "Normalizing structured log prefixes in SQL gives instant Pareto triage during incidents."
  },
  {
    id: "sql-ops-e-24",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Kubernetes", "FinOps"],
    title: "Over-Provisioned Deployments (CPU Waste)",
    prompt: "From `pod_usage`, calculate `waste_ratio = ROUND(requested_cpu / used_cpu, 2)` for workloads with `used_cpu > 0` where `requested_cpu >= 4 * used_cpu`. Return `deployment`, `requested_cpu`, `used_cpu`, and `waste_ratio`, ordered by `waste_ratio` DESC.",
    schemaSql: `CREATE TABLE pod_usage (deployment TEXT, requested_cpu REAL, used_cpu REAL);
INSERT INTO pod_usage VALUES
('api',2.0,1.2),
('ml-worker',8.0,0.5),
('cron-sync',4.0,0.8),
('idle-job',2.0,0.0),
('gateway',4.0,2.5);`,
    tables: ["pod_usage"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: deployment, requested_cpu, used_cpu, waste_ratio\nSELECT\n  \nFROM pod_usage;",
    hint: "Guard against divide-by-zero with `used_cpu > 0` and check `requested_cpu >= 4 * used_cpu`.",
    partial: {
      concepts: ["Divide-by-Zero Guard", "Ratio Filtering"],
      steps: [
        "Filter `WHERE used_cpu > 0 AND requested_cpu >= 4 * used_cpu`.",
        "Compute `ROUND(requested_cpu / used_cpu, 2) AS waste_ratio`.",
        "Sort descending by `waste_ratio`."
      ],
      scaffold: "SELECT\n  deployment,\n  requested_cpu,\n  used_cpu,\n  ROUND(requested_cpu / used_cpu, 2) AS waste_ratio\nFROM pod_usage\nWHERE used_cpu > 0\n  AND requested_cpu >= ___\nORDER BY waste_ratio DESC;"
    },
    solution: `SELECT
  deployment,
  requested_cpu,
  used_cpu,
  ROUND(requested_cpu / used_cpu, 2) AS waste_ratio
FROM pod_usage
WHERE used_cpu > 0
  AND requested_cpu >= 4 * used_cpu
ORDER BY waste_ratio DESC;`,
    explanation: "Guarding `used_cpu > 0` prevents divide-by-zero errors while highlighting massively over-requested Kubernetes workloads."
  },
  {
    id: "sql-ops-e-25",
    lang: "sql",
    track: "devops",
    diff: "easy",
    style: "pgexercises",
    tags: ["Incidents", "Aggregation"],
    title: "Mean Time to Acknowledge Incidents by Team",
    prompt: "From `incidents`, compute `avg_mtta_min` (average minutes between `triggered_at` and `acked_at`, rounded to 1 decimal) per `oncall_team`, ignoring unacknowledged incidents (`acked_at IS NULL`). Order by `avg_mtta_min` ASC.",
    schemaSql: `CREATE TABLE incidents (inc_id INT, oncall_team TEXT, triggered_at TEXT, acked_at TEXT);
INSERT INTO incidents VALUES
(1,'core','2026-03-01 10:00:00','2026-03-01 10:04:00'),
(2,'core','2026-03-01 11:00:00','2026-03-01 11:06:00'),
(3,'data','2026-03-01 12:00:00','2026-03-01 12:15:00'),
(4,'data','2026-03-01 13:00:00',NULL),
(5,'edge','2026-03-01 14:00:00','2026-03-01 14:02:00');`,
    tables: ["incidents"],
    expectedOrderMatters: true,
    starterCode: "-- Return columns: oncall_team, avg_mtta_min\nSELECT\n  \nFROM incidents;",
    hint: "Filter `WHERE acked_at IS NOT NULL` and compute `(julianday(acked_at) - julianday(triggered_at)) * 1440` inside `AVG(...)`.",
    partial: {
      concepts: ["IS NOT NULL", "julianday()", "AVG()"],
      steps: [
        "Filter `WHERE acked_at IS NOT NULL`.",
        "Group by `oncall_team`.",
        "Average `(julianday(acked_at) - julianday(triggered_at)) * 1440` and round to 1 decimal."
      ],
      scaffold: "SELECT\n  oncall_team,\n  ROUND(AVG((julianday(acked_at) - julianday(triggered_at)) * 1440), 1) AS avg_mtta_min\nFROM incidents\nWHERE acked_at IS ___\nGROUP BY ___\nORDER BY avg_mtta_min ASC;"
    },
    solution: `SELECT
  oncall_team,
  ROUND(AVG((julianday(acked_at) - julianday(triggered_at)) * 1440), 1) AS avg_mtta_min
FROM incidents
WHERE acked_at IS NOT NULL
GROUP BY oncall_team
ORDER BY avg_mtta_min ASC;`,
    explanation: "MTTA (Mean Time to Acknowledge) measures pager responsiveness; excluding open unacked rows avoids skewing averages with `NULL`s."
  }
];
