import { ContactDetail, ContactDetails } from "glowyx-ui";
import { LanguagesIcon } from "lucide-react";

export default function ContactDetailsOwn() {
  return (
    <ContactDetails className="max-w-sm">
      <ContactDetail kind="phone" term="Press office" note="Ask for Rūta Vaitkienė">
        +44 20 7946 0127
      </ContactDetail>
      <ContactDetail kind="email" term="Report a fault">
        faults@kelpworth.example
      </ContactDetail>
      <ContactDetail term="Languages" icon={<LanguagesIcon />}>
        English, Lithuanian and a little Danish
      </ContactDetail>
    </ContactDetails>
  );
}
