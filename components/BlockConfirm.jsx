"use client";
// One honest block confirmation, reused in the catch dialog, My people and
// friend chat. Says exactly what blocking does and that it can be undone.
export default function BlockConfirm({ who = "this person", busy = false, err = "", onCancel, onConfirm }) {
  return (
    <div className="block-confirm" role="alertdialog" aria-label={`Block ${who}?`}>
      <h2>Block {who}?</h2>
      <p className="sub">
        Their letters leave your sky, this thread closes, and they can&apos;t catch or reply to
        your letters or message you. They won&apos;t be told. You can undo this anytime in
        Settings → Safety.
      </p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button type="button" className="btn ghost" disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="button" className="btn danger" disabled={busy} onClick={onConfirm}>
          {busy ? "Blocking…" : "Block"}
        </button>
      </div>
    </div>
  );
}
