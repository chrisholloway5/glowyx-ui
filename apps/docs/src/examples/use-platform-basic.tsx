"use client";

import { Button, usePlatform } from "glowyx-ui";
import { DownloadIcon } from "lucide-react";

const files = [
  { system: "windows", name: "Windows", file: "harbour-setup.exe" },
  { system: "macos", name: "Mac", file: "harbour.dmg" },
  { system: "linux", name: "Linux", file: "harbour.AppImage" },
];

export default function UsePlatformBasic() {
  const { system } = usePlatform();
  const own = files.find((one) => one.system === system);
  const others = files.filter((one) => one !== own);

  return (
    <div className="flex flex-col items-center gap-3">
      {own && (
        <Button nativeButton={false} render={<a href={`#${own.file}`} />}>
          <DownloadIcon aria-hidden="true" />
          Download for {own.name}
        </Button>
      )}
      <p className="text-muted-foreground text-sm">
        {own ? "Also for " : "Download for "}
        {others.map(({ name, file }, i) => (
          <span key={name}>
            {i > 0 && (i < others.length - 1 ? ", " : " and ")}
            <a href={`#${file}`} className="text-foreground underline underline-offset-4">
              {name}
            </a>
          </span>
        ))}
      </p>
    </div>
  );
}
