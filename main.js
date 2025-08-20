// @ts-check
import * as fs from 'fs'
import * as path from 'path'
import * as cp1252 from 'windows-1252'
import translateFunction from './translators/example.js'

import config from './config.js'

async function transformFile(filePath = '') {
  const { maxBatchSize } = config

  const lines = []
  let batch = []

  let input = cp1252.decode(fs.readFileSync(filePath))

  /** @type {RegExpMatchArray | null} */
  let match = null
  while (input) {
    /* Capture strings like (including whitespace and line end)
    `
    [/Dialog:00]
    `
    */
    if ((match = input.match(/^\s*(?:\[.+\])?\s*/))) {
      lines.push(match[0])
      input = input.slice(match[0].length)
    }

    /**
     * Capture whitespace and text until the next [/Control] block or line end
     *
     * Colons at the start are included into whitespace string, like `: `
     * These usually come from lines like `[/Aya]: `
     *
     * Mind the dangling group at the end, which may result
     * in capturing empty whitespace and text, hence the check for text capture
     */
    if ((match = input.match(/^([\s:]*)([^[\r\n]*)(?:\[)?/))) {
      const [_, whitespace, text] = match
      if (text) {
        lines.push(whitespace)

        batch.push({ line: lines.length, text })
        lines.push(text)
        input = input.slice(whitespace.length + text.length)
      }
    }

    if (!input || batch.length >= maxBatchSize) {
      const result = await translateFunction(batch.map(x => x.text))

      for (let i = 0; i < batch.length; i++) {
        lines[batch[i].line] = result[i].replace(/"/g, '“')
      }

      batch = []
    }
  }

  return lines.join('')
}

async function main() {
  const { workDir } = config
  if (!workDir) {
    throw new Error('No Parasite Eve translation tools directory (workDir) specified')
  }

  for (const dir of [
    path.join(workDir, 'extracted', 'dlgmain'),
    path.join(workDir, 'extracted', 'dothers'),
  ]) {
    const outputDirPath = path.join(workDir, 'import', path.basename(dir))
    if (!fs.existsSync(outputDirPath)) {
      fs.mkdirSync(outputDirPath)
    }

    const fileNames = fs.readdirSync(dir)
    for (const fileName of fileNames) {
      const filePath = path.join(dir, fileName)
      if (fileName.startsWith('slus')) {
        continue
      }

      const outputFilePath = path.join(outputDirPath, fileName)

      console.log(`Transforming file ${fileName}`)
      const transformedFile = await transformFile(filePath)

      fs.writeFileSync(outputFilePath, new Uint8Array(cp1252.encode(transformedFile)))
    }
  }
}

main()
