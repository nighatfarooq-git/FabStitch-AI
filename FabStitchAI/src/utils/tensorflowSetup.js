/**
 * TensorFlow.js setup for React Native
 * Configures the platform adapter and initializes TensorFlow.js
 */

// Import TensorFlow.js for React Native
import '@tensorflow/tfjs-react-native';

// Import TensorFlow.js core
import * as tf from '@tensorflow/tfjs';

// Import platform-specific implementations
import '@tensorflow/tfjs-backend-cpu';
import '@tensorflow/tfjs-backend-webgl';

/**
 * Initialize TensorFlow.js platform for React Native
 * This must be called before using any TensorFlow.js functionality
 */
export const initializeTensorFlow = async () => {
  try {
    // Wait for TensorFlow to be ready
    await tf.ready();
    
    console.log('TensorFlow.js initialized successfully');
    console.log('Backend:', tf.getBackend());
    console.log('TensorFlow version:', tf.version.tfjs);
    
    return true;
  } catch (error) {
    console.error('Failed to initialize TensorFlow.js:', error);
    return false;
  }
};

/**
 * Test basic TensorFlow.js functionality with simple tensor operations
 */
export const testTensorFlowFunctionality = async () => {
  try {
    console.log('Testing TensorFlow.js basic functionality...');
    
    // Test 1: Create simple tensors
    const tensor1 = tf.tensor2d([[1, 2], [3, 4]]);
    const tensor2 = tf.tensor2d([[5, 6], [7, 8]]);
    
    console.log('Created tensors successfully');
    
    // Test 2: Basic arithmetic operations
    const sum = tf.add(tensor1, tensor2);
    const product = tf.mul(tensor1, tensor2);
    
    console.log('Tensor addition result:', await sum.data());
    console.log('Tensor multiplication result:', await product.data());
    
    // Test 3: Matrix operations
    const matmul = tf.matMul(tensor1, tensor2);
    console.log('Matrix multiplication result:', await matmul.data());
    
    // Test 4: Memory management
    tensor1.dispose();
    tensor2.dispose();
    sum.dispose();
    product.dispose();
    matmul.dispose();
    
    console.log('Memory cleanup completed');
    console.log('Current memory usage:', tf.memory());
    
    // Test 5: Model creation (simple sequential model)
    const model = tf.sequential({
      layers: [
        tf.layers.dense({ inputShape: [2], units: 4, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'sigmoid' })
      ]
    });
    
    console.log('Created simple model successfully');
    console.log('Model summary:');
    model.summary();
    
    // Test prediction with dummy data
    const testInput = tf.tensor2d([[1, 2]]);
    const prediction = model.predict(testInput);
    console.log('Model prediction:', await prediction.data());
    
    // Cleanup
    testInput.dispose();
    prediction.dispose();
    model.dispose();
    
    console.log('All TensorFlow.js tests passed successfully!');
    return true;
    
  } catch (error) {
    console.error('TensorFlow.js functionality test failed:', error);
    return false;
  }
};

/**
 * Get TensorFlow.js environment information
 */
export const getTensorFlowInfo = () => {
  return {
    version: tf.version.tfjs,
    backend: tf.getBackend(),
    memory: tf.memory(),
    environment: tf.env(),
    features: {
      webgl: tf.env().getBool('WEBGL_VERSION') > 0,
      cpu: true,
      debug: tf.env().getBool('DEBUG')
    }
  };
};

/**
 * Set TensorFlow.js backend (cpu, webgl)
 */
export const setTensorFlowBackend = async (backendName = 'webgl') => {
  try {
    await tf.setBackend(backendName);
    await tf.ready();
    console.log(`TensorFlow.js backend set to: ${tf.getBackend()}`);
    return true;
  } catch (error) {
    console.error(`Failed to set backend to ${backendName}:`, error);
    return false;
  }
};