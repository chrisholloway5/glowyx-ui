import {
  Avatar,
  AvatarFallback,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderMedia,
  PageHeaderMeta,
  PageHeaderTitle,
} from "glowyx-ui";
import { Mail, Phone } from "lucide-react";

export default function PageHeaderPerson() {
  return (
    <PageHeader variant="band">
      <PageHeaderMedia>
        <Avatar size="lg">
          <AvatarFallback className="bg-background">IM</AvatarFallback>
        </Avatar>
      </PageHeaderMedia>
      <PageHeaderTitle headingLevel={3}>Ilse Marchetti</PageHeaderTitle>
      <PageHeaderDescription>Head of the workshop</PageHeaderDescription>
      <PageHeaderMeta>
        <span>Ghent</span>
        <span>Speaks Dutch, Italian and English</span>
      </PageHeaderMeta>
      <PageHeaderActions>
        {/* With href an action is a link. */}
        <PageHeaderAction href="tel:+3290000000" icon={<Phone />}>
          Call
        </PageHeaderAction>
        <PageHeaderAction main href="mailto:ilse@example.com" icon={<Mail />}>
          Write
        </PageHeaderAction>
      </PageHeaderActions>
    </PageHeader>
  );
}
