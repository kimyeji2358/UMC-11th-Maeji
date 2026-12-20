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
