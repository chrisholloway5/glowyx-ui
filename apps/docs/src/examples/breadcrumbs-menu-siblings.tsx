import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsMenu,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
} from "glowyx-ui";
import { ChevronsUpDownIcon } from "lucide-react";

const projects = [
  { label: "Harbour museum", href: "#museum", current: true },
  { label: "City library", href: "#library" },
  { label: "Riverside school", href: "#school" },
  { label: "Tram depot", href: "#depot" },
];

export default function BreadcrumbsMenuSiblings() {
  return (
    <Breadcrumbs>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#projects">Projects</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator variant="slash" />
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#museum">Harbour museum</BreadcrumbsLink>
          <BreadcrumbsMenu items={projects} label="Other projects" className="bg-transparent">
            <ChevronsUpDownIcon aria-hidden="true" />
          </BreadcrumbsMenu>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator variant="slash" />
        <BreadcrumbsItem>
          <BreadcrumbsPage>Budget</BreadcrumbsPage>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  );
}
