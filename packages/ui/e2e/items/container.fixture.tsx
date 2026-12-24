import { Container, ContainerBleed, Stack } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const filled = { background: "silver", height: 20 };

function Scene() {
  return (
    <>
      <Container size="md" data-testid="outer">
        <div data-testid="content" style={filled} />
        <Container size="sm" gutter={10} data-testid="inner">
          <div data-testid="inner content" style={filled} />
          <ContainerBleed data-testid="inner bleed" style={filled} />
        </Container>
        <Stack>
          <ContainerBleed reach="screen" data-testid="deep bleed" style={filled} />
        </Stack>
      </Container>

      <div style={{ display: "flex" }}>
        <div data-testid="sidebar" style={{ width: 200, flexShrink: 0 }} />
        <Container size="sm" data-testid="page" render={<main />} style={{ flex: 1 }}>
          <Stack>
            <div data-testid="page content" style={filled} />
          </Stack>
          <ContainerBleed reach="screen" data-testid="screen bleed" style={filled} />
          <ContainerBleed reach="screen" inset data-testid="inset bleed">
            <div data-testid="inset content" style={filled} />
          </ContainerBleed>
          <ContainerBleed reach="screen" data-testid="band">
            <Container size="sm">
              <div data-testid="band content" style={filled} />
            </Container>
          </ContainerBleed>
          <div style={{ overflowX: "auto" }} data-testid="table">
            <div style={{ width: 3000, height: 20 }} />
          </div>
        </Container>
      </div>

      <Container size="sm" align="start" render={<Stack gap={6} />}>
        <div data-testid="start content" style={filled} />
        <ContainerBleed reach="screen" inset data-testid="start bleed">
          <div data-testid="start inset" style={filled} />
        </ContainerBleed>
      </Container>

      <Container size="full" data-testid="full">
        <div data-testid="full content" style={filled} />
        <ContainerBleed reach="screen" inset>
          <div data-testid="full inset" style={filled} />
        </ContainerBleed>
      </Container>
      <div style={{ height: 3000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
