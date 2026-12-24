import {
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "glowyx-ui";
import { Plus } from "lucide-react";

export default function PageHeaderBasic() {
  return (
    <PageHeader>
      {/* On a page of your own leave headingLevel out: the title is then its h1. */}
      <PageHeaderTitle headingLevel={3}>Members</PageHeaderTitle>
      <PageHeaderDescription>Everyone who can open this workspace.</PageHeaderDescription>
      <PageHeaderActions>
        <PageHeaderAction main icon={<Plus />}>
          Add member
        </PageHeaderAction>
      </PageHeaderActions>
    </PageHeader>
  );
}
