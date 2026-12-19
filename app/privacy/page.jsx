export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <div className="wrap prose">
      <h1>Privacy</h1>
      <p className="sub">Plain-language summary. Have a lawyer review this before launch and add your contact email.</p>
      <h2>What we store</h2>
      <ul><li>Your email, a hashed password, your pen name and icon.</li><li>The letters you write and the messages in your threads.</li><li>Reports you file, so we can hide harmful letters.</li></ul>
      <h2>What other people see</h2>
      <p>Letters are shown without any name. Your pen name is only revealed to someone when you both choose to keep each other.</p>
      <h2>Cookies and tracking</h2>
      <p>One sign-in cookie keeps you logged in. We use no advertising or analytics trackers.</p>
      <h2>Your choices</h2>
      <p>You can delete your account and everything you wrote from Settings at any time.</p>
      <h2>Who can read messages</h2>
      <p>Administrators of this site can access stored data to handle reports and keep the community safe. Don't share personal details in letters.</p>
    </div>
  );
}
