/**
 * Tests for PoseDetectionService
 */

import { PoseDetectionService } from '../PoseDetectionService';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

// Mock image processing utilities
jest.mock('../../utils/imageProcessing', () => ({
  preprocessImageForPoseDetection: jest.fn(),
  validateImageFile: jest.fn(),
  disposeTensors: jest.fn(),
}));

// Mock TensorFlow.js
jest.mock('@tensorflow/tfjs', () => ({
  ready: jest.fn(),
  getBackend: jest.fn(),
  zeros: jest.fn(),
  memory: jest.fn(),
}));

// Mock TensorFlow Models
jest.mock('@tensorflow-models/pose-detection', () => ({
  createDetector: jest.fn(),
  SupportedModels: {
    MoveNet: 'MoveNet'
  },
  movenet: {
    modelType: {
      SINGLEPOSE_LIGHTNING: 'SinglePose.Lightning'
    }
  }
}));

describe('PoseDetectionService', () => {
  let service;

  beforeEach(() => {
    service = new PoseDetectionService();
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (service) {
      service.dispose();
    }
  });

  describe('Model Loading', () => {
    test('should initialize with correct default state', () => {
      expect(service.isModelReady()).toBe(false);
      expect(service.getModelStatus()).toEqual({
        isLoaded: false,
        isLoading: false,
        hasDetector: false
      });
    });

    test('should handle model loading success', async () => {
      const mockDetector = {
        estimatePoses: jest.fn().mockResolvedValue([])
      };

      const poseDetection = require('@tensorflow-models/pose-detection');
      const tf = require('@tensorflow/tfjs');
      
      poseDetection.createDetector.mockResolvedValue(mockDetector);
      tf.ready.mockResolvedValue();
      tf.getBackend.mockReturnValue('webgl');
      tf.zeros.mockReturnValue({
        dispose: jest.fn()
      });

      await service.loadModel();

      expect(service.isModelReady()).toBe(true);
      expect(poseDetection.createDetector).toHaveBeenCalledWith(
        'MoveNet',
        expect.objectContaining({
          modelType: 'SinglePose.Lightning',
          enableSmoothing: true,
          enableSegmentation: false
        })
      );
    });

    test('should handle model loading failure', async () => {
      const poseDetection = require('@tensorflow-models/pose-detection');
      const tf = require('@tensorflow/tfjs');
      
      poseDetection.createDetector.mockRejectedValue(new Error('Model load failed'));
      tf.ready.mockResolvedValue();

      await expect(service.loadModel()).rejects.toThrow('Model loading failed');
      expect(service.isModelReady()).toBe(false);
    });

    test('should return existing promise if already loading', async () => {
      const mockDetector = {
        estimatePoses: jest.fn().mockResolvedValue([])
      };

      const poseDetection = require('@tensorflow-models/pose-detection');
      const tf = require('@tensorflow/tfjs');
      
      poseDetection.createDetector.mockResolvedValue(mockDetector);
      tf.ready.mockResolvedValue();
      tf.getBackend.mockReturnValue('webgl');
      tf.zeros.mockReturnValue({
        dispose: jest.fn()
      });

      // Start loading twice simultaneously
      const promise1 = service.loadModel();
      const promise2 = service.loadModel();

      // Should return the same promise
      expect(promise1).toBe(promise2);

      await promise1;
      expect(service.isModelReady()).toBe(true);
    });
  });

  describe('Pose Detection', () => {
    beforeEach(async () => {
      // Setup mock detector
      const mockDetector = {
        estimatePoses: jest.fn()
      };

      const poseDetection = require('@tensorflow-models/pose-detection');
      const tf = require('@tensorflow/tfjs');
      
      poseDetection.createDetector.mockResolvedValue(mockDetector);
      tf.ready.mockResolvedValue();
      tf.getBackend.mockReturnValue('webgl');
      tf.zeros.mockReturnValue({
        dispose: jest.fn()
      });

      await service.loadModel();
    });

    test('should reject detection if model not loaded', async () => {
      const unloadedService = new PoseDetectionService();
      
      await expect(unloadedService.detectPose('test-image.jpg'))
        .rejects.toThrow('Model not loaded');
    });

    test('should preprocess image and run detection', async () => {
      const mockTensor = {
        dispose: jest.fn()
      };

      const mockPoses = [{
        score: 0.8,
        keypoints: [
          { name: 'left_shoulder', x: 100, y: 150, score: 0.9 },
          { name: 'right_shoulder', x: 200, y: 150, score: 0.9 },
          { name: 'left_hip', x: 120, y: 300, score: 0.8 },
          { name: 'right_hip', x: 180, y: 300, score: 0.8 }
        ]
      }];

      const imageProcessing = require('../../utils/imageProcessing');
      imageProcessing.validateImageFile.mockResolvedValue({ isValid: true });
      imageProcessing.preprocessImageForPoseDetection.mockResolvedValue({
        tensor: mockTensor,
        originalWidth: 640,
        originalHeight: 480,
        processedWidth: 512,
        processedHeight: 384
      });

      service.detector.estimatePoses.mockResolvedValue(mockPoses);

      const result = await service.detectPose('test-image.jpg');

      expect(imageProcessing.validateImageFile).toHaveBeenCalledWith('test-image.jpg');
      expect(imageProcessing.preprocessImageForPoseDetection).toHaveBeenCalled();
      expect(service.detector.estimatePoses).toHaveBeenCalledWith(mockTensor);
      expect(mockTensor.dispose).toHaveBeenCalled();
      expect(result.poses).toHaveLength(1);
      expect(result.validCount).toBe(1);
    });

    test('should filter out low confidence poses', async () => {
      const mockTensor = {
        dispose: jest.fn()
      };

      const mockPoses = [{
        score: 0.3, // Low confidence
        keypoints: [
          { name: 'left_shoulder', x: 100, y: 150, score: 0.9 }
        ]
      }];

      const imageProcessing = require('../../utils/imageProcessing');
      imageProcessing.validateImageFile.mockResolvedValue({ isValid: true });
      imageProcessing.preprocessImageForPoseDetection.mockResolvedValue({
        tensor: mockTensor,
        originalWidth: 640,
        originalHeight: 480,
        processedWidth: 512,
        processedHeight: 384
      });

      service.detector.estimatePoses.mockResolvedValue(mockPoses);

      const result = await service.detectPose('test-image.jpg');

      expect(result.poses).toHaveLength(0);
      expect(result.rejectedPoses).toHaveLength(1);
      expect(result.rejectedPoses[0].rejectionReason).toContain('Low pose confidence');
    });
  });

  describe('Memory Management', () => {
    test('should provide memory information', () => {
      const mockMemory = { numTensors: 5, numBytes: 1024 };
      const tf = require('@tensorflow/tfjs');
      tf.memory.mockReturnValue(mockMemory);

      const memInfo = service.getMemoryInfo();

      expect(memInfo).toEqual({
        tensorflowMemory: mockMemory,
        modelLoaded: false,
        detectorExists: false
      });
    });

    test('should dispose properly', () => {
      service.detector = { mock: 'detector' };
      service.isModelLoaded = true;

      service.dispose();

      expect(service.detector).toBeNull();
      expect(service.isModelLoaded).toBe(false);
    });
  });
});