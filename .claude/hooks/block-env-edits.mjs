import { basename } from 'node:path'
import { json } from 'node:stream/consumers'

const { tool_input: input } = await json(process.stdin)

// Any shell command that names .env is blocked, as reads can't be told from writes reliably.
// .env.example and process.env are fine.
const NAMES_ENV_FILE = /(?<![\w.])\.env(?![\w-]|\.\w)/

const touchesEnvFile = input.command ? NAMES_ENV_FILE.test(input.command) : basename(input.file_path) === '.env'

if (touchesEnvFile) {
  console.error("Accountable's hook blocks you from touching .env. Ask the user to make the change themselves.")
  process.exit(2)
}
