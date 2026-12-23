module.exports = [
  {
    "id": "sql-ops-t-01",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Intervals",
      "SLA Downtime"
    ],
    "title": "True Merged Outage Minutes Across Multi-Region Monitors",
    "prompt": "From `region_outages(service, started_at, ended_at)`, multiple monitoring regions report overlapping outage intervals for the same `service`. Merge overlapping/touching intervals per `service` and compute true total outage duration in minutes (`total_down_min`, rounded to 1 decimal). Order by `total_down_min` DESC.",
    "schemaSql": "CREATE TABLE region_outages (service TEXT, started_at TEXT, ended_at TEXT);\nINSERT INTO region_outages VALUES\n('api','2026-03-01 10:00:00','2026-03-01 10:20:00'),\n('api','2026-03-01 10:10:00','2026-03-01 10:35:00'),\n('api','2026-03-01 11:00:00','2026-03-01 11:10:00'),\n('db','2026-03-01 09:00:00','2026-03-01 09:30:00'),\n('db','2026-03-01 09:05:00','2026-03-01 09:15:00');",
    "tables": [
      "region_outages"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, total_down_min\n",
    "hint": "Compute `prev_max_end = MAX(ended_at) OVER (PARTITION BY service ORDER BY started_at, ended_at ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)`. Start a new merged interval whenever `prev_max_end IS NULL OR started_at > prev_max_end`, then sum `(MAX(ended_at) - MIN(started_at)) * 1440` per merged interval!",
    "partial": {
      "concepts": [
        "Interval Union",
        "Running MAX(ended_at)"
      ],
      "steps": [
        "Find `prev_max_end` over preceding intervals ordered by `started_at, ended_at`.",
        "Assign island group ID via running `SUM(CASE WHEN prev_max_end IS NULL OR started_at > prev_max_end THEN 1 ELSE 0 END)`.",
        "Collapse each `(service, grp)` to `[MIN(started_at), MAX(ended_at)]`, then sum minutes per `service`."
      ],
      "scaffold": "WITH p AS (\n  SELECT service, started_at, ended_at,\n    MAX(ended_at) OVER (PARTITION BY service ORDER BY started_at, ended_at ROWS BETWEEN ___) AS prev_max_end\n  FROM region_outages\n),\nf AS (\n  SELECT service, started_at, ended_at,\n    SUM(CASE WHEN ___ THEN 1 ELSE 0 END)\n      OVER (PARTITION BY service ORDER BY started_at, ended_at ROWS BETWEEN ___) AS grp\n  FROM p\n),\nmerged AS (\n  SELECT service, MIN(started_at) AS s, MAX(ended_at) AS e FROM f GROUP BY service, grp\n)\nSELECT service, ROUND(SUM((julianday(e) - julianday(s)) * 1440), 1) AS total_down_min\nFROM merged GROUP BY service ORDER BY total_down_min DESC;"
    },
    "solution": "WITH p AS (\n  SELECT service, started_at, ended_at,\n    MAX(ended_at) OVER (PARTITION BY service ORDER BY started_at, ended_at ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS prev_max_end\n  FROM region_outages\n),\nf AS (\n  SELECT service, started_at, ended_at,\n    SUM(CASE WHEN prev_max_end IS NULL OR started_at > prev_max_end THEN 1 ELSE 0 END)\n      OVER (PARTITION BY service ORDER BY started_at, ended_at ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS grp\n  FROM p\n),\nmerged AS (\n  SELECT service, MIN(started_at) AS s, MAX(ended_at) AS e FROM f GROUP BY service, grp\n)\nSELECT service, ROUND(SUM((julianday(e) - julianday(s)) * 1440), 1) AS total_down_min\nFROM merged GROUP BY service ORDER BY total_down_min DESC;",
    "explanation": "Notice `db`'s second alert (`09:05..09:15`) lies strictly inside (`09:00..09:30`); merging intervals prevents double-counting SLA downtime (`api` = 45.0 min, `db` = 30.0 min)."
  },
  {
    "id": "sql-ops-t-02",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Recursive CTE",
      "Blast Radius"
    ],
    "title": "Cascading Failure Blast Radius From Root Service Outage",
    "prompt": "In `svc_deps(upstream, downstream)` (meaning `downstream` breaks if `upstream` goes down), `'auth-db'` goes down. Using `WITH RECURSIVE` (cycle-safe!), find all impacted downstream services (excluding `'auth-db'`), returning `service` and shortest `hop_distance` (`1, 2, ...`). Order by `hop_distance` ASC, `service` ASC.",
    "schemaSql": "CREATE TABLE svc_deps (upstream TEXT, downstream TEXT);\nINSERT INTO svc_deps VALUES\n('auth-db','auth-api'),\n('auth-api','gateway'),\n('auth-api','billing'),\n('gateway','web-bff'),\n('billing','web-bff'),\n('web-bff','gateway'),\n('search-db','search-api');",
    "tables": [
      "svc_deps"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, hop_distance\n",
    "hint": "Watch the `gateway <-> web-bff` cycle! Track visited nodes in a comma-delimited `path` string and exclude `'auth-db'` from final results.",
    "partial": {
      "concepts": [
        "Cycle-Safe WITH RECURSIVE",
        "MIN(hop)"
      ],
      "steps": [
        "Base: `downstream` where `upstream = 'auth-db'`, `hop = 1`, `path = ',auth-db,' || downstream || ','`.",
        "Recurse while `INSTR(r.path, ',' || d.downstream || ',') = 0`.",
        "Exclude `'auth-db'`, group by `service` taking `MIN(hop)`."
      ],
      "scaffold": "WITH RECURSIVE imp(svc, hop, path) AS (\n  SELECT downstream, 1, ',auth-db,' || downstream || ',' FROM svc_deps WHERE ___\n  UNION ALL\n  SELECT d.downstream, i.hop + 1, i.path || d.downstream || ','\n  FROM imp i JOIN svc_deps d ON i.svc = d.upstream\n  WHERE ___\n)\nSELECT svc AS service, MIN(hop) AS hop_distance\nFROM imp WHERE ___"
    },
    "solution": "WITH RECURSIVE imp(svc, hop, path) AS (\n  SELECT downstream, 1, ',auth-db,' || downstream || ',' FROM svc_deps WHERE upstream = 'auth-db'\n  UNION ALL\n  SELECT d.downstream, i.hop + 1, i.path || d.downstream || ','\n  FROM imp i JOIN svc_deps d ON i.svc = d.upstream\n  WHERE INSTR(i.path, ',' || d.downstream || ',') = 0\n)\nSELECT svc AS service, MIN(hop) AS hop_distance\nFROM imp WHERE svc <> 'auth-db' GROUP BY svc ORDER BY hop_distance ASC, service ASC;",
    "explanation": "Cycle-safe recursive traversal traces microservice outage impact cleanly even across circular service meshes."
  },
  {
    "id": "sql-ops-t-03",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Sweep-Line",
      "Incidents"
    ],
    "title": "Peak Concurrent Open Incidents & Severity Breakdown",
    "prompt": "From `open_incidents(inc_id, triggered_at, resolved_at)` (assume `[triggered_at, resolved_at)` half-open; `resolved_at` frees the incident before another starting at the exact same timestamp), find the maximum simultaneous open incident count (`max_open`) and the total duration in minutes (`peak_minutes`, rounded to 1 decimal) spent at that exact peak level.",
    "schemaSql": "CREATE TABLE open_incidents (inc_id INT, triggered_at TEXT, resolved_at TEXT);\nINSERT INTO open_incidents VALUES\n(1,'2026-03-01 10:00:00','2026-03-01 10:30:00'),\n(2,'2026-03-01 10:10:00','2026-03-01 10:25:00'),\n(3,'2026-03-01 10:15:00','2026-03-01 10:20:00'),\n(4,'2026-03-01 10:22:00','2026-03-01 10:28:00');",
    "tables": [
      "open_incidents"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return columns: max_open, peak_minutes\n",
    "hint": "Use sweep-line `+1 / -1` collapsed by exact timestamp `ts` (net delta per timestamp!) so adjacent intervals form clean `[ts, next_ts)` segments with constant `active_cnt`!",
    "partial": {
      "concepts": [
        "Sweep-Line State Intervals",
        "LEAD(ts)"
      ],
      "steps": [
        "Aggregate net `+1 / -1` deltas grouped by `ts` first so multiple events at one timestamp resolve simultaneously.",
        "Compute `active_cnt = SUM(net_d) OVER (ORDER BY ts)` and `next_ts = LEAD(ts) OVER (ORDER BY ts)`.",
        "Find `max_open = MAX(active_cnt)` and sum `(julianday(next_ts) - julianday(ts)) * 1440` for segments where `active_cnt = max_open`."
      ],
      "scaffold": "WITH raw_ev AS (\n  SELECT triggered_at AS ts, 1 AS d FROM open_incidents\n  UNION ALL\n  SELECT resolved_at AS ts, -1 AS d FROM open_incidents\n),\nev AS (SELECT ts, SUM(d) AS net_d FROM raw_ev GROUP BY ts),\nseg AS (\n  SELECT ts, LEAD(ts) OVER (___) AS next_ts,\n    SUM(net_d) OVER (ORDER BY ts ROWS BETWEEN ___) AS active_cnt\n  FROM ev\n),\nmx AS (SELECT MAX(active_cnt) AS max_open FROM seg)\nSELECT m.max_open, ROUND(SUM((julianday(s.next_ts) - julianday(s.ts)) * 1440), 1) AS peak_minutes\nFROM seg s CROSS JOIN mx m WHERE ___"
    },
    "solution": "WITH raw_ev AS (\n  SELECT triggered_at AS ts, 1 AS d FROM open_incidents\n  UNION ALL\n  SELECT resolved_at AS ts, -1 AS d FROM open_incidents\n),\nev AS (SELECT ts, SUM(d) AS net_d FROM raw_ev GROUP BY ts),\nseg AS (\n  SELECT ts, LEAD(ts) OVER (ORDER BY ts) AS next_ts,\n    SUM(net_d) OVER (ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS active_cnt\n  FROM ev\n),\nmx AS (SELECT MAX(active_cnt) AS max_open FROM seg)\nSELECT m.max_open, ROUND(SUM((julianday(s.next_ts) - julianday(s.ts)) * 1440), 1) AS peak_minutes\nFROM seg s CROSS JOIN mx m WHERE s.active_cnt = m.max_open AND s.next_ts IS NOT NULL GROUP BY m.max_open;",
    "explanation": "Grouping deltas by `ts` before computing `LEAD(ts)` creates exact piecewise-constant concurrency segments (`10:15..10:20` = 5m and `10:22..10:25` = 3m, totaling 8.0 minutes at concurrency 3!)."
  },
  {
    "id": "sql-ops-t-04",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Alerts",
      "Deduplication"
    ],
    "title": "Alertmanager Flap Grouping Into Deduplicated Incidents",
    "prompt": "Raw firing alerts in `raw_alerts(service, fired_at)` should be grouped into a single deduplicated incident per `service` whenever an alert fires within `15` minutes (`<= 15.0` min) of the PREVIOUS alert for that same `service`. Return `service`, `incident_no` (`1, 2, ...`), `first_alert`, `last_alert`, and `suppressed_alerts = COUNT(*) - 1`, ordered by `service` ASC, `incident_no` ASC.",
    "schemaSql": "CREATE TABLE raw_alerts (service TEXT, fired_at TEXT);\nINSERT INTO raw_alerts VALUES\n('redis','2026-03-01 10:00:00'),\n('redis','2026-03-01 10:08:00'),\n('redis','2026-03-01 10:20:00'),\n('redis','2026-03-01 10:45:00'),\n('kafka','2026-03-01 12:00:00');",
    "tables": [
      "raw_alerts"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, incident_no, first_alert, last_alert, suppressed_alerts\n",
    "hint": "Use `LAG(fired_at)` per `service`, set `is_new = 1` when `prev IS NULL OR (julianday(fired_at) - julianday(prev)) * 1440 > 15.0`, then take running `SUM(is_new)` as `incident_no`.",
    "partial": {
      "concepts": [
        "LAG() + Running SUM",
        "Alert Deduplication"
      ],
      "steps": [
        "Compute `prev_ts = LAG(fired_at) OVER (PARTITION BY service ORDER BY fired_at)`.",
        "Assign `is_new = 1` if `prev_ts IS NULL` or gap `> 15.0` minutes.",
        "Take running `SUM(is_new)` as `incident_no` and aggregate."
      ],
      "scaffold": "WITH l AS (\n  SELECT service, fired_at, LAG(fired_at) OVER (___) AS prev_ts FROM raw_alerts\n),\nf AS (\n  SELECT service, fired_at,\n    CASE WHEN ___ THEN 1 ELSE 0 END AS is_new\n  FROM l\n),\ng AS (\n  SELECT service, fired_at,\n    SUM(is_new) OVER (PARTITION BY service ORDER BY fired_at ROWS BETWEEN ___) AS incident_no\n  FROM f\n)\nSELECT service, incident_no, MIN(fired_at) AS first_alert, MAX(fired_at) AS last_alert, (COUNT(*) - 1) AS suppressed_alerts\nFROM g GROUP BY service, incident_no ORDER BY service ASC, incident_no ASC;"
    },
    "solution": "WITH l AS (\n  SELECT service, fired_at, LAG(fired_at) OVER (PARTITION BY service ORDER BY fired_at) AS prev_ts FROM raw_alerts\n),\nf AS (\n  SELECT service, fired_at,\n    CASE WHEN prev_ts IS NULL OR (julianday(fired_at) - julianday(prev_ts)) * 1440 > 15.0 THEN 1 ELSE 0 END AS is_new\n  FROM l\n),\ng AS (\n  SELECT service, fired_at,\n    SUM(is_new) OVER (PARTITION BY service ORDER BY fired_at ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS incident_no\n  FROM f\n)\nSELECT service, incident_no, MIN(fired_at) AS first_alert, MAX(fired_at) AS last_alert, (COUNT(*) - 1) AS suppressed_alerts\nFROM g GROUP BY service, incident_no ORDER BY service ASC, incident_no ASC;",
    "explanation": "Notice `redis` alerts at `10:00 -> 10:08 -> 10:20` chain into one incident (each <= 15m from the prior) before `10:45` starts incident 2."
  },
  {
    "id": "sql-ops-t-05",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Kubernetes",
      "PDB"
    ],
    "title": "Kubernetes Node Drain Blockers (PodDisruptionBudget Audit)",
    "prompt": "Before draining `node_name = 'node-2'`, check `k8s_workload_pods(deployment, node_name, ready)` and `pdbs(deployment, min_available)`. If draining `'node-2'` removes all ready pods hosted on `'node-2'`, flag any `deployment` currently running >= 1 ready pod on `'node-2'` whose `remaining_ready < min_available`. Return `deployment`, `remaining_ready`, and `min_available`, ordered by `deployment` ASC.",
    "schemaSql": "CREATE TABLE k8s_workload_pods (deployment TEXT, node_name TEXT, ready INT);\nCREATE TABLE pdbs (deployment TEXT, min_available INT);\nINSERT INTO pdbs VALUES ('api',2),('auth',2),('worker',1);\nINSERT INTO k8s_workload_pods VALUES\n('api','node-1',2),('api','node-2',1),\n('auth','node-1',1),('auth','node-2',1),('auth','node-3',0),\n('worker','node-2',2);",
    "tables": [
      "k8s_workload_pods",
      "pdbs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: deployment, remaining_ready, min_available\n",
    "hint": "For each deployment, sum `ready` pods ON `'node-2'` (`on_target`) and sum `ready` pods NOT on `'node-2'` (`remaining_ready`). Only deployments with `on_target > 0` and `remaining_ready < min_available` block the drain!",
    "partial": {
      "concepts": [
        "PDB Eviction Math",
        "Conditional SUM + JOIN"
      ],
      "steps": [
        "Aggregate `on_target` (`node_name = 'node-2'`) and `remaining_ready` (`node_name <> 'node-2'`) per `deployment`.",
        "Join `pdbs` on `deployment`.",
        "Filter `WHERE on_target > 0 AND remaining_ready < min_available`."
      ],
      "scaffold": "WITH cnts AS (\n  SELECT deployment,\n    SUM(CASE WHEN ___ THEN ready ELSE 0 END) AS on_target,\n    SUM(CASE WHEN ___ THEN ready ELSE 0 END) AS remaining_ready\n  FROM k8s_workload_pods GROUP BY deployment\n)\nSELECT c.deployment, c.remaining_ready, p.min_available\nFROM cnts c JOIN pdbs p ON c.deployment = p.deployment\nWHERE ___\nORDER BY c.deployment ASC;"
    },
    "solution": "WITH cnts AS (\n  SELECT deployment,\n    SUM(CASE WHEN node_name = 'node-2' THEN ready ELSE 0 END) AS on_target,\n    SUM(CASE WHEN node_name <> 'node-2' THEN ready ELSE 0 END) AS remaining_ready\n  FROM k8s_workload_pods GROUP BY deployment\n)\nSELECT c.deployment, c.remaining_ready, p.min_available\nFROM cnts c JOIN pdbs p ON c.deployment = p.deployment\nWHERE c.on_target > 0 AND c.remaining_ready < p.min_available\nORDER BY c.deployment ASC;",
    "explanation": "`auth` (`1` remaining < `2`) and `worker` (`0` remaining < `1`) block draining `node-2`, whereas `api` (`2` remaining >= `2`) drains safely."
  },
  {
    "id": "sql-ops-t-06",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "IAM",
      "Security"
    ],
    "title": "Effective IAM Permission Resolution (Explicit Deny Wins)",
    "prompt": "From `user_roles(username, role_name)` and `role_policies(role_name, resource, effect)` (`effect` is `'ALLOW'` or `'DENY'`), compute effective access per `(username, resource)` across all attached roles: Explicit `'DENY'` overrides any `'ALLOW'`. Return only effective `'ALLOW'` grants (`username`, `resource`), ordered by `username` ASC, `resource` ASC.",
    "schemaSql": "CREATE TABLE user_roles (username TEXT, role_name TEXT);\nCREATE TABLE role_policies (role_name TEXT, resource TEXT, effect TEXT);\nINSERT INTO user_roles VALUES\n('alice','dev'),('alice','contractor_restrict'),\n('bob','dev'),('bob','admin');\nINSERT INTO role_policies VALUES\n('dev','s3:prod-logs','ALLOW'),('dev','rds:prod','ALLOW'),\n('contractor_restrict','rds:prod','DENY'),\n('admin','kms:keys','ALLOW');",
    "tables": [
      "user_roles",
      "role_policies"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: username, resource\n",
    "hint": "Join `user_roles` to `role_policies`, group by `(username, resource)`, and assert `HAVING MAX(CASE WHEN effect='DENY' THEN 1 ELSE 0 END) = 0 AND MAX(CASE WHEN effect='ALLOW' THEN 1 ELSE 0 END) = 1`!",
    "partial": {
      "concepts": [
        "IAM Policy Precedence",
        "HAVING Deny-Overrides"
      ],
      "steps": [
        "Join `user_roles ur` to `role_policies rp` on `role_name`.",
        "Group by `ur.username, rp.resource`.",
        "Keep groups with zero `'DENY'` and at least one `'ALLOW'`."
      ],
      "scaffold": "SELECT ur.username, rp.resource\nFROM user_roles ur JOIN role_policies rp ON ur.role_name = rp.role_name\nGROUP BY ur.username, rp.resource\nHAVING ___\n   AND MAX(CASE WHEN ___ THEN 1 ELSE 0 END) = 1\nORDER BY ur.username ASC, rp.resource ASC;"
    },
    "solution": "SELECT ur.username, rp.resource\nFROM user_roles ur JOIN role_policies rp ON ur.role_name = rp.role_name\nGROUP BY ur.username, rp.resource\nHAVING MAX(CASE WHEN rp.effect = 'DENY' THEN 1 ELSE 0 END) = 0\n   AND MAX(CASE WHEN rp.effect = 'ALLOW' THEN 1 ELSE 0 END) = 1\nORDER BY ur.username ASC, rp.resource ASC;",
    "explanation": "Evaluating `MAX(DENY) = 0 AND MAX(ALLOW) = 1` implements AWS/GCP IAM explicit-deny-always-wins semantics declaratively."
  },
  {
    "id": "sql-ops-t-07",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Security",
      "Audit Log"
    ],
    "title": "Detect Tampered / Missing Audit Ledger Sequence Numbers",
    "prompt": "Immutable security ledger `audit_ledger(shard_id, seq_no)` should have contiguous integers `1..MAX(seq_no)` per `shard_id`. Detect every gap where `seq_no - prev_seq > 1` (or `MIN(seq_no) > 1`! Watch shard B starting at `seq_no = 2`!). Return `shard_id`, `gap_start`, and `gap_end` for every missing sequence range, ordered by `shard_id` ASC, `gap_start` ASC.",
    "schemaSql": "CREATE TABLE audit_ledger (shard_id TEXT, seq_no INT);\nINSERT INTO audit_ledger VALUES\n('A',1),('A',2),('A',5),('A',6),\n('B',2),('B',3),('B',5);",
    "tables": [
      "audit_ledger"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: shard_id, gap_start, gap_end\n",
    "hint": "Compute `prev_seq = COALESCE(LAG(seq_no) OVER (PARTITION BY shard_id ORDER BY seq_no), 0)`! Then BOTH missing leading sequence `1` (`0 -> 2`) and interior gaps (`2 -> 5`) unify under `seq_no - prev_seq > 1` with `gap_start = prev_seq + 1` and `gap_end = seq_no - 1`!!",
    "partial": {
      "concepts": [
        "COALESCE(LAG(), 0)",
        "Range Gap Detection"
      ],
      "steps": [
        "Compute `prev_seq = COALESCE(LAG(seq_no) OVER (PARTITION BY shard_id ORDER BY seq_no), 0)`.",
        "Filter `WHERE seq_no - prev_seq > 1`.",
        "Output `prev_seq + 1 AS gap_start` and `seq_no - 1 AS gap_end`."
      ],
      "scaffold": "WITH s AS (\n  SELECT shard_id, seq_no,\n    COALESCE(LAG(seq_no) OVER (___), 0) AS prev_seq\n  FROM audit_ledger\n)\nSELECT shard_id, (prev_seq + 1) AS gap_start, (seq_no - 1) AS gap_end\nFROM s WHERE ___\nORDER BY shard_id ASC, gap_start ASC;"
    },
    "solution": "WITH s AS (\n  SELECT shard_id, seq_no,\n    COALESCE(LAG(seq_no) OVER (PARTITION BY shard_id ORDER BY seq_no), 0) AS prev_seq\n  FROM audit_ledger\n)\nSELECT shard_id, (prev_seq + 1) AS gap_start, (seq_no - 1) AS gap_end\nFROM s WHERE seq_no - prev_seq > 1\nORDER BY shard_id ASC, gap_start ASC;",
    "explanation": "Coalescing the first row's `LAG()` to `0` unifies boundary-start checks (`seq 1` missing on shard B) with interior gaps in one crisp query."
  },
  {
    "id": "sql-ops-t-08",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Kubernetes",
      "Autoscaling"
    ],
    "title": "Detect HPA Autoscaling Thrashing Oscillations",
    "prompt": "From `hpa_events(service, ts, replicas)`, compress consecutive unchanged replica counts first, then flag any `service` that exhibits an oscillation triple `(UP then DOWN)` OR `(DOWN then UP)` (`prev2 -> prev1 -> curr`) occurring entirely within `15` minutes (`(julianday(ts) - julianday(prev2_ts)) * 1440 <= 15.0`). Return distinct `service`s ordered ASC.",
    "schemaSql": "CREATE TABLE hpa_events (service TEXT, ts TEXT, replicas INT);\nINSERT INTO hpa_events VALUES\n('api','2026-03-01 10:00:00',2),('api','2026-03-01 10:04:00',5),('api','2026-03-01 10:09:00',2),\n('auth','2026-03-01 10:00:00',2),('auth','2026-03-01 10:05:00',4),('auth','2026-03-01 10:10:00',6),\n('worker','2026-03-01 10:00:00',3),('worker','2026-03-01 10:05:00',6),('worker','2026-03-01 10:40:00',3);",
    "tables": [
      "hpa_events"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: service\n",
    "hint": "Compute `LAG(replicas, 1)` & `LAG(replicas, 2)` and `LAG(ts, 2)`. An oscillation means `(r1 > r2 AND r0 < r1)` OR `(r1 < r2 AND r0 > r1)` — equivalently `(r1 - r2) * (r0 - r1) < 0`!",
    "partial": {
      "concepts": [
        "2-Step LAG()",
        "Sign Reversal Product"
      ],
      "steps": [
        "Filter consecutive unchanged replica counts first (`replicas <> prev_r`).",
        "Fetch `r1 = LAG(replicas, 1)`, `r2 = LAG(replicas, 2)`, and `t2 = LAG(ts, 2)`.",
        "Check `(r1 - r2) * (replicas - r1) < 0 AND (julianday(ts) - julianday(t2)) * 1440 <= 15.0`."
      ],
      "scaffold": "WITH dedup AS (\n  SELECT service, ts, replicas, LAG(replicas) OVER (___) AS p FROM hpa_events\n),\nchanges AS (SELECT service, ts, replicas FROM dedup WHERE ___\nw AS (\n  SELECT service, ts, replicas,\n    LAG(replicas, 1) OVER (___) AS r1,\n    LAG(replicas, 2) OVER (___) AS r2,\n    LAG(ts, 2) OVER (___) AS t2\n  FROM changes\n)\nSELECT DISTINCT service FROM w\nWHERE ___\n  AND (julianday(ts) - julianday(t2)) * 1440 <= 15.0\nORDER BY service ASC;"
    },
    "solution": "WITH dedup AS (\n  SELECT service, ts, replicas, LAG(replicas) OVER (PARTITION BY service ORDER BY ts) AS p FROM hpa_events\n),\nchanges AS (SELECT service, ts, replicas FROM dedup WHERE p IS NULL OR replicas <> p),\nw AS (\n  SELECT service, ts, replicas,\n    LAG(replicas, 1) OVER (PARTITION BY service ORDER BY ts) AS r1,\n    LAG(replicas, 2) OVER (PARTITION BY service ORDER BY ts) AS r2,\n    LAG(ts, 2) OVER (PARTITION BY service ORDER BY ts) AS t2\n  FROM changes\n)\nSELECT DISTINCT service FROM w\nWHERE r2 IS NOT NULL AND (r1 - r2) * (replicas - r1) < 0\n  AND (julianday(ts) - julianday(t2)) * 1440 <= 15.0\nORDER BY service ASC;",
    "explanation": "`(r1 - r2) * (curr - r1) < 0` detects both peak-and-drop and valley-and-spike autoscaling oscillations cleanly."
  },
  {
    "id": "sql-ops-t-09",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "SLO",
      "Multi-Burn-Rate"
    ],
    "title": "Google SRE Multi-Window Multi-Burn-Rate Page Alert",
    "prompt": "With a `99.9%` SLO (`0.001` error budget), `burn_rate = (err_reqs * 1.0 / total_reqs) / 0.001`. From `slo_windows(service, win_label, total_reqs, err_reqs)` (`win_label` is `'1h'` or `'6h'`), trigger a `'PAGE'` alert ONLY for services where BOTH the `'1h'` burn rate `> 14.4` AND the `'6h'` burn rate `> 6.0`. Return `service`, `burn_1h`, and `burn_6h` rounded to 2 decimals, ordered by `burn_1h` DESC.",
    "schemaSql": "CREATE TABLE slo_windows (service TEXT, win_label TEXT, total_reqs INT, err_reqs INT);\nINSERT INTO slo_windows VALUES\n('checkout','1h',10000,180),('checkout','6h',60000,450),\n('search','1h',10000,200),('search','6h',60000,100),\n('auth','1h',10000,50),('auth','6h',60000,400);",
    "tables": [
      "slo_windows"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, burn_1h, burn_6h\n",
    "hint": "Compute `burn_rate` per `(service, win_label)`, pivot `'1h'` and `'6h'`, then require `burn_1h > 14.4 AND burn_6h > 6.0`!",
    "partial": {
      "concepts": [
        "Multi-Window Burn Rate",
        "Pivoting"
      ],
      "steps": [
        "Compute `burn = (err_reqs * 1.0 / total_reqs) / 0.001`.",
        "Group by `service` taking `MAX(CASE WHEN win_label='1h' THEN burn END)` and `MAX(CASE WHEN win_label='6h' THEN burn END)`.",
        "Filter `HAVING burn_1h > 14.4 AND burn_6h > 6.0`."
      ],
      "scaffold": "WITH b AS (\n  SELECT service, win_label, (err_reqs * 1.0 / total_reqs) / 0.001 AS burn FROM slo_windows\n)\nSELECT service,\n  ROUND(MAX(CASE WHEN ___ THEN burn END), 2) AS burn_1h,\n  ROUND(MAX(CASE WHEN ___ THEN burn END), 2) AS burn_6h\nFROM b GROUP BY service\nHAVING ___\n   AND MAX(CASE WHEN ___ THEN burn END) > 6.0\nORDER BY burn_1h DESC;"
    },
    "solution": "WITH b AS (\n  SELECT service, win_label, (err_reqs * 1.0 / total_reqs) / 0.001 AS burn FROM slo_windows\n)\nSELECT service,\n  ROUND(MAX(CASE WHEN win_label='1h' THEN burn END), 2) AS burn_1h,\n  ROUND(MAX(CASE WHEN win_label='6h' THEN burn END), 2) AS burn_6h\nFROM b GROUP BY service\nHAVING MAX(CASE WHEN win_label='1h' THEN burn END) > 14.4\n   AND MAX(CASE WHEN win_label='6h' THEN burn END) > 6.0\nORDER BY burn_1h DESC;",
    "explanation": "Notice `search` has high 1h burn (already recovering on 6h) and `auth` has high 6h burn (already recovered on 1h); only `checkout` is actively burning budget across both windows."
  },
  {
    "id": "sql-ops-t-10",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Recursive CTE",
      "CI/CD Critical Path"
    ],
    "title": "CI/CD DAG Critical Path Duration",
    "prompt": "CI jobs in `ci_dag(job_name, duration_s)` depend on upstream jobs in `ci_deps(job_name, depends_on)` (DAG with no cycles). Using `WITH RECURSIVE`, compute each job's earliest finish time (`finish_s` = `duration_s + MAX(upstream finish_s)` or `duration_s` if root). Return the overall workflow critical path length (`critical_path_s = MAX(finish_s)`).",
    "schemaSql": "CREATE TABLE ci_dag (job_name TEXT, duration_s INT);\nCREATE TABLE ci_deps (job_name TEXT, depends_on TEXT);\nINSERT INTO ci_dag VALUES ('checkout',10),('lint',20),('build',60),('unit',40),('e2e',50);\nINSERT INTO ci_deps VALUES ('lint','checkout'),('build','checkout'),('unit','lint'),('e2e','build'),('e2e','unit');",
    "tables": [
      "ci_dag",
      "ci_deps"
    ],
    "expectedOrderMatters": false,
    "starterCode": "-- Return column: critical_path_s\n",
    "hint": "Compute all paths starting from root jobs (`job_name NOT IN (SELECT job_name FROM ci_deps)`), summing `duration_s` along each path! `MAX(path_sum)` across all paths is the exact critical path length (`10 + 60 + 50 = 120`)!",
    "partial": {
      "concepts": [
        "Recursive DAG Longest Path",
        "Critical Path Method"
      ],
      "steps": [
        "Base case: root jobs (`NOT EXISTS` in `ci_deps`) with `cum_s = duration_s`.",
        "Recursive step: follow `d.depends_on = p.job` adding `j.duration_s`.",
        "Take `MAX(cum_s) AS critical_path_s`."
      ],
      "scaffold": "WITH RECURSIVE paths(job, cum_s) AS (\n  SELECT j.job_name, j.duration_s FROM ci_dag j\n  WHERE ___\n  UNION ALL\n  SELECT j.job_name, p.cum_s + j.duration_s\n  FROM paths p JOIN ci_deps d ON d.depends_on = p.job JOIN ci_dag j ON d.job_name = j.job_name\n)\nSELECT MAX(cum_s) AS critical_path_s FROM paths;"
    },
    "solution": "WITH RECURSIVE paths(job, cum_s) AS (\n  SELECT j.job_name, j.duration_s FROM ci_dag j\n  WHERE NOT EXISTS (SELECT 1 FROM ci_deps d WHERE d.job_name = j.job_name)\n  UNION ALL\n  SELECT j.job_name, p.cum_s + j.duration_s\n  FROM paths p JOIN ci_deps d ON d.depends_on = p.job JOIN ci_dag j ON d.job_name = j.job_name\n)\nSELECT MAX(cum_s) AS critical_path_s FROM paths;",
    "explanation": "Enumerating DAG path weights recursively finds the longest bottleneck chain (`checkout->build->e2e = 120s` vs `checkout->lint->unit->e2e = 120s`!)."
  },
  {
    "id": "sql-ops-t-11",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Security",
      "Deadlock Graph"
    ],
    "title": "Detect Blocking Lock Roots vs Deadlock Cycles in Postgres",
    "prompt": "In `pg_locks(waiting_pid, blocking_pid)`, a deadlock cycle exists when following `blocking_pid` leads back to `waiting_pid`. Using `WITH RECURSIVE`, find every `waiting_pid` involved in a cycle (can reach itself in `>= 2` hops or `>= 1` hop). Return `waiting_pid` ordered ASC.",
    "schemaSql": "CREATE TABLE pg_locks (waiting_pid INT, blocking_pid INT);\nINSERT INTO pg_locks VALUES (101,102),(102,103),(103,101),(201,202),(202,203);",
    "tables": [
      "pg_locks"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: waiting_pid\n",
    "hint": "Walk edges `(origin, curr)` tracking `path` of visited PIDs; stop expanding once `curr = origin` or `curr` repeats in `path`.",
    "partial": {
      "concepts": [
        "Lock Graph Cycle Detection",
        "WITH RECURSIVE"
      ],
      "steps": [
        "Base: `(waiting_pid AS origin, blocking_pid AS curr, ',' || waiting_pid || ',' AS path)`.",
        "Recurse while `curr <> origin AND INSTR(path, ',' || curr || ',') = 0`.",
        "Return `DISTINCT origin AS waiting_pid WHERE curr = origin`."
      ],
      "scaffold": "WITH RECURSIVE w(origin, curr, path) AS (\n  SELECT waiting_pid, blocking_pid, ',' || waiting_pid || ',' FROM pg_locks\n  UNION ALL\n  SELECT w.origin, l.blocking_pid, w.path || w.curr || ','\n  FROM w JOIN pg_locks l ON w.curr = l.waiting_pid\n  WHERE ___\n)\nSELECT DISTINCT origin AS waiting_pid FROM w WHERE ___"
    },
    "solution": "WITH RECURSIVE w(origin, curr, path) AS (\n  SELECT waiting_pid, blocking_pid, ',' || waiting_pid || ',' FROM pg_locks\n  UNION ALL\n  SELECT w.origin, l.blocking_pid, w.path || w.curr || ','\n  FROM w JOIN pg_locks l ON w.curr = l.waiting_pid\n  WHERE w.curr <> w.origin AND INSTR(w.path, ',' || w.curr || ',') = 0\n)\nSELECT DISTINCT origin AS waiting_pid FROM w WHERE curr = origin ORDER BY waiting_pid ASC;",
    "explanation": "Notice `201->202->203` is a linear wait chain (root blocker 203), whereas `101->102->103->101` is a true deadlock cycle."
  },
  {
    "id": "sql-ops-t-12",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "FinOps",
      "Kubernetes"
    ],
    "title": "Multi-Tenant Cluster Cost Allocation by Dominant Resource",
    "prompt": "A `$1,000` shared K8s cluster (`cluster_cost(total_usd)`) bills namespaces in `ns_alloc(namespace, cpu_cores, mem_gb)` using Dominant Resource Fairness: each namespace's raw weight is `MAX(cpu_cores / total_cpu, mem_gb / total_mem)`, normalized so weights sum to 100%! Return `namespace` and `bill_usd` rounded to 2 decimals, ordered by `bill_usd` DESC, `namespace` ASC.",
    "schemaSql": "CREATE TABLE cluster_cost (total_usd REAL);\nCREATE TABLE ns_alloc (namespace TEXT, cpu_cores REAL, mem_gb REAL);\nINSERT INTO cluster_cost VALUES (1000.0);\nINSERT INTO ns_alloc VALUES ('ml',10,160),('api',30,40),('data',40,120);",
    "tables": [
      "cluster_cost",
      "ns_alloc"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: namespace, bill_usd\n",
    "hint": "Compute `cpu_share = cpu_cores / SUM(cpu_cores) OVER ()` and `mem_share = mem_gb / SUM(mem_gb) OVER ()`, take scalar `MAX(cpu_share, mem_share) AS dom_w`, then normalize `dom_w / SUM(dom_w) OVER ()`!",
    "partial": {
      "concepts": [
        "Dominant Resource Fairness",
        "Nested Window Normalization"
      ],
      "steps": [
        "CTE 1: `dom_w = MAX(cpu_cores / SUM(cpu_cores) OVER (), mem_gb / SUM(mem_gb) OVER ())`.",
        "Outer: `ROUND(c.total_usd * dom_w / SUM(dom_w) OVER (), 2) AS bill_usd`.",
        "Order by `bill_usd DESC, namespace ASC`."
      ],
      "scaffold": "WITH shares AS (\n  SELECT namespace,\n    MAX(cpu_cores / SUM(cpu_cores) OVER (), mem_gb / SUM(mem_gb) OVER ()) AS dom_w\n  FROM ns_alloc\n)\nSELECT s.namespace, ROUND(___, ___) OVER (), 2) AS bill_usd\nFROM shares s CROSS JOIN cluster_cost c\nORDER BY bill_usd DESC, s.namespace ASC;"
    },
    "solution": "WITH shares AS (\n  SELECT namespace,\n    MAX(cpu_cores / SUM(cpu_cores) OVER (), mem_gb / SUM(mem_gb) OVER ()) AS dom_w\n  FROM ns_alloc\n)\nSELECT s.namespace, ROUND(c.total_usd * s.dom_w / SUM(s.dom_w) OVER (), 2) AS bill_usd\nFROM shares s CROSS JOIN cluster_cost c\nORDER BY bill_usd DESC, s.namespace ASC;",
    "explanation": "DRF chargeback fairly bills memory-heavy (`ml`: 50% of cluster RAM) and CPU-heavy (`api`/`data`) tenants by their bottleneck resource footprint."
  },
  {
    "id": "sql-ops-t-13",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Networking",
      "Firewall"
    ],
    "title": "Detect Completely Shadowed Firewall Rules",
    "prompt": "Firewall rules in `fw_rules(priority, action, src_prefix, dst_port)` evaluate in `priority` ASC order (first match wins). A later rule `r2` is SHADOWED if an earlier rule `r1` (`r1.priority < r2.priority`) covers `r2`'s traffic (`(r1.src_prefix = '0.0.0.0/0' OR r1.src_prefix = r2.src_prefix) AND (r1.dst_port = 0 OR r1.dst_port = r2.dst_port)` where `0` = ANY port). Return `shadowed_priority`, `shadowed_by_priority`, ordered by `shadowed_priority` ASC (take `MIN(r1.priority)` if shadowed by multiple rules).",
    "schemaSql": "CREATE TABLE fw_rules (priority INT, action TEXT, src_prefix TEXT, dst_port INT);\nINSERT INTO fw_rules VALUES\n(10,'ALLOW','0.0.0.0/0',443),\n(20,'DENY','10.0.1.0/24',443),\n(30,'DENY','10.0.2.0/24',0),\n(40,'ALLOW','10.0.2.0/24',22),\n(50,'ALLOW','10.0.9.0/24',80);",
    "tables": [
      "fw_rules"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: shadowed_priority, shadowed_by_priority\n",
    "hint": "Self-join `fw_rules r2` to `fw_rules r1 ON r1.priority < r2.priority AND ...`, group by `r2.priority`, and select `MIN(r1.priority)`!",
    "partial": {
      "concepts": [
        "Non-Equi Self-Join",
        "Rule Shadowing"
      ],
      "steps": [
        "Join `r2` with `r1` where `r1.priority < r2.priority`.",
        "Check wildcard subsumption for both `src_prefix` (`0.0.0.0/0` or equal) and `dst_port` (`0` or equal).",
        "Group by `r2.priority` taking `MIN(r1.priority)`."
      ],
      "scaffold": "SELECT r2.priority AS shadowed_priority, MIN(r1.priority) AS shadowed_by_priority\nFROM fw_rules r2 JOIN fw_rules r1\n  ON r1.priority < r2.priority\n AND (r1.src_prefix = '0.0.0.0/0' OR r1.src_prefix = r2.src_prefix)\n AND (r1.dst_port = 0 OR r1.dst_port = r2.dst_port)\nGROUP BY ___"
    },
    "solution": "SELECT r2.priority AS shadowed_priority, MIN(r1.priority) AS shadowed_by_priority\nFROM fw_rules r2 JOIN fw_rules r1\n  ON r1.priority < r2.priority\n AND (r1.src_prefix = '0.0.0.0/0' OR r1.src_prefix = r2.src_prefix)\n AND (r1.dst_port = 0 OR r1.dst_port = r2.dst_port)\nGROUP BY r2.priority ORDER BY shadowed_priority ASC;",
    "explanation": "Shadowed `DENY` rules (`priority 20` behind `priority 10 ALLOW *->443`) create dangerous false security assumptions."
  },
  {
    "id": "sql-ops-t-14",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Kubernetes",
      "Scheduling"
    ],
    "title": "Kubernetes Pod-to-Node Scheduling Feasibility (Taints & Capacity)",
    "prompt": "Find which `node_name`s in `nodes(node_name, free_cpu, free_mem_gi, taint)` (`taint` may be `NULL` or e.g. `'gpu=true'`) can schedule each pending pod in `pending_pods(pod_name, req_cpu, req_mem_gi, toleration)`. A node fits iff `free_cpu >= req_cpu AND free_mem_gi >= req_mem_gi AND (taint IS NULL OR taint = toleration)`. Return `pod_name` and `eligible_nodes` (`COUNT(node_name)`, including `0` for unschedulable pods!). Order by `pod_name` ASC.",
    "schemaSql": "CREATE TABLE nodes (node_name TEXT, free_cpu REAL, free_mem_gi REAL, taint TEXT);\nCREATE TABLE pending_pods (pod_name TEXT, req_cpu REAL, req_mem_gi REAL, toleration TEXT);\nINSERT INTO nodes VALUES ('n1',4,16,NULL),('n2',8,32,'gpu=true'),('n3',1,4,NULL);\nINSERT INTO pending_pods VALUES ('api',2,8,NULL),('train',4,16,'gpu=true'),('huge',16,64,NULL);",
    "tables": [
      "nodes",
      "pending_pods"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pod_name, eligible_nodes\n",
    "hint": "Use `LEFT JOIN nodes n ON n.free_cpu >= p.req_cpu AND n.free_mem_gi >= p.req_mem_gi AND (n.taint IS NULL OR n.taint = p.toleration)` so `'huge'` appears with `0`!",
    "partial": {
      "concepts": [
        "Conditional LEFT JOIN",
        "Scheduler Predicates"
      ],
      "steps": [
        "`LEFT JOIN` `pending_pods p` to `nodes n` with CPU, memory, and taint/toleration predicates.",
        "Group by `p.pod_name`.",
        "Count `COUNT(n.node_name) AS eligible_nodes`."
      ],
      "scaffold": "SELECT p.pod_name, COUNT(n.node_name) AS eligible_nodes\nFROM pending_pods p\nLEFT JOIN nodes n\n  ON n.free_cpu >= p.req_cpu\n AND n.free_mem_gi >= p.req_mem_gi\n AND (n.taint IS NULL OR n.taint = p.toleration)\nGROUP BY ___"
    },
    "solution": "SELECT p.pod_name, COUNT(n.node_name) AS eligible_nodes\nFROM pending_pods p\nLEFT JOIN nodes n\n  ON n.free_cpu >= p.req_cpu\n AND n.free_mem_gi >= p.req_mem_gi\n AND (n.taint IS NULL OR n.taint = p.toleration)\nGROUP BY p.pod_name ORDER BY p.pod_name ASC;",
    "explanation": "`COUNT(n.node_name)` skips NULLs on unmatched pods, immediately highlighting `huge` as `0` eligible nodes (`Pending` forever)."
  },
  {
    "id": "sql-ops-t-15",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Quorum",
      "Distributed Systems"
    ],
    "title": "Timestamps Where Distributed Service Cluster Lost Quorum",
    "prompt": "Each service in `cluster_topology(service, total_nodes)` requires strict majority quorum (`healthy_nodes >= (total_nodes / 2) + 1`). From `node_heartbeats(service, tick, node_id, is_up)`, find all `(service, tick)` timestamps where quorum was LOST (`SUM(is_up) < (total_nodes / 2) + 1`). Return `service`, `tick`, and `healthy_nodes`, ordered by `tick` ASC, `service` ASC.",
    "schemaSql": "CREATE TABLE cluster_topology (service TEXT, total_nodes INT);\nCREATE TABLE node_heartbeats (service TEXT, tick TEXT, node_id INT, is_up INT);\nINSERT INTO cluster_topology VALUES ('etcd',3),('consul',5);\nINSERT INTO node_heartbeats VALUES\n('etcd','10:00',1,1),('etcd','10:00',2,1),('etcd','10:00',3,0),\n('etcd','10:01',1,1),('etcd','10:01',2,0),('etcd','10:01',3,0),\n('consul','10:00',1,1),('consul','10:00',2,1),('consul','10:00',3,0),('consul','10:00',4,0),('consul','10:00',5,0);",
    "tables": [
      "cluster_topology",
      "node_heartbeats"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, tick, healthy_nodes\n",
    "hint": "Group `node_heartbeats` by `(service, tick)` summing `is_up`, join `cluster_topology`, and filter `healthy_nodes < (total_nodes / 2) + 1`.",
    "partial": {
      "concepts": [
        "Majority Quorum Math",
        "JOIN + HAVING"
      ],
      "steps": [
        "Join `node_heartbeats h` to `cluster_topology t` on `service`.",
        "Group by `h.service, h.tick, t.total_nodes`.",
        "Filter `HAVING SUM(h.is_up) < (t.total_nodes / 2) + 1`."
      ],
      "scaffold": "SELECT h.service, h.tick, SUM(h.is_up) AS healthy_nodes\nFROM node_heartbeats h JOIN cluster_topology t ON h.service = t.service\nGROUP BY h.service, h.tick, t.total_nodes\nHAVING ___\nORDER BY h.tick ASC, h.service ASC;"
    },
    "solution": "SELECT h.service, h.tick, SUM(h.is_up) AS healthy_nodes\nFROM node_heartbeats h JOIN cluster_topology t ON h.service = t.service\nGROUP BY h.service, h.tick, t.total_nodes\nHAVING SUM(h.is_up) < (t.total_nodes / 2) + 1\nORDER BY h.tick ASC, h.service ASC;",
    "explanation": "Integer division `(3/2)+1 = 2` and `(5/2)+1 = 3` gives exact Raft/Paxos majority quorum thresholds."
  },
  {
    "id": "sql-ops-t-16",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Recursive CTE",
      "Terraform"
    ],
    "title": "Terraform Apply Execution Wave Number (Topological Levels)",
    "prompt": "Assign parallel execution waves (`wave = 1, 2, ...`) to resources in `tf_nodes(res_id)` with dependencies in `tf_edges(res_id, depends_on)` (DAG: `res_id` runs only AFTER all its `depends_on` finish!). Using `WITH RECURSIVE`, compute each resource's `wave = 1 + MAX(dependency waves)` (`1` if no dependencies). Return `res_id` and `wave`, ordered by `wave` ASC, `res_id` ASC.",
    "schemaSql": "CREATE TABLE tf_nodes (res_id TEXT);\nCREATE TABLE tf_edges (res_id TEXT, depends_on TEXT);\nINSERT INTO tf_nodes VALUES ('vpc'),('subnet'),('sg'),('rds'),('eks'),('app');\nINSERT INTO tf_edges VALUES ('subnet','vpc'),('sg','vpc'),('rds','subnet'),('rds','sg'),('eks','subnet'),('app','rds'),('app','eks');",
    "tables": [
      "tf_nodes",
      "tf_edges"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: res_id, wave\n",
    "hint": "Compute all paths starting from leaf/root nodes (`res_id NOT IN (SELECT res_id FROM tf_edges)`) at `wave = 1`, stepping downstream `wave + 1`, then take `MAX(wave)` per `res_id`!",
    "partial": {
      "concepts": [
        "Topological Wave Depth",
        "MAX(depth)"
      ],
      "steps": [
        "Base: nodes with no `depends_on` (`NOT EXISTS`) get `depth = 1`.",
        "Recurse along `e.depends_on = w.res_id` setting `depth + 1`.",
        "Aggregate `MAX(depth) AS wave` per `res_id`."
      ],
      "scaffold": "WITH RECURSIVE w(res_id, d) AS (\n  SELECT n.res_id, 1 FROM tf_nodes n\n  WHERE ___\n  UNION ALL\n  SELECT e.res_id, w.d + 1 FROM w JOIN tf_edges e ON e.depends_on = w.res_id\n)\nSELECT res_id, MAX(d) AS wave FROM w GROUP BY res_id ORDER BY wave ASC, res_id ASC;"
    },
    "solution": "WITH RECURSIVE w(res_id, d) AS (\n  SELECT n.res_id, 1 FROM tf_nodes n\n  WHERE NOT EXISTS (SELECT 1 FROM tf_edges e WHERE e.res_id = n.res_id)\n  UNION ALL\n  SELECT e.res_id, w.d + 1 FROM w JOIN tf_edges e ON e.depends_on = w.res_id\n)\nSELECT res_id, MAX(d) AS wave FROM w GROUP BY res_id ORDER BY wave ASC, res_id ASC;",
    "explanation": "`MAX(depth)` guarantees a resource waits for its longest upstream dependency chain before entering an apply wave."
  },
  {
    "id": "sql-ops-t-17",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Tracing",
      "Hierarchy"
    ],
    "title": "Distributed Trace Self-Time (Excluding Child Span Duration)",
    "prompt": "In `trace_spans(span_id, parent_span_id, service, dur_ms)` (one trace tree where child spans execute sequentially without overlapping each other), compute each span's `self_ms = dur_ms - SUM(direct child dur_ms)`. Return `span_id`, `service`, `dur_ms`, and `self_ms`, ordered by `self_ms` DESC, `span_id` ASC.",
    "schemaSql": "CREATE TABLE trace_spans (span_id TEXT, parent_span_id TEXT, service TEXT, dur_ms INT);\nINSERT INTO trace_spans VALUES\n('s1',NULL,'gateway',200),\n('s2','s1','auth',30),\n('s3','s1','orders',140),\n('s4','s3','postgres',110);",
    "tables": [
      "trace_spans"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: span_id, service, dur_ms, self_ms\n",
    "hint": "Self-join `trace_spans p` with `LEFT JOIN trace_spans c ON c.parent_span_id = p.span_id`, group by `p.span_id, p.service, p.dur_ms`, and subtract `COALESCE(SUM(c.dur_ms), 0)`!",
    "partial": {
      "concepts": [
        "Parent-Child LEFT JOIN",
        "Span Self-Time"
      ],
      "steps": [
        "`LEFT JOIN trace_spans c ON c.parent_span_id = p.span_id`.",
        "Group by `p.span_id, p.service, p.dur_ms`.",
        "Compute `p.dur_ms - COALESCE(SUM(c.dur_ms), 0) AS self_ms`."
      ],
      "scaffold": "SELECT p.span_id, p.service, p.dur_ms,\n  (p.dur_ms - COALESCE(SUM(c.dur_ms), 0)) AS self_ms\nFROM trace_spans p\nLEFT JOIN trace_spans c ON c.parent_span_id = p.span_id\nGROUP BY ___\nORDER BY self_ms DESC, p.span_id ASC;"
    },
    "solution": "SELECT p.span_id, p.service, p.dur_ms,\n  (p.dur_ms - COALESCE(SUM(c.dur_ms), 0)) AS self_ms\nFROM trace_spans p\nLEFT JOIN trace_spans c ON c.parent_span_id = p.span_id\nGROUP BY p.span_id, p.service, p.dur_ms\nORDER BY self_ms DESC, p.span_id ASC;",
    "explanation": "Isolating span self-time exposes where CPU/overhead actually happens vs time spent waiting on downstream RPCs (`postgres` 110ms vs `gateway` 30ms self)."
  },
  {
    "id": "sql-ops-t-18",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Logs",
      "Baseline"
    ],
    "title": "Log Error Surge Ratio vs Same-Hour 7-Day Median",
    "prompt": "From `hourly_errors(service, dt, hr, err_cnt)` where `'2026-03-08'` is today and prior days are baseline, compare `'2026-03-08'` at hour `hr` against the EXACT median `err_cnt` for that SAME `(service, hr)` across prior days (`dt < '2026-03-08'`). Return rows where `today_errs > 3.0 * baseline_median`: `service`, `hr`, `today_errs`, `baseline_median` (rounded to 1 decimal), ordered by `service` ASC, `hr` ASC.",
    "schemaSql": "CREATE TABLE hourly_errors (service TEXT, dt TEXT, hr INT, err_cnt INT);\nINSERT INTO hourly_errors VALUES\n('api','2026-03-05',14,10),('api','2026-03-06',14,12),('api','2026-03-07',14,500),('api','2026-03-08',14,60),\n('db','2026-03-05',14,20),('db','2026-03-06',14,20),('db','2026-03-07',14,20),('db','2026-03-08',14,30);",
    "tables": [
      "hourly_errors"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: service, hr, today_errs, baseline_median\n",
    "hint": "Compute baseline exact median per `(service, hr)` using the `ROW_NUMBER` middle-index trick on `dt < '2026-03-08'` (which resists outlier spike `500` on `2026-03-07`!), then join to `'2026-03-08'`.",
    "partial": {
      "concepts": [
        "Pure SQL Median Baseline",
        "Outlier-Resistant Alert"
      ],
      "steps": [
        "CTE `ranked`: rank baseline rows (`dt < '2026-03-08'`) per `(service, hr)`.",
        "CTE `med`: compute `AVG(err_cnt * 1.0)` where `rn IN ((cnt+1)/2, (cnt+2)/2)`.",
        "Join today (`dt = '2026-03-08'`) and filter `err_cnt > 3.0 * baseline_median`."
      ],
      "scaffold": "WITH ranked AS (\n  SELECT service, hr, err_cnt,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn,\n    COUNT(*) OVER (PARTITION BY service, hr) AS cnt\n  FROM hourly_errors WHERE ___\n),\nmed AS (\n  SELECT service, hr, ROUND(AVG(err_cnt * 1.0), 1) AS baseline_median\n  FROM ranked WHERE ___\n)\nSELECT t.service, t.hr, t.err_cnt AS today_errs, m.baseline_median\nFROM hourly_errors t JOIN med m ON t.service = m.service AND t.hr = m.hr\nWHERE ___\nORDER BY t.service ASC, t.hr ASC;"
    },
    "solution": "WITH ranked AS (\n  SELECT service, hr, err_cnt,\n    ROW_NUMBER() OVER (PARTITION BY service, hr ORDER BY err_cnt) AS rn,\n    COUNT(*) OVER (PARTITION BY service, hr) AS cnt\n  FROM hourly_errors WHERE dt < '2026-03-08'\n),\nmed AS (\n  SELECT service, hr, ROUND(AVG(err_cnt * 1.0), 1) AS baseline_median\n  FROM ranked WHERE rn IN ((cnt + 1) / 2, (cnt + 2) / 2) GROUP BY service, hr\n)\nSELECT t.service, t.hr, t.err_cnt AS today_errs, m.baseline_median\nFROM hourly_errors t JOIN med m ON t.service = m.service AND t.hr = m.hr\nWHERE t.dt = '2026-03-08' AND t.err_cnt > 3.0 * m.baseline_median\nORDER BY t.service ASC, t.hr ASC;",
    "explanation": "Using median (`12.0`) instead of mean (`174.0`) prevents yesterday's outlier incident from masking today's regression."
  },
  {
    "id": "sql-ops-t-19",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Kubernetes",
      "Rolling Update"
    ],
    "title": "Detect Rolling Update MaxUnavailable Violations",
    "prompt": "Deployment `'api'` requires `desired = 4` and `maxUnavailable = 1` (minimum `3` ready pods at all times!). From `pod_transitions(pod_id, ts, delta)` (`delta` is `+1` when pod turns Ready, `-1` when Terminated; assume initial ready count at `'09:59'` was 0 and transitions apply cleanly at `ts`), compute net ready pods after each timestamp (after steady state once ready first reached `>= 3`), and return timestamps where ready count dropped BELOW `3` (`ts`, `ready_pods`), ordered by `ts` ASC.",
    "schemaSql": "CREATE TABLE pod_transitions (pod_id TEXT, ts TEXT, delta INT);\nINSERT INTO pod_transitions VALUES\n('p1','10:00:00',1),('p2','10:00:00',1),('p3','10:00:00',1),('p4','10:00:00',1),\n('p1','10:05:00',-1),('p2','10:05:00',-1),\n('p5','10:06:00',1),('p6','10:07:00',1);",
    "tables": [
      "pod_transitions"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: ts, ready_pods\n",
    "hint": "Aggregate `SUM(delta)` per `ts` first! Otherwise processing `p1=-1` and `p2=-1` row-by-row at `'10:05:00'` shows two intermediate counts (`3` then `2`) instead of the true state at `'10:05:00'` (`2`)!",
    "partial": {
      "concepts": [
        "Timestamp-Collapsed Running Sum",
        "Availability Audit"
      ],
      "steps": [
        "Group `pod_transitions` by `ts` summing `delta`.",
        "Compute running `ready_pods = SUM(net_delta) OVER (ORDER BY ts)` and `max_seen = MAX(ready_pods) OVER (ORDER BY ts)`.",
        "Keep rows where `max_seen >= 3 AND ready_pods < 3`."
      ],
      "scaffold": "WITH per_ts AS (SELECT ts, SUM(delta) AS d FROM pod_transitions GROUP BY ts),\ns AS (\n  SELECT ts, SUM(d) OVER (ORDER BY ts) AS ready_pods FROM per_ts\n),\nw AS (\n  SELECT ts, ready_pods, MAX(ready_pods) OVER (ORDER BY ts) AS max_seen FROM s\n)\nSELECT ts, ready_pods FROM w WHERE ___"
    },
    "solution": "WITH per_ts AS (SELECT ts, SUM(delta) AS d FROM pod_transitions GROUP BY ts),\ns AS (\n  SELECT ts, SUM(d) OVER (ORDER BY ts) AS ready_pods FROM per_ts\n),\nw AS (\n  SELECT ts, ready_pods, MAX(ready_pods) OVER (ORDER BY ts) AS max_seen FROM s\n)\nSELECT ts, ready_pods FROM w WHERE max_seen >= 3 AND ready_pods < 3 ORDER BY ts ASC;",
    "explanation": "Notice at `10:05` two pods died together (`ready_pods = 2`), violating `minAvailable = 3`; by `10:06` (`3`) capacity recovered."
  },
  {
    "id": "sql-ops-t-20",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Security",
      "Prefix Match"
    ],
    "title": "Detect Cross-Namespace Secret Access Violations",
    "prompt": "Zero-trust rule: a pod in `pod_ns` may ONLY read secrets in `secret_access_logs(pod_ns, secret_name, accessed_at)` whose prefix before `'/'` matches `pod_ns` (OR `'shared'`). Find violating `(pod_ns, secret_name)` pairs along with `access_count` (`COUNT(*)`). Order by `access_count` DESC, `pod_ns` ASC, `secret_name` ASC.",
    "schemaSql": "CREATE TABLE secret_access_logs (pod_ns TEXT, secret_name TEXT, accessed_at TEXT);\nINSERT INTO secret_access_logs VALUES\n('payments','payments/stripe-key','10:00'),\n('payments','shared/tls-root','10:01'),\n('analytics','payments/stripe-key','10:02'),\n('analytics','payments/stripe-key','10:03'),\n('web','auth/jwt-signing','10:04');",
    "tables": [
      "secret_access_logs"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pod_ns, secret_name, access_count\n",
    "hint": "Extract secret namespace prefix via `SUBSTR(secret_name, 1, INSTR(secret_name, '/') - 1)` and keep rows where prefix is NOT `pod_ns` and NOT `'shared'`.",
    "partial": {
      "concepts": [
        "String Prefix Parsing",
        "Zero-Trust Audit"
      ],
      "steps": [
        "Extract `sec_ns = SUBSTR(secret_name, 1, INSTR(secret_name, '/') - 1)`.",
        "Filter `WHERE sec_ns NOT IN (pod_ns, 'shared')`.",
        "Group by `pod_ns, secret_name` and count."
      ],
      "scaffold": "SELECT pod_ns, secret_name, COUNT(*) AS access_count\nFROM secret_access_logs\nWHERE ___\nGROUP BY pod_ns, secret_name\nORDER BY access_count DESC, pod_ns ASC, secret_name ASC;"
    },
    "solution": "SELECT pod_ns, secret_name, COUNT(*) AS access_count\nFROM secret_access_logs\nWHERE SUBSTR(secret_name, 1, INSTR(secret_name, '/') - 1) NOT IN (pod_ns, 'shared')\nGROUP BY pod_ns, secret_name\nORDER BY access_count DESC, pod_ns ASC, secret_name ASC;",
    "explanation": "Checking path-prefix namespace boundaries detects lateral-movement secret access across Vault/K8s secret stores."
  },
  {
    "id": "sql-ops-t-21",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "LeetCode DB",
    "tags": [
      "Caching",
      "Hot Keys"
    ],
    "title": "Redis Hot-Key Concentration & Eviction Candidate Ranking",
    "prompt": "From `redis_ops(shard_id, key_name, ops_cnt)`, find shards where the SINGLE hottest key accounts for `>= 40.0%` of that shard's total ops. Return `shard_id`, `hot_key`, `key_ops`, and `shard_share_pct` rounded to 1 decimal, ordered by `shard_share_pct` DESC.",
    "schemaSql": "CREATE TABLE redis_ops (shard_id INT, key_name TEXT, ops_cnt INT);\nINSERT INTO redis_ops VALUES\n(0,'sess:vip',5000),(0,'sess:a',2000),(0,'sess:b',3000),\n(1,'cfg:global',9000),(1,'cfg:ui',1000),\n(2,'item:1',300),(2,'item:2',300),(2,'item:3',400);",
    "tables": [
      "redis_ops"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: shard_id, hot_key, key_ops, shard_share_pct\n",
    "hint": "Compute `shard_total = SUM(ops_cnt) OVER (PARTITION BY shard_id)` and `rn = ROW_NUMBER() OVER (PARTITION BY shard_id ORDER BY ops_cnt DESC, key_name ASC)` in a CTE, then filter `rn = 1 AND shard_share_pct >= 40.0`.",
    "partial": {
      "concepts": [
        "Window Share + Top-1",
        "Cache Hot-Key"
      ],
      "steps": [
        "Compute `100.0 * ops_cnt / SUM(ops_cnt) OVER (PARTITION BY shard_id)`.",
        "Rank per `shard_id` by `ops_cnt DESC, key_name ASC`.",
        "Filter `rn = 1 AND share >= 40.0`."
      ],
      "scaffold": "WITH s AS (\n  SELECT shard_id, key_name AS hot_key, ops_cnt AS key_ops,\n    ROUND(100.0 * ops_cnt / SUM(ops_cnt) OVER (PARTITION BY shard_id), 1) AS shard_share_pct,\n    ROW_NUMBER() OVER (PARTITION BY ___ ORDER BY ___) AS rn\n  FROM redis_ops\n)\nSELECT shard_id, hot_key, key_ops, shard_share_pct\nFROM s WHERE rn = 1 AND shard_share_pct >= 40.0\nORDER BY shard_share_pct DESC;"
    },
    "solution": "WITH s AS (\n  SELECT shard_id, key_name AS hot_key, ops_cnt AS key_ops,\n    ROUND(100.0 * ops_cnt / SUM(ops_cnt) OVER (PARTITION BY shard_id), 1) AS shard_share_pct,\n    ROW_NUMBER() OVER (PARTITION BY shard_id ORDER BY ops_cnt DESC, key_name ASC) AS rn\n  FROM redis_ops\n)\nSELECT shard_id, hot_key, key_ops, shard_share_pct\nFROM s WHERE rn = 1 AND shard_share_pct >= 40.0\nORDER BY shard_share_pct DESC;",
    "explanation": "Hot keys cause single-threaded Redis shard saturation even when cluster average CPU looks healthy."
  },
  {
    "id": "sql-ops-t-22",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "DataLemur",
    "tags": [
      "Traffic",
      "Failover"
    ],
    "title": "Effective Weighted DNS Traffic Distribution Excluding Unhealthy Endpoints",
    "prompt": "Global load balancer `glb_endpoints(pool, region, weight, is_healthy)` routes traffic proportionally by `weight` ONLY across `is_healthy = 1` endpoints in each `pool`. Compute each healthy endpoint's effective `traffic_pct = ROUND(100.0 * weight / SUM_healthy_weight, 1)` (unhealthy endpoints get `0.0`). Return `pool`, `region`, and `traffic_pct`, ordered by `pool` ASC, `traffic_pct` DESC, `region` ASC.",
    "schemaSql": "CREATE TABLE glb_endpoints (pool TEXT, region TEXT, weight INT, is_healthy INT);\nINSERT INTO glb_endpoints VALUES\n('api','us-east',50,1),('api','us-west',50,0),('api','eu-west',25,1),\n('web','us-east',60,1),('web','us-west',40,1);",
    "tables": [
      "glb_endpoints"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: pool, region, traffic_pct\n",
    "hint": "Compute `SUM(CASE WHEN is_healthy = 1 THEN weight ELSE 0 END) OVER (PARTITION BY pool)` as the denominator, and multiply `is_healthy * weight` in the numerator (guarding `healthy_sum = 0` with `NULLIF(..., 0)`!).",
    "partial": {
      "concepts": [
        "Conditional Window Sum",
        "NULLIF Divide Guard"
      ],
      "steps": [
        "Calculate `healthy_wt = SUM(CASE WHEN is_healthy = 1 THEN weight ELSE 0 END) OVER (PARTITION BY pool)`.",
        "Compute `COALESCE(ROUND(100.0 * (CASE WHEN is_healthy = 1 THEN weight ELSE 0 END) / NULLIF(healthy_wt, 0), 1), 0.0)`.",
        "Order by `pool ASC, traffic_pct DESC, region ASC`."
      ],
      "scaffold": "WITH w AS (\n  SELECT pool, region, weight, is_healthy,\n    SUM(CASE WHEN ___ THEN weight ELSE 0 END) OVER (PARTITION BY pool) AS h_sum\n  FROM glb_endpoints\n)\nSELECT pool, region,\n  COALESCE(ROUND(100.0 * (CASE WHEN ___ THEN weight ELSE 0 END) / NULLIF(h_sum, 0), 1), 0.0) AS traffic_pct\nFROM w ORDER BY pool ASC, traffic_pct DESC, region ASC;"
    },
    "solution": "WITH w AS (\n  SELECT pool, region, weight, is_healthy,\n    SUM(CASE WHEN is_healthy = 1 THEN weight ELSE 0 END) OVER (PARTITION BY pool) AS h_sum\n  FROM glb_endpoints\n)\nSELECT pool, region,\n  COALESCE(ROUND(100.0 * (CASE WHEN is_healthy = 1 THEN weight ELSE 0 END) / NULLIF(h_sum, 0), 1), 0.0) AS traffic_pct\nFROM w ORDER BY pool ASC, traffic_pct DESC, region ASC;",
    "explanation": "When `api/us-west` fails health checks, `us-east` surges from 40% to `66.7%` and `eu-west` to `33.3%` — vital capacity math before regional failovers."
  },
  {
    "id": "sql-ops-t-23",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "StrataScratch",
    "tags": [
      "Security",
      "KMS"
    ],
    "title": "Orphaned Encrypted Secrets Referencing Disabled or Missing KMS Keys",
    "prompt": "Compare `secrets_meta(secret_name, kms_key_id)` against `kms_keys(kms_key_id, state)` (`'ENABLED'` vs `'DISABLED'`/`'PENDING_DELETE'`). Return `secret_name`, `kms_key_id`, and `issue` (`'KEY_MISSING'` if not in `kms_keys`, else `'KEY_' || state` for non-`ENABLED` keys). Order by `secret_name` ASC.",
    "schemaSql": "CREATE TABLE kms_keys (kms_key_id TEXT, state TEXT);\nCREATE TABLE secrets_meta (secret_name TEXT, kms_key_id TEXT);\nINSERT INTO kms_keys VALUES ('k-1','ENABLED'),('k-2','DISABLED'),('k-3','PENDING_DELETE');\nINSERT INTO secrets_meta VALUES ('db-pass','k-1'),('jwt-key','k-2'),('old-tok','k-3'),('api-key','k-999');",
    "tables": [
      "kms_keys",
      "secrets_meta"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: secret_name, kms_key_id, issue\n",
    "hint": "Left join `secrets_meta` to `kms_keys`, keeping rows where `k.kms_key_id IS NULL OR k.state <> 'ENABLED'`.",
    "partial": {
      "concepts": [
        "LEFT JOIN + State Classification",
        "KMS Dependency Audit"
      ],
      "steps": [
        "`LEFT JOIN kms_keys k ON s.kms_key_id = k.kms_key_id`.",
        "Filter `WHERE k.kms_key_id IS NULL OR k.state <> 'ENABLED'`.",
        "Format `CASE WHEN k.kms_key_id IS NULL THEN 'KEY_MISSING' ELSE 'KEY_' || k.state END`."
      ],
      "scaffold": "SELECT s.secret_name, s.kms_key_id,\n  CASE WHEN ___ THEN 'KEY_MISSING' ELSE 'KEY_' || k.state END AS issue\nFROM secrets_meta s\nLEFT JOIN kms_keys k ON s.kms_key_id = k.kms_key_id\nWHERE ___\nORDER BY s.secret_name ASC;"
    },
    "solution": "SELECT s.secret_name, s.kms_key_id,\n  CASE WHEN k.kms_key_id IS NULL THEN 'KEY_MISSING' ELSE 'KEY_' || k.state END AS issue\nFROM secrets_meta s\nLEFT JOIN kms_keys k ON s.kms_key_id = k.kms_key_id\nWHERE k.kms_key_id IS NULL OR k.state <> 'ENABLED'\nORDER BY s.secret_name ASC;",
    "explanation": "Deleting or disabling a KMS CMK silently bricks every microservice reading secrets encrypted under that key."
  },
  {
    "id": "sql-ops-t-24",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "pgexercises",
    "tags": [
      "Observability",
      "Cost Attribution"
    ],
    "title": "Compute Effective Bandwidth Cost Across Tiers With Burst Surcharge",
    "prompt": "CDN bandwidth in `cdn_usage(tenant, dt, gb_out)` charges `$0.08/GB` up to `100` GB/day, and `$0.12/GB` for burst traffic above `100` GB on any day! Sum monthly bills per `tenant`, plus compute `burst_pct = ROUND(100.0 * SUM(burst_cost) / SUM(day_cost), 1)`. Return `tenant`, `total_gb`, `total_bill`, and `burst_pct`, ordered by `total_bill` DESC.",
    "schemaSql": "CREATE TABLE cdn_usage (tenant TEXT, dt TEXT, gb_out REAL);\nINSERT INTO cdn_usage VALUES\n('acme','2026-03-01',80),('acme','2026-03-02',150),\n('beta','2026-03-01',200),('beta','2026-03-02',200),\n('gamma','2026-03-01',50);",
    "tables": [
      "cdn_usage"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return columns: tenant, total_gb, total_bill, burst_pct\n",
    "hint": "Compute `base_cost = MIN(gb_out, 100) * 0.08` and `burst_cost = MAX(0, gb_out - 100) * 0.12` per row BEFORE grouping by `tenant`!",
    "partial": {
      "concepts": [
        "Row-Level Tier Pricing Before Aggregation"
      ],
      "steps": [
        "CTE: compute `base_cost` and `burst_cost` per daily row.",
        "Group by `tenant`, summing `gb_out`, `(base_cost + burst_cost)`, and `burst_cost`.",
        "Calculate `burst_pct`."
      ],
      "scaffold": "WITH d AS (\n  SELECT tenant, gb_out,\n    MIN(gb_out, 100) * 0.08 AS base_c,\n    MAX(0, gb_out - 100) * 0.12 AS burst_c\n  FROM cdn_usage\n)\nSELECT tenant, ROUND(___, ___), 1) AS total_gb,\n  ROUND(___, ___), 2) AS total_bill,\n  ROUND(___, ___) / SUM(base_c + burst_c), 1) AS burst_pct\nFROM d GROUP BY ___"
    },
    "solution": "WITH d AS (\n  SELECT tenant, gb_out,\n    MIN(gb_out, 100) * 0.08 AS base_c,\n    MAX(0, gb_out - 100) * 0.12 AS burst_c\n  FROM cdn_usage\n)\nSELECT tenant, ROUND(SUM(gb_out), 1) AS total_gb,\n  ROUND(SUM(base_c + burst_c), 2) AS total_bill,\n  ROUND(100.0 * SUM(burst_c) / SUM(base_c + burst_c), 1) AS burst_pct\nFROM d GROUP BY tenant ORDER BY total_bill DESC;",
    "explanation": "Daily burst thresholds must be evaluated at daily grain before summing monthly tenant invoices."
  },
  {
    "id": "sql-ops-t-25",
    "lang": "sql",
    "track": "devops",
    "diff": "tough",
    "style": "SRE Runbook",
    "tags": [
      "Incidents",
      "Root Cause"
    ],
    "title": "Identify Root-Cause Upstream Incident Trigger",
    "prompt": "During an outage window, `service_graph(caller, callee)` shows dependencies (`caller` depends on `callee`) and `failing_services(service, failed_at)` lists failing services. A `service` is a ROOT-CAUSE candidate if it is failing AND NONE of its downstream dependencies (`callee`) are ALSO failing (or failed strictly earlier!). Return all root-cause `service`s (failing with zero failing dependencies `callee`), ordered by `service` ASC.",
    "schemaSql": "CREATE TABLE service_graph (caller TEXT, callee TEXT);\nCREATE TABLE failing_services (service TEXT, failed_at TEXT);\nINSERT INTO service_graph VALUES\n('web','gateway'),('gateway','auth'),('gateway','orders'),('orders','pg-primary'),('auth','redis');\nINSERT INTO failing_services VALUES\n('web','10:03'),('gateway','10:02'),('orders','10:01'),('pg-primary','10:00'),('auth','10:01');",
    "tables": [
      "service_graph",
      "failing_services"
    ],
    "expectedOrderMatters": true,
    "starterCode": "-- Return column: service\n",
    "hint": "Wait: check `auth` vs `pg-primary`! `auth` depends on `redis` (`redis` is NOT in `failing_services`!), while `orders` depends on `pg-primary` (`pg-primary` IS failing!). So BOTH `pg-primary` AND `auth` have zero failing dependencies! Use `NOT EXISTS` on `service_graph g JOIN failing_services f2 ON g.callee = f2.service`.",
    "partial": {
      "concepts": [
        "Graph Sink Anti-Join",
        "NOT EXISTS"
      ],
      "steps": [
        "Start from `failing_services f`.",
        "Exclude `f.service` if `EXISTS` an edge `g.caller = f.service` whose `g.callee` is ALSO in `failing_services`.",
        "Order by `f.service ASC`."
      ],
      "scaffold": "SELECT f.service\nFROM failing_services f\nWHERE ___\n  SELECT 1 FROM service_graph g\n  JOIN failing_services f2 ON g.callee = f2.service\n  WHERE ___\n)\nORDER BY f.service ASC;"
    },
    "solution": "SELECT f.service\nFROM failing_services f\nWHERE NOT EXISTS (\n  SELECT 1 FROM service_graph g\n  JOIN failing_services f2 ON g.callee = f2.service\n  WHERE g.caller = f.service\n)\nORDER BY f.service ASC;",
    "explanation": "Finding leaf-failing nodes in the dependency graph cuts through cascading symptom pages (`web`, `gateway`, `orders`) directly to root failures (`auth`, `pg-primary`)."
  }
];
