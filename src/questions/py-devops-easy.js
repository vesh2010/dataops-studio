module.exports = [
  {
    id: "py-ops-e-01",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Logs", "Regex"],
    title: "Parse Structured Fields From HTTP Access Logs",
    prompt: "Write `parse_access_log(line: str) -> dict | None` for lines formatted like `'2026-03-01T10:00:00Z GET /v1/orders 200 42ms'`. Return `{'ts': str, 'method': str, 'path': str, 'status': int, 'latency_ms': int}` or `None` if malformed.",
    fnName: "parse_access_log",
    starterCode: "def parse_access_log(line: str) -> dict | None:\n    pass\n",
    testCases: [
      { label: "Valid log line", code: "assert parse_access_log('2026-03-01T10:00:00Z GET /v1/orders 200 42ms') == {'ts':'2026-03-01T10:00:00Z','method':'GET','path':'/v1/orders','status':200,'latency_ms':42}" },
      { label: "Malformed line", code: "assert parse_access_log('CORRUPT LINE') is None" }
    ],
    hint: "Match with `re.match(r'^(\\S+)\\s+(GET|POST|PUT|DELETE|PATCH)\\s+(\\S+)\\s+(\\d{3})\\s+(\\d+)ms\\Z', line.strip())`.",
    partial: {
      concepts: ["re.match()", "Type Casting"],
      steps: [
        "Match timestamp, HTTP method, path, 3-digit status, and integer `ms`.",
        "Return `None` if regex doesn't match.",
        "Cast `status` and `latency_ms` to `int`."
      ],
      scaffold: "import re\n_LOG_RE = re.compile(r'^(\\S+)\\s+([A-Z]+)\\s+(\\S+)\\s+(\\d{3})\\s+(\\d+)ms\\Z')\ndef parse_access_log(line: str) -> dict | None:\n    m = _LOG_RE.match(line.strip())\n    if not m: return None\n    return {'ts': m.group(1), 'method': m.group(2), 'path': m.group(3), 'status': ___, 'latency_ms': ___}\n"
    },
    solution: `import re

_LOG_RE = re.compile(r'^(\\S+)\\s+([A-Z]+)\\s+(\\S+)\\s+(\\d{3})\\s+(\\d+)ms\\Z')

def parse_access_log(line: str) -> dict | None:
    m = _LOG_RE.match(line.strip())
    if not m:
        return None
    return {
        'ts': m.group(1),
        'method': m.group(2),
        'path': m.group(3),
        'status': int(m.group(4)),
        'latency_ms': int(m.group(5)),
    }`,
    explanation: "Compiled regexes parse millions of access log lines cleanly while rejecting corrupt partial log entries."
  },
  {
    id: "py-ops-e-02",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["HTTP", "Counters"],
    title: "Bucket HTTP Status Codes Into 2xx/4xx/5xx Families",
    prompt: "Write `count_status_families(codes: list[int]) -> dict[str, int]` counting codes into `'2xx'`, `'3xx'`, `'4xx'`, `'5xx'` (only include families with count > 0, or wait: include `'2xx'`..`'5xx'` with non-zero counts!).",
    fnName: "count_status_families",
    starterCode: "def count_status_families(codes: list[int]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Counts status classes", code: "assert count_status_families([200, 201, 404, 502, 503, 500]) == {'2xx': 2, '4xx': 1, '5xx': 3}" },
      { label: "Empty", code: "assert count_status_families([]) == {}" }
    ],
    hint: "Compute `f'{code // 100}xx'` inside `collections.Counter(...)`!",
    partial: {
      concepts: ["Integer Division // 100", "Counter"],
      steps: [
        "Filter valid `200 <= code < 600`.",
        "Map each code to `f'{code // 100}xx'`.",
        "Wrap in `dict(Counter(...))`."
      ],
      scaffold: "from collections import Counter\ndef count_status_families(codes: list[int]) -> dict[str, int]:\n    return dict(Counter(f'{c // ___}xx' for c in codes if 200 <= c < 600))\n"
    },
    solution: `from collections import Counter

def count_status_families(codes: list[int]) -> dict[str, int]:
    return dict(Counter(f"{c // 100}xx" for c in codes if 200 <= c < 600))`,
    explanation: "`code // 100` maps any HTTP status cleanly to its class bucket without repetitive `if/elif` branches."
  },
  {
    id: "py-ops-e-03",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "LeetCode",
    tags: ["SemVer", "Sorting"],
    title: "Sort Semantic Version Tags Correctly",
    prompt: "Write `sort_semver(versions: list[str]) -> list[str]` that sorts tags like `['v1.10.0', 'v1.2.9', 'v2.0.0', 'v1.2.10']` numerically by `(major, minor, patch)` ascending (preserving original strings with or without `'v'` prefix).",
    fnName: "sort_semver",
    starterCode: "def sort_semver(versions: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Numeric not lexicographic sort", code: "assert sort_semver(['v1.10.0', 'v1.2.9', '2.0.0', 'v1.2.10']) == ['v1.2.9', 'v1.2.10', 'v1.10.0', '2.0.0']" }
    ],
    hint: "Strip optional leading `'v'` (`s.lstrip('v')`), split on `'.'`, and cast to `tuple(int(p) for p in ...)` as the sort `key`!",
    partial: {
      concepts: ["Tuple Sort Key", "SemVer"],
      steps: [
        "Define helper key `tuple(int(p) for p in v.lstrip('v').split('.'))`.",
        "Return `sorted(versions, key=...)`."
      ],
      scaffold: "def sort_semver(versions: list[str]) -> list[str]:\n    return sorted(versions, key=lambda v: tuple(int(x) for x in v.lstrip('v').split('___')))\n"
    },
    solution: `def sort_semver(versions: list[str]) -> list[str]:
    return sorted(versions, key=lambda v: tuple(int(x) for x in v.lstrip('v').split('.')))`,
    explanation: "Plain string sorting wrongly puts `'v1.10.0'` before `'v1.2.0'`; integer tuple keys sort release tags accurately."
  },
  {
    id: "py-ops-e-04",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Networking", "ipaddress"],
    title: "Filter Allowed IPs Inside Any VPC CIDR Allowlist",
    prompt: "Write `filter_allowed_ips(ips: list[str], cidrs: list[str]) -> list[str]` returning IPs from `ips` that belong to AT LEAST ONE CIDR block in `cidrs` (preserving input order).",
    fnName: "filter_allowed_ips",
    starterCode: "def filter_allowed_ips(ips: list[str], cidrs: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Matches IPv4 CIDRs", code: "assert filter_allowed_ips(['10.0.1.5', '192.168.1.2', '10.0.2.9', '172.16.0.4'], ['10.0.1.0/24', '172.16.0.0/16']) == ['10.0.1.5', '172.16.0.4']" }
    ],
    hint: "Python's built-in `ipaddress` module supports `ipaddress.ip_address(ip) in ipaddress.ip_network(cidr, strict=False)`!",
    partial: {
      concepts: ["ipaddress.ip_address", "ipaddress.ip_network"],
      steps: [
        "Pre-parse `nets = [ipaddress.ip_network(c, strict=False) for c in cidrs]`.",
        "For each `ip`, parse `addr = ipaddress.ip_address(ip)`.",
        "Keep `ip` if `any(addr in net for net in nets)`."
      ],
      scaffold: "import ipaddress\ndef filter_allowed_ips(ips: list[str], cidrs: list[str]) -> list[str]:\n    nets = [ipaddress.ip_network(c, strict=False) for c in cidrs]\n    return [ip for ip in ips if any(ipaddress.ip_address(ip) in ___ for net in nets)]\n"
    },
    solution: `import ipaddress

def filter_allowed_ips(ips: list[str], cidrs: list[str]) -> list[str]:
    nets = [ipaddress.ip_network(c, strict=False) for c in cidrs]
    return [ip for ip in ips if any(ipaddress.ip_address(ip) in net for net in nets)]`,
    explanation: "`ipaddress` handles arbitrary prefix lengths (`/16`, `/23`, `/28`) and IPv4/IPv6 containment without manual bitmask math."
  },
  {
    id: "py-ops-e-05",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "Kubernetes",
    tags: ["Kubernetes", "Validation"],
    title: "Validate Kubernetes Label Values",
    prompt: "Write `is_valid_k8s_label(val: str) -> bool` checking Kubernetes label value rules: empty string `''` IS valid, OR length `<= 63`, starting and ending with an alphanumeric `[a-zA-Z0-9]`, and middle characters only `[a-zA-Z0-9._-]`.",
    fnName: "is_valid_k8s_label",
    starterCode: "def is_valid_k8s_label(val: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Valid labels including empty and single char", code: "assert is_valid_k8s_label('') is True\nassert is_valid_k8s_label('a') is True\nassert is_valid_k8s_label('prod-v1.2_ok') is True" },
      { label: "Invalid boundaries and length", code: "assert is_valid_k8s_label('-bad') is False\nassert is_valid_k8s_label('bad_') is False\nassert is_valid_k8s_label('a' * 64) is False\nassert is_valid_k8s_label('bad/val') is False" }
    ],
    hint: "Handle `val == ''` first, check `len(val) <= 63`, then match `^([A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?)?$`!",
    partial: {
      concepts: ["Kubernetes Label Spec", "Regex Boundary Validation"],
      steps: [
        "Return `True` if `val == ''`.",
        "Return `False` if `len(val) > 63`.",
        "Use `re.fullmatch(r'[A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?', val)`."
      ],
      scaffold: "import re\n_K8S_RE = re.compile(r'^[A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?\\Z')\ndef is_valid_k8s_label(val: str) -> bool:\n    if val == '': return True\n    return len(val) <= ___ and bool(_K8S_RE.match(val))\n"
    },
    solution: `import re

_K8S_RE = re.compile(r'^[A-Za-z0-9]([A-Za-z0-9._-]*[A-Za-z0-9])?\\Z')

def is_valid_k8s_label(val: str) -> bool:
    if val == '':
        return True
    return len(val) <= 63 and bool(_K8S_RE.match(val))`,
    explanation: "Validating Helm/K8s labels in CI before `kubectl apply` catches `Invalid value` API rejections early."
  },
  {
    id: "py-ops-e-06",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "Exercism",
    tags: ["Config", "Parsing"],
    title: "Parse .env Configuration File Safely",
    prompt: "Write `parse_dotenv(text: str) -> dict[str, str]` that parses `KEY=VALUE` lines, ignoring blank lines and `#` comments, splitting ONLY on the first `=` (values like `DB_URL=postgres://u:p=1@h/db` contain `=`!), and stripping matching outer quotes (`'...'` or `\"...\"`) from values.",
    fnName: "parse_dotenv",
    starterCode: "def parse_dotenv(text: str) -> dict[str, str]:\n    pass\n",
    testCases: [
      { label: "Handles comments, equals in value, and quotes", code: "raw = '# prod config\\n\\nPORT=8080\\nDB_URL=\"postgres://a:b=c@db/app\"\\nEMPTY='\nassert parse_dotenv(raw) == {'PORT': '8080', 'DB_URL': 'postgres://a:b=c@db/app', 'EMPTY': ''}" }
    ],
    hint: "Use `line.split('=', 1)` so base64 keys or connection strings containing `=` aren't truncated!",
    partial: {
      concepts: ["split('=', 1)", "Quote Unwrapping"],
      steps: [
        "Skip empty lines or `line.startswith('#')`.",
        "Split `k, v = line.split('=', 1)` and strip whitespace.",
        "Strip matching single or double outer quotes from `v`."
      ],
      scaffold: "def parse_dotenv(text: str) -> dict[str, str]:\n    env = {}\n    for raw in text.splitlines():\n        s = raw.strip()\n        if not s or s.startswith('#') or '=' not in s: continue\n        k, v = s.split('=', ___)\n        v = v.strip()\n        if len(v) >= 2 and v[0] == v[-1] and v[0] in ('\"', \"'\"):\n            v = v[1:-1]\n        env[k.strip()] = v\n    return env\n"
    },
    solution: `def parse_dotenv(text: str) -> dict[str, str]:
    env = {}
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith('#') or '=' not in s:
            continue
        k, v = s.split('=', 1)
        v = v.strip()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in ('"', "'"):
            v = v[1:-1]
        env[k.strip()] = v
    return env`,
    explanation: "`split('=', 1)` preserves `=` inside DSN passwords and base64-encoded API tokens."
  },
  {
    id: "py-ops-e-07",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Containers", "Parsing"],
    title: "Parse Container Image Reference Into Registry, Repo, Tag",
    prompt: "Write `parse_image_ref(ref: str) -> dict[str, str]` returning `{'registry': ..., 'repo': ..., 'tag': ...}`. Rules: default `tag` is `'latest'` if no `:` after the last `/`; default `registry` is `'docker.io'` unless the first `/` segment contains `'.'` or `':'` or equals `'localhost'` (and if `registry == 'docker.io'` and `repo` has no `'/'`, leave `repo` as given e.g. `'nginx'`).",
    fnName: "parse_image_ref",
    starterCode: "def parse_image_ref(ref: str) -> dict[str, str]:\n    pass\n",
    testCases: [
      { label: "Handles official, ghcr, and custom port registry", code: "assert parse_image_ref('nginx') == {'registry': 'docker.io', 'repo': 'nginx', 'tag': 'latest'}\nassert parse_image_ref('ghcr.io/acme/api:v1.2') == {'registry': 'ghcr.io', 'repo': 'acme/api', 'tag': 'v1.2'}\nassert parse_image_ref('localhost:5000/worker:dev') == {'registry': 'localhost:5000', 'repo': 'worker', 'tag': 'dev'}\nassert parse_image_ref('localhost:5000/worker') == {'registry': 'localhost:5000', 'repo': 'worker', 'tag': 'latest'}" }
    ],
    hint: "Split tag first ONLY if `':'` appears AFTER the last `'/'` (`last_slash = ref.rfind('/')`, `colon = ref.rfind(':')`, `if colon > last_slash: ...`) — otherwise `localhost:5000/worker` breaks!",
    partial: {
      concepts: ["rfind('/') vs rfind(':')", "OCI Image Naming"],
      steps: [
        "Check if `':'` occurs after the last `'/'` to split `tag` vs `'latest'`.",
        "If `'/'` is present in the remainder, check if the first segment has `'.'`, `':'`, or `== 'localhost'` to identify explicit `registry`.",
        "Return `{'registry': ..., 'repo': ..., 'tag': ...}`."
      ],
      scaffold: "def parse_image_ref(ref: str) -> dict[str, str]:\n    last_slash, colon = ref.rfind('/'), ref.rfind(':')\n    if colon > last_slash:\n        name, tag = ref[:colon], ref[colon + 1:]\n    else:\n        name, tag = ref, 'latest'\n    parts = name.split('/', 1)\n    if len(parts) == 2 and ('.' in parts[0] or ':' in parts[0] or parts[0] == 'localhost'):\n        reg, repo = parts[0], parts[1]\n    else:\n        reg, repo = ___, name\n    return {'registry': reg, 'repo': repo, 'tag': tag}\n"
    },
    solution: `def parse_image_ref(ref: str) -> dict[str, str]:
    last_slash, colon = ref.rfind('/'), ref.rfind(':')
    if colon > last_slash:
        name, tag = ref[:colon], ref[colon + 1:]
    else:
        name, tag = ref, 'latest'
    parts = name.split('/', 1)
    if len(parts) == 2 and ('.' in parts[0] or ':' in parts[0] or parts[0] == 'localhost'):
        reg, repo = parts[0], parts[1]
    else:
        reg, repo = 'docker.io', name
    return {'registry': reg, 'repo': repo, 'tag': tag}`,
    explanation: "Checking `colon > last_slash` avoids confusing a custom registry port (`localhost:5000`) with an image tag."
  },
  {
    id: "py-ops-e-08",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Time", "Regex"],
    title: "Convert Prometheus Duration Strings to Seconds",
    prompt: "Write `parse_duration(dur: str) -> int` that converts compound duration strings containing `d`, `h`, `m`, `s` (e.g. `'1h30m15s'`, `'2d'`, `'45s'`) into total integer seconds.",
    fnName: "parse_duration",
    starterCode: "def parse_duration(dur: str) -> int:\n    pass\n",
    testCases: [
      { label: "Compound and single durations", code: "assert parse_duration('1h30m15s') == 5415\nassert parse_duration('2d4h') == 187200\nassert parse_duration('45s') == 45" }
    ],
    hint: "Use `re.findall(r'(\\d+)([dhms])', dur)` and sum `int(n) * MULT[u]`!",
    partial: {
      concepts: ["re.findall()", "Unit Conversion"],
      steps: [
        "Define multipliers `{'s': 1, 'm': 60, 'h': 3600, 'd': 86400}`.",
        "Find all `(num, unit)` pairs with `re.findall`.",
        "Sum `int(num) * MULT[unit]`."
      ],
      scaffold: "import re\n_MULT = {'s': 1, 'm': 60, 'h': 3600, 'd': 86400}\ndef parse_duration(dur: str) -> int:\n    return sum(int(n) * _MULT[___] for n, u in re.findall(r'(\\d+)([dhms])', dur))\n"
    },
    solution: `import re

_MULT = {'s': 1, 'm': 60, 'h': 3600, 'd': 86400}

def parse_duration(dur: str) -> int:
    matches = re.findall(r'(\\d+)([dhms])', dur.strip())
    if not matches:
        raise ValueError(f"Invalid duration: {dur}")
    return sum(int(n) * _MULT[u] for n, u in matches)`,
    explanation: "`re.findall` parses compound Prometheus/Go duration literals cleanly regardless of which unit components are present."
  },
  {
    id: "py-ops-e-09",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Security", "Regex"],
    title: "Redact Bearer Tokens & API Keys From Log Lines",
    prompt: "Write `scrub_secrets(log_line: str) -> str` that replaces any `Bearer <token>` (non-whitespace token) with `'Bearer [REDACTED]'` and any `api_key=<val>` or `token=<val>` (case-insensitive key, non-whitespace value) with `<key>=[REDACTED]`.",
    fnName: "scrub_secrets",
    starterCode: "def scrub_secrets(log_line: str) -> str:\n    pass\n",
    testCases: [
      { label: "Masks Bearer and key=val tokens", code: "s = 'auth failed Bearer eyJhbGciOi.123 user=bob API_KEY=sk_live_999 token=abc123'\nassert scrub_secrets(s) == 'auth failed Bearer [REDACTED] user=bob API_KEY=[REDACTED] token=[REDACTED]'" }
    ],
    hint: "Apply two `re.sub` passes: `r'Bearer\\s+\\S+'` and `r'(?i)(api_key|token)=\\S+'` preserving `\\1=[REDACTED]`!",
    partial: {
      concepts: ["re.sub() Backreference", "Log Redaction"],
      steps: [
        "Replace `Bearer \\S+` with `'Bearer [REDACTED]'`.",
        "Replace `(?i)(api_key|token)=\\S+` with `r'\\1=[REDACTED]'`."
      ],
      scaffold: "import re\ndef scrub_secrets(log_line: str) -> str:\n    s = re.sub(r'Bearer\\s+\\S+', 'Bearer [REDACTED]', log_line)\n    return re.sub(r'(?i)(api_key|token)=\\S+', r'___', s)\n"
    },
    solution: `import re

def scrub_secrets(log_line: str) -> str:
    s = re.sub(r'Bearer\\s+\\S+', 'Bearer [REDACTED]', log_line)
    return re.sub(r'(?i)(api_key|token)=\\S+', r'\\1=[REDACTED]', s)`,
    explanation: "Log-shipper redaction filters prevent accidental credential leaks in centralized observability stores."
  },
  {
    id: "py-ops-e-10",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "LeetCode",
    tags: ["Networking", "Collision"],
    title: "Detect Host Port Collisions in Compose Manifests",
    prompt: "Write `find_port_conflicts(services: dict[str, list[int]]) -> dict[int, list[str]]` returning a dict of ports used by >= 2 services, mapping `port -> sorted list of service names`.",
    fnName: "find_port_conflicts",
    starterCode: "def find_port_conflicts(services: dict[str, list[int]]) -> dict[int, list[str]]:\n    pass\n",
    testCases: [
      { label: "Detects shared ports", code: "svc = {'api': [8080, 9090], 'auth': [8080], 'metrics': [9090, 9100]}\nassert find_port_conflicts(svc) == {8080: ['api', 'auth'], 9090: ['api', 'metrics']}" },
      { label: "No conflicts", code: "assert find_port_conflicts({'a': [80], 'b': [443]}) == {}" }
    ],
    hint: "Invert `service -> ports` to `port -> set(services)`, then keep ports where `len(svcs) >= 2`.",
    partial: {
      concepts: ["Inverted Mapping", "Conflict Audit"],
      steps: [
        "Build `by_port = defaultdict(set)`.",
        "Add each `svc` to `by_port[p]`.",
        "Filter `{p: sorted(s) for p, s in by_port.items() if len(s) >= 2}`."
      ],
      scaffold: "from collections import defaultdict\ndef find_port_conflicts(services: dict[str, list[int]]) -> dict[int, list[str]]:\n    by_port = defaultdict(set)\n    for svc, ports in services.items():\n        for p in ports: by_port[p].add(svc)\n    return {p: sorted(s) for p, s in by_port.items() if len(s) >= ___}\n"
    },
    solution: `from collections import defaultdict

def find_port_conflicts(services: dict[str, list[int]]) -> dict[int, list[str]]:
    by_port = defaultdict(set)
    for svc, ports in services.items():
        for p in ports:
            by_port[p].add(svc)
    return {p: sorted(s) for p, s in by_port.items() if len(s) >= 2}`,
    explanation: "Catching port conflicts in pre-commit CI avoids `bind: address already in use` failures during local or host-network deploys."
  },
  {
    id: "py-ops-e-11",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Retries", "Reliability"],
    title: "Compute Capped Exponential Backoff Retry Schedule",
    prompt: "Write `backoff_schedule(retries: int, base_sec: float, max_sec: float) -> list[float]` returning delays for attempts `0 .. retries-1`, where delay `i = min(max_sec, base_sec * (2 ** i))`.",
    fnName: "backoff_schedule",
    starterCode: "def backoff_schedule(retries: int, base_sec: float, max_sec: float) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Doubles and caps at max_sec", code: "assert backoff_schedule(5, 1.0, 6.0) == [1.0, 2.0, 4.0, 6.0, 6.0]" },
      { label: "Zero retries", code: "assert backoff_schedule(0, 1.0, 10.0) == []" }
    ],
    hint: "Simple list comprehension `[min(max_sec, base_sec * (2 ** i)) for i in range(retries)]`.",
    partial: {
      concepts: ["Exponential Backoff", "Capped Retry"],
      steps: [
        "Iterate `i` in `range(retries)`.",
        "Compute `min(max_sec, base_sec * (2 ** i))`."
      ],
      scaffold: "def backoff_schedule(retries: int, base_sec: float, max_sec: float) -> list[float]:\n    return [min(___, base_sec * (2 ** i)) for i in range(retries)]\n"
    },
    solution: `def backoff_schedule(retries: int, base_sec: float, max_sec: float) -> list[float]:
    return [min(max_sec, base_sec * (2 ** i)) for i in range(retries)]`,
    explanation: "Capping exponential backoff prevents unbounded retry wait times from exhausting upstream request timeouts."
  },
  {
    id: "py-ops-e-12",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "LeetCode",
    tags: ["Distributed Systems", "Quorum"],
    title: "Check Raft/Etcd Cluster Majority Quorum",
    prompt: "Write `has_quorum(node_states: dict[str, bool]) -> bool` returning `True` iff strictly more than half of the cluster nodes are `True` (healthy). Return `False` for an empty dict.",
    fnName: "has_quorum",
    starterCode: "def has_quorum(node_states: dict[str, bool]) -> bool:\n    pass\n",
    testCases: [
      { label: "Odd and even clusters", code: "assert has_quorum({'n1':True,'n2':True,'n3':False}) is True\nassert has_quorum({'n1':True,'n2':False,'n3':False}) is False\nassert has_quorum({'n1':True,'n2':False}) is False\nassert has_quorum({}) is False" }
    ],
    hint: "Check `len(node_states) > 0 and sum(1 for v in node_states.values() if v) > len(node_states) / 2`.",
    partial: {
      concepts: ["Majority Quorum", "sum(bool)"],
      steps: [
        "Guard empty cluster (`if not node_states: return False`).",
        "Count healthy nodes and check `healthy > len(node_states) // 2`."
      ],
      scaffold: "def has_quorum(node_states: dict[str, bool]) -> bool:\n    if not node_states: return False\n    return sum(bool(v) for v in node_states.values()) > len(node_states) // ___\n"
    },
    solution: `def has_quorum(node_states: dict[str, bool]) -> bool:
    if not node_states:
        return False
    return sum(bool(v) for v in node_states.values()) > len(node_states) // 2`,
    explanation: "`> N // 2` equals `>= (N // 2) + 1`, matching Raft/ZooKeeper/etcd majority quorum rules."
  },
  {
    id: "py-ops-e-13",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "Exercism",
    tags: ["Linux", "Permissions"],
    title: "Convert Symbolic rwxr-xr-x Mode to Octal String",
    prompt: "Write `chmod_to_octal(mode: str) -> str` converting a 9-character permission string (e.g. `'rwxr-xr-x'` -> `'755'`, `'rw-------'` -> `'600'`). Raise `ValueError` if length != 9 or invalid chars appear.",
    fnName: "chmod_to_octal",
    starterCode: "def chmod_to_octal(mode: str) -> str:\n    pass\n",
    testCases: [
      { label: "Standard chmod modes", code: "assert chmod_to_octal('rwxr-xr-x') == '755'\nassert chmod_to_octal('rw-------') == '600'\nassert chmod_to_octal('r--r--r--') == '444'" }
    ],
    hint: "Process 3 chunks of 3 characters `[mode[i:i+3] for i in (0, 3, 6)]`, awarding `4` for `'r'`, `2` for `'w'`, `1` for `'x'`.",
    partial: {
      concepts: ["Bitmask Weights (4,2,1)", "Chunking"],
      steps: [
        "Validate `len(mode) == 9`.",
        "Slice into 3 triples `(r, w, x)`.",
        "Sum `4*(r=='r') + 2*(w=='w') + 1*(x=='x')` per triple and join digits."
      ],
      scaffold: "def chmod_to_octal(mode: str) -> str:\n    if len(mode) != 9: raise ValueError('Expected 9 chars')\n    out = []\n    for i in (0, 3, 6):\n        r, w, x = mode[i:i+3]\n        if r not in 'r-' or w not in 'w-' or x not in 'x-': raise ValueError('Bad char')\n        out.append(str((4 if r=='r' else 0) + (2 if w=='w' else 0) + (1 if x=='x' else 0)))\n    return ''.join(___)\n"
    },
    solution: `def chmod_to_octal(mode: str) -> str:
    if len(mode) != 9:
        raise ValueError("Expected 9 chars")
    out = []
    for i in (0, 3, 6):
        r, w, x = mode[i:i+3]
        if r not in 'r-' or w not in 'w-' or x not in 'x-':
            raise ValueError("Invalid mode character")
        out.append(str((4 if r == 'r' else 0) + (2 if w == 'w' else 0) + (1 if x == 'x' else 0)))
    return ''.join(out)`,
    explanation: "Explicit positional checking catches malformed permissions like `'xwr------'` cleanly."
  },
  {
    id: "py-ops-e-14",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Deployment", "Validation"],
    title: "Pre-Deploy Check for Missing Environment Variables",
    prompt: "Write `missing_env_vars(required: list[str], provided: dict[str, str]) -> list[str]` returning a sorted list of keys from `required` that are absent in `provided` OR whose stripped value is empty `''`.",
    fnName: "missing_env_vars",
    starterCode: "def missing_env_vars(required: list[str], provided: dict[str, str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Detects absent and blank vars", code: "assert missing_env_vars(['DB_URL', 'API_KEY', 'PORT'], {'PORT': '8080', 'API_KEY': '   '}) == ['API_KEY', 'DB_URL']" },
      { label: "All valid", code: "assert missing_env_vars(['PORT'], {'PORT': '80'}) == []" }
    ],
    hint: "Check `not provided.get(k, '').strip()` for each `k` in `required` and sort the result.",
    partial: {
      concepts: ["Pre-flight Config Gate", "sorted()"],
      steps: [
        "Iterate over `required`.",
        "Keep keys where `not provided.get(k, '').strip()`.",
        "Return sorted list."
      ],
      scaffold: "def missing_env_vars(required: list[str], provided: dict[str, str]) -> list[str]:\n    return sorted(k for k in set(required) if not provided.get(k, '').___())\n"
    },
    solution: `def missing_env_vars(required: list[str], provided: dict[str, str]) -> list[str]:
    return sorted(k for k in set(required) if not provided.get(k, '').strip())`,
    explanation: "Startup config gates fail fast on empty/whitespace env secrets before serving broken traffic."
  },
  {
    id: "py-ops-e-15",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["Kubernetes", "Resources"],
    title: "Identify Pods Exceeding Memory Utilization Threshold",
    prompt: "Write `high_mem_pods(pods: list[dict], threshold_pct: float = 85.0) -> list[str]` given `[{'name': 'api-1', 'used_mb': 450, 'limit_mb': 512}, ...]`. Return names of pods where `limit_mb > 0` and `(100.0 * used_mb / limit_mb) >= threshold_pct`, sorted descending by utilization percentage.",
    fnName: "high_mem_pods",
    starterCode: "def high_mem_pods(pods: list[dict], threshold_pct: float = 85.0) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Finds and sorts OOM risk pods", code: "p = [{'name':'a','used_mb':450,'limit_mb':500},{'name':'b','used_mb':100,'limit_mb':500},{'name':'c','used_mb':480,'limit_mb':500}]\nassert high_mem_pods(p, 85.0) == ['c', 'a']" }
    ],
    hint: "Collect `(pct, p['name'])` for matching pods, sort by `-pct`, and extract names.",
    partial: {
      concepts: ["Threshold Filtering", "Sorting by Computed Ratio"],
      steps: [
        "Filter `p['limit_mb'] > 0` and `pct >= threshold_pct`.",
        "Sort matched pods by `used_mb / limit_mb` descending.",
        "Return list of pod names."
      ],
      scaffold: "def high_mem_pods(pods: list[dict], threshold_pct: float = 85.0) -> list[str]:\n    hot = [(100.0 * p['used_mb'] / p['limit_mb'], p['name']) for p in pods if p['limit_mb'] > 0 and 100.0 * p['used_mb'] / p['limit_mb'] >= ___]\n    return [name for _, name in sorted(hot, key=lambda x: (-x[0], x[1]))]\n"
    },
    solution: `def high_mem_pods(pods: list[dict], threshold_pct: float = 85.0) -> list[str]:
    hot = [
        (100.0 * p['used_mb'] / p['limit_mb'], p['name'])
        for p in pods
        if p['limit_mb'] > 0 and (100.0 * p['used_mb'] / p['limit_mb']) >= threshold_pct
    ]
    return [name for _, name in sorted(hot, key=lambda x: (-x[0], x[1]))]`,
    explanation: "Proactively detecting pods approaching cgroup memory limits alerts before sudden OOMKills."
  },
  {
    id: "py-ops-e-16",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Prometheus", "Parsing"],
    title: "Parse Prometheus Text Exposition Metric Lines",
    prompt: "Write `parse_prom_text(text: str) -> list[dict]` ignoring `#` comments and blank lines, parsing lines like `http_reqs_total{method=\"GET\",code=\"200\"} 42.5` or `up 1` into `{'name': str, 'labels': dict[str, str], 'value': float}`.",
    fnName: "parse_prom_text",
    starterCode: "def parse_prom_text(text: str) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "With and without labels", code: "raw = '# HELP up status\\nup 1\\nhttp_reqs{method=\"GET\",code=\"200\"} 42.5'\nassert parse_prom_text(raw) == [{'name':'up','labels':{},'value':1.0},{'name':'http_reqs','labels':{'method':'GET','code':'200'},'value':42.5}]" }
    ],
    hint: "Match `^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\\{([^}]*)\\})?\\s+(\\S+)$` and parse label pairs with `re.findall(r'(\\w+)=\"([^\"]*)\"', lbl_str)`!",
    partial: {
      concepts: ["Prometheus Exposition Format", "Regex Groups"],
      steps: [
        "Skip `#` comment lines and empty lines.",
        "Extract metric name, optional `{labels}`, and float value.",
        "Parse `key=\"val\"` pairs inside braces using `re.findall`."
      ],
      scaffold: "import re\n_LINE = re.compile(r'^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\\{([^}]*)\\})?\\s+(\\S+)$')\ndef parse_prom_text(text: str) -> list[dict]:\n    out = []\n    for line in text.splitlines():\n        s = line.strip()\n        if not s or s.startswith('#'): continue\n        m = _LINE.match(s)\n        labels = dict(re.findall(r'(\\w+)=\"([^\"]*)\"', m.group(2) or ''))\n        out.append({'name': m.group(1), 'labels': labels, 'value': ___})\n    return out\n"
    },
    solution: `import re

_LINE = re.compile(r'^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\\{([^}]*)\\})?\\s+(\\S+)$')

def parse_prom_text(text: str) -> list[dict]:
    out = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        m = _LINE.match(s)
        if m:
            labels = dict(re.findall(r'(\\w+)="([^"]*)"', m.group(2) or ''))
            out.append({'name': m.group(1), 'labels': labels, 'value': float(m.group(3))})
    return out`,
    explanation: "Parsing `/metrics` endpoints directly lets Python health-checkers inspect Prometheus exporter states without spinning up a scraper."
  },
  {
    id: "py-ops-e-17",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Alerts", "Grouping"],
    title: "Group Firing Alerts by Severity and Service",
    prompt: "Write `summarize_alerts(alerts: list[dict]) -> dict[str, dict[str, int]]` given `[{'service': 'db', 'severity': 'critical'}, ...]`, returning nested counts `{severity: {service: count}}`.",
    fnName: "summarize_alerts",
    starterCode: "def summarize_alerts(alerts: list[dict]) -> dict[str, dict[str, int]]:\n    pass\n",
    testCases: [
      { label: "Nested count dictionary", code: "a = [{'service':'db','severity':'critical'},{'service':'db','severity':'critical'},{'service':'api','severity':'warning'}]\nassert summarize_alerts(a) == {'critical': {'db': 2}, 'warning': {'api': 1}}" },
      { label: "Empty", code: "assert summarize_alerts([]) == {}" }
    ],
    hint: "Use `setdefault` or `defaultdict(lambda: defaultdict(int))` and convert back to plain `dict`s.",
    partial: {
      concepts: ["Nested Dict Grouping", "Counter"],
      steps: [
        "Initialize `res = {}`.",
        "For each alert, `bucket = res.setdefault(a['severity'], {})`.",
        "Increment `bucket[a['service']] = bucket.get(a['service'], 0) + 1`."
      ],
      scaffold: "def summarize_alerts(alerts: list[dict]) -> dict[str, dict[str, int]]:\n    res = {}\n    for a in alerts:\n        b = res.setdefault(a['severity'], {})\n        b[a['service']] = b.get(a['service'], 0) + ___\n    return res\n"
    },
    solution: `def summarize_alerts(alerts: list[dict]) -> dict[str, dict[str, int]]:
    res = {}
    for a in alerts:
        b = res.setdefault(a['severity'], {})
        b[a['service']] = b.get(a['service'], 0) + 1
    return res`,
    explanation: "`setdefault` avoids `KeyError` cleanly while keeping pure built-in `dict` types in the return value."
  },
  {
    id: "py-ops-e-18",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "LeetCode",
    tags: ["Stacks", "Config Lint"],
    title: "Verify Balanced Delimiters in Config Snippets",
    prompt: "Write `brackets_balanced(expr: str) -> bool` checking whether `()`, `[]`, and `{}` delimiters inside `expr` (ignoring other characters like keys/spaces) are properly nested and balanced.",
    fnName: "brackets_balanced",
    starterCode: "def brackets_balanced(expr: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Valid HCL/JSON structure", code: "assert brackets_balanced('resource { tags = [\"a\", (1)] }') is True" },
      { label: "Mismatched or unclosed", code: "assert brackets_balanced('{[}]') is False\nassert brackets_balanced('(((') is False\nassert brackets_balanced(']') is False" }
    ],
    hint: "Push opening brackets onto a `stack`; when seeing a closing bracket, check `stack` is non-empty and `stack.pop() == MATCH[ch]`.",
    partial: {
      concepts: ["Stack LIFO", "Matching Map"],
      steps: [
        "Map closing -> opening brackets `pairs = {')':'(', ']':'[', '}':'{'}`.",
        "Push opening brackets onto `stack`.",
        "For closing brackets, fail if `not stack or stack.pop() != pairs[ch]`. Return `not stack`."
      ],
      scaffold: "def brackets_balanced(expr: str) -> bool:\n    pairs = {')': '(', ']': '[', '}': '{'}\n    opens = set(pairs.values())\n    stack = []\n    for ch in expr:\n        if ch in opens: stack.append(ch)\n        elif ch in pairs:\n            if not stack or stack.pop() != ___: return False\n    return not stack\n"
    },
    solution: `def brackets_balanced(expr: str) -> bool:
    pairs = {')': '(', ']': '[', '}': '{'}
    opens = set(pairs.values())
    stack = []
    for ch in expr:
        if ch in opens:
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack`,
    explanation: "Classic stack matching validates nested config blocks in O(n) time."
  },
  {
    id: "py-ops-e-19",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["SLO", "Availability"],
    title: "Compute Monthly SLA Availability & Remaining Downtime Budget",
    prompt: "Write `sla_report(total_minutes: int, down_minutes: float, target_pct: float = 99.9) -> dict` returning `{'actual_pct': float, 'allowed_down_min': float, 'within_sla': bool}` (percentages rounded to 3 decimals, `allowed_down_min` rounded to 2 decimals).",
    fnName: "sla_report",
    starterCode: "def sla_report(total_minutes: int, down_minutes: float, target_pct: float = 99.9) -> dict:\n    pass\n",
    testCases: [
      { label: "Within and breached SLA", code: "assert sla_report(43200, 30, 99.9) == {'actual_pct': 99.931, 'allowed_down_min': 43.2, 'within_sla': True}\nassert sla_report(43200, 50, 99.9) == {'actual_pct': 99.884, 'allowed_down_min': 43.2, 'within_sla': False}" }
    ],
    hint: "`actual_pct = round(100.0 * (total_minutes - down_minutes) / total_minutes, 3)` and `allowed = round(total_minutes * (100.0 - target_pct) / 100.0, 2)`.",
    partial: {
      concepts: ["Error Budget Math", "SLO Compliance"],
      steps: [
        "Calculate `actual = 100.0 * (total_minutes - down_minutes) / total_minutes`.",
        "Calculate `allowed = total_minutes * (100.0 - target_pct) / 100.0`.",
        "Compare `down_minutes <= allowed` (or `actual >= target_pct`)."
      ],
      scaffold: "def sla_report(total_minutes: int, down_minutes: float, target_pct: float = 99.9) -> dict:\n    actual = 100.0 * (total_minutes - down_minutes) / total_minutes\n    allowed = total_minutes * (100.0 - target_pct) / 100.0\n    return {'actual_pct': round(actual, 3), 'allowed_down_min': round(allowed, 2), 'within_sla': ___}\n"
    },
    solution: `def sla_report(total_minutes: int, down_minutes: float, target_pct: float = 99.9) -> dict:
    actual = 100.0 * (total_minutes - down_minutes) / total_minutes
    allowed = total_minutes * (100.0 - target_pct) / 100.0
    return {
        'actual_pct': round(actual, 3),
        'allowed_down_min': round(allowed, 2),
        'within_sla': actual >= target_pct,
    }`,
    explanation: "Translating `99.9%` into concrete minutes (`43.2 min/month`) turns abstract reliability targets into clear operational budgets."
  },
  {
    id: "py-ops-e-20",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["CI/CD", "Summary"],
    title: "Summarize CI Job Execution Metrics",
    prompt: "Write `summarize_ci(jobs: list[dict]) -> dict` given `[{'name': 'test', 'sec': 45, 'ok': True}, ...]`. Return `{'total_sec': int, 'failed_jobs': list[str], 'slowest': str | None}` (`failed_jobs` sorted ASC; `slowest` is job name with max `sec`, tie-breaking alphabetically, or `None` if `jobs` is empty).",
    fnName: "summarize_ci",
    starterCode: "def summarize_ci(jobs: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Summarizes total, failures, slowest", code: "j = [{'name':'lint','sec':10,'ok':True},{'name':'test','sec':90,'ok':False},{'name':'build','sec':90,'ok':True}]\nassert summarize_ci(j) == {'total_sec': 190, 'failed_jobs': ['test'], 'slowest': 'build'}" },
      { label: "Empty", code: "assert summarize_ci([]) == {'total_sec': 0, 'failed_jobs': [], 'slowest': None}" }
    ],
    hint: "Use `min(jobs, key=lambda x: (-x['sec'], x['name']))['name']` to pick max `sec` breaking ties alphabetically!",
    partial: {
      concepts: ["min/max Custom Tuple Key", "List Comprehension"],
      steps: [
        "Guard empty `jobs`.",
        "Sum `sec`, collect sorted failed job names.",
        "Find `slowest = min(jobs, key=lambda j: (-j['sec'], j['name']))['name']`."
      ],
      scaffold: "def summarize_ci(jobs: list[dict]) -> dict:\n    if not jobs: return {'total_sec': 0, 'failed_jobs': [], 'slowest': None}\n    return {\n        'total_sec': sum(j['sec'] for j in jobs),\n        'failed_jobs': sorted(j['name'] for j in jobs if not j['ok']),\n        'slowest': min(jobs, key=lambda j: (___, ___))['name']\n    }\n"
    },
    solution: `def summarize_ci(jobs: list[dict]) -> dict:
    if not jobs:
        return {'total_sec': 0, 'failed_jobs': [], 'slowest': None}
    return {
        'total_sec': sum(j['sec'] for j in jobs),
        'failed_jobs': sorted(j['name'] for j in jobs if not j['ok']),
        'slowest': min(jobs, key=lambda j: (-j['sec'], j['name']))['name'],
    }`,
    explanation: "`min(..., key=lambda j: (-j['sec'], j['name']))` concisely handles descending primary + ascending tie-break selection in one pass."
  },
  {
    id: "py-ops-e-21",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "Exercism",
    tags: ["Cron", "Validation"],
    title: "Basic 5-Field Cron Expression Validator",
    prompt: "Write `is_valid_cron_basic(expr: str) -> bool` verifying `expr` has 5 whitespace-separated fields (`min`, `hour`, `dom`, `mon`, `dow`) where each field is either `'*'`, `'*/N'` (positive integer `N >= 1`), or a single integer within valid bounds: min `[0..59]`, hour `[0..23]`, dom `[1..31]`, mon `[1..12]`, dow `[0..7]`.",
    fnName: "is_valid_cron_basic",
    starterCode: "def is_valid_cron_basic(expr: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Valid crons", code: "assert is_valid_cron_basic('*/15 * 1 * 0') is True\nassert is_valid_cron_basic('30 2 * 12 5') is True" },
      { label: "Out of range or bad field count", code: "assert is_valid_cron_basic('60 2 * * *') is False\nassert is_valid_cron_basic('0 24 * * *') is False\nassert is_valid_cron_basic('0 0 0 * *') is False\nassert is_valid_cron_basic('*/0 * * * *') is False\nassert is_valid_cron_basic('* * * *') is False" }
    ],
    hint: "Define `BOUNDS = [(0,59), (0,23), (1,31), (1,12), (0,7)]` and validate each `(token, (lo, hi))` via `zip`!",
    partial: {
      concepts: ["zip(tokens, bounds)", "Token Parsing"],
      steps: [
        "Split `expr.split()` and check `len(parts) == 5`.",
        "For each `(tok, (lo, hi))`: accept `'*'`, `'*/N'` (`N.isdigit() and int(N) >= 1`), or `tok.isdigit() and lo <= int(tok) <= hi`.",
        "Return `True` only if all 5 fields pass."
      ],
      scaffold: "def is_valid_cron_basic(expr: str) -> bool:\n    parts = expr.split()\n    if len(parts) != 5: return False\n    bounds = [(0, 59), (0, 23), (1, 31), (1, 12), (0, 7)]\n    for tok, (lo, hi) in zip(parts, bounds):\n        if tok == '*': continue\n        if tok.startswith('*/') and tok[2:].isdigit() and int(tok[2:]) >= 1: continue\n        if tok.isdigit() and ___: continue\n        return False\n    return True\n"
    },
    solution: `def is_valid_cron_basic(expr: str) -> bool:
    parts = expr.split()
    if len(parts) != 5:
        return False
    bounds = [(0, 59), (0, 23), (1, 31), (1, 12), (0, 7)]
    for tok, (lo, hi) in zip(parts, bounds):
        if tok == '*':
            continue
        if tok.startswith('*/') and tok[2:].isdigit() and int(tok[2:]) >= 1:
            continue
        if tok.isdigit() and lo <= int(tok) <= hi:
            continue
        return False
    return True`,
    explanation: "Pairing positional bounds with `zip()` avoids duplicating validation logic across the 5 cron fields."
  },
  {
    id: "py-ops-e-22",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "SRE Runbook",
    tags: ["TLS", "Dates"],
    title: "Find TLS Certificates Expiring Within N Days",
    prompt: "Write `expiring_certs(certs: list[dict], today: str, within_days: int) -> list[str]` given `[{'domain': 'a.io', 'expires': '2026-03-10'}, ...]`. Return sorted list of domains whose `expires` date is `<= today + within_days` (including already expired!).",
    fnName: "expiring_certs",
    starterCode: "def expiring_certs(certs: list[dict], today: str, within_days: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Includes expired and boundary certs", code: "c = [{'domain':'exp.io','expires':'2026-02-20'},{'domain':'edge.io','expires':'2026-03-31'},{'domain':'ok.io','expires':'2026-04-05'}]\nassert expiring_certs(c, '2026-03-01', 30) == ['edge.io', 'exp.io']" }
    ],
    hint: "Compute `cutoff = date.fromisoformat(today) + timedelta(days=within_days)` and keep `date.fromisoformat(c['expires']) <= cutoff`.",
    partial: {
      concepts: ["timedelta", "Sorted Comprehension"],
      steps: [
        "Calculate `cutoff = date.fromisoformat(today) + timedelta(days=within_days)`.",
        "Filter certs where `date.fromisoformat(c['expires']) <= cutoff`.",
        "Return sorted domain names."
      ],
      scaffold: "from datetime import date, timedelta\ndef expiring_certs(certs: list[dict], today: str, within_days: int) -> list[str]:\n    cutoff = date.fromisoformat(today) + timedelta(days=___)\n    return sorted(c['domain'] for c in certs if date.fromisoformat(c['expires']) <= ___)\n"
    },
    solution: `from datetime import date, timedelta

def expiring_certs(certs: list[dict], today: str, within_days: int) -> list[str]:
    cutoff = date.fromisoformat(today) + timedelta(days=within_days)
    return sorted(c['domain'] for c in certs if date.fromisoformat(c['expires']) <= cutoff)`,
    explanation: "Alerting with `expires <= cutoff` catches both upcoming renewals and already-expired domains."
  },
  {
    id: "py-ops-e-23",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "StrataScratch",
    tags: ["Governance", "Cloud Tags"],
    title: "Audit Cloud Resources Missing Mandatory Compliance Tags",
    prompt: "Write `non_compliant_resources(resources: list[dict], required_tags: set[str]) -> dict[str, list[str]]` given `[{'id': 'i-1', 'tags': {'env': 'prod'}}]`. Return `{resource_id: sorted_missing_tags}` ONLY for resources missing at least one required tag (or having an empty tag value).",
    fnName: "non_compliant_resources",
    starterCode: "def non_compliant_resources(resources: list[dict], required_tags: set[str]) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Detects missing or blank tag values", code: "res = [{'id':'i-1','tags':{'env':'prod','owner':'sre'}},{'id':'i-2','tags':{'env':'dev'}},{'id':'i-3','tags':{'env':'','owner':''}}]\nassert non_compliant_resources(res, {'env','owner'}) == {'i-2': ['owner'], 'i-3': ['env', 'owner']}" }
    ],
    hint: "For each resource `r`, compute `[t for t in required_tags if not str(r.get('tags', {}).get(t, '')).strip()]`.",
    partial: {
      concepts: ["Tag Compliance Check", "Dict Comprehension"],
      steps: [
        "For each resource, inspect `r.get('tags', {})`.",
        "Collect sorted missing/empty keys from `required_tags`.",
        "Include in result dict only when missing list is non-empty."
      ],
      scaffold: "def non_compliant_resources(resources: list[dict], required_tags: set[str]) -> dict[str, list[str]]:\n    out = {}\n    for r in resources:\n        tags = r.get('tags', {})\n        missing = sorted(t for t in required_tags if not str(tags.get(t) or '').strip())\n        if ___:\n            out[r['id']] = missing\n    return out\n"
    },
    solution: `def non_compliant_resources(resources: list[dict], required_tags: set[str]) -> dict[str, list[str]]:
    out = {}
    for r in resources:
        tags = r.get('tags', {})
        missing = sorted(t for t in required_tags if not str(tags.get(t) or '').strip())
        if missing:
            out[r['id']] = missing
    return out`,
    explanation: "Checking both missing keys and blank values prevents teams from bypassing FinOps tag policies with empty strings."
  },
  {
    id: "py-ops-e-24",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "LeetCode",
    tags: ["Inventory", "Duplicates"],
    title: "Detect Duplicate Hostnames or IP Addresses in Inventory",
    prompt: "Write `find_inventory_dups(hosts: list[tuple[str, str]]) -> dict[str, list[str]]` given `[(hostname, ip), ...]`. Return `{'duplicate_hosts': sorted_list, 'duplicate_ips': sorted_list}` listing any hostname or IP appearing more than once.",
    fnName: "find_inventory_dups",
    starterCode: "def find_inventory_dups(hosts: list[tuple[str, str]]) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Detects duplicate hostnames and IPs", code: "inv = [('web-1','10.0.0.1'),('web-1','10.0.0.2'),('db-1','10.0.0.2')]\nassert find_inventory_dups(inv) == {'duplicate_hosts': ['web-1'], 'duplicate_ips': ['10.0.0.2']}" }
    ],
    hint: "Use `Counter(h for h, _ in hosts)` and `Counter(ip for _, ip in hosts)` and filter counts `> 1`!",
    partial: {
      concepts: ["Counter", "Inventory Hygiene"],
      steps: [
        "Count hostnames with `Counter`.",
        "Count IPs with `Counter`.",
        "Return sorted keys with `count > 1` for both."
      ],
      scaffold: "from collections import Counter\ndef find_inventory_dups(hosts: list[tuple[str, str]]) -> dict[str, list[str]]:\n    hc = Counter(h for h, _ in hosts)\n    ic = Counter(ip for _, ip in hosts)\n    return {\n        'duplicate_hosts': sorted(k for k, v in hc.items() if v > ___),\n        'duplicate_ips': sorted(k for k, v in ic.items() if v > ___),\n    }\n"
    },
    solution: `from collections import Counter

def find_inventory_dups(hosts: list[tuple[str, str]]) -> dict[str, list[str]]:
    hc = Counter(h for h, _ in hosts)
    ic = Counter(ip for _, ip in hosts)
    return {
        'duplicate_hosts': sorted(k for k, v in hc.items() if v > 1),
        'duplicate_ips': sorted(k for k, v in ic.items() if v > 1),
    }`,
    explanation: "Catching IP/hostname collisions in Ansible inventories prevents split SSH provisioning across wrong hosts."
  },
  {
    id: "py-ops-e-25",
    lang: "python",
    track: "devops",
    diff: "easy",
    style: "DataLemur",
    tags: ["Logging", "Time Buckets"],
    title: "Count ERROR Log Lines Per Hour Bucket",
    prompt: "Write `hourly_error_counts(lines: list[str]) -> dict[str, int]` given lines formatted like `'2026-03-01T14:22:01Z ERROR timeout'`. Count only `'ERROR'` level lines grouped by `'YYYY-MM-DDTHH'` hour prefix, sorted ascending by hour.",
    fnName: "hourly_error_counts",
    starterCode: "def hourly_error_counts(lines: list[str]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Filters ERROR and buckets by hour", code: "logs = ['2026-03-01T14:22:01Z ERROR db','2026-03-01T14:55:00Z INFO ok','2026-03-01T14:59:00Z ERROR net','2026-03-01T13:01:00Z ERROR auth']\nassert list(hourly_error_counts(logs).items()) == [('2026-03-01T13', 1), ('2026-03-01T14', 2)]" }
    ],
    hint: "Split each line into `ts, level, ... = line.split(maxsplit=2)`, keep `level == 'ERROR'`, and count `ts[:13]` (`YYYY-MM-DDTHH`).",
    partial: {
      concepts: ["split(maxsplit=2)", "Counter", "Sorted Dict"],
      steps: [
        "Split line into timestamp, level, and message.",
        "Filter `level == 'ERROR'` and increment `counts[ts[:13]]`.",
        "Return dict sorted by hour key."
      ],
      scaffold: "from collections import Counter\ndef hourly_error_counts(lines: list[str]) -> dict[str, int]:\n    c = Counter()\n    for line in lines:\n        parts = line.split(maxsplit=2)\n        if len(parts) >= 2 and parts[1] == ___:\n            c[parts[0][:13]] += 1\n    return dict(sorted(c.items()))\n"
    },
    solution: `from collections import Counter

def hourly_error_counts(lines: list[str]) -> dict[str, int]:
    c = Counter()
    for line in lines:
        parts = line.split(maxsplit=2)
        if len(parts) >= 2 and parts[1] == 'ERROR':
            c[parts[0][:13]] += 1
    return dict(sorted(c.items()))`,
    explanation: "Slicing fixed-width ISO timestamps (`[:13]`) gives O(1) hour bucketing for fast log triage."
  }
];
