/**
 * TensorFlow.js Setup Tests
 * Tests the TensorFlow.js configuration and basic functionality
 */

import {
  initializeTensorFlow,
  testTensorFlowFunctionality,
  getTensorFlowInfo,
  setTensorFlowBackend
} from '../src/utils/tensorflowSetup';

// Mock TensorFlow.js for testing
jest.mock('@tensorflow/tfjs', () => ({
  ready: jest.fn(() => Promise.resolve()),
  getBackend: jest.fn(() => 'cpu'),
  version: { tfjs: '4.22.0' },
  memory: jest.fn(() => ({ numTensors: 0, numDataBuffers: 0 })),
  env: jest.fn(() => ({
    getBool: jest.fn(() => false)
  })),
  setBackend: jest.fn(() => Promise.resolve()),
  tensor2d: jest.fn(() => ({
    data: jest.fn(() => Promise.resolve([6, 8, 10, 12])),
    dispose: jest.fn()
  })),
  add: jest.fn(() => ({
    data: jest.fn(() => Promise.resolve([6, 8, 10, 12])),
    dispose: jest.fn()
  })),
  mul: jest.fn(() => ({
    data: jest.fn(() => Promise.resolve([5, 12, 21, 32])),
    dispose: jest.fn()
  })),
  matMul: jest.fn(() => ({
    data: jest.fn(() => Promise.resolve([19, 22, 43, 50])),
    dispose: jest.fn()
  })),
  sequential: jest.fn(() => ({
    summary: jest.fn(),
    predict: jest.fn(() => ({
      data: jest.fn(() => Promise.resolve([0.5])),
      dispose: jest.fn()
    })),
    dispose: jest.fn()
  })),
  layers: {
    dense: jest.fn(() => ({}))
  }
}));

jest.mock('@tensorflow/tfjs-react-native', () => ({}));

describe('TensorFlow.js Setup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    console.log = jest.fn();
    console.error = jest.fn();
  });

  describe('initializeTensorFlow', () => {
    it('should initialize TensorFlow.js successfully', async () => {
      const result = await initializeTensorFlow();
      expect(result).toBe(true);
      expect(console.log).toHaveBeenCalledWith('TensorFlow.js initialized successfully');
    });

    it('should handle initialization errors', async () => {
      const tf = require('@tensorflow/tfjs');
      tf.ready.mockRejectedValueOnce(new Error('Initialization failed'));

      const result = await initializeTensorFlow();
      expect(result).toBe(false);
      expect(console.error).toHaveBeenCalledWith(
        'Failed to initialize TensorFlow.js:',
        expect.any(Error)
      );
    });
  });

  describe('testTensorFlowFunctionality', () => {
    it('should run basic tensor operations successfully', async () => {
      const result = await testTensorFlowFunctionality();
      expect(result).toBe(true);
      expect(console.log).toHaveBeenCalledWith('All TensorFlow.js tests passed successfully!');
    });

    it('should handle test failures', async () => {
      const tf = require('@tensorflow/tfjs');
      tf.tensor2d.mockImplementationOnce(() => {
        throw new Error('Tensor creation failed');
      });

      const result = await testTensorFlowFunctionality();
      expect(result).toBe(false);
      expect(console.error).toHaveBeenCalledWith(
        'TensorFlow.js functionality test failed:',
        expect.any(Error)
      );
    });
  });

  describe('getTensorFlowInfo', () => {
    it('should return TensorFlow.js environment information', () => {
      const info = getTensorFlowInfo();
      
      expect(info).toHaveProperty('version');
      expect(info).toHaveProperty('backend');
      expect(info).toHaveProperty('memory');
      expect(info).toHaveProperty('environment');
      expect(info).toHaveProperty('features');
      
      expect(info.version).toBe('4.22.0');
      expect(info.backend).toBe('cpu');
    });
  });

  describe('setTensorFlowBackend', () => {
    it('should set backend successfully', async () => {
      const result = await setTensorFlowBackend('webgl');
      expect(result).toBe(true);
      expect(console.log).toHaveBeenCalledWith('TensorFlow.js backend set to: cpu');
    });

    it('should handle backend setting errors', async () => {
      const tf = require('@tensorflow/tfjs');
      tf.setBackend.mockRejectedValueOnce(new Error('Backend not available'));

      const result = await setTensorFlowBackend('webgl');
      expect(result).toBe(false);
      expect(console.error).toHaveBeenCalledWith(
        'Failed to set backend to webgl:',
        expect.any(Error)
      );
    });
  });
});

describe('TensorFlow.js Integration', () => {
  it('should have all required packages available', () => {
    // Test that the packages can be imported without errors
    expect(() => require('@tensorflow/tfjs')).not.toThrow();
    expect(() => require('@tensorflow/tfjs-react-native')).not.toThrow();
  });
});