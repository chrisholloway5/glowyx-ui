import { Front } from "@/components/front";
import { HideSecret } from "@/components/hide-secret";
import { Doorway } from "@/components/house";
import { PasswordLink } from "@/components/password-link";
import { NewKey } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.newPassword);

export default function NewPasswordPage() {
  return (
    <Front>
      <HideSecret />
      <Doorway beside={<NewKey />}>
        <PasswordLink />
      </Doorway>
    </Front>
  );
}
