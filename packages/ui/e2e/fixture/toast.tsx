// A page that is one large button, with the Toaster over it. toast.spec.ts shows toasts through `window.show`.
import { Toaster, type ToasterProps, toast } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    show: typeof toast;
    setToaster: (props: ToasterProps) => void;
  }
}

function App() {
  const [props, setProps] = useState<ToasterProps>({});
  const [presses, setPresses] = useState(0);
  window.show = toast;
  window.setToaster = setProps;
  return (
    <main style={{ height: "300vh" }}>
      <button
        type="button"
        style={{ position: "fixed", inset: 0, width: "100%", height: "100%" }}
        onClick={() => setPresses(presses + 1)}
      >
        Pressed {presses} times
      </button>
      <Toaster {...props} />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
