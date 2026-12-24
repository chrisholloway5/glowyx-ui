import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "glowyx-ui";

export default function DescriptionListTwoColumns() {
  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle id="customer">Customer</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList columns={2} aria-labelledby="customer">
          <DescriptionItem>
            <DescriptionTerm>Name</DescriptionTerm>
            <DescriptionValue>Ana Silva</DescriptionValue>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>Customer since</DescriptionTerm>
            <DescriptionValue>March 2021</DescriptionValue>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>Phone numbers</DescriptionTerm>
            <DescriptionValue>+44 20 7946 0182</DescriptionValue>
            <DescriptionValue>+44 20 7946 0417</DescriptionValue>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>Open orders</DescriptionTerm>
            <DescriptionValue>0</DescriptionValue>
          </DescriptionItem>
          <DescriptionItem span="full">
            <DescriptionTerm>About</DescriptionTerm>
            <DescriptionValue>
              Runs a bakery with two shops. Prefers deliveries before seven in the morning, by the
              door in the yard.
            </DescriptionValue>
          </DescriptionItem>
        </DescriptionList>
      </CardContent>
    </Card>
  );
}
