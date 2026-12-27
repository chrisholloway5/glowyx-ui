import { confirm, toast } from "glowyx-ui";
import { resetSample } from "@/lib/server";
import { forget } from "@/lib/use-answer";
import { endWalks } from "@/lib/walk";

/** Asks first, and puts the sample back as it was before anybody changed something. */
export async function putBack() {
  const yes = await confirm({
    title: "Put the sample back?",
    description: "Everything that was changed in this tab goes. This can't be undone.",
    action: "Put it back",
    variant: "destructive",
  });
  if (!yes) return;
  resetSample();
  endWalks();
  forget();
  toast.success("The sample is as it was");
}
