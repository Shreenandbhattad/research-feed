import { AccountNav } from "@/components/account/AccountNav";
import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Desktop title="My account" active="settings" closeHref="/">
      <AccountNav settings />
      <SettingsView />
    </Desktop>
  );
}
