/**
 * Performance Optimizer for MediaPipe Body Measurement
 * Handles image resizing, model caching, lazy loading, and memory optimization
 */

import * as tf from '@tensorflow/tfjs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { disposeTensors } from './imageProcessing';

// Performance configuration constants
const PERFORMANCE_CONFIG = {
  // Image processing optimizations
  OPTIMAL_IMAGE_SIZE: 416, // Square size for optimal processing speed
  MAX_IMAGE_SIZE: 512,
  MIN_IMAGE_SIZE: 224,
  MEMORY_CLEANUP_THRESHOLD: 50, // MB
  
  // Model caching
  MODEL_CACHE_DURATION: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
  WARMUP_CACHE_DURATION: 60 * 60 * 1000, // 1 hour in milliseconds
  
  // Performance monitoring
  PERFORMANCE_LOG_ENABLED: __DEV__, // Only log in development
  MEMORY_CHECK_INTERVAL: 30000, // 30 seconds
  
  // Lazy loading
  PRELOAD_DELAY: 2000, // 2 seconds delay for background preloading
  BACKGROUND_WARMUP_ENABLED: true
};

const CACHE_KEYS = {
  PERFORMANCE_METRICS: 'performance_metrics',
  LAST_OPTIMIZATION: 'last_optimization',
  IMAGE_SIZE_STATS: 'image_size_stats'
};

class PerformanceOptimizer {
  constructor() {
    this.performanceMetrics = {
      imageProcessingTimes: [],
      modelInferenceTimes: [],
      memoryUsage: [],
      optimizationEvents: []
    };
    
    this.memoryMonitorInterval = null;
    this.isMonitoring = false;
  }

  /**
   * Initialize performance monitoring
   */
  async initialize() {
    try {
      // Load cached performance metrics
      await this._loadCachedMetrics();
      
      // Start memory monitoring if enabled
      if (PERFORMANCE_CONFIG.PERFORMANCE_LOG_ENABLED) {
        this.startMemoryMonitoring();
      }
      
      // Schedule background optimizations
      this._scheduleBackgroundOptimizations();
      
      console.log('PerformanceOptimizer initialized');
    } catch (error) {
      console.warn('PerformanceOptimizer initialization failed:', error);
    }
  }

  /**
   * Optimize image size for processing speed
   * @param {number} originalWidth - Original image width
   * @param {number} originalHeight - Original image height
   * @param {Object} options - Optimization options
   * @returns {Object} Optimized dimensions and processing strategy
   */
  optimizeImageSize(originalWidth, originalHeight, options = {}) {
    const startTime = performance.now();
    
    const {
      prioritizeSpeed = true,
      maintainAspectRatio = true,
      maxSize = PERFORMANCE_CONFIG.MAX_IMAGE_SIZE
    } = options;

    // Calculate optimal size based on image characteristics
    const aspectRatio = originalWidth / originalHeight;
    const imageArea = originalWidth * originalHeight;
    
    let targetWidth, targetHeight;
    
    if (prioritizeSpeed) {
      // Use optimal size for fastest processing
      const optimalSize = this._calculateOptimalSize(imageArea, aspectRatio);
      
      if (maintainAspectRatio) {
        if (aspectRatio > 1) {
          targetWidth = optimalSize;
          targetHeight = Math.round(optimalSize / aspectRatio);
        } else {
          targetHeight = optimalSize;
          targetWidth = Math.round(optimalSize * aspectRatio);
        }
      } else {
        targetWidth = targetHeight = optimalSize;
      }
    } else {
      // Use maximum quality within size limits
      const scale = Math.min(maxSize / originalWidth, maxSize / originalHeight);
      
      if (scale < 1) {
        targetWidth = Math.round(originalWidth * scale);
        targetHeight = Math.round(originalHeight * scale);
      } else {
        targetWidth = originalWidth;
        targetHeight = originalHeight;
      }
    }
    
    // Ensure dimensions are even numbers (some models prefer this)
    targetWidth = Math.round(targetWidth / 2) * 2;
    targetHeight = Math.round(targetHeight / 2) * 2;
    
    // Ensure minimum size
    targetWidth = Math.max(targetWidth, PERFORMANCE_CONFIG.MIN_IMAGE_SIZE);
    targetHeight = Math.max(targetHeight, PERFORMANCE_CONFIG.MIN_IMAGE_SIZE);
    
    const processingTime = performance.now() - startTime;
    
    // Log optimization decision
    this._logOptimization('image_resize', {
      original: { width: originalWidth, height: originalHeight },
      optimized: { width: targetWidth, height: targetHeight },
      processingTime,
      strategy: prioritizeSpeed ? 'speed' : 'quality'
    });
    
    return {
      width: targetWidth,
      height: targetHeight,
      scaleFactor: targetWidth / originalWidth,
      reductionRatio: (imageArea - (targetWidth * targetHeight)) / imageArea,
      processingTime
    };
  }

  /**
   * Calculate optimal image size based on area and aspect ratio
   */
  _calculateOptimalSize(imageArea, aspectRatio) {
    // Use different optimal sizes based on image characteristics
    if (imageArea > 1000000) { // Large images (>1MP)
      return PERFORMANCE_CONFIG.OPTIMAL_IMAGE_SIZE;
    } else if (imageArea > 500000) { // Medium images (>0.5MP)
      return Math.min(PERFORMANCE_CONFIG.OPTIMAL_IMAGE_SIZE + 64, PERFORMANCE_CONFIG.MAX_IMAGE_SIZE);
    } else {
      // Small images - don't resize too aggressively
      return Math.min(Math.sqrt(imageArea), PERFORMANCE_CONFIG.MAX_IMAGE_SIZE);
    }
  }

  /**
   * Optimize memory usage during inference
   * @param {Function} inferenceFunction - Function to execute with memory optimization
   * @param {Object} options - Memory optimization options
   * @returns {Promise<any>} Inference result
   */
  async optimizeMemoryUsage(inferenceFunction, options = {}) {
    const {
      preCleanup = true,
      postCleanup = true,
      memoryThreshold = PERFORMANCE_CONFIG.MEMORY_CLEANUP_THRESHOLD
    } = options;
    
    const startTime = performance.now();
    const initialMemory = tf.memory();
    
    try {
      // Pre-inference cleanup if requested
      if (preCleanup) {
        await this._performMemoryCleanup(memoryThreshold);
      }
      
      // Execute inference
      const result = await inferenceFunction();
      
      // Post-inference cleanup if requested
      if (postCleanup) {
        // Small delay to allow for any pending operations
        setTimeout(() => this._performMemoryCleanup(memoryThreshold), 100);
      }
      
      const endTime = performance.now();
      const finalMemory = tf.memory();
      
      // Log memory usage
      this._logMemoryUsage({
        operation: 'inference',
        duration: endTime - startTime,
        memoryBefore: initialMemory,
        memoryAfter: finalMemory,
        memoryDelta: finalMemory.numBytes - initialMemory.numBytes
      });
      
      return result;
      
    } catch (error) {
      // Cleanup on error
      if (postCleanup) {
        await this._performMemoryCleanup(memoryThreshold);
      }
      throw error;
    }
  }

  /**
   * Implement lazy loading for model initialization
   * @param {Function} modelLoader - Function that loads the model
   * @param {Object} options - Lazy loading options
   * @returns {Promise<any>} Model loading result
   */
  async lazyLoadModel(modelLoader, options = {}) {
    const {
      preloadInBackground = PERFORMANCE_CONFIG.BACKGROUND_WARMUP_ENABLED,
      cacheValidation = true,
      warmupAfterLoad = true
    } = options;
    
    const startTime = performance.now();
    
    try {
      // Check if model should be loaded based on cache
      if (cacheValidation) {
        const shouldLoad = await this._shouldLoadModel();
        if (!shouldLoad) {
          console.log('Model loading skipped - cache valid');
          return null;
        }
      }
      
      // Load model
      console.log('Starting lazy model loading...');
      const model = await modelLoader();
      
      const loadTime = performance.now() - startTime;
      
      // Perform warmup if requested
      if (warmupAfterLoad && model) {
        setTimeout(() => this._backgroundWarmup(model), PERFORMANCE_CONFIG.PRELOAD_DELAY);
      }
      
      // Log loading performance
      this._logOptimization('model_loading', {
        loadTime,
        backgroundWarmup: warmupAfterLoad,
        cacheUsed: cacheValidation
      });
      
      // Update cache
      await this._updateModelCache();
      
      return model;
      
    } catch (error) {
      console.error('Lazy model loading failed:', error);
      throw error;
    }
  }

  /**
   * Perform memory cleanup
   */
  async _performMemoryCleanup(threshold = PERFORMANCE_CONFIG.MEMORY_CLEANUP_THRESHOLD) {
    try {
      const memoryBefore = tf.memory();
      
      // Force garbage collection if memory usage is high
      if (memoryBefore.numBytes > threshold * 1024 * 1024) {
        // Dispose of any unreferenced tensors
        tf.disposeVariables();
        
        // Force JavaScript garbage collection if available
        if (global.gc) {
          global.gc();
        }
        
        const memoryAfter = tf.memory();
        const freedMemory = memoryBefore.numBytes - memoryAfter.numBytes;
        
        if (freedMemory > 0) {
          console.log(`Memory cleanup freed ${(freedMemory / 1024 / 1024).toFixed(2)}MB`);
        }
        
        this._logOptimization('memory_cleanup', {
          memoryBefore: memoryBefore.numBytes,
          memoryAfter: memoryAfter.numBytes,
          freedMemory
        });
      }
    } catch (error) {
      console.warn('Memory cleanup failed:', error);
    }
  }

  /**
   * Background warmup for model
   */
  async _backgroundWarmup(model) {
    try {
      console.log('Starting background model warmup...');
      
      // Create small dummy tensor for warmup
      const dummyTensor = tf.zeros([PERFORMANCE_CONFIG.MIN_IMAGE_SIZE, PERFORMANCE_CONFIG.MIN_IMAGE_SIZE, 3]);
      
      // Perform warmup inference
      if (model && typeof model.estimatePoses === 'function') {
        await model.estimatePoses(dummyTensor);
      }
      
      // Cleanup
      dummyTensor.dispose();
      
      console.log('Background warmup completed');
      
      // Update warmup cache
      await AsyncStorage.setItem(
        'model_warmup_timestamp',
        new Date().toISOString()
      );
      
    } catch (error) {
      console.warn('Background warmup failed:', error);
    }
  }

  /**
   * Check if model should be loaded based on cache
   */
  async _shouldLoadModel() {
    try {
      const lastOptimization = await AsyncStorage.getItem(CACHE_KEYS.LAST_OPTIMIZATION);
      
      if (!lastOptimization) {
        return true;
      }
      
      const lastOptimizationTime = new Date(lastOptimization).getTime();
      const now = Date.now();
      
      // Reload if cache is expired
      return (now - lastOptimizationTime) > PERFORMANCE_CONFIG.MODEL_CACHE_DURATION;
      
    } catch (error) {
      console.warn('Cache check failed:', error);
      return true;
    }
  }

  /**
   * Update model cache timestamp
   */
  async _updateModelCache() {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.LAST_OPTIMIZATION,
        new Date().toISOString()
      );
    } catch (error) {
      console.warn('Failed to update model cache:', error);
    }
  }

  /**
   * Start memory monitoring
   */
  startMemoryMonitoring() {
    if (this.isMonitoring) {
      return;
    }
    
    this.isMonitoring = true;
    
    this.memoryMonitorInterval = setInterval(() => {
      const memory = tf.memory();
      
      this.performanceMetrics.memoryUsage.push({
        timestamp: Date.now(),
        numTensors: memory.numTensors,
        numBytes: memory.numBytes,
        numBytesInGPU: memory.numBytesInGPU || 0
      });
      
      // Keep only recent memory data (last 100 entries)
      if (this.performanceMetrics.memoryUsage.length > 100) {
        this.performanceMetrics.memoryUsage = this.performanceMetrics.memoryUsage.slice(-100);
      }
      
      // Log warning if memory usage is high
      if (memory.numBytes > PERFORMANCE_CONFIG.MEMORY_CLEANUP_THRESHOLD * 1024 * 1024) {
        console.warn(`High memory usage detected: ${(memory.numBytes / 1024 / 1024).toFixed(2)}MB`);
      }
      
    }, PERFORMANCE_CONFIG.MEMORY_CHECK_INTERVAL);
    
    console.log('Memory monitoring started');
  }

  /**
   * Stop memory monitoring
   */
  stopMemoryMonitoring() {
    if (this.memoryMonitorInterval) {
      clearInterval(this.memoryMonitorInterval);
      this.memoryMonitorInterval = null;
    }
    
    this.isMonitoring = false;
    console.log('Memory monitoring stopped');
  }

  /**
   * Schedule background optimizations
   */
  _scheduleBackgroundOptimizations() {
    // Schedule periodic memory cleanup
    setInterval(() => {
      this._performMemoryCleanup();
    }, 5 * 60 * 1000); // Every 5 minutes
    
    // Schedule metrics persistence
    setInterval(() => {
      this._persistMetrics();
    }, 10 * 60 * 1000); // Every 10 minutes
  }

  /**
   * Log optimization event
   */
  _logOptimization(type, data) {
    if (!PERFORMANCE_CONFIG.PERFORMANCE_LOG_ENABLED) {
      return;
    }
    
    const event = {
      type,
      timestamp: Date.now(),
      data
    };
    
    this.performanceMetrics.optimizationEvents.push(event);
    
    // Keep only recent events (last 50)
    if (this.performanceMetrics.optimizationEvents.length > 50) {
      this.performanceMetrics.optimizationEvents = this.performanceMetrics.optimizationEvents.slice(-50);
    }
    
    console.log(`Performance optimization [${type}]:`, data);
  }

  /**
   * Log memory usage
   */
  _logMemoryUsage(data) {
    if (!PERFORMANCE_CONFIG.PERFORMANCE_LOG_ENABLED) {
      return;
    }
    
    this.performanceMetrics.memoryUsage.push({
      timestamp: Date.now(),
      ...data
    });
    
    console.log('Memory usage:', data);
  }

  /**
   * Load cached performance metrics
   */
  async _loadCachedMetrics() {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEYS.PERFORMANCE_METRICS);
      if (cached) {
        const metrics = JSON.parse(cached);
        this.performanceMetrics = { ...this.performanceMetrics, ...metrics };
        console.log('Loaded cached performance metrics');
      }
    } catch (error) {
      console.warn('Failed to load cached metrics:', error);
    }
  }

  /**
   * Persist performance metrics to cache
   */
  async _persistMetrics() {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.PERFORMANCE_METRICS,
        JSON.stringify(this.performanceMetrics)
      );
    } catch (error) {
      console.warn('Failed to persist metrics:', error);
    }
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    const stats = {
      memoryUsage: {
        current: tf.memory(),
        history: this.performanceMetrics.memoryUsage.slice(-10)
      },
      optimizations: this.performanceMetrics.optimizationEvents.slice(-10),
      isMonitoring: this.isMonitoring
    };
    
    return stats;
  }

  /**
   * Reset performance metrics
   */
  resetMetrics() {
    this.performanceMetrics = {
      imageProcessingTimes: [],
      modelInferenceTimes: [],
      memoryUsage: [],
      optimizationEvents: []
    };
    
    console.log('Performance metrics reset');
  }

  /**
   * Cleanup and dispose resources
   */
  dispose() {
    this.stopMemoryMonitoring();
    this._persistMetrics();
    console.log('PerformanceOptimizer disposed');
  }
}

// Export singleton instance
export default new PerformanceOptimizer();

// Also export the class for testing
export { PerformanceOptimizer, PERFORMANCE_CONFIG };