/* Packs the app code the server shares with the phone (src/server) into api/_app.js, one plain file the live server
   can run. Run it after changing anything the calendar uses; `npm test` fails when the packed file is out of date.
     npm run build:server */
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const FILE = new URL('../api/_app.js', import.meta.url)

export async function pack() {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('../src/server/calendar.ts', import.meta.url))],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    legalComments: 'none',
    define: { 'import.meta.env': '{}' },
    banner: { js: '/* Made by scripts/build-server.mjs from src/server. Do not edit: change the source and run "npm run build:server". */' },
  })
  return outputFiles[0].text
}

export const isUpToDate = async () => readFileSync(FILE, 'utf8') === (await pack())

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = await pack()
  writeFileSync(FILE, code)
  console.log(`api/_app.js: ${Math.round(code.length / 1024)} KB`)
}
