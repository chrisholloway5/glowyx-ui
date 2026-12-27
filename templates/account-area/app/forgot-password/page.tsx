import { Forgotten } from "@/components/forgotten";
import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { Pot } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.forgotPassword);

export default function ForgotPasswordPage() {
  return (
    <Front>
      <Doorway beside={<Pot />}>
        <Forgotten />
      </Doorway>
    </Front>
  );
}
