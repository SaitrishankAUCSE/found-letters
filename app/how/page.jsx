export const metadata = { title: "How it works" };
import Link from "next/link";
import Contact from "@/components/Contact";
export default function How() {
  return (
    <div className="wrap prose">
      <h1 className="how-reveal">How Found Letters works</h1>
      <h2 className="how-reveal">Drift, feel, keep</h2>
      <ol>
        <li><b>Write.</b> Pin a short anonymous letter to the sky and pick a mood. Up to three a day.</li>
        <li><b>Find.</b> Browse the sky. Letters that match your moods and words glow. Tap one to catch it and reply.</li>
        <li><b>Keep.</b> You each get three messages. If you both press "Keep each other", pen names are revealed and the chat stays open.</li>
      </ol>
      <h2 className="how-reveal">Community rules</h2>
      <ul>
        <li>Be kind. No insults, harassment or hate.</li>
        <li>No links, emails, phone numbers or real names. Keep everyone anonymous.</li>
        <li>Don't ask for money or favors.</li>
        <li>Use Report if something worries you. Three reports hide a letter automatically.</li>
      </ul>
      <h2 className="how-reveal">Staying safe</h2>
      <ul>
        <li><b>Anonymous first.</b> Letters show no name. Your pen name is revealed only when you both press "Keep each other", or when you become friends.</li>
        <li><b>Never share</b> your real name, phone number, email, address, school or workplace, or send anyone money. If someone asks, that is a reason to report and block them.</li>
        <li><b>Hide</b> a letter to take it out of your sky. <b>Report</b> it if it breaks the rules — it leaves your sky at once, and three reports hide it for everyone. The writer is not told who reported.</li>
        <li><b>Block</b> a person from a letter, a thread or friend chat. Their letters leave your sky, the thread closes, and they can&apos;t catch or reply to your letters or message you. They are not told, and you can undo it in Settings → Safety.</li>
        <li><b>Verified replies only</b> (Settings → Safety) means only members with a verified email can catch new letters you write.</li>
      </ul>
      <Contact lead="Something wrong? Write to us" />
      <div className="row how-reveal" style={{ margin: "26px 0" }}>
        <Link className="btn" href="/sky">Explore the sky</Link>
        <Link className="btn ghost" href="/write">Write a letter</Link>
      </div>
      <p className="warn">If you're in crisis, please reach out to a local helpline or someone you trust. Found Letters is not an emergency service.</p>
    </div>
  );
}
