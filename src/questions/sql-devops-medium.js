module.exports = [
  {
    "id": "sql-ops-m-01",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "DORA",
      "Correlated Time Join"
    ],
    "title": "DORA Change Failure Rate (Deploys Causing Rollbacks Within 2h)",
    "prompt": "From `deploys(deploy_id, service, deployed_at)` and `incidents(inc_id, service, triggered_at)`, a deploy caused a failure if an incident for the SAME `service` triggered within `[deployed_at, deployed_at + 2 hours]`. Compute per `service`: `total_deploys`, `failed_deploys`, and `cfr_pct` rounded to 1 decimal. Order by `cfr_pct` DESC, `service` ASC.",
    "schemaSql": "CREATE TABLE deploys (deploy_id INT, service TEXT, deployed_at TEXT);\nCREATE TABLE incidents (inc_id INT, service TEXT, triggered_at TEXT);\nINSERT INTO deploys VALUES\n(1,'api','2026-03-01 10:00:00'),(2,'api','2026-03-02 10:00:00'),(3,'api','2026-03-03 10:00:00'),\n(4,'auth','2026-03-01 12:00:00'),(5,'auth','2026-03-02 12:00:00');\nINSERT INTO incidents VALUES\n(10,'api','2026-03-01 11:15:00'),(11,'api','2026-03-01 11:45:00'),(12,'api','2026-03-02 15:00:00');",
    "tables": [
      "deploys",
      "incidents"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, total_deploys, failed_deploys, cfr_pct\n",
    "hint": "Use `EXISTS (SELECT 1 FROM incidents i WHERE ...)` per deploy row so multiple incidents triggered by one bad deploy don't double-count `failed_deploys`!",
    "partial": {
      "concepts": [
        "EXISTS",
        "Time Window Join",
        "DORA Metrics"
      ],
      "steps": [
        "For each deploy, flag `CASE WHEN EXISTS (...) THEN 1 ELSE 0 END AS is_fail`.",
        "Inside `EXISTS`, check `(julianday(i.triggered_at) - julianday(d.deployed_at)) * 24 BETWEEN 0 AND 2`.",
        "Group by `service` and compute `ROUND(100.0 * SUM(is_fail) / COUNT(*), 1)`."
      ],
      "scaffold": "WITH flagged AS (\n  SELECT d.service,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM incidents i\n      WHERE ___\n        AND (julianday(i.triggered_at) - julianday(d.deployed_at)) * 24 BETWEEN 0 AND 2\n    ) THEN 1 ELSE 0 END AS is_fail\n  FROM deploys d\n)\nSELECT service, COUNT(*) AS total_deploys, SUM(is_fail) AS failed_deploys,\n  ROUND(100.0 * SUM(is_fail) / COUNT(*), 1) AS cfr_pct\nFROM flagged GROUP BY service ORDER BY cfr_pct DESC, service ASC;"
    },
    "solution": "WITH flagged AS (\n  SELECT d.service,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM incidents i\n      WHERE i.service = d.service\n        AND (julianday(i.triggered_at) - julianday(d.deployed_at)) * 24 BETWEEN 0 AND 2\n    ) THEN 1 ELSE 0 END AS is_fail\n  FROM deploys d\n)\nSELECT service, COUNT(*) AS total_deploys, SUM(is_fail) AS failed_deploys,\n  ROUND(100.0 * SUM(is_fail) / COUNT(*), 1) AS cfr_pct\nFROM flagged GROUP BY service ORDER BY cfr_pct DESC, service ASC;",
    "explanation": "Notice deploy 1 triggered TWO incidents (`11:15` and `11:45`). Using `EXISTS` instead of a raw `LEFT JOIN` counts deploy 1 once rather than inflating `total_deploys`."
  },
  {
    "id": "sql-ops-m-02",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "SLO",
      "Error Budget"
    ],
    "title": "Monthly SLO Error Budget Consumption",
    "prompt": "With a `99.9%` availability SLO (error budget = `0.1%` of `total_reqs`), compute per `service` from `slo_requests(service, total_reqs, failed_reqs)`: `actual_err_pct = ROUND(100.0 * SUM(failed_reqs) / SUM(total_reqs), 4)` and `budget_burned_pct = ROUND((100.0 * SUM(failed_reqs) / SUM(total_reqs)) / 0.1 * 100.0, 1)`. Return `service`, `actual_err_pct`, `budget_burned_pct`, ordered by `budget_burned_pct` DESC.",
    "schemaSql": "CREATE TABLE slo_requests (service TEXT, total_reqs INT, failed_reqs INT);\nINSERT INTO slo_requests VALUES\n('api',100000,50),('api',100000,150),\n('checkout',50000,60),\n('search',200000,40);",
    "tables": [
      "slo_requests"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, actual_err_pct, budget_burned_pct\n",
    "hint": "Sum `failed_reqs` and `total_reqs` per service before dividing! `0.1%` error budget means `0.1%` actual errors = `100%` budget burned.",
    "partial": {
      "concepts": [
        "SLO Error Budget",
        "Ratio of Sums"
      ],
      "steps": [
        "Group by `service` and compute `err_rate_pct = 100.0 * SUM(failed_reqs) / SUM(total_reqs)`.",
        "Divide `err_rate_pct / 0.1 * 100.0` for `budget_burned_pct`.",
        "Round and sort descending."
      ],
      "scaffold": "WITH s AS (\n  SELECT service, 100.0 * SUM(failed_reqs) / SUM(total_reqs) AS err_pct\n  FROM slo_requests GROUP BY ___\n)\nSELECT service, ROUND(___, ___) AS actual_err_pct, ROUND(___, ___) * 100.0, 1) AS budget_burned_pct\nFROM s ORDER BY budget_burned_pct DESC;"
    },
    "solution": "WITH s AS (\n  SELECT service, 100.0 * SUM(failed_reqs) / SUM(total_reqs) AS err_pct\n  FROM slo_requests GROUP BY service\n)\nSELECT service, ROUND(err_pct, 4) AS actual_err_pct, ROUND((err_pct / 0.1) * 100.0, 1) AS budget_burned_pct\nFROM s ORDER BY budget_burned_pct DESC;",
    "explanation": "Aggregating numerator and denominator separately (`SUM(failed) / SUM(total)`) avoids weighting small batches equally with high-traffic batches."
  },
  {
    "id": "sql-ops-m-03",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "LAG",
      "Flapping"
    ],
    "title": "Detect Flapping Services (State Transitions Count)",
    "prompt": "From `service_probes(service, checked_at, status)` (`'UP'` or `'DOWN'`), count how many times each `service` changed state (`status <> prev_status`) as `transitions`. Return services with `transitions >= 3` (`service`, `transitions`), ordered by `transitions` DESC, `service` ASC.",
    "schemaSql": "CREATE TABLE service_probes (service TEXT, checked_at TEXT, status TEXT);\nINSERT INTO service_probes VALUES\n('db','10:00','UP'),('db','10:01','DOWN'),('db','10:02','UP'),('db','10:03','DOWN'),('db','10:04','UP'),\n('api','10:00','UP'),('api','10:01','DOWN'),('api','10:02','DOWN'),\n('cache','10:00','UP'),('cache','10:01','UP');",
    "tables": [
      "service_probes"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, transitions\n",
    "hint": "Use `LAG(status) OVER (PARTITION BY service ORDER BY checked_at)` and count rows where `prev_status IS NOT NULL AND status <> prev_status`.",
    "partial": {
      "concepts": [
        "LAG()",
        "State Transition Counting"
      ],
      "steps": [
        "Compute `LAG(status) OVER (PARTITION BY service ORDER BY checked_at) AS prev_status`.",
        "Count `SUM(CASE WHEN prev_status IS NOT NULL AND status <> prev_status THEN 1 ELSE 0 END)` per `service`.",
        "Filter `HAVING transitions >= 3`."
      ],
      "scaffold": "WITH t AS (\n  SELECT service, status,\n    LAG(status) OVER (___) AS prev_status\n  FROM service_probes\n)\nSELECT service, COUNT(*) AS transitions\nFROM t\nWHERE ___\nGROUP BY service HAVING ___\nORDER BY transitions DESC, service ASC;"
    },
    "solution": "WITH t AS (\n  SELECT service, status,\n    LAG(status) OVER (PARTITION BY service ORDER BY checked_at) AS prev_status\n  FROM service_probes\n)\nSELECT service, COUNT(*) AS transitions\nFROM t\nWHERE prev_status IS NOT NULL AND status <> prev_status\nGROUP BY service HAVING COUNT(*) >= 3\nORDER BY transitions DESC, service ASC;",
    "explanation": "Counting state transitions cleanly separates brief single outages (1 transition) from oscillating health-check flapping."
  },
  {
    "id": "sql-ops-m-04",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Kubernetes",
      "Quota"
    ],
    "title": "Namespaces Exceeding 80% CPU or Memory Quota",
    "prompt": "Join `ns_quotas(namespace, max_cpu, max_mem_gi)` with `ns_pods(namespace, cpu_req, mem_req_gi)` and return namespaces where either `cpu_pct > 80.0` OR `mem_pct > 80.0` (rounded to 1 decimal). Return `namespace`, `cpu_pct`, and `mem_pct`, ordered by `namespace` ASC.",
    "schemaSql": "CREATE TABLE ns_quotas (namespace TEXT, max_cpu REAL, max_mem_gi REAL);\nCREATE TABLE ns_pods (namespace TEXT, cpu_req REAL, mem_req_gi REAL);\nINSERT INTO ns_quotas VALUES ('prod',10,40),('data',20,64),('dev',8,16);\nINSERT INTO ns_pods VALUES ('prod',4.5,18),('prod',4.0,16),('data',8,32),('dev',2,13.5);",
    "tables": [
      "ns_quotas",
      "ns_pods"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: namespace, cpu_pct, mem_pct\n",
    "hint": "Aggregate `SUM(cpu_req)` and `SUM(mem_req_gi)` per `namespace` before joining `ns_quotas`!",
    "partial": {
      "concepts": [
        "Pre-Aggregated Join",
        "Quota Utilization"
      ],
      "steps": [
        "Sum `cpu_req` and `mem_req_gi` per `namespace` in a CTE.",
        "Join with `ns_quotas` and compute percentage utilization.",
        "Filter `WHERE cpu_pct > 80.0 OR mem_pct > 80.0`."
      ],
      "scaffold": "WITH used AS (\n  SELECT namespace, SUM(cpu_req) AS cpu_used, SUM(mem_req_gi) AS mem_used FROM ns_pods GROUP BY namespace\n),\npct AS (\n  SELECT q.namespace,\n    ROUND(100.0 * COALESCE(u.cpu_used, 0) / q.max_cpu, 1) AS cpu_pct,\n    ROUND(100.0 * COALESCE(u.mem_used, 0) / q.max_mem_gi, 1) AS mem_pct\n  FROM ns_quotas q LEFT JOIN used u ON q.namespace = u.namespace\n)\nSELECT namespace, cpu_pct, mem_pct FROM pct WHERE ___"
    },
    "solution": "WITH used AS (\n  SELECT namespace, SUM(cpu_req) AS cpu_used, SUM(mem_req_gi) AS mem_used FROM ns_pods GROUP BY namespace\n),\npct AS (\n  SELECT q.namespace,\n    ROUND(100.0 * COALESCE(u.cpu_used, 0) / q.max_cpu, 1) AS cpu_pct,\n    ROUND(100.0 * COALESCE(u.mem_used, 0) / q.max_mem_gi, 1) AS mem_pct\n  FROM ns_quotas q LEFT JOIN used u ON q.namespace = u.namespace\n)\nSELECT namespace, cpu_pct, mem_pct FROM pct WHERE cpu_pct > 80.0 OR mem_pct > 80.0 ORDER BY namespace ASC;",
    "explanation": "Pre-aggregating pods avoids fanning out quota limits when computing ResourceQuota headroom."
  },
  {
    "id": "sql-ops-m-05",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "CI/CD",
      "Flaky Tests"
    ],
    "title": "Detect Flaky CI Test Cases (Fail Then Pass on Same Commit)",
    "prompt": "From `test_runs(commit_sha, test_name, attempt, passed)` (`passed` is 1 or 0), find tests that failed on an earlier `attempt` and passed on a later `attempt` for the SAME `commit_sha`. Return `test_name` and `flaky_commits` (count of distinct commits where that test flaked), ordered by `flaky_commits` DESC, `test_name` ASC.",
    "schemaSql": "CREATE TABLE test_runs (commit_sha TEXT, test_name TEXT, attempt INT, passed INT);\nINSERT INTO test_runs VALUES\n('c1','test_auth',1,0),('c1','test_auth',2,1),\n('c2','test_auth',1,0),('c2','test_auth',2,1),\n('c1','test_db',1,0),('c1','test_db',2,0),\n('c3','test_api',1,1),('c3','test_api',2,0);",
    "tables": [
      "test_runs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: test_name, flaky_commits\n",
    "hint": "Watch `test_api` on `c3` — it passed attempt 1 and failed attempt 2 (not a fail-then-pass flake)! Verify `MIN(CASE WHEN passed = 0 THEN attempt END) < MAX(CASE WHEN passed = 1 THEN attempt END)` per `(commit_sha, test_name)`.",
    "partial": {
      "concepts": [
        "Ordered Attempt Check",
        "GROUP BY + COUNT(DISTINCT)"
      ],
      "steps": [
        "Group by `commit_sha, test_name`.",
        "Keep pairs where `MIN(CASE WHEN passed=0 THEN attempt END) < MAX(CASE WHEN passed=1 THEN attempt END)`.",
        "Group by `test_name` and count `COUNT(*)`."
      ],
      "scaffold": "WITH flaky AS (\n  SELECT commit_sha, test_name\n  FROM test_runs\n  GROUP BY commit_sha, test_name\n  HAVING ___\n)\nSELECT test_name, COUNT(*) AS flaky_commits FROM flaky GROUP BY test_name ORDER BY flaky_commits DESC, test_name ASC;"
    },
    "solution": "WITH flaky AS (\n  SELECT commit_sha, test_name\n  FROM test_runs\n  GROUP BY commit_sha, test_name\n  HAVING MIN(CASE WHEN passed = 0 THEN attempt END) < MAX(CASE WHEN passed = 1 THEN attempt END)\n)\nSELECT test_name, COUNT(*) AS flaky_commits FROM flaky GROUP BY test_name ORDER BY flaky_commits DESC, test_name ASC;",
    "explanation": "Requiring the failure attempt number to precede the passing retry attempt accurately distinguishes retry flakes from regressions."
  },
  {
    "id": "sql-ops-m-06",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Security",
      "Sliding Window"
    ],
    "title": "Brute-Force SSH/Auth Login Burst Detection",
    "prompt": "From `auth_failures(ip_addr, attempted_at)` (`attempted_at` ISO timestamp), find every `ip_addr` that had at least `4` failed login attempts within any `5-minute` window (`300 seconds`). Return `ip_addr` and `max_5m_burst` (highest count in any 5-min window ending at an attempt), ordered by `max_5m_burst` DESC, `ip_addr` ASC.",
    "schemaSql": "CREATE TABLE auth_failures (ip_addr TEXT, attempted_at TEXT);\nINSERT INTO auth_failures VALUES\n('192.168.1.50','2026-03-01 10:00:00'),\n('192.168.1.50','2026-03-01 10:01:00'),\n('192.168.1.50','2026-03-01 10:03:00'),\n('192.168.1.50','2026-03-01 10:04:30'),\n('10.0.0.8','2026-03-01 10:00:00'),\n('10.0.0.8','2026-03-01 10:10:00'),\n('10.0.0.8','2026-03-01 10:20:00'),\n('10.0.0.8','2026-03-01 10:30:00');",
    "tables": [
      "auth_failures"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: ip_addr, max_5m_burst\n",
    "hint": "In SQLite, `RANGE BETWEEN` supports numeric offsets! Convert `attempted_at` to `unixepoch(attempted_at)` (`CAST(julianday(attempted_at)*86400 AS INT)` or `strftime('%s', attempted_at) * 1`), then `COUNT(*) OVER (PARTITION BY ip_addr ORDER BY ts_sec RANGE BETWEEN 300 PRECEDING AND CURRENT ROW)`!",
    "partial": {
      "concepts": [
        "RANGE BETWEEN 300 PRECEDING",
        "strftime('%s', ...)"
      ],
      "steps": [
        "Convert `attempted_at` to integer epoch seconds `CAST(strftime('%s', attempted_at) AS INT) AS ts`.",
        "Count `COUNT(*) OVER (PARTITION BY ip_addr ORDER BY ts RANGE BETWEEN 300 PRECEDING AND CURRENT ROW) AS burst`.",
        "Group by `ip_addr`, taking `MAX(burst)`, keeping `HAVING MAX(burst) >= 4`."
      ],
      "scaffold": "WITH w AS (\n  SELECT ip_addr,\n    COUNT(*) OVER (PARTITION BY ip_addr ORDER BY CAST(strftime('%s', attempted_at) AS INT) RANGE BETWEEN ___) AS burst\n  FROM auth_failures\n)\nSELECT ip_addr, MAX(burst) AS max_5m_burst\nFROM w GROUP BY ip_addr HAVING ___\nORDER BY max_5m_burst DESC, ip_addr ASC;"
    },
    "solution": "WITH w AS (\n  SELECT ip_addr,\n    COUNT(*) OVER (PARTITION BY ip_addr ORDER BY CAST(strftime('%s', attempted_at) AS INT) RANGE BETWEEN 300 PRECEDING AND CURRENT ROW) AS burst\n  FROM auth_failures\n)\nSELECT ip_addr, MAX(burst) AS max_5m_burst\nFROM w GROUP BY ip_addr HAVING MAX(burst) >= 4\nORDER BY max_5m_burst DESC, ip_addr ASC;",
    "explanation": "Numeric `RANGE BETWEEN 300 PRECEDING` computes true time-based sliding windows rather than fixed row counts."
  },
  {
    "id": "sql-ops-m-07",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Infrastructure",
      "Availability"
    ],
    "title": "Production Services Lacking Multi-AZ Redundancy",
    "prompt": "From `running_pods(service, env, zone, ready_cnt)`, find production (`env = 'prod'`) services whose total ready pods across all zones is `>= 2`, yet all ready pods (`ready_cnt > 0`) sit in only `1` distinct availability `zone`. Return `service` and `only_zone`, ordered by `service` ASC.",
    "schemaSql": "CREATE TABLE running_pods (service TEXT, env TEXT, zone TEXT, ready_cnt INT);\nINSERT INTO running_pods VALUES\n('api','prod','az-1',2),('api','prod','az-2',2),\n('auth','prod','az-1',3),('auth','prod','az-2',0),\n('cron','prod','az-3',1),\n('billing','staging','az-1',4);",
    "tables": [
      "running_pods"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, only_zone\n",
    "hint": "Filter `WHERE env = 'prod' AND ready_cnt > 0`, group by `service`, and check `HAVING SUM(ready_cnt) >= 2 AND COUNT(DISTINCT zone) = 1`.",
    "partial": {
      "concepts": [
        "Single-AZ SPOF Check",
        "COUNT(DISTINCT zone)"
      ],
      "steps": [
        "Filter `WHERE env = 'prod' AND ready_cnt > 0`.",
        "Group by `service`.",
        "Apply `HAVING SUM(ready_cnt) >= 2 AND COUNT(DISTINCT zone) = 1` and select `MIN(zone) AS only_zone`."
      ],
      "scaffold": "SELECT service, MIN(zone) AS only_zone\nFROM running_pods\nWHERE ___\nGROUP BY service\nHAVING ___\nORDER BY service ASC;"
    },
    "solution": "SELECT service, MIN(zone) AS only_zone\nFROM running_pods\nWHERE env = 'prod' AND ready_cnt > 0\nGROUP BY service\nHAVING SUM(ready_cnt) >= 2 AND COUNT(DISTINCT zone) = 1\nORDER BY service ASC;",
    "explanation": "Notice `auth` had `az-2` with `0` ready pods — filtering `ready_cnt > 0` prevents dead pods from masking a single-AZ failure domain!"
  },
  {
    "id": "sql-ops-m-08",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Security",
      "IAM"
    ],
    "title": "Detect IAM Role Privilege Escalation Events",
    "prompt": "From `iam_audit_log(user_id, changed_at, new_role)` where roles have hierarchy `'viewer' < 'editor' < 'admin'`, detect any change where a user's `new_role` became `'admin'` when their immediately preceding role was `'viewer'` or `'editor'`. Return `user_id`, `prev_role`, `new_role`, and `changed_at`, ordered by `changed_at` ASC.",
    "schemaSql": "CREATE TABLE iam_audit_log (user_id TEXT, changed_at TEXT, new_role TEXT);\nINSERT INTO iam_audit_log VALUES\n('u1','2026-03-01 09:00','viewer'),\n('u1','2026-03-02 11:00','admin'),\n('u2','2026-03-01 10:00','admin'),\n('u3','2026-03-01 12:00','editor'),\n('u3','2026-03-03 14:00','admin');",
    "tables": [
      "iam_audit_log"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: user_id, prev_role, new_role, changed_at\n",
    "hint": "Compute `LAG(new_role) OVER (PARTITION BY user_id ORDER BY changed_at) AS prev_role` and filter `WHERE new_role = 'admin' AND prev_role IN ('viewer', 'editor')`.",
    "partial": {
      "concepts": [
        "LAG()",
        "Audit Trail Monitoring"
      ],
      "steps": [
        "Compute `prev_role = LAG(new_role) OVER (PARTITION BY user_id ORDER BY changed_at)`.",
        "Filter `new_role = 'admin' AND prev_role IN ('viewer', 'editor')`.",
        "Order by `changed_at ASC`."
      ],
      "scaffold": "WITH r AS (\n  SELECT user_id, changed_at, new_role,\n    LAG(new_role) OVER (___) AS prev_role\n  FROM iam_audit_log\n)\nSELECT user_id, prev_role, new_role, changed_at\nFROM r WHERE ___\nORDER BY changed_at ASC;"
    },
    "solution": "WITH r AS (\n  SELECT user_id, changed_at, new_role,\n    LAG(new_role) OVER (PARTITION BY user_id ORDER BY changed_at) AS prev_role\n  FROM iam_audit_log\n)\nSELECT user_id, prev_role, new_role, changed_at\nFROM r WHERE new_role = 'admin' AND prev_role IN ('viewer', 'editor')\nORDER BY changed_at ASC;",
    "explanation": "Notice `u2` started directly as `'admin'` on initial provisioning (`prev_role IS NULL`), which isn't flagged as an escalation."
  },
  {
    "id": "sql-ops-m-09",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Terraform",
      "Drift"
    ],
    "title": "Infrastructure Drift Between Terraform State & Live Cloud",
    "prompt": "Compare `tf_desired(resource_id, instance_type)` and `live_cloud(resource_id, instance_type)`. Return all drifted, missing-from-live, or unmanaged-live resources with columns `resource_id` and `drift_status` (`'MODIFIED'`, `'MISSING_LIVE'`, or `'UNMANAGED'`). Order by `resource_id` ASC.",
    "schemaSql": "CREATE TABLE tf_desired (resource_id TEXT, instance_type TEXT);\nCREATE TABLE live_cloud (resource_id TEXT, instance_type TEXT);\nINSERT INTO tf_desired VALUES ('i-1','m5.large'),('i-2','c5.xlarge'),('i-3','t3.small');\nINSERT INTO live_cloud VALUES ('i-1','m5.large'),('i-2','c5.2xlarge'),('i-4','t3.micro');",
    "tables": [
      "tf_desired",
      "live_cloud"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: resource_id, drift_status\n",
    "hint": "Collect union of `resource_id`s, left join both `tf_desired` and `live_cloud`, and classify NULLs or unequal `instance_type`.",
    "partial": {
      "concepts": [
        "Full Diff Pattern",
        "CASE Classification"
      ],
      "steps": [
        "Build `keys` CTE with `UNION` of `resource_id` from both tables.",
        "Left join `tf_desired d` and `live_cloud l`.",
        "Classify `d IS NULL -> 'UNMANAGED'`, `l IS NULL -> 'MISSING_LIVE'`, `d.instance_type <> l.instance_type -> 'MODIFIED'`."
      ],
      "scaffold": "WITH keys AS (SELECT resource_id FROM tf_desired UNION SELECT resource_id FROM live_cloud)\nSELECT k.resource_id,\n  CASE\n    WHEN d.resource_id IS NULL THEN 'UNMANAGED'\n    WHEN l.resource_id IS NULL THEN 'MISSING_LIVE'\n    ELSE 'MODIFIED'\n  END AS drift_status\nFROM keys k\nLEFT JOIN tf_desired d ON k.resource_id = d.resource_id\nLEFT JOIN live_cloud l ON k.resource_id = l.resource_id\nWHERE ___\nORDER BY k.resource_id ASC;"
    },
    "solution": "WITH keys AS (SELECT resource_id FROM tf_desired UNION SELECT resource_id FROM live_cloud)\nSELECT k.resource_id,\n  CASE\n    WHEN d.resource_id IS NULL THEN 'UNMANAGED'\n    WHEN l.resource_id IS NULL THEN 'MISSING_LIVE'\n    ELSE 'MODIFIED'\n  END AS drift_status\nFROM keys k\nLEFT JOIN tf_desired d ON k.resource_id = d.resource_id\nLEFT JOIN live_cloud l ON k.resource_id = l.resource_id\nWHERE d.resource_id IS NULL OR l.resource_id IS NULL OR d.instance_type <> l.instance_type\nORDER BY k.resource_id ASC;",
    "explanation": "Full symmetric diffing identifies ClickOps manual overrides (`MODIFIED`), deleted instances (`MISSING_LIVE`), and shadow IT (`UNMANAGED`)."
  },
  {
    "id": "sql-ops-m-10",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "FinOps",
      "Window Functions"
    ],
    "title": "Month-over-Month Cloud Spend Spike Alert",
    "prompt": "From `cloud_billing(service, month, cost_usd)`, sum monthly cost per `(service, month)` and flag any month where a service's spend increased by more than `50%` compared to its immediately preceding month (`cost > 1.5 * prev_cost`). Return `service`, `month`, `prev_cost`, and `cost`, ordered by `service` ASC, `month` ASC.",
    "schemaSql": "CREATE TABLE cloud_billing (service TEXT, month TEXT, cost_usd REAL);\nINSERT INTO cloud_billing VALUES\n('eks','2026-01',1000),('eks','2026-02',1200),('eks','2026-03',2100),\n('s3','2026-01',500),('s3','2026-02',600),('s3','2026-03',750),\n('rds','2026-01',400),('rds','2026-01',400),('rds','2026-02',1300);",
    "tables": [
      "cloud_billing"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, month, prev_cost, cost\n",
    "hint": "Notice `rds` has TWO rows in `2026-01`! Aggregate `(service, month)` in a CTE first BEFORE calling `LAG(cost) OVER (PARTITION BY service ORDER BY month)`.",
    "partial": {
      "concepts": [
        "GROUP BY then LAG()",
        "FinOps Anomaly"
      ],
      "steps": [
        "CTE 1: Group by `service, month` summing `cost_usd`.",
        "CTE 2: Compute `LAG(cost) OVER (PARTITION BY service ORDER BY month)`.",
        "Filter `WHERE prev_cost IS NOT NULL AND cost > 1.5 * prev_cost`."
      ],
      "scaffold": "WITH m AS (\n  SELECT service, month, SUM(cost_usd) AS cost FROM cloud_billing GROUP BY service, month\n),\nw AS (\n  SELECT service, month, cost, LAG(cost) OVER (___) AS prev_cost FROM m\n)\nSELECT service, month, prev_cost, cost FROM w\nWHERE ___\nORDER BY service ASC, month ASC;"
    },
    "solution": "WITH m AS (\n  SELECT service, month, SUM(cost_usd) AS cost FROM cloud_billing GROUP BY service, month\n),\nw AS (\n  SELECT service, month, cost, LAG(cost) OVER (PARTITION BY service ORDER BY month) AS prev_cost FROM m\n)\nSELECT service, month, prev_cost, cost FROM w\nWHERE prev_cost IS NOT NULL AND cost > 1.5 * prev_cost\nORDER BY service ASC, month ASC;",
    "explanation": "Aggregating multiple line-items per billing month before computing `LAG()` prevents bogus spike alerts on multi-region services."
  },
  {
    "id": "sql-ops-m-11",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Incidents",
      "MTTR"
    ],
    "title": "Monthly MTTR Trend & P1 Incident Count",
    "prompt": "From `resolved_incidents(inc_id, severity, opened_at, resolved_at)`, compute for each `month = STRFTIME('%Y-%m', opened_at)`: `inc_count`, `p1_count` (where `severity = 'P1'`), and `mttr_min` (average minutes to resolve across all incidents in that month, rounded to 1 decimal). Order by `month` ASC.",
    "schemaSql": "CREATE TABLE resolved_incidents (inc_id INT, severity TEXT, opened_at TEXT, resolved_at TEXT);\nINSERT INTO resolved_incidents VALUES\n(1,'P1','2026-01-05 10:00:00','2026-01-05 10:40:00'),\n(2,'P2','2026-01-12 12:00:00','2026-01-12 14:00:00'),\n(3,'P1','2026-02-01 08:00:00','2026-02-01 08:20:00'),\n(4,'P1','2026-02-15 09:00:00','2026-02-15 09:40:00');",
    "tables": [
      "resolved_incidents"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: month, inc_count, p1_count, mttr_min\n",
    "hint": "Compute `STRFTIME('%Y-%m', opened_at)` as `month`, sum `severity = 'P1'`, and average `(julianday(resolved_at) - julianday(opened_at)) * 1440`.",
    "partial": {
      "concepts": [
        "MTTR",
        "STRFTIME()",
        "julianday()"
      ],
      "steps": [
        "Group by `STRFTIME('%Y-%m', opened_at)`.",
        "Calculate `COUNT(*)`, `SUM(CASE WHEN severity='P1' THEN 1 ELSE 0 END)`, and `ROUND(AVG((julianday(resolved_at)-julianday(opened_at))*1440), 1)`.",
        "Order by `month ASC`."
      ],
      "scaffold": "SELECT\n  STRFTIME('%Y-%m', opened_at) AS month,\n  COUNT(*) AS inc_count,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS p1_count,\n  ROUND(AVG((julianday(resolved_at) - julianday(opened_at)) * 1440), 1) AS mttr_min\nFROM resolved_incidents\nGROUP BY month\nORDER BY month ASC;"
    },
    "solution": "SELECT\n  STRFTIME('%Y-%m', opened_at) AS month,\n  COUNT(*) AS inc_count,\n  SUM(CASE WHEN severity = 'P1' THEN 1 ELSE 0 END) AS p1_count,\n  ROUND(AVG((julianday(resolved_at) - julianday(opened_at)) * 1440), 1) AS mttr_min\nFROM resolved_incidents\nGROUP BY month\nORDER BY month ASC;",
    "explanation": "Monthly MTTR + P1 severity tracking powers executive SRE operational reviews."
  },
  {
    "id": "sql-ops-m-12",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "CI/CD",
      "Window Functions"
    ],
    "title": "Slowest Stage Share Per CI Workflow",
    "prompt": "From `ci_stages(workflow_id, stage_name, duration_sec)`, find the single slowest `stage_name` per `workflow_id` (tie-break alphabetically) and its percentage of total workflow duration (`pct_of_workflow`, rounded to 1 decimal). Return `workflow_id`, `stage_name`, `duration_sec`, and `pct_of_workflow`, ordered by `workflow_id` ASC.",
    "schemaSql": "CREATE TABLE ci_stages (workflow_id INT, stage_name TEXT, duration_sec INT);\nINSERT INTO ci_stages VALUES\n(1,'lint',30),(1,'build',120),(1,'test',150),\n(2,'lint',20),(2,'build',180);",
    "tables": [
      "ci_stages"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: workflow_id, stage_name, duration_sec, pct_of_workflow\n",
    "hint": "Compute `SUM(duration_sec) OVER (PARTITION BY workflow_id)` alongside `ROW_NUMBER() OVER (PARTITION BY workflow_id ORDER BY duration_sec DESC, stage_name ASC)`.",
    "partial": {
      "concepts": [
        "Dual Window Functions",
        "CI Bottleneck"
      ],
      "steps": [
        "Compute workflow total duration via `SUM(duration_sec) OVER (PARTITION BY workflow_id)`.",
        "Assign `ROW_NUMBER() OVER (PARTITION BY workflow_id ORDER BY duration_sec DESC, stage_name ASC)`.",
        "Filter `rn = 1` and compute percentage."
      ],
      "scaffold": "WITH w AS (\n  SELECT workflow_id, stage_name, duration_sec,\n    SUM(duration_sec) OVER (PARTITION BY workflow_id) AS tot,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM ci_stages\n)\nSELECT workflow_id, stage_name, duration_sec, ROUND(100.0 * duration_sec / tot, 1) AS pct_of_workflow\nFROM w WHERE rn = 1 ORDER BY workflow_id ASC;"
    },
    "solution": "WITH w AS (\n  SELECT workflow_id, stage_name, duration_sec,\n    SUM(duration_sec) OVER (PARTITION BY workflow_id) AS tot,\n    ROW_NUMBER() OVER (PARTITION BY workflow_id ORDER BY duration_sec DESC, stage_name ASC) AS rn\n  FROM ci_stages\n)\nSELECT workflow_id, stage_name, duration_sec, ROUND(100.0 * duration_sec / tot, 1) AS pct_of_workflow\nFROM w WHERE rn = 1 ORDER BY workflow_id ASC;",
    "explanation": "Pinpointing which stage consumes >50% of CI wall time guides build caching and parallelization efforts."
  },
  {
    "id": "sql-ops-m-13",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Prometheus",
      "Counter Reset"
    ],
    "title": "Compute Positive Rate Deltas Handling Counter Resets",
    "prompt": "Prometheus monotonically increasing counters reset to 0 on pod restarts. From `http_counter(pod, scrape_ts, total_reqs)`, compute requests handled since the prior scrape (`delta_reqs`): if `total_reqs >= prev_reqs`, `total_reqs - prev_reqs`; if counter reset (`total_reqs < prev_reqs`), use `total_reqs`. Skip the first scrape (`prev_reqs IS NULL`). Sum `delta_reqs` per `pod` (`total_handled`), ordered by `pod` ASC.",
    "schemaSql": "CREATE TABLE http_counter (pod TEXT, scrape_ts TEXT, total_reqs INT);\nINSERT INTO http_counter VALUES\n('pod-a','10:00',100),('pod-a','10:01',160),('pod-a','10:02',25),('pod-a','10:03',90),\n('pod-b','10:00',500),('pod-b','10:01',650);",
    "tables": [
      "http_counter"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pod, total_handled\n",
    "hint": "Compute `LAG(total_reqs) OVER (PARTITION BY pod ORDER BY scrape_ts) AS prev` first; on `pod-a` `160->25` is a pod restart reset so delta is `25`, then `25->90` is `65` (`60 + 25 + 65 = 150`).",
    "partial": {
      "concepts": [
        "PromQL Counter Reset Logic",
        "LAG()"
      ],
      "steps": [
        "Fetch `LAG(total_reqs) OVER (PARTITION BY pod ORDER BY scrape_ts) AS prev`.",
        "Exclude `prev IS NULL`.",
        "Sum `CASE WHEN total_reqs >= prev THEN total_reqs - prev ELSE total_reqs END` per `pod`."
      ],
      "scaffold": "WITH d AS (\n  SELECT pod, total_reqs,\n    LAG(total_reqs) OVER (___) AS prev\n  FROM http_counter\n)\nSELECT pod,\n  SUM(CASE WHEN ___ THEN total_reqs - prev ELSE total_reqs END) AS total_handled\nFROM d WHERE ___"
    },
    "solution": "WITH d AS (\n  SELECT pod, total_reqs,\n    LAG(total_reqs) OVER (PARTITION BY pod ORDER BY scrape_ts) AS prev\n  FROM http_counter\n)\nSELECT pod,\n  SUM(CASE WHEN total_reqs >= prev THEN total_reqs - prev ELSE total_reqs END) AS total_handled\nFROM d WHERE prev IS NOT NULL GROUP BY pod ORDER BY pod ASC;",
    "explanation": "This is the exact semantics of Prometheus `increase()`/`rate()` counter-reset detection applied in SQL."
  },
  {
    "id": "sql-ops-m-14",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Security",
      "Key Rotation"
    ],
    "title": "Service Accounts With Stale Active API Keys (>90 Days)",
    "prompt": "Relative to `'2026-03-15'`, examine `service_keys(sa_name, key_id, status, created_at)`. Return `sa_name` and `oldest_active_days` for any service account that STILL has an `'active'` key older than `90` days (`julianday('2026-03-15') - julianday(created_at) > 90`), even if it also rotated a newer key. Order by `oldest_active_days` DESC.",
    "schemaSql": "CREATE TABLE service_keys (sa_name TEXT, key_id TEXT, status TEXT, created_at TEXT);\nINSERT INTO service_keys VALUES\n('etl-bot','k1','active','2025-11-01'),\n('etl-bot','k2','active','2026-03-01'),\n('ci-runner','k3','revoked','2025-01-01'),\n('ci-runner','k4','active','2026-02-01'),\n('ml-sync','k5','active','2025-12-01');",
    "tables": [
      "service_keys"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: sa_name, oldest_active_days\n",
    "hint": "Filter `WHERE status = 'active'` and compute `CAST(MAX(julianday('2026-03-15') - julianday(created_at)) AS INT)` per `sa_name`, keeping `> 90`.",
    "partial": {
      "concepts": [
        "MAX(age)",
        "HAVING",
        "Key Hygiene"
      ],
      "steps": [
        "Filter `WHERE status = 'active'`.",
        "Group by `sa_name` and compute `CAST(MAX(julianday('2026-03-15') - julianday(created_at)) AS INT)`.",
        "Filter `HAVING oldest_active_days > 90`."
      ],
      "scaffold": "SELECT sa_name,\n  CAST(MAX(julianday('2026-03-15') - julianday(created_at)) AS INT) AS oldest_active_days\nFROM service_keys\nWHERE ___\nGROUP BY sa_name\nHAVING ___\nORDER BY oldest_active_days DESC;"
    },
    "solution": "SELECT sa_name,\n  CAST(MAX(julianday('2026-03-15') - julianday(created_at)) AS INT) AS oldest_active_days\nFROM service_keys\nWHERE status = 'active'\nGROUP BY sa_name\nHAVING oldest_active_days > 90\nORDER BY oldest_active_days DESC;",
    "explanation": "Notice `etl-bot` created a new key `k2` in March, yet failed to revoke old key `k1` (`active`) — checking `MAX(age)` across active keys catches forgotten old keys."
  },
  {
    "id": "sql-ops-m-15",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Latency",
      "Rolling Baseline"
    ],
    "title": "API Latency Spikes > 2x Trailing 3-Sample Average",
    "prompt": "From `latency_series(ts, latency_ms)`, compute each point's trailing average over the 3 IMMEDIATELY preceding samples (`ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING`) as `prev3_avg`. Return points (excluding the first row where `prev3_avg IS NULL`) where `latency_ms > 2.0 * prev3_avg`, with `ts`, `latency_ms`, and `ROUND(prev3_avg, 1) AS prev3_avg`. Order by `ts` ASC.",
    "schemaSql": "CREATE TABLE latency_series (ts TEXT, latency_ms INT);\nINSERT INTO latency_series VALUES\n('10:00',20),('10:01',22),('10:02',18),('10:03',21),('10:04',85),('10:05',24),('10:06',22),('10:07',100);",
    "tables": [
      "latency_series"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: ts, latency_ms, prev3_avg\n",
    "hint": "Window frame `ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING` excludes the current spike sample itself from its own baseline!",
    "partial": {
      "concepts": [
        "ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING",
        "Anomaly Detection"
      ],
      "steps": [
        "Compute `AVG(latency_ms) OVER (ORDER BY ts ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING) AS prev3_avg`.",
        "Filter `WHERE prev3_avg IS NOT NULL AND latency_ms > 2.0 * prev3_avg`.",
        "Order by `ts ASC`."
      ],
      "scaffold": "WITH w AS (\n  SELECT ts, latency_ms,\n    AVG(latency_ms) OVER (ORDER BY ts ROWS BETWEEN ___) AS prev3_avg\n  FROM latency_series\n)\nSELECT ts, latency_ms, ROUND(prev3_avg, 1) AS prev3_avg\nFROM w\nWHERE ___\nORDER BY ts ASC;"
    },
    "solution": "WITH w AS (\n  SELECT ts, latency_ms,\n    AVG(latency_ms) OVER (ORDER BY ts ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING) AS prev3_avg\n  FROM latency_series\n)\nSELECT ts, latency_ms, ROUND(prev3_avg, 1) AS prev3_avg\nFROM w\nWHERE prev3_avg IS NOT NULL AND latency_ms > 2.0 * prev3_avg\nORDER BY ts ASC;",
    "explanation": "Excluding `CURRENT ROW` (`AND 1 PRECEDING`) prevents a large anomaly spike from polluting its own baseline average."
  },
  {
    "id": "sql-ops-m-16",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Kubernetes",
      "Scheduling"
    ],
    "title": "Nodes With Zero Scheduled Pods (Empty Capacity)",
    "prompt": "Compare `cluster_nodes(node_name, instance_type, hourly_cost)` against `pod_placements(pod_name, node_name, namespace)` ignoring `kube-system` daemonset pods! Return `node_name`, `instance_type`, and `hourly_cost` for nodes running ZERO non-`kube-system` pods, ordered by `hourly_cost` DESC.",
    "schemaSql": "CREATE TABLE cluster_nodes (node_name TEXT, instance_type TEXT, hourly_cost REAL);\nCREATE TABLE pod_placements (pod_name TEXT, node_name TEXT, namespace TEXT);\nINSERT INTO cluster_nodes VALUES ('n1','m5.large',0.10),('n2','c5.2xlarge',0.34),('n3','r5.xlarge',0.25);\nINSERT INTO pod_placements VALUES ('coredns-1','n1','kube-system'),('api-1','n1','prod'),('kube-proxy-2','n2','kube-system');",
    "tables": [
      "cluster_nodes",
      "pod_placements"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: node_name, instance_type, hourly_cost\n",
    "hint": "`n2` only runs `kube-system` and `n3` runs nothing at all — both should be returned! Put `p.namespace <> 'kube-system'` in the `LEFT JOIN ... ON` or `NOT EXISTS`.",
    "partial": {
      "concepts": [
        "NOT EXISTS",
        "DaemonSet Exclusion"
      ],
      "steps": [
        "Use `NOT EXISTS` checking `pod_placements p` for `p.node_name = n.node_name AND p.namespace <> 'kube-system'`.",
        "Order by `hourly_cost DESC`."
      ],
      "scaffold": "SELECT n.node_name, n.instance_type, n.hourly_cost\nFROM cluster_nodes n\nWHERE ___\n  SELECT 1 FROM pod_placements p\n  WHERE ___\n)\nORDER BY n.hourly_cost DESC;"
    },
    "solution": "SELECT n.node_name, n.instance_type, n.hourly_cost\nFROM cluster_nodes n\nWHERE NOT EXISTS (\n  SELECT 1 FROM pod_placements p\n  WHERE p.node_name = n.node_name AND p.namespace <> 'kube-system'\n)\nORDER BY n.hourly_cost DESC;",
    "explanation": "Karpenter / Cluster Autoscaler ignores `kube-system` DaemonSets when evaluating whether a node is idle and ready for scale-down."
  },
  {
    "id": "sql-ops-m-17",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "FinOps",
      "Reserved Instances"
    ],
    "title": "Unused Reserved Instance Capacity Audit",
    "prompt": "Compare `ri_commitments(instance_type, reserved_cnt)` against active `running_ec2(instance_id, instance_type)`. Return `instance_type`, `reserved_cnt`, `running_cnt`, and `wasted_cnt` (`reserved_cnt - running_cnt`) for types where `reserved_cnt > running_cnt`. Order by `wasted_cnt` DESC.",
    "schemaSql": "CREATE TABLE ri_commitments (instance_type TEXT, reserved_cnt INT);\nCREATE TABLE running_ec2 (instance_id TEXT, instance_type TEXT);\nINSERT INTO ri_commitments VALUES ('m5.large',5),('c5.xlarge',4),('r5.large',2);\nINSERT INTO running_ec2 VALUES ('i-1','m5.large'),('i-2','m5.large'),('i-3','c5.xlarge'),('i-4','c5.xlarge'),('i-5','c5.xlarge'),('i-6','c5.xlarge'),('i-7','c5.xlarge');",
    "tables": [
      "ri_commitments",
      "running_ec2"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: instance_type, reserved_cnt, running_cnt, wasted_cnt\n",
    "hint": "Left join `ri_commitments` to aggregated `running_ec2` counts (`COALESCE(..., 0)`) so types with `0` running instances like `r5.large` are included!",
    "partial": {
      "concepts": [
        "LEFT JOIN + Aggregated Subquery",
        "FinOps RI Waste"
      ],
      "steps": [
        "Count running instances per `instance_type` in a CTE.",
        "`LEFT JOIN` from `ri_commitments` using `COALESCE(running_cnt, 0)`.",
        "Keep `reserved_cnt > running_cnt`."
      ],
      "scaffold": "WITH run AS (\n  SELECT instance_type, COUNT(*) AS cnt FROM running_ec2 GROUP BY instance_type\n)\nSELECT r.instance_type, r.reserved_cnt, COALESCE(u.cnt, 0) AS running_cnt,\n  (r.reserved_cnt - COALESCE(u.cnt, 0)) AS wasted_cnt\nFROM ri_commitments r LEFT JOIN run u ON r.instance_type = u.instance_type\nWHERE ___\nORDER BY wasted_cnt DESC;"
    },
    "solution": "WITH run AS (\n  SELECT instance_type, COUNT(*) AS cnt FROM running_ec2 GROUP BY instance_type\n)\nSELECT r.instance_type, r.reserved_cnt, COALESCE(u.cnt, 0) AS running_cnt,\n  (r.reserved_cnt - COALESCE(u.cnt, 0)) AS wasted_cnt\nFROM ri_commitments r LEFT JOIN run u ON r.instance_type = u.instance_type\nWHERE r.reserved_cnt > COALESCE(u.cnt, 0)\nORDER BY wasted_cnt DESC;",
    "explanation": "`LEFT JOIN` ensures reserved instance commitments with zero active machines still surface as 100% wasted commitments."
  },
  {
    "id": "sql-ops-m-18",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Consecutive",
      "Healthchecks"
    ],
    "title": "Alerts Triggered by 3+ Consecutive Failed Healthchecks",
    "prompt": "From `probe_history(endpoint, seq, ok)` (`ok` is `1` or `0`), find every `endpoint` that experienced at least one streak of `>= 3` consecutive failed probes (`ok = 0`), along with its `max_fail_streak`. Order by `max_fail_streak` DESC, `endpoint` ASC.",
    "schemaSql": "CREATE TABLE probe_history (endpoint TEXT, seq INT, ok INT);\nINSERT INTO probe_history VALUES\n('/pay',1,1),('/pay',2,0),('/pay',3,0),('/pay',4,0),('/pay',5,0),('/pay',6,1),\n('/auth',1,0),('/auth',2,0),('/auth',3,1),('/auth',4,0),\n('/api',1,0),('/api',2,0),('/api',3,0);",
    "tables": [
      "probe_history"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: endpoint, max_fail_streak\n",
    "hint": "Compute `seq - ROW_NUMBER() OVER (PARTITION BY endpoint ORDER BY seq) AS grp` on `WHERE ok = 0` rows, count each `(endpoint, grp)`, then take `MAX(streak)` per `endpoint`!",
    "partial": {
      "concepts": [
        "Gaps & Islands",
        "MAX() over Islands"
      ],
      "steps": [
        "Filter `WHERE ok = 0` and compute `grp = seq - ROW_NUMBER() OVER (PARTITION BY endpoint ORDER BY seq)`.",
        "Group by `endpoint, grp` to get `COUNT(*) AS streak`.",
        "Group by `endpoint` taking `MAX(streak)` where `MAX(streak) >= 3`."
      ],
      "scaffold": "WITH islands AS (\n  SELECT endpoint, seq - ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS grp\n  FROM probe_history WHERE ___\n),\nstreaks AS (\n  SELECT endpoint, COUNT(*) AS streak FROM islands GROUP BY endpoint, grp\n)\nSELECT endpoint, MAX(streak) AS max_fail_streak\nFROM streaks GROUP BY endpoint HAVING ___\nORDER BY max_fail_streak DESC, endpoint ASC;"
    },
    "solution": "WITH islands AS (\n  SELECT endpoint, seq - ROW_NUMBER() OVER (PARTITION BY endpoint ORDER BY seq) AS grp\n  FROM probe_history WHERE ok = 0\n),\nstreaks AS (\n  SELECT endpoint, COUNT(*) AS streak FROM islands GROUP BY endpoint, grp\n)\nSELECT endpoint, MAX(streak) AS max_fail_streak\nFROM streaks GROUP BY endpoint HAVING MAX(streak) >= 3\nORDER BY max_fail_streak DESC, endpoint ASC;",
    "explanation": "Islands collapse arbitrary-length consecutive outage streaks into exact outage durations per endpoint."
  },
  {
    "id": "sql-ops-m-19",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "CI/CD",
      "Queue Time"
    ],
    "title": "CI Runner Queue Bottleneck Ratio",
    "prompt": "From `ci_jobs(runner_pool, queued_at, started_at, finished_at)`, compute average queue wait seconds (`avg_wait_s`) and average execution seconds (`avg_exec_s`), plus `wait_pct = ROUND(100.0 * SUM(wait) / SUM(wait + exec), 1)` per `runner_pool`. Order by `wait_pct` DESC.",
    "schemaSql": "CREATE TABLE ci_jobs (runner_pool TEXT, queued_at TEXT, started_at TEXT, finished_at TEXT);\nINSERT INTO ci_jobs VALUES\n('gpu','2026-03-01 10:00:00','2026-03-01 10:05:00','2026-03-01 10:15:00'),\n('gpu','2026-03-01 11:00:00','2026-03-01 11:03:00','2026-03-01 11:09:00'),\n('cpu','2026-03-01 10:00:00','2026-03-01 10:00:30','2026-03-01 10:05:30');",
    "tables": [
      "ci_jobs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: runner_pool, avg_wait_s, avg_exec_s, wait_pct\n",
    "hint": "Compute `wait_s` and `exec_s` per job in a CTE using `(julianday(...) - julianday(...)) * 86400`, then aggregate per `runner_pool`.",
    "partial": {
      "concepts": [
        "CTE Duration Breakdown",
        "Ratio of Sums"
      ],
      "steps": [
        "Compute `wait_s` (`started_at - queued_at`) and `exec_s` (`finished_at - started_at`) in seconds.",
        "Aggregate `ROUND(AVG(wait_s), 1)`, `ROUND(AVG(exec_s), 1)`, and `ROUND(100.0 * SUM(wait_s) / SUM(wait_s + exec_s), 1)`.",
        "Sort by `wait_pct DESC`."
      ],
      "scaffold": "WITH d AS (\n  SELECT runner_pool,\n    (julianday(started_at) - julianday(queued_at)) * 86400 AS wait_s,\n    (julianday(finished_at) - julianday(started_at)) * 86400 AS exec_s\n  FROM ci_jobs\n)\nSELECT runner_pool,\n  ROUND(___, ___), 1) AS avg_wait_s,\n  ROUND(___, ___), 1) AS avg_exec_s,\n  ROUND(___, ___) / SUM(wait_s + exec_s), 1) AS wait_pct\nFROM d GROUP BY ___"
    },
    "solution": "WITH d AS (\n  SELECT runner_pool,\n    (julianday(started_at) - julianday(queued_at)) * 86400 AS wait_s,\n    (julianday(finished_at) - julianday(started_at)) * 86400 AS exec_s\n  FROM ci_jobs\n)\nSELECT runner_pool,\n  ROUND(AVG(wait_s), 1) AS avg_wait_s,\n  ROUND(AVG(exec_s), 1) AS avg_exec_s,\n  ROUND(100.0 * SUM(wait_s) / SUM(wait_s + exec_s), 1) AS wait_pct\nFROM d GROUP BY runner_pool ORDER BY wait_pct DESC;",
    "explanation": "High `wait_pct` signals runner autoscaling starvation rather than slow tests."
  },
  {
    "id": "sql-ops-m-20",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Kubernetes",
      "Updates"
    ],
    "title": "Latest Deployment Rollout Version Per Service & Env",
    "prompt": "From `rollout_history(service, env, version, deployed_at, status)`, find the most recently `succeeded` (`status = 'succeeded'`) deployment per `(service, env)` (ordered by `deployed_at DESC`), and also return `failed_attempts_since` (how many `'failed'` deployments occurred for that `(service, env)` AFTER that succeeded deployment). Order by `service` ASC, `env` ASC.",
    "schemaSql": "CREATE TABLE rollout_history (service TEXT, env TEXT, version TEXT, deployed_at TEXT, status TEXT);\nINSERT INTO rollout_history VALUES\n('api','prod','v1.0','2026-03-01 10:00','succeeded'),\n('api','prod','v1.1','2026-03-02 10:00','succeeded'),\n('api','prod','v1.2','2026-03-03 10:00','failed'),\n('api','prod','v1.3','2026-03-04 10:00','failed'),\n('auth','prod','v2.0','2026-03-01 09:00','succeeded');",
    "tables": [
      "rollout_history"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, env, version, failed_attempts_since\n",
    "hint": "Find the latest `succeeded` row per `(service, env)` using `ROW_NUMBER()`, then count matching `failed` rows in `rollout_history` where `f.deployed_at > s.deployed_at`!",
    "partial": {
      "concepts": [
        "ROW_NUMBER() + Correlated Count / Join"
      ],
      "steps": [
        "CTE `latest_ok`: pick `rn = 1` per `(service, env)` where `status = 'succeeded'` ordered by `deployed_at DESC`.",
        "Left join `rollout_history f` where `f.status = 'failed' AND f.deployed_at > latest_ok.deployed_at`.",
        "Count `COUNT(f.version) AS failed_attempts_since`."
      ],
      "scaffold": "WITH ok AS (\n  SELECT service, env, version, deployed_at,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM rollout_history WHERE ___\n)\nSELECT o.service, o.env, o.version, COUNT(f.version) AS failed_attempts_since\nFROM ok o\nLEFT JOIN rollout_history f\n  ON o.service = f.service AND o.env = f.env AND f.status = 'failed' AND f.deployed_at > o.deployed_at\nWHERE ___\nGROUP BY o.service, o.env, o.version\nORDER BY o.service ASC, o.env ASC;"
    },
    "solution": "WITH ok AS (\n  SELECT service, env, version, deployed_at,\n    ROW_NUMBER() OVER (PARTITION BY service, env ORDER BY deployed_at DESC) AS rn\n  FROM rollout_history WHERE status = 'succeeded'\n)\nSELECT o.service, o.env, o.version, COUNT(f.version) AS failed_attempts_since\nFROM ok o\nLEFT JOIN rollout_history f\n  ON o.service = f.service AND o.env = f.env AND f.status = 'failed' AND f.deployed_at > o.deployed_at\nWHERE o.rn = 1\nGROUP BY o.service, o.env, o.version\nORDER BY o.service ASC, o.env ASC;",
    "explanation": "This gives GitOps dashboards both the currently running live version and how many failed rollouts are blocking promotion."
  },
  {
    "id": "sql-ops-m-21",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Logs",
      "Top-K"
    ],
    "title": "Top 2 Noisiest Pods Per Namespace",
    "prompt": "From `pod_logs(namespace, pod_name, error_lines)`, sum `error_lines` per `(namespace, pod_name)` and return the top 2 noisiest pods per `namespace` (`ROW_NUMBER()` breaking ties by `pod_name` ASC). Return `namespace`, `pod_name`, and `total_errors`, ordered by `namespace` ASC, `total_errors` DESC, `pod_name` ASC.",
    "schemaSql": "CREATE TABLE pod_logs (namespace TEXT, pod_name TEXT, error_lines INT);\nINSERT INTO pod_logs VALUES\n('prod','api-1',100),('prod','api-1',50),('prod','worker-1',200),('prod','cron-1',40),\n('data','spark-1',90),('data','flink-1',90),('data','dbt-1',30);",
    "tables": [
      "pod_logs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: namespace, pod_name, total_errors\n",
    "hint": "Aggregate `(namespace, pod_name)` first, then rank per `namespace` with `ORDER BY total_errors DESC, pod_name ASC`.",
    "partial": {
      "concepts": [
        "GROUP BY + ROW_NUMBER()",
        "Top-K Per Partition"
      ],
      "steps": [
        "Sum `error_lines` per `namespace, pod_name`.",
        "Assign `ROW_NUMBER() OVER (PARTITION BY namespace ORDER BY total_errors DESC, pod_name ASC)`.",
        "Filter `rn <= 2`."
      ],
      "scaffold": "WITH p AS (\n  SELECT namespace, pod_name, SUM(error_lines) AS total_errors FROM pod_logs GROUP BY namespace, pod_name\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn FROM p\n)\nSELECT namespace, pod_name, total_errors FROM r WHERE ___"
    },
    "solution": "WITH p AS (\n  SELECT namespace, pod_name, SUM(error_lines) AS total_errors FROM pod_logs GROUP BY namespace, pod_name\n),\nr AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY namespace ORDER BY total_errors DESC, pod_name ASC) AS rn FROM p\n)\nSELECT namespace, pod_name, total_errors FROM r WHERE rn <= 2 ORDER BY namespace ASC, total_errors DESC, pod_name ASC;",
    "explanation": "Tying `data` pods (`flink-1` and `spark-1`, both 90) demonstrates deterministic alphabetical tie-breaking."
  },
  {
    "id": "sql-ops-m-22",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "FinOps",
      "Spot vs On-Demand"
    ],
    "title": "Spot Adoption & Potential Savings Per Cluster",
    "prompt": "From `node_billing(cluster, capacity_type, cost_usd)` (`'spot'` vs `'on_demand'`), assume migrating 50% of `'on_demand'` spend to `'spot'` saves 60% on that migrated portion (`potential_savings = ROUND(0.5 * 0.6 * on_demand_cost, 2)`). Return `cluster`, `spot_pct` (percentage of total cost on spot, rounded to 1 decimal), and `potential_savings`, ordered by `potential_savings` DESC.",
    "schemaSql": "CREATE TABLE node_billing (cluster TEXT, capacity_type TEXT, cost_usd REAL);\nINSERT INTO node_billing VALUES\n('prod-us','on_demand',1000),('prod-us','spot',200),\n('ml-gpu','on_demand',2000),('ml-gpu','spot',3000),\n('staging','spot',400);",
    "tables": [
      "node_billing"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: cluster, spot_pct, potential_savings\n",
    "hint": "Compute `spot_cost` and `od_cost` via conditional `SUM(CASE ... ELSE 0 END)` per `cluster`.",
    "partial": {
      "concepts": [
        "Conditional SUM",
        "FinOps Estimation"
      ],
      "steps": [
        "Sum `spot` and `on_demand` spend per `cluster`.",
        "Compute `ROUND(100.0 * spot / (spot + od), 1) AS spot_pct`.",
        "Compute `ROUND(0.30 * od, 2) AS potential_savings`."
      ],
      "scaffold": "WITH c AS (\n  SELECT cluster,\n    SUM(CASE WHEN ___ THEN cost_usd ELSE 0 END) AS spot,\n    SUM(CASE WHEN ___ THEN cost_usd ELSE 0 END) AS od\n  FROM node_billing GROUP BY cluster\n)\nSELECT cluster, ROUND(100.0 * spot / (spot + od), 1) AS spot_pct, ROUND(0.30 * od, 2) AS potential_savings\nFROM c ORDER BY potential_savings DESC;"
    },
    "solution": "WITH c AS (\n  SELECT cluster,\n    SUM(CASE WHEN capacity_type = 'spot' THEN cost_usd ELSE 0 END) AS spot,\n    SUM(CASE WHEN capacity_type = 'on_demand' THEN cost_usd ELSE 0 END) AS od\n  FROM node_billing GROUP BY cluster\n)\nSELECT cluster, ROUND(100.0 * spot / (spot + od), 1) AS spot_pct, ROUND(0.30 * od, 2) AS potential_savings\nFROM c ORDER BY potential_savings DESC;",
    "explanation": "Combining spot ratio with absolute dollar savings surfaces high-leverage FinOps targets (`ml-gpu` has 60% spot yet still higher absolute savings than `prod-us`)."
  },
  {
    "id": "sql-ops-m-23",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Alerts",
      "Suppression"
    ],
    "title": "Compute Alert Noise During Scheduled Maintenance Windows",
    "prompt": "From `fired_alerts(alert_id, service, fired_at)` and `maint_windows(service, start_at, end_at)`, count for each `service` how many alerts fired INSIDE any maintenance window (`fired_at BETWEEN start_at AND end_at`) as `suppressed_cnt`, and how many fired OUTSIDE as `actionable_cnt`. Order by `service` ASC.",
    "schemaSql": "CREATE TABLE fired_alerts (alert_id INT, service TEXT, fired_at TEXT);\nCREATE TABLE maint_windows (service TEXT, start_at TEXT, end_at TEXT);\nINSERT INTO maint_windows VALUES ('db','2026-03-01 02:00','2026-03-01 04:00');\nINSERT INTO fired_alerts VALUES\n(1,'db','2026-03-01 02:30'),(2,'db','2026-03-01 03:45'),(3,'db','2026-03-01 09:00'),\n(4,'api','2026-03-01 02:30');",
    "tables": [
      "fired_alerts",
      "maint_windows"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, suppressed_cnt, actionable_cnt\n",
    "hint": "Use `EXISTS (SELECT 1 FROM maint_windows m WHERE m.service = a.service AND a.fired_at BETWEEN m.start_at AND m.end_at)` so overlapping maintenance windows can't double-count alerts!",
    "partial": {
      "concepts": [
        "EXISTS Temporal Check",
        "Alert Hygiene"
      ],
      "steps": [
        "Tag each alert using `CASE WHEN EXISTS (...) THEN 1 ELSE 0 END AS is_suppressed`.",
        "Group by `service`.",
        "Sum `is_suppressed` and `1 - is_suppressed`."
      ],
      "scaffold": "WITH tagged AS (\n  SELECT a.service,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM maint_windows m\n      WHERE ___\n    ) THEN 1 ELSE 0 END AS sup\n  FROM fired_alerts a\n)\nSELECT service, SUM(sup) AS suppressed_cnt, SUM(1 - sup) AS actionable_cnt\nFROM tagged GROUP BY service ORDER BY service ASC;"
    },
    "solution": "WITH tagged AS (\n  SELECT a.service,\n    CASE WHEN EXISTS (\n      SELECT 1 FROM maint_windows m\n      WHERE m.service = a.service AND a.fired_at BETWEEN m.start_at AND m.end_at\n    ) THEN 1 ELSE 0 END AS sup\n  FROM fired_alerts a\n)\nSELECT service, SUM(sup) AS suppressed_cnt, SUM(1 - sup) AS actionable_cnt\nFROM tagged GROUP BY service ORDER BY service ASC;",
    "explanation": "`EXISTS` handles services with multiple maintenance windows safely without duplicating alert rows."
  },
  {
    "id": "sql-ops-m-24",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Logging",
      "Percentiles"
    ],
    "title": "Approximate P95 Response Latency Per Service",
    "prompt": "Using `NTILE(20)` on `req_traces(service, ms)` (where bucket `20` holds the top 5% slowest requests, or exact `ROW_NUMBER` index `CEIL(0.95 * N)`): return each `service`'s exact 95th-percentile `p95_ms` defined as the value at rank `CAST((0.95 * cnt + 0.9999) AS INT)` when sorted by `ms ASC`. Order by `p95_ms` DESC.",
    "schemaSql": "CREATE TABLE req_traces (service TEXT, ms INT);\nINSERT INTO req_traces VALUES\n('api',10),('api',20),('api',30),('api',40),('api',50),\n('api',60),('api',70),('api',80),('api',90),('api',500),\n('db',5),('db',6),('db',7),('db',8),('db',40);",
    "tables": [
      "req_traces"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, p95_ms\n",
    "hint": "Assign `rn = ROW_NUMBER() OVER (PARTITION BY service ORDER BY ms ASC)` and `cnt = COUNT(*) OVER (PARTITION BY service)`. Nearest-rank P95 is where `rn = CAST(0.95 * cnt + 0.9999 AS INT)` (or `MIN(CASE WHEN 1.0 * rn / cnt >= 0.95 THEN ms END)`!).",
    "partial": {
      "concepts": [
        "Nearest-Rank Percentile",
        "ROW_NUMBER() + COUNT() OVER"
      ],
      "steps": [
        "Compute `rn = ROW_NUMBER() OVER (PARTITION BY service ORDER BY ms ASC)` and `cnt = COUNT(*) OVER (PARTITION BY service)`.",
        "Filter `WHERE 1.0 * rn / cnt >= 0.95` and take `MIN(ms)` per `service`!",
        "Order by `p95_ms` DESC."
      ],
      "scaffold": "WITH r AS (\n  SELECT service, ms,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn,\n    COUNT(*) OVER (PARTITION BY service) AS cnt\n  FROM req_traces\n)\nSELECT service, MIN(ms) AS p95_ms\nFROM r\nWHERE ___\nGROUP BY service\nORDER BY p95_ms DESC;"
    },
    "solution": "WITH r AS (\n  SELECT service, ms,\n    ROW_NUMBER() OVER (PARTITION BY service ORDER BY ms ASC) AS rn,\n    COUNT(*) OVER (PARTITION BY service) AS cnt\n  FROM req_traces\n)\nSELECT service, MIN(ms) AS p95_ms\nFROM r\nWHERE 1.0 * rn / cnt >= 0.95\nGROUP BY service\nORDER BY p95_ms DESC;",
    "explanation": "`MIN(ms)` where `1.0 * rn / cnt >= 0.95` implements the exact NIST nearest-rank percentile definition in pure ANSI SQL."
  },
  {
    "id": "sql-ops-m-25",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Kubernetes",
      "Memory Leak"
    ],
    "title": "Detect Monotonically Growing Pod Memory (Suspected Leak)",
    "prompt": "From `pod_mem_samples(pod_name, sample_idx, mem_mb)` (4 samples `1..4` per pod), find pods whose memory strictly increased at every consecutive sample (`mem_mb > prev_mem` for all samples after #1). Return `pod_name`, `start_mb`, and `end_mb`, ordered by `(end_mb - start_mb)` DESC.",
    "schemaSql": "CREATE TABLE pod_mem_samples (pod_name TEXT, sample_idx INT, mem_mb INT);\nINSERT INTO pod_mem_samples VALUES\n('worker-a',1,100),('worker-a',2,150),('worker-a',3,220),('worker-a',4,310),\n('worker-b',1,200),('worker-b',2,250),('worker-b',3,240),('worker-b',4,300),\n('api-a',1,120),('api-a',2,130),('api-a',3,140),('api-a',4,160);",
    "tables": [
      "pod_mem_samples"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pod_name, start_mb, end_mb\n",
    "hint": "Compute `LAG(mem_mb) OVER (PARTITION BY pod_name ORDER BY sample_idx)` and check `SUM(CASE WHEN prev_mem IS NOT NULL AND mem_mb <= prev_mem THEN 1 ELSE 0 END) = 0`!",
    "partial": {
      "concepts": [
        "LAG() Monotonic Check",
        "HAVING"
      ],
      "steps": [
        "Fetch `prev_mem = LAG(mem_mb) OVER (PARTITION BY pod_name ORDER BY sample_idx)`.",
        "Group by `pod_name` taking `MIN(mem_mb) AS start_mb` and `MAX(mem_mb) AS end_mb`.",
        "Filter `HAVING SUM(CASE WHEN prev_mem IS NOT NULL AND mem_mb <= prev_mem THEN 1 ELSE 0 END) = 0`."
      ],
      "scaffold": "WITH m AS (\n  SELECT pod_name, mem_mb,\n    LAG(mem_mb) OVER (___) AS prev_mem\n  FROM pod_mem_samples\n)\nSELECT pod_name, MIN(mem_mb) AS start_mb, MAX(mem_mb) AS end_mb\nFROM m\nGROUP BY pod_name\nHAVING ___\nORDER BY (end_mb - start_mb) DESC;"
    },
    "solution": "WITH m AS (\n  SELECT pod_name, mem_mb,\n    LAG(mem_mb) OVER (PARTITION BY pod_name ORDER BY sample_idx) AS prev_mem\n  FROM pod_mem_samples\n)\nSELECT pod_name, MIN(mem_mb) AS start_mb, MAX(mem_mb) AS end_mb\nFROM m\nGROUP BY pod_name\nHAVING SUM(CASE WHEN prev_mem IS NOT NULL AND mem_mb <= prev_mem THEN 1 ELSE 0 END) = 0\nORDER BY (end_mb - start_mb) DESC;",
    "explanation": "Checking zero non-increasing steps cleanly detects continuous memory leaks before an OOMKill occurs."
  },
  {
    "id": "sql-ops-m-26",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "DORA",
      "CI/CD"
    ],
    "title": "Weekly DORA Deployment Frequency Per Team",
    "prompt": "From `prod_deploys(deploy_id, team, deployed_at, status)` counting only `status = 'success'`, compute average successful deployments per active week (`deploys_per_week`, rounded to 2 decimals) per `team`, where week is `STRFTIME('%Y-%W', deployed_at)`. Return `team`, `total_success`, `active_weeks`, and `deploys_per_week`, ordered by `deploys_per_week` DESC.",
    "schemaSql": "CREATE TABLE prod_deploys (deploy_id INT, team TEXT, deployed_at TEXT, status TEXT);\nINSERT INTO prod_deploys VALUES\n(1,'checkout','2026-03-02','success'),(2,'checkout','2026-03-03','success'),\n(3,'checkout','2026-03-09','success'),(4,'checkout','2026-03-10','failed'),\n(5,'infra','2026-03-02','success'),(6,'infra','2026-03-16','success');",
    "tables": [
      "prod_deploys"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: team, total_success, active_weeks, deploys_per_week\n",
    "hint": "Filter `WHERE status = 'success'` and compute `COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at))` as `active_weeks`.",
    "partial": {
      "concepts": [
        "STRFTIME('%Y-%W')",
        "COUNT(DISTINCT ...)"
      ],
      "steps": [
        "Filter `WHERE status = 'success'`.",
        "Group by `team`.",
        "Divide `COUNT(*) * 1.0 / COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at))`."
      ],
      "scaffold": "SELECT team, COUNT(*) AS total_success,\n  COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at)) AS active_weeks,\n  ROUND(1.0 * COUNT(*) / COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at)), 2) AS deploys_per_week\nFROM prod_deploys WHERE ___"
    },
    "solution": "SELECT team, COUNT(*) AS total_success,\n  COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at)) AS active_weeks,\n  ROUND(1.0 * COUNT(*) / COUNT(DISTINCT STRFTIME('%Y-%W', deployed_at)), 2) AS deploys_per_week\nFROM prod_deploys WHERE status = 'success' GROUP BY team ORDER BY deploys_per_week DESC;",
    "explanation": "Excluding rolled-back/failed deploys gives a realistic DORA deployment velocity metric per team."
  },
  {
    "id": "sql-ops-m-27",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Canary",
      "Observability"
    ],
    "title": "Canary vs Baseline Error Rate Regression",
    "prompt": "From `canary_metrics(service, track, total_reqs, err_reqs)` (`track` is `'baseline'` or `'canary'`), compute error rate % (`100.0 * err_reqs / total_reqs`) for both tracks per `service`. Flag services where `canary_err_pct > baseline_err_pct + 0.50` (0.50 percentage points higher). Return `service`, `baseline_err_pct`, and `canary_err_pct` rounded to 2 decimals, ordered by `service` ASC.",
    "schemaSql": "CREATE TABLE canary_metrics (service TEXT, track TEXT, total_reqs INT, err_reqs INT);\nINSERT INTO canary_metrics VALUES\n('api','baseline',10000,20),('api','canary',1000,15),\n('auth','baseline',10000,50),('auth','canary',1000,6),\n('search','baseline',5000,10),('search','canary',500,1);",
    "tables": [
      "canary_metrics"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, baseline_err_pct, canary_err_pct\n",
    "hint": "Pivot `baseline` and `canary` error percentages per `service` using conditional `MAX(CASE WHEN track = ...)` or `SUM(...)`.",
    "partial": {
      "concepts": [
        "Canary Gate",
        "Conditional Pivot"
      ],
      "steps": [
        "Compute `100.0 * err_reqs / total_reqs` per `(service, track)`.",
        "Pivot `baseline_err_pct` and `canary_err_pct` by `service`.",
        "Keep `canary_err_pct > baseline_err_pct + 0.50`."
      ],
      "scaffold": "WITH rates AS (\n  SELECT service, track, 100.0 * err_reqs / total_reqs AS err_pct FROM canary_metrics\n),\np AS (\n  SELECT service,\n    ROUND(MAX(CASE WHEN ___ THEN err_pct END), 2) AS baseline_err_pct,\n    ROUND(MAX(CASE WHEN ___ THEN err_pct END), 2) AS canary_err_pct\n  FROM rates GROUP BY service\n)\nSELECT service, baseline_err_pct, canary_err_pct FROM p\nWHERE ___"
    },
    "solution": "WITH rates AS (\n  SELECT service, track, 100.0 * err_reqs / total_reqs AS err_pct FROM canary_metrics\n),\np AS (\n  SELECT service,\n    ROUND(MAX(CASE WHEN track='baseline' THEN err_pct END), 2) AS baseline_err_pct,\n    ROUND(MAX(CASE WHEN track='canary' THEN err_pct END), 2) AS canary_err_pct\n  FROM rates GROUP BY service\n)\nSELECT service, baseline_err_pct, canary_err_pct FROM p\nWHERE canary_err_pct > baseline_err_pct + 0.50 ORDER BY service ASC;",
    "explanation": "Automated canary gates compare normalized error percentages rather than raw error counts because canary receives a tiny traffic slice."
  },
  {
    "id": "sql-ops-m-28",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Kubernetes",
      "FinOps"
    ],
    "title": "Unmounted PersistentVolumeClaims (PVCs)",
    "prompt": "From `k8s_pvcs(namespace, pvc_name, size_gi)` and `pod_mounts(namespace, pod_name, pvc_name, phase)`, find PVCs that are NOT mounted by any pod with `phase = 'Running'`. Return `namespace`, `pvc_name`, and `size_gi`, ordered by `size_gi` DESC, `pvc_name` ASC.",
    "schemaSql": "CREATE TABLE k8s_pvcs (namespace TEXT, pvc_name TEXT, size_gi INT);\nCREATE TABLE pod_mounts (namespace TEXT, pod_name TEXT, pvc_name TEXT, phase TEXT);\nINSERT INTO k8s_pvcs VALUES ('data','pg-vol',500),('data','old-vol',200),('ml','cache-vol',100);\nINSERT INTO pod_mounts VALUES ('data','pg-0','pg-vol','Running'),('data','job-1','old-vol','Succeeded');",
    "tables": [
      "k8s_pvcs",
      "pod_mounts"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: namespace, pvc_name, size_gi\n",
    "hint": "Notice `old-vol` was mounted by a completed `Succeeded` job pod — check `NOT EXISTS` matching `namespace`, `pvc_name`, AND `phase = 'Running'`!",
    "partial": {
      "concepts": [
        "Composite NOT EXISTS",
        "K8s Storage Cleanup"
      ],
      "steps": [
        "Filter `k8s_pvcs p` where `NOT EXISTS (...)`.",
        "Inside `EXISTS`, match `m.namespace = p.namespace AND m.pvc_name = p.pvc_name AND m.phase = 'Running'`.",
        "Order by `size_gi DESC, pvc_name ASC`."
      ],
      "scaffold": "SELECT p.namespace, p.pvc_name, p.size_gi\nFROM k8s_pvcs p\nWHERE ___\n  SELECT 1 FROM pod_mounts m\n  WHERE ___\n)\nORDER BY p.size_gi DESC, p.pvc_name ASC;"
    },
    "solution": "SELECT p.namespace, p.pvc_name, p.size_gi\nFROM k8s_pvcs p\nWHERE NOT EXISTS (\n  SELECT 1 FROM pod_mounts m\n  WHERE m.namespace = p.namespace AND m.pvc_name = p.pvc_name AND m.phase = 'Running'\n)\nORDER BY p.size_gi DESC, p.pvc_name ASC;",
    "explanation": "Matching both `namespace` and `pvc_name` prevents cross-namespace name collisions when auditing unused cloud disks."
  },
  {
    "id": "sql-ops-m-29",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Databases",
      "Saturation"
    ],
    "title": "Database Connection Pool Saturation Alerts",
    "prompt": "From `pg_pool_metrics(db_cluster, ts, active_conns, max_conns)`, calculate `sat_pct = ROUND(100.0 * active_conns / max_conns, 1)`. Return clusters where the peak `sat_pct` reached `>= 85.0%` AND at least 2 samples exceeded `80.0%`. Return `db_cluster`, `peak_sat_pct`, and `high_samples`, ordered by `peak_sat_pct` DESC.",
    "schemaSql": "CREATE TABLE pg_pool_metrics (db_cluster TEXT, ts TEXT, active_conns INT, max_conns INT);\nINSERT INTO pg_pool_metrics VALUES\n('orders-db','10:00',82,100),('orders-db','10:01',91,100),\n('users-db','10:00',50,100),('users-db','10:01',90,100),\n('analytics-db','10:00',86,100),('analytics-db','10:01',88,100);",
    "tables": [
      "pg_pool_metrics"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: db_cluster, peak_sat_pct, high_samples\n",
    "hint": "Group by `db_cluster` and use `HAVING peak_sat_pct >= 85.0 AND high_samples >= 2`.",
    "partial": {
      "concepts": [
        "Compound HAVING",
        "Saturation Threshold"
      ],
      "steps": [
        "Compute `sat = 100.0 * active_conns / max_conns`.",
        "Group by `db_cluster`, taking `ROUND(MAX(sat), 1) AS peak_sat_pct` and `SUM(CASE WHEN sat > 80.0 THEN 1 ELSE 0 END) AS high_samples`.",
        "Apply `HAVING MAX(sat) >= 85.0 AND high_samples >= 2`."
      ],
      "scaffold": "SELECT db_cluster,\n  ROUND(MAX(100.0 * active_conns / max_conns), 1) AS peak_sat_pct,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS high_samples\nFROM pg_pool_metrics\nGROUP BY db_cluster\nHAVING ___\nORDER BY peak_sat_pct DESC;"
    },
    "solution": "SELECT db_cluster,\n  ROUND(MAX(100.0 * active_conns / max_conns), 1) AS peak_sat_pct,\n  SUM(CASE WHEN 100.0 * active_conns / max_conns > 80.0 THEN 1 ELSE 0 END) AS high_samples\nFROM pg_pool_metrics\nGROUP BY db_cluster\nHAVING MAX(100.0 * active_conns / max_conns) >= 85.0 AND high_samples >= 2\nORDER BY peak_sat_pct DESC;",
    "explanation": "Combining a peak threshold with a sustained sample count avoids waking on-call for single transient spikes."
  },
  {
    "id": "sql-ops-m-30",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Security",
      "LAG"
    ],
    "title": "Impossible Geo-Velocity SSH Logins",
    "prompt": "From `ssh_logins(username, country, login_ts)`, flag suspicious logins where the SAME `username` logs in from a DIFFERENT `country` within 60 minutes (`<= 60.0` min) of their immediately preceding login (`LAG`). Return `username`, `prev_country`, `country`, and `login_ts`, ordered by `login_ts` ASC.",
    "schemaSql": "CREATE TABLE ssh_logins (username TEXT, country TEXT, login_ts TEXT);\nINSERT INTO ssh_logins VALUES\n('alice','US','2026-03-01 10:00:00'),\n('alice','DE','2026-03-01 10:25:00'),\n('bob','US','2026-03-01 08:00:00'),\n('bob','JP','2026-03-01 20:00:00'),\n('carol','UK','2026-03-01 12:00:00'),\n('carol','UK','2026-03-01 12:10:00');",
    "tables": [
      "ssh_logins"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: username, prev_country, country, login_ts\n",
    "hint": "Use `LAG(country)` and `LAG(login_ts)` partitioned by `username` ordered by `login_ts`, then check `country <> prev_country AND (julianday(login_ts) - julianday(prev_ts)) * 1440 <= 60.0`.",
    "partial": {
      "concepts": [
        "Multi-Column LAG()",
        "SIEM Impossible Travel"
      ],
      "steps": [
        "Fetch `prev_country` and `prev_ts` via `LAG()` per `username`.",
        "Filter `prev_country IS NOT NULL AND country <> prev_country`.",
        "Add `AND (julianday(login_ts) - julianday(prev_ts)) * 1440 <= 60.0`."
      ],
      "scaffold": "WITH l AS (\n  SELECT username, country, login_ts,\n    LAG(country) OVER (___) AS prev_country,\n    LAG(login_ts) OVER (___) AS prev_ts\n  FROM ssh_logins\n)\nSELECT username, prev_country, country, login_ts\nFROM l\nWHERE ___\n  AND (julianday(login_ts) - julianday(prev_ts)) * 1440 <= 60.0\nORDER BY login_ts ASC;"
    },
    "solution": "WITH l AS (\n  SELECT username, country, login_ts,\n    LAG(country) OVER (PARTITION BY username ORDER BY login_ts) AS prev_country,\n    LAG(login_ts) OVER (PARTITION BY username ORDER BY login_ts) AS prev_ts\n  FROM ssh_logins\n)\nSELECT username, prev_country, country, login_ts\nFROM l\nWHERE prev_country IS NOT NULL AND country <> prev_country\n  AND (julianday(login_ts) - julianday(prev_ts)) * 1440 <= 60.0\nORDER BY login_ts ASC;",
    "explanation": "Impossible-travel SIEM rules catch compromised SSH credentials or unapproved VPN hopping."
  },
  {
    "id": "sql-ops-m-31",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Terraform",
      "Governance"
    ],
    "title": "Fragmented Terraform Module Versions Across Stacks",
    "prompt": "From `tf_module_usage(stack_name, module_name, module_version)`, identify modules deployed across >= 2 distinct `module_version`s. Return `module_name`, `version_count`, and `stack_count`, ordered by `version_count` DESC, `module_name` ASC.",
    "schemaSql": "CREATE TABLE tf_module_usage (stack_name TEXT, module_name TEXT, module_version TEXT);\nINSERT INTO tf_module_usage VALUES\n('prod-us','vpc','5.1.0'),('prod-eu','vpc','5.1.0'),('dev','vpc','5.4.0'),\n('prod-us','eks','19.0.0'),('prod-eu','eks','19.0.0'),\n('prod-us','rds','6.0.0'),('dev','rds','6.1.0'),('staging','rds','6.2.0');",
    "tables": [
      "tf_module_usage"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: module_name, version_count, stack_count\n",
    "hint": "Group by `module_name` using `COUNT(DISTINCT module_version)` and `COUNT(DISTINCT stack_name)`.",
    "partial": {
      "concepts": [
        "COUNT(DISTINCT ...)",
        "HAVING"
      ],
      "steps": [
        "Group by `module_name`.",
        "Count `COUNT(DISTINCT module_version)` and `COUNT(DISTINCT stack_name)`.",
        "Filter `HAVING COUNT(DISTINCT module_version) >= 2`."
      ],
      "scaffold": "SELECT module_name,\n  COUNT(DISTINCT module_version) AS version_count,\n  COUNT(DISTINCT stack_name) AS stack_count\nFROM tf_module_usage\nGROUP BY module_name\nHAVING ___\nORDER BY version_count DESC, module_name ASC;"
    },
    "solution": "SELECT module_name,\n  COUNT(DISTINCT module_version) AS version_count,\n  COUNT(DISTINCT stack_name) AS stack_count\nFROM tf_module_usage\nGROUP BY module_name\nHAVING COUNT(DISTINCT module_version) >= 2\nORDER BY version_count DESC, module_name ASC;",
    "explanation": "Tracking IaC module sprawl helps platform teams prioritize Renovate/Dependabot upgrades."
  },
  {
    "id": "sql-ops-m-32",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "On-Call",
      "Window Functions"
    ],
    "title": "On-Call Pager Load Deviation From Team Average",
    "prompt": "From `oncall_pages(engineer, pages_cnt)`, compare each engineer's `pages_cnt` to the overall team average (`team_avg`, rounded to 1 decimal) and compute `above_avg_pct = ROUND(100.0 * (pages_cnt - team_avg) / team_avg, 1)`. Return only engineers strictly above `team_avg`: `engineer`, `pages_cnt`, `team_avg`, `above_avg_pct`, ordered by `pages_cnt` DESC.",
    "schemaSql": "CREATE TABLE oncall_pages (engineer TEXT, pages_cnt INT);\nINSERT INTO oncall_pages VALUES ('alice',12),('bob',4),('carol',6),('dan',18);",
    "tables": [
      "oncall_pages"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: engineer, pages_cnt, team_avg, above_avg_pct\n",
    "hint": "Compute `AVG(pages_cnt * 1.0) OVER () AS team_avg` in a CTE before filtering `pages_cnt > team_avg`.",
    "partial": {
      "concepts": [
        "AVG() OVER ()",
        "On-Call Burnout"
      ],
      "steps": [
        "Compute `AVG(pages_cnt * 1.0) OVER () AS team_avg`.",
        "Filter `WHERE pages_cnt > team_avg`.",
        "Compute rounded `team_avg` and `above_avg_pct`."
      ],
      "scaffold": "WITH a AS (\n  SELECT engineer, pages_cnt, AVG(pages_cnt * 1.0) OVER () AS team_avg FROM oncall_pages\n)\nSELECT engineer, pages_cnt, ROUND(team_avg, 1) AS team_avg,\n  ROUND(100.0 * (pages_cnt - team_avg) / team_avg, 1) AS above_avg_pct\nFROM a WHERE ___"
    },
    "solution": "WITH a AS (\n  SELECT engineer, pages_cnt, AVG(pages_cnt * 1.0) OVER () AS team_avg FROM oncall_pages\n)\nSELECT engineer, pages_cnt, ROUND(team_avg, 1) AS team_avg,\n  ROUND(100.0 * (pages_cnt - team_avg) / team_avg, 1) AS above_avg_pct\nFROM a WHERE pages_cnt > team_avg ORDER BY pages_cnt DESC;",
    "explanation": "Monitoring page-load inequality prevents silent on-call burnout across primary rotation shifts."
  },
  {
    "id": "sql-ops-m-33",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Containers",
      "LAG"
    ],
    "title": "Detect Sudden Container Image Bloat (>30% Size Jump)",
    "prompt": "From `image_builds(repo, build_no, size_mb)`, compare each build to its immediately preceding build for the same `repo` (`LAG`). Return `repo`, `build_no`, `prev_mb`, `size_mb`, and `growth_pct` (rounded to 1 decimal) for builds where `size_mb > 1.3 * prev_mb`. Order by `growth_pct` DESC.",
    "schemaSql": "CREATE TABLE image_builds (repo TEXT, build_no INT, size_mb INT);\nINSERT INTO image_builds VALUES\n('api',1,100),('api',2,105),('api',3,160),\n('ml',1,800),('ml',2,1200),('ml',3,1250);",
    "tables": [
      "image_builds"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: repo, build_no, prev_mb, size_mb, growth_pct\n",
    "hint": "Compute `LAG(size_mb) OVER (PARTITION BY repo ORDER BY build_no)` and check `size_mb > 1.3 * prev_mb`.",
    "partial": {
      "concepts": [
        "LAG()",
        "CI Image Budget Gate"
      ],
      "steps": [
        "Compute `prev_mb = LAG(size_mb) OVER (PARTITION BY repo ORDER BY build_no)`.",
        "Filter `WHERE prev_mb IS NOT NULL AND size_mb > 1.3 * prev_mb`.",
        "Compute `ROUND(100.0 * (size_mb - prev_mb) / prev_mb, 1) AS growth_pct`."
      ],
      "scaffold": "WITH b AS (\n  SELECT repo, build_no, size_mb,\n    LAG(size_mb) OVER (___) AS prev_mb\n  FROM image_builds\n)\nSELECT repo, build_no, prev_mb, size_mb,\n  ROUND(100.0 * (size_mb - prev_mb) / prev_mb, 1) AS growth_pct\nFROM b WHERE ___\nORDER BY growth_pct DESC;"
    },
    "solution": "WITH b AS (\n  SELECT repo, build_no, size_mb,\n    LAG(size_mb) OVER (PARTITION BY repo ORDER BY build_no) AS prev_mb\n  FROM image_builds\n)\nSELECT repo, build_no, prev_mb, size_mb,\n  ROUND(100.0 * (size_mb - prev_mb) / prev_mb, 1) AS growth_pct\nFROM b WHERE prev_mb IS NOT NULL AND size_mb > 1.3 * prev_mb\nORDER BY growth_pct DESC;",
    "explanation": "Catching sudden Dockerfile bloat (like forgotten `.dockerignore` or dev packages) keeps cold-start pod pull times low."
  },
  {
    "id": "sql-ops-m-34",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Networking",
      "DNS"
    ],
    "title": "DNS NXDOMAIN Spike Per Client Subnet",
    "prompt": "From `dns_queries(subnet, rcode)` where `rcode` is `'NOERROR'` or `'NXDOMAIN'`, compute per `subnet` the `total_q`, `nx_q`, and `nx_pct` (rounded to 1 decimal). Return subnets with `total_q >= 4` AND `nx_pct >= 50.0`. Order by `nx_pct` DESC, `subnet` ASC.",
    "schemaSql": "CREATE TABLE dns_queries (subnet TEXT, rcode TEXT);\nINSERT INTO dns_queries VALUES\n('10.1.0.0/24','NOERROR'),('10.1.0.0/24','NXDOMAIN'),('10.1.0.0/24','NXDOMAIN'),('10.1.0.0/24','NXDOMAIN'),\n('10.2.0.0/24','NXDOMAIN'),('10.2.0.0/24','NXDOMAIN'),\n('10.3.0.0/24','NOERROR'),('10.3.0.0/24','NOERROR'),('10.3.0.0/24','NXDOMAIN'),('10.3.0.0/24','NOERROR');",
    "tables": [
      "dns_queries"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: subnet, total_q, nx_q, nx_pct\n",
    "hint": "Group by `subnet`, count total and `NXDOMAIN` rows, then filter `HAVING COUNT(*) >= 4 AND ROUND(...) >= 50.0`.",
    "partial": {
      "concepts": [
        "Conditional SUM",
        "HAVING Compound"
      ],
      "steps": [
        "Group by `subnet`.",
        "Calculate `COUNT(*) AS total_q`, `SUM(CASE WHEN rcode='NXDOMAIN' THEN 1 ELSE 0 END) AS nx_q`, and `ROUND(100.0 * nx_q / total_q, 1)`.",
        "Apply `HAVING` on both volume (`>= 4`) and percentage (`>= 50.0`)."
      ],
      "scaffold": "SELECT subnet, COUNT(*) AS total_q,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS nx_q,\n  ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) AS nx_pct\nFROM dns_queries GROUP BY subnet\nHAVING ___\nORDER BY nx_pct DESC, subnet ASC;"
    },
    "solution": "SELECT subnet, COUNT(*) AS total_q,\n  SUM(CASE WHEN rcode = 'NXDOMAIN' THEN 1 ELSE 0 END) AS nx_q,\n  ROUND(100.0 * SUM(CASE WHEN rcode = 'NXDOMAIN' THEN 1 ELSE 0 END) / COUNT(*), 1) AS nx_pct\nFROM dns_queries GROUP BY subnet\nHAVING total_q >= 4 AND nx_pct >= 50.0\nORDER BY nx_pct DESC, subnet ASC;",
    "explanation": "High `NXDOMAIN` ratios with meaningful volume often reveal misconfigured Kubernetes `ndots:5` search paths or DGA malware."
  },
  {
    "id": "sql-ops-m-35",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "FinOps",
      "Networking"
    ],
    "title": "Costly NAT Gateways With Negligible Traffic",
    "prompt": "Each NAT gateway in `nat_gateways(nat_id, vpc_id, hourly_fixed, gb_processed)` costs `$32.40` base monthly (`hourly_fixed`) plus `$0.045/GB`. Find gateways where total monthly cost (`base + data`) is at least `90%` fixed waste (`gb_processed * 0.045 < 0.10 * total_cost`), returning `nat_id`, `vpc_id`, and `total_cost` rounded to 2 decimals. Order by `total_cost` DESC.",
    "schemaSql": "CREATE TABLE nat_gateways (nat_id TEXT, vpc_id TEXT, hourly_fixed REAL, gb_processed REAL);\nINSERT INTO nat_gateways VALUES\n('nat-1','vpc-prod',32.40,2000.0),\n('nat-2','vpc-dev',32.40,10.0),\n('nat-3','vpc-sandbox',32.40,0.0);",
    "tables": [
      "nat_gateways"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: nat_id, vpc_id, total_cost\n",
    "hint": "Compute `data_cost = gb_processed * 0.045` and `total_cost = hourly_fixed + data_cost` in a CTE, then filter `data_cost < 0.10 * total_cost`.",
    "partial": {
      "concepts": [
        "CTE Calculated Metrics",
        "FinOps Waste"
      ],
      "steps": [
        "Compute `hourly_fixed + gb_processed * 0.045 AS total_cost` and `gb_processed * 0.045 AS data_cost`.",
        "Filter `WHERE data_cost < 0.10 * total_cost`.",
        "Round `total_cost` to 2 decimals and order DESC."
      ],
      "scaffold": "WITH c AS (\n  SELECT nat_id, vpc_id, gb_processed * 0.045 AS data_cost, (hourly_fixed + gb_processed * 0.045) AS total_cost\n  FROM nat_gateways\n)\nSELECT nat_id, vpc_id, ROUND(total_cost, 2) AS total_cost\nFROM c WHERE ___"
    },
    "solution": "WITH c AS (\n  SELECT nat_id, vpc_id, gb_processed * 0.045 AS data_cost, (hourly_fixed + gb_processed * 0.045) AS total_cost\n  FROM nat_gateways\n)\nSELECT nat_id, vpc_id, ROUND(total_cost, 2) AS total_cost\nFROM c WHERE data_cost < 0.10 * total_cost ORDER BY total_cost DESC;",
    "explanation": "Idle dev/sandbox NAT Gateways incur flat hourly charges around the clock even when carrying almost zero traffic."
  },
  {
    "id": "sql-ops-m-36",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "CI/CD",
      "Caching"
    ],
    "title": "CI Duration Difference: Cache Hit vs Cache Miss",
    "prompt": "From `build_timings(repo, cache_hit, sec)` (`cache_hit` is 1 or 0), for repos that have BOTH cache hits and cache misses, compute `avg_hit_s`, `avg_miss_s`, and `seconds_saved = ROUND(avg_miss_s - avg_hit_s, 1)`. Order by `seconds_saved` DESC.",
    "schemaSql": "CREATE TABLE build_timings (repo TEXT, cache_hit INT, sec INT);\nINSERT INTO build_timings VALUES\n('web',1,40),('web',1,50),('web',0,180),('web',0,200),\n('api',1,60),('api',0,110),\n('docs',1,20),('docs',1,25);",
    "tables": [
      "build_timings"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: repo, avg_hit_s, avg_miss_s, seconds_saved\n",
    "hint": "Compute conditional averages `AVG(CASE WHEN cache_hit = 1 THEN sec END)` and `AVG(CASE WHEN cache_hit = 0 THEN sec END)` per `repo`, filtering out repos where either is `NULL`.",
    "partial": {
      "concepts": [
        "Conditional AVG()",
        "HAVING IS NOT NULL"
      ],
      "steps": [
        "Group by `repo`.",
        "Compute `avg_hit` and `avg_miss` via `AVG(CASE WHEN ...)`.",
        "Filter `HAVING avg_hit IS NOT NULL AND avg_miss IS NOT NULL`."
      ],
      "scaffold": "WITH a AS (\n  SELECT repo,\n    AVG(CASE WHEN ___ THEN sec END) AS hit_s,\n    AVG(CASE WHEN ___ THEN sec END) AS miss_s\n  FROM build_timings GROUP BY repo\n)\nSELECT repo, ROUND(hit_s, 1) AS avg_hit_s, ROUND(miss_s, 1) AS avg_miss_s,\n  ROUND(miss_s - hit_s, 1) AS seconds_saved\nFROM a WHERE ___"
    },
    "solution": "WITH a AS (\n  SELECT repo,\n    AVG(CASE WHEN cache_hit = 1 THEN sec END) AS hit_s,\n    AVG(CASE WHEN cache_hit = 0 THEN sec END) AS miss_s\n  FROM build_timings GROUP BY repo\n)\nSELECT repo, ROUND(hit_s, 1) AS avg_hit_s, ROUND(miss_s, 1) AS avg_miss_s,\n  ROUND(miss_s - hit_s, 1) AS seconds_saved\nFROM a WHERE hit_s IS NOT NULL AND miss_s IS NOT NULL ORDER BY seconds_saved DESC;",
    "explanation": "Measuring exact time saved by CI dependency caching justifies cache storage sizing per repo."
  },
  {
    "id": "sql-ops-m-37",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Cron",
      "Completeness"
    ],
    "title": "Silent Zombie CronJobs Missing Recent Runs",
    "prompt": "Compare `cron_defs(job_name, enabled)` against `cron_runs(job_name, ran_at)` relative to `'2026-03-10 00:00:00'`. Find every `enabled = 1` cron job that has ZERO runs within the past 48 hours (`ran_at >= DATETIME('2026-03-10 00:00:00', '-48 hours')`). Return `job_name` and `last_ran_at` (`NULL` if never ran), ordered by `job_name` ASC.",
    "schemaSql": "CREATE TABLE cron_defs (job_name TEXT, enabled INT);\nCREATE TABLE cron_runs (job_name TEXT, ran_at TEXT);\nINSERT INTO cron_defs VALUES ('backup-db',1),('rotate-logs',1),('legacy-sync',0),('prune-tmp',1);\nINSERT INTO cron_runs VALUES\n('backup-db','2026-03-09 12:00:00'),\n('rotate-logs','2026-03-07 20:00:00'),\n('legacy-sync','2026-02-01 00:00:00');",
    "tables": [
      "cron_defs",
      "cron_runs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: job_name, last_ran_at\n",
    "hint": "Left join `cron_defs d` to `cron_runs r`, group by `d.job_name`, compute `MAX(r.ran_at) AS last_ran_at`, and filter `HAVING last_ran_at IS NULL OR last_ran_at < DATETIME('2026-03-10 00:00:00', '-48 hours')`!",
    "partial": {
      "concepts": [
        "LEFT JOIN + MAX()",
        "HAVING Stale Check"
      ],
      "steps": [
        "Filter `WHERE d.enabled = 1`.",
        "Left join `cron_runs r` and group by `d.job_name`.",
        "Filter `HAVING MAX(r.ran_at) IS NULL OR MAX(r.ran_at) < DATETIME('2026-03-10 00:00:00', '-48 hours')`."
      ],
      "scaffold": "SELECT d.job_name, MAX(r.ran_at) AS last_ran_at\nFROM cron_defs d\nLEFT JOIN cron_runs r ON d.job_name = r.job_name\nWHERE ___\nGROUP BY d.job_name\nHAVING ___\nORDER BY d.job_name ASC;"
    },
    "solution": "SELECT d.job_name, MAX(r.ran_at) AS last_ran_at\nFROM cron_defs d\nLEFT JOIN cron_runs r ON d.job_name = r.job_name\nWHERE d.enabled = 1\nGROUP BY d.job_name\nHAVING last_ran_at IS NULL OR last_ran_at < DATETIME('2026-03-10 00:00:00', '-48 hours')\nORDER BY d.job_name ASC;",
    "explanation": "Detecting dead-man's-switch misses catches cron controllers that silently stopped scheduling jobs."
  },
  {
    "id": "sql-ops-m-38",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Security",
      "CASE"
    ],
    "title": "Secret Rotation Urgency Summary",
    "prompt": "Relative to `'2026-03-01'`, bucket secrets in `vault_secrets(secret_id, expires_on)` into `'EXPIRED'` (`expires_on < '2026-03-01'`), `'CRITICAL_7D'` (`0 to 7 days`), `'SOON_30D'` (`8 to 30 days`), and `'OK'` (`> 30 days`). Return `urgency`, `secret_cnt`, ordered by `CASE urgency WHEN 'EXPIRED' THEN 1 WHEN 'CRITICAL_7D' THEN 2 WHEN 'SOON_30D' THEN 3 ELSE 4 END`.",
    "schemaSql": "CREATE TABLE vault_secrets (secret_id TEXT, expires_on TEXT);\nINSERT INTO vault_secrets VALUES\n('s1','2026-02-20'),('s2','2026-03-01'),('s3','2026-03-08'),\n('s4','2026-03-20'),('s5','2026-05-01'),('s6','2026-02-28');",
    "tables": [
      "vault_secrets"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: urgency, secret_cnt\n",
    "hint": "Compute `days = CAST(julianday(expires_on) - julianday('2026-03-01') AS INT)` in a CTE, classify `urgency`, group, and order by custom `CASE` priority.",
    "partial": {
      "concepts": [
        "CTE + CASE Buckets",
        "Custom Sort Order"
      ],
      "steps": [
        "Calculate `days = CAST(julianday(expires_on) - julianday('2026-03-01') AS INT)`.",
        "Assign `urgency` buckets (`< 0`, `<= 7`, `<= 30`, `ELSE 'OK'`).",
        "Group by `urgency` and sort by severity rank."
      ],
      "scaffold": "WITH b AS (\n  SELECT CASE\n    WHEN julianday(expires_on) < julianday('2026-03-01') THEN 'EXPIRED'\n    WHEN julianday(expires_on) <= julianday('2026-03-08') THEN 'CRITICAL_7D'\n    WHEN julianday(expires_on) <= julianday('2026-03-31') THEN 'SOON_30D'\n    ELSE 'OK' END AS urgency\n  FROM vault_secrets\n)\nSELECT urgency, COUNT(*) AS secret_cnt FROM b GROUP BY urgency\nORDER BY CASE urgency WHEN ___ THEN 1 WHEN ___ THEN 2 WHEN ___ THEN 3 ELSE 4 END;"
    },
    "solution": "WITH b AS (\n  SELECT CASE\n    WHEN julianday(expires_on) < julianday('2026-03-01') THEN 'EXPIRED'\n    WHEN julianday(expires_on) <= julianday('2026-03-08') THEN 'CRITICAL_7D'\n    WHEN julianday(expires_on) <= julianday('2026-03-31') THEN 'SOON_30D'\n    ELSE 'OK' END AS urgency\n  FROM vault_secrets\n)\nSELECT urgency, COUNT(*) AS secret_cnt FROM b GROUP BY urgency\nORDER BY CASE urgency WHEN 'EXPIRED' THEN 1 WHEN 'CRITICAL_7D' THEN 2 WHEN 'SOON_30D' THEN 3 ELSE 4 END;",
    "explanation": "Using a `CASE` sort expression puts operational severity in logical priority instead of alphabetical order."
  },
  {
    "id": "sql-ops-m-39",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "pgexercises",
    "tags": [
      "Architecture",
      "Graph"
    ],
    "title": "High Fan-Out & Fan-In Service Coupling",
    "prompt": "From `service_calls(caller, callee)` (distinct edges), compute each service's `fan_out` (number of services it calls) and `fan_in` (number of services calling it). Return all services appearing anywhere in `service_calls` with `service`, `fan_out`, and `fan_in`, ordered by `(fan_out + fan_in)` DESC, `service` ASC.",
    "schemaSql": "CREATE TABLE service_calls (caller TEXT, callee TEXT);\nINSERT INTO service_calls VALUES\n('gateway','auth'),('gateway','orders'),('gateway','search'),\n('orders','db'),('auth','db'),('search','elastic');",
    "tables": [
      "service_calls"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, fan_out, fan_in\n",
    "hint": "Collect all distinct nodes (`caller UNION callee`), then join aggregated `fan_out` and `fan_in` counts using `COALESCE(..., 0)`.",
    "partial": {
      "concepts": [
        "Graph Degree Centrality",
        "UNION + Dual LEFT JOIN"
      ],
      "steps": [
        "Build `nodes` CTE via `SELECT caller AS service FROM service_calls UNION SELECT callee FROM service_calls`.",
        "Aggregate `fan_out` per `caller` and `fan_in` per `callee`.",
        "Left join both onto `nodes`."
      ],
      "scaffold": "WITH nodes AS (SELECT caller AS service FROM service_calls UNION SELECT callee FROM service_calls),\nout_deg AS (SELECT caller, COUNT(*) AS fan_out FROM service_calls GROUP BY ___\nin_deg AS (SELECT callee, COUNT(*) AS fan_in FROM service_calls GROUP BY ___\nSELECT n.service, COALESCE(o.fan_out, 0) AS fan_out, COALESCE(i.fan_in, 0) AS fan_in\nFROM nodes n\nLEFT JOIN out_deg o ON n.service = o.caller\nLEFT JOIN in_deg i ON n.service = i.callee\nORDER BY (fan_out + fan_in) DESC, n.service ASC;"
    },
    "solution": "WITH nodes AS (SELECT caller AS service FROM service_calls UNION SELECT callee FROM service_calls),\nout_deg AS (SELECT caller, COUNT(*) AS fan_out FROM service_calls GROUP BY caller),\nin_deg AS (SELECT callee, COUNT(*) AS fan_in FROM service_calls GROUP BY callee)\nSELECT n.service, COALESCE(o.fan_out, 0) AS fan_out, COALESCE(i.fan_in, 0) AS fan_in\nFROM nodes n\nLEFT JOIN out_deg o ON n.service = o.caller\nLEFT JOIN in_deg i ON n.service = i.callee\nORDER BY (fan_out + fan_in) DESC, n.service ASC;",
    "explanation": "High `fan_in` nodes (`db`) represent critical shared failure domains; high `fan_out` nodes (`gateway`) suffer cascading dependency latency."
  },
  {
    "id": "sql-ops-m-40",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Kubernetes",
      "OOMKill"
    ],
    "title": "OOMKilled Workloads & Recommended Memory Limit",
    "prompt": "From `oom_events(deployment, mem_limit_mb, peak_rss_mb)`, find deployments with `>= 2` OOMKills, compute `current_limit` (latest or `MAX(mem_limit_mb)`), and suggest `recommended_mb = CAST(ROUND(MAX(peak_rss_mb) * 1.25) AS INT)`. Return `deployment`, `oom_count`, `current_limit`, and `recommended_mb`, ordered by `oom_count` DESC, `deployment` ASC.",
    "schemaSql": "CREATE TABLE oom_events (deployment TEXT, mem_limit_mb INT, peak_rss_mb INT);\nINSERT INTO oom_events VALUES\n('etl-worker',512,512),('etl-worker',512,540),('etl-worker',512,560),\n('cache-proxy',256,260),\n('pdf-gen',1024,1100),('pdf-gen',1024,1080);",
    "tables": [
      "oom_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: deployment, oom_count, current_limit, recommended_mb\n",
    "hint": "Group by `deployment`, filter `HAVING COUNT(*) >= 2`, and multiply `MAX(peak_rss_mb) * 1.25`.",
    "partial": {
      "concepts": [
        "HAVING",
        "Capacity Sizing"
      ],
      "steps": [
        "Group by `deployment`.",
        "Filter `HAVING COUNT(*) >= 2`.",
        "Compute `MAX(mem_limit_mb)` and `CAST(ROUND(MAX(peak_rss_mb) * 1.25) AS INT)`."
      ],
      "scaffold": "SELECT deployment, COUNT(*) AS oom_count, MAX(mem_limit_mb) AS current_limit,\n  CAST(ROUND(MAX(peak_rss_mb) * 1.25) AS INT) AS recommended_mb\nFROM oom_events\nGROUP BY deployment\nHAVING ___\nORDER BY oom_count DESC, deployment ASC;"
    },
    "solution": "SELECT deployment, COUNT(*) AS oom_count, MAX(mem_limit_mb) AS current_limit,\n  CAST(ROUND(MAX(peak_rss_mb) * 1.25) AS INT) AS recommended_mb\nFROM oom_events\nGROUP BY deployment\nHAVING COUNT(*) >= 2\nORDER BY oom_count DESC, deployment ASC;",
    "explanation": "Adding a 25% safety buffer above observed peak RSS eliminates recurring `OOMKilled` pod crashloops."
  },
  {
    "id": "sql-ops-m-41",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Load Balancer",
      "Availability"
    ],
    "title": "Target Groups Below Minimum Healthy Capacity",
    "prompt": "From `alb_targets(target_group, instance_id, health_state)` (`'healthy'` vs `'unhealthy'`), find target groups where less than `50%` of registered targets are `'healthy'`. Return `target_group`, `healthy_cnt`, `total_cnt`, and `healthy_pct` rounded to 1 decimal. Order by `healthy_pct` ASC, `target_group` ASC.",
    "schemaSql": "CREATE TABLE alb_targets (target_group TEXT, instance_id TEXT, health_state TEXT);\nINSERT INTO alb_targets VALUES\n('tg-api','i1','healthy'),('tg-api','i2','unhealthy'),('tg-api','i3','unhealthy'),\n('tg-web','i4','healthy'),('tg-web','i5','unhealthy'),\n('tg-auth','i6','unhealthy'),('tg-auth','i7','unhealthy');",
    "tables": [
      "alb_targets"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: target_group, healthy_cnt, total_cnt, healthy_pct\n",
    "hint": "Watch `tg-web`: 1 of 2 is `50.0%`, which is NOT `< 50.0`! Filter strictly `healthy_pct < 50.0`.",
    "partial": {
      "concepts": [
        "Conditional SUM",
        "HAVING < 50.0"
      ],
      "steps": [
        "Group by `target_group`.",
        "Compute `healthy_cnt`, `COUNT(*) AS total_cnt`, and `ROUND(100.0 * healthy_cnt / total_cnt, 1) AS healthy_pct`.",
        "Filter `HAVING 100.0 * healthy_cnt / total_cnt < 50.0`."
      ],
      "scaffold": "SELECT target_group,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS healthy_cnt,\n  COUNT(*) AS total_cnt,\n  ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) AS healthy_pct\nFROM alb_targets GROUP BY target_group\nHAVING ___\nORDER BY healthy_pct ASC, target_group ASC;"
    },
    "solution": "SELECT target_group,\n  SUM(CASE WHEN health_state = 'healthy' THEN 1 ELSE 0 END) AS healthy_cnt,\n  COUNT(*) AS total_cnt,\n  ROUND(100.0 * SUM(CASE WHEN health_state = 'healthy' THEN 1 ELSE 0 END) / COUNT(*), 1) AS healthy_pct\nFROM alb_targets GROUP BY target_group\nHAVING healthy_pct < 50.0\nORDER BY healthy_pct ASC, target_group ASC;",
    "explanation": "Catching degraded ALB target pools below 50% capacity prevents fail-open cascading overload on remaining healthy targets."
  },
  {
    "id": "sql-ops-m-42",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Logging",
      "FinOps"
    ],
    "title": "Top Log Ingestion Cost Drivers & Share",
    "prompt": "Datadog/Splunk charges `$0.10` per GB ingested. From `log_ingestion(namespace, dt, gb_ingested)`, compute per `namespace` total GB (`total_gb`), `cost_usd` (`ROUND(total_gb * 0.10, 2)`), and `pct_of_bill` (share of total log bill across all namespaces, rounded to 1 decimal). Order by `total_gb` DESC.",
    "schemaSql": "CREATE TABLE log_ingestion (namespace TEXT, dt TEXT, gb_ingested REAL);\nINSERT INTO log_ingestion VALUES\n('prod-api','2026-03-01',300),('prod-api','2026-03-02',200),\n('debug-ml','2026-03-01',400),\n('auth','2026-03-01',100);",
    "tables": [
      "log_ingestion"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: namespace, total_gb, cost_usd, pct_of_bill\n",
    "hint": "Aggregate `SUM(gb_ingested)` per `namespace` in a CTE, then compute `SUM(total_gb) OVER ()` for `pct_of_bill`.",
    "partial": {
      "concepts": [
        "Grouped CTE + Window Share",
        "FinOps"
      ],
      "steps": [
        "Sum `gb_ingested` per `namespace`.",
        "Multiply by `0.10` for `cost_usd`.",
        "Divide `100.0 * total_gb / SUM(total_gb) OVER ()` for `pct_of_bill`."
      ],
      "scaffold": "WITH ns AS (SELECT namespace, SUM(gb_ingested) AS total_gb FROM log_ingestion GROUP BY ___\nSELECT namespace, total_gb, ROUND(___, ___) AS cost_usd,\n  ROUND(___, ___) OVER (), 1) AS pct_of_bill\nFROM ns ORDER BY total_gb DESC;"
    },
    "solution": "WITH ns AS (SELECT namespace, SUM(gb_ingested) AS total_gb FROM log_ingestion GROUP BY namespace)\nSELECT namespace, total_gb, ROUND(total_gb * 0.10, 2) AS cost_usd,\n  ROUND(100.0 * total_gb / SUM(total_gb) OVER (), 1) AS pct_of_bill\nFROM ns ORDER BY total_gb DESC;",
    "explanation": "Notice `debug-ml` drives 40% of observability spend from a single noisy day — surfacing debug-logging anomalies quickly cuts cloud logging bills."
  },
  {
    "id": "sql-ops-m-43",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Kubernetes",
      "Autoscaling"
    ],
    "title": "HPA Replica Scaling Events Summary",
    "prompt": "From `hpa_snapshots(deployment, ts, replicas)`, compare each snapshot to the prior snapshot (`LAG(replicas)`). For each `deployment`, count `scale_ups` (`replicas > prev`) and `scale_downs` (`replicas < prev`). Return `deployment`, `scale_ups`, and `scale_downs`, ordered by `(scale_ups + scale_downs)` DESC, `deployment` ASC.",
    "schemaSql": "CREATE TABLE hpa_snapshots (deployment TEXT, ts TEXT, replicas INT);\nINSERT INTO hpa_snapshots VALUES\n('api','10:00',2),('api','10:05',4),('api','10:10',4),('api','10:15',3),('api','10:20',6),\n('worker','10:00',5),('worker','10:05',5),('worker','10:10',3);",
    "tables": [
      "hpa_snapshots"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: deployment, scale_ups, scale_downs\n",
    "hint": "Use `LAG(replicas) OVER (PARTITION BY deployment ORDER BY ts)` in a CTE, then sum conditional `1`/`0` cases per `deployment`.",
    "partial": {
      "concepts": [
        "LAG() Direction Classification"
      ],
      "steps": [
        "Fetch `prev_rep = LAG(replicas) OVER (PARTITION BY deployment ORDER BY ts)`.",
        "Group by `deployment`.",
        "Sum `replicas > prev_rep` and `replicas < prev_rep`."
      ],
      "scaffold": "WITH h AS (\n  SELECT deployment, replicas, LAG(replicas) OVER (___) AS prev_rep FROM hpa_snapshots\n)\nSELECT deployment,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS scale_ups,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS scale_downs\nFROM h GROUP BY deployment ORDER BY (scale_ups + scale_downs) DESC, deployment ASC;"
    },
    "solution": "WITH h AS (\n  SELECT deployment, replicas, LAG(replicas) OVER (PARTITION BY deployment ORDER BY ts) AS prev_rep FROM hpa_snapshots\n)\nSELECT deployment,\n  SUM(CASE WHEN prev_rep IS NOT NULL AND replicas > prev_rep THEN 1 ELSE 0 END) AS scale_ups,\n  SUM(CASE WHEN prev_rep IS NOT NULL AND replicas < prev_rep THEN 1 ELSE 0 END) AS scale_downs\nFROM h GROUP BY deployment ORDER BY (scale_ups + scale_downs) DESC, deployment ASC;",
    "explanation": "Tracking HPA scale-up vs scale-down counts exposes aggressive autoscaling policies before thrashing harms latency."
  },
  {
    "id": "sql-ops-m-44",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "TLS",
      "JSON"
    ],
    "title": "Certificates Sharing Duplicate SAN Domains",
    "prompt": "Each row in `cert_inventory(cert_id, sans_json)` holds a JSON array of SAN hostnames. Using `json_each`, find any hostname (`san`) that appears across `>= 2` distinct `cert_id`s (conflicting certs). Return `san` and `cert_count`, ordered by `cert_count` DESC, `san` ASC.",
    "schemaSql": "CREATE TABLE cert_inventory (cert_id TEXT, sans_json TEXT);\nINSERT INTO cert_inventory VALUES\n('c1','[\"api.acme.io\",\"auth.acme.io\"]'),\n('c2','[\"api.acme.io\",\"cdn.acme.io\"]'),\n('c3','[\"api.acme.io\",\"api.acme.io\"]'),\n('c4','[\"auth.acme.io\",\"pay.acme.io\"]');",
    "tables": [
      "cert_inventory"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: san, cert_count\n",
    "hint": "Watch `c3`: it lists `'api.acme.io'` twice inside the SAME cert! Use `COUNT(DISTINCT cert_id)` instead of `COUNT(*)`.",
    "partial": {
      "concepts": [
        "json_each()",
        "COUNT(DISTINCT cert_id)"
      ],
      "steps": [
        "Cross join `cert_inventory` with `json_each(sans_json) j`.",
        "Group by `j.value AS san`.",
        "Compute `COUNT(DISTINCT cert_id)` and filter `HAVING COUNT(DISTINCT cert_id) >= 2`."
      ],
      "scaffold": "SELECT j.value AS san, COUNT(DISTINCT c.cert_id) AS cert_count\nFROM cert_inventory c, json_each(c.sans_json) j\nGROUP BY san\nHAVING ___\nORDER BY cert_count DESC, san ASC;"
    },
    "solution": "SELECT j.value AS san, COUNT(DISTINCT c.cert_id) AS cert_count\nFROM cert_inventory c, json_each(c.sans_json) j\nGROUP BY san\nHAVING COUNT(DISTINCT c.cert_id) >= 2\nORDER BY cert_count DESC, san ASC;",
    "explanation": "`COUNT(DISTINCT cert_id)` avoids false positives from redundant SAN entries within a single certificate."
  },
  {
    "id": "sql-ops-m-45",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "SLA",
      "CASE"
    ],
    "title": "Monthly Enterprise Customer SLA Rebate Tiers",
    "prompt": "On a 43,200-minute month, compute each customer's monthly availability `avail_pct = ROUND(100.0 * (43200 - COALESCE(SUM(down_min), 0)) / 43200, 3)` from `tenants(tenant_id, monthly_fee)` LEFT JOIN `downtime_logs(tenant_id, down_min)`. Rebate is `0%` if `avail_pct >= 99.9`, `10%` if `99.0 <= avail_pct < 99.9`, and `25%` if `< 99.0`. Return `tenant_id`, `avail_pct`, and `rebate_usd` rounded to 2 decimals, ordered by `rebate_usd` DESC, `tenant_id` ASC.",
    "schemaSql": "CREATE TABLE tenants (tenant_id TEXT, monthly_fee REAL);\nCREATE TABLE downtime_logs (tenant_id TEXT, down_min INT);\nINSERT INTO tenants VALUES ('t1',10000),('t2',5000),('t3',8000);\nINSERT INTO downtime_logs VALUES ('t1',20),('t1',40),('t2',500);",
    "tables": [
      "tenants",
      "downtime_logs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: tenant_id, avail_pct, rebate_usd\n",
    "hint": "Left join `tenants` to `downtime_logs` (note `t3` has 0 downtime!) so `100.000%` availability gets `0.0` rebate.",
    "partial": {
      "concepts": [
        "LEFT JOIN + COALESCE",
        "SLA Tier CASE"
      ],
      "steps": [
        "Left join `tenants t` with `downtime_logs d` and sum `COALESCE(d.down_min, 0)` per tenant.",
        "Compute `avail_pct` on 43200 minutes.",
        "Apply tiered `CASE` rebate multiplier to `monthly_fee`."
      ],
      "scaffold": "WITH a AS (\n  SELECT t.tenant_id, t.monthly_fee,\n    ROUND(100.0 * (43200 - COALESCE(SUM(d.down_min), 0)) / 43200, 3) AS avail_pct\n  FROM tenants t LEFT JOIN downtime_logs d ON t.tenant_id = d.tenant_id\n  GROUP BY t.tenant_id, t.monthly_fee\n)\nSELECT tenant_id, avail_pct,\n  ROUND(monthly_fee * CASE WHEN ___ THEN 0.0 WHEN ___ THEN 0.10 ELSE 0.25 END, 2) AS rebate_usd\nFROM a ORDER BY rebate_usd DESC, tenant_id ASC;"
    },
    "solution": "WITH a AS (\n  SELECT t.tenant_id, t.monthly_fee,\n    ROUND(100.0 * (43200 - COALESCE(SUM(d.down_min), 0)) / 43200, 3) AS avail_pct\n  FROM tenants t LEFT JOIN downtime_logs d ON t.tenant_id = d.tenant_id\n  GROUP BY t.tenant_id, t.monthly_fee\n)\nSELECT tenant_id, avail_pct,\n  ROUND(monthly_fee * CASE WHEN avail_pct >= 99.9 THEN 0.0 WHEN avail_pct >= 99.0 THEN 0.10 ELSE 0.25 END, 2) AS rebate_usd\nFROM a ORDER BY rebate_usd DESC, tenant_id ASC;",
    "explanation": "`GROUP BY t.tenant_id, t.monthly_fee` after a `LEFT JOIN` ensures `t3` (zero downtime events) is preserved with `100.0%` SLA."
  },
  {
    "id": "sql-ops-m-46",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "LeetCode DB",
    "tags": [
      "Registry",
      "ROW_NUMBER"
    ],
    "title": "Artifact Retention Policy: Flag Tags Beyond Latest 2",
    "prompt": "Container retention policy keeps ONLY the 2 newest pushed tags (`pushed_at DESC`) per `repo` in `image_tags(repo, tag, pushed_at, size_mb)`. Return all older tags eligible for deletion (`repo`, `tag`, `pushed_at`, `size_mb`), ordered by `repo` ASC, `pushed_at` ASC.",
    "schemaSql": "CREATE TABLE image_tags (repo TEXT, tag TEXT, pushed_at TEXT, size_mb INT);\nINSERT INTO image_tags VALUES\n('api','v1','2026-01-01',100),('api','v2','2026-02-01',105),\n('api','v3','2026-03-01',110),('api','v4','2026-03-10',115),\n('worker','v1','2026-02-01',200),('worker','v2','2026-03-01',210);",
    "tables": [
      "image_tags"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: repo, tag, pushed_at, size_mb\n",
    "hint": "Rank per `repo` with `ROW_NUMBER() OVER (PARTITION BY repo ORDER BY pushed_at DESC) AS rn` and filter `rn > 2`.",
    "partial": {
      "concepts": [
        "ROW_NUMBER()",
        "Retention Pruning"
      ],
      "steps": [
        "Compute `ROW_NUMBER() OVER (PARTITION BY repo ORDER BY pushed_at DESC) AS rn`.",
        "Keep rows with `rn > 2`.",
        "Sort by `repo ASC, pushed_at ASC`."
      ],
      "scaffold": "WITH r AS (\n  SELECT repo, tag, pushed_at, size_mb,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM image_tags\n)\nSELECT repo, tag, pushed_at, size_mb FROM r WHERE ___"
    },
    "solution": "WITH r AS (\n  SELECT repo, tag, pushed_at, size_mb,\n    ROW_NUMBER() OVER (PARTITION BY repo ORDER BY pushed_at DESC) AS rn\n  FROM image_tags\n)\nSELECT repo, tag, pushed_at, size_mb FROM r WHERE rn > 2 ORDER BY repo ASC, pushed_at ASC;",
    "explanation": "`rn > 2` is the standard SQL retention selector used in ECR/ACR/GAR lifecycle policies."
  },
  {
    "id": "sql-ops-m-47",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Databases",
      "Total Load"
    ],
    "title": "Slow Query Fingerprints Driving Total DB Load",
    "prompt": "From `slow_queries(fingerprint, calls, mean_ms)`, compute `total_sec = ROUND(calls * mean_ms / 1000.0, 2)` and `load_pct` (percentage of total DB time across all fingerprints, rounded to 1 decimal). Return fingerprints contributing `>= 10.0%` of total DB load (`fingerprint`, `calls`, `total_sec`, `load_pct`), ordered by `total_sec` DESC.",
    "schemaSql": "CREATE TABLE slow_queries (fingerprint TEXT, calls INT, mean_ms REAL);\nINSERT INTO slow_queries VALUES\n('SELECT * FROM orders WHERE user_id = ?',50000,12.0),\n('UPDATE inventory SET qty = ? WHERE id = ?',10000,30.0),\n('SELECT COUNT(*) FROM audit_logs',100,900.0),\n('SELECT 1',100000,0.1);",
    "tables": [
      "slow_queries"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: fingerprint, calls, total_sec, load_pct\n",
    "hint": "High-frequency fast queries (`50,000 × 12ms = 600s`) often dominate DB CPU far more than a single 900ms query! Compute `total_sec` per row in a CTE, then divide by `SUM(total_sec) OVER ()`.",
    "partial": {
      "concepts": [
        "Total Impact Ranking",
        "SUM() OVER ()"
      ],
      "steps": [
        "CTE: compute `calls * mean_ms / 1000.0 AS t_sec`.",
        "Window CTE: `100.0 * t_sec / SUM(t_sec) OVER () AS load_pct`.",
        "Filter `load_pct >= 10.0`."
      ],
      "scaffold": "WITH q AS (\n  SELECT fingerprint, calls, (calls * mean_ms / 1000.0) AS t_sec FROM slow_queries\n),\np AS (\n  SELECT fingerprint, calls, ROUND(t_sec, 2) AS total_sec,\n    ROUND(100.0 * t_sec / SUM(t_sec) OVER (), 1) AS load_pct\n  FROM q\n)\nSELECT fingerprint, calls, total_sec, load_pct FROM p WHERE ___"
    },
    "solution": "WITH q AS (\n  SELECT fingerprint, calls, (calls * mean_ms / 1000.0) AS t_sec FROM slow_queries\n),\np AS (\n  SELECT fingerprint, calls, ROUND(t_sec, 2) AS total_sec,\n    ROUND(100.0 * t_sec / SUM(t_sec) OVER (), 1) AS load_pct\n  FROM q\n)\nSELECT fingerprint, calls, total_sec, load_pct FROM p WHERE load_pct >= 10.0 ORDER BY total_sec DESC;",
    "explanation": "`pg_stat_statements` triage optimizes `calls * mean_time` (total DB time) rather than looking only at slow `mean_time`."
  },
  {
    "id": "sql-ops-m-48",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "DataLemur",
    "tags": [
      "Traffic",
      "Multi-Region"
    ],
    "title": "Detect Unbalanced Multi-Region Traffic Split",
    "prompt": "Active-active services in `region_rps(service, region, rps)` should split traffic relatively evenly across their regions. Compute each region's share % (`100.0 * rps / service_total`), and return `service`s where `MAX(share_pct) - MIN(share_pct) > 20.0` along with `skew_pp = ROUND(MAX(share_pct) - MIN(share_pct), 1)`. Order by `skew_pp` DESC.",
    "schemaSql": "CREATE TABLE region_rps (service TEXT, region TEXT, rps INT);\nINSERT INTO region_rps VALUES\n('api','us-east',520),('api','us-west',480),\n('checkout','us-east',750),('checkout','us-west',250),\n('search','us-east',650),('search','eu-west',350);",
    "tables": [
      "region_rps"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, skew_pp\n",
    "hint": "Compute `share = 100.0 * rps / SUM(rps) OVER (PARTITION BY service)` in a CTE, then aggregate `MAX(share) - MIN(share)` per `service`.",
    "partial": {
      "concepts": [
        "Window Share + Group Spread"
      ],
      "steps": [
        "CTE: compute `share = 100.0 * rps / SUM(rps) OVER (PARTITION BY service)`.",
        "Group by `service` taking `ROUND(MAX(share) - MIN(share), 1) AS skew_pp`.",
        "Filter `HAVING MAX(share) - MIN(share) > 20.0`."
      ],
      "scaffold": "WITH s AS (\n  SELECT service, 100.0 * rps / SUM(rps) OVER (PARTITION BY service) AS share FROM region_rps\n)\nSELECT service, ROUND(MAX(share) - MIN(share), 1) AS skew_pp\nFROM s GROUP BY service HAVING ___\nORDER BY skew_pp DESC;"
    },
    "solution": "WITH s AS (\n  SELECT service, 100.0 * rps / SUM(rps) OVER (PARTITION BY service) AS share FROM region_rps\n)\nSELECT service, ROUND(MAX(share) - MIN(share), 1) AS skew_pp\nFROM s GROUP BY service HAVING MAX(share) - MIN(share) > 20.0\nORDER BY skew_pp DESC;",
    "explanation": "Detecting >20 percentage-point traffic skew reveals GeoDNS/Anycast routing issues before one region saturates."
  },
  {
    "id": "sql-ops-m-49",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "StrataScratch",
    "tags": [
      "Incidents",
      "Compliance"
    ],
    "title": "Postmortem Action-Item SLA Breach Rate",
    "prompt": "From `postmortem_actions(team, due_date, completed_date)` relative to `'2026-03-15'`, an action item breached SLA if `completed_date > due_date` OR (`completed_date IS NULL AND due_date < '2026-03-15'`). Compute per `team`: `total_items`, `breached_items`, and `breach_pct` rounded to 1 decimal. Order by `breach_pct` DESC, `team` ASC.",
    "schemaSql": "CREATE TABLE postmortem_actions (team TEXT, due_date TEXT, completed_date TEXT);\nINSERT INTO postmortem_actions VALUES\n('core','2026-03-01','2026-03-05'),\n('core','2026-03-10','2026-03-09'),\n('data','2026-03-01',NULL),\n('data','2026-03-20',NULL),\n('edge','2026-03-10','2026-03-10');",
    "tables": [
      "postmortem_actions"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: team, total_items, breached_items, breach_pct\n",
    "hint": "Watch `'data'`'s second item (`due_date = '2026-03-20'`, `completed_date = NULL`) — it isn't overdue yet as of `'2026-03-15'`! Check `COALESCE(completed_date, '2026-03-16') > due_date`? Wait: if `due_date = '2026-03-15'` and `completed_date IS NULL`, it's not breached yet (`due_date < '2026-03-15'`) — write the exact `OR` condition!",
    "partial": {
      "concepts": [
        "NULL Date SLA Logic",
        "CASE WHEN"
      ],
      "steps": [
        "Define breach condition: `(completed_date > due_date) OR (completed_date IS NULL AND due_date < '2026-03-15')`.",
        "Group by `team`.",
        "Calculate `COUNT(*)`, `SUM(CASE ...)`, and `ROUND(100.0 * breached / COUNT(*), 1)`."
      ],
      "scaffold": "SELECT team, COUNT(*) AS total_items,\n  SUM(CASE WHEN ___ THEN 1 ELSE 0 END) AS breached_items,\n  ROUND(100.0 * SUM(CASE WHEN ___ THEN 1 ELSE 0 END) / COUNT(*), 1) AS breach_pct\nFROM postmortem_actions GROUP BY team ORDER BY breach_pct DESC, team ASC;"
    },
    "solution": "SELECT team, COUNT(*) AS total_items,\n  SUM(CASE WHEN completed_date > due_date OR (completed_date IS NULL AND due_date < '2026-03-15') THEN 1 ELSE 0 END) AS breached_items,\n  ROUND(100.0 * SUM(CASE WHEN completed_date > due_date OR (completed_date IS NULL AND due_date < '2026-03-15') THEN 1 ELSE 0 END) / COUNT(*), 1) AS breach_pct\nFROM postmortem_actions GROUP BY team ORDER BY breach_pct DESC, team ASC;",
    "explanation": "Explicitly separating open-overdue items from open future items prevents distorting operational follow-through metrics."
  },
  {
    "id": "sql-ops-m-50",
    "lang": "sql",
    "track": "devops",
    "diff": "medium",
    "style": "SRE Runbook",
    "tags": [
      "Kubernetes",
      "Production Readiness"
    ],
    "title": "Production Readiness Audit: Zero-Downtime Gaps",
    "prompt": "From `k8s_deployments(service, env, replicas, has_readiness_probe, has_pdb)` where `env = 'prod'`, audit each service and flag those failing ANY check (`replicas < 2 OR has_readiness_probe = 0 OR has_pdb = 0`). Return `service` and `missing_checks` (count of failed checks: 1, 2, or 3), ordered by `missing_checks` DESC, `service` ASC.",
    "schemaSql": "CREATE TABLE k8s_deployments (service TEXT, env TEXT, replicas INT, has_readiness_probe INT, has_pdb INT);\nINSERT INTO k8s_deployments VALUES\n('api','prod',3,1,1),\n('auth','prod',1,1,0),\n('billing','prod',1,0,0),\n('cron','staging',1,0,0),\n('search','prod',2,0,1);",
    "tables": [
      "k8s_deployments"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, missing_checks\n",
    "hint": "Compute `(CASE WHEN replicas < 2 THEN 1 ELSE 0 END) + (1 - has_readiness_probe) + (1 - has_pdb)` for `env = 'prod'` and filter `missing_checks > 0`.",
    "partial": {
      "concepts": [
        "Boolean Check Summation",
        "K8s Reliability"
      ],
      "steps": [
        "Filter `WHERE env = 'prod'`.",
        "Sum failed checks `(CASE WHEN replicas < 2 THEN 1 ELSE 0 END) + (1 - has_readiness_probe) + (1 - has_pdb)`.",
        "Filter `missing_checks > 0`."
      ],
      "scaffold": "WITH audit AS (\n  SELECT service,\n    (CASE WHEN ___ THEN 1 ELSE 0 END) + (1 - has_readiness_probe) + (1 - has_pdb) AS missing_checks\n  FROM k8s_deployments WHERE ___\n)\nSELECT service, missing_checks FROM audit WHERE ___"
    },
    "solution": "WITH audit AS (\n  SELECT service,\n    (CASE WHEN replicas < 2 THEN 1 ELSE 0 END) + (1 - has_readiness_probe) + (1 - has_pdb) AS missing_checks\n  FROM k8s_deployments WHERE env = 'prod'\n)\nSELECT service, missing_checks FROM audit WHERE missing_checks > 0 ORDER BY missing_checks DESC, service ASC;",
    "explanation": "Scoring production-readiness gaps (replicas >= 2, readinessProbe, PodDisruptionBudget) prevents cluster node drains from causing outages."
  }
];
