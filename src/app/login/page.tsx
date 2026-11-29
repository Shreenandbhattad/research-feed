import type { Metadata } from "next";
import { LoginView } from "@/components/account/LoginView";
import { Desktop } from "@/components/desktop/Desktop";
import { safeNext } from "@/lib/account/validate";

export const metadata: Metadata = { title: "Sign in" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <Desktop title="Sign in" active="profile" closeHref="/">
      <LoginView next={safeNext(typeof next === "string" ? next : null)} />
    </Desktop>
  );
}
