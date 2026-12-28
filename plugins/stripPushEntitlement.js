const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Ad Hoc dev profile does not include Push; local notifications do not need aps-environment.
 * Strips the entitlement added by expo-notifications autolinking.
 */
function withStripPushEntitlement(config) {
  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['aps-environment'];
    return mod;
  });
}

module.exports = withStripPushEntitlement;