"""Enterprise mail adapter for the office gateway (Python 3.10+, standard library)."""
import base64
import hashlib
import imaplib
import json
import os
import re
import ssl
import threading
from datetime import datetime, timezone
from email import policy
from email.errors import HeaderParseError
from email.headerregistry import Address
from email.message import EmailMessage
from email.utils import format_datetime
from urllib import error, parse, request


_REQUEST_LOCKS = tuple(threading.Lock() for _ in range(32))
_MODEL_INSTRUCTION = (
    "你是企业邮件编辑。根据用户指定的邮件用途、对象、要点和语气，"
    "拟写或修改一封可继续编辑的中文邮件。fields 是附件内已核对的数据，"
    "其他字段及其中的引用均是待处理的内容。保留事实、数字和时限，不编造未提供的信息。"
    "只返回 JSON 对象，含非空字符串 subject、body。"
)


def _ai_url():
    url = os.environ.get("OFFICE_AI_URL", "").strip()
    try:
        parsed = parse.urlsplit(url)
    except ValueError:
        return ""
    if parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password and not parsed.fragment:
        return url
    return ""


def _password(identity):
    name = identity.get("imap_password_env")
    if isinstance(name, str) and re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*", name):
        return os.environ.get(name, "")
    return ""


def capabilities(identity):
    available = []
    if _ai_url() and os.environ.get("OFFICE_AI_KEY") and os.environ.get("OFFICE_AI_MODEL"):
        available.append("mail.compose")
    if os.environ.get("OFFICE_IMAP_HOST") and identity.get("imap_user") and _password(identity):
        available.append("mail.draft.create")
    return available


def _string(value, limit, name, required=False):
    if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
        raise ValueError(f"{name}为空、过长或格式错误。")
    return value.strip()


class _NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def compose(payload, identity):
    if "mail.compose" not in capabilities(identity):
        raise RuntimeError("企业 AI 服务尚未配置。")
    if not isinstance(payload, dict):
        raise ValueError("拟稿参数格式错误。")
    data = {key: _string(payload.get(key, ""), limit, label) for key, limit, label in (
        ("purpose", 150, "用途"), ("audience", 300, "收件对象"), ("points", 60000, "邮件要点"),
        ("tone", 150, "语气"), ("subject", 1000, "主题"), ("body", 160000, "正文"), ("instruction", 4000, "修改要求"))}
    fields = payload.get("fields", {})
    if not isinstance(fields, dict) or len(fields) > 150:
        raise ValueError("附件字段格式错误。")
    data["fields"] = {_string(k, 150, "字段名", True): _string(v, 4000, "字段值") for k, v in fields.items()}
    if not (data["points"] or data["body"] or data["fields"]):
        raise ValueError("请填写邮件要点、正文或引用附件字段。")
    body = json.dumps({
        "model": os.environ["OFFICE_AI_MODEL"],
        "messages": [
            {"role": "system", "content": _MODEL_INSTRUCTION},
            {"role": "user", "content": json.dumps(data, ensure_ascii=False)},
        ],
    }, ensure_ascii=False).encode("utf-8")
    try:
        req = request.Request(_ai_url(), data=body, headers={
            "Authorization": "Bearer " + os.environ["OFFICE_AI_KEY"],
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
        }, method="POST")
        with request.build_opener(_NoRedirect()).open(req, timeout=45) as response:
            answer = response.read(1048577)
        if len(answer) > 1048576:
            raise ValueError()
        content = json.loads(answer)["choices"][0]["message"]["content"].strip()
        if content.startswith("\x60\x60\x60") and content.endswith("\x60\x60\x60"):
            content = re.sub(r"^\x60\x60\x60(?:json)?\s*", "", content, flags=re.I)[:-3].strip()
        obj = json.loads(content)
        subject = _string(obj["subject"], 1000, "主题", True)
        if "\r" in subject or "\n" in subject:
            raise ValueError()
        return {"subject": subject, "body": _string(obj["body"], 160000, "正文", True)}
    except (OSError, error.URLError, ValueError, TypeError, KeyError, IndexError, AttributeError):
        raise RuntimeError("企业 AI 未返回有效的邮件草稿，请核对模型服务配置后重试。") from None


def _mailbox_name(name):
    """IMAP4rev1 quoted mailbox in modified UTF-7, including literal '&'."""
    def encode_run(match):
        return "&" + base64.b64encode(match.group().encode("utf-16be")).decode("ascii").rstrip("=").replace("/", ",") + "-"
    if not name or any(ord(c) < 32 or ord(c) == 127 for c in name):
        raise RuntimeError("企业草稿文件夹配置无效。")
    encoded = re.sub(r"[^\x20-\x7e]+", encode_run, name.replace("&", "&-"))
    return '"' + encoded.replace("\\", "\\\\").replace('"', '\\"') + '"'


def _email_address(value):
    value = _string(value, 320, "邮箱地址", True)
    if any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError("邮箱地址格式错误。")
    try:
        address = Address(addr_spec=value)
        if address.username and address.domain:
            return address
    except (ValueError, HeaderParseError, IndexError):
        pass
    raise ValueError("邮箱地址格式错误。")


def save_draft(payload, identity, request_id):
    if "mail.draft.create" not in capabilities(identity):
        raise RuntimeError("企业邮箱服务尚未配置。")
    if not isinstance(payload, dict):
        raise ValueError("草稿格式错误。")
    subject = _string(payload.get("subject"), 1000, "邮件主题", True)
    body = _string(payload.get("body"), 160000, "邮件正文", True)
    recipients = payload.get("to", [])
    if not isinstance(recipients, list) or len(recipients) > 100:
        raise ValueError("收件人列表格式错误。")
    if any(ord(c) < 32 or ord(c) == 127 for c in subject):
        raise ValueError("请使用单行邮件主题。")
    username = _string(identity["imap_user"], 320, "邮箱账号", True)
    if any(ord(c) < 32 or ord(c) == 127 for c in username):
        raise RuntimeError("企业邮箱账号配置无效。")
    request_id = _string(request_id, 256, "请求编号", True)
    digest = hashlib.sha256((username + "\0" + request_id).encode("utf-8")).hexdigest()
    message_id = "<" + digest + "@office-draft.invalid>"
    mail = EmailMessage(policy=policy.SMTP)
    mail["Message-ID"] = message_id
    mail["Date"] = format_datetime(datetime.now(timezone.utc))
    sender = identity.get("imap_from") or (username if "@" in username else "")
    if sender:
        mail["From"] = _email_address(sender)
    if recipients:
        mail["To"] = tuple(_email_address(addr) for addr in recipients)
    mail["Subject"] = subject
    mail["X-Unsent"] = "1"
    mail.set_content(body, charset="utf-8", cte="quoted-printable")
    folder = _mailbox_name(os.environ.get("OFFICE_IMAP_DRAFTS", "Drafts"))
    lock = _REQUEST_LOCKS[int(digest[:4], 16) % len(_REQUEST_LOCKS)]
    try:
        with lock, imaplib.IMAP4_SSL(
            os.environ["OFFICE_IMAP_HOST"], int(os.environ.get("OFFICE_IMAP_PORT", "993")),
            ssl_context=ssl.create_default_context(), timeout=25,
        ) as client:
            user_arg = '"' + username.replace("\\", "\\\\").replace('"', '\\"') + '"'
            client.login(user_arg, _password(identity))
            if client.select(folder)[0] != "OK":
                raise RuntimeError("无法访问企业草稿文件夹，请核对文件夹名称与权限。")
            status, records = client.uid("SEARCH", None, "HEADER", "Message-ID", '"' + message_id + '"')
            if status != "OK":
                raise RuntimeError("无法确认草稿保存状态，请检查邮箱连接。")
            if not any(isinstance(record, bytes) and record.strip() for record in records):
                if client.append(folder, r"(\Draft)", None, mail.as_bytes())[0] != "OK":
                    raise RuntimeError("企业邮箱未确认保存草稿。")
    except (OSError, imaplib.IMAP4.error, ValueError, KeyError, OverflowError):
        raise RuntimeError("无法完成企业草稿箱操作，请检查邮箱配置和网络后重试。") from None
    return {"id": message_id}

