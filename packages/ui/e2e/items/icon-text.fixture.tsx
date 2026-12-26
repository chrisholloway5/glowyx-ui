// Icons beside words as a page without Tailwind has them, for icon-text.spec.ts.
import { Heading, IconText, Text } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const icon = (
  <svg viewBox="0 0 24 24" width={48} height={48} aria-hidden="true">
    <circle cx={12} cy={12} r={10} />
  </svg>
);

function Page() {
  return (
    <main>
      {(["lead", "body", "body-sm", "caption"] as const).map((size) => (
        <Text key={size} size={size} render={<div />} style={{ width: 160 }}>
          <IconText icon={icon} data-testid={size}>
            Delivered to your door between nine and twelve
          </IconText>
        </Text>
      ))}
      <Heading size="title-xl" style={{ width: 200 }}>
        <IconText icon={icon} data-testid="title">
          Kitchen garden in the yard
        </IconText>
      </Heading>
      <div style={{ width: 200 }}>
        <IconText icon={icon} data-testid="long">
          {"w".repeat(60)}
        </IconText>
      </div>
      <p data-testid="inline" style={{ width: 200 }}>
        Open{" "}
        <IconText icon={icon} layout="inline" data-testid="start">
          Settings
        </IconText>{" "}
        and read{" "}
        <IconText icon={icon} layout="inline" iconSide="end" data-testid="end">
          more about folders
        </IconText>
      </p>
      <IconText data-testid="none">No icon</IconText>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
