import { Banner, BannerActions, BannerContent, buttonVariants } from "glowyx-ui";
import { SparklesIcon } from "lucide-react";

export default function BannerTrial() {
  return (
    <Banner icon={<SparklesIcon />} label="Your trial">
      <BannerContent>
        <strong className="font-semibold">6 days left in your trial.</strong> After that your
        projects are read-only, and nothing is deleted.
      </BannerContent>
      <BannerActions>
        <a href="#plans" className={buttonVariants({ size: "sm", variant: "secondary" })}>
          Compare plans
        </a>
      </BannerActions>
    </Banner>
  );
}
