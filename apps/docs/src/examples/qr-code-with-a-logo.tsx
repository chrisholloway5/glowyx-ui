import { QrCode } from "glowyx-ui";
import { CoffeeIcon } from "lucide-react";

const address = "https://example.com/loyalty/card";

export default function QrCodeWithALogo() {
  return (
    <div className="flex max-w-full flex-wrap justify-center gap-8">
      <QrCode
        value={address}
        label="Code for the loyalty card"
        logo={<CoffeeIcon aria-hidden="true" />}
        size={192}
      />
      <QrCode
        value={address}
        label="The same code with round shapes"
        logo={<CoffeeIcon aria-hidden="true" />}
        shape="rounded"
        eyes="rounded"
        tone="primary"
        size={192}
      />
    </div>
  );
}
