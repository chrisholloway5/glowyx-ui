import { Banner, BannerActions, BannerContent, Button } from "glowyx-ui";
import { EyeIcon } from "lucide-react";

export default function BannerViewingAs() {
  return (
    <Banner tone="default" size="sm" align="center" icon={<EyeIcon />} label="Viewing as">
      <BannerContent>You see the app as Ada Okafor does. Changes are switched off.</BannerContent>
      <BannerActions>
        <Button size="sm" variant="outline">
          Back to my account
        </Button>
      </BannerActions>
    </Banner>
  );
}
