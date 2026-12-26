/**
 * Integration tests for PoseDetectionService
 * These tests verify the service can be instantiated and basic functionality works
 */

import PoseDetectionService from '../PoseDetectionService';

describe('PoseDetectionService Integration', () => {
  test('should create service instance', () => {
    expect(PoseDetectionService).toBeDefined();
    expect(typeof PoseDetectionService.loadModel).toBe('function');
    expect(typeof PoseDetectionService.detectPose).toBe('function');
    expect(typeof PoseDetectionService.isModelReady).toBe('function');
  });

  test('should have correct initial state', () => {
    expect(PoseDetectionService.isModelReady()).toBe(false);
    
    const status = PoseDetectionService.getModelStatus();
    expect(status.isLoaded).toBe(false);
    expect(status.isLoading).toBe(false);
    expect(status.hasDetector).toBe(false);
  });

  test('should reject pose detection when model not loaded', async () => {
    await expect(PoseDetectionService.detectPose('test-image.jpg'))
      .rejects.toThrow('Model not loaded');
  });

  test('should provide memory information', () => {
    const memInfo = PoseDetectionService.getMemoryInfo();
    expect(memInfo).toHaveProperty('tensorflowMemory');
    expect(memInfo).toHaveProperty('modelLoaded');
    expect(memInfo).toHaveProperty('detectorExists');
  });

  test('should handle cache operations', async () => {
    // Should not throw
    await expect(PoseDetectionService.clearModelCache()).resolves.not.toThrow();
  });

  test('should handle disposal', () => {
    // Should not throw
    expect(() => PoseDetectionService.dispose()).not.toThrow();
  });
});