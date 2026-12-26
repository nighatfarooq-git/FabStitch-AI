const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Minimal Metro configuration for development
 * Excludes problematic TensorFlow.js backends that cause bundling issues
 */
const config = {
  resolver: {
    assetExts: ['bin', 'txt', 'jpg', 'png', 'json', 'tflite', 'pb'],
    sourceExts: ['js', 'json', 'ts', 'tsx', 'jsx'],
    alias: {
      // Polyfills for Node.js modules
      'buffer': require.resolve('buffer'),
    },
    // Exclude problematic modules during development
    blockList: [
      /node_modules\/@tensorflow\/tfjs-backend-webgpu/,
      /node_modules\/@mediapipe\/pose/,
    ],
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);