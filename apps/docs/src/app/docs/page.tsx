import { redirect } from "next/navigation";

/** For whoever shortens a docs address. */
export default function Docs() {
  redirect("/docs/getting-started/");
}
