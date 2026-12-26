// The pieces that give what is in them a margin, padding or line, for both-stylesheets.spec.ts. The page
// has no classes but ours.
import {
  AddressForm,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Button,
  ButtonGroup,
  Callout,
  ContactDetails,
  DescriptionList,
  Feed,
  FeedItem,
  Figure,
  FigureCaption,
  Heading,
  HeadingEyebrow,
  HeadingGroup,
  HeadingLead,
  HelpPanel,
  HelpPanelProvider,
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  InvoiceLines,
  InvoiceNotes,
  InvoiceParties,
  InvoiceParty,
  InvoicePayment,
  InvoiceTotals,
  Item,
  ItemList,
  Prose,
  Result,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  SectionTitle,
  SiteFooter,
  SiteFooterBar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TimePicker,
  TimePickerColumns,
  TimePickerContent,
  TimePickerTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const items = [
  { term: "Name", value: "Ada" },
  { term: "Order", value: "42" },
];

const address = {
  name: "Linnet Books",
  line1: "4 Fade Street",
  city: "Dublin",
  postalCode: "D02 X285",
  country: "IE",
};
const topics = {
  start: {
    title: "Name",
    content: (
      <>
        <p>Words</p>
        <ul>
          <li>One</li>
          <li>Two</li>
        </ul>
        <p>Words</p>
      </>
    ),
    more: [{ label: "More", href: "#more" }],
  },
};

/** Pieces that hold what an app writes, so the reset of its plain elements counts too. */
function Written() {
  return (
    <>
      <Invoice number="7" status="open" currency="EUR" locale="en-IE">
        <InvoiceHeader>Harbour Studio</InvoiceHeader>
        <InvoiceParties>
          <InvoiceParty title="From" address={address} from="IE" taxId="IE1234567FA" />
          <InvoiceParty title="Billed to" address={address} from="IE" />
        </InvoiceParties>
        <InvoiceFacts issued="2027-01-06" due="2027-02-05" />
        <InvoiceLines
          lines={[
            {
              description: "Film",
              detail: "Printed",
              quantity: 2,
              unitPrice: "5.00",
              total: "10.00",
            },
            { description: "Fitting", quantity: 1, unitPrice: "8.00", total: "8.00" },
          ]}
        />
        <InvoiceTotals rows={[{ label: "Net", amount: "18.00" }]} total="18.00" due="18.00" />
        <InvoicePayment details={[{ label: "Reference", value: "7" }]}>Words</InvoicePayment>
        <InvoiceNotes>Words</InvoiceNotes>
      </Invoice>
      {(["sm", "md", "lg"] as const).map((size) => (
        <HeadingGroup key={size} size={size}>
          <HeadingEyebrow>Above</HeadingEyebrow>
          <Heading level={2}>Title</Heading>
          <HeadingLead>Words</HeadingLead>
        </HeadingGroup>
      ))}
      {(["rows", "grid"] as const).map((layout) => (
        <ContactDetails
          key={layout}
          layout={layout}
          place={{ name: "Shop", phone: "0113 496 0123", email: "hello@shop.example" }}
          from="GB"
          notes={{ email: "We answer the same day" }}
        />
      ))}
      <Feed label="News" separation="lines" items={["1", "2", "3"]} getKey={(id) => id}>
        {(id) => <FeedItem label={id}>{id}</FeedItem>}
      </Feed>
      {(["stacked", "split"] as const).map((layout) => (
        <Section key={layout}>
          <SectionHeader layout={layout}>
            <SectionTitle>Title</SectionTitle>
            <SectionDescription>Words</SectionDescription>
            <SectionActions>
              <Button>One</Button>
            </SectionActions>
          </SectionHeader>
          <SectionItemTitle>Item</SectionItemTitle>
        </Section>
      ))}
      <AddressForm
        legend="Address"
        countries={["US"]}
        defaultValue={{ country: "US" }}
        errors={{ city: "There is no such city." }}
      />
      <HelpPanelProvider topics={topics} home="start">
        <HelpPanel mode="beside" />
      </HelpPanelProvider>
      <AvatarGroup
        max={2}
        people={[{ name: "Ada" }, { name: "Mia", href: "#mia" }, { name: "Lin" }]}
        total={9}
      />
      <Prose>
        <h2>Title</h2>
        <p>Words</p>
        <Callout title="Note">Words</Callout>
        <h3>Title</h3>
        <Callout title="Note">Words</Callout>
        <hr />
        <DescriptionList items={items} />
        <Heading level={2}>Title</Heading>
        <Button>One</Button>
        <ul>
          <li>One</li>
          <li>Two</li>
        </ul>
        <blockquote>Words</blockquote>
      </Prose>
    </>
  );
}

function App() {
  return (
    <main>
      {(["stacked", "side", "between", "table", "inline"] as const).map((layout) =>
        (["sm", "md", "lg"] as const).map((size) => (
          <DescriptionList
            key={`${layout} ${size}`}
            layout={layout}
            size={size}
            lines
            columns={2}
            items={items}
          />
        )),
      )}
      {(["line", "enclosed"] as const).map((variant) => (
        <Tabs key={variant} defaultValue="one">
          <TabsList variant={variant}>
            <TabsTrigger value="one">One</TabsTrigger>
          </TabsList>
          <TabsContent value="one">Words</TabsContent>
        </Tabs>
      ))}
      <TimePicker aria-label="Time" defaultOpen>
        <TimePickerTrigger />
        <TimePickerContent>
          <TimePickerColumns />
        </TimePickerContent>
      </TimePicker>
      <SiteFooter>
        <SiteFooterBar>
          <Button>Language</Button>
          <Button>Theme</Button>
        </SiteFooterBar>
      </SiteFooter>
      <Callout title="Note">
        <p>Words</p>
        <DescriptionList items={items} />
        <ItemList>
          <Item>One</Item>
        </ItemList>
      </Callout>
      <Result title="Sent">
        <DescriptionList items={items} />
      </Result>
      {(["start", "center", "end"] as const).map((align) => (
        <Figure key={align} align={align}>
          <Button>One</Button>
          <FigureCaption>Words</FigureCaption>
        </Figure>
      ))}
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
      </AvatarGroup>
      <Stack overlap={2} direction="row">
        <Button>One</Button>
        <Button>Two</Button>
      </Stack>
      <ButtonGroup aria-label="Span">
        <Button variant="outline">Day</Button>
        <Button variant="outline">Week</Button>
      </ButtonGroup>
      <Table stripes>
        <TableHeader>
          <TableRow>
            <TableHead pin="start">Name</TableHead>
            <TableHead>Paid</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell pin="start">Ada</TableCell>
            <TableCell>12</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan={2}>No more</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>12</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      <Written />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
