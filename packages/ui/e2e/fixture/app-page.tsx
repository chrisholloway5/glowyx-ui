// A page of an app: what holds a whole page, a form, and a long table. restyle.spec.ts counts what the
// browser styles again in it.
import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Container,
  DataTableSearch,
  DataTableToolbar,
  Field,
  FieldLabel,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NavList,
  NavListItem,
  NavListLink,
  PageHeader,
  PageHeaderActions,
  PageHeaderTitle,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { memo, useState } from "react";
import { createRoot } from "react-dom/client";

const Order = memo(function Order({ number }: { number: number }) {
  return (
    <TableRow>
      <TableCell>
        <Checkbox aria-label={`Order ${number}`} />
      </TableCell>
      <TableCell>{number}</TableCell>
      <TableCell>
        <Badge variant="success">Paid</Badge>
      </TableCell>
      <TableCell numeric>12.00</TableCell>
      <TableCell>
        <Button size="sm" variant="ghost">
          Open
        </Button>
      </TableCell>
    </TableRow>
  );
});

function Customer() {
  const [name, setName] = useState("Ada");
  return (
    <Field>
      <FieldLabel>Name</FieldLabel>
      <Input value={name} onChange={(event) => setName(event.target.value)} />
    </Field>
  );
}

const first = Array.from({ length: 100 }, (_, i) => 1000 - i);

function Orders() {
  const [orders, setOrders] = useState(first);
  return (
    <AppShell>
      <AppShellHeader>
        <SidebarTrigger />
        <Menu>
          <MenuTrigger render={<Button variant="outline" />}>Options</MenuTrigger>
          <MenuContent>
            <MenuItem>Edit</MenuItem>
            <MenuItem>Archive</MenuItem>
          </MenuContent>
        </Menu>
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Shop">
          <SidebarHeader>Harbour Books</SidebarHeader>
          <SidebarContent>
            <NavList label="Pages">
              {["Orders", "Customers", "Reports"].map((page) => (
                <NavListItem key={page}>
                  <NavListLink href={`#${page}`}>{page}</NavListLink>
                </NavListItem>
              ))}
            </NavList>
          </SidebarContent>
        </Sidebar>
        <AppShellMain label="Orders">
          <Container>
            <PageHeader>
              <PageHeaderTitle>Orders</PageHeaderTitle>
              <PageHeaderActions>
                <Button onClick={() => setOrders(([top = 0, ...rest]) => [top + 1, top, ...rest])}>
                  Add an order
                </Button>
              </PageHeaderActions>
            </PageHeader>
            <Card>
              <CardHeader>
                <CardTitle>Customer</CardTitle>
              </CardHeader>
              <CardContent>
                <Customer />
                <AvatarGroup>
                  <Avatar>
                    <AvatarFallback>AL</AvatarFallback>
                  </Avatar>
                  <Avatar>
                    <AvatarFallback>MK</AvatarFallback>
                  </Avatar>
                </AvatarGroup>
                <ButtonGroup aria-label="Span">
                  <Button variant="outline">Day</Button>
                  <Button variant="outline">Week</Button>
                </ButtonGroup>
              </CardContent>
            </Card>
            <Menu>
              <MenuTrigger>Columns</MenuTrigger>
              <MenuContent>
                <MenuItem>Status</MenuItem>
              </MenuContent>
            </Menu>
            <Tabs defaultValue="all">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="open">Open</TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                <DataTableToolbar sticky>
                  <DataTableSearch label="Find an order" />
                </DataTableToolbar>
                <Table stripes stickyHeader="page">
                  <TableHeader>
                    <TableRow>
                      {["Pick", "Order", "Status", "Amount", "More"].map((text) => (
                        <TableHead key={text}>{text}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((number) => (
                      <Order key={number} number={number} />
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>
              <TabsContent value="open">None.</TabsContent>
            </Tabs>
          </Container>
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Orders />);
