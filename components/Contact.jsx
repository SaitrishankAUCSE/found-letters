import { contactEmail } from "@/lib/site";
// Shows a contact line only when NEXT_PUBLIC_CONTACT_EMAIL is set, so nothing half-finished is ever shown.
export default function Contact({ lead = "Questions or reports" }) {
  const e = contactEmail();
  return e ? <p>{lead}: <a href={"mailto:" + e}>{e}</a></p> : null;
}
