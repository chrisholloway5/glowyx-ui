import { Banner, BannerActions, BannerClose, BannerContent } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type banner from "../content/items/banner.ts";

export default function BannerVariant({
  tone,
  variant,
  size,
  align,
}: CombinationOf<typeof banner>) {
  return (
    <Banner
      tone={tone}
      variant={variant}
      size={size}
      align={align}
      label={`${variant} ${tone} ${size} ${align}`}
      className="w-2xl max-w-full"
    >
      <BannerContent>The office is closed on Monday.</BannerContent>
      <BannerActions>
        <a href="#hours">Opening hours</a>
      </BannerActions>
      <BannerClose />
    </Banner>
  );
}
