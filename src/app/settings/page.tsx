import { AccountNav } from "@/components/account/AccountNav";
import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { SettingsView } from "@/components/settings/SettingsView";
import { RELEASES } from "@/lib/changelog/releases";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Desktop title="My account" active="settings" closeHref="/">
      <AccountNav settings />
      <SettingsView version={RELEASES[0]!.version} />
    </Desktop>
  );
}
