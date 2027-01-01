const os = require('os')
const path = require('path')
const bareBuild = require('bare-build')
const config = require('../config')
const assets = require('../assets')
const transforms = require('../transforms')
const compile = require('../compile')
const trim = require('../trim')

module.exports = async function* build(opts = {}) {
  const {
    base = process.cwd(),
    hosts = [`${os.platform()}-${os.arch()}`],
    out = 'out',
    package: pkg = false
  } = opts

  const dir = path.resolve(base, out)
  const platforms = new Map()

  for (const host of hosts) {
    const platform = host.split('-', 1)[0]

    if (!platforms.has(platform)) platforms.set(platform, [])

    platforms.get(platform).push(host)
  }

  // Each platform is configured on its own, such as to sign it differently.
  for (const [platform, hosts] of platforms) {
    const project = await config(base, { platform, device: null, hosts, mode: 'build' })

    assets.write(project.assets)

    yield { type: 'build', platform, hosts, out: dir }

    const { readModule, aliases } = compile('production', project)

    for await (const resource of bareBuild(project.entry, {
      ...project.build,
      readModule: await trim(project, { hosts, readModule, aliases }),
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
      if (resource.type === 'file') continue

      yield { type: 'built', kind: resource.type, path: resource.path }
    }
  }
}
