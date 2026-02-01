# GitHub 저장소 생성 및 푸시 가이드

## 1단계: GitHub에서 새 저장소 생성

1. **GitHub 웹사이트 접속**
   - https://github.com 접속
   - 로그인

2. **새 저장소 생성**
   - 우측 상단 `+` 버튼 클릭
   - `New repository` 선택
   - 저장소 이름 입력: `Bitcoin-news` (또는 원하는 이름)
   - 설명 입력: `비트코인 뉴스 플랫폼`
   - **Public** 또는 **Private** 선택
   - `README`, `.gitignore`, `license` 체크 해제 (이미 있으므로)
   - `Create repository` 버튼 클릭

3. **저장소 URL 확인**
   - 생성 후 화면에서 HTTPS URL 복사
   - 예: `https://github.com/사용자명/Bitcoin-news.git`

---

## 2단계: 프로젝트 코드 푸시

터미널에서 다음 명령어를 순서대로 실행하세요:

```bash
# 1. 프로젝트 디렉토리로 이동
cd /Users/hjc/my-project/Bitcoin-news

# 2. 모든 파일 스테이징
git add .

# 3. 커밋 메시지 작성
git commit -m "feat: 비트코인 뉴스 플랫폼 완성

- UI/UX 디자인 (Pencil MCP)
- 프론트엔드 구현 (Next.js 15)
- 백엔드 API 구현 (Hono)
- 데이터베이스 설정 (Drizzle ORM)
- 배포 설정 (Vercel, Railway)
"

# 4. 원격 저장소 연결 (아래 URL을 본인의 저장소 URL로 변경)
git remote add origin https://github.com/사용자명/Bitcoin-news.git

# 5. 코드 푸시
git push -u origin main
```

---

## 3단계: 완료 후 다음 안내

푸시가 완료되면:

1. **프론트엔드 배포**: Vercel에서 GitHub 저장소 연동
2. **백엔드 배포**: Railway에서 GitHub 저장소 연동

푸시 완료 후 "완료했어요"라고 말씀해주세요!
