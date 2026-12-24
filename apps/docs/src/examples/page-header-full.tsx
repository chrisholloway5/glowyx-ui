import {
  Badge,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  IconTile,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderMedia,
  PageHeaderMeta,
  PageHeaderNav,
  PageHeaderTitle,
  PageHeaderTop,
  TabNav,
  TabNavLink,
} from "glowyx-ui";
import { Archive, Copy, Pencil, Share2, Waypoints } from "lucide-react";

export default function PageHeaderFull() {
  return (
    <PageHeader variant="line">
      <PageHeaderTop>
        <Breadcrumbs>
          <BreadcrumbsList>
            <BreadcrumbsItem>
              <BreadcrumbsLink href="#projects">Projects</BreadcrumbsLink>
            </BreadcrumbsItem>
            <BreadcrumbsSeparator />
            <BreadcrumbsItem>
              <BreadcrumbsPage>Harbour crossing</BreadcrumbsPage>
            </BreadcrumbsItem>
          </BreadcrumbsList>
        </Breadcrumbs>
      </PageHeaderTop>
      <PageHeaderMedia>
        <IconTile>
          <Waypoints />
        </IconTile>
      </PageHeaderMedia>
      <PageHeaderTitle headingLevel={3}>Harbour crossing</PageHeaderTitle>
      <PageHeaderDescription>
        A footbridge between the old quay and the station, with room for bicycles.
      </PageHeaderDescription>
      <PageHeaderMeta>
        <Badge variant="success">On schedule</Badge>
        <span>Opens in May 2027</span>
        <span>14 people</span>
      </PageHeaderMeta>
      <PageHeaderActions overflow="menu">
        <PageHeaderAction icon={<Share2 />}>Share</PageHeaderAction>
        <PageHeaderAction icon={<Copy />}>Duplicate</PageHeaderAction>
        <PageHeaderAction icon={<Archive />}>Archive</PageHeaderAction>
        <PageHeaderAction main icon={<Pencil />}>
          Edit
        </PageHeaderAction>
      </PageHeaderActions>
      <PageHeaderNav>
        <TabNav label="Harbour crossing" path="/harbour">
          <TabNavLink href="/harbour">Overview</TabNavLink>
          <TabNavLink href="/harbour/drawings">Drawings</TabNavLink>
          <TabNavLink href="/harbour/budget">Budget</TabNavLink>
          <TabNavLink href="/harbour/log">Site log</TabNavLink>
        </TabNav>
      </PageHeaderNav>
    </PageHeader>
  );
}
