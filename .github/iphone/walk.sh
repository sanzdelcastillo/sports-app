#!/bin/bash
# Walks through the app on the simulated iPhone $UDID, one part after the other, and says at the end if any part failed.
set -o pipefail
failed=0

part() { # part <number> <test>…
  local number=$1
  shift
  for _ in 1 2 3; do
    rm -rf "walk$number.xcresult"
    xcodebuild test-without-building -project ios/App/App.xcodeproj -scheme Walk -destination "id=$UDID" -derivedDataPath build \
      -resultBundlePath "walk$number.xcresult" "${@/#/-only-testing:Walk/Walk/}" 2>&1 \
      | tee part.log | grep -E "error:|passed|failed|WALK|\*\*" | tail -40 && { cat part.log >> walk.log; return; }
    cat part.log >> walk.log
    # On a slow Mac Apple's test runner sometimes does not start at all. That says nothing about the app, so once more.
    grep -q "Test Case .* started" part.log && break
  done
  failed=1
}

# A certificate that only this simulated iPhone trusts, for a server that only this Mac can reach.
practice_server() {
  mkdir -p tls
  printf '[req]\ndistinguished_name=dn\n[dn]\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=keyCertSign,cRLSign\n[leaf]\nbasicConstraints=CA:FALSE\nsubjectAltName=DNS:localhost\nextendedKeyUsage=serverAuth\n' > tls/openssl.cnf
  openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 30 -subj "/CN=Pitchside walk" -config tls/openssl.cnf -extensions ca -keyout tls/ca.key -out tls/ca.pem 2>/dev/null
  openssl req -newkey rsa:2048 -nodes -subj "/CN=localhost" -config tls/openssl.cnf -keyout tls/localhost.key -out tls/localhost.csr 2>/dev/null
  openssl x509 -req -sha256 -days 30 -in tls/localhost.csr -CA tls/ca.pem -CAkey tls/ca.key -CAcreateserial -extfile tls/openssl.cnf -extensions leaf -out tls/localhost.pem 2>/dev/null
  xcrun simctl keychain "$UDID" add-root-cert tls/ca.pem
  python3 .github/iphone/server.py tls > server.log 2>&1 &
  server=$!
}

# What the app itself wrote down about its alerts and what Siri would say.
app_log() {
  mkdir -p out/shots
  xcrun simctl spawn "$UDID" log show --last 60m --style compact --predicate 'subsystem == "com.pitchside.app"' | tail -80 > out/kickoffs.txt || true
  cat server.log >> out/kickoffs.txt || true
}

# iphone/only-first… opens the app on brand-new iPhones and spoils its first load, to see that the first screen always comes.
if [[ "$GITHUB_REF_NAME" == *only-first* ]]; then
  exec .github/iphone/first-open.sh
fi
# iphone/only-old… walks a new fan through the app on the oldest iOS that can install it (iphone.yml).
if [[ "$GITHUB_REF_NAME" == *only-old* ]]; then
  part 1 test1NewFan test2AlertsAndMemory
  part 6 test8NewPages
  app_log
  exit $failed
fi
# iphone/only-siri… walks through the evening note and Siri.
if [[ "$GITHUB_REF_NAME" == *only-siri* ]]; then
  practice_server
  part 1 testEveningNote
  part 2 testSiri
  app_log
  kill $server 2>/dev/null
  exit $failed
fi
if [[ "$GITHUB_REF_NAME" == *only-alerts* ]]; then
  mkdir -p out/shots diag
  part 1 testCalendarThenAlerts
  xcrun simctl spawn "$UDID" log show --last 8m --style compact --predicate '(process == "SpringBoard" OR process == "usernotificationsd" OR process == "App" OR process == "MobileCal" OR process == "lsd" OR process == "dataaccessd") AND (eventMessage CONTAINS[c] "webcal" OR eventMessage CONTAINS[c] "mobilecal" OR eventMessage CONTAINS[c] "openurl" OR eventMessage CONTAINS[c] "open url")' | cut -c1-600 | tail -250 > out/system-says-calendar.txt || true
  # The same address, opened by the Mac instead of by the app.
  xcrun simctl terminate "$UDID" com.pitchside.app || true
  { echo "From the Mac:"; xcrun simctl openurl "$UDID" "webcal://pitchside-multibrands1.vercel.app/calendar.ics?teams=33,49&country=US"; echo "exit $?"; } > out/opened-by-the-mac.txt 2>&1
  sleep 12
  xcrun simctl io "$UDID" screenshot --type=jpeg out/shots/50-opened-by-the-mac.jpg || true
  xcrun simctl spawn "$UDID" launchctl list | grep -i "mobilecal\|springboard" >> out/opened-by-the-mac.txt || true
  # A phone without a memory of our question.
  xcrun simctl uninstall "$UDID" com.pitchside.app || true
  part 2 testAskForAlerts
  xcrun xcresulttool export diagnostics --path walk2.xcresult --output-path diag 2>&1 | tail -2
  find diag -type f | head -40 > out/diag.txt
  find diag -name '*pitchside*' -type f -size -3000k -exec grep -aE "⚡️|ermission|ERROR|error" {} + | cut -c1-400 | tail -300 > out/app-says.txt || true
  xcrun simctl spawn "$UDID" log show --last 16m --style compact --predicate '(process == "SpringBoard" OR process == "usernotificationsd" OR process == "App") AND (eventMessage CONTAINS[c] "pitchside") AND (eventMessage CONTAINS[c] "uthoriz" OR eventMessage CONTAINS[c] "ermission" OR eventMessage CONTAINS[c] "alert" OR eventMessage CONTAINS[c] "ompt")' | cut -c1-500 | tail -260 > out/system-says.txt || true
  app_log
  exit $failed
fi
# iphone/only-goals… walks through the goal alerts and the score on the lock screen.
goal_parts() {
  export UDID GOALS="$PWD/goals"
  node .github/iphone/goal-payloads.mjs "$GOALS" | tee -a walk.log
  # xcodebuild hands these to the walk without their first two words.
  export TEST_RUNNER_PRACTICE_GAME="$(cat goals/game.txt)" TEST_RUNNER_PRACTICE_LOCK="$(cat goals/lock.json)"
  practice_server
  part 1 testGoalAlerts
  part 2 testLockScreen
}
if [[ "$GITHUB_REF_NAME" == *only-goals* ]]; then
  goal_parts
  app_log
  kill $server 2>/dev/null
  exit $failed
fi
# iphone/only-french… walks a new fan through the app on a phone that is set to French.
set_language() { # set_language fr-CA fr_CA
  xcrun simctl spawn "$UDID" defaults write -g AppleLanguages -array "$1" en-US
  xcrun simctl spawn "$UDID" defaults write -g AppleLocale "$2"
  # It takes a restart to take that in.
  xcrun simctl shutdown "$UDID"
  xcrun simctl boot "$UDID" && xcrun simctl bootstatus "$UDID" -b >/dev/null
  xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
}
if [[ "$GITHUB_REF_NAME" == *only-french* ]]; then
  set_language fr-CA fr_CA
  part 1 testFrench
  part 2 testFrenchShortcut
  part 3 test0StoreWidget test6WidgetPictures
  app_log
  exit $failed
fi
# A branch named iphone/only-widget… walks through the widget alone, and iphone/only-new… through the newest pages.
if [[ "$GITHUB_REF_NAME" == *only-widget* ]]; then
  part 1 test0StoreWidget test6WidgetPictures test7WidgetOnTheHomeScreen
  exit $failed
fi
# iphone/only-store… draws the widget for the App Store picture, and nothing else.
if [[ "$GITHUB_REF_NAME" == *only-store* ]]; then
  part 1 test0StoreWidget
  exit $failed
fi
# iphone/only-voice… writes down what VoiceOver finds on each screen.
if [[ "$GITHUB_REF_NAME" == *only-voice* ]]; then
  part 1 testVoiceOver
  exit $failed
fi
if [[ "$GITHUB_REF_NAME" == *only-new* ]]; then
  part 1 test6WidgetPictures test7WidgetOnTheHomeScreen
  part 6 test8NewPages
  xcrun simctl ui "$UDID" content_size accessibility-medium
  part 7 test9LargerLetters
  exit $failed
fi

# A slow Mac needs two runs for the whole walk: iphone/first… and iphone/second….
part 1 test1NewFan test2AlertsAndMemory

if [[ "$GITHUB_REF_NAME" != *second* ]]; then
  xcrun simctl ui "$UDID" appearance dark
  part 2 test3Dark
  xcrun simctl ui "$UDID" appearance light

  part 6 test8NewPages
  # As a fan who reads with larger letters has the phone.
  xcrun simctl ui "$UDID" content_size accessibility-medium
  part 7 test9LargerLetters
  xcrun simctl ui "$UDID" content_size large
  part 8 testVoiceOver
fi
[[ "$GITHUB_REF_NAME" == *first* ]] && { app_log; exit $failed; }

practice_server
part 3 test4AlertsRing
part 9 testEveningNote testSiri
part 5 test0StoreWidget test6WidgetPictures test7WidgetOnTheHomeScreen

# The whole phone in Spanish, as a fan in Mexico has it.
set_language es-MX es_MX
part 4 test5Spanish
kill $server 2>/dev/null

app_log
# And what the phone made of the calendar link.
xcrun simctl spawn "$UDID" log show --last 60m --style compact --predicate 'eventMessage CONTAINS[c] "webcal"' | cut -c1-400 | tail -40 > out/webcal.txt || true
{
  echo "--- the same link, opened from outside the app"
  xcrun simctl openurl "$UDID" "webcal://pitchside-multibrands1.vercel.app/calendar.ics?teams=49&country=us" 2>&1
} >> out/webcal.txt || true
sleep 12
xcrun simctl io "$UDID" screenshot --type=png raw-webcal.png >/dev/null 2>&1 && sips -s format jpeg -s formatOptions 80 -Z 1400 raw-webcal.png --out out/shots/50-calendar-from-outside.jpg >/dev/null || true

exit $failed
