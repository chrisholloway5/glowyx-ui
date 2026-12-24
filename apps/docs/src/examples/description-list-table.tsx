import { DescriptionList, Status } from "glowyx-ui";

export default function DescriptionListTable() {
  return (
    <DescriptionList
      layout="table"
      columns={2}
      termWidth="7rem"
      aria-label="Parcel"
      items={[
        { term: "Status", value: <Status tone="success">Delivered</Status> },
        { term: "Weight", value: "2.4 kg" },
        { term: "From", value: "Old Harbour" },
        { term: "To", value: "North Quay" },
        { term: "Signed by", value: null },
      ]}
    />
  );
}
