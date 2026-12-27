import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { SignUp } from "@/components/sign-up";
import { Bells } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.signUp);

export default function SignUpPage() {
  return (
    <Front>
      <Doorway beside={<Bells />}>
        <SignUp />
      </Doorway>
    </Front>
  );
}
