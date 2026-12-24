import {
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pageHeader from "../content/items/page-header.ts";

export default function PageHeaderVariant({
  size,
  variant,
  align,
  state,
}: CombinationOf<typeof pageHeader>) {
  return (
    <PageHeader size={size} variant={variant} align={align} className="w-80 max-w-full">
      <PageHeaderTitle headingLevel={4} loading={state === "loading"}>
        Members
      </PageHeaderTitle>
      <PageHeaderDescription>Everyone in this workspace.</PageHeaderDescription>
      <PageHeaderActions>
        <PageHeaderAction main>Add</PageHeaderAction>
      </PageHeaderActions>
    </PageHeader>
  );
}
