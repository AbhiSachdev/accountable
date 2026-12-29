import { spawnSync } from 'node:child_process'
import { json } from 'node:stream/consumers'

const { stop_hook_active: alreadyBlockedOnce } = await json(process.stdin)
if (alreadyBlockedOnce) process.exit(0)

const check = spawnSync('npm run check:quick', {
  shell: true,
  cwd: process.env.CLAUDE_PROJECT_DIR,
  encoding: 'utf8',
})
if (check.status === 0) process.exit(0)

console.error(`npm run check:quick failed. Fix the cause, then run it again yourself, as this hook only blocks once.

${outputOfFailedJobs(check.stdout) || check.stdout + check.stderr}`)
// Claude Code only blocks on exit code 2
process.exit(2)

function outputOfFailedJobs(output) {
  const failedJobs = [...output.matchAll(/^(\[.+?\]) .* exited with code (?!0$)/gm)].map(([, job]) => job)
  return output
    .split('\n')
    .filter((line) => failedJobs.some((job) => line.startsWith(job)))
    .join('\n')
}
