/**
 * RetryHandler Utility Class
 * Provides intelligent retry mechanisms for failed operations
 * Implements exponential backoff and operation-specific retry strategies
 */

class RetryHandler {
  // Default retry configurations for different operations
  static RETRY_CONFIGS = {
    imageSelection: {
      maxAttempts: 3,
      baseDelay: 1000,
      maxDelay: 5000,
      backoffMultiplier: 1.5,
      retryableErrors: ['UNKNOWN_ERROR', 'CAMERA_UNAVAILABLE', 'GALLERY_UNAVAILABLE']
    },
    permissionRequest: {
      maxAttempts: 2,
      baseDelay: 500,
      maxDelay: 2000,
      backoffMultiplier: 2,
      retryableErrors: ['PERMISSION_DENIED']
    },
    imageValidation: {
      maxAttempts: 1, // Validation errors usually don't benefit from retries
      baseDelay: 0,
      maxDelay: 0,
      backoffMultiplier: 1,
      retryableErrors: []
    }
  };

  /**
   * Execute operation with retry logic
   * @param {Function} operation - Async operation to execute
   * @param {string} operationType - Type of operation for retry configuration
   * @param {Object} customConfig - Custom retry configuration
   * @returns {Promise} Result of the operation or final error
   */
  static async executeWithRetry(operation, operationType = 'imageSelection', customConfig = {}) {
    const config = {
      ...this.RETRY_CONFIGS[operationType],
      ...customConfig
    };

    let lastError;
    let attempt = 0;

    while (attempt < config.maxAttempts) {
      try {
        attempt++;
        console.log(`Attempt ${attempt}/${config.maxAttempts} for ${operationType}`);
        
        const result = await operation();
        
        // If we get here, operation succeeded
        if (attempt > 1) {
          console.log(`Operation succeeded on attempt ${attempt}`);
        }
        
        return result;
        
      } catch (error) {
        lastError = error;
        console.log(`Attempt ${attempt} failed:`, error);

        // Check if error is retryable
        if (!this._isRetryableError(error, config.retryableErrors)) {
          console.log('Error is not retryable, throwing immediately');
          throw error;
        }

        // If this was the last attempt, throw the error
        if (attempt >= config.maxAttempts) {
          console.log('Max attempts reached, throwing error');
          break;
        }

        // Calculate delay for next attempt
        const delay = this._calculateDelay(attempt, config);
        console.log(`Waiting ${delay}ms before retry...`);
        
        await this._delay(delay);
      }
    }

    // If we get here, all attempts failed
    throw this._createRetryExhaustedError(lastError, config.maxAttempts);
  }

  /**
   * Create a retry wrapper for a function
   * @param {Function} operation - Operation to wrap
   * @param {string} operationType - Type of operation
   * @param {Object} customConfig - Custom retry configuration
   * @returns {Function} Wrapped function with retry logic
   */
  static createRetryWrapper(operation, operationType = 'imageSelection', customConfig = {}) {
    return async (...args) => {
      return this.executeWithRetry(
        () => operation(...args),
        operationType,
        customConfig
      );
    };
  }

  /**
   * Check if an operation should be retried based on user preference
   * @param {Object} error - Error that occurred
   * @param {Function} onRetryPrompt - Function to prompt user for retry
   * @returns {Promise<boolean>} True if user wants to retry
   */
  static async shouldRetryWithUserPrompt(error, onRetryPrompt) {
    try {
      // For certain errors, always prompt user
      const alwaysPromptErrors = ['CAMERA_UNAVAILABLE', 'GALLERY_UNAVAILABLE', 'PERMISSION_DENIED'];
      
      if (error.type && alwaysPromptErrors.includes(error.type)) {
        return await onRetryPrompt(error);
      }

      // For unknown errors, prompt if it might be temporary
      if (error.type === 'UNKNOWN_ERROR') {
        return await onRetryPrompt(error);
      }

      // For user cancellation, don't prompt
      if (error.type === 'USER_CANCELLED') {
        return false;
      }

      // Default to not retrying
      return false;
      
    } catch (promptError) {
      console.error('Error in retry prompt:', promptError);
      return false;
    }
  }

  /**
   * Get retry suggestion message for user
   * @param {Object} error - Error that occurred
   * @param {number} attemptNumber - Current attempt number
   * @returns {string} User-friendly retry suggestion
   */
  static getRetrySuggestion(error, attemptNumber = 1) {
    const suggestions = {
      'CAMERA_UNAVAILABLE': [
        'Try closing other apps that might be using the camera',
        'Restart the camera app or your device',
        'Check if your device has sufficient storage space'
      ],
      'GALLERY_UNAVAILABLE': [
        'Check your device storage space',
        'Restart the app and try again',
        'Try selecting a different image'
      ],
      'PERMISSION_DENIED': [
        'Grant camera and photo library permissions in Settings',
        'Restart the app after granting permissions',
        'Check if permissions are blocked in device settings'
      ],
      'UNKNOWN_ERROR': [
        'Check your internet connection',
        'Restart the app and try again',
        'Try selecting a different image or using the other option (camera/gallery)'
      ]
    };

    const errorSuggestions = suggestions[error.type] || suggestions['UNKNOWN_ERROR'];
    const suggestionIndex = Math.min(attemptNumber - 1, errorSuggestions.length - 1);
    
    return errorSuggestions[suggestionIndex];
  }

  /**
   * Create a smart retry strategy based on error history
   * @param {Array} errorHistory - Array of previous errors
   * @returns {Object} Recommended retry configuration
   */
  static createSmartRetryStrategy(errorHistory = []) {
    const config = { ...this.RETRY_CONFIGS.imageSelection };

    // Analyze error patterns
    const errorTypes = errorHistory.map(e => e.type);
    const uniqueErrors = [...new Set(errorTypes)];

    // If we've seen permission errors, reduce retry attempts
    if (uniqueErrors.includes('PERMISSION_DENIED')) {
      config.maxAttempts = Math.min(config.maxAttempts, 2);
    }

    // If we've seen user cancellations, don't retry automatically
    if (uniqueErrors.includes('USER_CANCELLED')) {
      config.maxAttempts = 1;
    }

    // If we've seen multiple different error types, increase delay
    if (uniqueErrors.length > 2) {
      config.baseDelay *= 2;
      config.backoffMultiplier += 0.5;
    }

    return config;
  }

  /**
   * Check if error is retryable based on configuration
   * @private
   * @param {Object} error - Error to check
   * @param {Array} retryableErrors - List of retryable error types
   * @returns {boolean} True if error is retryable
   */
  static _isRetryableError(error, retryableErrors) {
    if (!error.type) {
      // Unknown error structure, assume retryable
      return true;
    }

    return retryableErrors.includes(error.type);
  }

  /**
   * Calculate delay for next retry attempt
   * @private
   * @param {number} attempt - Current attempt number
   * @param {Object} config - Retry configuration
   * @returns {number} Delay in milliseconds
   */
  static _calculateDelay(attempt, config) {
    const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    return Math.min(exponentialDelay, config.maxDelay);
  }

  /**
   * Create delay promise
   * @private
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Promise that resolves after delay
   */
  static _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Create error for when all retry attempts are exhausted
   * @private
   * @param {Object} lastError - The last error that occurred
   * @param {number} maxAttempts - Maximum number of attempts made
   * @returns {Object} Enhanced error object
   */
  static _createRetryExhaustedError(lastError, maxAttempts) {
    return {
      type: 'RETRY_EXHAUSTED',
      message: `Operation failed after ${maxAttempts} attempts. Last error: ${lastError.message}`,
      originalError: lastError,
      attempts: maxAttempts
    };
  }
}

export default RetryHandler;