import { AppStoreButton, AppStoreButtons } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <>
      <AppStoreButton
        href="#app"
        title="Android"
        qr={<svg viewBox="0 0 10 10" aria-hidden="true" data-testid="code" />}
      />
      <div style={{ width: 700, marginTop: 40 }}>
        <AppStoreButtons>
          <AppStoreButton href="#a" title="iPhone" />
          <AppStoreButton href="#b" title="alle Telefone mit Android" label="Laden im Geschäft" />
          <AppStoreButton title="PC" />
        </AppStoreButtons>
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
