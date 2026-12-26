import { Container, Heading, Link, Text } from "glowyx-ui";
import { pages } from "@/content/site";

export default function NotFound() {
  return (
    <Container className="py-24">
      <Heading level={1}>This page isn't here</Heading>
      <Text>It may have moved.</Text>
      <Link href={pages.home.href}>To the first page</Link>
    </Container>
  );
}
