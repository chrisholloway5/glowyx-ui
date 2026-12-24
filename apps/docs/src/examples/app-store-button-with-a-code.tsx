import { AppStoreButton, encodeQr } from "glowyx-ui";

const address = "https://example.com/app";
const code = encodeQr(address);

export default function AppStoreButtonWithACode() {
  return (
    <AppStoreButton
      href={address}
      title="phones"
      variant="outline"
      qr={
        <svg viewBox={`0 0 ${code.size} ${code.size}`} fill="currentColor" aria-hidden="true">
          <path d={code.path} shapeRendering="crispEdges" />
        </svg>
      }
    />
  );
}
