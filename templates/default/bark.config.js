module.exports = ({ platform }) => ({
  name: '{{name}}',
  identifier: '{{identifier}}',
  // Builds for an iPhone or iPad are signed, which takes a provisioning profile
  // that covers the identifier.
  build: platform === 'ios' ? { provisioningProfile: 'App.mobileprovision' } : {}
})
