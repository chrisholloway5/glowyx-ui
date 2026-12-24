import { LinkGuard } from "glowyx-ui";

const long = `https://news.example/a?said=${"everything+you+said+".repeat(60)}`;

export function Answer() {
  return (
    <LinkGuard>
      <p>
        <a href="https://news.example/a">The report</a> <a href={long}>The long one</a>
      </p>
    </LinkGuard>
  );
}
