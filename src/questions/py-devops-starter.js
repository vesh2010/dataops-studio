module.exports = [
  {
    id: "py-devops-s-01",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "SRE Warmup",
    tags: ["HTTP", "Alerts"],
    title: "Count 5xx Server Errors",
    prompt: "Write `count_5xx(codes: list[int]) -> int` returning how many HTTP status codes satisfy `500 <= c <= 599`.",
    fnName: "count_5xx",
    starterCode: "def count_5xx(codes: list[int]) -> int:\n    pass\n",
    testCases: [
      { label: "Counts 5xx only", code: "assert count_5xx([200, 502, 404, 500, 503]) == 3" }
    ],
    hint: "Count codes matching `500 <= c < 600`.",
    partial: {
      concepts: ["Chained Comparison"],
      steps: ["Check `500 <= c <= 599` in a generator sum."],
      scaffold: "def count_5xx(codes: list[int]) -> int:\n    return sum(1 for c in codes if 500 <= c <= ___)\n"
    },
    solution: `def count_5xx(codes: list[int]) -> int:\n    return sum(1 for c in codes if 500 <= c <= 599)`,
    explanation: "Chained comparisons read cleanly for HTTP status bucket monitoring."
  },
  {
    id: "py-devops-s-02",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Log Parsing",
    tags: ["Logs", "Filtering"],
    title: "Keep Lines Containing ERROR",
    prompt: "Write `error_lines(lines: list[str]) -> list[str]` returning only log lines containing `'ERROR'`.",
    fnName: "error_lines",
    starterCode: "def error_lines(lines: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Filters ERROR substring", code: "assert error_lines(['INFO ok', 'ERROR db down', 'WARN slow']) == ['ERROR db down']" }
    ],
    hint: "Check `'ERROR' in ln`.",
    partial: {
      concepts: ["Substring Membership"],
      steps: ["Filter `[ln for ln in lines if 'ERROR' in ln]`."],
      scaffold: "def error_lines(lines: list[str]) -> list[str]:\n    return [ln for ln in lines if ___ in ln]\n"
    },
    solution: `def error_lines(lines: list[str]) -> list[str]:\n    return [ln for ln in lines if 'ERROR' in ln]`,
    explanation: "Quick substring log filtering extracts error lines during container debugging."
  },
  {
    id: "py-devops-s-03",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["Pods", "all()"],
    title: "Check If All Pods Are Running",
    prompt: "Write `all_running(statuses: list[str]) -> bool` returning `True` only if the list is non-empty and every status equals `'Running'`.",
    fnName: "all_running",
    starterCode: "def all_running(statuses: list[str]) -> bool:\n    pass\n",
    testCases: [
      { label: "All running", code: "assert all_running(['Running', 'Running']) is True" },
      { label: "One pending", code: "assert all_running(['Running', 'Pending']) is False" },
      { label: "Empty deployment", code: "assert all_running([]) is False" }
    ],
    hint: "Return `bool(statuses) and all(s == 'Running' for s in statuses)`.",
    partial: {
      concepts: ["all()", "Non-empty Guard"],
      steps: ["Ensure `statuses` isn't empty (`bool(statuses)`).", "Verify every entry equals `'Running'`."],
      scaffold: "def all_running(statuses: list[str]) -> bool:\n    return bool(statuses) and ___(s == 'Running' for s in statuses)\n"
    },
    solution: `def all_running(statuses: list[str]) -> bool:\n    return bool(statuses) and all(s == 'Running' for s in statuses)`,
    explanation: "`all([])` returns `True` in Python—checking `bool(statuses)` prevents passing an empty deployment!"
  },
  {
    id: "py-devops-s-04",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Security",
    tags: ["Strings", "Masking"],
    title: "Mask API Key Keeping Last 4 Characters",
    prompt: "Write `mask_secret(token: str) -> str` returning `'***'` plus the last 4 characters (or `'***'` if shorter than 4).",
    fnName: "mask_secret",
    starterCode: "def mask_secret(token: str) -> str:\n    pass\n",
    testCases: [
      { label: "Long key", code: "assert mask_secret('sk_live_987654') == '***7654'" },
      { label: "Short token", code: "assert mask_secret('abc') == '***'" }
    ],
    hint: "Check `len(token) < 4`, else `'***' + token[-4:]`.",
    partial: {
      concepts: ["Negative Slicing [-4:]"],
      steps: ["If `len(token) < 4`, return `'***'`.", "Otherwise return `'***' + token[-4:]`."],
      scaffold: "def mask_secret(token: str) -> str:\n    return '***' if len(token) < 4 else '***' + token[___:]\n"
    },
    solution: `def mask_secret(token: str) -> str:\n    return '***' if len(token) < 4 else '***' + token[-4:]`,
    explanation: "Redacting tokens safely in CI logs still shows the trailing 4 chars for debugging."
  },
  {
    id: "py-devops-s-05",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Networking",
    tags: ["split", "Ports"],
    title: "Parse Port From Host-Port String",
    prompt: "Write `extract_port(addr: str) -> int` extracting the integer port from `'host:port'` (e.g. `'redis.internal:6379'` -> `6379`).",
    fnName: "extract_port",
    starterCode: "def extract_port(addr: str) -> int:\n    pass\n",
    testCases: [
      { label: "Service endpoint", code: "assert extract_port('redis.internal:6379') == 6379" }
    ],
    hint: "Use `int(addr.rsplit(':', 1)[1])`.",
    partial: {
      concepts: ["rsplit(':', 1)", "int()"],
      steps: ["Split from right on `':'`.", "Cast the port part to `int`."],
      scaffold: "def extract_port(addr: str) -> int:\n    return int(addr.rsplit(':', 1)[___])\n"
    },
    solution: `def extract_port(addr: str) -> int:\n    return int(addr.rsplit(':', 1)[1])`,
    explanation: "Using `rsplit(':', 1)` even works safely if host strings include schemes or colons."
  },
  {
    id: "py-devops-s-06",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Containers",
    tags: ["Strings", "Docker Tags"],
    title: "Format Container Image Reference",
    prompt: "Write `image_ref(repo: str, tag: str = 'latest') -> str` returning `f'{repo}:{tag}'` (defaulting empty/None `tag` to `'latest'`).",
    fnName: "image_ref",
    starterCode: "def image_ref(repo: str, tag: str = 'latest') -> str:\n    pass\n",
    testCases: [
      { label: "Explicit sha tag", code: "assert image_ref('ghcr.io/app', 'v1.4') == 'ghcr.io/app:v1.4'" },
      { label: "Empty tag fallback", code: "assert image_ref('nginx', '') == 'nginx:latest'" }
    ],
    hint: "Use `tag or 'latest'` in an f-string.",
    partial: {
      concepts: ["f-string", "Default Fallback"],
      steps: ["Format `f\"{repo}:{tag or 'latest'}\"`."],
      scaffold: "def image_ref(repo: str, tag: str = 'latest') -> str:\n    return f\"{repo}:{___ or 'latest'}\"\n"
    },
    solution: `def image_ref(repo: str, tag: str = 'latest') -> str:\n    return f"{repo}:{tag or 'latest'}"`,
    explanation: "Standardizing container image strings avoids malformed Docker build tags."
  },
  {
    id: "py-devops-s-07",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "SRE Metrics",
    tags: ["Percentage", "Alerts"],
    title: "Flag High Disk Nodes (>= 85%)",
    prompt: "Write `disk_alerts(nodes: list[dict]) -> list[str]` returning `node['host']` for nodes where `used * 100 / total >= 85`.",
    fnName: "disk_alerts",
    starterCode: "def disk_alerts(nodes: list[dict]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Detects full disk", code: "assert disk_alerts([{'host': 'n1', 'used': 85, 'total': 100}, {'host': 'n2', 'used': 50, 'total': 100}]) == ['n1']" }
    ],
    hint: "Compute `n['used'] * 100 / n['total'] >= 85` per node.",
    partial: {
      concepts: ["Percentage Formula"],
      steps: ["Check `n['used'] * 100 / n['total'] >= 85`.", "Collect `n['host']`."],
      scaffold: "def disk_alerts(nodes: list[dict]) -> list[str]:\n    return [n['host'] for n in nodes if n['used'] * 100 / n['total'] >= ___]\n"
    },
    solution: `def disk_alerts(nodes: list[dict]) -> list[str]:\n    return [n['host'] for n in nodes if n['used'] * 100 / n['total'] >= 85]`,
    explanation: "Early disk pressure alerts prevent node eviction and database WAL stalls."
  },
  {
    id: "py-devops-s-08",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Config Parsing",
    tags: ["split", "Env Vars"],
    title: "Parse KEY=VALUE Env Line",
    prompt: "Write `parse_env_line(line: str) -> tuple[str, str]` splitting once on `'='` and stripping outer spaces (e.g. `' PORT = 8080 '` -> `('PORT', '8080')`).",
    fnName: "parse_env_line",
    starterCode: "def parse_env_line(line: str) -> tuple:\n    pass\n",
    testCases: [
      { label: "Keeps extra = in value", code: "assert parse_env_line(' DSN = postgres://u:p=1@db ') == ('DSN', 'postgres://u:p=1@db')" }
    ],
    hint: "Use `line.split('=', 1)` so `'='` characters inside secrets/URLs stay intact.",
    partial: {
      concepts: ["split('=', 1)"],
      steps: ["Split once on `=`.", "Return stripped `(k.strip(), v.strip())`."],
      scaffold: "def parse_env_line(line: str) -> tuple:\n    k, v = line.split('=', ___)\n    return k.strip(), v.strip()\n"
    },
    solution: `def parse_env_line(line: str) -> tuple:\n    k, v = line.split('=', 1)\n    return k.strip(), v.strip()`,
    explanation: "Splitting with `maxsplit=1` prevents corrupting base64 tokens or query strings containing `=`."
  },
  {
    id: "py-devops-s-09",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Networking",
    tags: ["startswith", "IPs"],
    title: "Filter Private 10.x IP Addresses",
    prompt: "Write `private_10_ips(ips: list[str]) -> list[str]` returning only IP strings starting with `'10.'`.",
    fnName: "private_10_ips",
    starterCode: "def private_10_ips(ips: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Filters 10.x CIDR", code: "assert private_10_ips(['10.0.1.5', '54.12.1.2', '10.20.0.1']) == ['10.0.1.5', '10.20.0.1']" }
    ],
    hint: "Use `[ip for ip in ips if ip.startswith('10.')]`.",
    partial: {
      concepts: ["startswith()"],
      steps: ["Check `ip.startswith('10.')`."],
      scaffold: "def private_10_ips(ips: list[str]) -> list[str]:\n    return [ip for ip in ips if ip.___('10.')]\n"
    },
    solution: `def private_10_ips(ips: list[str]) -> list[str]:\n    return [ip for ip in ips if ip.startswith('10.')]`,
    explanation: "Quick RFC1918 prefix checks separate internal VPC traffic from public clients."
  },
  {
    id: "py-devops-s-10",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["Pods", "Restarts"],
    title: "Count CrashLooping / Restarted Pods",
    prompt: "Write `restarted_pods(pods: list[dict]) -> int` counting how many pod dicts have `p['restarts'] > 0`.",
    fnName: "restarted_pods",
    starterCode: "def restarted_pods(pods: list[dict]) -> int:\n    pass\n",
    testCases: [
      { label: "Counts nonzero restarts", code: "assert restarted_pods([{'n': 'a', 'restarts': 0}, {'n': 'b', 'restarts': 4}]) == 1" }
    ],
    hint: "Use `sum(1 for p in pods if p['restarts'] > 0)`.",
    partial: {
      concepts: ["Generator Sum"],
      steps: ["Count pods where `p['restarts'] > 0`."],
      scaffold: "def restarted_pods(pods: list[dict]) -> int:\n    return sum(1 for p in pods if p['restarts'] > ___)\n"
    },
    solution: `def restarted_pods(pods: list[dict]) -> int:\n    return sum(1 for p in pods if p['restarts'] > 0)`,
    explanation: "Watching non-zero restart counts detects silent container OOMKills early."
  },
  {
    id: "py-devops-s-11",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "SRE Metrics",
    tags: ["Math", "Uptime"],
    title: "Compute Uptime Availability Percentage",
    prompt: "Write `uptime_pct(up_checks: int, total_checks: int) -> float` returning `round(up_checks * 100.0 / total_checks, 2)` (return `100.0` if `total_checks == 0`).",
    fnName: "uptime_pct",
    starterCode: "def uptime_pct(up_checks: int, total_checks: int) -> float:\n    pass\n",
    testCases: [
      { label: "Partial uptime", code: "assert uptime_pct(995, 1000) == 99.5" },
      { label: "Zero checks", code: "assert uptime_pct(0, 0) == 100.0" }
    ],
    hint: "Return `100.0` when `total_checks == 0`, else `round(up_checks * 100.0 / total_checks, 2)`.",
    partial: {
      concepts: ["Zero Guard", "round()"],
      steps: ["Guard `total_checks == 0`.", "Calculate rounded uptime percentage."],
      scaffold: "def uptime_pct(up_checks: int, total_checks: int) -> float:\n    return 100.0 if total_checks == 0 else round(up_checks * ___ / total_checks, 2)\n"
    },
    solution: `def uptime_pct(up_checks: int, total_checks: int) -> float:\n    return 100.0 if total_checks == 0 else round(up_checks * 100.0 / total_checks, 2)`,
    explanation: "SLI calculation converts raw probe successes into an SLO percentage."
  },
  {
    id: "py-devops-s-12",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["Strings", "Memory Parsing"],
    title: "Parse Kubernetes Mi Memory String",
    prompt: "Write `parse_mi(spec: str) -> int` converting `'512Mi'` -> `512` and `'1024Mi'` -> `1024`.",
    fnName: "parse_mi",
    starterCode: "def parse_mi(spec: str) -> int:\n    pass\n",
    testCases: [
      { label: "Strips Mi suffix", code: "assert parse_mi('512Mi') == 512" }
    ],
    hint: "Strip `'Mi'` from the end with `spec.removesuffix('Mi')` (or `spec[:-2]`) and cast `int(...)`.",
    partial: {
      concepts: ["removesuffix / slice", "int()"],
      steps: ["Remove trailing `'Mi'`.", "Convert digits to `int`."],
      scaffold: "def parse_mi(spec: str) -> int:\n    return int(spec.strip().replace(___, ''))\n"
    },
    solution: `def parse_mi(spec: str) -> int:\n    return int(spec.strip().replace('Mi', ''))`,
    explanation: "Summing YAML pod memory requests requires parsing `Mi` units into integers."
  },
  {
    id: "py-devops-s-13",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Networking",
    tags: ["URLs", "strip"],
    title: "Join Base URL and Endpoint Safely",
    prompt: "Write `join_url(base: str, path: str) -> str` avoiding double slashes (e.g. `('https://api.co/', '/v1/health')` -> `'https://api.co/v1/health'`).",
    fnName: "join_url",
    starterCode: "def join_url(base: str, path: str) -> str:\n    pass\n",
    testCases: [
      { label: "Both have slashes", code: "assert join_url('https://api.co/', '/v1/health') == 'https://api.co/v1/health'" },
      { label: "Neither has slash", code: "assert join_url('https://api.co', 'metrics') == 'https://api.co/metrics'" }
    ],
    hint: "Strip trailing `'/'` from `base` and leading `'/'` from `path`, then join with `'/'`.",
    partial: {
      concepts: ["rstrip('/')", "lstrip('/')"],
      steps: ["Use `base.rstrip('/')` and `path.lstrip('/')`."],
      scaffold: "def join_url(base: str, path: str) -> str:\n    return f\"{base.___('/')}/{path.lstrip('/')}\"\n"
    },
    solution: `def join_url(base: str, path: str) -> str:\n    return f"{base.rstrip('/')}/{path.lstrip('/')}"`,
    explanation: "Cleaning leading/trailing slashes prevents HTTP 404 errors caused by `//v1`."
  },
  {
    id: "py-devops-s-14",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "APM Traces",
    tags: ["max", "Latency"],
    title: "Find Worst Tail Latency",
    prompt: "Write `max_latency(samples: list[int]) -> int` returning the maximum latency or `0` if empty.",
    fnName: "max_latency",
    starterCode: "def max_latency(samples: list[int]) -> int:\n    pass\n",
    testCases: [
      { label: "Max value", code: "assert max_latency([12, 340, 89]) == 340" },
      { label: "Empty samples", code: "assert max_latency([]) == 0" }
    ],
    hint: "`max(samples, default=0)` avoids `ValueError` on empty lists!",
    partial: {
      concepts: ["max(seq, default=0)"],
      steps: ["Call `max(samples, default=0)`."],
      scaffold: "def max_latency(samples: list[int]) -> int:\n    return max(samples, ___=0)\n"
    },
    solution: `def max_latency(samples: list[int]) -> int:\n    return max(samples, default=0)`,
    explanation: "`default=0` prevents exceptions when an endpoint receives zero traffic."
  },
  {
    id: "py-devops-s-15",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Observability",
    tags: ["Strings", "Prometheus"],
    title: "Format Prometheus Gauge Line",
    prompt: "Write `prom_metric(name: str, service: str, val: float) -> str` returning `'name{service=\"svc\"} val'`.",
    fnName: "prom_metric",
    starterCode: "def prom_metric(name: str, service: str, val: float) -> str:\n    pass\n",
    testCases: [
      { label: "Valid Prometheus text format", code: "assert prom_metric('cpu_pct', 'auth', 42.5) == 'cpu_pct{service=\"auth\"} 42.5'" }
    ],
    hint: "Watch curly brace escaping inside f-strings (`{{` and `}}`).",
    partial: {
      concepts: ["Escaped Braces in f-strings"],
      steps: ["Double curly braces `{{...}}` inside Python f-strings."],
      scaffold: "def prom_metric(name: str, service: str, val: float) -> str:\n    return f'{name}{{service=\"{___}\"}} {val}'\n"
    },
    solution: `def prom_metric(name: str, service: str, val: float) -> str:\n    return f'{name}{{service="{service}"}} {val}'`,
    explanation: "Exposing Prometheus exposition format lets scrapers ingest custom metrics cleanly."
  },
  {
    id: "py-devops-s-16",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "CI/CD Config",
    tags: ["Lists", "any()"],
    title: "Detect If Any Service Exceeds Timeout",
    prompt: "Write `has_timeout(latencies: list[int], limit_ms: int) -> bool` returning `True` if any sample `> limit_ms`.",
    fnName: "has_timeout",
    starterCode: "def has_timeout(latencies: list[int], limit_ms: int) -> bool:\n    pass\n",
    testCases: [
      { label: "Timeout present", code: "assert has_timeout([100, 200, 1500], 1000) is True" },
      { label: "All within SLA", code: "assert has_timeout([100, 200], 1000) is False" }
    ],
    hint: "Use `any(x > limit_ms for x in latencies)`.",
    partial: {
      concepts: ["any()"],
      steps: ["Short-circuit check with `any(x > limit_ms ...)`."],
      scaffold: "def has_timeout(latencies: list[int], limit_ms: int) -> bool:\n    return ___(x > limit_ms for x in latencies)\n"
    },
    solution: `def has_timeout(latencies: list[int], limit_ms: int) -> bool:\n    return any(x > limit_ms for x in latencies)`,
    explanation: "`any()` stops scanning immediately on the first failing request."
  },
  {
    id: "py-devops-s-17",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Release Ops",
    tags: ["SemVer", "Tuples"],
    title: "Parse Semantic Version Tuple",
    prompt: "Write `parse_semver(tag: str) -> tuple[int, int, int]` turning `'v1.12.3'` or `'1.12.3'` into `(1, 12, 3)`.",
    fnName: "parse_semver",
    starterCode: "def parse_semver(tag: str) -> tuple:\n    pass\n",
    testCases: [
      { label: "With leading v", code: "assert parse_semver('v1.12.3') == (1, 12, 3)" },
      { label: "Numeric sorting", code: "assert parse_semver('v1.10.0') > parse_semver('v1.2.9')" }
    ],
    hint: "Strip `'v'`, split on `'.'`, and convert parts to `int` inside a `tuple`.",
    partial: {
      concepts: ["lstrip('v')", "tuple()"],
      steps: ["Remove leading `'v'`.", "Split by `'.'` and convert to `int`s."],
      scaffold: "def parse_semver(tag: str) -> tuple:\n    return tuple(int(p) for p in tag.lstrip(___).split('.'))\n"
    },
    solution: `def parse_semver(tag: str) -> tuple:\n    return tuple(int(p) for p in tag.lstrip('v').split('.'))`,
    explanation: "Integer tuples compare `'1.10.0' > '1.2.9'` properly whereas string sorting gets it wrong."
  },
  {
    id: "py-devops-s-18",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Logs",
    tags: ["Sets", "Duplicates"],
    title: "Detect Duplicate Hostnames in Inventory",
    prompt: "Write `has_duplicate_hosts(hosts: list[str]) -> bool` returning `True` if any hostname appears more than once.",
    fnName: "has_duplicate_hosts",
    starterCode: "def has_duplicate_hosts(hosts: list[str]) -> bool:\n    pass\n",
    testCases: [
      { label: "Duplicate exists", code: "assert has_duplicate_hosts(['web1', 'db1', 'web1']) is True" },
      { label: "All unique", code: "assert has_duplicate_hosts(['web1', 'db1']) is False" }
    ],
    hint: "Compare `len(set(hosts)) != len(hosts)`.",
    partial: {
      concepts: ["Set Uniqueness Check"],
      steps: ["Check if unique count differs from list length."],
      scaffold: "def has_duplicate_hosts(hosts: list[str]) -> bool:\n    return len(___(hosts)) != len(hosts)\n"
    },
    solution: `def has_duplicate_hosts(hosts: list[str]) -> bool:\n    return len(set(hosts)) != len(hosts)`,
    explanation: "Checking `len(set(x)) != len(x)` catches duplicate Ansible/Terraform host definitions fast."
  },
  {
    id: "py-devops-s-19",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Monitoring SQL/Py",
    tags: ["Dicts", "Grouping"],
    title: "Group Alert Counts by Service",
    prompt: "Write `alert_counts(rows: list[dict]) -> dict[str, int]` counting how many alert dicts exist per `r['service']`.",
    fnName: "alert_counts",
    starterCode: "def alert_counts(rows: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Counts per service", code: "assert alert_counts([{'service': 'api'}, {'service': 'db'}, {'service': 'api'}]) == {'api': 2, 'db': 1}" }
    ],
    hint: "Accumulate with `out[svc] = out.get(svc, 0) + 1`.",
    partial: {
      concepts: ["dict.get()"],
      steps: ["Iterate `rows`, read `s = r['service']`, increment count."],
      scaffold: "def alert_counts(rows: list[dict]) -> dict:\n    out = {}\n    for r in rows:\n        s = r['service']\n        out[s] = out.___(s, 0) + 1\n    return out\n"
    },
    solution: `def alert_counts(rows: list[dict]) -> dict:\n    out = {}\n    for r in rows:\n        s = r['service']\n        out[s] = out.get(s, 0) + 1\n    return out`,
    explanation: "Grouping incidents by service identifies which component needs immediate remediation."
  },
  {
    id: "py-devops-s-20",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Helm / YAML",
    tags: ["Strings", "Identifiers"],
    title: "Sanitize Branch Name for Preview Subdomain",
    prompt: "Write `preview_slug(branch: str) -> str` lowercasing and replacing `'/'` and `'_'` with `'-'`, trimmed to at most `30` chars without trailing `'-'`.",
    fnName: "preview_slug",
    starterCode: "def preview_slug(branch: str) -> str:\n    pass\n",
    testCases: [
      { label: "Feature branch", code: "assert preview_slug('Feature/Auth_Fix') == 'feature-auth-fix'" },
      { label: "Long branch trimmed cleanly", code: "assert preview_slug('feat/' + 'a' * 40).endswith('-') is False" }
    ],
    hint: "Chain `.lower().replace('/', '-').replace('_', '-')[:30].strip('-')`.",
    partial: {
      concepts: ["DNS Label Rules", "Slicing"],
      steps: ["Lowercase and replace slashes/underscores with hyphens.", "Slice to 30 and strip trailing `-`."],
      scaffold: "def preview_slug(branch: str) -> str:\n    return branch.lower().replace('/', '-').replace('_', '-')[:___].strip('-')\n"
    },
    solution: `def preview_slug(branch: str) -> str:\n    return branch.lower().replace('/', '-').replace('_', '-')[:30].strip('-')`,
    explanation: "DNS preview URLs and Kubernetes namespace labels forbid uppercase letters and underscores."
  },
  {
    id: "py-devops-s-21",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Cloud Cost",
    tags: ["Dicts", "Sorting"],
    title: "Sort Microservices by Monthly Cost Desc",
    prompt: "Write `top_spenders(services: list[dict]) -> list[str]` returning service `'name'`s ordered by `'cost'` from highest to lowest.",
    fnName: "top_spenders",
    starterCode: "def top_spenders(services: list[dict]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Orders descending", code: "assert top_spenders([{'name': 'auth', 'cost': 20}, {'name': 'ml', 'cost': 500}, {'name': 'db', 'cost': 150}]) == ['ml', 'db', 'auth']" }
    ],
    hint: "Use `sorted(services, key=lambda s: s['cost'], reverse=True)` then extract `'name'`.",
    partial: {
      concepts: ["sorted(reverse=True)"],
      steps: ["Sort descending by `s['cost']`.", "Return `[s['name'] for s in ...]`."],
      scaffold: "def top_spenders(services: list[dict]) -> list[str]:\n    ordered = sorted(services, key=lambda s: s['cost'], ___=True)\n    return [s['name'] for s in ordered]\n"
    },
    solution: `def top_spenders(services: list[dict]) -> list[str]:\n    ordered = sorted(services, key=lambda s: s['cost'], reverse=True)\n    return [s['name'] for s in ordered]`,
    explanation: "FinOps optimization always starts with the top 3 highest-spend workloads."
  },
  {
    id: "py-devops-s-22",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Backoff Retry",
    tags: ["Loops", "Exponential Backoff"],
    title: "Generate Exponential Retry Delays",
    prompt: "Write `retry_delays(attempts: int, base: int = 1) -> list[int]` returning `[base * (2 ** i) for i in range(attempts)]` (e.g. `4` attempts, `base=1` -> `[1, 2, 4, 8]`).",
    fnName: "retry_delays",
    starterCode: "def retry_delays(attempts: int, base: int = 1) -> list[int]:\n    pass\n",
    testCases: [
      { label: "4 retries base 1", code: "assert retry_delays(4, 1) == [1, 2, 4, 8]" },
      { label: "3 retries base 2", code: "assert retry_delays(3, 2) == [2, 4, 8]" }
    ],
    hint: "Use `[base * (2 ** i) for i in range(attempts)]`.",
    partial: {
      concepts: ["Powers of 2 **"],
      steps: ["Loop `i` over `range(attempts)`.", "Compute `base * (2 ** i)`."],
      scaffold: "def retry_delays(attempts: int, base: int = 1) -> list[int]:\n    return [base * (2 ** ___) for i in range(attempts)]\n"
    },
    solution: `def retry_delays(attempts: int, base: int = 1) -> list[int]:\n    return [base * (2 ** i) for i in range(attempts)]`,
    explanation: "Exponential backoff avoids thundering-herd retry storms against recovering APIs."
  },
  {
    id: "py-devops-s-23",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Kubernetes Ops",
    tags: ["Dictionaries", "Labels"],
    title: "Check Required Pod Labels Match",
    prompt: "Write `matches_selector(labels: dict, selector: dict) -> bool` returning `True` if every key/value in `selector` exists identically in `labels`.",
    fnName: "matches_selector",
    starterCode: "def matches_selector(labels: dict, selector: dict) -> bool:\n    pass\n",
    testCases: [
      { label: "Matches subset", code: "assert matches_selector({'app': 'api', 'env': 'prod', 'tier': 'web'}, {'app': 'api', 'env': 'prod'}) is True" },
      { label: "Wrong value", code: "assert matches_selector({'app': 'api', 'env': 'dev'}, {'app': 'api', 'env': 'prod'}) is False" }
    ],
    hint: "Use `all(labels.get(k) == v for k, v in selector.items())`.",
    partial: {
      concepts: ["dict.get()", "all()"],
      steps: ["Verify every `(k, v)` in `selector.items()` equals `labels.get(k)`."],
      scaffold: "def matches_selector(labels: dict, selector: dict) -> bool:\n    return all(labels.___(k) == v for k, v in selector.items())\n"
    },
    solution: `def matches_selector(labels: dict, selector: dict) -> bool:\n    return all(labels.get(k) == v for k, v in selector.items())`,
    explanation: "Kubernetes Services and NetworkPolicies match pods via label-selector subset checks."
  },
  {
    id: "py-devops-s-24",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "Log Parsing",
    tags: ["Dicts", "Tokens"],
    title: "Build Status Message Dictionary From Log",
    prompt: "Write `split_kv_tokens(line: str) -> dict` parsing space-separated `'k=v'` pairs (e.g. `'svc=auth code=200'` -> `{'svc': 'auth', 'code': '200'}`).",
    fnName: "split_kv_tokens",
    starterCode: "def split_kv_tokens(line: str) -> dict:\n    pass\n",
    testCases: [
      { label: "Logfmt line", code: "assert split_kv_tokens('svc=auth code=200 ms=14') == {'svc': 'auth', 'code': '200', 'ms': '14'}" }
    ],
    hint: "Split on whitespace with `line.split()`, then split each token on `'='`.",
    partial: {
      concepts: ["logfmt Parsing", "Dict Comprehension"],
      steps: ["Split `line` on whitespace.", "Keep tokens containing `'='` and unpack `k, v = tok.split('=', 1)`."],
      scaffold: "def split_kv_tokens(line: str) -> dict:\n    return dict(tok.split('=', 1) for tok in line.___() if '=' in tok)\n"
    },
    solution: `def split_kv_tokens(line: str) -> dict:\n    return dict(tok.split('=', 1) for tok in line.split() if '=' in tok)`,
    explanation: "Logfmt (`key=value`) is a widely used structured log format in Go/Cloud-Native tooling."
  },
  {
    id: "py-devops-s-25",
    lang: "python",
    track: "devops",
    diff: "starter",
    style: "CLI Health",
    tags: ["Ports", "Integers"],
    title: "Validate TCP Port Range",
    prompt: "Write `is_valid_port(port: int) -> bool` returning `True` only if `isinstance(port, int) and not isinstance(port, bool) and 1 <= port <= 65535`.",
    fnName: "is_valid_port",
    starterCode: "def is_valid_port(port) -> bool:\n    pass\n",
    testCases: [
      { label: "HTTPS port", code: "assert is_valid_port(443) is True" },
      { label: "Port 0 invalid", code: "assert is_valid_port(0) is False" },
      { label: "Too high", code: "assert is_valid_port(70000) is False" },
      { label: "Bool rejected", code: "assert is_valid_port(True) is False" }
    ],
    hint: "Check type (`int`, excluding `bool` since `bool` subclasses `int` in Python!) and `1 <= port <= 65535`.",
    partial: {
      concepts: ["Port Bounds", "bool vs int"],
      steps: ["Reject non-ints and booleans.", "Enforce `1 <= port <= 65535`."],
      scaffold: "def is_valid_port(port) -> bool:\n    return isinstance(port, int) and not isinstance(port, bool) and 1 <= port <= ___\n"
    },
    solution: `def is_valid_port(port) -> bool:\n    return isinstance(port, int) and not isinstance(port, bool) and 1 <= port <= 65535`,
    explanation: "In Python `isinstance(True, int)` is `True`—checking `not isinstance(port, bool)` prevents subtle config validation bugs."
  }
];
