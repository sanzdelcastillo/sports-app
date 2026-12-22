/* Writes the version number in package.json into the iPhone and Android projects, so all three always agree.
   Runs as part of `npm run cap:sync`. The build number (1, 2, 3…) goes up with `npm run next-build` before each upload. */
import { readFileSync, writeFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

function edit(file, pattern, value) {
  const text = readFileSync(file, 'utf8')
  if (!text.match(pattern)) throw new Error(`No version number found in ${file}`)
  const next = text.replace(pattern, value)
  if (next !== text) writeFileSync(file, next)
}

edit('ios/App/App.xcodeproj/project.pbxproj', /MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
edit('android/app/build.gradle', /versionName "[^"]*"/, `versionName "${version}"`)
console.log(`Version ${version} everywhere.`)
