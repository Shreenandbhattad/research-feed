import type { Metadata } from "next";
import { ProfileView } from "@/components/account/ProfileView";
import { Desktop } from "@/components/desktop/Desktop";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Desktop title="Profile" active="profile" closeHref="/">
      <ProfileView />
    </Desktop>
  );
}
