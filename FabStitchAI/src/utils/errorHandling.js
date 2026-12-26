/**
 * Comprehensive Error Handling for MediaPipe Body Measurement
 * Provides fallback mechanisms, network checks, and user-friendly error messages
 */

import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Error types and codes
export const ERROR_TYPES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  MODEL_LOADING_ERROR: 'MODEL_LOADING_ERROR',
  IMAGE_PROCESSING_ERROR: 'IMAGE_PROCESSING_ERROR',
  POSE_DETECTION_ERROR: 'POSE_DETECTION_ERROR',
  MEASUREMENT_CALCULATION_ERROR: 'MEASUREMENT_CALCULATION_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  MEMORY_ERROR: 'MEMORY_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};

export const ERROR_CODES = {
  // Network errors
  NO_INTERNET: 'NO_INTERNET',
  SLOW_CONNECTION: 'SLOW_CONNECTION',
  MODEL_DOWNLOAD_FAILED: 'MODEL_DOWNLOAD_FAILED',
  
  // Model errors
  MODEL_LOAD_TIMEOUT: 'MODEL_LOAD_TIMEOUT',
  MODEL_CORRUPTED: 'MODEL_CORRUPTED',
  INSUFFICIENT_MEMORY: 'INSUFFICIENT_MEMORY',
  
  // Image processing errors
  INVALID_IMAGE_FORMAT: 'INVALID_IMAGE_FORMAT',
  IMAGE_TOO_LARGE: 'IMAGE_TOO_LARGE',
  IMAGE_CORRUPTED: 'IMAGE_CORRUPTED',
  
  // Pose detection errors
  NO_PERSON_DETECTED: 'NO_PERSON_DETECTED',
  LOW_CONFIDENCE_POSE: 'LOW_CONFIDENCE_POSE',
  MULTIPLE_PEOPLE: 'MULTIPLE_PEOPLE',
  
  // Measurement errors
  INSUFFICIENT_LANDMARKS: 'INSUFFICIENT_LANDMARKS',
  INVALID_MEASUREMENTS: 'INVALID_MEASUREMENTS'
};

// Cache keys for error handling
const CACHE_KEYS = {
  ERROR_HISTORY: 'error_history',
  FALLBACK_CONFIG: 'fallback_config',
  NETWORK_STATUS: 'network_status'
};

class ErrorHandler {
  constructor() {
    this.errorHistory = [];
    this.fallbackStrategies = new Map();
    this.networkStatus = null;
    
    this._initializeFallbackStrategies();
    this._startNetworkMonitoring();
  }

  /**
   * Initialize fallback strategies for different error types
   */
  _initializeFallbackStrategies() {
    // Network error fallbacks
    this.fallbackStrategies.set(ERROR_TYPES.NETWORK_ERROR, {
      retryAttempts: 3,
      retryDelay: 2000,
      fallbackAction: 'useOfflineMode',
      userMessage: 'Network connection issue detected. Trying offline mode...'
    });

    // Model loading error fallbacks
    this.fallbackStrategies.set(ERROR_TYPES.MODEL_LOADING_ERROR, {
      retryAttempts: 2,
      retryDelay: 5000,
      fallbackAction: 'useCachedModel',
      userMessage: 'Model loading failed. Attempting to use cached version...'
    });

    // Image processing error fallbacks
    this.fallbackStrategies.set(ERROR_TYPES.IMAGE_PROCESSING_ERROR, {
      retryAttempts: 1,
      retryDelay: 1000,
      fallbackAction: 'reduceImageQuality',
      userMessage: 'Image processing failed. Trying with reduced quality...'
    });

    // Pose detection error fallbacks
    this.fallbackStrategies.set(ERROR_TYPES.POSE_DETECTION_ERROR, {
      retryAttempts: 2,
      retryDelay: 1500,
      fallbackAction: 'adjustDetectionSettings',
      userMessage: 'Pose detection failed. Adjusting detection sensitivity...'
    });
  }

  /**
   * Start monitoring network connectivity
   */
  _startNetworkMonitoring() {
    NetInfo.addEventListener(state => {
      this.networkStatus = {
        isConnected: state.isConnected,
        type: state.type,
        isInternetReachable: state.isInternetReachable,
        timestamp: Date.now()
      };
      
      // Cache network status
      this._cacheNetworkStatus();
    });
  }

  /**
   * Check network connectivity with fallback options
   * @returns {Promise<Object>} Network status and recommendations
   */
  async checkNetworkConnectivity() {
    try {
      const netInfo = await NetInfo.fetch();
      
      const status = {
        isConnected: netInfo.isConnected,
        type: netInfo.type,
        isInternetReachable: netInfo.isInternetReachable,
        connectionQuality: this._assessConnectionQuality(netInfo),
        canDownloadModel: netInfo.isConnected && netInfo.isInternetReachable,
        recommendOfflineMode: !netInfo.isConnected || !netInfo.isInternetReachable
      };

      // Update cached status
      this.networkStatus = status;
      await this._cacheNetworkStatus();

      return status;
    } catch (error) {
      console.error('Network connectivity check failed:', error);
      
      // Return cached status if available
      const cached = await this._getCachedNetworkStatus();
      return cached || {
        isConnected: false,
        type: 'unknown',
        isInternetReachable: false,
        connectionQuality: 'poor',
        canDownloadModel: false,
        recommendOfflineMode: true,
        error: error.message
      };
    }
  }

  /**
   * Assess connection quality based on network info
   */
  _assessConnectionQuality(netInfo) {
    if (!netInfo.isConnected || !netInfo.isInternetReachable) {
      return 'none';
    }

    switch (netInfo.type) {
      case 'wifi':
        return 'excellent';
      case 'cellular':
        // Could be enhanced with actual speed testing
        return netInfo.details?.cellularGeneration === '4g' ? 'good' : 'fair';
      case 'ethernet':
        return 'excellent';
      default:
        return 'unknown';
    }
  }  /*
*
   * Handle errors with automatic fallback strategies
   * @param {Error} error - The error to handle
   * @param {string} context - Context where error occurred
   * @param {Object} options - Handling options
   * @returns {Promise<Object>} Error handling result
   */
  async handleError(error, context = 'unknown', options = {}) {
    const errorInfo = this._analyzeError(error, context);
    
    // Log error for debugging
    console.error(`Error in ${context}:`, error);
    
    // Add to error history
    this._addToErrorHistory(errorInfo);
    
    // Get fallback strategy
    const strategy = this.fallbackStrategies.get(errorInfo.type) || this._getDefaultStrategy();
    
    // Apply fallback strategy
    const result = await this._applyFallbackStrategy(errorInfo, strategy, options);
    
    return {
      originalError: error,
      errorInfo,
      strategy,
      result,
      userMessage: this._generateUserMessage(errorInfo, result),
      recoveryOptions: this._getRecoveryOptions(errorInfo)
    };
  }

  /**
   * Analyze error to determine type and appropriate handling
   */
  _analyzeError(error, context) {
    const errorMessage = error.message?.toLowerCase() || '';
    const errorStack = error.stack?.toLowerCase() || '';
    
    let type = ERROR_TYPES.UNKNOWN_ERROR;
    let code = null;
    let severity = 'medium';
    
    // Network-related errors
    if (errorMessage.includes('network') || errorMessage.includes('fetch') || 
        errorMessage.includes('connection') || errorMessage.includes('timeout')) {
      type = ERROR_TYPES.NETWORK_ERROR;
      
      if (errorMessage.includes('timeout')) {
        code = ERROR_CODES.MODEL_LOAD_TIMEOUT;
      } else if (errorMessage.includes('download')) {
        code = ERROR_CODES.MODEL_DOWNLOAD_FAILED;
      } else {
        code = ERROR_CODES.NO_INTERNET;
      }
      severity = 'high';
    }
    
    // Model loading errors
    else if (context.includes('model') || errorMessage.includes('model') || 
             errorMessage.includes('tensorflow') || errorMessage.includes('detector')) {
      type = ERROR_TYPES.MODEL_LOADING_ERROR;
      
      if (errorMessage.includes('memory')) {
        code = ERROR_CODES.INSUFFICIENT_MEMORY;
        severity = 'high';
      } else if (errorMessage.includes('corrupted') || errorMessage.includes('invalid')) {
        code = ERROR_CODES.MODEL_CORRUPTED;
        severity = 'high';
      }
    }
    
    // Image processing errors
    else if (context.includes('image') || errorMessage.includes('image') || 
             errorMessage.includes('tensor') || errorMessage.includes('preprocessing')) {
      type = ERROR_TYPES.IMAGE_PROCESSING_ERROR;
      
      if (errorMessage.includes('format') || errorMessage.includes('unsupported')) {
        code = ERROR_CODES.INVALID_IMAGE_FORMAT;
      } else if (errorMessage.includes('size') || errorMessage.includes('large')) {
        code = ERROR_CODES.IMAGE_TOO_LARGE;
      } else if (errorMessage.includes('corrupted')) {
        code = ERROR_CODES.IMAGE_CORRUPTED;
      }
    }
    
    // Pose detection errors
    else if (context.includes('pose') || errorMessage.includes('pose') || 
             errorMessage.includes('detection') || errorMessage.includes('landmark')) {
      type = ERROR_TYPES.POSE_DETECTION_ERROR;
      
      if (errorMessage.includes('no person') || errorMessage.includes('not detected')) {
        code = ERROR_CODES.NO_PERSON_DETECTED;
      } else if (errorMessage.includes('confidence') || errorMessage.includes('low')) {
        code = ERROR_CODES.LOW_CONFIDENCE_POSE;
      } else if (errorMessage.includes('multiple')) {
        code = ERROR_CODES.MULTIPLE_PEOPLE;
      }
    }
    
    // Memory errors
    else if (errorMessage.includes('memory') || errorMessage.includes('out of memory')) {
      type = ERROR_TYPES.MEMORY_ERROR;
      code = ERROR_CODES.INSUFFICIENT_MEMORY;
      severity = 'high';
    }

    return {
      type,
      code,
      severity,
      message: error.message,
      context,
      timestamp: Date.now(),
      stack: error.stack
    };
  } 
 /**
   * Apply fallback strategy for error recovery
   */
  async _applyFallbackStrategy(errorInfo, strategy, options = {}) {
    const { retryAttempts = 0, retryDelay = 1000, fallbackAction } = strategy;
    const maxRetries = options.maxRetries || retryAttempts;
    
    let result = {
      success: false,
      action: fallbackAction,
      attempts: 0,
      fallbackUsed: false
    };

    // Attempt retries if specified
    if (maxRetries > 0 && options.retryFunction) {
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`Retry attempt ${attempt}/${maxRetries} for ${errorInfo.type}`);
          
          // Wait before retry
          if (attempt > 1) {
            await this._delay(retryDelay * attempt);
          }
          
          const retryResult = await options.retryFunction();
          
          result = {
            success: true,
            action: 'retry',
            attempts: attempt,
            result: retryResult,
            fallbackUsed: false
          };
          
          console.log(`Retry successful on attempt ${attempt}`);
          break;
          
        } catch (retryError) {
          console.warn(`Retry attempt ${attempt} failed:`, retryError.message);
          
          if (attempt === maxRetries) {
            // All retries failed, try fallback
            result.attempts = attempt;
            break;
          }
        }
      }
    }

    // Apply fallback action if retries failed or no retry function provided
    if (!result.success) {
      try {
        const fallbackResult = await this._executeFallbackAction(fallbackAction, errorInfo, options);
        
        result = {
          ...result,
          success: fallbackResult.success,
          fallbackUsed: true,
          fallbackResult
        };
        
      } catch (fallbackError) {
        console.error('Fallback action failed:', fallbackError);
        result.fallbackError = fallbackError.message;
      }
    }

    return result;
  }

  /**
   * Execute specific fallback action
   */
  async _executeFallbackAction(action, errorInfo, options = {}) {
    console.log(`Executing fallback action: ${action}`);
    
    switch (action) {
      case 'useOfflineMode':
        return await this._enableOfflineMode(errorInfo, options);
        
      case 'useCachedModel':
        return await this._useCachedModel(errorInfo, options);
        
      case 'reduceImageQuality':
        return await this._reduceImageQuality(errorInfo, options);
        
      case 'adjustDetectionSettings':
        return await this._adjustDetectionSettings(errorInfo, options);
        
      default:
        return {
          success: false,
          message: `Unknown fallback action: ${action}`
        };
    }
  }

  /**
   * Enable offline mode fallback
   */
  async _enableOfflineMode(errorInfo, options) {
    try {
      // Check if offline capabilities are available
      const offlineCapable = await this._checkOfflineCapabilities();
      
      if (offlineCapable) {
        console.log('Switching to offline mode');
        
        // Store offline mode preference
        await AsyncStorage.setItem('offline_mode_enabled', 'true');
        
        return {
          success: true,
          message: 'Offline mode enabled successfully',
          offlineMode: true
        };
      } else {
        return {
          success: false,
          message: 'Offline mode not available - no cached model found'
        };
      }
    } catch (error) {
      return {
        success: false,
        message: `Failed to enable offline mode: ${error.message}`
      };
    }
  }

  /**
   * Use cached model fallback
   */
  async _useCachedModel(errorInfo, options) {
    try {
      // Check for cached model
      const cachedModelExists = await AsyncStorage.getItem('pose_model_loaded');
      
      if (cachedModelExists === 'true') {
        console.log('Using cached model');
        
        return {
          success: true,
          message: 'Successfully switched to cached model',
          usingCache: true
        };
      } else {
        return {
          success: false,
          message: 'No cached model available'
        };
      }
    } catch (error) {
      return {
        success: false,
        message: `Failed to use cached model: ${error.message}`
      };
    }
  }  /*
*
   * Reduce image quality fallback
   */
  async _reduceImageQuality(errorInfo, options) {
    try {
      console.log('Reducing image quality for processing');
      
      // Store reduced quality settings
      const qualitySettings = {
        maxWidth: 256,
        maxHeight: 256,
        quality: 0.7,
        aggressiveResize: true
      };
      
      await AsyncStorage.setItem('reduced_quality_settings', JSON.stringify(qualitySettings));
      
      return {
        success: true,
        message: 'Image quality reduced for better compatibility',
        qualitySettings
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to reduce image quality: ${error.message}`
      };
    }
  }

  /**
   * Adjust detection settings fallback
   */
  async _adjustDetectionSettings(errorInfo, options) {
    try {
      console.log('Adjusting pose detection settings');
      
      // Lower confidence thresholds and adjust settings
      const adjustedSettings = {
        confidenceThreshold: 0.5, // Lower from 0.7
        enableSmoothing: false,
        maxPoses: 1,
        flipHorizontal: false
      };
      
      await AsyncStorage.setItem('adjusted_detection_settings', JSON.stringify(adjustedSettings));
      
      return {
        success: true,
        message: 'Detection settings adjusted for better compatibility',
        adjustedSettings
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to adjust detection settings: ${error.message}`
      };
    }
  }

  /**
   * Check offline capabilities
   */
  async _checkOfflineCapabilities() {
    try {
      const modelCached = await AsyncStorage.getItem('pose_model_loaded');
      const lastWarmup = await AsyncStorage.getItem('model_warmup_timestamp');
      
      return modelCached === 'true' && lastWarmup !== null;
    } catch (error) {
      console.warn('Failed to check offline capabilities:', error);
      return false;
    }
  }

  /**
   * Generate user-friendly error message
   */
  _generateUserMessage(errorInfo, result) {
    const baseMessages = {
      [ERROR_TYPES.NETWORK_ERROR]: 'Network connection issue detected.',
      [ERROR_TYPES.MODEL_LOADING_ERROR]: 'Model loading encountered an issue.',
      [ERROR_TYPES.IMAGE_PROCESSING_ERROR]: 'Image processing failed.',
      [ERROR_TYPES.POSE_DETECTION_ERROR]: 'Pose detection was unsuccessful.',
      [ERROR_TYPES.MEMORY_ERROR]: 'Memory limitation encountered.',
      [ERROR_TYPES.UNKNOWN_ERROR]: 'An unexpected error occurred.'
    };

    let message = baseMessages[errorInfo.type] || baseMessages[ERROR_TYPES.UNKNOWN_ERROR];

    if (result.success) {
      if (result.fallbackUsed) {
        message += ' Issue resolved using alternative method.';
      } else {
        message += ' Issue resolved after retry.';
      }
    } else {
      message += ' Please try again or check your settings.';
    }

    return message;
  }

  /**
   * Get recovery options for user
   */
  _getRecoveryOptions(errorInfo) {
    const options = [];

    switch (errorInfo.type) {
      case ERROR_TYPES.NETWORK_ERROR:
        options.push(
          { action: 'checkConnection', label: 'Check internet connection' },
          { action: 'useOffline', label: 'Try offline mode' },
          { action: 'retry', label: 'Retry when connected' }
        );
        break;

      case ERROR_TYPES.IMAGE_PROCESSING_ERROR:
        options.push(
          { action: 'selectDifferentImage', label: 'Choose a different image' },
          { action: 'reduceImageSize', label: 'Use a smaller image' },
          { action: 'checkImageFormat', label: 'Ensure image is JPG or PNG' }
        );
        break;

      case ERROR_TYPES.POSE_DETECTION_ERROR:
        options.push(
          { action: 'improveImageQuality', label: 'Use a clearer image' },
          { action: 'adjustPose', label: 'Ensure full body is visible' },
          { action: 'betterLighting', label: 'Take photo in better lighting' }
        );
        break;

      case ERROR_TYPES.MEMORY_ERROR:
        options.push(
          { action: 'closeOtherApps', label: 'Close other apps' },
          { action: 'restartApp', label: 'Restart the app' },
          { action: 'useSmallerImage', label: 'Use a smaller image' }
        );
        break;

      default:
        options.push(
          { action: 'retry', label: 'Try again' },
          { action: 'restartApp', label: 'Restart the app' }
        );
    }

    return options;
  }  /**

   * Add error to history for analysis
   */
  _addToErrorHistory(errorInfo) {
    this.errorHistory.push(errorInfo);
    
    // Keep only recent errors (last 50)
    if (this.errorHistory.length > 50) {
      this.errorHistory = this.errorHistory.slice(-50);
    }
    
    // Persist error history
    this._persistErrorHistory();
  }

  /**
   * Get default fallback strategy
   */
  _getDefaultStrategy() {
    return {
      retryAttempts: 1,
      retryDelay: 1000,
      fallbackAction: 'none',
      userMessage: 'An error occurred. Please try again.'
    };
  }

  /**
   * Utility function for delays
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cache network status
   */
  async _cacheNetworkStatus() {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.NETWORK_STATUS,
        JSON.stringify(this.networkStatus)
      );
    } catch (error) {
      console.warn('Failed to cache network status:', error);
    }
  }

  /**
   * Get cached network status
   */
  async _getCachedNetworkStatus() {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEYS.NETWORK_STATUS);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.warn('Failed to get cached network status:', error);
      return null;
    }
  }

  /**
   * Persist error history
   */
  async _persistErrorHistory() {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.ERROR_HISTORY,
        JSON.stringify(this.errorHistory.slice(-20)) // Keep last 20 errors
      );
    } catch (error) {
      console.warn('Failed to persist error history:', error);
    }
  }

  /**
   * Get error statistics
   */
  getErrorStatistics() {
    const stats = {
      totalErrors: this.errorHistory.length,
      errorsByType: {},
      recentErrors: this.errorHistory.slice(-10),
      networkStatus: this.networkStatus
    };

    // Count errors by type
    this.errorHistory.forEach(error => {
      stats.errorsByType[error.type] = (stats.errorsByType[error.type] || 0) + 1;
    });

    return stats;
  }

  /**
   * Clear error history
   */
  async clearErrorHistory() {
    this.errorHistory = [];
    await AsyncStorage.removeItem(CACHE_KEYS.ERROR_HISTORY);
    console.log('Error history cleared');
  }
}

// Export singleton instance
export default new ErrorHandler();

// Also export the class and constants for testing
export { ErrorHandler };