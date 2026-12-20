# WEEK09 필수 미션 가이드: TanStack Router → Next.js 마이그레이션

> 이 가이드의 코드는 UMCine 복사본에 실제로 적용해서 `tsc`(타입 검사) 통과, `next build` 성공, 브라우저 동작 확인까지 마친 코드예요.

---

## 0. 미션이 요구하는 것

> 🧒 **쉽게 말하면**: 지금 UMCine는 **Vite라는 집에 TanStack Router라는 길 안내판**을 달고 살고 있어요. 이번 미션은 **가구(기능)는 그대로 두고 Next.js라는 새집으로 이사**하는 거예요.
> 이삿짐을 옮기면서 ① 안내판을 새집용으로 바꾸고, ② 새집에서 안 맞는 가구를 고치고, ③ **주방(서버)과 거실(브라우저)에 둘 물건을 구분**해야 해요.

| 요구사항 | 쉽게 말하면 | 이 가이드에서 하는 일 |
|---|---|---|
| ① Next.js 설정 가져오기 | 새집 설계도 받아 오기 | Step 1~2: `nextjs-example` 설정 복사, Vite 파일 삭제 |
| ② TanStack Router API → Next.js API | 길 안내판 교체 | Step 4~6: `createFileRoute` → `app/**/page.tsx`, `Link`·`useNavigate`·`useParams`·`useSearch` 교체 |
| ③ 라이브러리 설정 오류 수정 | 안 맞는 가구 고치기 | Step 3·5: 환경 변수(`import.meta.env`), TanStack Query Provider, `src/pages` 폴더 이름 충돌 |
| ④ Server/Client 경계 + 브라우저 API 보호 | 주방엔 손님 물건 두지 않기 | Step 5·7: `"use client"` 위치 정하기, `localStorage`·`alert`가 서버에서 실행되지 않게 처리 |

### 지금 UMCine에서 바꿔야 하는 곳 (실제 코드 기준)
- `@tanstack/react-router`를 import하는 파일 **21개**
- `localStorage`를 쓰는 파일: `stores/auth-store.ts` (실제 사용 중), `stores/bookmark-store.ts`, `utils/bookmark-storage.ts` (둘 다 현재 어디서도 import하지 않음)
- `import.meta.env`를 쓰는 파일: `config/env.ts`
- `beforeLoad` 안에서 `alert()`와 `useAuthStore.getState()`를 쓰는 파일: `routes/login.tsx`, `routes/(protected)/_authenticated/route.tsx`

### 미리 알아 둘 함정 3가지 ⚠️
1. **`src/pages` 폴더 이름**: Next.js는 `pages` 폴더를 **Pages Router**로 인식해요. 그래서 `src/pages/movies/search-page.tsx`가 `/movies/search-page`라는 페이지가 돼 버려요. → `src/screens`로 이름을 바꿔요.
2. **포트 3000 충돌**: 백엔드(NestJS)가 3000번 포트를 쓰고, CORS도 `http://localhost:5173`만 허용해요. Next.js 기본 포트도 3000이에요. → `next dev -p 5173`으로 기존 포트를 유지해요.
3. **localStorage + 서버 렌더링 = Hydration 오류**: 서버는 localStorage를 못 읽으니 "로그아웃" 화면을 만들고, 브라우저는 "로그인" 화면을 만들어서 두 결과가 달라져요. → zustand `skipHydration`으로 해결해요 (Step 7).

---

## 최종 폴더 구조

```
umcine/
├─ .env.local                 ← VITE_ → NEXT_PUBLIC_ 로 이름 변경
├─ next.config.ts             ← 🆕
├─ tsconfig.json              ← 교체
├─ eslint.config.mjs          ← 🆕 (eslint.config.js 삭제)
├─ pnpm-workspace.yaml        ← 🆕
├─ package.json               ← 교체
├─ public/                    ← 그대로
└─ src/
   ├─ app/                    ← 🆕 (src/routes 대신)
   │  ├─ layout.tsx           ← html/body + Providers + metadata
   │  ├─ providers.tsx        ← "use client" QueryClientProvider (main.tsx 역할)
   │  ├─ globals.css          ← src/index.css 이동
   │  ├─ not-found.tsx        ← __root.tsx의 notFoundComponent
   │  ├─ (main)/              ← 빨간 UMCine 헤더 + TMDB 푸터를 쓰는 페이지
   │  │  ├─ layout.tsx
   │  │  ├─ page.tsx                    →  /
   │  │  ├─ search/page.tsx             →  /search
   │  │  └─ movies/[movieId]/page.tsx   →  /movies/123
   │  └─ (auth)/              ← 흰색 AuthLayout을 쓰는 페이지
   │     ├─ login/layout.tsx  ← 로그인한 사람은 / 로 보내기
   │     ├─ login/page.tsx              →  /login
   │     ├─ signup/page.tsx             →  /signup
   │     └─ my-page/
   │        ├─ layout.tsx     ← 로그인 안 한 사람은 /login 으로 보내기
   │        ├─ page.tsx                 →  /my-page
   │        └─ edit/page.tsx            →  /my-page/edit
   ├─ screens/                ← src/pages 이름 변경 (내용 거의 그대로)
   ├─ components/ hooks/ api/ stores/ utils/ ...  ← 일부 수정
```

### 🗑 삭제할 파일
| 파일 | 이유 |
|---|---|
| `vite.config.ts`, `index.html`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js` | Vite 전용 설정이에요. Next.js가 대신해요. |
| `src/main.tsx` | 앱 시작점이 `app/layout.tsx`로 바뀌어요. |
| `src/routes/` 폴더 전체, `src/routeTree.gen.ts`, `.tanstack/` | TanStack Router 전용이에요. `src/app/`이 대신해요. |
| `src/components/layout/root-layout.tsx` | `app/(main)/layout.tsx`와 라우트 그룹이 대신해요. |
| `src/pages/movies/movie-card.tsx` | 어디서도 import하지 않는 예전 파일이에요. TanStack `Link`를 쓰고 있어서 지워요. (지금 쓰는 카드는 `components/movies/movie-card.tsx`예요.) |
| `dist/` | Vite 빌드 결과물이에요. |

---

## Step 1. 브랜치 만들고 패키지 교체하기

```powershell
git switch -c week09-nextjs
```

### 📄 `package.json` 전체 교체

**주석 버전** (JSON은 주석을 못 쓰니 설명은 아래 표로 볼게요)

| 항목 | 바뀐 점 | 이유 |
|---|---|---|
| `"dev": "next dev -p 5173"` | `vite` → `next dev` | **5173 포트 유지**: 백엔드가 3000번을 쓰고, CORS가 5173만 허용해요. |
| `"build": "next build"` | `tsc -b && vite build` → `next build` | Next.js가 타입 검사까지 같이 해요. |
| `"start"` 추가 | | 빌드한 결과를 실행해요. |
| `"type": "module"` 삭제 | | Next.js 설정 파일과 충돌할 수 있어요. |
| `next` 추가 | | |
| `react`, `react-dom` → `19.3.0` | | `nextjs-example`과 같은 버전으로 맞춰요. |
| `@tanstack/react-router`, `@tanstack/router-plugin` 삭제 | | 미션 요구사항 ② |
| `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `eslint-plugin-react-refresh` 등 삭제 | | Vite 전용 도구예요. |
| `@tailwindcss/turbopack`, `eslint-config-next` 추가 | | `nextjs-example`에서 쓰는 Tailwind·ESLint 설정이에요. |

**전체 코드**
```json
{
  "name": "umcine",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 5173",
    "build": "next build",
    "start": "next start -p 5173",
    "lint": "eslint"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.105.1",
    "clsx": "^2.1.1",
    "ky": "^2.2.0",
    "next": "16.4.6",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "tailwind-merge": "^3.7.0",
    "zustand": "^5.0.15"
  },
  "devDependencies": {
    "@tailwindcss/turbopack": "4.3.3",
    "@tanstack/react-query-devtools": "^5.105.1",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.4.6",
    "tailwindcss": "4.3.3",
    "typescript": "^5"
  },
  "packageManager": "pnpm@12.4.1"
}
```

그다음 Step 2의 파일을 모두 바꾼 뒤 설치해요.
```powershell
Remove-Item -Recurse -Force node_modules, pnpm-lock.yaml
```
```powershell
pnpm install
```

---

## Step 2. 설정 파일 가져오기 (`nextjs-example`에서 복사)

```powershell
Copy-Item ..\nextjs-example\eslint.config.mjs, ..\nextjs-example\pnpm-workspace.yaml .
```
```powershell
Remove-Item vite.config.ts, index.html, tsconfig.app.json, tsconfig.node.json, eslint.config.js, src\main.tsx, src\routeTree.gen.ts
```
```powershell
Remove-Item -Recurse -Force src\routes, .tanstack, dist
```

### 📄 `next.config.ts` (새 파일)

**주석 버전**
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // nextjs-example과 같은 기본 설정 (Next.js 16.4 기본값)
  cacheComponents: true,
  partialPrefetching: true,

  // 🆕 TMDB 포스터 이미지를 next/image로 쓸 수 있도록 허용 목록에 등록해요
  // (워크북 5.1과 같은 원리, 주소만 image.tmdb.org로 바꿨어요)
  images: {
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }],
  },

  // Tailwind를 Next.js(Turbopack)에서 쓰기 위한 설정
  // 기존 vite.config.ts의 tailwindcss() 플러그인 역할이에요
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```

**전체 코드**
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```

### 📄 `tsconfig.json` (전체 교체)

`nextjs-example/tsconfig.json`과 같고, **`paths` 한 줄만** 달라요. UMCine는 코드가 `src` 안에 있기 때문이에요.

**주석 버전** (`tsconfig.json`은 주석을 허용해요)
```jsonc
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    // Next.js 전용 타입 검사 도우미
    "plugins": [{ "name": "next" }],
    "paths": {
      // 예제는 "./*" 였지만 UMCine는 src 폴더를 쓰니까 "./src/*"
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

**전체 코드**
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

### 📄 `.gitignore` (맨 아래에 추가)
```gitignore
# next.js
/.next/
/out/
next-env.d.ts
*.tsbuildinfo
```

---

## Step 3. 환경 변수 바꾸기

> 🧒 Vite는 `VITE_`로 시작하는 이름만 브라우저에 보내 줬어요. Next.js는 **`NEXT_PUBLIC_`**으로 시작하는 이름만 브라우저에 보내 줘요. 읽는 방법도 `import.meta.env` → **`process.env`**로 바뀌어요.

### 📄 `.env.local` (값은 그대로, **이름만** 바꿔요)
```
NEXT_PUBLIC_TMDB_API_BASE_URL=https://api.themoviedb.org/3
NEXT_PUBLIC_TMDB_ACCESS_TOKEN=(기존 토큰 그대로)
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```
> ⚠️ `.env.local`은 git에 올라가지 않아요(`.gitignore`의 `*.local`). 토큰은 미션 기록에도 적지 마세요.
>
> 💡 `NEXT_PUBLIC_`이 붙은 값은 **브라우저에 공개**돼요. UMCine는 `useQuery`로 브라우저에서 TMDB를 직접 부르기 때문에 Vite 때와 똑같이 공개된 상태예요. 더 안전하게 하려면 TMDB 요청을 Server Component나 Route Handler로 옮기고, 접두사 없는 `TMDB_ACCESS_TOKEN`을 쓰면 돼요. (이번 미션 범위 밖)

### 📄 `src/config/env.ts`

**주석 버전**
```ts
// ✏️ import.meta.env.VITE_xxx → process.env.NEXT_PUBLIC_xxx
// Next.js는 빌드할 때 이 자리에 실제 값을 끼워 넣어요.
// 그래서 process.env["NEXT_" + "PUBLIC..."]처럼 조립하면 안 되고, 이름을 통째로 적어야 해요.
const tmdbApiBaseUrl = process.env.NEXT_PUBLIC_TMDB_API_BASE_URL;
const tmdbAccessToken = process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN;

if (!tmdbApiBaseUrl || !tmdbAccessToken) {
  throw new Error("TMDB 환경 변수가 필요해요.");
}

export const env = {
  tmdbApiBaseUrl,
  tmdbAccessToken,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "",
};
```

**전체 코드**
```ts
const tmdbApiBaseUrl = process.env.NEXT_PUBLIC_TMDB_API_BASE_URL;
const tmdbAccessToken = process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN;

if (!tmdbApiBaseUrl || !tmdbAccessToken) {
  throw new Error("TMDB 환경 변수가 필요해요.");
}

export const env = {
  tmdbApiBaseUrl,
  tmdbAccessToken,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "",
};
```

---

## Step 4. 폴더 정리하기 (`pages` 함정 피하기)

```powershell
git mv src/pages src/screens
```
```powershell
New-Item -ItemType Directory -Force src\app
```
```powershell
git mv src/index.css src/app/globals.css
```
```powershell
git rm src/screens/movies/movie-card.tsx src/components/layout/root-layout.tsx
```

`src/index.css`(→ `globals.css`) 내용은 `@import "tailwindcss";` 한 줄 그대로예요.

---

## Step 5. 앱의 뼈대 만들기 (`main.tsx` + `__root.tsx` 대신)

> 🧒 Vite에서는 `main.tsx`가 **현관문**이었어요. `index.html`의 `<div id="root">`를 찾아서 앱을 붙였죠. Next.js에서는 **`app/layout.tsx`가 현관문**이고, `<html>`과 `<body>`를 직접 그려요.

### 📄 `src/app/providers.tsx` (새 파일)

`main.tsx`에서 하던 일(QueryClient 만들기, Devtools)을 옮겨요. `QueryClientProvider`는 React Context를 쓰기 때문에 **Client Component**여야 해요.

**주석 버전**
```tsx
// QueryClientProvider는 Context(상태)를 쓰기 때문에 브라우저 쪽 컴포넌트여야 해요
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useAuthStore } from "../stores/auth-store";

const ONE_MINUTE = 60 * 1000;

export function Providers({ children }: { children: ReactNode }) {
  // ✏️ main.tsx에서는 파일 맨 위에서 new QueryClient()를 한 번 만들었어요.
  // 서버는 여러 사용자의 요청을 처리하니까 모듈 맨 위에 두면 사용자끼리 캐시를 공유할 위험이 있어요.
  // useState(() => ...)로 만들면 컴포넌트마다 딱 한 번만 만들어져요.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: ONE_MINUTE } },
      }),
  );

  // 🆕 브라우저에 도착한 "뒤에" localStorage에서 로그인 토큰을 꺼내요 (Step 7 참고)
  // useEffect는 서버에서 실행되지 않아요 → localStorage를 안전하게 쓸 수 있어요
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

**전체 코드**
```tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useAuthStore } from "../stores/auth-store";

const ONE_MINUTE = 60 * 1000;

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: ONE_MINUTE } },
      }),
  );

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

### 📄 `src/app/layout.tsx` (새 파일)

**주석 버전**
```tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
// 기존 main.tsx의 import "./index.css" 역할
import "./globals.css";

// 🆕 index.html의 <title>umcine</title>, <link rel="icon">을 옮겼어요
// Server Component라서 metadata를 export할 수 있어요 (워크북 5.4)
export const metadata: Metadata = {
  title: {
    default: "UMCine", // 페이지에서 title을 안 정하면 이 값
    template: "%s | UMCine", // 페이지가 "로그인"이라고 하면 → "로그인 | UMCine"
  },
  description: "TMDB 영화 정보를 보고 즐겨찾기와 평점을 남기는 UMCine",
  icons: { icon: "/favicon.svg" },
};

// 이 파일은 "use client"가 없어요 → Server Component
// Client Component인 Providers를 "감싸는 용도"로 쓰는 건 괜찮아요
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // 한국어 사이트라서 lang="ko" (브라우저 자동 번역 팝업도 줄어요)
    <html lang="ko">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

**전체 코드**
```tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UMCine",
    template: "%s | UMCine",
  },
  description: "TMDB 영화 정보를 보고 즐겨찾기와 평점을 남기는 UMCine",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

### 📄 `src/app/not-found.tsx` (새 파일)

**주석 버전**
```tsx
// ✏️ __root.tsx의 notFoundComponent → Next.js는 not-found.tsx 파일 이름으로 정해요
// Link: TanStack의 to= 대신 href= 를 써요
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-20 text-center">
      <h1 className="text-3xl font-bold">페이지를 찾을 수 없어요.</h1>
      <Link className="mt-6 inline-block underline" href="/">
        영화 목록으로 돌아가기
      </Link>
    </main>
  );
}
```

**전체 코드**
```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-20 text-center">
      <h1 className="text-3xl font-bold">페이지를 찾을 수 없어요.</h1>
      <Link className="mt-6 inline-block underline" href="/">
        영화 목록으로 돌아가기
      </Link>
    </main>
  );
}
```

---

## Step 6. 라우트 파일 옮기기 (`src/routes` → `src/app`)

### 대응표
| TanStack Router (삭제) | Next.js (새로 만들기) | 주소 |
|---|---|---|
| `routes/__root.tsx` + `components/layout/root-layout.tsx` | `app/layout.tsx` + `app/(main)/layout.tsx` | 공통 |
| `routes/index.tsx` | `app/(main)/page.tsx` | `/` |
| `routes/search.tsx` (`validateSearch`) | `app/(main)/search/page.tsx` | `/search` |
| `routes/movies.$movieId.tsx` | `app/(main)/movies/[movieId]/page.tsx` | `/movies/:id` |
| `routes/login.tsx` (`beforeLoad`) | `app/(auth)/login/layout.tsx` + `page.tsx` | `/login` |
| `routes/signup.tsx` | `app/(auth)/signup/page.tsx` | `/signup` |
| `routes/(protected)/_authenticated/route.tsx` (`beforeLoad`) | `app/(auth)/my-page/layout.tsx` | |
| `routes/(protected)/_authenticated/my-page/index.tsx` | `app/(auth)/my-page/page.tsx` | `/my-page` |
| `routes/(protected)/_authenticated/my-page/edit.tsx` | `app/(auth)/my-page/edit/page.tsx` | `/my-page/edit` |

> 🧒 **라우트 그룹 `(이름)`**: 괄호 폴더는 **주소에 안 나타나는 "반 나누기"**예요. 예전 `root-layout.tsx`는 `AUTH_PATHS` 배열로 "이 주소는 빨간 헤더, 저 주소는 흰 헤더"를 일일이 비교했어요. 이제는 폴더를 `(main)`반과 `(auth)`반으로 나누면 각 반의 `layout.tsx`가 알아서 적용돼요.

### 📄 `src/app/(main)/layout.tsx` (새 파일)

**주석 버전**
```tsx
import type { ReactNode } from "react";
import { Header } from "../../components/layout/header";

// ✏️ 기존 root-layout.tsx에서 바뀐 점
//  - useRouterState + AUTH_PATHS 비교 → 삭제 (라우트 그룹이 대신해요)
//  - <Outlet /> → {children}
//  - "use client" 없음 → Server Component (Header만 Client Component)
export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh min-w-80 bg-[#111] font-sans text-white">
      <Header />
      {children}
      <footer className="border-t border-[#333] px-6 py-8 text-center text-sm text-[#888]">
        {/* 작은 SVG 로고라 최적화할 필요가 없어서 img를 그대로 써요 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="mx-auto mb-3 h-4"
          src="/images/logos/tmdb-logo.svg"
          alt="TMDB 로고"
        />
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
    </div>
  );
}
```

**전체 코드**
```tsx
import type { ReactNode } from "react";
import { Header } from "../../components/layout/header";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh min-w-80 bg-[#111] font-sans text-white">
      <Header />
      {children}
      <footer className="border-t border-[#333] px-6 py-8 text-center text-sm text-[#888]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="mx-auto mb-3 h-4"
          src="/images/logos/tmdb-logo.svg"
          alt="TMDB 로고"
        />
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
    </div>
  );
}
```

### 📄 `src/app/(main)/page.tsx` (새 파일)

**주석 버전**
```tsx
// ✏️ routes/index.tsx의 createFileRoute("/")({ component: MovieListPage }) 대신
// app/(main)/page.tsx 파일 위치 자체가 "/" 주소예요
import { MovieListPage } from "../../screens/movies/movie-list-page";

// page.tsx는 Server Component로 두고, 화면(Client Component)을 불러와 보여 주기만 해요
export default function HomePage() {
  return <MovieListPage />;
}
```

**전체 코드**
```tsx
import { MovieListPage } from "../../screens/movies/movie-list-page";

export default function HomePage() {
  return <MovieListPage />;
}
```

### 📄 `src/app/(main)/search/page.tsx` (새 파일)

**주석 버전**
```tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "../../../screens/movies/search-page";

// 🆕 탭 제목: "영화 검색 | UMCine" (layout의 template이 붙어요)
export const metadata: Metadata = {
  title: "영화 검색",
};

export default function SearchRoutePage() {
  return (
    // ⚠️ SearchPage 안에서 useSearchParams()로 ?query= 값을 읽어요.
    // 주소의 ?query= 값은 "요청이 와야" 알 수 있어요 → Suspense 안에 둬야 해요 (워크북 2.4와 같은 이유)
    // 없으면 빌드할 때 "useSearchParams() should be wrapped in a suspense boundary" 오류가 나요
    <Suspense
      fallback={<p className="py-20 text-center">검색 화면을 준비하는 중이에요.</p>}
    >
      <SearchPage />
    </Suspense>
  );
}
```

**전체 코드**
```tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "../../../screens/movies/search-page";

export const metadata: Metadata = {
  title: "영화 검색",
};

export default function SearchRoutePage() {
  return (
    <Suspense
      fallback={<p className="py-20 text-center">검색 화면을 준비하는 중이에요.</p>}
    >
      <SearchPage />
    </Suspense>
  );
}
```

### 📄 `src/app/(main)/movies/[movieId]/page.tsx` (새 파일)

**주석 버전**
```tsx
import { Suspense } from "react";
import { MovieDetailPage } from "../../../../screens/movies/movie-detail-page";

// [movieId] 폴더 = 빈칸. /movies/862 → movieId: "862"
interface MovieDetailRoutePageProps {
  params: Promise<{ movieId: string }>;
}

// 바깥 컴포넌트: 안내판(Suspense)만 세워요 — 워크북 2.4 Suspense 방식과 똑같은 구조
export default function MovieDetailRoutePage({
  params,
}: MovieDetailRoutePageProps) {
  return (
    <Suspense
      fallback={<p className="py-20 text-center">영화 정보를 불러오는 중이에요.</p>}
    >
      <MovieDetailScreen params={params} />
    </Suspense>
  );
}

// 안쪽 컴포넌트(서버): 상자(params)를 열어서 movieId를 꺼내요
async function MovieDetailScreen({ params }: MovieDetailRoutePageProps) {
  const { movieId } = await params;

  // ✏️ 예전에는 MovieDetailPage 안에서 useParams({ from: "/movies/$movieId" })로 읽었어요.
  // 이제는 서버가 꺼낸 값을 props로 넘겨줘요 → 화면 컴포넌트는 라우터를 몰라도 돼요
  return <MovieDetailPage movieIdParam={movieId} />;
}
```

**전체 코드**
```tsx
import { Suspense } from "react";
import { MovieDetailPage } from "../../../../screens/movies/movie-detail-page";

interface MovieDetailRoutePageProps {
  params: Promise<{ movieId: string }>;
}

export default function MovieDetailRoutePage({
  params,
}: MovieDetailRoutePageProps) {
  return (
    <Suspense
      fallback={<p className="py-20 text-center">영화 정보를 불러오는 중이에요.</p>}
    >
      <MovieDetailScreen params={params} />
    </Suspense>
  );
}

async function MovieDetailScreen({ params }: MovieDetailRoutePageProps) {
  const { movieId } = await params;

  return <MovieDetailPage movieIdParam={movieId} />;
}
```

### 📄 `src/app/(auth)/login/layout.tsx` (새 파일)

**주석 버전**
```tsx
import type { ReactNode } from "react";
import { GuestOnlyLayout } from "../../../components/layout/guest-only-layout";

// ✏️ routes/login.tsx의 beforeLoad(로그인했으면 / 로 이동)를 대신해요
// 실제 확인은 Client Component인 GuestOnlyLayout이 해요 (Step 7)
export default function LoginLayout({ children }: { children: ReactNode }) {
  return <GuestOnlyLayout>{children}</GuestOnlyLayout>;
}
```

**전체 코드**
```tsx
import type { ReactNode } from "react";
import { GuestOnlyLayout } from "../../../components/layout/guest-only-layout";

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <GuestOnlyLayout>{children}</GuestOnlyLayout>;
}
```

### 📄 `src/app/(auth)/login/page.tsx` · `signup/page.tsx` · `my-page/page.tsx` · `my-page/edit/page.tsx` (새 파일 4개)

네 파일 모두 **같은 모양**이에요. 화면 컴포넌트와 제목만 달라요.

**주석 버전** (`login/page.tsx`)
```tsx
import type { Metadata } from "next";
import { LoginPage } from "../../../screens/auth/login-page";

// 🆕 탭 제목: "로그인 | UMCine"
// page.tsx에 "use client"가 없어서 metadata를 쓸 수 있어요 (워크북 3단원 Q&A)
export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginRoutePage() {
  return <LoginPage />;
}
```

**전체 코드**

`src/app/(auth)/login/page.tsx`
```tsx
import type { Metadata } from "next";
import { LoginPage } from "../../../screens/auth/login-page";

export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginRoutePage() {
  return <LoginPage />;
}
```

`src/app/(auth)/signup/page.tsx`
```tsx
import type { Metadata } from "next";
import { SignupPage } from "../../../screens/auth/signup-page";

export const metadata: Metadata = {
  title: "회원가입",
};

export default function SignupRoutePage() {
  return <SignupPage />;
}
```

`src/app/(auth)/my-page/page.tsx`
```tsx
import type { Metadata } from "next";
import { MyPage } from "../../../screens/members/my-page";

export const metadata: Metadata = {
  title: "내 정보",
};

export default function MyPageRoutePage() {
  return <MyPage />;
}
```

`src/app/(auth)/my-page/edit/page.tsx` (폴더가 한 단계 깊어서 `../` 가 하나 더 있어요)
```tsx
import type { Metadata } from "next";
import { EditMyPage } from "../../../../screens/members/edit-my-page";

export const metadata: Metadata = {
  title: "내 정보 수정",
};

export default function EditMyPageRoutePage() {
  return <EditMyPage />;
}
```

### 📄 `src/app/(auth)/my-page/layout.tsx` (새 파일)

**주석 버전**
```tsx
import type { ReactNode } from "react";
import { AuthenticatedLayout } from "../../../components/layout/authenticated-layout";

// ✏️ _authenticated/route.tsx의 beforeLoad(로그인 안 했으면 /login)를 대신해요
// my-page 폴더 아래(/my-page, /my-page/edit) 전체에 적용돼요
export default function MyPageLayout({ children }: { children: ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
```

**전체 코드**
```tsx
import type { ReactNode } from "react";
import { AuthenticatedLayout } from "../../../components/layout/authenticated-layout";

export default function MyPageLayout({ children }: { children: ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
```

---

## Step 7. 브라우저 API가 서버에서 실행되지 않게 하기 ⭐ 미션 핵심

### 왜 문제가 되나요?
> 🧒 TanStack Router 시절의 `beforeLoad`는 **브라우저에서만** 실행됐어요. 그래서 `alert()`이나 localStorage 안의 토큰을 마음껏 썼어요.
> Next.js는 **서버가 먼저 HTML을 그려요.** 서버에는 `alert`도 `localStorage`도 없어요.
>
> 1. 서버: "토큰? 모르겠는데… 로그아웃 화면으로 그릴게" → `로그인` 버튼
> 2. 브라우저: localStorage를 보니 토큰이 있네 → `마이페이지` 버튼
> 3. React: "서버 그림이랑 다르잖아!" → **Hydration 오류** 💥

### 해결 전략
1. zustand가 **처음엔 localStorage를 읽지 않게**(`skipHydration`) 해서, 서버와 브라우저의 첫 화면을 똑같이 "로그아웃 상태"로 맞춰요.
2. 브라우저에 도착한 **뒤에**(`useEffect`) localStorage를 읽어요. (`providers.tsx`의 `rehydrate()`)
3. 다 읽었는지 알려 주는 `hasHydrated` 깃발을 만들어요. 로그인 확인은 **깃발이 올라간 뒤에만** 해요.
4. `alert()`과 페이지 이동은 `useEffect` 안에서만 해요.

### 📄 `src/stores/auth-store.ts`

**주석 버전**
```ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AuthStore {
  accessToken: string | null;
  // 🆕 "localStorage에서 토큰을 다 읽었어요" 깃발
  hasHydrated: boolean;
  setAccessToken: (accessToken: string | null) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      accessToken: null,
      hasHydrated: false, // 🆕 처음엔 아직 안 읽었어요
      setAccessToken: (accessToken) => set({ accessToken }),
    }),
    {
      name: "umcine-auth-store",
      // () => localStorage 는 "나중에 필요할 때 꺼내 줘"라는 함수라서
      // 이 줄 자체는 서버에서 바로 localStorage를 만지지 않아요
      storage: createJSONStorage(() => localStorage),
      // 토큰만 저장해요 (hasHydrated는 저장 안 함)
      partialize: (state) => ({ accessToken: state.accessToken }),
      // 🆕 자동으로 localStorage를 읽지 마세요 → providers.tsx의 useEffect에서 직접 읽어요
      skipHydration: true,
      // 🆕 다 읽고 나면 깃발을 올려요
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hasHydrated: true });
      },
    },
  ),
);
```

**전체 코드**
```ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AuthStore {
  accessToken: string | null;
  hasHydrated: boolean;
  setAccessToken: (accessToken: string | null) => void;
}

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
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hasHydrated: true });
      },
    },
  ),
);
```

### 📄 `src/components/layout/authenticated-layout.tsx` (전체 교체)

**주석 버전**
```tsx
// 🆕 useEffect, useRouter, alert를 쓰니까 Client Component
"use client";

import { useEffect, type ReactNode } from "react";
// ✏️ @tanstack/react-router의 Navigate, Outlet → next/navigation의 useRouter
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/auth-store";

// ✏️ <Outlet /> 대신 children을 props로 받아요
export function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  // ✏️ beforeLoad의 alert + redirect를 옮겼어요
  // useEffect 안이라서 서버에서는 절대 실행되지 않아요
  useEffect(() => {
    // 깃발(hasHydrated)이 올라가기 전에는 "토큰이 없는 건지, 아직 안 읽은 건지" 몰라요
    // → 꼭 다 읽은 뒤에만 판단해요. 안 그러면 로그인한 사람도 /login으로 쫓겨나요
    if (hasHydrated && !accessToken) {
      alert("로그인이 필요한 페이지예요.");
      router.replace("/login"); // replace: 뒤로 가기로 다시 이 페이지에 못 오게
    }
  }, [hasHydrated, accessToken, router]);

  // 확인이 끝나기 전에는 아무것도 안 보여 줘요 (마이페이지 내용이 잠깐 보이는 것 방지)
  if (!hasHydrated || !accessToken) {
    return null;
  }

  return children;
}
```

**전체 코드**
```tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/auth-store";

export function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      alert("로그인이 필요한 페이지예요.");
      router.replace("/login");
    }
  }, [hasHydrated, accessToken, router]);

  if (!hasHydrated || !accessToken) {
    return null;
  }

  return children;
}
```

### 📄 `src/components/layout/guest-only-layout.tsx` (새 파일)

**주석 버전**
```tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/auth-store";

// routes/login.tsx의 beforeLoad: "이미 로그인했으면 / 로 보내기"를 옮겼어요
export function GuestOnlyLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hasHydrated && accessToken) {
      router.replace("/");
    }
  }, [hasHydrated, accessToken, router]);

  // 로그인 폼은 비로그인 상태가 기본이라 바로 보여 줘요
  return children;
}
```

**전체 코드**
```tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/auth-store";

export function GuestOnlyLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hasHydrated && accessToken) {
      router.replace("/");
    }
  }, [hasHydrated, accessToken, router]);

  return children;
}
```

### 다른 브라우저 API는 괜찮은가요?
| 코드 | 위치 | 서버에서 실행되나요? |
|---|---|---|
| `alert()` (mutation의 `onSuccess`/`onError`) | `hooks/use-*.ts` | ❌ 버튼 클릭 이후에만 실행돼요 |
| `alert()`, `confirm()` | `bookmark-button.tsx`, `rating-panel.tsx`, `signup-page.tsx`의 이벤트 핸들러 | ❌ 클릭 이후에만 실행돼요 |
| `useAuthStore.getState()` | `api/auth-api.ts`의 ky `beforeRequest` | ❌ `useQuery`/`useMutation`은 브라우저에서만 요청해요 |
| `atob()` | `utils/members/get-member-id.ts` | ⭕ 렌더 중에도 불리지만 Node.js에도 `atob`가 있어서 괜찮아요. 서버에서는 토큰이 `null`이라 바로 `return null` 해요. |
| `localStorage` | `stores/bookmark-store.ts`, `utils/bookmark-storage.ts` | 지금은 어디서도 import하지 않아서 실행되지 않아요. 나중에 쓸 거면 auth-store처럼 `skipHydration`을 적용하거나 `useEffect`·핸들러 안에서만 호출해요. |

---

## Step 8. TanStack Router API → Next.js API 교체 (나머지 파일)

### 한눈에 보는 교체표
| TanStack Router | Next.js |
|---|---|
| `import { Link } from "@tanstack/react-router"` | `import Link from "next/link"` (**default import**) |
| `<Link to="/">` | `<Link href="/">` |
| `<Link to="/movies/$movieId" params={{ movieId: String(id) }}>` | ``<Link href={`/movies/${id}`}>`` |
| `<Link to="/search" search={{}}>` | `<Link href="/search">` |
| `const navigate = useNavigate()` → `navigate({ to: "/login" })` | `const router = useRouter()` → `router.push("/login")` (`next/navigation`) |
| `useSearch({ from: "/search" })` | `useSearchParams().get("query")` |
| `navigate({ search: { query } })` | ``router.push(`/search?query=${encodeURIComponent(query)}`)`` |
| `useParams({ from: "/movies/$movieId" })` | 페이지의 `params`를 props로 전달 |
| `<Outlet />` | `{children}` |

> ⚠️ `useRouter`는 반드시 **`next/navigation`**에서 가져와요. `next/router`는 예전 Pages Router용이라 App Router에서는 오류가 나요.

### `"use client"`는 어디에 붙이나요?
> 🧒 **"서버 파일(page.tsx, layout.tsx)이 직접 import하는 파일 중에서, 훅(useState, useQuery, useRouter…)이나 onClick을 쓰는 파일"**에만 붙이면 돼요. 그 파일이 import하는 하위 컴포넌트는 자동으로 Client Component가 돼요. (워크북 3단원: "해당 파일에서 import해 사용하는 컴포넌트도 클라이언트 코드에 포함돼요")

| 파일 | `"use client"` | 이유 |
|---|---|---|
| `screens/auth/login-page.tsx`, `signup-page.tsx` | ✅ 추가 | `page.tsx`가 import하고, `useState`·`useMutation`을 써요 |
| `screens/members/my-page.tsx`, `edit-my-page.tsx` | ✅ 추가 | `useQuery`, `useRouter` |
| `screens/movies/movie-list-page.tsx`, `movie-detail-page.tsx`, `search-page.tsx` | ✅ 추가 | `useQuery`, `useSearchParams` |
| `components/layout/header.tsx` | ✅ 추가 | 서버 파일인 `(main)/layout.tsx`가 import하고, zustand·`useQuery`를 써요 |
| `components/layout/authenticated-layout.tsx`, `guest-only-layout.tsx` | ✅ 추가 | 서버 파일인 `layout.tsx`가 import해요 |
| `app/providers.tsx` | ✅ 추가 | Context, `useState` |
| `bookmark-button.tsx`, `rating-panel.tsx`, `movie-card.tsx`, `favorite-list.tsx`, `auth-layout.tsx`, `member-api-panel.tsx`, `hooks/*` | ❌ 필요 없음 | Client Component(screens)만 import해서 자동으로 클라이언트 코드가 돼요 |

### 📄 `src/components/layout/header.tsx` (전체)

**주석 버전**
```tsx
// 🆕 (main)/layout.tsx(서버)가 직접 import하고, zustand·useQuery를 써요 → Client Component
"use client";

// ✏️ import { Link } from "@tanstack/react-router" → default import
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "../../api/members/me";
import { useAuthStore } from "../../stores/auth-store";

export function Header() {
  // 서버와 브라우저의 첫 렌더에서는 둘 다 null → "로그인" 버튼 (Hydration 오류 없음)
  // rehydrate 후 토큰이 있으면 → "마이페이지" 버튼으로 바뀌어요
  const accessToken = useAuthStore((state) => state.accessToken);
  const meQuery = useQuery({
    queryKey: ["members", "me"],
    queryFn: getMe,
    enabled: Boolean(accessToken),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return (
    <header className="sticky top-0 z-50 border-b border-[#333] bg-[#171717]/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-6">
        {/* ✏️ to="/" → href="/" */}
        <Link
          className="text-[26px] font-extrabold text-[#f42b45] no-underline"
          href="/"
        >
          UMCine
        </Link>

        <nav className="flex items-center gap-6" aria-label="주요 메뉴">
          <Link
            className="text-base font-medium text-white no-underline transition-colors hover:text-[#f42b45]"
            href="/"
          >
            영화
          </Link>

          {/* ✏️ to="/search" search={{}} → href="/search" (검색어 없는 주소) */}
          <Link
            className="text-base font-medium text-white no-underline transition-colors hover:text-[#f42b45]"
            href="/search"
          >
            검색
          </Link>

          {!accessToken ? (
            <Link href="/login">로그인</Link>
          ) : meQuery.isLoading ? (
            <span className="h-10 w-24 animate-pulse rounded-lg bg-gray-200" />
          ) : (
            <Link href="/my-page">마이페이지</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
```

**전체 코드**
```tsx
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "../../api/members/me";
import { useAuthStore } from "../../stores/auth-store";

export function Header() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const meQuery = useQuery({
    queryKey: ["members", "me"],
    queryFn: getMe,
    enabled: Boolean(accessToken),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return (
    <header className="sticky top-0 z-50 border-b border-[#333] bg-[#171717]/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-6">
        <Link
          className="text-[26px] font-extrabold text-[#f42b45] no-underline"
          href="/"
        >
          UMCine
        </Link>

        <nav className="flex items-center gap-6" aria-label="주요 메뉴">
          <Link
            className="text-base font-medium text-white no-underline transition-colors hover:text-[#f42b45]"
            href="/"
          >
            영화
          </Link>

          <Link
            className="text-base font-medium text-white no-underline transition-colors hover:text-[#f42b45]"
            href="/search"
          >
            검색
          </Link>

          {!accessToken ? (
            <Link href="/login">로그인</Link>
          ) : meQuery.isLoading ? (
            <span className="h-10 w-24 animate-pulse rounded-lg bg-gray-200" />
          ) : (
            <Link href="/my-page">마이페이지</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
```

### 📄 `src/components/bookmark-button.tsx` (전체)

**주석 버전**
```tsx
// ✏️ useNavigate(@tanstack/react-router) → useRouter(next/navigation)
import { useRouter } from "next/navigation";
import {
  useFavoriteStatusQuery,
  useToggleFavoriteMutation,
} from "../hooks/use-favorites";
import { useAuthStore } from "../stores/auth-store";
import { cn } from "../utils/cn";

interface BookmarkButtonProps {
  movieId: number;
  movieTitle?: string;
  className?: string;
}

// "use client"가 없어도 돼요: Client Component(screens)에서만 import하기 때문이에요
export function BookmarkButton({
  movieId,
  movieTitle,
  className,
}: BookmarkButtonProps) {
  const router = useRouter(); // ✏️ const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const favoriteStatusQuery = useFavoriteStatusQuery(movieId);
  const toggleFavoriteMutation = useToggleFavoriteMutation(movieId);

  const isBookmarked = favoriteStatusQuery.data ?? false;
  const isBusy =
    favoriteStatusQuery.isLoading || toggleFavoriteMutation.isPending;

  // 클릭 핸들러 안의 alert → 서버에서 실행될 일이 없어요
  function handleClick() {
    if (!accessToken) {
      alert("로그인 후 즐겨찾기를 사용할 수 있어요.");
      router.push("/login"); // ✏️ void navigate({ to: "/login" });
      return;
    }

    if (isBusy) return;
    toggleFavoriteMutation.mutate(isBookmarked);
  }

  return (
    <button
      className={cn(
        "grid size-9 cursor-pointer place-items-center rounded-full border-0 p-0 disabled:cursor-wait disabled:opacity-60",
        isBookmarked ? "bg-[#f42b45]" : "bg-black/65",
        className,
      )}
      type="button"
      aria-label={`${movieTitle} ${isBookmarked ? "즐겨찾기 해제" : "즐겨찾기 추가"}`}
      aria-pressed={isBookmarked}
      disabled={isBusy}
      onClick={handleClick}
    >
      <img
        className="size-[22px]"
        src={
          isBookmarked ? "/icons/bookmark.svg" : "/icons/bookmark-outline.svg"
        }
        alt=""
      />
    </button>
  );
}
```

**전체 코드**
```tsx
import { useRouter } from "next/navigation";
import {
  useFavoriteStatusQuery,
  useToggleFavoriteMutation,
} from "../hooks/use-favorites";
import { useAuthStore } from "../stores/auth-store";
import { cn } from "../utils/cn";

interface BookmarkButtonProps {
  movieId: number;
  movieTitle?: string;
  className?: string;
}

export function BookmarkButton({
  movieId,
  movieTitle,
  className,
}: BookmarkButtonProps) {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const favoriteStatusQuery = useFavoriteStatusQuery(movieId);
  const toggleFavoriteMutation = useToggleFavoriteMutation(movieId);

  const isBookmarked = favoriteStatusQuery.data ?? false;
  const isBusy =
    favoriteStatusQuery.isLoading || toggleFavoriteMutation.isPending;

  function handleClick() {
    if (!accessToken) {
      alert("로그인 후 즐겨찾기를 사용할 수 있어요.");
      router.push("/login");
      return;
    }

    if (isBusy) return;
    toggleFavoriteMutation.mutate(isBookmarked);
  }

  return (
    <button
      className={cn(
        "grid size-9 cursor-pointer place-items-center rounded-full border-0 p-0 disabled:cursor-wait disabled:opacity-60",
        isBookmarked ? "bg-[#f42b45]" : "bg-black/65",
        className,
      )}
      type="button"
      aria-label={`${movieTitle} ${isBookmarked ? "즐겨찾기 해제" : "즐겨찾기 추가"}`}
      aria-pressed={isBookmarked}
      disabled={isBusy}
      onClick={handleClick}
    >
      <img
        className="size-[22px]"
        src={
          isBookmarked ? "/icons/bookmark.svg" : "/icons/bookmark-outline.svg"
        }
        alt=""
      />
    </button>
  );
}
```

### 📄 `src/components/movies/movie-card.tsx` (전체)

**주석 버전**
```tsx
// ✏️ named import → default import
import Link from "next/link";
import type { TmdbMovieListItem } from "../../api/movies/models";
import { getTmdbPosterUrl } from "../../utils/movies/tmdb-image";
import { BookmarkButton } from "../bookmark-button";

interface MovieCardProps {
  movie: TmdbMovieListItem;
}

export default function MovieCard({ movie }: MovieCardProps) {
  // ✏️ const detailParams = { movieId: String(movie.id) };
  //    → Next.js Link는 params를 따로 받지 않아요. 주소를 완성해서 넘겨요
  const detailHref = `/movies/${movie.id}`;

  const posterUrl = getTmdbPosterUrl(movie.poster_path);

  return (
    <article className="min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-[#252525]">
        {/* ✏️ to="/movies/$movieId" params={detailParams} → href={detailHref} */}
        <Link
          className="block size-full"
          href={detailHref}
          aria-label={`${movie.title} 상세 보기`}
        >
          {posterUrl ? (
            <img
              className="block size-full object-cover"
              src={posterUrl}
              alt={`${movie.title} 포스터`}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-sm text-[#aaa]">
              이미지 없음
            </div>
          )}
        </Link>

        <BookmarkButton
          movieId={movie.id}
          movieTitle={movie.title}
          className="absolute right-2.5 top-2.5"
        />
      </div>

      <h2 className="mb-1.5 mt-3 text-base font-bold leading-[1.4]">
        <Link
          className="text-inherit no-underline hover:underline"
          href={detailHref}
        >
          {movie.title}
        </Link>
      </h2>

      <p className="m-0 text-sm text-[#aaa]">{movie.release_date}</p>
    </article>
  );
}
```

**전체 코드**
```tsx
import Link from "next/link";
import type { TmdbMovieListItem } from "../../api/movies/models";
import { getTmdbPosterUrl } from "../../utils/movies/tmdb-image";
import { BookmarkButton } from "../bookmark-button";

interface MovieCardProps {
  movie: TmdbMovieListItem;
}

export default function MovieCard({ movie }: MovieCardProps) {
  const detailHref = `/movies/${movie.id}`;

  const posterUrl = getTmdbPosterUrl(movie.poster_path);

  return (
    <article className="min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-[#252525]">
        <Link
          className="block size-full"
          href={detailHref}
          aria-label={`${movie.title} 상세 보기`}
        >
          {posterUrl ? (
            <img
              className="block size-full object-cover"
              src={posterUrl}
              alt={`${movie.title} 포스터`}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-sm text-[#aaa]">
              이미지 없음
            </div>
          )}
        </Link>

        <BookmarkButton
          movieId={movie.id}
          movieTitle={movie.title}
          className="absolute right-2.5 top-2.5"
        />
      </div>

      <h2 className="mb-1.5 mt-3 text-base font-bold leading-[1.4]">
        <Link
          className="text-inherit no-underline hover:underline"
          href={detailHref}
        >
          {movie.title}
        </Link>
      </h2>

      <p className="m-0 text-sm text-[#aaa]">{movie.release_date}</p>
    </article>
  );
}
```

### 📄 `src/hooks/use-login-mutation.ts` (전체)

**주석 버전**
```ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
// ✏️ useNavigate → useRouter
import { useRouter } from "next/navigation";
import { login } from "../api/auth/login";
import { useAuthStore } from "../stores/auth-store";

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const router = useRouter(); // ✏️ const navigate = useNavigate();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  return useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      // persist가 localStorage에도 저장해 줘요 (브라우저에서 실행되는 시점)
      setAccessToken(response.result.accessToken);
      alert("로그인에 성공했어요.");
      queryClient.invalidateQueries({ queryKey: ["members", "me"] });
      router.push("/"); // ✏️ navigate({ to: "/" });
    },
    onError: () => {
      alert("로그인에 실패했어요. 다시 시도해 주세요.");
    },
  });
}
```

**전체 코드**
```ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { login } from "../api/auth/login";
import { useAuthStore } from "../stores/auth-store";

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  return useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      setAccessToken(response.result.accessToken);
      alert("로그인에 성공했어요.");
      queryClient.invalidateQueries({ queryKey: ["members", "me"] });
      router.push("/");
    },
    onError: () => {
      alert("로그인에 실패했어요. 다시 시도해 주세요.");
    },
  });
}
```

### 📄 `src/hooks/use-signup-mutation.ts` (전체)

**주석 버전**
```ts
import { useMutation } from "@tanstack/react-query";
// ✏️ useNavigate → useRouter
import { useRouter } from "next/navigation";
import { signup } from "../api/members/signup";

export function useSignupMutation() {
  const router = useRouter(); // ✏️ const navigate = useNavigate();

  return useMutation({
    mutationFn: signup,
    onSuccess: (response) => {
      alert(response.message);
      router.push("/login"); // ✏️ void navigate({ to: "/login" });
    },
    onError: () => {
      alert("회원가입에 실패했어요. 다시 시도해 주세요.");
    },
  });
}
```

**전체 코드**
```ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { signup } from "../api/members/signup";

export function useSignupMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: signup,
    onSuccess: (response) => {
      alert(response.message);
      router.push("/login");
    },
    onError: () => {
      alert("회원가입에 실패했어요. 다시 시도해 주세요.");
    },
  });
}
```

---

### 긴 파일은 "바뀌는 줄"만 볼게요

아래 파일들은 100~300줄짜리라 전체를 두 번씩 쓰면 너무 길어요. **표시한 줄만 바꾸고 나머지는 그대로** 두면 돼요.

#### 📄 `src/screens/movies/search-page.tsx`

**주석 버전 (바뀌는 부분)**
```tsx
// 🆕 맨 첫 줄: page.tsx(서버)가 import하고 useState·useQuery를 쓰니까
"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
// ✏️ import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
// ... (나머지 import 그대로)

export function SearchPage() {
  // ✏️ const { query } = useSearch({ from: "/search" });
  //    useSearchParams()는 주소창의 ?query=xxx 를 읽는 도구예요
  //    .get("query")는 값이 없으면 null을 줘요 → 기존 코드와 맞추려고 undefined로 바꿔요
  const searchParams = useSearchParams();
  const query = searchParams.get("query") ?? undefined;
  // ✏️ const navigate = useNavigate({ from: "/search" });
  const router = useRouter();

  // ... (중간 그대로)

  function handleSearch(nextQuery: string) {
    // ✏️ navigate({ search: nextQuery ? { query: nextQuery } : {} });
    //    Next.js는 주소 문자열을 직접 만들어요.
    //    encodeURIComponent: 한글·공백·& 같은 글자를 주소에 안전한 모양으로 바꿔요
    router.push(
      nextQuery ? `/search?query=${encodeURIComponent(nextQuery)}` : "/search",
    );
  }

  // ... (JSX 그대로, 맨 아래 "상세 보기" Link만 수정)
                    <Link
                      className="mt-5 inline-flex rounded-lg bg-[#f42b45] px-4 py-2 font-bold text-white no-underline hover:bg-[#d9233b]"
                      // ✏️ to="/movies/$movieId" params={{ movieId: String(movie.id) }}
                      href={`/movies/${movie.id}`}
                    >
                      상세 보기
                    </Link>
```

**코드만 (바뀌는 부분)**
```tsx
"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
```
```tsx
export function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get("query") ?? undefined;
  const router = useRouter();
```
```tsx
  function handleSearch(nextQuery: string) {
    router.push(
      nextQuery ? `/search?query=${encodeURIComponent(nextQuery)}` : "/search",
    );
  }
```
```tsx
                    <Link
                      className="mt-5 inline-flex rounded-lg bg-[#f42b45] px-4 py-2 font-bold text-white no-underline hover:bg-[#d9233b]"
                      href={`/movies/${movie.id}`}
                    >
```

#### 📄 `src/screens/movies/movie-detail-page.tsx`

**주석 버전 (바뀌는 부분)**
```tsx
// 🆕 맨 첫 줄
"use client";

import { useQuery } from "@tanstack/react-query";
// ✏️ import { Link, useParams } from "@tanstack/react-router";
import Link from "next/link";
// ... (나머지 import 그대로)

// DetailMessage, MovieDetailContent 안의 <Link to="/"> 두 곳 → <Link href="/">

// 🆕 props 타입
interface MovieDetailPageProps {
  movieIdParam: string;
}

// ✏️ export function MovieDetailPage() {
//      const { movieId: movieIdParam } = useParams({ from: "/movies/$movieId" });
//    → 주소에서 직접 꺼내지 않고, page.tsx(서버)가 꺼내서 props로 넘겨줘요
export function MovieDetailPage({ movieIdParam }: MovieDetailPageProps) {
  const movieId = Number(movieIdParam);
  // ... (아래 그대로)
```

**코드만 (바뀌는 부분)**
```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
```
```tsx
interface MovieDetailPageProps {
  movieIdParam: string;
}

export function MovieDetailPage({ movieIdParam }: MovieDetailPageProps) {
  const movieId = Number(movieIdParam);
```

#### 📄 `src/screens/members/edit-my-page.tsx`

**주석 버전 (바뀌는 부분)**
```tsx
"use client"; // 🆕

import { useState, type FormEvent } from "react";
// ✏️ import { Link, useNavigate } from "@tanstack/react-router";
import Link from "next/link";
import { useRouter } from "next/navigation";

// NicknameForm 안
  const router = useRouter(); // ✏️ const navigate = useNavigate();
// ...
        onSuccess: () => {
          router.push("/my-page"); // ✏️ void navigate({ to: "/my-page" });
        },
// ...
        <Link
          href="/my-page" // ✏️ to="/my-page"
```

**코드만 (바뀌는 부분)**
```tsx
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
```
```tsx
  const router = useRouter();
```
```tsx
        onSuccess: () => {
          router.push("/my-page");
        },
```
```tsx
        <Link
          href="/my-page"
```

#### 📄 `src/screens/auth/login-page.tsx` · `signup-page.tsx` · `src/screens/members/my-page.tsx`

세 파일 모두 바뀌는 건 **3가지뿐**이에요.

**주석 버전**
```tsx
"use client"; // 🆕 맨 첫 줄 (page.tsx가 import + useState/useQuery 사용)

// ✏️ import { Link } from "@tanstack/react-router";
import Link from "next/link";

// ✏️ 파일 안의 모든 <Link to="..."> → <Link href="...">
//   login-page:  to="/signup"     → href="/signup"
//   signup-page: to="/login"      → href="/login"
//   my-page:     to="/my-page/edit" → href="/my-page/edit"
```

**코드만**
```tsx
"use client";

import Link from "next/link";
```

#### 📄 `src/screens/movies/movie-list-page.tsx`

맨 첫 줄에 `"use client";`만 추가해요. (`useState`, `useQuery` 사용)

#### 📄 `src/components/layout/auth-layout.tsx` · `src/components/members/favorite-list.tsx` · `src/components/movies/rating-panel.tsx`

**주석 버전**
```tsx
// ✏️ import { Link } from "@tanstack/react-router";
import Link from "next/link";

// auth-layout.tsx: <Link to="/"> <Link to="/search"> <Link to="/my-page"> <Link to="/login"> → 모두 href
// rating-panel.tsx: <Link to="/login"> → <Link href="/login">
// favorite-list.tsx:
//   <Link
//     to="/movies/$movieId"                     ← 삭제
//     params={{ movieId: String(movieId) }}     ← 아래 줄로 교체
//     href={`/movies/${movieId}`}
```

**코드만 (favorite-list.tsx의 Link)**
```tsx
import Link from "next/link";
```
```tsx
      <Link
        href={`/movies/${movieId}`}
        className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"
      >
```

> 💡 `to=`를 `href=`로 바꿀 때 `to="/movies/$movieId"` 줄을 `href="/movies/$movieId"`로 바꾸고 `params` 줄도 `href=`로 바꾸면 **`href`가 두 개**가 돼서 `JSX elements cannot have multiple attributes with the same name` 오류가 나요. 동적 주소는 `to` 줄을 **지우고** `params` 줄을 `href`로 바꿔요.

---

## Step 9. 확인하기

### ① TanStack Router 흔적이 0개인지
```powershell
Get-ChildItem -Recurse src -Include *.ts, *.tsx | Select-String -Pattern "@tanstack/react-router|import.meta.env|createFileRoute"
```
아무것도 안 나오면 성공이에요.

### ② 타입 검사 · lint
```powershell
pnpm exec tsc --noEmit
```
```powershell
pnpm lint
```
- `tsc`: 출력 없이 끝나면 성공이에요.
- `lint`: 오류 0개예요. `<img>` 대신 `next/image`를 쓰라는 **경고**(`@next/next/no-img-element`)는 남을 수 있어요. 경고는 빌드를 막지 않아요.

### ③ 빌드
```powershell
pnpm build
```
아래처럼 나오면 성공이에요. (검증할 때 실제로 나온 결과)
```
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
- `○`: 빌드할 때 미리 만든 페이지예요. 영화 목록·검색 결과는 브라우저에서 `useQuery`로 가져오니까 HTML 뼈대는 미리 만들 수 있어요.
- `◐ /movies/[movieId]`: 헤더·푸터·로딩 화면은 미리 만들고, `movieId`는 요청이 와야 알 수 있어서 그 부분만 요청 때 채워요 (워크북 4.2).

### ④ 브라우저 확인 (백엔드도 켜 둔 상태로)
```powershell
pnpm dev
```
`http://localhost:5173`에서 하나씩 확인해요.

| 확인 | 기대 결과 |
|---|---|
| `/` | 영화 목록, 페이지 버튼 동작 |
| 포스터 클릭 | `/movies/숫자` 상세 페이지 |
| 헤더 "검색" → 검색어 입력 | 주소가 `/search?query=검색어`로 바뀌고 결과 표시 |
| 검색 결과 새로고침 | 검색어가 입력창에 그대로 남아 있음 |
| 로그아웃 상태로 `/my-page` | "로그인이 필요한 페이지예요." 알림 후 `/login` |
| 로그인 | 알림 후 `/`, 헤더가 "마이페이지"로 바뀜 |
| 로그인 상태로 새로고침 | 로그인 유지 |
| 로그인 상태로 `/login` | `/`로 이동 |
| 즐겨찾기 · 평점 · 내 정보 수정 | 기존과 똑같이 동작 |
| 브라우저 탭 제목 | "로그인 \| UMCine", "영화 검색 \| UMCine" 등 |
| 콘솔 | **Hydration 오류 없음** |

> 💡 Hydration 오류가 나는데 `+`/`-` 줄에 코드에 없는 한국어가 보이면, Chrome 자동 번역 때문이에요. 번역을 끄거나 시크릿 창에서 확인해요.

---

## 막히면 확인할 것

| 증상 | 원인 | 해결 |
|---|---|---|
| `/movies/search-page` 같은 이상한 페이지가 생기거나 빌드 오류 | `src/pages` 폴더가 Pages Router로 인식됨 | `src/screens`로 이름 변경 |
| `useSearchParams() should be wrapped in a suspense boundary` | `?query=`는 요청이 와야 알 수 있는 값 | `search/page.tsx`에서 `<Suspense>`로 감싸기 |
| `Uncached data was accessed outside of <Suspense>` (params) | Cache Components 설정에서 `await params`가 Suspense 밖에 있음 | `[movieId]/page.tsx`처럼 Suspense 안쪽 컴포넌트에서 `await` |
| `localStorage is not defined` | 서버에서 localStorage를 읽음 | `useEffect`·이벤트 핸들러 안으로 옮기기, zustand `skipHydration` |
| Hydration failed (헤더 로그인/마이페이지) | 서버(토큰 없음)와 브라우저(토큰 있음)의 첫 화면이 다름 | `skipHydration` + `rehydrate()` |
| 로그인했는데 새로고침하면 `/login`으로 튕김 | localStorage를 읽기 전에 로그인 확인을 함 | `hasHydrated`가 `true`일 때만 확인 |
| 회원 API 요청이 CORS 오류 | Next.js 기본 포트 3000 = 백엔드 포트, CORS는 5173만 허용 | `next dev -p 5173` |
| `TMDB 환경 변수가 필요해요.` | `.env.local` 이름을 안 바꿈 | `VITE_` → `NEXT_PUBLIC_`, 서버 재시작 |
| `JSX elements cannot have multiple attributes with the same name` | `to`와 `params`를 둘 다 `href`로 바꿈 | 동적 주소는 `href` 하나만 |
| `next build` 중 `JavaScript heap out of memory` | 메모리 부족 (C 드라이브 여유 공간이 없으면 가상 메모리도 못 늘어나요) | C 드라이브 공간 확보 후 다시 빌드 |
