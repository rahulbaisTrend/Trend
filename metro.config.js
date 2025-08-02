const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Get the default Metro config
const config = getDefaultConfig(__dirname);

// Add resolver for parent directory node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, '../node_modules'),
];

// Add platforms if not already present
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Ensure proper resolution of Expo packages
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

module.exports = config;