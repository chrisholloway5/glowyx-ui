import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { SignIn } from "@/components/sign-in";
import { StillIn } from "@/components/still-in";
import { Lamp } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.signIn);

export default function SignInPage() {
  return (
    <Front>
      <Doorway beside={<Lamp />} above={<StillIn />}>
        <SignIn />
      </Doorway>
    </Front>
  );
}
