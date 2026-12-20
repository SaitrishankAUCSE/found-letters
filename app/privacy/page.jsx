export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <div className="wrap prose">
      <h1>Privacy</h1>
      <p className="sub">Plain-language summary of how Found Letters handles your data.</p>
      <h2>What we store</h2>
      <ul><li>Your email, account credentials, pen name, icon, Stamps, and Gold Stamps.</li><li>The letters you write, your friend list, and private chat messages.</li><li>Reports you file, so we can hide harmful letters.</li></ul>
      <h2>What other people see</h2>
      <p>Letters in the sky are shown without any name. Your pen name is revealed only when you become friends or both choose to keep each other.</p>
      <h2>Private chat security</h2>
      <p>Direct chat is restricted to accepted friends. Database security rules prevent anyone outside the friendship from reading or sending messages, and sent messages cannot be edited by others. Removing a friend immediately revokes chat access.</p>
      <h2>Cookies and tracking</h2>
      <p>We use essential authentication storage to keep you signed in and local preferences for comfort settings. We use no advertising trackers.</p>
      <h2>Your choices</h2>
      <p>You can export your data or delete your account and letters from Settings at any time.</p>
    </div>
  );
}
