import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SITE_NAME } from "@/lib/tournament";
import { currentUser, isAdmin } from "@/lib/supabase";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: SITE_NAME,
  description: "Pick every game of the 2026 NCAA men's water polo championship and predict the scores.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            <span className="ball" aria-hidden>●</span> {SITE_NAME}
          </Link>
          <nav>
            <Link href="/bracket">My Bracket</Link>
            <Link href="/live">Live Bracket</Link>
            <Link href="/leaderboard">Leaderboard</Link>
            <Link href="/rules">Rules</Link>
            {isAdmin(user?.email) ? <Link href="/admin">Admin</Link> : null}
            {user ? (
              <form action={signOut}>
                <button className="link">Sign out</button>
              </form>
            ) : (
              <Link href="/login" className="pill">Sign in</Link>
            )}
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          2026 National Collegiate Men&apos;s Water Polo Championship · Canyonview Pool, San Diego · Dec. 4–6. Just for fun, no wagering.
        </footer>
      </body>
    </html>
  );
}
