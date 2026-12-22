// Imports every installed item so the production build compiles all of them.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useInView } from "@/hooks/use-in-view";
import { usePageVisible } from "@/hooks/use-page-visible";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { Aurora } from "@/ui/aurora";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/ui/dialog";
import { GradientText } from "@/ui/gradient-text";
import { Input } from "@/ui/input";
import "./index.css";

function App() {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const inView = useInView({ current: null });
  return (
    <main className="relative isolate p-8">
      <Aurora />
      <Card>
        <CardHeader>
          <CardTitle render={<h1 />}>
            <GradientText>Glowyx</GradientText>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input aria-label="Name" />
          <Dialog>
            <DialogTrigger render={<Button />}>Open</DialogTrigger>
            <DialogContent>
              <DialogTitle>Hello</DialogTitle>
            </DialogContent>
          </Dialog>
          <p>{String(reduced && visible && inView)}</p>
        </CardContent>
      </Card>
    </main>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
