import { Moved, movedMetadata } from "../../site/moved";

export const metadata = movedMetadata("/docs/getting-started/");

/** For whoever shortens a docs address. */
export default function Docs() {
  return <Moved to="/docs/getting-started/" />;
}
