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
