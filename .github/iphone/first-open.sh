#!/bin/bash
# Opens the app for the very first time, again and again, and writes down when its first screen was there (out/first-open.txt).
# Some rounds spoil the first load on purpose: the app has to get over that by itself.
# "Only looking on" is the same with the app's own help turned off, to show what would happen without it.
app=build/Build/Products/Debug-iphonesimulator/App.app
name=com.pitchside.app
failed=0
read -r kind runtime < <(xcrun simctl list devices -j | python3 -c '
import json, sys
for runtime, phones in json.load(sys.stdin)["devices"].items():
    for phone in phones:
        if phone["udid"] == sys.argv[1]: print(phone["deviceTypeIdentifier"], runtime)' "$UDID")

# Only what was written since this round began.
page_log() { xcrun simctl spawn "$1" log show --start "$(date -r "$since" '+%Y-%m-%d %H:%M:%S')" --style compact --predicate 'subsystem == "com.pitchside.app" AND category == "page"' 2>/dev/null | grep -F "[$name:page]"; }

# round <what> <practice> <how long it may take> <must it come?> [new phone] [busy Mac] [stop the page's process]
round() {
  local what=$1 practice=$2 most=$3 must=$4 extras=" ${*:5} " phone=$UDID load=() came="" since
  if [[ "$extras" == *" new "* ]]; then
    phone=$(xcrun simctl create "First $RANDOM" "$kind" "$runtime")
    xcrun simctl boot "$phone" && xcrun simctl bootstatus "$phone" -b >/dev/null
  fi
  xcrun simctl terminate "$phone" "$name" 2>/dev/null
  xcrun simctl uninstall "$phone" "$name" 2>/dev/null
  xcrun simctl install "$phone" "$app"
  if [[ "$extras" == *" busy "* ]]; then
    for _ in $(seq "$(($(sysctl -n hw.ncpu) * 2))"); do yes >/dev/null & load+=($!); done
  fi
  since=$(date +%s)
  SIMCTL_CHILD_PRACTICE_PAGE="$practice" xcrun simctl launch "$phone" "$name" >/dev/null
  if [[ "$extras" == *" stop "* ]]; then
    # The page's process is stopped the moment it is there, before the page can be.
    for _ in $(seq 200); do pkill -9 -f com.apple.WebKit.WebContent && { echo "   (page process stopped $(($(date +%s) - since)) s after opening)" >> out/first-open.txt; break; }; sleep 0.05; done
  fi
  while [ $(($(date +%s) - since)) -lt "$most" ]; do
    sleep 5
    came=$(page_log "$phone" | grep -o "Drawn.*" | tail -1)
    [ -n "$came" ] && break
  done
  [ ${#load[@]} -gt 0 ] && kill "${load[@]}" 2>/dev/null
  xcrun simctl io "$phone" screenshot --type=jpeg "out/shots/$(echo "$what" | tr -c 'A-Za-z0-9\n' '-').jpg" >/dev/null 2>&1
  {
    echo "== $what: ${came:-NOTHING after $most s}"
    page_log "$phone" | sed 's/^/   /' | tail -40
  } | tee -a out/first-open.txt
  if [ -z "$came" ]; then
    [ "$must" = must ] && failed=1
    xcrun simctl spawn "$phone" log show --start "$(date -r "$since" '+%Y-%m-%d %H:%M:%S')" --style compact --predicate '(process == "App" AND subsystem BEGINSWITH "com.apple.WebKit") OR process CONTAINS "WebContent" OR eventMessage CONTAINS "WebContent"' 2>/dev/null | cut -c1-420 | tail -250 > "out/webkit-$(echo "$what" | tr -c 'A-Za-z0-9\n' '-').txt"
  fi
  xcrun simctl terminate "$phone" "$name" 2>/dev/null
  if [ "$phone" != "$UDID" ]; then xcrun simctl shutdown "$phone"; xcrun simctl delete "$phone"; fi
}

round "1 New phone, only looking on" watch 180 may new
round "2 New phone on a busy Mac, only looking on" watch 240 may new busy
round "3 Page process stopped, only looking on" watch 60 may stop
round "4 Page process stopped" "" 120 must stop
round "5 First load lost, only looking on" lost,watch 40 may
round "6 First load lost" lost 90 must
round "7 First load empty" empty 120 must
round "8 Nothing wrong" "" 120 must
round "9 New phone on a busy Mac" "" 300 must new busy
ls "$HOME/Library/Logs/DiagnosticReports" 2>/dev/null | grep -i webkit | tail -20 >> out/first-open.txt
exit $failed
