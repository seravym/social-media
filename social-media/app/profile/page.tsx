import { Suspense } from "react";
import { ProfileContent } from "./[id]/page";

export default function DefaultProfilePage() {
  return (
    <Suspense fallback={<div className="profile-layout">Memuat profil...</div>}>
      <ProfileContent initialId="seed_user_alice" />
    </Suspense>
  );
}