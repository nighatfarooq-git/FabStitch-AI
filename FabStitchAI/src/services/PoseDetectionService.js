/**
 * PoseDetectionService - MediaPipe BlazePose integration for React Native
 * Handles model loading, caching, and pose detection inference
 */

import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@tensorflow-models/pose-detection';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { preprocessImageForPoseDetection, validateImageFile, disposeTensors } from '../utils/imageProcessing';
import performanceOptimizer from '../utils/performanceOptimizer';
import errorHandler from '../utils/errorHandling';

// Constants for pose detection
const MODEL_CONFIG = {
  modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
  enableSmoothing: true,
  enableSegmentation: false,
  smoothSegmentation: true,
  modelUrl: undefined // Use default model URL
};

const CACHE_KEYS = {
  MODEL_LOADED: 'pose_model_loaded',
  MODEL_VERSION: 'pose_model_version',
  LAST_WARMUP: 'pose_model_last_warmup'
};

const CONFIDENCE_THRESHOLD = 0.7;
const MODEL_VERSION = '1.0.0';

class PoseDetectionService {
  constructor() {
    this.detector = null;
    this.isModelLoaded = false;
    this.isLoading = false;
    this.modelLoadPromise = null;
    this.performanceOptimizer = performanceOptimizer;
    
    // Initialize performance monitoring
    this._initializePerformanceOptimizations();
  }

  /**
   * Initialize performance optimizations
   */
  async _initializePerformanceOptimizations() {
    try {
      await this.performanceOptimizer.initialize();
      console.log('Performance optimizations initialized for PoseDetectionService');
    } catch (error) {
      console.warn('Failed to initialize performance optimizations:', error);
    }
  }

  /**
   * Load MediaPipe BlazePose model from TensorFlow Hub
   * Implements caching, lazy loading, and warmup functionality
   */
  async loadModel() {
    // Return existing promise if already loading
    if (this.isLoading && this.modelLoadPromise) {
      return this.modelLoadPromise;
    }

    // Return immediately if model is already loaded
    if (this.isModelLoaded && this.detector) {
      return Promise.resolve();
    }

    this.isLoading = true;
    
    // Use performance optimizer for lazy loading
    this.modelLoadPromise = this.performanceOptimizer.lazyLoadModel(
      () => this._loadModelInternal(),
      {
        preloadInBackground: true,
        cacheValidation: true,
        warmupAfterLoad: true
      }
    );
    
    try {
      await this.modelLoadPromise;
    } finally {
      this.isLoading = false;
      this.modelLoadPromise = null;
    }
  }

  /**
   * Internal method to handle actual model loading with comprehensive error handling
   */
  async _loadModelInternal() {
    try {
      console.log('Loading MediaPipe BlazePose model...');
      
      // Check network connectivity first
      const networkStatus = await errorHandler.checkNetworkConnectivity();
      console.log('Network status:', networkStatus);
      
      // Check if we need to reload based on cache
      const shouldReload = await this._shouldReloadModel();
      
      if (!shouldReload && this.detector) {
        console.log('Using cached model');
        return;
      }

      // If no internet and no cached model, throw network error
      if (!networkStatus.canDownloadModel && shouldReload) {
        throw new Error('No internet connection and no cached model available');
      }

      // Ensure TensorFlow is ready
      await tf.ready();
      console.log('TensorFlow.js ready, backend:', tf.getBackend());

      // Create detector with MoveNet (more reliable than BlazePose for React Native)
      this.detector = await poseDetection.createDetector(
        poseDetection.SupportedModels.MoveNet,
        MODEL_CONFIG
      );

      console.log('Pose detection model loaded successfully');

      // Perform model warmup
      await this._warmupModel();

      // Update cache
      await this._updateModelCache();

      this.isModelLoaded = true;
      
    } catch (error) {
      console.error('Failed to load pose detection model:', error);
      
      // Use error handler for comprehensive error handling
      const errorResult = await errorHandler.handleError(error, 'model_loading', {
        retryFunction: async () => {
          // Retry model loading with adjusted settings
          const adjustedConfig = { ...MODEL_CONFIG, enableSmoothing: false };
          this.detector = await poseDetection.createDetector(
            poseDetection.SupportedModels.MoveNet,
            adjustedConfig
          );
          this.isModelLoaded = true;
          return this.detector;
        },
        maxRetries: 2
      });
      
      if (!errorResult.result.success) {
        this.isModelLoaded = false;
        this.detector = null;
        throw new Error(`Model loading failed: ${errorResult.userMessage}`);
      }
      
      console.log('Model loading recovered using fallback strategy');
    }
  }

  /**
   * Warmup the model with a dummy tensor to optimize first inference
   */
  async _warmupModel() {
    try {
      console.log('Warming up pose detection model...');
      
      // Create a dummy image tensor (224x224x3 - typical input size)
      const dummyImage = tf.zeros([224, 224, 3], 'int32');
      
      // Run inference to warm up the model
      await this.detector.estimatePoses(dummyImage);
      
      // Clean up
      dummyImage.dispose();
      
      console.log('Model warmup completed');
      
      // Store warmup timestamp
      await AsyncStorage.setItem(
        CACHE_KEYS.LAST_WARMUP, 
        new Date().toISOString()
      );
      
    } catch (error) {
      console.warn('Model warmup failed (non-critical):', error);
      // Don't throw error for warmup failure
    }
  }

  /**
   * Check if model should be reloaded based on cache
   */
  async _shouldReloadModel() {
    try {
      const cachedVersion = await AsyncStorage.getItem(CACHE_KEYS.MODEL_VERSION);
      const isLoaded = await AsyncStorage.getItem(CACHE_KEYS.MODEL_LOADED);
      
      // Reload if version changed or not previously loaded
      return cachedVersion !== MODEL_VERSION || isLoaded !== 'true';
    } catch (error) {
      console.warn('Cache check failed, will reload model:', error);
      return true;
    }
  }

  /**
   * Update model cache after successful loading
   */
  async _updateModelCache() {
    try {
      await AsyncStorage.multiSet([
        [CACHE_KEYS.MODEL_LOADED, 'true'],
        [CACHE_KEYS.MODEL_VERSION, MODEL_VERSION]
      ]);
    } catch (error) {
      console.warn('Failed to update model cache:', error);
    }
  }

  /**
   * Check if model is currently loaded and ready
   */
  isModelReady() {
    return this.isModelLoaded && this.detector !== null;
  }

  /**
   * Get model loading status
   */
  getModelStatus() {
    return {
      isLoaded: this.isModelLoaded,
      isLoading: this.isLoading,
      hasDetector: this.detector !== null
    };
  }

  /**
   * Clear model cache (useful for debugging or forced reload)
   */
  async clearModelCache() {
    try {
      await AsyncStorage.multiRemove([
        CACHE_KEYS.MODEL_LOADED,
        CACHE_KEYS.MODEL_VERSION,
        CACHE_KEYS.LAST_WARMUP
      ]);
      console.log('Model cache cleared');
    } catch (error) {
      console.warn('Failed to clear model cache:', error);
    }
  }

  /**
   * Dispose of the model and free memory with performance optimization
   */
  dispose() {
    try {
      // Dispose performance optimizer
      if (this.performanceOptimizer) {
        this.performanceOptimizer.dispose();
      }
      
      if (this.detector) {
        // Note: TensorFlow Models don't have explicit dispose method
        // Memory will be freed by garbage collection
        this.detector = null;
      }
      
      // Force memory cleanup
      tf.disposeVariables();
      
      this.isModelLoaded = false;
      console.log('PoseDetectionService disposed with performance optimization');
      
    } catch (error) {
      console.error('Error during PoseDetectionService disposal:', error);
    }
  }

  /**
   * Detect poses in an image with preprocessing and validation
   * Includes performance optimizations and comprehensive error handling
   * @param {string} imageUri - URI of the image to process
   * @param {Object} options - Detection options
   * @returns {Promise<Object>} Pose detection results
   */
  async detectPose(imageUri, options = {}) {
    if (!this.isModelReady()) {
      // Try to load model if not ready
      try {
        await this.loadModel();
      } catch (loadError) {
        throw new Error('Model not available and failed to load. Please check your connection.');
      }
    }

    const startTime = performance.now();

    try {
      console.log('Starting optimized pose detection for image:', imageUri);

      // Use performance optimizer for memory-optimized inference
      const result = await this.performanceOptimizer.optimizeMemoryUsage(
        async () => {
          // Preprocess the image with size optimization
          const preprocessResult = await this._preprocessImageOptimized(imageUri, options);
          
          // Run pose detection
          const poses = await this.detector.estimatePoses(preprocessResult.tensor);

          // Clean up tensor immediately
          preprocessResult.tensor.dispose();

          // Validate and filter results
          const validatedResults = this._validateAndFilterPoses(
            poses, 
            preprocessResult.originalWidth, 
            preprocessResult.originalHeight
          );

          return {
            ...validatedResults,
            processingMetrics: {
              totalTime: performance.now() - startTime,
              preprocessingTime: preprocessResult.processingTime,
              imageOptimization: preprocessResult.optimization
            }
          };
        },
        {
          preCleanup: true,
          postCleanup: true,
          memoryThreshold: 50 // 50MB threshold
        }
      );

      // Check if we got valid poses
      if (result.poses.length === 0) {
        throw new Error('No valid poses detected in the image');
      }

      console.log(`Optimized pose detection completed in ${result.processingMetrics.totalTime.toFixed(2)}ms. Found ${result.poses.length} valid poses`);

      return result;

    } catch (error) {
      console.error('Optimized pose detection failed:', error);
      
      // Use error handler for comprehensive error handling
      const errorResult = await errorHandler.handleError(error, 'pose_detection', {
        retryFunction: async () => {
          // Retry with adjusted settings
          const adjustedOptions = {
            ...options,
            prioritizeSpeed: true,
            maxSize: 256 // Smaller size for retry
          };
          
          return await this._retryPoseDetection(imageUri, adjustedOptions);
        },
        maxRetries: 1
      });
      
      if (errorResult.result.success) {
        console.log('Pose detection recovered using fallback strategy');
        return errorResult.result.result;
      } else {
        throw new Error(errorResult.userMessage);
      }
    }
  }

  /**
   * Retry pose detection with fallback settings
   */
  async _retryPoseDetection(imageUri, options) {
    try {
      // Get adjusted detection settings if available
      const adjustedSettings = await AsyncStorage.getItem('adjusted_detection_settings');
      const settings = adjustedSettings ? JSON.parse(adjustedSettings) : {};
      
      // Apply adjusted confidence threshold
      const originalThreshold = CONFIDENCE_THRESHOLD;
      if (settings.confidenceThreshold) {
        // Temporarily lower confidence threshold
        console.log(`Using adjusted confidence threshold: ${settings.confidenceThreshold}`);
      }
      
      // Preprocess with reduced quality settings
      const preprocessResult = await this._preprocessImageOptimized(imageUri, {
        ...options,
        maxSize: 256,
        prioritizeSpeed: true
      });
      
      // Run detection
      const poses = await this.detector.estimatePoses(preprocessResult.tensor);
      
      // Clean up
      preprocessResult.tensor.dispose();
      
      // Validate with adjusted settings
      const validatedResults = this._validateAndFilterPoses(
        poses,
        preprocessResult.originalWidth,
        preprocessResult.originalHeight,
        settings.confidenceThreshold || originalThreshold
      );
      
      return validatedResults;
      
    } catch (retryError) {
      console.error('Retry pose detection failed:', retryError);
      throw retryError;
    }
  }

  /**
   * Preprocess image for pose detection
   * Handles resizing, normalization, and tensorization
   */
  async _preprocessImage(imageUri, options = {}) {
    try {
      // Validate image file first
      const validation = await validateImageFile(imageUri);
      if (!validation.isValid) {
        throw new Error(`Image validation failed: ${validation.error}`);
      }

      // Use the image processing utility
      const preprocessResult = await preprocessImageForPoseDetection(imageUri, {
        maxWidth: options.maxWidth || 512,
        maxHeight: options.maxHeight || 512,
        maintainAspectRatio: options.maintainAspectRatio !== false,
        normalization: '0-255' // MoveNet expects 0-255 range
      });

      return {
        tensor: preprocessResult.tensor,
        originalWidth: preprocessResult.originalWidth,
        originalHeight: preprocessResult.originalHeight,
        processedWidth: preprocessResult.processedWidth,
        processedHeight: preprocessResult.processedHeight
      };

    } catch (error) {
      console.error('Image preprocessing failed:', error);
      throw new Error(`Image preprocessing failed: ${error.message}`);
    }
  }

  /**
   * Optimized image preprocessing with performance enhancements
   * Includes automatic size optimization and memory management
   */
  async _preprocessImageOptimized(imageUri, options = {}) {
    const startTime = performance.now();
    
    try {
      // Validate image file first
      const validation = await validateImageFile(imageUri);
      if (!validation.isValid) {
        throw new Error(`Image validation failed: ${validation.error}`);
      }

      // Get image dimensions for optimization
      const imageDimensions = await this._getImageDimensions(imageUri);
      
      // Optimize image size for processing speed
      const sizeOptimization = this.performanceOptimizer.optimizeImageSize(
        imageDimensions.width,
        imageDimensions.height,
        {
          prioritizeSpeed: options.prioritizeSpeed !== false,
          maintainAspectRatio: options.maintainAspectRatio !== false,
          maxSize: options.maxSize || 512
        }
      );

      // Use optimized dimensions for preprocessing
      const preprocessResult = await preprocessImageForPoseDetection(imageUri, {
        maxWidth: sizeOptimization.width,
        maxHeight: sizeOptimization.height,
        maintainAspectRatio: options.maintainAspectRatio !== false,
        normalization: '0-255' // MoveNet expects 0-255 range
      });

      const processingTime = performance.now() - startTime;

      return {
        tensor: preprocessResult.tensor,
        originalWidth: preprocessResult.originalWidth,
        originalHeight: preprocessResult.originalHeight,
        processedWidth: preprocessResult.processedWidth,
        processedHeight: preprocessResult.processedHeight,
        processingTime,
        optimization: {
          ...sizeOptimization,
          originalSize: imageDimensions,
          reductionAchieved: sizeOptimization.reductionRatio > 0
        }
      };

    } catch (error) {
      console.error('Optimized image preprocessing failed:', error);
      throw new Error(`Optimized image preprocessing failed: ${error.message}`);
    }
  }

  /**
   * Get image dimensions without loading full image into memory
   */
  async _getImageDimensions(imageUri) {
    try {
      // For now, use a simple approach - in production you might want to use
      // a more efficient method to get dimensions without loading the full image
      return new Promise((resolve, reject) => {
        const image = new Image();
        
        image.onload = () => {
          resolve({
            width: image.width,
            height: image.height
          });
        };
        
        image.onerror = () => {
          reject(new Error('Failed to load image for dimension detection'));
        };
        
        // Handle different URI formats
        if (imageUri.startsWith('data:image')) {
          image.src = imageUri;
        } else {
          // For file URIs, we'll need to convert to data URI
          // This is a simplified approach - in production you might use a native module
          image.src = imageUri;
        }
      });
    } catch (error) {
      console.warn('Failed to get image dimensions, using defaults:', error);
      return { width: 512, height: 512 }; // Default fallback
    }
  }

  /**
   * Validate poses and filter based on confidence
   */
  _validateAndFilterPoses(poses, originalWidth, originalHeight, customThreshold = null) {
    const validPoses = [];
    const rejectedPoses = [];
    const threshold = customThreshold || CONFIDENCE_THRESHOLD;

    for (const pose of poses) {
      const validation = this._validateSinglePose(pose, threshold);
      
      if (validation.isValid) {
        // Scale keypoints back to original image dimensions if needed
        const scaledPose = this._scalePoseToOriginalDimensions(
          pose,
          originalWidth,
          originalHeight
        );
        validPoses.push(scaledPose);
      } else {
        rejectedPoses.push({
          pose,
          rejectionReason: validation.reason
        });
      }
    }

    return {
      poses: validPoses,
      rejectedPoses,
      originalDimensions: { width: originalWidth, height: originalHeight },
      totalDetected: poses.length,
      validCount: validPoses.length,
      confidenceThreshold: threshold
    };
  }

  /**
   * Validate a single pose based on confidence and anatomical consistency
   */
  _validateSinglePose(pose, threshold = CONFIDENCE_THRESHOLD) {
    // Check overall pose confidence
    if (pose.score && pose.score < threshold) {
      return {
        isValid: false,
        reason: `Low pose confidence: ${pose.score.toFixed(3)} < ${threshold}`
      };
    }

    // Check keypoint confidence
    const keypoints = pose.keypoints || [];
    const highConfidenceKeypoints = keypoints.filter(kp => kp.score > threshold);
    
    // Adjust minimum keypoint requirement based on threshold
    const minKeypoints = threshold < 0.6 ? 8 : 10;
    
    if (highConfidenceKeypoints.length < minKeypoints) {
      return {
        isValid: false,
        reason: `Insufficient high-confidence keypoints: ${highConfidenceKeypoints.length} < ${minKeypoints}`
      };
    }

    // Check for critical keypoints (shoulders, hips)
    const criticalKeypoints = ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip'];
    const foundCriticalKeypoints = keypoints.filter(kp => 
      criticalKeypoints.includes(kp.name) && kp.score > threshold
    );

    // Adjust critical keypoint requirement based on threshold
    const minCriticalKeypoints = threshold < 0.6 ? 2 : 3;

    if (foundCriticalKeypoints.length < minCriticalKeypoints) {
      return {
        isValid: false,
        reason: `Missing critical keypoints for measurement: ${foundCriticalKeypoints.length} < ${minCriticalKeypoints}`
      };
    }

    // Basic anatomical consistency check (skip for very low thresholds)
    if (threshold >= 0.5) {
      const anatomyCheck = this._checkAnatomicalConsistency(keypoints, threshold);
      if (!anatomyCheck.isValid) {
        return {
          isValid: false,
          reason: `Anatomical inconsistency: ${anatomyCheck.reason}`
        };
      }
    }

    return { isValid: true };
  }

  /**
   * Check anatomical consistency of detected keypoints
   */
  _checkAnatomicalConsistency(keypoints, threshold = CONFIDENCE_THRESHOLD) {
    try {
      // Create keypoint lookup
      const kpMap = {};
      keypoints.forEach(kp => {
        if (kp.score > threshold) {
          kpMap[kp.name] = kp;
        }
      });

      // Adjust validation ranges based on confidence threshold
      const relaxedValidation = threshold < 0.6;

      // Check shoulder width is reasonable
      if (kpMap.left_shoulder && kpMap.right_shoulder) {
        const shoulderDistance = this._calculateDistance(
          kpMap.left_shoulder,
          kpMap.right_shoulder
        );
        
        // Shoulder width should be reasonable relative to image size
        const minShoulder = relaxedValidation ? 15 : 20;
        const maxShoulder = relaxedValidation ? 500 : 400;
        
        if (shoulderDistance < minShoulder || shoulderDistance > maxShoulder) {
          return {
            isValid: false,
            reason: `Unrealistic shoulder width: ${shoulderDistance.toFixed(1)}px`
          };
        }
      }

      // Check hip width is reasonable
      if (kpMap.left_hip && kpMap.right_hip) {
        const hipDistance = this._calculateDistance(kpMap.left_hip, kpMap.right_hip);
        
        const minHip = relaxedValidation ? 10 : 15;
        const maxHip = relaxedValidation ? 400 : 300;
        
        if (hipDistance < minHip || hipDistance > maxHip) {
          return {
            isValid: false,
            reason: `Unrealistic hip width: ${hipDistance.toFixed(1)}px`
          };
        }
      }

      // Check torso length is reasonable
      if (kpMap.left_shoulder && kpMap.left_hip) {
        const torsoLength = this._calculateDistance(kpMap.left_shoulder, kpMap.left_hip);
        
        const minTorso = relaxedValidation ? 20 : 30;
        const maxTorso = relaxedValidation ? 600 : 500;
        
        if (torsoLength < minTorso || torsoLength > maxTorso) {
          return {
            isValid: false,
            reason: `Unrealistic torso length: ${torsoLength.toFixed(1)}px`
          };
        }
      }

      return { isValid: true };

    } catch (error) {
      console.warn('Anatomy check failed:', error);
      return { isValid: true }; // Don't reject on check failure
    }
  }

  /**
   * Calculate Euclidean distance between two keypoints
   */
  _calculateDistance(point1, point2) {
    const dx = point1.x - point2.x;
    const dy = point1.y - point2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Scale pose keypoints back to original image dimensions
   */
  _scalePoseToOriginalDimensions(pose, originalWidth, originalHeight) {
    // For now, assume no scaling was applied
    // In a full implementation, you'd track the scaling factors
    // and apply inverse scaling here
    return pose;
  }

  /**
   * Get memory usage information
   */
  getMemoryInfo() {
    return {
      tensorflowMemory: tf.memory(),
      modelLoaded: this.isModelLoaded,
      detectorExists: this.detector !== null
    };
  }

  /**
   * Get comprehensive performance statistics
   */
  getPerformanceStats() {
    return {
      modelStatus: this.getModelStatus(),
      memoryInfo: this.getMemoryInfo(),
      performanceMetrics: this.performanceOptimizer.getPerformanceStats()
    };
  }

  /**
   * Force memory cleanup and optimization
   */
  async optimizeMemory() {
    try {
      console.log('Forcing memory optimization...');
      
      // Use performance optimizer for cleanup
      await this.performanceOptimizer._performMemoryCleanup(30); // 30MB threshold
      
      console.log('Memory optimization completed');
      
      return this.getMemoryInfo();
    } catch (error) {
      console.error('Memory optimization failed:', error);
      throw error;
    }
  }

  /**
   * Get error statistics and recovery suggestions
   */
  getErrorStatistics() {
    return errorHandler.getErrorStatistics();
  }

  /**
   * Check system health and provide recommendations
   */
  async checkSystemHealth() {
    try {
      const health = {
        model: {
          loaded: this.isModelLoaded,
          ready: this.isModelReady(),
          status: this.getModelStatus()
        },
        memory: this.getMemoryInfo(),
        network: await errorHandler.checkNetworkConnectivity(),
        performance: this.performanceOptimizer.getPerformanceStats(),
        errors: errorHandler.getErrorStatistics()
      };

      // Generate recommendations
      const recommendations = this._generateHealthRecommendations(health);
      
      return {
        ...health,
        recommendations,
        overallHealth: this._calculateOverallHealth(health)
      };
      
    } catch (error) {
      console.error('System health check failed:', error);
      return {
        error: error.message,
        overallHealth: 'poor',
        recommendations: ['Restart the application', 'Check device resources']
      };
    }
  }

  /**
   * Generate health recommendations based on system status
   */
  _generateHealthRecommendations(health) {
    const recommendations = [];

    // Model recommendations
    if (!health.model.loaded) {
      recommendations.push('Load the pose detection model');
    }

    // Memory recommendations
    const memoryMB = health.memory.tensorflowMemory.numBytes / 1024 / 1024;
    if (memoryMB > 100) {
      recommendations.push('High memory usage detected - consider restarting the app');
    }

    // Network recommendations
    if (!health.network.isConnected) {
      recommendations.push('No internet connection - some features may be limited');
    } else if (health.network.connectionQuality === 'poor') {
      recommendations.push('Poor connection quality - model loading may be slow');
    }

    // Error recommendations
    if (health.errors.totalErrors > 10) {
      recommendations.push('Multiple errors detected - consider clearing app data');
    }

    return recommendations;
  }

  /**
   * Calculate overall system health score
   */
  _calculateOverallHealth(health) {
    let score = 100;

    // Deduct points for issues
    if (!health.model.loaded) score -= 30;
    if (!health.network.isConnected) score -= 20;
    if (health.memory.tensorflowMemory.numBytes > 100 * 1024 * 1024) score -= 15;
    if (health.errors.totalErrors > 5) score -= 10;

    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    return 'poor';
  }
}

// Export singleton instance
export default new PoseDetectionService();

// Also export the class for testing
export { PoseDetectionService };