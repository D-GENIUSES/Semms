import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { SharedStudyPlayer } from "@/components/shared-study-player";
import { SITE_URL } from "@/lib/seo";
import { BRAND_PREVIEW, socialMetadata } from "@/lib/social-preview";
import { studyInvitation } from "@/lib/shared-study";
import { getSharedStudyQuestion } from "@/lib/shared-study-server";
import { getServerSupabase } from "@/lib/supabase/server";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ report?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const question = await getSharedStudyQuestion(token);
  const robots = { index: false, follow: false };
  if (!question) return { title: "Question unavailable", robots, ...socialMetadata("Senns", "Study. Compete. Rise.", `/q/${encodeURIComponent(token)}`) };
  const title = question.topic ? `Can you solve this? · ${question.topic}` : "Can you solve this?";
  const description = studyInvitation(question.topic);
  const url = `${SITE_URL}/q/${token}`;
  const image = { ...BRAND_PREVIEW, url: `${url}/preview?v=2`, alt: "A study question on Senns - Can you solve this?" };
  return {
    title,
    description,
    robots,
    alternates: { canonical: url },
    ...socialMetadata(title, description, `/q/${token}`, image),
  };
}

export default async function SharedStudyPage({ params, searchParams }: Props) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const [question, supabase] = await Promise.all([getSharedStudyQuestion(token), getServerSupabase()]);
  if (!question) notFound();
  const { data } = await supabase.auth.getClaims();
  const host = process.env.NODE_ENV === "development" ? (await headers()).get("host") : null;
  const origin = host ? `http://${host}` : SITE_URL;
  const signInHref = data?.claims.sub ? undefined : `/sign-in?next=${encodeURIComponent(`/q/${token}?report=1`)}`;

  return (
    <div className="standalone-screen shared-question">
      <header className="app-header"><div className="standalone-inner">
        <Link href="/home" aria-label="Senns home"><Logo className="h-9" /></Link>
        <div className="header-account">{signInHref ? <Button asChild size="sm" variant="outline"><Link href="/sign-in">Sign in</Link></Button> : null}</div>
      </div></header>
      <main id="main" className="app-main">
        <h1 className="sr-only">Can you solve this?</h1>
        <SharedStudyPlayer
          key={token}
          question={question}
          token={token}
          link={{ url: `${origin}/q/${token}`, topic: question.topic }}
          signInHref={signInHref}
          startReport={query.report === "1" && !signInHref}
        />
      </main>
    </div>
  );
}
