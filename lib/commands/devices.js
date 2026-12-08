const bareDevice = require('bare-device')

module.exports = async function* devices(opts = {}) {
  const { platform } = opts

  for (const { id, name, platform: found, kind, host, running } of await bareDevice.devices()) {
    if (platform && found !== platform) continue

    yield { type: 'device', id, name, platform: found, kind, host, running }
  }
}
