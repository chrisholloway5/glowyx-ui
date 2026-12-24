import { Banner, BannerContent, ConnectionNotice, type ConnectionNoticeProps } from "glowyx-ui";
import { useState } from "react";

function Scene({ header = false, ...props }: ConnectionNoticeProps & { header?: boolean }) {
  const [status, setStatus] = useState<ConnectionNoticeProps["status"]>("online");
  return (
    <>
      {header && (
        <Banner position="top" label="Header">
          <BannerContent>The app's own bar</BannerContent>
        </Banner>
      )}
      <main style={{ height: 1500, paddingTop: 80 }}>
        <button type="button" onClick={() => setStatus("unreachable")}>
          Cut
        </button>
      </main>
      <ConnectionNotice
        {...props}
        status={status}
        onRetry={() => setStatus("online")}
        graceMs={0}
        backForMs={3000}
      />
    </>
  );
}

export const Pill = () => <Scene header pendingChanges={12} />;
export const PillBelow = () => <Scene position="bottom" />;
export const Bar = () => <Scene variant="bar" pendingChanges={12} />;
