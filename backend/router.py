import zipfile
import io
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import RedirectResponse
from authlib.integrations.starlette_client import OAuth
from starlette.requests import Request
from starlette.config import Config
from groq_client import review_code, chat_about_code, generate_commit
from schemas import UploadResponse, ReviewFileResponse, FileInfo, ReviewIssue, ChatRequest, ChatResponse, CommitRequest, CommitResponse

config = Config(".env")
oauth = OAuth(config)
oauth.register(
    name="google",
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

router = APIRouter(prefix="/api")

# 업로드된 파일을 메모리에 보관 {path: code}
_file_store: dict[str, str] = {}

ALLOWED_EXT = {".py", ".js", ".ts", ".java", ".go", ".rb", ".php", ".cs", ".cpp", ".c"}


# ── Auth ──────────────────────────────────────────────

@router.get("/auth/google")
async def google_login(request: Request):
    redirect_uri = "http://localhost:1008/api/auth/google/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/auth/google/callback")
async def google_callback(request: Request):
    token = await oauth.google.authorize_access_token(request)
    user = token["userinfo"]
    request.session["user"] = {"email": user["email"], "name": user["name"]}
    return RedirectResponse(url="/index.html")


# ── Review ────────────────────────────────────────────

@router.post("/review/upload", response_model=UploadResponse)
async def upload_zip(file: UploadFile = File(...)):
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="ZIP 파일만 업로드 가능합니다.")

    _file_store.clear()
    contents = await file.read()

    with zipfile.ZipFile(io.BytesIO(contents)) as zf:
        for name in zf.namelist():
            ext = "." + name.rsplit(".", 1)[-1] if "." in name else ""
            if ext.lower() not in ALLOWED_EXT:
                continue
            try:
                code = zf.read(name).decode("utf-8", errors="ignore")
                _file_store[name] = code
            except Exception:
                continue

    files = [
        FileInfo(path=path, name=path.split("/")[-1], issues=0, severity="none")
        for path in _file_store
    ]
    return UploadResponse(files=files)


@router.get("/review/file", response_model=ReviewFileResponse)
async def review_file(path: str):
    code = _file_store.get(path)
    if code is None:
        raise HTTPException(status_code=404, detail="파일을 찾을 수 없습니다.")

    raw_issues = review_code(path.split("/")[-1], code)
    issues = [ReviewIssue(**i) for i in raw_issues if isinstance(i, dict)]
    return ReviewFileResponse(issues=issues)


@router.post("/review/all", response_model=UploadResponse)
async def review_all():
    if not _file_store:
        raise HTTPException(status_code=400, detail="업로드된 파일이 없습니다.")

    result = []
    for path, code in _file_store.items():
        raw_issues = review_code(path.split("/")[-1], code)
        issues = [i for i in raw_issues if isinstance(i, dict)]
        count = len(issues)
        severity = "none"
        if any(i.get("level") == "danger" for i in issues):
            severity = "danger"
        elif any(i.get("level") == "warning" for i in issues):
            severity = "warning"
        elif count > 0:
            severity = "suggest"
        result.append(FileInfo(path=path, name=path.split("/")[-1], issues=count, severity=severity))

    return UploadResponse(files=result)


@router.post("/commit/generate", response_model=CommitResponse)
async def commit_generate(body: CommitRequest):
    if not body.diff.strip():
        raise HTTPException(status_code=400, detail="diff가 비어 있습니다.")
    result = generate_commit(body.diff, body.type, body.refine)
    return CommitResponse(
        title=result.get("title", ""),
        body=result.get("body", []),
        type=result.get("type", "chore"),
    )


@router.post("/review/chat", response_model=ChatResponse)
async def review_chat(body: ChatRequest):
    code = _file_store.get(body.file or "") or ""
    filename = (body.file or "").split("/")[-1]
    answer = chat_about_code(filename, code, body.question)
    return ChatResponse(answer=answer)
