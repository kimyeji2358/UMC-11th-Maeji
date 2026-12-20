import type { Metadata } from "next";
import { EditMyPage } from "../../../../screens/members/edit-my-page";

export const metadata: Metadata = {
  title: "내 정보 수정",
};

export default function EditMyPageRoutePage() {
  return <EditMyPage />;
}
