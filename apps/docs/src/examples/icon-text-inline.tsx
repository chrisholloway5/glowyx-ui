import { IconText } from "glowyx-ui";
import { ArrowRightIcon, SettingsIcon, StarIcon } from "lucide-react";

export default function IconTextInline() {
  return (
    <div className="grid max-w-prose gap-3">
      <p>
        Open{" "}
        <IconText layout="inline" icon={<SettingsIcon />} className="font-medium">
          Settings
        </IconText>{" "}
        and choose the folders that you want to have on this computer. Those with{" "}
        <IconText layout="inline" icon={<StarIcon />} className="font-medium">
          a star
        </IconText>{" "}
        are always there.
      </p>
      <p>
        <a href="#folders" className="font-medium text-primary underline-offset-4 hover:underline">
          <IconText layout="inline" iconSide="end" icon={<ArrowRightIcon data-flip />}>
            More about folders
          </IconText>
        </a>
      </p>
    </div>
  );
}
