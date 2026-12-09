const { find } = require('bare-device')

module.exports = async function target(opts = {}) {
  const { platform, device: name, mode } = opts

  const device = await find({ platform, name })

  return { platform: device.platform, device, hosts: [device.host], mode }
}
