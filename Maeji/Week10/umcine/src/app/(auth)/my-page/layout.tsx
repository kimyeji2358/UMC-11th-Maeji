import type { ReactNode } from "react";
import { AuthenticatedLayout } from "../../../components/layout/authenticated-layout";

export default function MyPageLayout({ children }: { children: ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
