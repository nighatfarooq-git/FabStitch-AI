/**
 * ImagePickerService - Handles image selection from camera and gallery
 * Provides unified interface for image picker operations with proper error handling
 */

import { launchImageLibrary, launchCamera, MediaType } from 'react-native-image-picker';
import { Alert, Platform } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { IMAGE_PICKER_ERRORS } from '../constants/ImagePickerConstants';
import ErrorHandler from '../utils/ErrorHandler';
import RetryHandler from '../utils/RetryHandler';

// Default image picker options
const DEFAULT_OPTIONS = {
  mediaType: 'photo',
  includeBase64: false,
  maxHeight: 2000,
  maxWidth: 2000,
  quality: 0.8,
  allowsEditing: false,
  storageOptions: {
    skipBackup: true,
    path: 'images'
  }
};

class ImagePickerService {
  /**
   * Show action sheet with camera/gallery options and handle image selection
   * @param {Object} options - Image picker options
   * @param {boolean} enableRetry - Whether to enable automatic retry on failure
   * @returns {Promise<Object>} Selected image data or error
   */
  static async selectImage(options = {}, enableRetry = false) {
    const operation = async () => {
      try {
        const pickerOptions = { ...DEFAULT_OPTIONS, ...options };
        
        return new Promise((resolve, reject) => {
          Alert.alert(
            'Select Image',
            'Choose an option to select an image',
            [
              {
                text: 'Camera',
                onPress: async () => {
                  try {
                    const result = await this.openCamera(pickerOptions);
                    resolve(result);
                  } catch (error) {
                    reject(error);
                  }
                }
              },
              {
                text: 'Gallery',
                onPress: async () => {
                  try {
                    const result = await this.openGallery(pickerOptions);
                    resolve(result);
                  } catch (error) {
                    reject(error);
                  }
                }
              },
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => {
                  reject({
                    type: IMAGE_PICKER_ERRORS.USER_CANCELLED,
                    message: 'User cancelled image selection'
                  });
                }
              }
            ]
          );
        });
      } catch (error) {
        console.error('ImagePickerService.selectImage error:', error);
        throw {
          type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
          message: 'Failed to show image selection options',
          originalError: error
        };
      }
    };

    if (enableRetry) {
      return RetryHandler.executeWithRetry(operation, 'imageSelection');
    } else {
      return operation();
    }
  }

  /**
   * Open device camera to take a new photo
   * @param {Object} options - Camera options
   * @param {boolean} enableRetry - Whether to enable automatic retry on failure
   * @returns {Promise<Object>} Camera image data or error
   */
  static async openCamera(options = {}, enableRetry = false) {
    const operation = async () => {
      try {
        // Check camera permission first
        const hasPermission = await this._checkCameraPermission();
        if (!hasPermission) {
          throw {
            type: IMAGE_PICKER_ERRORS.PERMISSION_DENIED,
            message: 'Camera permission is required to take photos'
          };
        }

        // Check if camera is available (device-specific checks)
        const cameraAvailable = await this._checkCameraAvailability();
        if (!cameraAvailable.available) {
          throw {
            type: IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE,
            message: cameraAvailable.reason || 'Camera is currently unavailable'
          };
        }

        const pickerOptions = { ...DEFAULT_OPTIONS, ...options };

        return new Promise((resolve, reject) => {
          launchCamera(pickerOptions, (response) => {
            try {
              // Add safety check for response
              if (!response) {
                reject({
                  type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
                  message: 'No response received from camera'
                });
                return;
              }

              const result = this._processImagePickerResponse(response, 'camera');
              if (result && result.success) {
                resolve(result.data);
              } else if (result && result.error) {
                reject(result.error);
              } else {
                reject({
                  type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
                  message: 'Invalid response from camera'
                });
              }
            } catch (error) {
              console.error('Camera response processing error:', error);
              reject({
                type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
                message: 'Failed to process camera response',
                originalError: error
              });
            }
          });
        });
      } catch (error) {
        console.error('ImagePickerService.openCamera error:', error);
        if (error.type) {
          throw error; // Re-throw known errors
        }
        throw {
          type: IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE,
          message: 'Failed to open camera',
          originalError: error
        };
      }
    };

    if (enableRetry) {
      return RetryHandler.executeWithRetry(operation, 'imageSelection');
    } else {
      return operation();
    }
  }

  /**
   * Open photo gallery to select an existing image
   * @param {Object} options - Gallery options
   * @param {boolean} enableRetry - Whether to enable automatic retry on failure
   * @returns {Promise<Object>} Gallery image data or error
   */
  static async openGallery(options = {}, enableRetry = false) {
    const operation = async () => {
      try {
        // Check photo library permission first
        const hasPermission = await this._checkPhotoLibraryPermission();
        if (!hasPermission) {
          throw {
            type: IMAGE_PICKER_ERRORS.PERMISSION_DENIED,
            message: 'Photo library permission is required to select images'
          };
        }

        // Check storage availability
        const storageAvailable = await this._checkStorageAvailability();
        if (!storageAvailable.available) {
          throw {
            type: IMAGE_PICKER_ERRORS.GALLERY_UNAVAILABLE,
            message: storageAvailable.reason || 'Gallery is currently unavailable'
          };
        }

        const pickerOptions = { ...DEFAULT_OPTIONS, ...options };

        return new Promise((resolve, reject) => {
          launchImageLibrary(pickerOptions, (response) => {
            try {
              // Add safety check for response
              if (!response) {
                reject({
                  type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
                  message: 'No response received from gallery'
                });
                return;
              }

              const result = this._processImagePickerResponse(response, 'gallery');
              if (result && result.success) {
                resolve(result.data);
              } else if (result && result.error) {
                reject(result.error);
              } else {
                reject({
                  type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
                  message: 'Invalid response from gallery'
                });
              }
            } catch (error) {
              console.error('Gallery response processing error:', error);
              reject({
                type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
                message: 'Failed to process gallery response',
                originalError: error
              });
            }
          });
        });
      } catch (error) {
        console.error('ImagePickerService.openGallery error:', error);
        if (error.type) {
          throw error; // Re-throw known errors
        }
        throw {
          type: IMAGE_PICKER_ERRORS.GALLERY_UNAVAILABLE,
          message: 'Failed to open photo gallery',
          originalError: error
        };
      }
    };

    if (enableRetry) {
      return RetryHandler.executeWithRetry(operation, 'imageSelection');
    } else {
      return operation();
    }
  }

  /**
   * Check current permission status for camera and photo library
   * @returns {Promise<Object>} Permission status object
   */
  static async checkPermissions() {
    try {
      const cameraPermission = await this._checkCameraPermission();
      const photoLibraryPermission = await this._checkPhotoLibraryPermission();

      return {
        camera: cameraPermission,
        photoLibrary: photoLibraryPermission
      };
    } catch (error) {
      console.error('ImagePickerService.checkPermissions error:', error);
      return {
        camera: false,
        photoLibrary: false
      };
    }
  }

  /**
   * Request necessary permissions for image picker operations
   * @returns {Promise<Object>} Permission request results
   */
  static async requestPermissions() {
    try {
      const cameraResult = await this._requestCameraPermission();
      const photoLibraryResult = await this._requestPhotoLibraryPermission();

      return {
        camera: cameraResult,
        photoLibrary: photoLibraryResult,
        allGranted: cameraResult && photoLibraryResult
      };
    } catch (error) {
      console.error('ImagePickerService.requestPermissions error:', error);
      return {
        camera: false,
        photoLibrary: false,
        allGranted: false
      };
    }
  }

  /**
   * Process image picker response and normalize data
   * @private
   * @param {Object} response - Raw image picker response
   * @param {string} source - Source of image ('camera' or 'gallery')
   * @returns {Object} Processed response with success/error status
   */
  static _processImagePickerResponse(response, source) {
    try {
      // Handle null or undefined response
      if (!response) {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
            message: 'No response received from image picker'
          }
        };
      }

      // Handle user cancellation - check for both didCancel and cancelled properties
      if (response.didCancel === true || response.cancelled === true) {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.USER_CANCELLED,
            message: 'User cancelled image selection'
          }
        };
      }

      // Handle errors
      if (response.errorMessage) {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
            message: response.errorMessage
          }
        };
      }

      // Handle invalid response - check for both assets and uri properties
      if (!response.assets && !response.uri) {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
            message: 'No image data received from picker'
          }
        };
      }

      let asset;
      
      // Handle different response formats
      if (response.assets && response.assets.length > 0) {
        asset = response.assets[0];
      } else if (response.uri) {
        // Some versions return uri directly
        asset = response;
      } else {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
            message: 'No valid image data found in response'
          }
        };
      }

      // Validate required fields
      if (!asset || !asset.uri) {
        return {
          success: false,
          error: {
            type: IMAGE_PICKER_ERRORS.INVALID_RESPONSE,
            message: 'Invalid image URI received'
          }
        };
      }

      // Create normalized image data
      const imageData = {
        uri: asset.uri,
        width: asset.width || 0,
        height: asset.height || 0,
        fileSize: asset.fileSize || 0,
        type: asset.type || 'image/jpeg',
        fileName: asset.fileName || `image_${Date.now()}.jpg`,
        timestamp: Date.now(),
        source: source
      };

      return {
        success: true,
        data: imageData
      };
    } catch (error) {
      console.error('_processImagePickerResponse error:', error);
      return {
        success: false,
        error: {
          type: IMAGE_PICKER_ERRORS.UNKNOWN_ERROR,
          message: 'Failed to process image picker response',
          originalError: error
        }
      };
    }
  }

  /**
   * Check camera permission status
   * @private
   * @returns {Promise<boolean>} True if camera permission is granted
   */
  static async _checkCameraPermission() {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.CAMERA 
        : PERMISSIONS.ANDROID.CAMERA;

      const result = await check(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('_checkCameraPermission error:', error);
      return false;
    }
  }

  /**
   * Check photo library permission status
   * @private
   * @returns {Promise<boolean>} True if photo library permission is granted
   */
  static async _checkPhotoLibraryPermission() {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.PHOTO_LIBRARY 
        : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;

      const result = await check(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('_checkPhotoLibraryPermission error:', error);
      return false;
    }
  }

  /**
   * Request camera permission
   * @private
   * @returns {Promise<boolean>} True if camera permission is granted
   */
  static async _requestCameraPermission() {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.CAMERA 
        : PERMISSIONS.ANDROID.CAMERA;

      const result = await request(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('_requestCameraPermission error:', error);
      return false;
    }
  }

  /**
   * Request photo library permission
   * @private
   * @returns {Promise<boolean>} True if photo library permission is granted
   */
  static async _requestPhotoLibraryPermission() {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.PHOTO_LIBRARY 
        : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;

      const result = await request(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('_requestPhotoLibraryPermission error:', error);
      return false;
    }
  }

  /**
   * Get optimized options for image compression
   * @param {Object} customOptions - Custom options to merge
   * @returns {Object} Optimized image picker options
   */
  static getOptimizedOptions(customOptions = {}) {
    const optimizedOptions = {
      ...DEFAULT_OPTIONS,
      quality: 0.7, // Slightly lower quality for better performance
      maxHeight: 1500, // Reduced max dimensions
      maxWidth: 1500,
      ...customOptions
    };

    return optimizedOptions;
  }

  /**
   * Get high quality options for best image quality
   * @param {Object} customOptions - Custom options to merge
   * @returns {Object} High quality image picker options
   */
  static getHighQualityOptions(customOptions = {}) {
    const highQualityOptions = {
      ...DEFAULT_OPTIONS,
      quality: 1.0, // Maximum quality
      maxHeight: 3000, // Higher max dimensions
      maxWidth: 3000,
      ...customOptions
    };

    return highQualityOptions;
  }

  /**
   * Check camera availability on the device
   * @private
   * @returns {Promise<Object>} Availability status and reason
   */
  static async _checkCameraAvailability() {
    try {
      // Basic availability check - this is a simplified implementation
      // In a real app, you might want to use native modules for more detailed checks
      
      // Check if we're on a device that supports camera
      if (Platform.OS === 'web') {
        return {
          available: false,
          reason: 'Camera not available on web platform'
        };
      }

      // For now, assume camera is available if permission can be checked
      // This could be enhanced with native modules to check actual hardware status
      return {
        available: true,
        reason: null
      };
      
    } catch (error) {
      console.error('Error checking camera availability:', error);
      return {
        available: false,
        reason: 'Unable to determine camera availability'
      };
    }
  }

  /**
   * Check storage availability for gallery operations
   * @private
   * @returns {Promise<Object>} Availability status and reason
   */
  static async _checkStorageAvailability() {
    try {
      // Basic storage availability check
      // In a real app, you might want to check actual storage space
      
      if (Platform.OS === 'web') {
        return {
          available: false,
          reason: 'Gallery not available on web platform'
        };
      }

      // For now, assume storage is available
      // This could be enhanced to check actual storage space
      return {
        available: true,
        reason: null
      };
      
    } catch (error) {
      console.error('Error checking storage availability:', error);
      return {
        available: false,
        reason: 'Unable to determine storage availability'
      };
    }
  }

  /**
   * Create enhanced image picker with retry and error handling
   * @param {Object} options - Image picker options
   * @returns {Object} Enhanced image picker instance
   */
  static createEnhancedPicker(options = {}) {
    const config = {
      enableRetry: true,
      maxRetries: 3,
      showDetailedErrors: true,
      ...options
    };

    return {
      selectImage: (pickerOptions = {}) => 
        this.selectImage(pickerOptions, config.enableRetry),
      
      openCamera: (pickerOptions = {}) => 
        this.openCamera(pickerOptions, config.enableRetry),
      
      openGallery: (pickerOptions = {}) => 
        this.openGallery(pickerOptions, config.enableRetry),
      
      handleError: (error, onRetry, onAlternative) => 
        ErrorHandler.handleImagePickerError(error, onRetry, onAlternative),
      
      getErrorSummary: (error) => 
        ErrorHandler.getErrorSummary(error)
    };
  }
}

export default ImagePickerService;
export { IMAGE_PICKER_ERRORS };