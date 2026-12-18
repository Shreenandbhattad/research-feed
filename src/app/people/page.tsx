import { redirect } from "next/navigation";

export default function PeoplePage() {
  redirect("/search?tab=people");
}
