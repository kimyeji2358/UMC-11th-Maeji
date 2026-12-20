# 필수 미션: TanStack Router → Next.js 마이그레이션

## 한 줄 요약

Vite + TanStack Router로 만든 UMCine를 기능은 그대로 두고 Next.js 16(App Router)으로 옮겼음.
라우터 API를 전부 Next.js API로 바꿨고, localStorage에 저장된 로그인 토큰 때문에 생기는 서버/브라우저 차이를 `skipHydration`으로 해결했음.

---

## ① Next.js 설정 가져오기

### 무엇을 했는지

워크북에서 만든 `nextjs-example`의 설정 파일(`eslint.config.mjs`, `pnpm-workspace.yaml`, `tsconfig.json`, `next.config.ts`)을 가져왔음.
Vite 전용 파일(`vite.config.ts`, `index.html`, `src/main.tsx`, `tsconfig.app.json`, `tsconfig.node.json`)과 TanStack Router 전용 파일(`src/routes/`, `routeTree.gen.ts`)은 삭제했음.

| 바꾼 곳 | 이전 | 이후 | 이유 |
| --- | --- | --- | --- |
| 개발 서버 | `vite` | `next dev -p 5173` | 백엔드가 3000번 포트를 쓰고 CORS도 5173만 허용해서 포트를 유지함 |
| 빌드 | `tsc -b && vite build` | `next build` | 타입 검사까지 Next.js가 같이 함 |
| Tailwind | `@tailwindcss/vite` | `@tailwindcss/turbopack` | 예제 프로젝트 설정과 맞춤 |
| 경로 별칭 | - | `"@/*": ["./src/*"]` | 예제는 루트에 `app/`이 있지만 UMCine는 `src/` 안에 있음 |
| 앱 시작점 | `main.tsx` + `index.html` | `app/layout.tsx` | Next.js는 `<html>`, `<body>`를 레이아웃에서 직접 그림 |

### 핵심 코드

`next.config.ts`

```ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }],
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};
```

---

## ② TanStack Router 전용 API → Next.js API

### 라우트 파일 구조

```text
src/routes/ (삭제)                              src/app/ (새로 만듦)
├── __root.tsx                          →      ├── layout.tsx, not-found.tsx
├── index.tsx                           →      ├── (main)/layout.tsx   ← 빨간 헤더 + TMDB 푸터
├── search.tsx                          →      │   ├── page.tsx                  /
├── movies.$movieId.tsx                 →      │   ├── search/page.tsx           /search
├── login.tsx                           →      │   └── movies/[movieId]/page.tsx /movies/:id
├── signup.tsx                          →      └── (auth)/                ← 흰색 AuthLayout
└── (protected)/_authenticated/                    ├── login/layout.tsx, page.tsx
    ├── route.tsx                       →          ├── signup/page.tsx
    └── my-page/index.tsx, edit.tsx     →          └── my-page/layout.tsx, page.tsx, edit/page.tsx
```

예전 `root-layout.tsx`는 `useRouterState`로 현재 주소를 읽고, `AUTH_PATHS` 배열과 비교해서 헤더를 고르고 있었음.
Next.js에서는 `(main)`, `(auth)` 라우트 그룹으로 폴더를 나누기만 하면 각 그룹의 `layout.tsx`가 자동으로 적용돼서, 주소 비교 코드를 지울 수 있었음.

### API 교체표

| TanStack Router | Next.js | 바꾼 파일 |
| --- | --- | --- |
| `createFileRoute("/")({ component })` | `app/(main)/page.tsx`의 `export default` | routes 전체 |
| `import { Link }` + `to="/"` | `import Link from "next/link"` + `href="/"` | 컴포넌트·화면 12개 |
| `to="/movies/$movieId" params={{ movieId }}` | ``href={`/movies/${movie.id}`}`` | movie-card, favorite-list, search-page |
| `useNavigate()` → `navigate({ to })` | `useRouter()` → `router.push()` | bookmark-button, edit-my-page, use-login/signup-mutation |
| `useParams({ from: "/movies/$movieId" })` | 페이지의 `params`를 `await` 후 props로 전달 | movie-detail-page |
| `useSearch({ from: "/search" })` + `validateSearch` | `useSearchParams().get("query")` | search-page |
| `<Outlet />` | `{children}` | 레이아웃 |
| `beforeLoad` + `throw redirect()` | Client 레이아웃의 `useEffect` + `router.replace()` | login, my-page |
| `notFoundComponent` | `app/not-found.tsx` | |

### 핵심 코드

`src/app/(main)/movies/[movieId]/page.tsx` (워크북 2.4의 Suspense 방식과 같은 구조)

```tsx
export default function MovieDetailRoutePage({ params }: MovieDetailRoutePageProps) {
  return (
    <Suspense fallback={<p className="py-20 text-center">영화 정보를 불러오는 중이에요.</p>}>
      <MovieDetailScreen params={params} />
    </Suspense>
  );
}

async function MovieDetailScreen({ params }: MovieDetailRoutePageProps) {
  const { movieId } = await params;
  // 예전에는 화면 컴포넌트 안에서 useParams로 읽었는데, 이제는 서버가 꺼내서 props로 넘겨줌
  return <MovieDetailPage movieIdParam={movieId} />;
}
```

`src/screens/movies/search-page.tsx`

```tsx
const searchParams = useSearchParams();
const query = searchParams.get("query") ?? undefined;
const router = useRouter();

function handleSearch(nextQuery: string) {
  router.push(
    nextQuery ? `/search?query=${encodeURIComponent(nextQuery)}` : "/search",
  );
}
```

`src/app/(main)/search/page.tsx`

```tsx
// ?query= 값은 요청이 와야 알 수 있어서 useSearchParams를 쓰는 컴포넌트를 Suspense로 감쌈
<Suspense fallback={<p className="py-20 text-center">검색 화면을 준비하는 중이에요.</p>}>
  <SearchPage />
</Suspense>
```

---

## ③ 기존 라이브러리 설정에서 오류가 나는 부분 수정

| 문제 | 수정 |
| --- | --- |
| `import.meta.env.VITE_*`는 Vite 전용이라 Next.js에서 `undefined`가 됨 | `.env.local` 이름을 `NEXT_PUBLIC_*`로 바꾸고 `process.env.NEXT_PUBLIC_*`로 읽음 |
| `main.tsx`에서 만들던 `QueryClient`와 `QueryClientProvider`가 사라짐 | `"use client"` 파일인 `app/providers.tsx`로 옮기고 `app/layout.tsx`에서 감쌈 |
| `src/pages` 폴더를 Next.js가 Pages Router로 인식함 | `src/screens`로 이름을 바꿈 |
| `QueryClient`를 모듈 맨 위에서 만들면 서버에서 요청끼리 캐시를 공유할 위험이 있음 | `useState(() => new QueryClient())`로 바꿈 |

### 핵심 코드

`src/app/providers.tsx`

```tsx
"use client";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: ONE_MINUTE } } }),
  );

  // 브라우저에 도착한 뒤에 localStorage에서 토큰을 꺼냄 (④ 참고)
  useEffect(() => {
    void useAuthStore.persist.rehydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={true} />
    </QueryClientProvider>
  );
}
```

`src/config/env.ts`

```ts
const tmdbApiBaseUrl = process.env.NEXT_PUBLIC_TMDB_API_BASE_URL;
const tmdbAccessToken = process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN;
```

---

## ④ Server / Client 경계 나누기 + 브라우저 API 보호

### 경계를 나눈 기준

`page.tsx`, `layout.tsx`는 `"use client"` 없이 **Server Component**로 두고, 각 페이지의 `metadata`(탭 제목)를 export했음.
서버 파일이 직접 import하는 파일 중에서 훅이나 이벤트를 쓰는 파일에만 `"use client"`를 붙였음.

| 구분 | 파일 |
| --- | --- |
| Server Component | `app/**/page.tsx`, `app/**/layout.tsx`, `app/not-found.tsx` |
| `"use client"` 붙인 파일 | `app/providers.tsx`, `screens/**` 7개, `components/layout/header.tsx`, `authenticated-layout.tsx`, `guest-only-layout.tsx` |
| 자동으로 클라이언트 코드가 되는 파일 | `bookmark-button`, `rating-panel`, `movie-card`, `favorite-list`, `auth-layout`, `hooks/*` (Client Component만 import함) |

`page.tsx` 전체에 `"use client"`를 붙이지 않은 이유는 두 가지임. 페이지에서 `metadata`를 쓸 수 있고, 브라우저로 보내는 코드를 화면 컴포넌트만큼으로 줄일 수 있기 때문임.

### localStorage 토큰 문제

TanStack Router의 `beforeLoad`는 브라우저에서만 실행돼서 `alert()`과 localStorage 토큰을 그냥 쓸 수 있었음.
Next.js는 서버가 먼저 HTML을 그리는데, 서버에는 `localStorage`도 `alert`도 없음.
서버는 "토큰 없음"으로, 브라우저는 "토큰 있음"으로 헤더를 그려서 Hydration 오류가 날 수 있는 구조였음.

해결 순서는 다음과 같음.

1. zustand `persist`에 `skipHydration: true`를 줘서 처음에는 localStorage를 읽지 않게 함 → 서버와 브라우저의 첫 화면이 똑같이 "로그아웃 상태"가 됨
2. `providers.tsx`의 `useEffect`에서 `rehydrate()`를 호출해 브라우저에 도착한 뒤에만 localStorage를 읽음
3. 다 읽었는지 알려 주는 `hasHydrated` 값을 추가함
4. 로그인 확인과 `alert()`은 `hasHydrated`가 `true`가 된 뒤 `useEffect` 안에서만 실행함

### 핵심 코드

`src/stores/auth-store.ts`

```ts
export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      accessToken: null,
      hasHydrated: false,
      setAccessToken: (accessToken) => set({ accessToken }),
    }),
    {
      name: "umcine-auth-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ accessToken: state.accessToken }),
      skipHydration: true, // 자동으로 localStorage를 읽지 않음
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hasHydrated: true }); // 다 읽으면 표시
      },
    },
  ),
);
```

`src/components/layout/authenticated-layout.tsx` (`_authenticated/route.tsx`의 `beforeLoad`를 대신함)

```tsx
"use client";

export function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    // 토큰을 다 읽기 전에 판단하면 로그인한 사람도 /login으로 쫓겨나서 hasHydrated를 먼저 확인함
    if (hasHydrated && !accessToken) {
      alert("로그인이 필요한 페이지예요.");
      router.replace("/login");
    }
  }, [hasHydrated, accessToken, router]);

  if (!hasHydrated || !accessToken) return null;

  return children;
}
```

나머지 `alert()`, `confirm()`은 모두 클릭 핸들러나 mutation의 `onSuccess`/`onError` 안에 있어서 서버에서 실행되지 않는 것을 확인했음.

---

## 최종 확인 결과

> 📸 아래 결과 자리에 직접 실행한 캡처를 붙이기

### TanStack Router 흔적 검사

```powershell
Get-ChildItem -Recurse src -Include *.ts, *.tsx | Select-String -Pattern "@tanstack/react-router|import.meta.env|createFileRoute"
```

결과 없음 → 전용 API를 모두 바꿨음.

### 타입 검사 · lint

- `pnpm exec tsc --noEmit`: 오류 없음
- `pnpm lint`: 오류 0개 (`<img>` 대신 `next/image`를 쓰라는 경고만 남음)

### 빌드 결과 (`pnpm build`)

```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /login
├   /movies/[movieId]
│ └ ◐ /movies/[movieId]
├ ○ /my-page
├ ○ /my-page/edit
├ ○ /search
└ ○ /signup
○  (Static)             prerendered as static content
◐  (Partial Prerender)  prerendered as static HTML with dynamic server-streamed content
```

- `○` 페이지들은 영화 데이터를 브라우저에서 `useQuery`로 가져오기 때문에 HTML 뼈대는 빌드할 때 미리 만들어짐
- `/movies/[movieId]`는 주소의 `movieId`를 요청이 와야 알 수 있어서 헤더·푸터·로딩 화면만 미리 만들고, 나머지는 요청 때 채우는 부분 사전 렌더링(`◐`)이 됨

### 브라우저 확인

| 확인 항목 | 결과 |
| --- | --- |
| `/` 영화 목록, 페이지 이동 | ✅ |
| 포스터 클릭 → `/movies/:id` 상세 | ✅ |
| 검색 → `/search?query=...` 결과 표시 | ✅ |
| 검색 결과에서 새로고침해도 검색어 유지 | ☐ |
| 로그아웃 상태로 `/my-page` 접속 → 알림 후 `/login` | ✅ |
| 로그인 → `/` 이동, 헤더 "마이페이지" | ☐ |
| 로그인 상태로 새로고침 → 로그인 유지 | ☐ |
| 즐겨찾기 · 평점 · 내 정보 수정 | ☐ |
| 탭 제목 (`로그인 \| UMCine`, `영화 검색 \| UMCine`) | ✅ |
| 콘솔 Hydration 오류 | 없음 ✅ |

---

# ⚡ 트러블 슈팅

## 이슈 No.1 `src/pages` 폴더가 페이지로 잡힘

**`이슈`**

👉 기존 화면 컴포넌트를 모아 둔 `src/pages/` 폴더를 그대로 두니, Next.js가 `src/pages/movies/search-page.tsx` 같은 파일을 `/movies/search-page` 페이지로 만들려고 했음.

**`원인`**

👉 Next.js는 `app/` 폴더(App Router)와 `pages/` 폴더(Pages Router)를 둘 다 라우트 폴더로 인식함. `src/pages`도 같은 규칙이 적용됨.

**`해결`**

👉 `git mv src/pages src/screens`로 이름을 바꾸고, `app/**/page.tsx`의 import 경로를 `screens`로 고쳤음.

**`배운 점`**

👉 Next.js에서 `app`, `pages`는 **특별한 의미가 있는 폴더 이름**이라 일반 컴포넌트 폴더 이름으로 쓰면 안 됨.

**`참고 레퍼런스`**

- https://nextjs.org/docs/app/getting-started/project-structure

## 이슈 No.2 Hydration 오류 (브라우저 번역)

**`이슈`**

👉 예제 앱 `/`에서 다음 오류가 발생했음.

```
Uncaught Error: Hydration failed because the server rendered text didn't match the client.
+ This is Home Page.
- 여기는 홈페이지입니다.
+ lang="en"
- lang="ko"
```

**`원인`**

👉 코드에는 한국어를 쓴 적이 없는데 화면에 한국어가 있었음. Chrome 자동 번역이 React가 hydration을 하기 전에 HTML 글자와 `lang` 속성을 바꿔서, 서버 HTML과 React가 그리려는 결과가 달라졌음.

**`해결`**

👉 해당 페이지의 번역을 끄고 새로고침하니 오류가 사라졌음. 시크릿 창에서도 오류가 나지 않는 것을 확인했음. UMCine는 한국어 사이트라서 `app/layout.tsx`의 `<html lang="ko">`로 설정했음.

**`배운 점`**

👉 Hydration 오류가 나면 `+`(React가 그리려던 값)와 `-`(실제 화면 값)를 먼저 비교함. 코드에 없는 값이 있으면 번역이나 확장 프로그램을 의심함.

**`참고 레퍼런스`**

- https://nextjs.org/docs/messages/react-hydration-error

## 이슈 No.3 localStorage 토큰과 로그인 확인 시점

**`이슈`**

👉 `_authenticated/route.tsx`의 `beforeLoad`를 그대로 옮기면 서버에서 `alert`와 `localStorage`를 쓰게 됨. 그렇다고 단순히 `useEffect`로만 옮기면, 새로고침할 때 토큰을 읽기 전에 로그인 확인이 먼저 실행돼서 로그인한 상태인데도 `/login`으로 이동할 수 있는 구조였음.

**`원인`**

👉 서버에는 localStorage가 없어서 첫 화면은 항상 "토큰 없음"으로 그려짐. 브라우저에서 localStorage를 다 읽기 전까지는 "진짜 로그아웃"인지 "아직 안 읽음"인지 구분할 수 없음.

**`해결`**

👉 zustand `persist`에 `skipHydration: true`를 주고, `providers.tsx`의 `useEffect`에서 `rehydrate()`를 호출했음. 다 읽으면 `hasHydrated`를 `true`로 바꾸고, `AuthenticatedLayout`은 `hasHydrated`가 `true`일 때만 로그인 여부를 판단하게 했음.

**`배운 점`**

👉 브라우저 저장소 값을 화면 렌더에 바로 쓰면 서버와 브라우저 결과가 달라짐. 서버와 첫 화면을 맞춘 뒤, 브라우저에서 값을 읽고 나서 화면을 바꿔야 함.

**`참고 레퍼런스`**

- https://zustand.docs.pmnd.rs/integrations/persisting-store-data
- https://nextjs.org/docs/app/getting-started/server-and-client-components

## 이슈 No.4 포트 충돌과 CORS

**`이슈`**

👉 Next.js 개발 서버의 기본 포트가 3000번인데, 백엔드(NestJS)도 3000번을 쓰고 있었음.

**`원인`**

👉 백엔드 `main.ts`의 CORS 설정이 `origin: "http://localhost:5173"`이라 Vite 시절 포트에서 오는 요청만 허용함.

**`해결`**

👉 `package.json`의 스크립트를 `"dev": "next dev -p 5173"`으로 바꿔서 프론트 주소를 그대로 유지했음.

**`배운 점`**

👉 프레임워크를 바꾸면 기본 포트도 바뀔 수 있으니 백엔드 CORS 설정과 함께 확인해야 함.

**`참고 레퍼런스`**

- https://nextjs.org/docs/app/api-reference/cli/next
