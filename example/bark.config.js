module.exports = ({ hosts }) => ({
  name: 'Bark Example',
  identifier: 'to.holepunch.bark.example',
  // Builds for an iPhone or iPad are signed, which takes a provisioning profile
  // that covers the identifier. Builds for a simulator aren't.
  build: hosts.includes('ios-arm64') ? { provisioningProfile: 'App.mobileprovision' } : {}
})
