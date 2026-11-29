import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/session";
import { ProfileContent } from "./[id]/page";

async function SessionProfileLoader() {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  return <ProfileContent initialId={userId} />;
}

export default function MyProfilePage() {
  return (
    <Suspense fallback={<div className="profile-layout">Memuat profil...</div>}>
      <SessionProfileLoader />
    </Suspense>
  );
}