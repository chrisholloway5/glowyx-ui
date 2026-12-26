import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { SignInCard } from "@/components/sign-in-card/sign-in-card";
import { Lamp } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.signIn);

export default function SignInPage() {
  return (
    <Front>
      <Doorway beside={<Lamp />}>
        <SignInCard brand={null} providers={[]} passkey={null} />
      </Doorway>
    </Front>
  );
}
