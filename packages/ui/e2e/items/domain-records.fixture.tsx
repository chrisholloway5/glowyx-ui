import { DomainRecords } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Records() {
  return (
    <div style={{ padding: 16 }}>
      <DomainRecords
        domain="example.com"
        records={[
          {
            id: "verify",
            type: "TXT",
            name: "_verify",
            value: "8f2c91aa4d0b5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
            status: "wrong",
            found: ['"8f2c91aa4d0b5e6f7a8b9c0d1e2f3a4b5c6d7e8f"'],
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
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Records />);
