# Scrapper API

URL 메타데이터 추출 전용 API입니다. API 서버가 `packages/contracts`의 URL
규칙으로 provider와 target을 판별해 전달하면, Scrapper가 해당 Python handler를
골라 페이지와 공통 메타데이터를 가져옵니다.

## Endpoint

- GET / 또는 GET /api/metadata: 상태 반환
- POST /api/metadata: 전달받은 URL, provider, target으로 메타데이터 추출
- `mode`는 선택이며 기본값은 `fetcher`; `session`을 지정하면 기본 Scrapling
  source가 `FetcherSession`을 사용합니다. target이 전용 fetcher를 선언하면 그
  fetcher를 사용하고 응답에도 이름을 기록합니다.

요청 예시:

    POST /api/metadata
    Authorization: Bearer <SCRAPPER_API_TOKEN>
    Content-Type: application/json

    {"url":"https://example.com","provider":"generic","target":"webpage","mode":"fetcher"}

## 동작

- `GET /` 또는 `GET /api/metadata`는 상태를 반환합니다.
- POST 요청은 내부 bearer token을 확인한 뒤 URL의 공개 주소 여부를 검사하고,
  전달받은 provider와 target에 맞는 Python handler로 추출합니다.
- Twitch 인증은 API 서버가 전달한 `accessToken`과 `clientId`를 사용합니다.
  YouTube, GitHub, Product Hunt 토큰은 만료 정책이 없어 Scrapper 환경변수에서
  읽고 Durable Object가 관리하지 않습니다.
- 성공 시 고정 응답 계약을 반환합니다. 잘못된 URL은 `400`, 공인 IP로 확인되지
  않는 주소는 `403`, HTML이 아닌 응답은 `415`, 큰 응답은 `413`을 반환합니다.
- CHZZK의 `channel` target은 공식 Open API를 사용합니다. 실행 환경에
  `CHZZK_CLIENT_ID`와 `CHZZK_CLIENT_SECRET`을 설정해야 합니다.
- Discord의 `invite` target은 Discord API에서 초대의 서버·채널 정보와 근사 멤버
  수를 가져옵니다.
- TikTok의 `profile`은 공개 페이지의 rehydration 데이터를 읽고, `video`는
  yt-dlp로 메타데이터를 추출합니다. 동영상 파일은 다운로드하지 않으며 재생
  주소는 응답에 포함하지 않습니다. 프로필 challenge 처리에 yt-dlp 내부 extractor
  메서드를 쓰므로 의존성을 고정합니다. 두 target의 응답 `fetcher` 값은
  `yt-dlp`입니다.

## URL 분류

URL host, path, query 규칙은 `packages/contracts/src/provider-targets.json` 한
곳에 있습니다. API 서버의 `@foundly/contracts` matcher가 이 규칙으로 provider,
target, params를 고릅니다. Scrapper의 `providers/<provider>/targets/<type>.py`는
provider별 가져오기와 추출 함수만 등록하며, `sources/selector.py`가 전달된
provider와 target으로 handler를 선택합니다.

Threads의 `profile`과 `post` target은 `threads.com` 및 `threads.net`의 `@handle`
경로를 인식합니다. 프로필 응답은 `username`, `profile_url`을 담고, 페이지
설명에서 팔로워 수를 읽을 수 있으면 `follower_count`도 반환합니다. 게시물 응답은
`username`, `post_id`, `permalink`, `text`, `like_count`를 `provider_data`에
담습니다. `text`는 페이지 설명에서 가져오므로 빈 문자열일 수 있습니다. 축약된
팔로워 수를 정수로 환산하면 `follower_count_approximate: true`도 반환합니다.

Facebook은 `profile`과 `post` URL만 처리합니다. 프로필은 공개 페이지의 Open
Graph 정보를 읽어 이름, 소개, 프로필 이미지, 팔로워 수와 이야기 중인 사람 수를
반환합니다. 게시물은 소유자 프로필 페이지에 공개 피드 데이터가 포함된 경우 이를
읽어 작성자, 게시 시각, 이미지, 본문, 280자 미리보기, 좋아요·전체 반응·댓글·공유
수를 반환합니다. `like_count`는 좋아요 반응만 세고, `reaction_count`는 모든
반응을 합산합니다. 공개 HTML에 대상 게시물이 없거나 접근이 제한되면
`provider_data.available`은 `false`입니다. 게시물 URL을 직접 가져오지 않는
이유는 로그인 없이 받은 직접 페이지가 4 MB 제한을 넘는 경우가 있어서이며, Graph
API·oEmbed API·로그인 쿠키는 사용하지 않습니다.

`api/metadata.py`는 POST body와 bearer token을 확인하는 HTTP 진입점입니다.
`application/metadata_service.py`는 URL 공개 주소 검증, 전달받은 Python handler
선택, 공통 추출과 응답 생성을 조정합니다. 알려진 provider의 target 규칙이
일치하지 않으면 설정된 기본 target을, 미등록 host는 `generic/webpage`를
사용합니다. 미등록 host의 `/feed`, `/rss`, `.xml` 경로는 RSS feed로 분류하며
`pin.it`은 리다이렉트를 따라가지 않고 `short_link`로 분류합니다.

`routing/url_safety.py`는 URL을 정규화하고 DNS 응답이 모두 공인 IP인지
확인합니다. Python target은 `contracts/source.py`의 `MetadataSource`로 전용
fetcher나 추출 함수를 선언합니다. `sources/selector.py`는 target의 설정을 공용
기본값과 합치며, target이 별도 source를 선언하지 않으면 기본 Scrapling Fetcher와
공통 HTML 추출기를 사용합니다. `sources/fetcher.py`는 Scrapling의 `Fetcher`와
`FetcherSession`을 호출하고, `sources/html_metadata.py`는 응답에서 공통 Open
Graph, Twitter, title 및 link 필드를 추출합니다. X 프로필 target은 HTML에서
팔로워 수를 추가합니다. Instagram의 `post`와 `profile` target은 공식 API를
호출하지 않습니다. 프로필 페이지가 로그인으로 리다이렉트되면 공개 프로필
`/embed/` HTML을 읽고 최신 항목부터 최대 4개의 `recent_posts`를 반환합니다. 각
항목에는 shortcode, permalink, thumbnail URL이 있습니다. Instagram이 제공하지
않는 값은 `provider_data`에서 생략합니다.

`contracts/settings.py`는 요청 시간·리다이렉트·HTML 크기 제한을 관리하고,
`contracts/errors.py`는 application과 API에서 공통으로 처리하는 오류를
정의합니다.

URL 분류 자체는 DNS 조회를 수행하지 않습니다. 실제 요청 직전 DNS 응답이 공인
IP인지 확인하고, Scrapling의 `follow_redirects="safe"` 옵션으로 private/internal
IP를 향하는 리다이렉트를 거부합니다. Fetcher는 확인된 DNS 주소에 연결을 고정하지
않습니다.

## 응답 형식

아래는 성공 응답 계약 예시입니다. `target_type`은 URL 분류기의 결과이고,
provider별 추가 값은 `provider_data`에 담습니다. 해당 target에 추가 데이터가
없으면 빈 객체를 반환합니다. `is_fallback`은 upstream 요청이나 메타데이터 추출이
실패해 기본 메타데이터를 반환했는지 표시합니다. 기존 `type`은 Open Graph의
`og:type` 값으로 유지합니다. `title`, `description`, `image_url`, `site_name`,
`type`, `canonical_url`, `favicon_url`을 찾지 못하면 `null`을 반환합니다.
`provider_data`도 빈 문자열로 반환되던 스칼라 필드는 `null`로 바꿉니다.
Instagram과 X 프로필 수치는 JSON 숫자로 제공하고, 축약된 원본 수치에서
환산했다면 해당 필드에 `_approximate: true`를 함께 제공합니다.

    {
      "requested_url": "https://www.instagram.com/stelliveofficial",
      "final_url": "https://www.instagram.com/stelliveofficial",
      "provider": "instagram",
      "http_status": 200,
      "title": "...",
      "description": "...",
      "image_url": "...",
      "site_name": "www.instagram.com",
      "type": "profile",
      "canonical_url": "https://www.instagram.com/stelliveofficial/",
      "favicon_url": "...",
      "target_type": "profile",
      "is_fallback": false,
      "provider_data": {
        "username": "stelliveofficial",
        "follower_count": 39000,
        "follower_count_approximate": true,
        "following_count": 3,
        "following_count_approximate": false,
        "post_count": 143,
        "post_count_approximate": false,
        "recent_posts": [
          {
            "shortcode": "DgPNN61i4EO",
            "permalink": "https://www.instagram.com/stelliveofficial/p/DgPNN61i4EO/",
            "thumbnail_url": "https://scontent.cdninstagram.com/..."
          }
        ]
      },
      "fetcher": "Fetcher"
    }

## 로컬 실행

Vercel CLI가 필요합니다. Scrapper 프로젝트의 root directory가
`apps/scrapper`이므로 monorepo 루트에서 로컬 환경 변수를 전달해 개발 서버를
시작합니다.

    uv python install 3.12
    uv venv --python 3.12 apps/scrapper/.venv
    source apps/scrapper/.venv/bin/activate
    uv pip install -e apps/scrapper
    uv run --env-file apps/scrapper/.env.local -- vercel dev --listen 3002 apps/scrapper

개발 서버는 `http://localhost:3002`에서 실행됩니다.

## 배포

로컬에서는 루트의 `bun run dev:scrapper:doppler`로 Doppler 값을 주입할 수도
있습니다. Vercel의 개발 명령은 전달받은 환경 변수를 사용합니다.

Scrapper 전용 `SENTRY_DSN`을 설정하면 예상치 못한 오류만 Sentry Issues와 Logs로
전송됩니다. 요청 URL, 토큰, 데이터는 수집하지 않습니다. `SENTRY_ENVIRONMENT`을
생략하면 Vercel Production은 `production`, Preview는 `staging`, 로컬은
`development`을 사용합니다. 릴리스는 Vercel의 Git 커밋으로 태깅합니다. Python
함수는 자바스크립트 소스맵을 생성하거나 업로드하지 않습니다.

배포 후에는 기존 `SCRAPPER_API_TOKEN`으로 인증한 빈 `POST /api/metadata`에
`X-Foundly-Probe-Id: <UUIDv4>` 헤더를 넣어 연동을 확인할 수 있습니다. 이 요청은
외부 메타데이터를 가져오지 않습니다. SDK가 로그를 제출하면 204와
`X-Foundly-Release` 응답 헤더를 반환합니다. 실제 수신 여부는 Sentry Logs에서
`probe_id`로 확인합니다.

Vercel에는 `apps/scrapper/.env.example`에 선언된 변수만 설정합니다. Twitch 앱
자격 증명과 Token Manager 암호화 키는 `SERVER_ENV_PRODUCTION`에 두며, 배포
도구가 Token Manager Worker에만 전달합니다. Scrapper runtime은 Twitch, Redis
또는 KV 변수를 읽지 않습니다. Token Manager Worker가 Twitch access token을
Durable Object 저장소에 암호화합니다. API Worker에는 `SCRAPPER_API_URL`과
`SCRAPPER_API_TOKEN`도 `SERVER_ENV_PRODUCTION`에 설정하고, URL은 `/api/metadata`
경로까지 포함해야 합니다.

Vercel CLI 계정에 로그인한 뒤 `apps/scrapper` 프로젝트 루트에서 production
deployment를 실행합니다.

    vercel deploy --prod
