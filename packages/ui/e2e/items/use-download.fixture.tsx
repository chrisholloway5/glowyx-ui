import { useDownload } from "glowyx-ui";

export function Orders() {
  const { download, status, loaded } = useDownload();
  return (
    <>
      <button type="button" onClick={() => void download("/api/orders")}>
        Orders
      </button>
      <p>
        {status} {loaded}
      </p>
    </>
  );
}
