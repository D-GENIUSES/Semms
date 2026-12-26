import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import "@/components/legal/policy.css";
import { SITE_URL } from "@/lib/seo";

const description = "Senns is a study app for university students, with lessons, past questions, quizzes and study tools for their courses.";
export const metadata: Metadata = { title: "About", description, alternates: { canonical: `${SITE_URL}/about` }, robots: { index: true, follow: true } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

/** Plain description of the app. Google reads this page, without running scripts, when it checks our sign-in screen. */
export default function AboutPage() {
  return <div className="legal-page">
    <header className="legal-header"><Link href="/" aria-label="Senns home"><Logo /></Link><nav aria-label="Legal pages"><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link></nav></header>
    <main id="main" tabIndex={-1} className="legal-main">
      <h1>Senns</h1>
      <p className="legal-intro">{description}</p>
      <section className="legal-section"><h2>What you can do on Senns</h2>
        <p>Choose your department, level and courses, and Senns shows you the lessons, videos, past questions and quizzes for them. It saves your progress, so you can carry on where you stopped.</p>
        <p>You can also practise the questions you got wrong, share a quiz with friends, play quiz battles and learning games, keep a timetable, and work out your CGPA.</p>
        <p>Lecturers can set up classrooms, quizzes and assignments for their own courses.</p>
      </section>
      <section className="legal-section"><h2>Who it is for</h2>
        <p>Senns is made for university students, starting with courses taught at Adeleke University. It is an independent study app and does not replace lectures or official course materials. University names do not mean that a university endorses Senns.</p>
      </section>
      <section className="legal-section"><h2>Signing in with Google</h2>
        <p>You can create an account with your email address or with Google. If you use Google, we receive your name, email address and profile picture. We use them only to sign you in, manage your account and show your profile. We do not ask for access to your Gmail, Drive, calendar or contacts, and we do not sell your information. Our <Link href="/privacy">Privacy Policy</Link> explains this in full.</p>
      </section>
      <section className="legal-section"><h2>Contact</h2>
        <p>Email <a href="mailto:info@senns.app">info@senns.app</a>.</p>
      </section>
    </main>
    <footer className="legal-footer"><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link><Link href="/home">Open Senns</Link></footer>
  </div>;
}
