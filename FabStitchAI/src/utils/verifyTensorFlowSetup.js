/**
 * TensorFlow.js Setup Verification Script
 * This script can be run to verify that TensorFlow.js is properly configured
 */

import { initializeTensorFlow, testTensorFlowFunctionality, getTensorFlowInfo } from './tensorflowSetup';

/**
 * Comprehensive verification of TensorFlow.js setup
 */
export const verifyTensorFlowSetup = async () => {
  console.log('🚀 Starting TensorFlow.js setup verification...');
  
  const results = {
    initialization: false,
    basicFunctionality: false,
    info: null,
    errors: []
  };

  try {
    // Step 1: Initialize TensorFlow.js
    console.log('📦 Initializing TensorFlow.js...');
    results.initialization = await initializeTensorFlow();
    
    if (!results.initialization) {
      results.errors.push('Failed to initialize TensorFlow.js');
      return results;
    }

    // Step 2: Get TensorFlow.js info
    console.log('ℹ️ Getting TensorFlow.js information...');
    results.info = getTensorFlowInfo();
    console.log('TensorFlow.js Info:', JSON.stringify(results.info, null, 2));

    // Step 3: Test basic functionality
    console.log('🧪 Testing basic TensorFlow.js functionality...');
    results.basicFunctionality = await testTensorFlowFunctionality();

    if (results.basicFunctionality) {
      console.log('✅ TensorFlow.js setup verification completed successfully!');
      console.log('📊 Summary:');
      console.log(`   - Version: ${results.info.version}`);
      console.log(`   - Backend: ${results.info.backend}`);
      console.log(`   - WebGL Support: ${results.info.features.webgl ? 'Yes' : 'No'}`);
      console.log(`   - Memory: ${JSON.stringify(results.info.memory)}`);
    } else {
      results.errors.push('Basic functionality tests failed');
    }

  } catch (error) {
    console.error('❌ TensorFlow.js setup verification failed:', error);
    results.errors.push(error.message);
  }

  return results;
};

/**
 * Quick verification that can be called from components
 */
export const quickVerifyTensorFlow = async () => {
  try {
    const initialized = await initializeTensorFlow();
    if (initialized) {
      const info = getTensorFlowInfo();
      return {
        success: true,
        version: info.version,
        backend: info.backend
      };
    }
    return { success: false, error: 'Initialization failed' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};