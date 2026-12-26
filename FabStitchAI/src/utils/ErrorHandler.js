/**
 * ErrorHandler Utility Class
 * Provides enhanced error handling and user feedback for image picker operations
 * Handles specific error scenarios with actionable user guidance
 */

import { Alert, Platform } from 'react-native';
import { IMAGE_PICKER_ERRORS } from '../constants/ImagePickerConstants';

class ErrorHandler {
  // Error message templates with actionable guidance
  static ERROR_MESSAGES = {
    [IMAGE_PICKER_ERRORS.USER_CANCELLED]: {
      title: 'Selection Cancelled',
      message: 'No image was selected. You can try again anytime.',
      showAlert: false, // Don't show alert for user cancellation
      actionable: false
    },
    [IMAGE_PICKER_ERRORS.PERMISSION_DENIED]: {
      title: 'Permission Required',
      message: 'FabStitchAI needs access to your camera and photo library to capture and analyze images for body measurements.',
      actionable: true,
      actions: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Grant Permission', action: 'retry' }
      ]
    },
    [IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE]: {
      title: 'Camera Not Available',
      message: 'Your device camera is currently unavailable. This could be due to:\n\n• Camera being used by another app\n• Hardware malfunction\n• Insufficient device storage\n\nTry selecting from your photo gallery instead.',
      actionable: true,
      actions: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Gallery', action: 'gallery' },
        { text: 'Try Again', action: 'retry' }
      ]
    },
    [IMAGE_PICKER_ERRORS.GALLERY_UNAVAILABLE]: {
      title: 'Gallery Not Available',
      message: 'Unable to access your photo gallery. This could be due to:\n\n• Permission restrictions\n• System error\n• Insufficient device storage\n\nTry taking a new photo with the camera instead.',
      actionable: true,
      actions: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Camera', action: 'camera' },
        { text: 'Try Again', action: 'retry' }
      ]
    },
    [IMAGE_PICKER_ERRORS.INVALID_RESPONSE]: {
      title: 'Invalid Image Data',
      message: 'The selected image could not be processed. This might happen if:\n\n• The image file is corrupted\n• Unsupported image format\n• Network interruption during selection\n\nPlease try selecting a different image.',
      actionable: true,
      actions: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Try Again', action: 'retry' }
      ]
    },
    [IMAGE_PICKER_ERRORS.UNKNOWN_ERROR]: {
      title: 'Something Went Wrong',
      message: 'An unexpected error occurred while selecting the image. Please try again.',
      actionable: true,
      actions: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Try Again', action: 'retry' }
      ]
    }
  };

  // Storage-related error patterns
  static STORAGE_ERROR_PATTERNS = [
    'insufficient storage',
    'no space left',
    'storage full',
    'disk full',
    'not enough space'
  ];

  // Network-related error patterns
  static NETWORK_ERROR_PATTERNS = [
    'network error',
    'connection failed',
    'timeout',
    'no internet'
  ];

  /**
   * Handle image picker errors with enhanced user feedback
   * @param {Object} error - Error object from image picker operations
   * @param {Function} onRetry - Callback function for retry action
   * @param {Function} onAlternative - Callback function for alternative action (camera/gallery)
   * @returns {Promise<void>}
   */
  static async handleImagePickerError(error, onRetry, onAlternative) {
    try {
      // Handle null/undefined error
      if (!error) {
        error = {
          type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
          message: 'An unknown error occurred'
        };
      }

      // Don't show alert for user cancellation
      if (error.type === IMAGE_PICKER_ERRORS.USER_CANCELLED) {
        return;
      }

      // Analyze error for specific scenarios
      const enhancedError = this._analyzeError(error);
      const errorConfig = this.ERROR_MESSAGES[enhancedError.type] || this.ERROR_MESSAGES[IMAGE_PICKER_ERRORS.UNKNOWN_ERROR];

      // Show appropriate alert with actions
      if (errorConfig.actionable && errorConfig.actions) {
        this._showActionableAlert(
          errorConfig.title,
          enhancedError.message || errorConfig.message,
          errorConfig.actions,
          onRetry,
          onAlternative
        );
      } else {
        // Simple informational alert
        Alert.alert(errorConfig.title, enhancedError.message || errorConfig.message);
      }

    } catch (alertError) {
      console.error('Error showing alert:', alertError);
      // Fallback to simple alert
      Alert.alert(
        'Error',
        'An error occurred while selecting the image. Please try again.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Try Again', onPress: onRetry }
        ]
      );
    }
  }

  /**
   * Handle validation errors with specific guidance
   * @param {Object} validationResult - Result from ImageValidator
   * @param {Function} onRetry - Callback function for retry action
   */
  static handleValidationError(validationResult, onRetry) {
    if (validationResult.isValid) return;

    const errors = validationResult.errors || [];
    const title = 'Image Validation Failed';
    
    let message = 'The selected image doesn\'t meet the requirements:\n\n';
    message += errors.map(error => `• ${error}`).join('\n');
    message += '\n\nPlease select a different image that meets these requirements.';

    // Add specific guidance based on error types
    const hasFormatError = errors.some(error => error.includes('JPG') || error.includes('PNG'));
    const hasSizeError = errors.some(error => error.includes('MB') || error.includes('size'));
    const hasDimensionError = errors.some(error => error.includes('pixels') || error.includes('dimensions'));

    if (hasFormatError) {
      message += '\n\n💡 Tip: Most photos from your camera or gallery are in JPG format and should work fine.';
    }

    if (hasSizeError) {
      message += '\n\n💡 Tip: Try taking a new photo or selecting a smaller image from your gallery.';
    }

    if (hasDimensionError) {
      message += '\n\n💡 Tip: Make sure the image is clear and not too small. Photos from modern phones usually meet the size requirements.';
    }

    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Select Different Image', onPress: onRetry }
      ]
    );
  }

  /**
   * Show loading state with contextual messages
   * @param {string} operation - Type of operation ('selecting', 'processing', 'validating')
   * @returns {string} Contextual loading message
   */
  static getLoadingMessage(operation) {
    const messages = {
      selecting: 'Opening image picker...',
      processing: 'Processing selected image...',
      validating: 'Validating image...',
      camera: 'Opening camera...',
      gallery: 'Opening photo gallery...',
      permissions: 'Checking permissions...'
    };

    return messages[operation] || 'Loading...';
  }

  /**
   * Handle permission-related errors with specific guidance
   * @param {string} permissionType - 'camera' or 'gallery'
   * @param {string} status - Permission status
   * @param {Function} onRetry - Callback for retry action
   */
  static handlePermissionError(permissionType, status, onRetry) {
    const isCamera = permissionType === 'camera';
    const title = `${isCamera ? 'Camera' : 'Photo Library'} Access Required`;
    
    let message;
    let actions = [];

    switch (status) {
      case 'blocked':
        message = `FabStitchAI needs access to your ${isCamera ? 'camera' : 'photo library'} to capture and analyze images for body measurements.\n\nPermission has been permanently denied. Please enable it in your device settings:\n\n`;
        
        if (Platform.OS === 'ios') {
          message += '1. Open Settings app\n2. Find FabStitchAI\n3. Enable Camera and Photos permissions';
        } else {
          message += '1. Open Settings\n2. Go to Apps > FabStitchAI\n3. Go to Permissions\n4. Enable Camera and Storage permissions';
        }

        actions = [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', action: 'settings' }
        ];
        break;

      case 'denied':
        message = `To ${isCamera ? 'take photos' : 'select images'} for body measurement analysis, FabStitchAI needs access to your ${isCamera ? 'camera' : 'photo library'}.\n\nThis helps ensure accurate measurements for your custom clothing.`;
        
        actions = [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Allow Access', action: 'retry' }
        ];
        break;

      case 'unavailable':
        message = `${isCamera ? 'Camera' : 'Photo library'} is not available on this device.`;
        
        if (isCamera) {
          message += '\n\nYou can still select images from your photo gallery.';
          actions = [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Gallery', action: 'gallery' }
          ];
        } else {
          actions = [{ text: 'OK', style: 'cancel' }];
        }
        break;

      default:
        message = `Unable to access ${isCamera ? 'camera' : 'photo library'}. Please try again.`;
        actions = [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Try Again', action: 'retry' }
        ];
    }

    this._showActionableAlert(title, message, actions, onRetry);
  }

  /**
   * Get user-friendly error summary for display
   * @param {Object} error - Error object
   * @returns {string} User-friendly error message
   */
  static getErrorSummary(error) {
    if (!error) return 'Unknown error occurred';

    const enhancedError = this._analyzeError(error);
    const errorConfig = this.ERROR_MESSAGES[enhancedError.type];
    
    if (errorConfig) {
      return enhancedError.message || errorConfig.message.split('\n')[0]; // First line only for summary
    }

    return error.message || 'An unexpected error occurred';
  }

  /**
   * Analyze error to provide enhanced context and suggestions
   * @private
   * @param {Object} error - Original error object
   * @returns {Object} Enhanced error with additional context
   */
  static _analyzeError(error) {
    // Handle null/undefined error
    if (!error) {
      return {
        type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
        message: 'An unknown error occurred'
      };
    }

    const enhancedError = { ...error };

    // Check for storage-related issues
    if (error.message && this._containsPattern(error.message, this.STORAGE_ERROR_PATTERNS)) {
      enhancedError.type = IMAGE_PICKER_ERRORS.UNKNOWN_ERROR;
      enhancedError.message = 'Your device is running low on storage space. Please free up some space and try again.\n\n💡 Tip: Delete unused photos, apps, or files to make room for new images.';
      return enhancedError;
    }

    // Check for network-related issues
    if (error.message && this._containsPattern(error.message, this.NETWORK_ERROR_PATTERNS)) {
      enhancedError.type = IMAGE_PICKER_ERRORS.UNKNOWN_ERROR;
      enhancedError.message = 'Network connection issue detected. Please check your internet connection and try again.';
      return enhancedError;
    }

    // Check for specific platform issues
    if (Platform.OS === 'android' && error.message && error.message.includes('SecurityException')) {
      enhancedError.type = IMAGE_PICKER_ERRORS.PERMISSION_DENIED;
      enhancedError.message = 'Permission denied by Android security policy. Please grant camera and storage permissions in your device settings.';
      return enhancedError;
    }

    return enhancedError;
  }

  /**
   * Check if error message contains any of the specified patterns
   * @private
   * @param {string} message - Error message to check
   * @param {Array<string>} patterns - Patterns to search for
   * @returns {boolean} True if any pattern is found
   */
  static _containsPattern(message, patterns) {
    const lowerMessage = message.toLowerCase();
    return patterns.some(pattern => lowerMessage.includes(pattern));
  }

  /**
   * Show actionable alert with custom actions
   * @private
   * @param {string} title - Alert title
   * @param {string} message - Alert message
   * @param {Array} actions - Action configuration array
   * @param {Function} onRetry - Retry callback
   * @param {Function} onAlternative - Alternative action callback
   */
  static _showActionableAlert(title, message, actions, onRetry, onAlternative) {
    const alertActions = actions.map(action => {
      if (action.style === 'cancel') {
        return { text: action.text, style: 'cancel' };
      }

      return {
        text: action.text,
        onPress: () => {
          switch (action.action) {
            case 'retry':
              if (onRetry) onRetry();
              break;
            case 'camera':
              if (onAlternative) onAlternative('camera');
              break;
            case 'gallery':
              if (onAlternative) onAlternative('gallery');
              break;
            case 'settings':
              // This will be handled by PermissionHandler
              break;
            default:
              console.warn('Unknown action:', action.action);
          }
        }
      };
    });

    Alert.alert(title, message, alertActions);
  }
}

export default ErrorHandler;