import { buttonVariants } from "glowyx-ui";
import { pages } from "@/content/site";
import { Front } from "./front";
import { Bricks } from "./house";

const button = "wrap-anywhere h-auto min-h-10 whitespace-normal py-2 text-center";

/** An address that leads nowhere: a door that was walled up, and a sign on it. */
export function NoDoor() {
  return (
    <Front>
      <div className="relative isolate flex flex-1 flex-col justify-end pt-6 sm:pt-10">
        <Bricks />
        <div className="relative isolate mx-auto flex min-h-120 w-full flex-col justify-center border-stone border-x-[0.625rem] border-t-[0.625rem] px-3 py-12 sm:max-w-112 sm:border-x-[1rem] sm:border-t-[1rem]">
          <Bricks isNew />
          <div className="border border-stone-edge border-b-4 bg-stone px-5 py-6">
            <h1 className="wrap-anywhere text-balance font-extrabold text-3xl leading-tight tracking-tight">
              There is no door here
            </h1>
            <p className="mt-2 text-pretty text-muted-foreground">
              The address may have a slip in it, or the page is gone. If it came out of a mail, open
              the link there once more: some programs break long ones in two.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={pages.keys.href} className={buttonVariants({ className: button })}>
                To the keys
              </a>
              <a
                href={pages.help.href}
                className={buttonVariants({ variant: "outline", className: button })}
              >
                {pages.help.title}
              </a>
            </div>
          </div>
        </div>
      </div>
    </Front>
  );
}
