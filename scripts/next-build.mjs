/* Apple wants a new build number for every upload, the same for the app and its widget. This adds 1 to both.
     npm run next-build */
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = 'ios/App/App.xcodeproj/project.pbxproj'
const EACH = /CURRENT_PROJECT_VERSION = (\d+);/g
const text = readFileSync(FILE, 'utf8')
const next = Math.max(...[...text.matchAll(EACH)].map((m) => Number(m[1]))) + 1
writeFileSync(FILE, text.replace(EACH, `CURRENT_PROJECT_VERSION = ${next};`))
console.log(`Build number ${next}, for the app and its widget.`)
