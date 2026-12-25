import { redirect } from "next/navigation";

/** Weak topics now sit inside My mistakes. Kept for old links. */
export default function TopicGapsPage() {
  redirect("/study/mistakes");
}
