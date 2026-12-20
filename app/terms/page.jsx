import Contact from "@/components/Contact";
export const metadata = { title: "Terms", description: "The rules for using Found Letters." };
export default function Terms() {
  return (
    <div className="wrap prose">
      <h1>Terms of use</h1>
      <p className="sub">The rules for using Found Letters responsibly. Last updated December 2026.</p>
      <h2>Using the site</h2>
      <p>You must be 16 or older. You are responsible for what you write. Don&apos;t post anything illegal, abusive, hateful, sexual, or that exposes someone&apos;s personal information, and don&apos;t use the site to ask for money or favors.</p>
      <h2>Fair limits</h2>
      <p>To keep the community calm and spam-free, accounts can post up to 3 letters per day and send 1 friend request per day (UTC). Each person gets 3 messages in a letter thread until both choose to keep each other.</p>
      <h2>Stamps and Gold Stamps</h2>
      <p>Stamps are earned by playing the daily games. Gold Stamps are made from Stamps. They have no cash value, cannot be bought with money, cannot be transferred, and may be adjusted or reset if we change how the Post Office works or find abuse.</p>
      <h2>Moderation</h2>
      <p>Letters reported by several members are hidden automatically. We may remove content or close accounts that break these rules. You can remove any friend at any time from Friends or Chat, which ends the private chat for both of you.</p>
      <h2>No guarantees</h2>
      <p>Found Letters is provided as is. We can&apos;t promise uninterrupted uptime or verify who anyone really is, so be careful about what you share. If you are in crisis, please contact a local helpline or someone you trust. Found Letters is not an emergency service.</p>
      <Contact lead="Contact" />
    </div>
  );
}
