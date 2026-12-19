import fs from "fs"; import pg from "pg";
const url = process.env.DATABASE_URL;
if (!url) { console.error("Set DATABASE_URL first."); process.exit(1); }
const c = new pg.Client({ connectionString: url, ssl: url.includes("localhost") ? false : true });
await c.connect();
await c.query(fs.readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
await c.query("insert into users(email,pass,pen,emoji) values('seed@local','!','wallkeeper','🌙') on conflict do nothing");
const { rows } = await c.query("select count(*)::int n from letters");
if (!rows[0].n) {
  const seeds = [["kind","I found a single red glove on the bridge. I hope whoever lost it has the other one."],
    ["random","To the person in seat 14C on the night train: you left a book with the last page folded. I finished it. It was good."],
    ["funny","Your neighbor's cat is not lost. It has simply chosen you."],
    ["advice","If you're reading this on a Monday, you're doing better than you think."],
    ["funny","I bought two mangoes today and ate one on the way home. No regrets."],
    ["lonely","It's quiet tonight. If you're up late too, hello from the other side of the screen."]];
  for (const [t, b] of seeds) await c.query("insert into letters(author,body,tag,evergreen) select id,$1,$2,true from users where email='seed@local'", [b, t]);
}
await c.end(); console.log("Database ready.");
