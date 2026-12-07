const bareDevice = require('bare-device')

module.exports = async function devices(opts = {}) {
  const { platform, json = false } = opts

  let list = await bareDevice.devices()

  if (platform) list = list.filter((device) => device.platform === platform)

  const rows = list.map(({ id, name, platform, kind, host, running }) => ({
    id,
    name,
    platform,
    kind,
    host,
    running
  }))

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
