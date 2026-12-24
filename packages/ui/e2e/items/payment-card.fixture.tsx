import { PaymentCard } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const name = "Wolfeschlegelsteinhausenbergerdorff-Montgomery";

function App() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <PaymentCard
        label="Turning"
        issuer="Harbour Credit"
        last4="0817"
        expires="2099-11"
        backText="Write to us."
        onSideChange={() => {}}
      />
      <div style={{ width: 160 }}>
        <PaymentCard label="Narrow" issuer={name} last4="4242" name={name} expires="2099-04" />
      </div>
      <div dir="rtl">
        <PaymentCard
          orientation="portrait"
          label="Mirrored"
          last4="4242"
          name="Mara"
          expires="2099-04"
        />
      </div>
      <div style={{ width: 420 }}>
        <PaymentCard className="w-full" label="Wide" last4="4242" name={name} expires="2099-04" />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
