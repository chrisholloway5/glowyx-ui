import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderMeta,
  PageHeaderNav,
  PageHeaderTitle,
  PageHeaderTop,
  TabNav,
  TabNavLink,
} from "glowyx-ui";

const long =
  "The harbour crossing between the old quay and the station, with room for bicycles and for people who wait for the ferry";

const rows = Array.from({ length: 40 }, (_, at) => at);

const Rows = () => (
  <>
    {rows.map((at) => (
      <p key={at} style={{ margin: 0, height: 40 }}>
        <a href={`#row-${at}`}>Row {at}</a>
      </p>
    ))}
  </>
);

/** A page that scrolls. */
export function Page() {
  return (
    <main style={{ padding: "0 16px" }}>
      <PageHeader condense variant="line">
        <PageHeaderTop>Projects</PageHeaderTop>
        <PageHeaderTitle id="title">Harbour crossing</PageHeaderTitle>
        <PageHeaderDescription>A footbridge.</PageHeaderDescription>
        <PageHeaderMeta>May</PageHeaderMeta>
        <PageHeaderActions>
          <PageHeaderAction id="share">Share</PageHeaderAction>
          <PageHeaderAction>Duplicate</PageHeaderAction>
          <PageHeaderAction>Archive</PageHeaderAction>
          <PageHeaderAction main id="edit">
            Edit
          </PageHeaderAction>
        </PageHeaderActions>
        <PageHeaderNav>
          <TabNav label="Project" path="/a">
            <TabNavLink href="/a">Overview</TabNavLink>
            <TabNavLink href="/b">Budget</TabNavLink>
          </TabNav>
        </PageHeaderNav>
      </PageHeader>
      <Rows />
    </main>
  );
}

/** A header that is no higher than its bar, at the very top. */
export function Low() {
  return (
    <main>
      <PageHeader condense>
        <PageHeaderTitle>Members</PageHeaderTitle>
      </PageHeader>
      <Rows />
    </main>
  );
}

const four = (overflow: "menu" | "wrap") => (
  <PageHeaderActions overflow={overflow}>
    <PageHeaderAction>Share</PageHeaderAction>
    <PageHeaderAction>Duplicate</PageHeaderAction>
    <PageHeaderAction>Archive</PageHeaderAction>
    <PageHeaderAction main>Edit</PageHeaderAction>
  </PageHeaderActions>
);

export function Long() {
  return (
    <main>
      <section data-testid="menu">
        <PageHeader>
          <PageHeaderTitle>{long}</PageHeaderTitle>
          {four("menu")}
        </PageHeader>
      </section>
      <section data-testid="wrap">
        <PageHeader>
          <PageHeaderTitle headingLevel={2}>{"Harbour".repeat(12)}</PageHeaderTitle>
          {four("wrap")}
        </PageHeader>
      </section>
      <section data-testid="alone">
        <PageHeader>
          <PageHeaderTitle headingLevel={2}>Alone</PageHeaderTitle>
        </PageHeader>
      </section>
      <section data-testid="loading">
        <PageHeader>
          <PageHeaderTitle headingLevel={2} loading>
            Alone
          </PageHeaderTitle>
        </PageHeader>
      </section>
    </main>
  );
}

/** Names wider than a phone, and an action that opens a dialog. */
export function Wide() {
  return (
    <main>
      <PageHeader>
        <PageHeaderTitle>Invoices</PageHeaderTitle>
        <PageHeaderActions overflow="menu">
          <Dialog>
            <DialogTrigger render={<PageHeaderAction>Archive</PageHeaderAction>} />
            <DialogContent>
              <DialogTitle>Archive all of them?</DialogTitle>
            </DialogContent>
          </Dialog>
          <PageHeaderAction>Share</PageHeaderAction>
          <PageHeaderAction main>Download all invoices</PageHeaderAction>
        </PageHeaderActions>
      </PageHeader>
    </main>
  );
}
