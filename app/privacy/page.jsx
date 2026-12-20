import Contact from "@/components/Contact";
export const metadata = { title: "Privacy", description: "How Found Letters handles your data." };
export default function Privacy() {
  return (
    <div className="wrap prose">
      <h1>Privacy</h1>
      <p className="sub">A plain-language summary of how Found Letters handles your data. Last updated December 2026.</p>
      <h2>What we store</h2>
      <ul>
        <li>Your email, pen name and icon. Your password is handled by Firebase Authentication and is never visible to us.</li>
        <li>The letters you write, the replies in your threads, your friend list, and private chat messages.</li>
        <li>Your Stamps and Gold Stamps, and the reports you file so harmful letters can be hidden.</li>
        <li>A random anonymous ID that is attached to your letters instead of your account ID.</li>
      </ul>
      <h2>What other people see</h2>
      <p>Letters in the sky show no name, and they carry only the random anonymous ID, which other members cannot connect to your account. Your pen name is revealed to someone only when you both choose to keep each other, or when you become friends. The person running the site can technically see the link between an anonymous ID and an account in the database. It is used only to run the service and to handle reports.</p>
      <h2>Private chat</h2>
      <p>Direct chat is limited to accepted friends. Database security rules check the friendship on every read and every send, and sent messages cannot be edited. If either of you removes the friendship, neither of you can read or send in that chat any more. The messages stay stored until the account is deleted or we remove them.</p>
      <h2>Who processes your data</h2>
      <p>Found Letters runs on Google Firebase (sign-in and database) and Vercel (hosting). They process data on our behalf to deliver the service. We use no advertising or analytics trackers.</p>
      <h2>Cookies and local storage</h2>
      <p>We use only what is essential: sign-in storage from Firebase so you stay logged in, and local settings on your device for comfort options and read markers in chat.</p>
      <h2>Your choices</h2>
      <ul>
        <li>Download a copy of your letters and Stamps from Settings.</li>
        <li>Delete your account from Settings. This removes your profile, pen name and friendships and takes down your unclaimed letters. Messages you already sent in a conversation stay visible to the other person, and the anonymous ID is kept so it can never be reused.</li>
      </ul>
      <h2>Age</h2>
      <p>You must be 16 or older to use Found Letters.</p>
      <Contact lead="Privacy questions" />
    </div>
  );
}
