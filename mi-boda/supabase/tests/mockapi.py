# Simulador mínimo de la API de Supabase (PostgREST + Auth) sobre el Postgres local, SOLO para pruebas.
import json, base64, re, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qsl
import psycopg
from psycopg import sql

DSN = "host=/tmp/pg port=5544 user=postgres dbname=pwe"
STORE = {}

def claims_from(h):
    a = h.get("Authorization", "")
    if not a.startswith("Bearer "): return None
    try:
        p = a.split(" ")[1].split(".")[1]; p += "=" * (-len(p) % 4)
        c = json.loads(base64.urlsafe_b64decode(p))
        return c if c.get("sub") else None
    except Exception: return None

def where(params):
    conds, vals = [], []
    for k, v in params:
        if k in ("select", "order", "limit", "on_conflict", "columns"): continue
        neg = v.startswith("not.")
        if neg: v = v[4:]
        op, _, val = v.partition(".")
        col = sql.Identifier(k)
        if op == "eq": c = sql.SQL("{} = %s").format(col); vals.append(val)
        elif op == "is": c = sql.SQL("{} is null").format(col) if val == "null" else sql.SQL("{} is " + ("true" if val == "true" else "false")).format(col)
        elif op == "in": items = val.strip("()").split(","); c = sql.SQL("{} = any(%s)").format(col); vals.append(items)
        else: raise ValueError("op " + op)
        conds.append(sql.SQL("not ({})").format(c) if neg else c)
    return (sql.SQL(" where ") + sql.SQL(" and ").join(conds) if conds else sql.SQL("")), vals

def order(params):
    for k, v in params:
        if k == "order":
            parts = []
            for o in v.split(","):
                f = o.split(".")
                parts.append(sql.SQL("{} {}").format(sql.Identifier(f[0]), sql.SQL("desc" if "desc" in f[1:] else "asc")))
            return sql.SQL(" order by ") + sql.SQL(", ").join(parts)
    return sql.SQL("")

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_PUT(self): self.handle_any("PUT")
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS")
    def do_OPTIONS(self): self.send_response(204); self.cors(); self.end_headers()
    def out(self, code, obj):
        b = json.dumps(obj, default=str).encode()
        self.send_response(code); self.cors(); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(b)
    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"null") if n else None
    def handle_any(self, method):
        u = urlparse(self.path); params = parse_qsl(u.query, keep_blank_values=True)
        if u.path.startswith("/auth/v1/"):
            c = claims_from(self.headers)
            if u.path.endswith("/user") and c: return self.out(200, {"id": c["sub"], "email": c.get("email"), "aud": "authenticated", "role": "authenticated"})
            if u.path.endswith("/logout"): return self.out(204, {})
            return self.out(401, {"msg": "no session"})
        if u.path.startswith("/storage/v1/object/") and method == "POST" and "/sign/" not in u.path:
            key = u.path.split("/storage/v1/object/", 1)[1]; n = int(self.headers.get("Content-Length") or 0); data = self.rfile.read(n)
            STORE[key] = (self.headers.get("Content-Type"), data)
            return self.out(200, {"Key": key, "Id": key})
        if u.path.startswith("/storage/v1/"):
            return self.out(400, {"statusCode": "404", "error": "not_found", "message": "Storage no disponible en pruebas locales"})
        m = re.match(r"^/rest/v1/(rpc/)?(\w+)$", u.path)
        if not m: return self.out(404, {"message": "ruta"})
        c = claims_from(self.headers)
        single = "vnd.pgrst.object" in (self.headers.get("Accept") or "")
        prefer = self.headers.get("Prefer") or ""
        try:
            with psycopg.connect(DSN, autocommit=False) as cn, cn.cursor() as cur:
                cur.execute("select set_config('role', %s, true), set_config('request.jwt.claims', %s, true)",
                            ("authenticated" if c else "anon", json.dumps(c or {})))
                rows = None
                if m.group(1):
                    args = self.body() or {}
                    q = sql.SQL("select to_jsonb({}({})) as r").format(sql.Identifier("public", m.group(2)),
                        sql.SQL(", ").join(sql.SQL("{} => %s").format(sql.Identifier(k)) for k in args))
                    cur.execute(q, [json.dumps(v) if isinstance(v, (dict, list)) else v for v in args.values()])
                    r = cur.fetchone()[0]; cn.commit(); return self.out(200, r)
                t = sql.Identifier("public", m.group(2))
                w, vals = where(params)
                if method == "GET":
                    q = sql.SQL("select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select * from {}{}{}) x").format(t, w, order(params))
                    cur.execute(q, vals); rows = cur.fetchone()[0]
                elif method in ("POST", "PATCH"):
                    data = self.body(); data = data if isinstance(data, list) else [data]
                    out = []
                    for d in data:
                        cols = list(d.keys())
                        if method == "POST":
                            oc = dict(params).get("on_conflict")
                            q = sql.SQL("insert into {} ({}) values ({})").format(t, sql.SQL(",").join(map(sql.Identifier, cols)), sql.SQL(",").join(sql.Placeholder() * len(cols)))
                            if "merge-duplicates" in prefer and oc:
                                q += sql.SQL(" on conflict ({}) do update set {}").format(sql.SQL(",").join(map(sql.Identifier, oc.split(","))),
                                    sql.SQL(",").join(sql.SQL("{0}=excluded.{0}").format(sql.Identifier(k)) for k in cols))
                            elif "merge-duplicates" in prefer:
                                q += sql.SQL(" on conflict (key) do update set {}").format(sql.SQL(",").join(sql.SQL("{0}=excluded.{0}").format(sql.Identifier(k)) for k in cols))
                            q += sql.SQL(" returning to_jsonb({}.*)").format(sql.Identifier(m.group(2)))
                            cur.execute(q, [json.dumps(v) if isinstance(v, dict) or (isinstance(v, list) and any(isinstance(x, dict) for x in v)) or (m.group(2)=="pwe_settings" and k=="value") or (k=="items" and isinstance(v, list)) else v for k, v in d.items()])
                        else:
                            q = sql.SQL("update {} set {}{} returning to_jsonb({}.*)").format(t, sql.SQL(",").join(sql.SQL("{}=%s").format(sql.Identifier(k)) for k in cols), w, sql.Identifier(m.group(2)))
                            cur.execute(q, [json.dumps(v) if isinstance(v, dict) or (isinstance(v, list) and (k == "items" or any(isinstance(x, dict) for x in v))) else v for k, v in d.items()] + vals)
                        out += [r[0] for r in cur.fetchall()]
                    rows = out
                elif method == "DELETE":
                    cur.execute(sql.SQL("delete from {}{} returning to_jsonb({}.*)").format(t, w, sql.Identifier(m.group(2))), vals)
                    rows = [r[0] for r in cur.fetchall()]
                cn.commit()
                if single:
                    if len(rows) != 1: return self.out(406, {"code": "PGRST116", "details": f"The result contains {len(rows)} rows", "message": "JSON object requested, multiple (or no) rows returned"})
                    return self.out(200, rows[0])
                if method != "GET" and "return=representation" not in prefer: return self.out(201, [])
                return self.out(200, rows)
        except psycopg.Error as e:
            code = e.sqlstate or "XX000"
            return self.out(403 if code == "42501" else 400, {"code": code, "message": (e.diag.message_primary or str(e)), "details": None, "hint": None})
    def do_GET(self): self.handle_any("GET")
    def do_POST(self): self.handle_any("POST")
    def do_PATCH(self): self.handle_any("PATCH")
    def do_DELETE(self): self.handle_any("DELETE")

def _dump():
    import os; os.makedirs("/tmp/mockstore", exist_ok=True)
    for k, (ct, d) in STORE.items(): open("/tmp/mockstore/" + k.replace("/", "__"), "wb").write(d)
import atexit, signal; atexit.register(_dump); signal.signal(signal.SIGTERM, lambda *a: (_dump(), sys.exit(0)))
ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8799), H).serve_forever()
