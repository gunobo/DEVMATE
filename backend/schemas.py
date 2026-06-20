from pydantic import BaseModel
from typing import Literal


class ReviewIssue(BaseModel):
    level: Literal["danger", "warning", "suggest"]
    title: str
    description: str


class FileInfo(BaseModel):
    path: str
    name: str
    issues: int
    severity: Literal["danger", "warning", "suggest", "none"]


class ReviewFileResponse(BaseModel):
    issues: list[ReviewIssue]


class UploadResponse(BaseModel):
    files: list[FileInfo]


class ChatRequest(BaseModel):
    question: str
    file: str | None = None


class ChatResponse(BaseModel):
    answer: str


class CommitRequest(BaseModel):
    diff: str
    type: str = "auto"
    refine: str | None = None


class CommitResponse(BaseModel):
    title: str
    body: list[str]
    type: str
