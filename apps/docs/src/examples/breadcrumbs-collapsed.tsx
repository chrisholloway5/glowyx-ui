import {
  Breadcrumbs,
  BreadcrumbsEllipsis,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  Menu,
  MenuContent,
  MenuLinkItem,
  MenuTrigger,
} from "glowyx-ui";

export default function BreadcrumbsCollapsed() {
  return (
    <Breadcrumbs>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Home</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <Menu>
            <MenuTrigger render={<BreadcrumbsLink render={<button type="button" />} />}>
              <BreadcrumbsEllipsis />
            </MenuTrigger>
            <MenuContent align="start">
              <MenuLinkItem href="#">Guides</MenuLinkItem>
              <MenuLinkItem href="#">Getting started</MenuLinkItem>
            </MenuContent>
          </Menu>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Components</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <BreadcrumbsPage>Breadcrumbs</BreadcrumbsPage>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  );
}
