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
