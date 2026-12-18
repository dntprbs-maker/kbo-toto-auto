안티그래비티로 만드는 토토 투자 예측 시스템 웹앱 

자동예측 시스템 각각의 ai로부터 예측을 받아오는방법을 구축 

내가 토토 배팅한것을 받아서 저장하는 방법

결과를 가지고 내가 보고싶은대로 필터를 적용해 보고 가장좋은 배팅방법을 찾는것이 목표



## 작업 관리

할 일은 `TODO.md` 하나로만 관리합니다. 예전 `작업해야할_항목.md`는 통합돼 제거됐습니다.
관리 규칙(전 저장소 공통 v2)은 `CLAUDE.md` / `AGENTS.md`에 있습니다 — **완료 항목은 지우지 말고**
`✅ 완료 로그` 섹션으로 옮기세요.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


웹 변경은 GitHub Actions의 Web publish가 확인합니다. 운영 배포는 web-production 브랜치만 사용하며 데이터·문서 단독 변경은 전송하지 않습니다.

## 2026-12-18 화면과 데이터 분리

- 운영 화면은 site/ 아래의 index.html, statiz.html, odds.html 및 live.js를 수정합니다. 웹 배포 브랜치는 web-production입니다.
- 루트의 세 HTML은 기존 n8n 읽기·쓰기 형식을 유지하는 자료 전용 입력입니다. DATA와 STATIC_DAYS 배열은 JSON 형식으로 보존하세요. scores.json과 standings/mykbostats_YYYY-MM-DD.json도 입력입니다.
- main에 입력이 갱신되면 Publish KBO data가 검증 후 live-data 브랜치에 발행합니다. live-data를 직접 수정하지 마세요. 원본 수집과 예측 계산은 기존 자동화의 별도 단계입니다.
- 화면은 60초마다, 탭 복귀와 네트워크 재연결 때 버전을 확인합니다. 마지막 정상 자료와 배포 당시 사본을 보관합니다. 편집 중이거나 화면에서 수동 저장한 경우 새로고침 전까지 덮어쓰지 않습니다.
- 빌드 확인 명령은 node scripts/web-data.mjs --build 입니다. 발행 실패 시 Actions 실행 내역과 입력 형식을 확인한 뒤 main에서 Publish KBO data를 다시 실행합니다.
