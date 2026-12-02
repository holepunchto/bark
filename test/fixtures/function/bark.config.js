module.exports = ({ platform, mode }) => ({
  identifier: `to.holepunch.${platform}.${mode}`,
  build: { sign: platform === 'ios' }
})
