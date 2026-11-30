"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";
import { PLANS } from "@/app/lib/plans";
import { accessiblePlanIds } from "@/app/lib/access";
import AuthButton from "./AuthButton";

export default function NavBar() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [studyHref, setStudyHref] = useState("/dashboard");

  useEffect(() => {
    async function resolveStudy() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      setLoggedIn(!!user);
      if (!user) return;

      // Work out which biology banks this user can actually study
      const { data: subs } = await supabase
        .from("subscriptions")
        .select("plan_id, expires_at")
        .eq("user_id", user.id)
        .eq("status", "active");
      const now = Date.now();
      const owned = (subs || [])
        .filter((s) => !s.expires_at || new Date(s.expires_at).getTime() > now)
        .map((s) => s.plan_id);
      const accessible = accessiblePlanIds({
        email: user.email,
        createdAt: user.created_at,
        ownedPlanIds: owned,
      });

      const studyBoards = Array.from(
        new Set(
          PLANS.filter((p) => p.live && p.subject === "Biology" && accessible.includes(p.id)).map(
            (p) => p.variant
          )
        )
      );

      if (studyBoards.length === 1) setStudyHref(`/study?board=${encodeURIComponent(studyBoards[0])}`);
      else if (studyBoards.length > 1) setStudyHref("/dashboard");
      else setStudyHref("/subscriptions");
    }

    resolveStudy();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setLoggedIn(!!session?.user);
      if (session?.user) resolveStudy();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const linkClass =
    "rounded-full px-4 py-2 text-base font-semibold text-zinc-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700";

  const loggedInLinks = (
    <>
      <Link href={studyHref} className={linkClass} onClick={() => setMenuOpen(false)}>Study</Link>
      <Link href="/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Progress</Link>
      <Link href="/flashcards" className={linkClass} onClick={() => setMenuOpen(false)}>Flashcards</Link>
      <Link href="/tutorials" className={linkClass} onClick={() => setMenuOpen(false)}>Tutorials</Link>
      <Link href="/tips" className={linkClass} onClick={() => setMenuOpen(false)}>Study Tips</Link>
      <Link href="/about" className={linkClass} onClick={() => setMenuOpen(false)}>About</Link>
    </>
  );

  const loggedOutLinks = (
    <>
      <Link href="/about" className={linkClass} onClick={() => setMenuOpen(false)}>About us</Link>
      <Link href="/tutorials" className={linkClass} onClick={() => setMenuOpen(false)}>Tutorials</Link>
      <Link href="/contact" className={linkClass} onClick={() => setMenuOpen(false)}>Contact us</Link>
    </>
  );

  return (
    <nav className="sticky top-0 z-20 border-b border-emerald-100 bg-white/90 shadow-sm shadow-emerald-900/5 backdrop-blur">
      <div className="flex items-center justify-between px-5 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <img src="/logo.png" alt="ALQB" className="h-11 w-auto" />
          <span className="text-2xl font-extrabold tracking-tight text-emerald-700">ALQB</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {loggedIn ? (
            <>
              {loggedInLinks}
              <AuthButton />
            </>
          ) : loggedIn === false ? (
            <>
              {loggedOutLinks}
              <AuthButton />
            </>
          ) : null}
        </div>

        {/* Mobile: avatar always visible + hamburger */}
        {loggedIn !== null && (
          <div className="flex items-center gap-2 md:hidden">
            <AuthButton />
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-emerald-700 transition-colors hover:bg-emerald-50"
              aria-label="Menu"
            >
              <span className="text-3xl leading-none">{menuOpen ? "×" : "☰"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile dropdown: nav links only */}
      {menuOpen && loggedIn !== null && (
        <div className="flex flex-col gap-1 border-t border-emerald-100 px-5 py-3 md:hidden">
          {loggedIn ? loggedInLinks : loggedOutLinks}
        </div>
      )}
    </nav>
  );
}