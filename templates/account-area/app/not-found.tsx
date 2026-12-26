import { Heading, Link } from "glowyx-ui";
import { pages } from "@/content/site";

export default function NotFound() {
  return (
    <main className="grid justify-items-center gap-4 px-4 py-24">
      <Heading level={1}>This page isn't here</Heading>
      <Link href={pages.start.href}>Go to the first page</Link>
    </main>
  );
}
