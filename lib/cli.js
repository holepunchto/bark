const path = require('path')
const { styleText } = require('util')

const colors = { ok: 'green', warn: 'yellow', fail: 'red' }

const platforms = {
  darwin: 'macOS',
  ios: 'iOS',
  android: 'Android',
  linux: 'Linux',
  win32: 'Windows'
}

// Log the events of a command with `format`, and resolve once it's done. With
// `stoppable`, the command is given a signal that the first Ctrl+C aborts, and
// a second exits without waiting for it to stop.
exports.run = async function run(command, opts, format, { stoppable = false } = {}) {
  if (!stoppable) {
    for await (const event of command(opts)) format(event)
    return
  }

  const controller = new AbortController()

  const done = (async () => {
    for await (const event of command({ ...opts, signal: controller.signal })) format(event)
  })()

  const onsignal = () => {
    if (controller.signal.aborted) process.exit(1)

    controller.abort()
  }

  process.on('SIGINT', onsignal).on('SIGTERM', onsignal)

  try {
    await done
  } finally {
    process.off('SIGINT', onsignal).off('SIGTERM', onsignal)
  }

  // Connections to the app and its devices would otherwise keep the process
  // going.
  if (controller.signal.aborted) process.exit()
}

exports.create = function create(event) {
  switch (event.type) {
    case 'create':
      status(`Created ${event.name} in ${location(event.base)}`)
      break
    case 'identifier':
      status(`Change the identifier ${event.identifier} in bark.config.js before you ship the app`)
      break
  }
}

exports.build = function build(event) {
  switch (event.type) {
    case 'build':
      status(`Building for ${event.hosts.join(', ')} into ${location(event.out)}`)
      break
    case 'built':
      status(`Built ${location(event.path)}`)
      break
  }
}

exports.dev = function dev(event) {
  switch (event.type) {
    case 'pack':
      status(`Packing for ${event.host}`)
      break
    case 'build':
      status(`Building into ${location(event.out)}`)
      break
    case 'serve':
      status(`Serving updates on port ${event.port}`)
      break
    case 'launch':
      if (event.device === null) status(`Built into ${location(event.out)}, launch it yourself`)
      else status(`Launched on ${event.device}`)
      break
    case 'watch':
      status(`Watching ${event.files} files`)
      break
    case 'connect':
      status('App connected')
      break
    case 'update':
      status('App updated')
      break
    case 'failure':
      failure(event.message)
      break
    default:
      output(event)
  }
}

exports.running = function running(event) {
  switch (event.type) {
    case 'build':
      status(`Building into ${location(event.out)}`)
      break
    case 'launch':
      status(`Launched on ${event.device}`)
      break
    case 'exit':
      // Not every platform reports how an app exits.
      if (event.code !== null) status(`App exited with code ${event.code}`)
      else if (event.signal !== null) status(`App stopped by ${event.signal}`)
      else status('App closed')

      if (event.code) process.exitCode = event.code
      break
    default:
      output(event)
  }
}

exports.test = function test(event) {
  if (event.type === 'result' && !event.ok) process.exitCode = 1
}

// The devices are printed once they are all known, as a table is as wide as
// its widest cell.
exports.devices = function devices({ json = false } = {}) {
  const found = []

  return {
    format(event) {
      if (event.type === 'device') found.push(event)
    },
    print() {
      const rows = found.map(({ type, ...device }) => device)

      if (json) return console.log(JSON.stringify(rows, null, 2))

      if (rows.length === 0) return console.log('No devices found')

      console.log(
        table([
          ['NAME', 'ID', 'PLATFORM', 'KIND', 'HOST', 'STATE'],
          ...rows.map((row) => [
            row.name,
            row.id,
            row.platform,
            row.kind,
            row.host,
            row.running ? 'running' : 'stopped'
          ])
        ])
      )
    }
  }
}

exports.doctor = function doctor() {
  let group

  return (event) => {
    if (event.type !== 'check') return

    if (event.platform !== group) {
      group = event.platform

      console.log(group === null ? 'Project' : platforms[group] || group)
    }

    console.log(`  ${styleText(colors[event.status], event.status.padEnd(4))}  ${event.message}`)

    if (event.status === 'fail') process.exitCode = 1
  }
}

exports.clean = function clean(event) {
  if (event.type === 'remove') status(`Removed ${location(event.path)}`)
}

// The commands to run next, such as after creating an app.
exports.next = function next(commands) {
  console.log(`\n${commands.map((command) => `  ${command}`).join('\n')}\n`)
}

exports.location = location

// What the app prints goes where it printed it.
function output(event) {
  if (event.type === 'stdout') console.log(event.line)
  else if (event.type === 'stderr') console.error(event.line)
}

function status(message) {
  console.log(styleText('dim', message))
}

function failure(message) {
  console.error(styleText('red', `\n${message}\n`))
}

// Paths are shown as they would be typed from where the command was run.
function location(file) {
  return path.relative(process.cwd(), file) || '.'
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)))

  return rows
    .map((row) =>
      row
        .map((cell, i) => cell.padEnd(widths[i]))
        .join('  ')
        .trimEnd()
    )
    .join('\n')
}
