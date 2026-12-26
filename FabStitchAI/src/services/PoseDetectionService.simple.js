/**
 * Fixed PoseDetectionService - Properly sends height to backend
 */

import { API_URL } from '../config';

class SimplePoseDetectionService {
  constructor() {
    this.isModelLoaded = false;
  }

  /**
   * Mock model loading
   */
  async loadModel() {
    console.log('Loading mock pose detection model...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    this.isModelLoaded = true;
    console.log('Mock pose detection model loaded successfully');
    return true;
  }

  /**
   * Check if model is ready
   */
  isModelReady() {
    return this.isModelLoaded;
  }

  /**
   * Pose detection with height parameter
   * ✅ FIXED: Now properly sends heightCm to backend
   */
  async detectPose(imageUri, heightCm) {
    try {
      const formData = new FormData();

      // Add image
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });

      // ✅ FIX: Always send height if provided
      if (heightCm) {
        formData.append('heightCm', heightCm.toString());
        console.log('Sending height to backend:', heightCm);
      } else {
        console.warn('No height provided to detectPose');
      }

      console.log('Calling pose detection API...');
      const response = await fetch(`${API_URL}/api/ai/analyze`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const result = await response.json();
      console.log('API Response:', result);

      if (!result.success) {
        throw new Error(result.error || 'Pose detection failed');
      }

      // Return the full result including measurements
      return {
        success: true,
        measurements: result.measurements,
        heightUsed: result.heightUsed,
        imagePath: result.imagePath,
        // For compatibility with existing code
        poses: result.poses || [],
        originalDimensions: result.originalDimensions || {
          width: 480,
          height: 640,
        },
      };
    } catch (error) {
      console.error('Pose detection error:', error);
      throw error;
    }
  }

  /**
   * Get model info
   */
  getModelInfo() {
    return {
      name: 'Backend Pose Detection Model',
      version: '1.0.0',
      type: 'production',
      loaded: this.isModelLoaded,
    };
  }

  /**
   * Cleanup resources
   */
  dispose() {
    this.isModelLoaded = false;
    console.log('Pose detection service disposed');
  }
}

// Create singleton instance
const simplePoseDetectionService = new SimplePoseDetectionService();

export default simplePoseDetectionService;
export { SimplePoseDetectionService };
