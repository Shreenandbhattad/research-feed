import Link from "next/link";
import { GearIcon, UserIcon } from "../icons";

export function AccountNav({ settings = false }: { settings?: boolean }) {
  return (
    <nav aria-label="Account" className="account-nav">
      <Link href="/profile" aria-current={!settings ? "page" : undefined}>
        <UserIcon size={16} />
        Profile
      </Link>
      <Link href="/settings" aria-current={settings ? "page" : undefined}>
        <GearIcon size={16} />
        Settings
      </Link>
    </nav>
  );
}
