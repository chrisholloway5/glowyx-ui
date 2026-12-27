"use client";

import { type DomainRecord, DomainRecords } from "glowyx-ui";
import { useState } from "react";

const records: DomainRecord[] = [
  { id: "verify", type: "TXT", name: "_verify", value: "8f2c91aa4d0b", status: "missing" },
  { id: "web", type: "CNAME", name: "www", value: "sites.example.net", status: "missing" },
  { id: "mail", type: "MX", name: "@", value: "mail.example.net", priority: 10, status: "found" },
];

export default function DomainRecordsBasic() {
  const [shown, setShown] = useState(records);
  const check = async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    // Your server looks the entries up. Here the next one is found.
    setShown((last) => {
      const next = last.findIndex((record) => record.status !== "found");
      return last.map((record, at) => (at === next ? { ...record, status: "found" } : record));
    });
  };
  return <DomainRecords domain="example.com" records={shown} onCheck={check} className="w-full" />;
}
