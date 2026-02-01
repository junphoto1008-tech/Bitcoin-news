# 비트코인 뉴스 플랫폼 (Bitcoin News Platform)

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![TypeScript](https://img.shields.io/badge/typescript-5.7-blue)

비트코인 및 암호화폐 뉴스를 수집, 정리, AI 요약하여 제공하는 플랫폼입니다. 실시간 뉴스 수집, AI 기반 자동 요약, 텔레그램 봇 연동, 블로그 생성 등의 기능을 제공합니다.

## 주요 기능 (Features)

### 현재 기능
- [x] RSS 기반 비트코인 뉴스 수집
- [x] AI 기반 뉴스 요약 (OpenAI, Anthropic)
- [x] Next.js 15 웹 프론트엔드
- [x] Hono 백엔드 API 서버
- [x] PostgreSQL + Drizzle ORM
- [x] 실시간 뉴스 카드 표시
- [x] 카테고리 필터링

### 계획된 기능
- [ ] 코인마켓캡 API 연동
- [ ] 코인페이스 API 연동
- [ ] 텔레그램 봇 자동 알림
- [ ] 블로그 포스트 자동 생성
- [ ] 볼륨 모니터링
- [ ] 이메일 뉴스레터
- [ ] 광고 (AdSense) 연동

## 기술 스택 (Tech Stack)

### 프론트엔드 (Frontend)
- **Framework**: Next.js 15 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI, Lucide Icons
- **Markdown**: MDX

### 백엔드 (Backend)
- **Framework**: Hono
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Validation**: Zod
- **HTTP Client**: node-fetch

### AI Integration
- **OpenAI API**
- **Anthropic Claude API**

## 프로젝트 구조 (Project Structure)

```
bitcoin-news/
├── backend/                  # Hono 백엔드 서버
│   ├── src/
│   │   ├── index.ts         # 서버 진입점
│   │   ├── db/              # Drizzle ORM 설정
│   │   ├── routes/          # API 라우트
│   │   ├── services/        # 비즈니스 로직
│   │   └── types/           # 타입 정의
│   ├── tests/               # 테스트 파일
│   ├── drizzle.config.ts    # Drizzle 설정
│   └── package.json
├── frontend/                # Next.js 15 프론트엔드
│   ├── app/                 # App Router 페이지
│   ├── components/          # React 컴포넌트
│   ├── lib/                 # 유틸리티 함수
│   ├── public/              # 정적 파일
│   └── package.json
└── README.md
```

## 설치 방법 (Installation)

### 사전 요구사항 (Prerequisites)

- Node.js 20+ 설치
- PostgreSQL 14+ 설치
- Docker (선택사항)
- API Keys (OpenAI, Anthropic)

### 1. 리포지토리 클론 (Clone Repository)

```bash
git clone <repository-url>
cd bitcoin-news
```

### 2. 데이터베이스 설정 (Database Setup)

PostgreSQL 데이터베이스를 생성하고 환경 변수를 설정하세요.

```bash
# PostgreSQL 데이터베이스 생성
createdb bitcoin_news

# 또는 Docker를 사용하는 경우
docker run -d --name postgres \
  -e POSTGRES_USER=user \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=bitcoin_news \
  -p 5432:5432 postgres:16
```

### 3. 백엔드 설정 (Backend Setup)

```bash
cd backend

# 의존성 설치
npm install

# Drizzle 마이그레이션 생성
npm run db:generate

# Drizzle 마이그레이션 실행
npm run db:migrate

# Drizzle Studio 실행 (데이터베이스 관리 UI)
npm run db:studio
```

### 4. 환경 변수 설정 (Environment Variables)

`backend/.env` 파일을 생성하고 다음 내용을 추가하세요:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/bitcoin_news

# API Keys
OPENAI_API_KEY=sk-your-openai-api-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-api-key

# Server
PORT=3001
NODE_ENV=development
```

### 5. 프론트엔드 설정 (Frontend Setup)

```bash
cd frontend

# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env.local

# Vercel 배포용 (선택사항)
# npx vercel link
```

## 실행 방법 (Running the Project)

### 개발 모드 실행 (Development Mode)

```bash
# 터미널 1: 백엔드 서버 실행
cd backend
npm run dev
# 서버가 http://localhost:3001 에서 실행됩니다

# 터미널 2: 프론트엔드 서버 실행
cd frontend
npm run dev
# 브라우저에서 http://localhost:3000 접속
```

### 빌드 및 배포 (Build & Deploy)

```bash
# 백엔드 빌드
cd backend
npm run build

# 프론트엔드 빌드
cd frontend
npm run build

# 프론트엔드 배포
npm run start
```

## API 엔드포인트 (API Endpoints)

### 뉴스 목록 조회 (Get News List)
```http
GET /api/news
```

### 뉴스 상세 조회 (Get News Detail)
```http
GET /api/news/:id
```

### AI 요약 생성 (Generate AI Summary)
```http
POST /api/news/:id/summary
```

### 인기 뉴스 목록 (Get Popular News)
```http
GET /api/news/popular
```

## 기여 가이드 (Contributing)

1. 이슈 (Issue) 생성 전 기존 이슈 확인
2. 기능 추가 시 PR 생성
3. 코드 컨벤션 준수 (TypeScript, ESLint)
4. 테스트 작성 (요구 시)

## 라이선스 (License)

MIT License - 상세 내용은 LICENSE 파일 참조

## 문의 및 피드백 (Contact)

- 이슈 Tracker: [GitHub Issues](https://github.com/your-repo/issues)
- 문서: [Wiki](https://github.com/your-repo/wiki)

## 프로젝트 현황 (Project Status)

현재 Phase 1이 진행 중입니다. 주요 마일스톤은 다음과 같습니다:

- [x] Phase 1: 초기 설정 및 기본 기능 구현
- [ ] Phase 2: API 연동 및 봇 통합
- [ ] Phase 3: 고급 기능 및 배포
