import { redirect } from "next/navigation";

/** For whoever shortens a block's address: the list of components has the blocks too. */
export default function Blocks() {
  redirect("/docs/components/");
}
