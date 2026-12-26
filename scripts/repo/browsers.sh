#!/usr/bin/env bash
# On GitHub's machines: installs browsers for Playwright, and what they need of the system.
#   bash scripts/repo/browsers.sh chromium firefox webkit
# Now and then a download never ends, and would hold a run up for hours. So it is broken off after five
# minutes and begun again, then without the mirror that GitHub asks first: when that one is slow, all
# three tries would wait for it.
for try in 1 2 3; do
  # As root from the start: what apt runs as root couldn't be ended otherwise.
  sudo env "PATH=$PATH" timeout --kill-after=10 300 npx playwright install-deps "$@" &&
    timeout --kill-after=10 300 npx playwright install "$@" && exit 0
  echo "::warning::Try $try of 3: the browsers aren't there"
  sudo sed -i "/azure/d" /etc/apt/apt-mirrors.txt || true
done
exit 1
