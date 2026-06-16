# ⚡ DEVMATE

> AI 페어 프로그래밍 어시스턴트 — FastAPI + Nginx + Cloudflare Tunnel, Docker Compose 기반

---

## 개요

DEVMATE는 Groq API(LLaMA 3.3 70B)를 백엔드로 사용하는 개발자 특화 AI 채팅 서비스입니다. 코드 컨텍스트를 함께 전달해 디버깅·리뷰·설계 질문을 할 수 있으며, Cloudflare Tunnel로 서버 포트 오픈 없이 HTTPS 도메인을 통해 외부에 공개됩니다.

---

## 아키텍처

```
사용자 브라우저
  ↓ HTTPS
Cloudflare Edge
  ↓ Tunnel (암호화)
[cloudflared 컨테이너]
  ↓
[Nginx - frontend:80]
  ├── /       → 정적 파일 (index.html, style.css, app.js)
  └── /api/*  → [FastAPI - backend:8000]
                    ↓
              Groq API (외부)
```

| 컨테이너 | 이미지 | 역할 |
|----------|--------|------|
| `backend` | python:3.11-slim | FastAPI + Groq 연동 |
| `frontend` | nginx:alpine | 정적 파일 서빙 + /api/* 프록시 |
| `cloudflared` | cloudflare/cloudflared | Cloudflare Tunnel 연결 |

외부 포트 노출 없음 — cloudflared가 아웃바운드로 Cloudflare 서버에 연결합니다.

---

## 빠른 시작

### 1. 사전 요구사항

- Docker & Docker Compose
- [Groq API 키](https://console.groq.com) (무료)
- [Cloudflare Zero Trust 터널 토큰](https://one.dash.cloudflare.com)

### 2. 환경 변수 설정

```bash
cp backend/.env.example backend/.env
# backend/.env 를 열어 실제 키를 입력
```

```env
GROQ_API_KEY=gsk_xxxxxxxxxxxx
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoixxxxxxxx...
```

### 3. 빌드 & 실행

```bash
docker compose up --build -d
```

Cloudflare Tunnel Public Hostname에 설정한 도메인으로 접속하면 됩니다.

---

## Cloudflare Tunnel 설정

1. [one.dash.cloudflare.com](https://one.dash.cloudflare.com) → Networks → Tunnels → **Create a tunnel**
2. Cloudflared 선택 → 터널 이름 `devmate` 입력
3. 표시되는 **Token** 복사 → `.env`의 `CLOUDFLARE_TUNNEL_TOKEN`에 붙여넣기
4. **Public Hostname** 추가:

| Subdomain | Domain | Service |
|-----------|--------|---------|
| (비워두기) | imjemin.co.kr | `http://frontend:80` |

---

## 주요 기능 (MVP)

### AI 채팅
- 개발 관련 질문에 특화된 시스템 프롬프트
- 대화 히스토리 유지 (세션 내)
- 대화 초기화 버튼

### 코드 컨텍스트 전달
- 하단 입력창에 코드를 붙여넣어 함께 분석 요청 가능
- 코드 블록 렌더링 (` ``` ` 구문 지원)

### UI
- GitHub Dark 테마 기반 반응형 인터페이스
- Enter 전송 / Shift+Enter 줄바꿈

---

## 관리 명령어

```bash
# 컨테이너 상태 확인
docker compose ps

# 전체 로그
docker compose logs -f

# 터널 연결 상태
docker compose logs -f cloudflared

# 코드 수정 후 재빌드
docker compose up --build backend -d
docker compose up --build frontend -d

# 중지
docker compose down
```

---

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/chat` | 채팅 메시지 전송 |
| `GET` | `/api/health` | 헬스체크 |

**POST /api/chat 요청 예시**

```json
{
  "message": "이 코드에서 버그를 찾아줘",
  "context": "def add(a, b):\n    return a - b",
  "history": []
}
```

---

## 디렉토리 구조

```
devmate/
├── backend/
│   ├── main.py          # FastAPI 앱 진입점
│   ├── router.py        # /api 라우터
│   ├── groq_client.py   # Groq SDK 래퍼
│   ├── schemas.py       # Pydantic 모델
│   ├── .env             # 시크릿 (Git 제외)
│   ├── .env.example     # 환경변수 템플릿
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── Dockerfile
├── nginx/
│   └── default.conf
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 주의사항

| 항목 | 내용 |
|------|------|
| `.env` | 절대 Git 커밋 금지 — 서버에서 직접 생성 |
| HTTPS | Cloudflare가 자동 처리, 별도 인증서 불필요 |
| 포트 | 서버 방화벽 포트 오픈 불필요 |
| 터널 토큰 | Zero Trust 대시보드에서 재발급 가능 |
