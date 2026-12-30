import { json } from 'node:stream/consumers'

const READING_COMMANDS = ['cat', 'cd', 'cut', 'echo', 'grep', 'head', 'ls', 'nl', 'pwd', 'tail', 'tr', 'wc']
const READING_GIT_COMMANDS = [
  'blame',
  'cat-file',
  'diff',
  'grep',
  'log',
  'ls-files',
  'ls-tree',
  'merge-base',
  'rev-list',
  'rev-parse',
  'show',
  'status',
]

// Anything these don't match is blocked, such as a redirect to a file, $(...), a subshell or a comment.
const IGNORED = /[ \t]+|\\\n|(?:[12&]?> ?\/dev\/null|2>&1)(?![^\s;|&])/
const SEPARATOR = /[|&;\n]+/
const SINGLE_QUOTED = /'[^']*'/
const DOUBLE_QUOTED = /"(?:[^"\\$`]|\\[^\n]|\$(?=["\s|)]))*"/
const UNQUOTED = /\\[^\n]|[^\s'"\\$`<>|&;(){}#]|(?<![\s;|&]|^)#/
const WORD = new RegExp(`(?:${[SINGLE_QUOTED, DOUBLE_QUOTED, UNQUOTED].map((part) => part.source).join('|')})+`)
const TOKEN = new RegExp(`(${IGNORED.source})|(${SEPARATOR.source})|(${WORD.source})`, 'gy')

const { tool_input: input } = await json(process.stdin)

const commands = splitIntoCommands(input.command)
if (!commands?.every(onlyReads)) {
  console.error(`The reviewer can only run commands that read. Use these, joined with |, && or ; if you need to:
- ${READING_COMMANDS.join(', ')}
- git ${READING_GIT_COMMANDS.join(', ')}
Put patterns and names like 'HEAD@{1}' in single quotes, and leave out $variables, comments and redirects to files.`)
  process.exit(2)
}

function splitIntoCommands(line) {
  const tokens = [...line.matchAll(TOKEN)]
  if (tokens.map(([text]) => text).join('') !== line) return null

  const commands = [[]]
  for (const [, , separator, word] of tokens) {
    if (separator) commands.push([])
    if (word) commands.at(-1).push(withoutQuotes(word))
  }
  return commands.filter((words) => words.length > 0)
}

function withoutQuotes(word) {
  return word.replace(/'([^']*)'|"((?:\\.|[^"\\])*)"|\\(.)/gs, '$1$2$3')
}

function onlyReads([program, ...args]) {
  return program === 'git' ? gitOnlyReads(args) : READING_COMMANDS.includes(program)
}

function gitOnlyReads(args) {
  const [subcommand, ...options] = args.filter((arg) => arg !== '--no-pager')
  // --output writes to a file, and git grep's -O opens a program. Git also accepts shortened names.
  const writes = options.some((option) => /^--(ou|op)/.test(option) || (subcommand === 'grep' && /^-\w*O/.test(option)))
  return READING_GIT_COMMANDS.includes(subcommand) && !writes
}
