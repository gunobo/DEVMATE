import os
import json
from groq import Groq

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

REVIEW_SYSTEM = """
너는 시니어 개발자야. 코드를 분석해서 문제점을 JSON 배열로만 반환해.
각 항목은 반드시 아래 형식을 따라:
{"level": "danger"|"warning"|"suggest", "title": "제목", "description": "설명"}

- danger: SQL Injection, 인증 누락, 민감 정보 노출 등 심각한 보안/버그
- warning: 예외 처리 누락, 성능 문제, 잘못된 패턴
- suggest: 코드 개선, 가독성, 리팩토링 제안

반드시 JSON 배열만 반환. 다른 텍스트 없음.
문제가 없으면 빈 배열 [] 반환.
"""

CHAT_SYSTEM = """
너는 코드 리뷰 도우미야. 주어진 코드에 대한 질문에 한국어로 간결하게 답해.
"""


def review_code(filename: str, code: str) -> list[dict]:
    prompt = f"파일명: {filename}\n\n```\n{code}\n```"
    res = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": REVIEW_SYSTEM},
            {"role": "user", "content": prompt},
        ],
        temperature=0.2,
    )
    raw = res.choices[0].message.content.strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("[")
        end = raw.rfind("]") + 1
        if start != -1 and end > start:
            try:
                return json.loads(raw[start:end])
            except json.JSONDecodeError:
                pass
        return []


COMMIT_SYSTEM = """
너는 git diff를 분석해서 커밋 메시지를 생성하는 도우미야.
반드시 아래 JSON 형식으로만 반환해:
{"type": "fix|feat|refactor|docs|chore", "title": "커밋 제목", "body": ["변경사항1", "변경사항2"]}

- type은 변경 내용에 맞게 자동 선택 (type 파라미터가 "auto"가 아니면 그 값 사용)
- title은 type 포함해서 작성 (예: fix: 로그인 버그 수정)
- body는 bullet 항목 배열, 각 항목은 "- " 없이 텍스트만
- 한국어로 작성
- JSON만 반환, 다른 텍스트 없음
"""


def generate_commit(diff: str, commit_type: str = "auto", refine: str | None = None) -> dict:
    user_content = f"git diff:\n```\n{diff}\n```"
    if commit_type != "auto":
        user_content += f"\n\n커밋 타입: {commit_type}"
    if refine:
        user_content += f"\n\n수정 요청: {refine}"

    res = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": COMMIT_SYSTEM},
            {"role": "user", "content": user_content},
        ],
        temperature=0.3,
    )
    raw = res.choices[0].message.content.strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}") + 1
        if start != -1 and end > start:
            try:
                return json.loads(raw[start:end])
            except json.JSONDecodeError:
                pass
        return {"type": commit_type if commit_type != "auto" else "chore", "title": "커밋 메시지 생성 실패", "body": []}


def chat_about_code(filename: str, code: str, question: str) -> str:
    prompt = f"파일명: {filename}\n\n```\n{code}\n```\n\n질문: {question}"
    res = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": CHAT_SYSTEM},
            {"role": "user", "content": prompt},
        ],
        temperature=0.5,
    )
    return res.choices[0].message.content.strip()
