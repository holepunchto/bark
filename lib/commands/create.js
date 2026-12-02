const fs = require('fs')
const path = require('path')
const pkg = require('../../package')
const { status } = require('../output')

const template = path.join(__dirname, '..', '..', 'templates', 'default')

// npm leaves `.gitignore` files out when it packs a package.
const renamed = { gitignore: '.gitignore' }

module.exports = function create(opts = {}) {
  const { dir } = opts

  const target = path.resolve(dir)

  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    throw new Error(`${dir} is not empty`)
  }

  const name = opts.name || path.basename(target)
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  // Android does not allow hyphens in an identifier.
  const identifier = opts.identifier || `com.example.${slug.replaceAll('-', '')}`

  const values = { name, package: slug, identifier, version: pkg.version }

  fs.mkdirSync(target, { recursive: true })

  for (const file of fs.readdirSync(template)) {
    const source = fs.readFileSync(path.join(template, file), 'utf8')

    fs.writeFileSync(
      path.join(target, renamed[file] || file),
      source.replace(/{{(\w+)}}/g, (match, key) => escape(values[key]))
    )
  }

  status(`Created ${name} in ${target}`)

  if (!opts.identifier) {
    status(`Change the identifier ${identifier} in bark.config.js before you ship the app`)
  }

  console.log(
    `\n  cd ${path.relative(process.cwd(), target) || '.'}\n  npm install\n  npx bark dev\n`
  )
}

// The values end up in single quoted strings.
function escape(value) {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")
}
