module.exports = ({ platform }) => ({
  name: 'Bark Example',
  identifier: 'to.holepunch.bark.example',
  // Builds for an iPhone or iPad are signed, which takes a provisioning profile
  // that covers the identifier.
  build: platform === 'ios' ? { provisioningProfile: 'App.mobileprovision' } : {}
})
