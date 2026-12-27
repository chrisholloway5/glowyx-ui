import { LogViewer } from "glowyx-ui";

const esc = String.fromCharCode(27);

const lines = [
  "2026-12-24T10:00:01.000Z INFO [build] 214 files to compile",
  `2026-12-24T10:00:04.210Z INFO [build] ${esc}[32mcompiled${esc}[0m in 3.2 s`,
  "2026-12-24T10:00:05.000Z WARN [build] one picture is larger than 1 MB",
  "2026-12-24T10:00:09.420Z ERROR [test] total is wrong\n    at sum (src/cart.js:14:3)\n    at test (src/cart.test.js:8:5)",
  "2026-12-24T10:00:10.000Z INFO [build] 1 test failed",
];

export default function LogViewerFinished() {
  return (
    <LogViewer
      className="w-full"
      label="Build log"
      lines={lines}
      defaultFollow={false}
      surface="dark"
      height="auto"
      locale="en-US"
      timeZone="UTC"
    />
  );
}
