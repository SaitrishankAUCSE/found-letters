"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useMe, { refreshMe } from "@/components/useMe";
import Onboarding, { saveOnboarding, dismissOnboarding } from "@/components/Onboarding";

export default function Welcome() {
  const u = useMe(), router = useRouter();
  useEffect(() => { if (u === null) router.replace("/signup"); }, [u, router]);

  if (u === undefined) return (
    <div className="wrap ob-wrap" aria-busy="true" aria-label="Loading">
      <div className="panel ob-panel"><div className="skeleton skeleton-block" style={{ height: 220, borderRadius: 14 }} /></div>
    </div>
  );
  if (u === null) return (
    <div className="wrap"><div className="panel pro-gate">
      <h2>Create your account first</h2>
      <p className="sub">Then tell us a little about what you&apos;re looking for.</p>
      <Link className="btn" href="/signup">Create an account</Link>
    </div></div>
  );

  const toSky = () => { refreshMe(); router.push("/sky"); };
  return (
    <div className="wrap ob-wrap">
      <div className="panel ob-panel">
        <p className="ob-hello">{u.emoji} Welcome, <b>{u.pen}</b>. Thirty seconds, tap only — or skip and explore first.</p>
        <Onboarding
          initial={u.onboarding}
          finishLabel="Save and see the sky"
          onSave={async (answers) => { await saveOnboarding(answers); toSky(); }}
          onSkip={async () => { await dismissOnboarding(); toSky(); }}
        />
      </div>
    </div>
  );
}
