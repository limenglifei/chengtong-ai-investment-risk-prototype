"""Read-only OA adapters. Identity comes from the gateway's authenticated server-side mapping."""
import concurrent.futures
import datetime
import http.client
import json
import os
import ssl
import threading
import time
from urllib.parse import quote, urlencode


_WECOM = "qyapi.weixin.qq.com"
_DING = "api.dingtalk.com"
_CREDENTIALS = {
    "wecom": ("WECOM_CORP_ID", "WECOM_APP_SECRET"),
    "dingtalk": ("DINGTALK_APP_KEY", "DINGTALK_APP_SECRET"),
}
_tokens = {}
_token_lock = threading.Lock()
_tls = ssl.create_default_context()
_zone = datetime.timezone(datetime.timedelta(hours=8))


class OAError(RuntimeError):
    """Safe for a gateway to translate to a client error without exposing provider URLs or tokens."""


class _ExpiredToken(OAError):
    pass


def supported(provider):
    names = _CREDENTIALS.get(provider, ())
    return bool(names and all(os.environ.get(key, "").strip() for key in names))


def _api(host, path, body=None, headers=None):
    if host not in (_WECOM, _DING):
        raise OAError("未知 OA 提供方。")
    conn = http.client.HTTPSConnection(host, timeout=6, context=_tls)
    request_headers = {"Accept": "application/json"}
    payload = None
    if body is not None:
        request_headers["Content-Type"] = "application/json; charset=utf-8"
        payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
    request_headers.update(headers or {})
    try:
        conn.request("POST" if payload is not None else "GET", path, body=payload, headers=request_headers)
        response = conn.getresponse()
        if response.status == 401:
            raise _ExpiredToken("OA 授权已失效。")
        if not 200 <= response.status < 300:
            raise OAError("OA 接口未完成本次请求，请检查应用权限与网络。")
        data = response.read(2 * 1024 * 1024 + 1)
        if len(data) > 2 * 1024 * 1024:
            raise OAError("OA 接口响应过大。")
        result = json.loads(data)
    except (http.client.HTTPException, OSError, ValueError):
        raise OAError("OA 接口暂不可用。") from None
    finally:
        conn.close()
    if not isinstance(result, dict):
        raise OAError("OA 接口响应格式不符。")
    if host == _WECOM:
        code = result.get("errcode", 0)
        if code in (40014, 42001):
            raise _ExpiredToken("企业微信授权已失效。")
        if code != 0:
            raise OAError("企业微信接口未成功，请检查应用权限与企业可信 IP。")
    return result


def _token(provider):
    with _token_lock:
        cached = _tokens.get(provider)
        if cached and time.monotonic() < cached[1]:
            return cached[0]
        key, secret = (os.environ[name].strip() for name in _CREDENTIALS[provider])
        if provider == "wecom":
            query = urlencode({"corpid": key, "corpsecret": secret})
            data = _api(_WECOM, "/cgi-bin/gettoken?" + query)
            token, lifetime = data.get("access_token"), data.get("expires_in")
        else:
            data = _api(_DING, "/v1.0/oauth2/accessToken", {"appKey": key, "appSecret": secret})
            token, lifetime = data.get("accessToken"), data.get("expireIn")
        if not isinstance(token, str) or not token or not isinstance(lifetime, (int, float)):
            raise OAError("OA 应用授权未成功。")
        _tokens[provider] = token, time.monotonic() + max(0, lifetime - 120)
        return token


def _records(container, key):
    values = container.get(key, [])
    if not isinstance(values, list):
        raise OAError("OA 接口列表格式不符。")
    return values


def _pending_wecom(info, userid):
    if info.get("sp_status") != 1:
        return False
    # Prefer the current flow schema. The older sp_record format is used only when absent.
    if "process_list" in info:
        process = info["process_list"]
        if not isinstance(process, dict):
            return False
        return any(
            node.get("node_type") == 1 and node.get("sp_status") == 1 and
            any(isinstance(member, dict) and member.get("userid") == userid and member.get("sp_yj") == 1
                for member in _records(node, "sub_node_list"))
            for node in _records(process, "node_list") if isinstance(node, dict)
        )
    return any(
        record.get("sp_status") == 1 and
        any(isinstance(detail, dict) and detail.get("sp_status") == 1 and
            isinstance(detail.get("approver"), dict) and detail["approver"].get("userid") == userid
            for detail in _records(record, "details"))
        for record in _records(info, "sp_record") if isinstance(record, dict)
    )


def _wecom(userid, token):
    auth = "?" + urlencode({"access_token": token})
    now = int(time.time())
    cursor = ""
    visited, seen_numbers = set(), set()
    items = []

    def detail(number):
        result = _api(_WECOM, "/cgi-bin/oa/getapprovaldetail" + auth, {"sp_no": number})
        info = result.get("info")
        if not isinstance(info, dict):
            raise OAError("企业微信未返回审批详情。")
        if info.get("sp_no") != number or not _pending_wecom(info, userid):
            return None
        return {
            "id": number, "title": str(info.get("sp_name") or "审批申请"),
            "summary": "审批单号 " + number, "source": "企业微信审批", "status": "待我审批"
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for _ in range(2):
            result = _api(_WECOM, "/cgi-bin/oa/getapprovalinfo" + auth, {
                "starttime": str(now - 30 * 86400), "endtime": str(now), "new_cursor": cursor,
                "size": 12, "filters": [{"key": "sp_status", "value": "1"}],
            })
            numbers = [n for n in _records(result, "sp_no_list") if isinstance(n, str) and n]
            new_numbers = list(dict.fromkeys(n for n in numbers if n not in seen_numbers))
            seen_numbers.update(new_numbers)
            items.extend(item for item in pool.map(detail, new_numbers) if item)
            cursor = result.get("new_next_cursor") or ""
            if not cursor or cursor in visited:
                break
            visited.add(cursor)
    return {"items": items, "hasMore": bool(cursor), "scope": "近 30 天提交、当前待本人审批"}


def _due_time(milliseconds):
    if not isinstance(milliseconds, (int, float)) or milliseconds <= 0:
        return ""
    try:
        due = datetime.datetime.fromtimestamp(milliseconds / 1000, _zone)
        return due.strftime("%Y-%m-%d %H:%M")
    except (ValueError, OverflowError, OSError):
        return ""


def _dingtalk(unionid, token):
    path = "/v1.0/todo/users/" + quote(unionid, safe="") + "/org/tasks/query"
    headers = {"x-acs-dingtalk-access-token": token}
    items = {}
    cursor, visited = "", set()
    for _ in range(4):
        payload = {"isDone": False}
        if cursor:
            payload["nextToken"] = cursor
        data = _api(_DING, path, payload, headers)
        for row in _records(data, "todoCards"):
            if not isinstance(row, dict) or row.get("isDone") is True:
                continue
            task_id = row.get("taskId")
            if not isinstance(task_id, str) or not task_id:
                continue
            priority = row.get("priority")
            items[task_id] = {
                "id": task_id, "title": str(row.get("subject") or "企业待办"),
                "source": "钉钉企业待办", "status": "待处理",
                "priority": str(priority) if priority is not None else "", "dueAt": _due_time(row.get("dueTime")),
            }
        cursor = data.get("nextToken") or ""
        if not cursor or cursor in visited:
            break
        visited.add(cursor)
    return {"items": list(items.values()), "hasMore": bool(cursor), "scope": "当前企业内该用户的未完成待办"}


def list_items(provider, identity):
    if not supported(provider):
        raise OAError("OA 应用凭据尚未配置。")
    field = "wecom_userid" if provider == "wecom" else "dingtalk_unionid"
    user = identity.get(field) if isinstance(identity, dict) else None
    if not isinstance(user, str) or not user.strip() or user in (".", ".."):
        raise OAError("当前登录人尚未绑定该 OA 账号。")
    fetch = _wecom if provider == "wecom" else _dingtalk
    for attempt in range(2):
        token = _token(provider)
        try:
            return fetch(user, token)
        except _ExpiredToken:
            with _token_lock:
                if _tokens.get(provider, (None,))[0] == token:
                    _tokens.pop(provider, None)
            if attempt:
                raise OAError("OA 应用授权失效，请检查凭据后重试。") from None

