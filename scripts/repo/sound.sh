#!/usr/bin/env bash
# On GitHub's machines, which have no sound: a sound card that plays to nobody. Without one Firefox gives up on
# every file that is only sound as soon as it plays, and its AudioContext stands still.
sudo apt-get install -y --no-install-recommends pulseaudio pulseaudio-utils || exit 1
pulseaudio --start --exit-idle-time=-1
pactl load-module module-null-sink sink_name=nobody
pactl info
