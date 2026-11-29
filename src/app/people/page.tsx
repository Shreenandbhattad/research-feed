import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { PeopleView } from "@/components/social/PeopleView";

export const metadata: Metadata = { title: "Find people" };

export default function PeoplePage() {
  return (
    <Desktop title="Find people" active="profile" closeHref="/profile">
      <PeopleView />
    </Desktop>
  );
}
