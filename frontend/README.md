# Crypto News Hub - Frontend

비트코인 및 암호화폐 뉴스를 위한 Next.js 16 기반 프론트엔드 애플리케이션입니다.

## 기술 스택

- **프레임워크**: Next.js 16 (App Router)
- **언어**: TypeScript 5.7
- **스타일링**: Tailwind CSS 3.4
- **UI 컴포넌트**: shadcn/ui (Radix UI Primitives)
- **상태 관리**: React Server Components + Client Components
- **테마**: next-themes (다크 모드 지원)
- **마크다운**: MDX (@mdx-js/react, rehype-highlight)

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 다음 내용을 추가합니다:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## 프로젝트 구조

```
frontend/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # 루트 레이아웃
│   ├── page.tsx           # 홈 페이지 (뉴스 목록)
│   ├── globals.css        # 전역 스타일
│   ├── news/
│   │   └── [id]/page.tsx  # 뉴스 상세 페이지
│   ├── categories/        # 카테고리 페이지
│   └── summary/           # 뉴스 요약 페이지
├── components/            # React 컴포넌트
│   ├── ui/               # shadcn/ui 기본 컴포넌트
│   ├── news-card.tsx     # 뉴스 카드
│   ├── news-list.tsx     # 뉴스 목록
│   ├── search-bar.tsx    # 검색 바
│   └── theme-toggle.tsx  # 테마 전환
├── lib/                   # 유틸리티 및 API
│   ├── utils.ts          # 유틸리티 함수
│   ├── types.ts          # TypeScript 타입
│   └── api.ts            # API 호출 함수
└── public/               # 정적 파일
```

## 주요 기능

### 1. 뉴스 목록
- 페이지네이션 지원
- 카테고리 필터링
- 코인별 필터링
- 검색 기능

### 2. 뉴스 상세
- AI 생성 요약
- 시장 영향 분석
- 관련 코인 태그
- 원문 링크

### 3. 카테고리
- 7개 카테고리 (시장, 거래소, 규제, DeFi, NFT, 기술, 보안)
- 아이콘 및 설명

### 4. 요약
- 일일/주간 뉴스 요약
- 시장 영향 통계
- 상위 언급 코인

### 5. UI/UX
- 반응형 디자인
- 다크 모드 지원
- 로딩 스켈레톤
- 에러 처리

## API 연동

백엔드 API와 통신하기 위해 다음 엔드포인트를 사용합니다:

- `GET /api/news` - 뉴스 목록 (페이지네이션, 필터링)
- `GET /api/news/:id` - 뉴스 상세
- `GET /api/news/summary` - 뉴스 요약

## 빌드

```bash
npm run build
```

## 배포

### Vercel (권장)

```bash
npm install -g vercel
vercel
```

### 다른 플랫폼

1. `npm run build`로 빌드
2. `.next/` 디렉토리를 배포
3. Node.js 서버 또는 정적 호스팅 사용

## 환경 변수

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `NEXT_PUBLIC_API_URL` | 백엔드 API URL | `http://localhost:3001` |
| `NEXT_PUBLIC_BASE_URL` | 프론트엔드 기본 URL | `http://localhost:3000` |

## 성능 최적화

- React Server Components 사용
- 동적 import 지연 로딩
- 이미지 최적화 (Next.js Image)
- 코드 분할
- ISR/SSR 활용

## 접근성

- WCAG 2.1 AA 준수
- 키보드 내비게이션
- ARIA 속성
- 화면 리더 지원

## SEO

- 동적 메타데이터
- Open Graph 태그
- Twitter Cards
- Sitemap 자동 생성
- robots.txt

## 라이선스

MIT
