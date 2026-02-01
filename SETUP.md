# Bitcoin News 프로젝트 설정 가이드

Bitcoin News 프로젝트를 개발 및 실행하기 위한 포괄적인 설정 가이드입니다.

## 목차

1. [사전 요구사항](#사전-요구사항)
2. [환경 변수 설정](#환경-변수-설정)
3. [API 키 획득 방법](#api-키-획득-방법)
4. [데이터베이스 설정](#데이터베이스-설정)
5. [프로젝트 실행](#프로젝트-실행)
6. [개발자 모드](#개발자-모드)
7. [트러블슈팅](#트러블슈팅)

---

## 사전 요구사항

### 필수 소프트웨어

| 소프트웨어 | 최소 버전 | 설치 링크 |
|----------|----------|----------|
| Node.js | 18.x 이상 | https://nodejs.org/ |
| npm | 9.x 이상 | Node.js 설치 시 포함 |
| PostgreSQL | 14.x 이상 | https://www.postgresql.org/download/ |
| Git | 2.x 이상 | https://git-scm.com/downloads |

### 선택 사항

- **Docker** & **Docker Compose**: 컨테이너형 데이터베이스 실행을 원할 경우
- **pgAdmin**: PostgreSQL 관리 툴 (GUI)

### 버전 확인

```bash
# Node.js 버전 확인
node --version

# npm 버전 확인
npm --version

# PostgreSQL 버전 확인
psql --version

# Git 버전 확인
git --version
```

---

## 환경 변수 설정

### 백엔드 환경 변수

`backend/.env` 파일을 생성하고 다음 변수들을 설정합니다:

```bash
# 복사본 생성
cp backend/.env.example backend/.env
```

#### 필수 환경 변수

| 변수명 | 설명 | 예시 |
|-------|------|------|
| `DATABASE_URL` | PostgreSQL 연결 문자열 | `postgresql://user:password@localhost:5432/bitcoin_news` |
| `OPENAI_API_KEY` | OpenAI API 키 | `sk-proj-...` |
| `ANTHROPIC_API_KEY` | Anthropic Claude API 키 | `sk-ant-...` |
| `PORT` | 백엔드 서버 포트 | `3001` |
| `NODE_ENV` | 실행 환경 | `development` / `production` |

#### 선택적 환경 변수 (Phase 2)

| 변수명 | 설명 | 기본값 |
|-------|------|--------|
| `COINMARKETCAP_API_KEY` | CoinMarketCap API 키 | (없음) |
| `TELEGRAM_BOT_TOKEN` | 텔레그램 봇 토큰 | (없음) |
| `TELEGRAM_CHAT_ID` | 텔레그램 채팅 ID | (없음) |
| `BLOG_OUTPUT_DIR` | 블로그 글 출력 디렉토리 | `./blog-posts` |
| `VOLUME_CHECK_INTERVAL_MINUTES` | 거래량 확인 간격 (분) | `5` |
| `VOLUME_SURGE_THRESHOLD` | 거래량 급증 임계값 (%) | `50` |

### 프론트엔드 환경 변수

`frontend/.env.local` 파일을 생성하고 다음 변수를 설정합니다:

```bash
# 복사본 생성
cp frontend/.env.example frontend/.env.local
```

| 변수명 | 설명 | 예시 |
|-------|------|------|
| `NEXT_PUBLIC_API_URL` | 백엔드 API 주소 | `http://localhost:3001` |

---

## API 키 획득 방법

### OpenAI API 키

1. [OpenAI Platform](https://platform.openai.com/) 접속
2. 계정 로그인 또는 회원가입
3. **API Keys** 메뉴 이동
4. **Create new secret key** 클릭
5. 키 이름 입력 (예: `Bitcoin News Dev`)
6. 생성된 키 복사 후 `.env` 파일에 저장
7. **주의**: 키는 생성 시 한 번만 표시되므로 반드시 안전하게 보관

### Anthropic API 키

1. [Anthropic Console](https://console.anthropic.com/) 접속
2. 계정 로그인 또는 회원가입
3. **API Keys** 섹션 이동
4. **Create Key** 버튼 클릭
5. 키 이름 입력 (예: `Bitcoin News Backend`)
6. 생성된 키 복사 후 `.env` 파일에 저장

### CoinMarketCap API 키 (선택)

1. [CoinMarketCap API](https://coinmarketcap.com/api/) 접속
2. **Get Your API Key** 클릭
3. 계정 생성 및 이메일 인증
4. 무료 플랜 선택 (Basic Plan)
5. API Key 복사 후 `.env` 파일에 저장

**요금제 안내:**
| 플랜 | 가격 | 일일 호출 |
|-----|------|-----------|
| Basic | 무료 | 10,000회 |
| Starter | $29/월 | 50,000회 |
| Standard | $79/월 | 200,000회 |

### 텔레그램 봇 설정 (선택)

1. **BotFather** 찾기: Telegram에서 `@BotFather` 검색
2. `/newbot` 명령어 전송
3. 봇 이름 입력 (예: `Bitcoin News Bot`)
4. 봇 사용자 이름 입력 (예: `bitcoin_news_my_bot`)
5. 받은 토큰을 `.env` 파일에 저장

**Chat ID 획득 방법:**
1. 텔레그램에서 봇에게 메시지 전송
2. 브라우저에서 `https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getUpdates` 접속
3. 응답에서 `chat.id` 값 찾기

---

## 데이터베이스 설정

### 방법 1: 로컬 PostgreSQL 사용

#### 1. PostgreSQL 설치

**macOS (Homebrew):**
```bash
brew install postgresql@16
brew services start postgresql@16
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
[PostgreSQL 공식 웹사이트](https://www.postgresql.org/download/windows/)에서 설치 파일 다운로드

#### 2. 데이터베이스 생성

```bash
# PostgreSQL 대화형 쉘 접속
psql -U postgres

# 데이터베이스 생성
CREATE DATABASE bitcoin_news;

# 사용자 생성 (선택)
CREATE USER bitcoin_user WITH PASSWORD 'your_secure_password';

# 권한 부여
GRANT ALL PRIVILEGES ON DATABASE bitcoin_news TO bitcoin_user;

# 종료
\q
```

#### 3. DATABASE_URL 설정

```
# 형식
postgresql://[username]:[password]@[host]:[port]/[database]

# 예시
postgresql://bitcoin_user:your_secure_password@localhost:5432/bitcoin_news
```

### 방법 2: Docker 사용 (권장)

#### 1. docker-compose.yml 생성

프로젝트 루트 디렉토리에 `docker-compose.yml` 생성:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: bitcoin-news-db
    restart: always
    environment:
      POSTGRES_USER: bitcoin_user
      POSTGRES_PASSWORD: bitcoin_password
      POSTGRES_DB: bitcoin_news
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

#### 2. 컨테이너 실행

```bash
# 컨테이너 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f postgres

# 컨테이너 중지
docker-compose down
```

#### 3. DATABASE_URL (Docker)

```
postgresql://bitcoin_user:bitcoin_password@localhost:5432/bitcoin_news
```

---

## 프로젝트 실행

### 1. 의존성 설치

```bash
# 백엔드 의존성 설치
cd backend
npm install

# 프론트엔드 의존성 설치
cd ../frontend
npm install
```

### 2. 데이터베이스 마이그레이션

```bash
cd backend

# 마이그레이션 실행 (Drizzle ORM)
npm run db:push

# 또는 마이그레이션 생성 후 실행
npm run db:generate
npm run db:migrate
```

### 3. 개발 서버 시작

**터미널 1 - 백엔드:**
```bash
cd backend
npm run dev
```

**터미널 2 - 프론트엔드:**
```bash
cd frontend
npm run dev
```

### 4. 애플리케이션 접속

- **프론트엔드**: http://localhost:3000
- **백엔드 API**: http://localhost:3001
- **API 문서**: http://localhost:3001/docs (Swagger)

---

## 개발자 모드

### 핫 리로드

백엔드와 프론트엔드 모두 파일 변경 시 자동으로 재시작됩니다.

### LSP 설정

프로젝트는 TypeScript를 사용하며 LSP(Language Server Protocol)가 자동으로 설정됩니다.

### 테스트 실행

```bash
# 백엔드 테스트
cd backend
npm test

# 프론트엔드 테스트
cd frontend
npm test
```

### 코드 포맷팅

```bash
# 백엔드
cd backend
npm run lint
npm run format

# 프론트엔드
cd frontend
npm run lint
```

---

## 트러블슈팅

### 데이터베이스 연결 실패

**증상**: `Connection refused` 또는 `password authentication failed`

**해결 방법:**
1. PostgreSQL이 실행 중인지 확인: `brew services list` (macOS) 또는 `systemctl status postgresql` (Linux)
2. DATABASE_URL의 사용자명과 비밀번호 확인
3. PostgreSQL 포트(5432)가 다른 서비스에서 사용 중인지 확인

### 포트 충돌

**증상**: `EADDRINUSE: address already in use :::3001`

**해결 방법:**
```bash
# 포트 사용 프로세스 찾기 (macOS/Linux)
lsof -i :3001

# Windows
netstat -ano | findstr :3001

# 프로세스 종료 후 재시작
kill -9 [PID]
```

### API 키 인증 실패

**증상**: `401 Unauthorized` 또는 `Invalid API key`

**해결 방법:**
1. `.env` 파일이 올바른 위치에 있는지 확인
2. API 키 값에 공백이 없는지 확인
3. API 키가 유효한지 확인 (만료 또는 취소 여부)
4. `.env` 파일 변경 후 서버 재시작

### 모듈 찾기 오류

**증상**: `Cannot find module` 또는 `Module not found`

**해결 방법:**
```bash
# node_modules 삭제 후 재설치
rm -rf node_modules package-lock.json
npm install
```

### TypeScript 오류

**증상**: VS Code에서 빨간 밑줄 표시

**해결 방법:**
1. TypeScript 서버 재시작: Command Palette -> `TypeScript: Restart TS Server`
2. `npm install -D typescript @types/node` 실행
3. `tsconfig.json` 설정 확인

### 마이그레이션 오류

**증상**: 마이그레이션 실행 시 `Table already exists` 또는 `Relation does not exist`

**해결 방법:**
```bash
# 데이터베이스 스키마 초기화 (개발 환경만)
cd backend
npm run db:drop    # 데이터베이스 삭제
npm run db:push    # 스키마 재생성
```

---

## 추가 리소스

- [프로젝트 README](./README.md)
- [API 문서](./docs/api.md)
- [기여 가이드](./CONTRIBUTING.md)
- [라이선스](./LICENSE)

---

## 지원

문제가 발생하면 다음 방법으로 지원을 받을 수 있습니다:

1. 이 가이드의 트러블슈팅 섹션 확인
2. GitHub Issues: [이슈 등록](https://github.com/your-repo/issues)
3. 커뮤니티 포럼: [Discord/Slack] (링크 예정)

---

버전: 1.0.0
최종 업데이트: 2026-02-01
