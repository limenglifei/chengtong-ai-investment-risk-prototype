"""Pilot gateway for the collaborative office page. Serve behind the enterprise SSO proxy."""
import hashlib
import hmac
import json
import logging
import os
import re
import sqlite3
import urllib.error
import urllib.parse
import urllib.request
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import gateway_mail
import gateway_oa


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def env(name):
    return os.environ.get(name, "").strip()


def identities():
    return json.loads(Path(env("OFFICE_IDENTITIES_FILE")).read_text(encoding="utf-8"))


def provider_id(provider, identity):
    return identity.get({"wecom": "wecom_userid", "dingtalk": "dingtalk_unionid"}[provider])


def actions_for(provider, identity):
    result = list(gateway_mail.capabilities(identity))
    if provider_id(provider, identity):
        if gateway_oa.supported(provider):
            result.append("oa.items.list")
        if env("OFFICE_OA_DRAFT_URL") and env("OFFICE_OA_DRAFT_TOKEN"):
            result.append("oa.form.save")
    return result


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def save_oa_draft(provider, identity, payload, key):
    url = env("OFFICE_OA_DRAFT_URL")
    if not url.startswith("https://"):
        raise ApiError(503, "OA 草稿适配地址须配置 HTTPS")
    fields = payload.get("fields")
    if not isinstance(fields, dict):
        raise ApiError(400, "缺少核对字段")
    allowed = {"项目名称", "申请部门", "申请人", "申请金额", "截止日期"}
    if not fields or any(k not in allowed or not isinstance(v, str) or len(v) > 4000 for k, v in fields.items()):
        raise ApiError(400, "草稿字段不符合接口约定")
    data = {"provider": provider, "userId": provider_id(provider, identity),
            "formType": "项目事项申请", "fields": fields}
    req = urllib.request.Request(url, data=json.dumps(data, ensure_ascii=False).encode(),
                                 headers={"Content-Type": "application/json", "Idempotency-Key": key,
                                          "Authorization": "Bearer " + env("OFFICE_OA_DRAFT_TOKEN")})
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=15) as response:
        receipt = json.load(response)
    draft_id = receipt.get("draftId") or receipt.get("id")
    if not isinstance(draft_id, (str, int)) or not str(draft_id).strip():
        raise ApiError(502, "OA 草稿适配器未返回编号")
    return {"id": str(draft_id)}


def writable_action(account, provider, action, request_id, payload, write):
    if not re.fullmatch(r"[A-Za-z0-9_-]{12,100}", request_id):
        raise ApiError(400, "缺少有效的请求编号")
    # The database holds only request hashes and receipts, never document contents.
    token = hashlib.sha256(json.dumps([account, provider, action, request_id]).encode()).hexdigest()
    digest = hashlib.sha256(json.dumps(payload, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    with closing(sqlite3.connect(env("OFFICE_RECEIPTS_DB"), timeout=8)) as db:
        with db:
            db.execute("CREATE TABLE IF NOT EXISTS receipts (key TEXT PRIMARY KEY, digest TEXT NOT NULL, result TEXT)")
            claimed = db.execute("INSERT OR IGNORE INTO receipts VALUES (?, ?, NULL)", (token, digest)).rowcount
        if not claimed:
            old_digest, reply = db.execute("SELECT digest, result FROM receipts WHERE key=?", (token,)).fetchone()
            if old_digest != digest or reply is None:
                raise ApiError(409, "请核对先前的草稿保存请求")
            return json.loads(reply)
        try:
            reply = write(token)
        except (ValueError, ApiError) as err:
            if isinstance(err, ValueError) or err.status < 500:
                with db:
                    db.execute("DELETE FROM receipts WHERE key=?", (token,))
            raise
        with db:
            db.execute("UPDATE receipts SET result=? WHERE key=?", (json.dumps(reply), token))
        return reply


class Handler(BaseHTTPRequestHandler):
    def authorize(self):
        key = self.headers.get("X-Office-Proxy-Key", "")
        account = self.headers.get("X-Authenticated-User", "")
        if not key or not hmac.compare_digest(key.encode(), env("OFFICE_PROXY_KEY").encode()):
            raise ApiError(401, "需要企业代理认证")
        mapping = identities()
        if not account or account not in mapping:
            raise ApiError(403, "当前账号未开通")
        return account, mapping[account]

    def origin_allowed(self, origin):
        return bool(origin and origin in env("OFFICE_ALLOWED_ORIGINS").split(","))

    def reply(self, status, body=None):
        raw = json.dumps(body, ensure_ascii=False).encode() if body is not None else b""
        self.send_response(status)
        origin = self.headers.get("Origin")
        if self.origin_allowed(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Office-Request, Idempotency-Key")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.reply(204 if self.origin_allowed(self.headers.get("Origin")) else 403)

    def do_GET(self):
        self.handle_api()

    def do_POST(self):
        self.handle_api()

    def handle_api(self):
        try:
            origin = self.headers.get("Origin")
            if origin and not self.origin_allowed(origin):
                raise ApiError(403, "未授权的网页来源")
            account, identity = self.authorize()
            route = urllib.parse.urlsplit(self.path)
            if self.command == "GET" and route.path == "/capabilities":
                provider = urllib.parse.parse_qs(route.query).get("provider", [""])[0]
                if provider not in ("wecom", "dingtalk"):
                    raise ApiError(400, "请选择办公平台")
                self.reply(200, {"service": "office-gateway/v1", "provider": provider,
                                 "account": identity.get("name", account), "capabilities": actions_for(provider, identity)})
                return
            if self.command != "POST" or not route.path.startswith("/actions/"):
                raise ApiError(404, "未知接口")
            if not self.origin_allowed(origin) or self.headers.get("X-Office-Request") != "1":
                raise ApiError(403, "请求来源或标记无效")
            if self.headers.get_content_type() != "application/json":
                raise ApiError(415, "需要 JSON 请求")
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 256000:
                raise ApiError(413, "请求大小超限")
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ApiError(400, "无效的请求")
            provider, payload = body.get("provider"), body.get("payload")
            if provider not in ("wecom", "dingtalk") or not isinstance(payload, dict):
                raise ApiError(400, "无效的平台或参数")
            action = route.path[len("/actions/"):]
            if action not in actions_for(provider, identity):
                raise ApiError(403, "当前账号未开通此项操作")
            if action == "mail.compose":
                output = gateway_mail.compose(payload, identity)
            elif action == "oa.items.list":
                output = gateway_oa.list_items(provider, identity)
            else:
                def write(key):
                    if action == "oa.form.save":
                        return save_oa_draft(provider, identity, payload, key)
                    return gateway_mail.save_draft(payload, identity, key)
                output = writable_action(account, provider, action, self.headers.get("Idempotency-Key", ""), payload, write)
            self.reply(200, output)
        except ApiError as exc:
            self.reply(exc.status, {"error": str(exc)})
        except (ValueError, TypeError):
            self.reply(400, {"error": "请求格式或数据不符合接口约定"})
        except Exception as exc:
            logging.warning("Office upstream error: %s", type(exc).__name__)
            self.reply(502, {"error": "企业服务暂时无法完成操作，请由管理员核对服务和授权"})

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    required = ["OFFICE_PROXY_KEY", "OFFICE_IDENTITIES_FILE", "OFFICE_ALLOWED_ORIGINS", "OFFICE_RECEIPTS_DB"]
    if any(not env(k) for k in required) or len(env("OFFICE_PROXY_KEY")) < 32:
        raise SystemExit("Configure the SSO proxy key (32+ characters), private identity file, allowed origins and receipts database.")
    if not isinstance(identities(), dict):
        raise SystemExit("Expected an account map in OFFICE_IDENTITIES_FILE.")
    with ThreadingHTTPServer(("127.0.0.1", int(env("OFFICE_PORT") or "8765")), Handler) as server:
        server.serve_forever()

