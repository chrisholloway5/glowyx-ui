import { CodeBlock } from "glowyx-ui";

const code = `name: Build and test
on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run build -- --mode production --report-unused-disable-directives --max-warnings 0
      - run: npm test
  pages:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm run docs
`;

export default function CodeBlockFolded() {
  return (
    <CodeBlock
      code={code}
      language="yaml"
      title=".github/workflows/build.yml"
      lineNumbers
      maxLines={10}
      wrapToggle
      className="w-full max-w-xl"
    />
  );
}
