import { Banner, BannerClose, BannerContent } from "glowyx-ui";

export default function BannerBasic() {
  return (
    <Banner label="Maintenance">
      <BannerContent>
        Tonight from 22:00 to 23:00 you can read your documents but not change them.
      </BannerContent>
      <BannerClose />
    </Banner>
  );
}
