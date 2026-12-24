import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenverordnungsentwurfsvorlage";
const icon = <svg viewBox="0 0 24 24" aria-hidden="true" />;

const actions = (
  <EmptyStateActions>
    <Button>New project</Button>
    <Button variant="outline">Import</Button>
  </EmptyStateActions>
);

function App() {
  return (
    <main>
      <EmptyState data-testid="long">
        <EmptyStateTitle>Nothing found for “{long}”</EmptyStateTitle>
        <EmptyStateDescription>{long}</EmptyStateDescription>
      </EmptyState>
      <Table aria-label="Long">
        <TableBody>
          <TableRow>
            <TableCell>
              <EmptyState>
                <EmptyStateTitle>{long}</EmptyStateTitle>
              </EmptyState>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <div style={{ width: 240 }}>
        <EmptyState size="sm" data-testid="narrow">
          {actions}
        </EmptyState>
      </div>
      <EmptyState data-testid="wide">{actions}</EmptyState>
      {/* As wide as what is in it, like a popup. */}
      <div style={{ width: "max-content" }} data-testid="popup">
        <EmptyState size="sm">
          <EmptyStateTitle>No messages for you</EmptyStateTitle>
          {actions}
        </EmptyState>
      </div>
      <div style={{ height: 500, display: "flex", flexDirection: "column" }} data-testid="column">
        <div style={{ height: 60 }}>Head</div>
        <EmptyState>
          <EmptyStateTitle>In the middle</EmptyStateTitle>
        </EmptyState>
      </div>
      <EmptyState data-testid="only-text" style={{ minHeight: 0 }}>
        <EmptyStateDescription>Only a line</EmptyStateDescription>
      </EmptyState>
      <EmptyState data-testid="inline" layout="inline">
        <EmptyStateMedia>{icon}</EmptyStateMedia>
        <EmptyStateTitle>No files yet</EmptyStateTitle>
        <EmptyStateDescription>Drop one here.</EmptyStateDescription>
      </EmptyState>
      <EmptyState data-testid="inline-bare" layout="inline">
        <EmptyStateTitle>No files yet</EmptyStateTitle>
      </EmptyState>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
