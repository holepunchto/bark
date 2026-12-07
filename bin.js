#!/usr/bin/env node
const { command, arg, flag, summary, footer, bail, argv } = require('paparam')
const pkg = require('./package')

const PASSTHROUGH = 'Arguments after -- are passed to the app.'

const devices = command(
  'devices',
  summary('List the devices apps can run on'),
  flag('--platform <name>', 'Only list devices for this platform'),
  flag('--json', 'Print the devices as JSON'),
  async ({ flags }) => {
    await require('./lib/commands/devices')(flags)
  }
)

const dev = command(
  'dev',
  summary('Run the app on a device and refresh it as its files change'),
  flag('--platform <name>', 'The platform to run on (default: the current platform)'),
  flag('--device|-d <name>', 'The name or ID of the device to run on'),
  flag('--port <port>', 'The port to serve updates on (default: 9000)'),
  footer(PASSTHROUGH),
  async ({ flags }) => {
    const { platform, device, port } = flags

    await require('./lib/commands/dev')({
      platform,
      device,
      port: port ? Number(port) : undefined,
      args: passthrough
    })
  }
)

const run = command(
  'run',
  summary('Build the app as it ships and run it on a device'),
  flag('--platform <name>', 'The platform to run on (default: the current platform)'),
  flag('--device|-d <name>', 'The name or ID of the device to run on'),
  footer(PASSTHROUGH),
  async ({ flags }) => {
    const { platform, device } = flags

    await require('./lib/commands/run')({ platform, device, args: passthrough })
  }
)

const build = command(
  'build',
  summary('Build the app for distribution'),
  flag('--host <host>', 'The host to build for (default: the current host)').multiple(),
  flag('--out|-o <dir>', 'The output directory (default: out)'),
  flag('--package', 'Package the app for distribution'),
  async ({ flags }) => {
    const { host, out } = flags

    await require('./lib/commands/build')({
      hosts: host && host.length > 0 ? host : undefined,
      out,
      package: flags.package
    })
  }
)

const test = command(
  'test',
  summary('Run the tests of the app on a device'),
  arg('[entry]', 'The entry point of the tests (default: test)'),
  flag('--platform <name>', 'The platform to run on (default: the current platform)'),
  flag('--device|-d <name>', 'The name or ID of the device to run on'),
  footer(PASSTHROUGH),
  async ({ args, flags }) => {
    const { platform, device } = flags

    await require('./lib/commands/test')({
      entry: args.entry,
      platform,
      device,
      args: passthrough
    })
  }
)

const create = command(
  'create',
  summary('Create a new app'),
  arg('<dir>', 'The directory to create the app in'),
  flag('--name <name>', 'The name of the app (default: the name of the directory)'),
  flag('--identifier <id>', 'The unique identifier of the app'),
  ({ args, flags }) => {
    const { name, identifier } = flags

    require('./lib/commands/create')({ dir: args.dir, name, identifier })
  }
)

const doctor = command(
  'doctor',
  summary('Check what the app and this machine are missing'),
  async () => {
    await require('./lib/commands/doctor')()
  }
)

const clean = command('clean', summary('Remove what Bark has written'), async () => {
  await require('./lib/commands/clean')()
})

const cmd = command(
  pkg.name,
  summary(pkg.description),
  flag('--version|-v', 'Print the current version'),
  create,
  dev,
  run,
  build,
  test,
  devices,
  doctor,
  clean,
  bail(onbail),
  ({ flags }) => {
    if (flags.version) return console.log(`v${pkg.version}`)

    console.log(cmd.help())
  }
)

function onbail({ reason, flag, arg, err }) {
  process.exitCode = 1

  if (err) return console.error(`bark: ${err.message}`)

  const subject = flag ? flag.name : arg ? arg.value : null

  console.error(subject ? `bark: ${reason}: ${subject}` : `bark: ${reason}`)
}

// Everything after `--` is passed to the app as it is, rather than parsed.
const input = argv()
const separator = input.indexOf('--')
const passthrough = separator === -1 ? [] : input.slice(separator + 1)

cmd.parse(separator === -1 ? input : input.slice(0, separator))
