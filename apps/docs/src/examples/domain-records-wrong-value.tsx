import { DomainRecords } from "glowyx-ui";

export default function DomainRecordsWrongValue() {
  return (
    <DomainRecords
      domain="example.com"
      className="w-full"
      records={[
        {
          id: "verify",
          type: "TXT",
          name: "_verify",
          value: "8f2c91aa4d0b",
          status: "wrong",
          found: ['"8f2c91aa4d0b"'],
        },
        {
          id: "web",
          type: "CNAME",
          name: "www",
          value: "sites.example.net",
          status: "wrong",
          found: ["sites.example.net.example.com"],
        },
      ]}
    />
  );
}
