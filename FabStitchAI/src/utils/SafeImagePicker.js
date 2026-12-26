/**
 * SafeImagePicker - A wrapper around ImagePickerService with additional safety checks
 * Handles edge cases and provides fallback mechanisms
 */

import ImagePickerService, { IMAGE_PICKER_ERRORS } from '../services/ImagePickerService';
import ErrorHandler from './ErrorHandler';

class SafeImagePicker {
  /**
   * Safely open camera with comprehensive error handling
   * @param {Object} options - Camera options
   * @returns {Promise<Object>} Image data or throws safe error
   */
  static async openCamera(options = {}) {
    try {
      const result = await ImagePickerService.openCamera(options);
      return result;
    } catch (error) {
      // Ensure error has proper structure
      const safeError = this._ensureSafeError(error);
      throw safeError;
    }
  }

  /**
   * Safely open gallery with comprehensive error handling
   * @param {Object} options - Gallery options
   * @returns {Promise<Object>} Image data or throws safe error
   */
  static async openGallery(options = {}) {
    try {
      const result = await ImagePickerService.openGallery(options);
      return result;
    } catch (error) {
      // Ensure error has proper structure
      const safeError = this._ensureSafeError(error);
      throw safeError;
    }
  }

  /**
   * Safely select image with comprehensive error handling
   * @param {Object} options - Image picker options
   * @returns {Promise<Object>} Image data or throws safe error
   */
  static async selectImage(options = {}) {
    try {
      const result = await ImagePickerService.selectImage(options);
      return result;
    } catch (error) {
      // Ensure error has proper structure
      const safeError = this._ensureSafeError(error);
      throw safeError;
    }
  }

  /**
   * Ensure error object has proper structure
   * @private
   * @param {*} error - Error of any type
   * @returns {Object} Properly structured error object
   */
  static _ensureSafeError(error) {
    // Handle null/undefined errors
    if (!error) {
      return {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'An unknown error occurred',
        originalError: null
      };
    }

    // Handle string errors
    if (typeof error === 'string') {
      return {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: error,
        originalError: error
      };
    }

    // Handle Error objects
    if (error instanceof Error) {
      return {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: error.message || 'An error occurred',
        originalError: error
      };
    }

    // Handle objects without type
    if (typeof error === 'object' && !error.type) {
      return {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: error.message || 'An unknown error occurred',
        originalError: error
      };
    }

    // Return error as-is if it already has proper structure
    return error;
  }

  /**
   * Handle error with user-friendly feedback
   * @param {Object} error - Error object
   * @param {Function} onRetry - Retry callback
   * @param {Function} onAlternative - Alternative action callback
   */
  static async handleError(error, onRetry, onAlternative) {
    const safeError = this._ensureSafeError(error);
    await ErrorHandler.handleImagePickerError(safeError, onRetry, onAlternative);
  }

  /**
   * Get safe error summary
   * @param {*} error - Error of any type
   * @returns {string} User-friendly error message
   */
  static getErrorSummary(error) {
    const safeError = this._ensureSafeError(error);
    return ErrorHandler.getErrorSummary(safeError);
  }
}

export default SafeImagePicker;