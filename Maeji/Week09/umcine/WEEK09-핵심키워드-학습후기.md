# 🎯 핵심 키워드

## 1. 프레임워크의 역할

### Next.js는 TanStack Router에 더해 어떤 기능을 제공하나요?

TanStack Router는 **"URL에 맞는 화면을 연결하고 페이지 이동을 관리하는 라이브러리"**임. 화면을 그리는 일은 전부 브라우저에서 일어나고, 빌드·서버·이미지 같은 나머지 부분은 Vite나 다른 도구를 직접 골라서 붙여야 했음.

Next.js는 라우팅을 포함해서 웹 서비스를 만드는 데 필요한 것을 **한 세트로 정해 주는 프레임워크**임. 라이브러리는 내가 필요할 때 불러서 쓰는 도구이고, 프레임워크는 정해 준 구조와 규칙 안에서 내가 코드를 채워 넣는 틀이라고 이해했음.

| 기능 | TanStack Router (+ Vite) | Next.js |
| --- | --- | --- |
| 파일 기반 라우팅 | ✅ (`index.tsx`, `$id.tsx`, `route.tsx`) | ✅ (`page.tsx`, `[id]/page.tsx`, `layout.tsx`) |
| 서버에서 HTML 만들기 (SSR) | ❌ 브라우저가 빈 `<div id="root">`에서 시작 | ✅ 서버가 HTML을 완성해서 보냄 |
| 빌드할 때 페이지 미리 만들기 (SSG) | ❌ | ✅ `pnpm build` 결과의 `○` |
| Server Component | ❌ | ✅ `async` 컴포넌트에서 바로 `await fetch()` |
| 이미지 최적화 | ❌ 직접 처리 | ✅ `next/image` (워크북에서 1,101kB jpeg → 15.8kB webp) |
| 폰트 최적화 | ❌ | ✅ `next/font` |
| 메타데이터 / OG | ❌ `index.html` 하나뿐 | ✅ 페이지마다 `metadata` export |
| 백엔드 API | ❌ 별도 서버 필요 | ✅ Route Handler, Server Action |

미션에서 직접 느낀 차이는 두 가지였음.
- UMCine는 `index.html`에 `<title>umcine</title>` 하나만 있었음. Next.js로 옮기고 나서는 `metadata`의 `template: "%s | UMCine"` 덕분에 페이지마다 "로그인 | UMCine", "영화 검색 | UMCine"처럼 탭 제목이 달라졌음.
- `/search`, `/movies/[movieId]`도 서버가 헤더·푸터가 그려진 HTML을 먼저 보내 줘서, 빈 화면 없이 뼈대가 바로 보이게 됐음.

### 고객 대상 서비스와 사내 서비스 등 상황이 달라져도 Next.js가 항상 가장 좋은 선택일까요?

**항상은 아니라고 생각함.** Next.js의 장점 대부분은 **"첫 화면이 빨리 보이고, 검색 엔진이 내용을 읽을 수 있어야 하는 서비스"**에서 크게 빛남.

| 상황 | 잘 맞는 선택 | 이유 |
| --- | --- | --- |
| 쇼핑몰, 블로그, 영화 소개처럼 **고객 대상 + 검색 노출이 중요** | Next.js | SSR/SSG로 첫 화면이 빠르고, 메타데이터·OG 이미지로 검색·공유에 유리함 |
| 사내 관리자 페이지, 대시보드처럼 **로그인 후에만 쓰고 검색 노출이 필요 없음** | Vite + TanStack Router도 충분 | SEO가 필요 없고, 서버 없이 정적 파일만 배포하면 돼서 운영이 단순함 |
| 이미 백엔드(NestJS 등)가 따로 있고 프론트는 화면만 담당 | 둘 다 가능 | Next.js의 풀스택 기능을 안 쓰면 서버 운영 비용만 늘 수 있음 |
| 에디터·그림판처럼 **거의 모든 화면이 브라우저 상호작용** | Vite 쪽이 단순 | 대부분 `"use client"`가 되면 Server Component의 장점이 작아짐 |

Next.js를 쓰면 서버를 띄워야 하고(정적 배포만으로는 일부 기능을 못 씀), "이 코드가 서버에서 도는지 브라우저에서 도는지"를 계속 신경 써야 함. 이번 미션에서도 `localStorage`, `alert` 때문에 코드를 많이 고쳤음.
그래서 **서비스의 사용자, SEO 필요 여부, 팀의 운영 여력**을 보고 고르는 게 맞다고 정리했음.

---

## 2. Server Component와 Client Component

### 어떤 기준으로 Server Component와 Client Component를 나누면 좋을까요?

기본은 **Server Component**이고, 아래 중 하나라도 필요할 때만 **Client Component**로 분리함.

| Client Component가 필요한 경우 | 예시 |
| --- | --- |
| 이벤트 핸들러 | `onClick`, `onChange`, `onSubmit` |
| React 상태·생명주기 | `useState`, `useEffect`, `useReducer` |
| 브라우저 전용 API | `window`, `localStorage`, `alert`, `confirm` |
| 브라우저에서 동작하는 훅·라이브러리 | `useRouter`, `useSearchParams`, `useQuery`, zustand |
| React Context | `QueryClientProvider` |

반대로 데이터를 읽어서 보여 주기만 하는 부분, 비밀 키를 써야 하는 부분, `metadata`가 필요한 페이지 파일은 Server Component로 둠.

워크북 3.2 예제가 기준을 잘 보여 줬음. `<h1>`은 서버에 두고 클릭이 필요한 버튼만 `alert-button.tsx`로 떼어 내 `"use client"`를 붙였음.

미션에서는 이렇게 나눴음.
- **Server**: `app/**/page.tsx`, `app/**/layout.tsx` → 라우팅, `metadata`, `await params`만 담당
- **Client**: `screens/*` 화면, `header.tsx`, `providers.tsx`, `authenticated-layout.tsx` → `useQuery`, zustand, `useRouter`, `alert`
- `"use client"`는 **서버 파일이 직접 import하는 파일에만** 붙임. 그 파일이 import하는 `bookmark-button`, `rating-panel` 같은 하위 컴포넌트는 자동으로 클라이언트 코드가 되기 때문에 따로 붙이지 않았음.

→ 정리하면 **"상호작용이 필요한 가장 작은 단위만 Client로, 나머지는 Server로"**가 기준임.

### `"use client";` 지시어를 `page.tsx` 최상단에 선언해도 될까요?

**선언할 수는 있고, 동작도 함.** 워크북 3.2의 오류도 `page.tsx`에 `"use client"`를 붙이면 사라짐. 하지만 추천하지 않음.

1. **브라우저로 보내는 JavaScript가 늘어남**: 페이지와 그 페이지가 import하는 모든 컴포넌트가 클라이언트 코드에 포함됨.
2. **`metadata`, `generateMetadata`를 export할 수 없음**: 미션에서 `login/page.tsx`에 `metadata = { title: "로그인" }`을 넣을 수 있었던 것도 `page.tsx`를 서버에 뒀기 때문임.
3. **서버에서만 할 수 있는 일을 못 함**: `async` 컴포넌트에서 `await fetch()`, 비밀 환경 변수 사용 등이 안 됨.

그래서 미션에서는 `page.tsx`는 서버에 두고, 실제 화면은 `"use client"`가 붙은 `screens/*` 컴포넌트를 불러와서 보여 주기만 하도록 나눴음.

```tsx
// app/(auth)/login/page.tsx → Server Component
export const metadata: Metadata = { title: "로그인" };

export default function LoginRoutePage() {
  return <LoginPage />; // LoginPage는 "use client"
}
```

---

## 3. 렌더링 방식

### `"use client";` 지시어가 붙은 Client Component는 브라우저에서만 렌더링될까요?

**아님.** Client Component도 **처음 HTML은 서버에서 한 번 그려짐(SSR/프리렌더)**. 그다음 브라우저에서 JavaScript가 도착하면 그 HTML에 이벤트와 상태를 연결하는 **Hydration**이 일어남.

```
서버: Client Component도 HTML로 그림 → 브라우저로 전송 (화면이 바로 보임)
브라우저: JS 다운로드 → Hydration (버튼이 눌리기 시작함) → useEffect 실행
```

`"use client"`는 "브라우저에서만 실행"이 아니라 **"여기부터는 브라우저로 JavaScript를 보내서 상호작용하게 해 줘"라는 경계 표시**임.

미션에서 이걸 제대로 겪었음.
- `header.tsx`는 `"use client"`지만 서버에서도 렌더링됨. 서버에는 `localStorage`가 없어서 서버 HTML은 항상 "로그인" 버튼으로 그려짐.
- 그런데 브라우저가 처음부터 localStorage의 토큰을 읽으면 "마이페이지" 버튼으로 그려서 **Hydration 오류**가 날 수 있었음.
- 그래서 zustand에 `skipHydration`을 주고, **`useEffect`(브라우저에서만 실행되는 시점)** 안에서 `rehydrate()`를 호출해 해결했음.

→ Client Component 안이라도 `localStorage`, `alert` 같은 브라우저 API는 **`useEffect`나 이벤트 핸들러 안**에서만 써야 함.

### SSR, SSG, ISR, ISSG 정리

#### 기본 두 가지
| | SSG (Static Site Generation) | SSR (Server-Side Rendering) |
| --- | --- | --- |
| HTML을 만드는 시점 | **빌드할 때** 한 번 | **요청이 올 때마다** |
| 쉽게 말하면 | 미리 싸 둔 도시락 | 주문 받고 바로 만드는 요리 |
| 장점 | 매우 빠름, CDN에 올려 두기 좋음 | 항상 최신 데이터, 사용자별 화면 가능 |
| 단점 | 데이터가 바뀌면 다시 빌드해야 함 | 요청마다 서버가 일해서 느리고 비용이 듦 |
| 예시 | 워크북 `/new` (`○`), 미션의 `/login`, `/signup` | 워크북 `/[id]`의 할 일 영역 |

#### 둘 사이를 메우는 방식
| | ISR (Incremental Static Regeneration) | ISSG (Incremental Static Site Generation) |
| --- | --- | --- |
| 뜻 | 이미 만든 정적 페이지를 **일정 시간이 지나면 백그라운드에서 다시 만들어** 교체함 | 빌드할 때 **모든 페이지를 만들지 않고**, 처음 요청이 온 페이지를 그때 만들어서 저장해 두고 다음부터 재사용함 |
| 핵심 단어 | **재생성(Regeneration)**: 있는 페이지를 새로 고침 | **점진적 생성(Generation)**: 없던 페이지를 하나씩 추가 |
| 쉽게 말하면 | 도시락을 미리 싸 두되, 60초가 지나면 새 도시락으로 바꿔 둠 | 인기 메뉴만 미리 싸 두고, 처음 주문 들어온 메뉴는 그때 싸서 진열해 둠 |
| Next.js 예시 | `export const revalidate = 60`, `fetch(url, { next: { revalidate: 60 } })`, `revalidatePath()` | `generateStaticParams`로 인기 영화 100개만 미리 만들고 나머지 `/movies/[id]`는 첫 요청 때 생성 (`dynamicParams = true`) |

**ISSG는 Next.js 공식 문서의 용어가 아니라는 점**을 조사하면서 알게 됐음. 공식 용어는 ISR뿐이고, 블로그나 글에 따라 ISSG를 ① ISR과 같은 뜻으로 쓰거나, ② 위 표처럼 "첫 요청 때 정적 페이지를 새로 만드는 것"을 ISR의 "다시 만드는 것"과 구분하려고 씀. 그래서 글을 읽을 때 어떤 뜻으로 쓰였는지 확인해야 한다고 정리했음.

#### 생성 시점과 렌더링 방식으로 본 관계

```
           빌드할 때 ────────────────────────── 요청할 때
              │                                    │
   SSG ───────┤  (빌드 때 전부 생성, 이후 고정)
   ISSG ──────┤ (일부만 빌드 때) ──── (나머지는 첫 요청 때 생성 후 고정)
   ISR ───────┤ (빌드 때 생성) ────── (시간이 지나면 요청을 계기로 다시 생성)
   SSR ───────────────────────────────────────────┤ (매 요청마다 생성)
```

- SSG, ISSG, ISR은 모두 **"한 번 만든 HTML을 저장해 두고 여러 사람에게 똑같이 보여 주는" 정적 방식**임. 차이는 **언제 만들고, 언제 다시 만드는지**뿐임.
- SSR만 **매 요청마다 새로 만드는 동적 방식**임.
- ISR과 ISSG는 **SSG의 단점(데이터가 바뀌면 다시 빌드, 페이지가 많으면 빌드가 오래 걸림)을 줄이려고 나온 SSG의 확장판**이라고 이해했음.

#### Next.js 16에서 실제로 본 것
워크북 4.2와 미션의 `pnpm build` 결과에서 `◐`(Partial Prerender)를 봤음. 이건 위 방식들을 **한 페이지 안에서 섞는** 방법이었음.
- `/movies/[movieId]`: 헤더·푸터·로딩 화면은 **빌드 때 미리 생성(SSG처럼)**, `movieId`에 따라 달라지는 부분은 **요청 때 채움(SSR처럼)**
- 그래서 예전처럼 "이 페이지는 SSG, 저 페이지는 SSR"로 페이지 단위로 고르는 게 아니라, **"이 부분은 미리, 이 부분은 요청 때"로 컴포넌트 단위로 나눌 수 있게 된 것**이 Next.js 16의 방향이라고 느꼈음. Suspense 경계가 그 나누는 선 역할을 함.

---

# 📢 학습 후기

이번 주에는 Next.js를 처음 배우고, 지금까지 만든 UMCine를 Next.js로 옮겼음.

워크북 예제를 할 때는 생각보다 쉬웠음. 폴더 이름이 곧 주소가 되는 건 TanStack Router와 비슷했고, `next/image` 하나 바꿨을 뿐인데 이미지가 1,101kB에서 15.8kB로 줄어드는 걸 Network 탭에서 직접 보니 신기했음. 다만 `params`가 그냥 값이 아니라 `Promise`라서 `await`해야 하고, 그것도 Suspense 안에서 해야 한다는 부분은 처음에 왜 컴포넌트를 두 개로 나누는지 이해가 안 돼서 여러 번 다시 읽었음.

**필수 미션은 생각보다 훨씬 어려웠음.** 단순히 `to`를 `href`로, `useNavigate`를 `useRouter`로 바꾸는 작업이라고 생각했는데, 실제로는 "이 코드가 서버에서 실행되는가?"를 파일마다 계속 따져야 했음.

가장 어려웠던 건 **로그인 토큰 처리**였음. TanStack Router에서는 `beforeLoad`에서 `localStorage` 토큰을 확인하고 `alert`를 띄우면 끝이었음. Next.js는 서버가 먼저 화면을 그리는데 서버에는 `localStorage`가 없어서 그대로 옮길 수가 없었음.
- `useEffect`로만 옮기면, 새로고침할 때 토큰을 읽기 전에 로그인 확인이 먼저 실행돼서 로그인한 상태인데도 로그인 페이지로 튕길 수 있었음.
- 헤더도 서버는 "로그인", 브라우저는 "마이페이지"로 그려서 Hydration 오류가 날 수 있었음.
- zustand의 `skipHydration`과 `hasHydrated` 값으로 "서버와 첫 화면을 똑같이 맞추고, 브라우저에서 다 읽은 뒤에 판단한다"는 흐름을 만들고 나서야 이해가 됐음.

예상하지 못한 함정도 많았음.
- 화면 컴포넌트를 모아 둔 `src/pages` 폴더를 Next.js가 Pages Router로 인식해서 `screens`로 이름을 바꿔야 했음.
- Next.js 기본 포트가 백엔드와 같은 3000번이라 CORS 문제가 생길 뻔해서 `-p 5173`으로 맞췄음.
- 예제에서는 Chrome 자동 번역 때문에 Hydration 오류가 났는데, 처음에는 내 코드 문제인 줄 알고 한참 찾았음. 오류의 `+`/`-` 줄을 비교해 보는 방법을 배웠음.

이번 미션을 통해 **`"use client"`는 "브라우저에서만 실행"이 아니라 "여기부터 상호작용이 필요하다"는 경계 표시**라는 걸 확실히 알게 됐음. Client Component도 서버에서 한 번 그려진다는 걸 머리로만 알 때와, Hydration 오류를 직접 겪고 나서 알게 된 것은 전혀 달랐음.

다음에는 지금 브라우저에서 `useQuery`로 가져오는 TMDB 영화 목록을 Server Component에서 직접 `fetch`하도록 바꿔 보고 싶음. 그러면 TMDB 토큰을 `NEXT_PUBLIC_` 없이 서버에만 둘 수 있고, 영화 목록도 처음부터 HTML에 들어가서 검색 노출에도 유리해질 것 같음.
