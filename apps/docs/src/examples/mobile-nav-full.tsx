import {
  Button,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
} from "glowyx-ui";
import { CalendarDays, Images, Mail, Mic } from "lucide-react";

export default function MobileNavFull() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between rounded-md border border-border py-1.5 ps-4 pe-2">
      <span className="font-semibold">Studio Vela</span>
      <MobileNav path="/work">
        <MobileNavTrigger />
        <MobileNavContent from="full" title="Studio Vela">
          <MobileNavList>
            <MobileNavLink href="/work" icon={<Images />}>
              Work
            </MobileNavLink>
            <MobileNavLink href="/talks" icon={<Mic />}>
              Talks
            </MobileNavLink>
            <MobileNavLink href="/dates" icon={<CalendarDays />}>
              Dates
            </MobileNavLink>
            <MobileNavLink href="/contact" icon={<Mail />}>
              Contact
            </MobileNavLink>
          </MobileNavList>
          <MobileNavFooter>
            <Button size="lg">Start a project</Button>
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    </div>
  );
}
