import { EmailFrame, EmailLogo, EmailSection, EmailText } from "glowyx-ui";

/** Yours are addresses of two files: "https://kestrel.example/logo.png" and "/logo-light.png". */
const logo = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 146 32" width="292" height="64" fill="${color}"><path d="M2 26C6 12 14 5 28 4c-3 4-4 7-4 11 0 6-5 11-12 11-3 0-6-1-10 0z"/><g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M42 9v14M51 9l-8 7 8 7M66 9h-8v14h8M58 16h7M81 10c-6-3-9 0-8 3 1 4 9 2 9 7 0 4-6 4-9 2M87 9h10M92 9v14M103 23V9h5c5 0 5 7 0 7h-5M108 16l5 7M127 9h-8v14h8M119 16h7M134 9v14h8"/></g></svg>`,
  )}`;

export default function EmailImageLogo() {
  return (
    <EmailFrame title="Your project is ready" className="w-full">
      <EmailSection align="center">
        <EmailLogo
          name="Kestrel"
          src={logo("#0d3b3a")}
          srcDark={logo("#c9efe9")}
          width={146}
          height={32}
          href="https://kestrel.example/"
        />
        <EmailText>Your project is ready, and three people can see it.</EmailText>
      </EmailSection>
      <EmailSection tone="muted" align="center">
        <EmailLogo name="Kestrel" href="https://kestrel.example/" />
        <EmailText size="sm" tone="muted">
          Without a picture the name stands there.
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
