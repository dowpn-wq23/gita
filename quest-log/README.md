# 퀘스트 로그

할일을 완료하면 경험치를 얻어 도트 캐릭터가 성장하는 RPG풍 체크리스트 웹앱(PWA 예정).

- 설계·결정 사항: [DESIGN.md](./DESIGN.md)
- 에셋 목록·Higgsfield 프롬프트: [ASSETS_TODO.md](./ASSETS_TODO.md)
- 밸런스 수치: [`src/config/balance.ts`](./src/config/balance.ts)

## 로컬 실행

Node.js 20 이상이 필요하다.

```bash
cd quest-log
npm install
npm run dev
```
터미널에 나온 주소(기본 http://localhost:5173)를 연다. 휴대폰으로 확인하려면 `npm run dev -- --host`로 실행하고, 같은 와이파이에서 `http://<PC IP>:5173`으로 접속한다.

## 명령어

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm test` | 게임 로직 단위 테스트 (vitest) |
| `npm run build` | 타입 검사 + 프로덕션 빌드 (`dist/`) |
| `npm run preview` | 빌드 결과 미리보기 |

## 데이터

- 브라우저 IndexedDB에 저장된다. 서버는 없다.
- **설정 → 백업 → 내보내기**로 JSON 파일을 받아 두고, 다른 기기나 브라우저에서 **가져오기**로 복원한다.

## 에셋 교체

`public/assets/manifest.json`에 `"에셋ID": "상대경로.png"`를 추가하고 파일을 `public/assets/` 아래에 두면 된다. 등록되지 않았거나 로드에 실패한 에셋은 코드로 그린 플레이스홀더가 대신 쓰인다.

## 배포 (GitHub Pages)

Phase 5에서 GitHub Actions 워크플로를 추가할 예정이다. `vite.config.ts`의 `base: './'` 덕분에 `https://<user>.github.io/<repo>/` 같은 하위 경로에서도 동작한다.

## 라이선스

- 폰트: [Galmuri](https://github.com/quiple/galmuri) © Lee Minseo, SIL Open Font License 1.1 (`public/fonts/Galmuri-LICENSE.txt`)
