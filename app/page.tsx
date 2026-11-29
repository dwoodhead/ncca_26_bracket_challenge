import Link from "next/link";
import Countdown from "@/components/Countdown";
import { LOCK_AT, MAX_POINTS_LABEL } from "@/lib/home";

export default function Home() {
  return (
    <section className="hero">
      <p className="eyebrow">2026 National Collegiate Men&apos;s Water Polo Championship</p>
      <h1>NCAA Bracket <span className="accent">Challenge</span> 2026</h1>
      <p className="lead">
        Eight teams. Seven games. Three days of splashing, shooting and skipping shots in San Diego. Call every winner, nail every score, and swim your way to the top of the leaderboard.
      </p>
      <p className="countdown"><Countdown to={LOCK_AT.toISOString()} /></p>
      <div className="cta">
        <Link href="/bracket" className="button">Dive in &amp; make your picks</Link>
        <Link href="/rules" className="button secondary">How the points work</Link>
      </div>
      <div className="facts">
        <div><strong>Dec. 4</strong><span>First round · 3, 5, 7 &amp; 9 p.m. ET</span></div>
        <div><strong>Dec. 5</strong><span>Semifinals · 5 &amp; 7 p.m. ET</span></div>
        <div><strong>Dec. 6</strong><span>Championship · 6 p.m. ET on ESPNU</span></div>
        <div><strong>{MAX_POINTS_LABEL}</strong><span>Points up for grabs. Go get &apos;em.</span></div>
      </div>
    </section>
  );
}
