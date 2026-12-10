# 새 체크아웃에서 `bun run typecheck`가 `LayoutProps`를 찾지 못해 실패한다

**Symptom**: `bun install` 직후 `next dev`나 `next build`를 한 번도 돌리지 않은 체크아웃에서 `bun run typecheck`가 `app/layout.tsx(23,50): error TS2304: Cannot find name 'LayoutProps'.`로 실패한다.

**Observed evidence**: 2026-12-10, worktree `solo-match-vs-engine-c7ab77`(main `61ef880`에서 분기, `.next/` 없음)에서 `bun run typecheck`를 실행했을 때 위 오류가 났다. `bunx next typegen`을 한 번 실행한 뒤에는 같은 명령이 통과했다.

**Suspected cause**: `LayoutProps`는 Next.js가 `.next/types/`에 생성하는 전역 타입인데, `typecheck` 스크립트가 `tsc --noEmit`만 실행해 생성 단계를 거치지 않는다(추정).

**What was tried**: `bunx next typegen`을 수동으로 한 번 실행해 이번 작업의 타입 검사를 통과시켰다. 스크립트 자체는 바꾸지 않았으므로 새 체크아웃이나 CI에서는 같은 실패가 다시 난다.

**Proposed next step**: `package.json`의 `typecheck`를 `next typegen && tsc --noEmit`으로 바꾸고, `.next`를 지운 상태에서 `bun run typecheck`가 통과하는지 확인한다.
