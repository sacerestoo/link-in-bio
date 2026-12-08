# Bento 편집 영역 아키텍처

상태: link preview image 계약·자산 추적·편집/렌더링 단계 완료, 후속 구현 진행 중

링크 preview image의 `image_url` 계약, `bento_media_assets` 추적, owner 편집
UI와 R2 최적화 렌더링이 구현됐다. 현재 책임 경계와 상태 전이는 `2026-12-03`
결정으로 아래에 적는다.

참고 기준: `grabbin_old` 체크아웃의 `main` (`f9e08f5b`). 기존 UI와 상호작용은
참고하되, 현재 Foundly의 feature/domain 경계에 맞춰 새로 구성한다.

## 결정

**→ 편집 캔버스:** `react-grid-layout` v2가 편집 중 드래그와 임시 배치를
담당한다. 저장 모델의 `layouts.wide`와 `layouts.compact`가 기준 상태이며, RGL
레이아웃은 매 렌더에서 이 값으로 만든다.

**→ 공개 렌더링:** 공개 프로필은 같은 저장 좌표와 아이템 콘텐츠를 CSS Grid로
서버 렌더링한다. RGL은 편집 UI에서만 로드해 공개 페이지의 HTML과 편집 이벤트를
분리한다.

**→ provider 경계:** `packages/contracts`는 provider URL 규칙, resolver, R2 icon
URL 생성과 Scrapper 요청/응답 형식 및 provider별 `provider_data` 필드 계약을
소유한다. 각 provider의 URL 규칙과 TypeBox schema는
`packages/contracts/src/providers/<provider>.ts`에 함께 둔다.
`packages/contracts/src/providers/index.ts`가 정의 목록과 `ProviderId`를
관리한다. 공개 `provider-data` 경로는 이 정의에서 schema를 조립한다. TypeScript
타입과 런타임 검사는 schema에서 유도한다. Python TypedDict와 JSON Schema는
`bun run sync:provider-data-contract`로 생성한다. Scrapper response는 item
`data.metadata`의 초기값이며, 사용자의 아이템 변경은 같은 `data` 컬럼을 일반
autosave 경로로 갱신한다. 링크 이미지는 `metadata.image_url` 하나로 표현한다.
스크랩 URL, 업로드한 R2 object key, 제거 상태 `null`을 쓰며 별도 이미지 키
필드는 두지 않는다. 현재는 모든 링크를 generic UI로 표시한다. Premium UI가
추가되더라도 Bento link feature의 표시만 확장하고, 저장 계약이나 Scrapper 응답에
presentation을 넣지 않는다. 현재 범위에는 이벤트 분석, 전용 provider widget, URL
편집 popover가 포함되지 않는다.

**→ 아이템 표현:** 아홉 가지 `type`은 exhaustive switch로 콘텐츠와 옵션 UI를
연결한다. 별도 provider 선택 지점은 링크 타입 안에 두고, 미지원 provider에는
일반 링크 렌더러를 제공한다.

**→ 저장 소유자:** `usePageAutosave`는 page/Bento 드래프트, 저장 기준선과
debounce를 소유한다. 파일 선택·임시 미리보기·R2 업로드 완료 대기는 미디어 입력
hook이 소유하며, 업로드가 확인된 뒤 안정된 object key를 Bento 명령으로 전달한다.
Bento UI는 저장 API를 직접 호출하지 않는다.

**→ 방문자 번들:** owner 편집기와 RGL은 owner 전용 lazy chunk에 둔다. 방문자는
공개 grid와 콘텐츠 렌더러만 받으며, 편집 코드/CSS는 다운로드하지 않는다.

## 책임과 모듈 경계

| 위치                           | 소유 책임                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `packages/contracts`           | provider URL 규칙/resolver, icon URL, nullable Scrapper 계약과 `provider_data` schema |
| `packages/domain`              | Bento/page schema, `image_url` 계약, layout 규칙, 저장 검증과 object-key 추출         |
| `apps/web/src/features/bento`  | generic renderer, link 이미지 편집·업로드 hook, 임시 preview와 Bento 명령/리듀서      |
| `apps/web/src/features/page`   | `usePageAutosave`, page/Bento draft, 저장 기준선과 debounce                           |
| `apps/server/src/http`         | page 권한, 업로드 예약·확인, link key/object 검증과 page 저장 경계                    |
| `packages/db/src/repositories` | Bento data와 R2 자산 참조 상태의 transaction                                          |
| `apps/cron`                    | pending 업로드 만료와 `pending_delete` object의 물리 삭제                             |
| `apps/scrapper`                | 찾지 못한 공통/provider scalar metadata를 `null`로 정규화                             |

**→ 링크 이미지 협력:** Scrapper가 찾은 원격 URL은 R2 asset이 아니므로
`bento_media_assets` 행을 만들지 않는다. 파일 선택 후 Web 업로드 hook은 예약·R2
PUT· 서버 확인을 수행하고, 성공한 뒤에만 `data.metadata.image_url`에 object
key를 전달한다. Server는 사용자 page, key 소유권과 실제 업로드 object를
확인한다. Bento domain은 이전·이후 아이템에서 R2 key 참조를 계산하고 DB
repository는 item data와 자산 상태를 같은 transaction으로 갱신한다. Cron만 R2
object를 물리 삭제한다.

**→ 이미지 상태 전이:** 원격 URL과 `null`은 자산 상태를 바꾸지 않는다. 새 R2
key는 `pending → attached`, 교체·삭제로 더는 참조되지 않는 key는
`attached → pending_delete` 로 바꾼다. 삭제 동작은 `image_url: null`을 저장하고
화면에서 바로 숨기지만, 실제 R2 삭제는 주간 Cron에 맡긴다.

**→ 실패 책임:** 예약·R2 PUT·HEAD 확인 실패는 Web 업로드 hook이 알리고 기존
`image_url`을 유지한다. 업로드 후 page 저장 실패 시 item data와 자산 상태는 같은
DB transaction에서 rollback되며 새 `pending` object는 만료 정리된다. Cron의 R2
DELETE 실패는 자산 행을 남겨 재시도한다. 저장 응답 유실처럼 commit 여부가
불분명하면 Web은 R2를 보상 삭제하지 않고 page를 다시 읽어 draft와 맞춘다.

**→ 현재 구현 상태:** domain은 link metadata의 `image_url`에서 R2 key를
추출하고, DB repository는 media와 같은 `bento_media_assets` 참조 상태를
transaction 안에서 갱신한다. Server는 저장 전에 page 소유 key와 실제 업로드
object를 확인한다. Owner UI는 업로드 확인 전에는 기존 `image_url`을 유지하고,
성공한 key만 draft에 반영한다. 삭제는 `null`을 draft에 반영해 기존 자산을
`pending_delete`로 보낸다. Generic renderer는 스크랩 URL을 그대로 표시하고, R2
key는 Cloudflare Images 최적화 URL로 표시하며 실패하면 원본 URL로 fallback한다.
편집 컨트롤은 Scrapper metadata가 유효한 링크에서 제공한다.

**→ 앱 조립:** 현재 `ProfileNameBioEditor`가 `usePageAutosave`를 직접 호출한다.
Bento와 이름/소개 편집이 같은 드래프트를 쓰도록 autosave 호출을
`apps/web/src/lib/page-owner-editor.tsx`로 올린다. `$handle` route는 서버에서
받은 `page.isOwner`일 때만 이 composition을 lazy import하고, 이 모듈이 page UI와
Bento feature를 함께 연결한다. 두 feature는 서로 import하지 않는다.

**→ 공통 프레임:** 아이템 프레임은 크기, 포커스/선택, 공통 드래그 핸들, 삭제와
옵션 열기만 담당한다. 배경·색·텍스트 배치 같은 아이템별 시각 규칙은 각 아이템
렌더러에 둔다. provider별 조건을 공통 프레임으로 올리지 않는다.

**→ 타입 UI:** `BentoItemContent`와 `BentoItemOptions`는 각각 `item.type`을
exhaustively 분기한다. `items/<type>/` 모듈은 해당 타입의 렌더링과 옵션
컴포넌트를 소유하며, 편집 상태를 직접 저장하지 않고 typed callback으로 명령을
보낸다.

**→ 제안 파일:** `ui/bento-editor.tsx`는 편집 선택 상태를 소유하고,
`ui/bento-grid.tsx`는 RGL 연결을 맡는다. `ui/bento-grid-view.tsx`는 SSR 정적
표현, `ui/bento-item-content.tsx`와 `ui/bento-item-options.tsx`는 두 exhaustive
switch를 제공한다. `ui/bento-item-view-frame.tsx`와
`ui/bento-item-editor-frame.tsx`는 public/editor 상호작용을 분리한다. RGL
변환/재배치는 `features/bento/layout.ts`, 실제 React provider renderer는
`features/bento/items/link/providers/`에 둔다. Renderer는 catalog의 key만 받아
컴포넌트에 연결하고 provider 규칙과 option 목록을 복제하지 않는다.

**→ 두 렌더 경로:** `BentoItemContent`는 public과 owner가 공유하는 표시 전용
모듈이다. public renderer는 editor controls, crop UI, upload API, RGL을
import하지 않는다. Owner editor가 같은 콘텐츠 renderer에 편집 frame과 options
surface를 조합한다.

## 모델과 명령

**→ 한 모델:** `type`은 아이템 종류, `data`는 콘텐츠와 기능 설정, `style`은 시각
설정, `layouts`는 `wide`/`compact`별 좌표와 preset으로 고정한다. 별도의 무제한
`options` JSON을 추가하지 않는다. 사용자 선택값은 타입별 `data`나 `style`에만
둔다.

**→ 타입 검증:** 현재 `packages/domain/src/bento.ts`의 `data`와 `style`은 임의
JSON object다. UI를 만들기 전에 이 계약을 `type`으로 구분되는 item union으로
좁혀 타입별 필드와 허용 enum을 검증한다. 저장된 JSON에 새 필드 기본값을 적용하는
읽기 호환 경로를 정하기 전에 기존 데이터를 조사한다.

**→ 허용 옵션:** `getAllowedSizePresets(type)`은 preset 선택의 단일 규칙이다.
타입별 옵션 UI는 그 결과와 domain schema가 허용하는 값만 노출한다. Scrapper의
`provider_data`는 provider/target별로 실제 추출한 데이터이며, 사용자가 선택하는
옵션 목록이 아니다. provider 전용 편집 옵션이 생기면 실제 요구에 맞는 타입과
저장 검증을 추가한다. URL에서 provider/target을 찾는 일은 `packages/contracts`의
provider URL 계약이 맡고, 파생된 provider ID나 Scrapper 데이터는 별도 catalog에
복제하지 않는다.

**→ 타입별 저장 계약:** `BentoItem`은 9개 타입의 strict discriminated union이다.
`text`는 `text`와 선택적 HTTPS `url`, `media`는 업로드 `objectKey`, 검증된
`mimeType`, 선택적 `caption`/`url`, `map`은 위경도와 선택적 `zoom`/`caption`,
`section`은 `title`을 저장한다. `calendly`는 `eventTypeUri`와 `schedulingUrl`을
저장한다. `link`, `rss`, `spotify`, `tweet`은 HTTPS `url`과 선택적 Scrapper
`metadata` 객체를 저장한다. `metadata`는 별도 immutable snapshot이 아니라 Bento
item data의 일부다. 이미지 편집은 그 안의 `image_url`을 원격 URL, R2 key 또는
`null`로 갱신한다. Server는 nullable Scrapper response 계약으로 저장 요청을
검증한다.

**→ 코드 모듈 기준:** `bento.ts`는 아이템 집합과 저장 정책을 맡고,
`bento-item.ts`는 아이템 union을 조합한다. 공통 id/layout/URL 검증은
`bento-item-base.ts`에 두며, 텍스트·미디어·맵·섹션은 각 타입 모듈에서 data와
허용 style을 정의한다. 업로드 계약과 media 아이템 계약은 `bento-media.ts`가 함께
소유한다. `link`, `rss`, `spotify`, `tweet`은 저장 shape이 모두 URL과 metadata라
`bento-link.ts`에서 관리한다. `calendly`는 event type 필드가 달라
`bento-calendly.ts`로 분리한다. 새 provider 모듈은 provider 이름만으로 만들지
않고, 저장 필드·검증·사용자 선택 설정이 공통 링크 계약과 달라질 때 추가한다.

**→ 시각 설정:** `text`만 `textAlign`, `verticalAlign`, `backgroundColor`를
저장한다. `media.style`에는 `cover`/`contain` fit과 `wide`/`compact`별 crop을
둔다. 다른 타입의 style은 실제 편집 옵션이 정해질 때 타입별로 추가한다. Map
zoom은 이전 편집기와 같은 `data.zoom`에 두며 0–22 범위로 제한한다. 선택 설정은
schema에서 기본값으로 바꾸지 않는다. 렌더러가 생략된 값의 표시 기본값을 정한다.

**→ 레이아웃 규칙:** `section`은 `fullBanner`, `media`/`map`은
`squareSmall`/`landscape`/`portrait`/`squareLarge`, `tweet`은 `portrait`/
`squareLarge`, 나머지 5개 타입은 `squareSmall`/`halfBanner`/`landscape`/
`portrait`/`squareLarge`를 허용한다. Wide 4열과 compact 2열은 각각 독립
검증하며, 좌표는 음이 아닌 정수이고 preset 크기가 열 경계 안에 들어오며 같은
모드의 아이템끼리 겹치지 않아야 한다.

**→ 저장 호환성:** `grabbin_old`의 실제 아이템 필드와 style 이름을 참고해 새
계약으로 다시 구성했다. provider presentation 복사본은 저장하지 않고 새 Scrapper
metadata를 사용한다. 개발 DB와 Neon production branch 모두 `bento_items`가 비어
있어 정규화할 저장 JSON은 없었고, schema는 누락 값을 묵시적으로 채우지 않는다.

**→ 링크 처리:**
`url → provider/target → provider renderer + preset + item data/style` 순서로
표시 모델을 계산한다. provider/target 판별은 `packages/contracts`의 resolver를
사용한다. 링크 renderer는 Scrapper 응답 전체를 받는다. 현재 generic renderer는
`provider`, `title`, `image_url`, `favicon_url` 등 공통 metadata로 카드를
표시한다. `image_url`이 비면 `<img>`와 같은 className의 `bg-secondary` div를
표시하고 `provider_data`는 직접 렌더링하지 않는다. 응답의 `provider_data`는
그대로 보존하고, provider별 필드 타입과 검증은 `packages/contracts`의 공통
계약을 사용한다. 실제 React renderer와 옵션 패널은
`features/bento/items/link/`에 둔다. 인식되지 않은 provider는 일반 카드와 R2
아이콘 → Scrapper favicon → 링크 아이콘 fallback을 사용한다. 사용자 선택값은
타입 schema가 허용하는 `data`/`style` 필드에 저장한다.

**→ package 경계:** `packages/contracts`에 URL target data와 resolver 알고리즘,
R2 icon URL helper, Scrapper request/response와 provider별 `provider_data`
계약을 함께 둔다. `packages/domain`은 Bento/page 규칙만 소유한다. Server는
resolver와 Scrapper 응답 검증을, web은 icon URL helper와 타입이 있는 Scrapper
response를 사용한다.

**→ provider 정의 파일:** `src/providers/<provider>.ts`에는 해당 provider의 URL
규칙과 `provider_data` schema를 함께 둔다. `src/providers/index.ts`가 정의
목록을 관리하고 `ProviderId`를 유도한다. `src/provider-targets.ts`는 URL
resolver를 제공하고 `src/provider-data.ts`는 schema validation과 기존 공개
경로를 유지한다. R2 icon URL은 `src/provider-icon-url.ts`에서 provider ID로
만든다. 현재 모두 generic인 renderer key나 빈 capability map은 만들지 않는다.
package는 기존 `./provider-targets`, `./provider-data`, `./provider-icon-url`
경로를 export한다.

**→ domain 번들 경계:** Bento item type, layout helper와 저장 검증은
`packages/domain`에 둔다. Public renderer는 필요한 item type을 type-only로
가져오고 표시용 layout helper만 사용한다. Provider URL 규칙과 resolver는
server에서만 사용하므로 방문자 chunk에 포함되지 않는다.

**→ 낡은 preview 방지:** 링크 preview는 아이템 저장을 직접 수행하지 않는다.
preview 요청이 끝났을 때 현재 아이템의 URL이 요청 URL과 다르면 응답을 버린다.
URL 변경으로 provider가 달라지면 새 provider에서 지원하지 않는 선택값을 command
단계에서 초기화하거나 기본값으로 정규화한다.

**→ 드래그 명령:** 현재 `replace-layout`은 아이템 하나의 레이아웃만 바꾼다. RGL
compaction은 한 번의 드래그에서 여러 아이템 좌표를 바꿀 수 있으므로, `mode`와
전체 `{ id, x, y, preset }` 스냅샷을 담는 원자적 레이아웃 명령으로 바꾼다.
드래그에서 온 snapshot은 현재 preset을 그대로 싣는다. reducer는 ID 집합이
드래프트의 아이템 집합과 정확히 같은지 확인하고, 전체 결과를 검증한 뒤 한 번에
적용한다.

**→ 크기 변경:** 처음에는 RGL resize를 끄고 allowed preset 컨트롤만 제공한다.
preset 변경은 reducer가 타깃 preset과 전체 재배치 결과를 한 번에 적용한다. 최종
위치를 둘 수 없으면 변경 전체를 거부한다. 자유 resize는 크기를 아이템 타입의
정확한 preset으로 변환할 때만 별도 범위로 추가한다.

## 데이터 흐름

```mermaid
flowchart LR
  Route[Page route] -->|owner only, lazy| Owner[page-owner-editor]
  Owner --> Autosave[usePageAutosave]
  Autosave --> Draft[Page and Bento draft]
  Draft --> Editor[Bento editor]
  Editor --> Grid[RGL adapter]
  Grid -->|mode + full positions| Commands[Bento command and reducer]
  Editor -->|typed item command| Commands
  Commands -->|updated items| Autosave
  Autosave -->|page save batch| Server[Page save endpoint]
  Route --> View[Public CSS Grid]
  Draft -->|owner preview| Editor
  View --> Content[Exhaustive item renderer]
  Editor --> Content
  Content --> Link[Link provider renderer]
  MetadataRoute[Server metadata route] --> Resolver[Contracts provider URL resolver]
  Resolver --> Scrapper[Scrapper]
  Scrapper -->|metadata incl. provider_data| Link
```

**→ 단일 드래프트:** page composition은 `usePageAutosave`를 한 번 호출하고
`name`, `bio`, `bento`와 변경 콜백을 입력 컴포넌트들에 전달한다. Bento command는
`reduceBentoItems`를 거쳐 `setBento`에 도달한다. 저장 요청은 기존
`createPageSaveRequest`의 net diff를 사용한다.

**→ 외부 I/O:** RGL, item renderer, item option controls는 page 저장 API를
호출하지 않는다. 미디어 업로드와 링크 미리보기는 Bento feature의 API 경계를
사용한다. 업로드 hook은 확인된 key만 Bento draft에 전달하고, `usePageAutosave`가
변경된 item data를 기존 debounce로 저장한다.

## RGL 어댑터 규칙

**→ 활성 모드:** container 너비로 `wide` 또는 `compact`를 고르고 기존
`WIDE_LAYOUT_BASE_WIDTH_REM` 기준을 재사용한다. 두 모드는 각각 독립적으로
저장되며 한 모드를 편집할 때 다른 모드의 좌표나 preset을 재생성하지 않는다.

**→ 좌표 변환:** RGL item의 `i`에는 안정된 `BentoItem.id`를 넣는다.
`{x, y, w, h}`의 크기는 `getSizePresetDimensions(preset, mode)`에서 계산한다.
드래그 종료 시 전체 RGL layout을 현재 mode 좌표로 변환하고 preset은 원본 아이템
값을 보존한다.

**→ 적용 시점:** 드래그 중 layout은 시각적 미리보기다. 저장 가능한 명령은 drag
stop에서 한 번 보낸다. reducer의 결과가 RGL 입력 layout이 되어 다음 렌더에서
canonical state로 복귀한다. RGL에서 생성된 임의 ID, width/height, breakpoint
map은 서버에 저장하지 않는다.

**→ 충돌 처리:** compactor를 하나로 고정하고 `wide`/`compact` 각각에서 drag,
preset 변경, 추가, 삭제 결과가 결정적으로 나오게 한다. `bentoLayoutSchema`가
허용 preset, grid bounds, 중복 ID와 overlap을 검증한다. 전체 스냅샷이 invalid면
드래프트를 부분 적용하지 않고 마지막 유효 layout을 다시 표시한다.

**→ compaction:** 초기 구현은 `grabbin_old`가 사용한 `fastVerticalCompactor`를
기준으로 삼는다. compact 동작은 UI 레이아웃 정책으로 한 곳에 고정하고, 도메인
validator는 최종 위치의 허용 범위와 겹침만 판정한다.

**→ 화면 경계:** RGL은 `useContainerWidth`로 크기를 측정하는 client UI 안에
둔다. 공개 렌더링은 같은 `layouts` 좌표와 preset dimension으로 CSS Grid를 구성해
SSR을 유지한다. 방문자와 소유자는 `ProfileNameBio`를 공유하며, 편집 UI는 owner
branch에서만 렌더한다.

**→ 번들 경계:** `$handle` route는 `PageEditorSession`을 owner branch에서만
렌더한다. Session이 `usePageAutosave`를 한 번 소유하고, Context로 공유 초안을
제공한다. 방문자와 소유자는 같은 `ProfileNameBio` UI를 사용하며, 방문자는 읽기
전용 필드를 본다. `BentoEditor`도 owner branch에서만 렌더한다. Public view와
editor는 서로 import하지 않고 공용 barrel도 거치지 않는다.

**→ 번들 범위:** 당분간 `PageEditorSession`, `BentoEditor`, RGL과 그 CSS를 route
bundle에 포함한다. `PermissionGate`가 owner branch에서만 편집 UI와 자동 저장
hook을 실행한다. `BentoEditor`의 UI 상태만 owner branch에서 마운트한다. Provider
URL 규칙과 resolver는 server에서만 사용한다.

**→ 의존성:** `apps/web/package.json`에 RGL `2.3.0`을 둔다. RGL v2 API로
레이아웃 편집을 구현한다.

## 아이템 조작 UI

**→ 공통 조작:** 편집 모드에서 포인터 hover, 키보드 focus, 터치 선택으로 공통
toolbar를 연다. toolbar는 전용 drag handle, 허용 preset, `Edit options`,
`Delete`를 제공한다. input, link, button, popover 내부는 drag 시작 영역에서
제외한다.

**→ 선택 상태:** `BentoEditor`가 현재 선택한 item id와 열린 옵션 surface를
하나만 소유한다. item frame은 `isSelected`와 `onSelect`를 받고, 입력 draft나
crop pointer 같은 작은 임시 상태만 해당 control 안에 둔다.

**→ 타입 옵션:** `Edit options`는 현재 아이템 타입에 맞는 options 컴포넌트를
보여준다. 간단한 설정은 popover, crop이나 위치 검색처럼 공간이 필요한 조작은
dialog/sheet를 쓴다. 선택값은 즉시 typed command로 반영하고, 임시 입력·열림
상태·crop pointer·map interaction 상태는 컴포넌트 안에 둔다.

**→ 키보드/터치:** hover 없이도 option/delete 버튼에 도달할 수 있게 한다. RGL
드래그에 의존하지 않고 방향 이동 버튼도 같은 전체 레이아웃 명령을 호출한다. 옵션
닫기(Escape) 뒤에는 연 trigger로 포커스를 돌린다. 공개 모드에서는 링크 활성화가
정상 동작하고, 편집 모드에서는 카드 본문이 navigation을 시작하지 않는다.

**→ 소유권:** edit controls는 서버에서 확인한 `page.isOwner`일 때만 렌더한다.
Chunk 분리는 전달량 최적화이며 저장 endpoint의 소유권 검증도 계속 적용한다.

**→ 타입별 책임:** `text`는 정렬/배경, `media`는 crop/fit/link, `map`은
위치/zoom, `link`는 URL/metadata/provider 옵션을 제공한다. `section`, `rss`,
`spotify`, `calendly`, `tweet`은 각 schema와 실제 편집 요구에 맞는 설정만
표시한다. 미지원 provider와 metadata가 없는 아이템도 공통 fallback으로 표시한다.

## 구현 순서와 협업 경계

**→ 1. 데이터 조사:** domain owner가 기존 JSON 저장값을 확인하고 item union,
기본값과 optional/default 읽기 호환을 정한다. Scrapper가 반환한
`provider_data`의 전체 필드와 값을 보존하고 공통 계약으로 검증한다. Generic
renderer는 공통 metadata만 표시하며, provider 전용 편집 옵션이 필요한 경우에만
Bento 저장 계약을 추가한다.

**→ 2. Provider URL 계약:** provider URL targets와 resolver는
`packages/contracts`에 두고 Server에서 직접 사용한다. R2 아이콘 URL helper도
같은 package에서 web이 사용한다. 이 package는 Scrapper API와 provider별
`provider_data` 필드 계약도 소유한다. 각 provider의 TypeScript 정의를 URL 규칙과
TypeBox schema의 단일 원본으로 둔다. 정의 목록은
`packages/contracts/src/providers/index.ts`에서 관리하고 `ProviderId`를
유도한다. TypeScript 응답 타입/런타임 검사는 schema에서 직접 유도하고, Python
TypedDict/JSON Schema는 생성한다. Scrapper는 생성된 JSON Schema로 provider
응답을 검증한다. 현재 generic renderer는 공통 metadata를 표시하고
provider_data는 그대로 보존한다. `packages/domain`은 Bento/page 규칙만 소유하며,
빈 capability/renderer registry는 만들지 않는다. workspace dependency와
architecture registry를 갱신한다.

**→ 3. domain 계약 완료:** 9개 타입의 data/style schema, provider metadata 검증,
허용 preset과 wide/compact 레이아웃 규칙을 `packages/domain`에 연결했다. Link의
provider별 UI 선택 옵션은 아직 없고, Calendly event type은 기존 콘텐츠 필드로
유지해 domain schema에서 검증한다.

**→ 4. 표현/편집:** Bento owner가 public-only grid, 공통 frame과 exhaustive kind
renderer를 만든다. 다른 구현자는 `items/<type>/` 파일을 병렬로 추가하고, 모두
같은 `item + mode + onCommand` 계약을 따른다. 별도 owner entry에서 RGL과 각
타입의 실제 옵션 UI를 연결한다.

**→ 5. 레이아웃/조립:** grid owner가 RGL mapper, deterministic compaction,
multi-item command를 구현한다. page owner는 `usePageAutosave`를 owner
composition으로 올려 Bento 변경과 media upload promise를 전달한다. route는
page와 bento feature를 연결하고 feature 간 import는 만들지 않는다.

**→ 협업 규약:** contracts 담당자는 provider ID, URL target, resolver, Scrapper
response와 provider별 `provider_data` 계약을 한곳에서 유지한다. domain owner는
Bento item 저장 규칙을 관리한다. Generic renderer는 공통 metadata를 사용하며,
이후 provider 전용 UI가 생기면 공유 계약 타입을 사용한다. 필드 schema를
catalog나 renderer에 중복 선언하지 않는다. 타입별 구현자는 자기 `items/<type>/`
모듈만 추가하고 shared exhaustive switch와 공통 frame은 Bento owner가 통합한다.
page owner만 autosave composition을 수정하며, grid owner만 layout mapping과
compaction을 수정한다.

**→ 검증 기준:** 아홉 타입이 모두 명시적으로 렌더되고, 모르는 링크 provider는
fallback을 쓴다. Scrapper `provider_data`는 원형을 보존하며 provider별 계약으로
검증된다. Generic renderer는 공통 metadata만 표시한다. 두 레이아웃 모드의 drag와
preset 변경 후 overlap이 없고, 한 drag가 저장 드래프트에 한 번의 원자적 변화로
반영된다. 공개 페이지는 SSR 콘텐츠를 유지하며, 편집은 키보드·터치로도 열고
조작할 수 있다.

**→ 번들 기준:** 방문자는 읽기 전용 Profile 필드와 공개 Bento를 본다. 소유자만
편집 UI와 자동 저장 hook을 마운트한다. RGL과 자동 저장 코드의 visitor chunk
제외는 현재 요구사항에서 제외한다.

**→ provider URL 계약 기준:** target data, resolver, 아이콘 URL 생성과 Scrapper
provider별 field schema가 `packages/contracts`에 있다. 각 provider 정의의
TypeBox schema가 `provider_data`의 단일 원본이다.
`packages/contracts/src/providers/index.ts`가 provider 목록에서 `ProviderId`와
schema map을 조립한다. TypeScript는 schema에서 타입과 런타임 검사를 직접
유도하고, Python TypedDict와 런타임 JSON Schema는
`bun run sync:provider-data-contract`로 동기화한다. Generic renderer는 공통
metadata만 표시한다. Scrapper response field를 중복 선언하거나 현재 쓰지 않는
renderer key 및 capability map을 만들지 않는다.

## 설계 검토 기록

**→ 기준안:** 세 후보 중 controlled RGL adapter와 full-layout command를 제안한
후보 1의 구조를 채택했다. 교차 검토에서도 wide/compact 독립 유지, multi-item
atomic update, 단일 autosave owner를 가장 일관되게 다룬 안으로 평가됐다.

**→ 보강:** 후보 3에서 기존 저장 JSON 조사와 SSR 검증 경계를 가져왔다. provider
target 설정과 resolver 알고리즘을 `packages/contracts`에 두고, domain은
Bento/page 규칙만 소유한다. 각 앱이 workspace package를 직접 import할 때 해당
manifest에 dependency를 선언한다. RGL v2 공식 README와 TanStack Router의 lazy
code splitting 문서를 참고했다.
[`react-grid-layout` 공식 README](https://github.com/react-grid-layout/react-grid-layout/blob/master/README.md)
·
[TanStack Router code splitting](https://tanstack.com/router/latest/docs/guide/code-splitting)

**→ 기각:** 후보 2의 단일 canonical layout으로 wide/compact를 변환하는 제안은
현재 domain schema가 두 모드 레이아웃을 각각 저장하므로 채택하지 않았다.

**→ 확인 범위:** 설계는 현재 `packages/domain` 스키마, Bento command/reducer,
page autosave 소유권과 `grabbin_old`의 RGL/editor 구성에 대조했다. Provider
계약의 TypeScript/Python typecheck, 생성물 동기화와 JSON Schema 유효성을
확인했다. 실제 provider live 응답에 대한 런타임 검증은 별도 Scrapper 실행이
필요하다.
