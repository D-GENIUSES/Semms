import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FullPage } from "@/components/ui/full-page";

export default function SharedQuestionUnavailable() {
  return <FullPage title="This question is unavailable" actions={<Button asChild block><Link href="/home">Keep practising on Senns</Link></Button>}>
    <p>This link may be incorrect or the question may have been withdrawn.</p>
  </FullPage>;
}
