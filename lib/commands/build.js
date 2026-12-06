const os = require('os')
const path = require('path')
const bareBuild = require('bare-build')
const config = require('../config')
const transforms = require('../transforms')
const compile = require('../compile')
const { status, location } = require('../output')

module.exports = async function build(opts = {}) {
  const {
    base = process.cwd(),
    hosts = [`${os.platform()}-${os.arch()}`],
    out = 'out',
    package: pkg = false
  } = opts

  const platforms = new Map()

  for (const host of hosts) {
    const platform = host.split('-', 1)[0]

    if (!platforms.has(platform)) platforms.set(platform, [])

    platforms.get(platform).push(host)
  }

  // Each platform is configured on its own, such as to sign it differently.
  for (const [platform, hosts] of platforms) {
    const project = await config(base, { platform, device: null, hosts, mode: 'build' })

    const dir = path.resolve(base, out, platform)

    status(`Building for ${hosts.join(', ')} into ${location(dir)}`)

    const { readModule, aliases } = compile('production')

    for await (const resource of bareBuild(project.entry, {
      ...project.build,
      readModule,
      aliases,
      base,
      name: project.name,
      identifier: project.identifier,
      hosts,
      out: dir,
      runtime: project.runtime,
      transforms: transforms(project, { minify: true }),
      package: pkg || project.build.package
    })) {
      if (resource.type !== 'file') status(`Built ${location(resource.path)}`)
    }
  }
}
