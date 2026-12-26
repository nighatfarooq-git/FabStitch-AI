/**
 * SimpleImagePicker - A bulletproof wrapper for react-native-image-picker
 * Handles all edge cases with minimal complexity
 */

import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Alert } from 'react-native';

class SimpleImagePicker {
  /**
   * Open camera with bulletproof error handling
   */
  static openCamera() {
    return new Promise((resolve, reject) => {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
      };

      try {
        launchCamera(options, (response) => {
          // Handle any response safely
          this._handleResponse(response, resolve, reject);
        });
      } catch (error) {
        reject(this._createSafeError('Failed to open camera', error));
      }
    });
  }

  /**
   * Open gallery with bulletproof error handling
   */
  static openGallery() {
    return new Promise((resolve, reject) => {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
      };

      try {
        launchImageLibrary(options, (response) => {
          // Handle any response safely
          this._handleResponse(response, resolve, reject);
        });
      } catch (error) {
        reject(this._createSafeError('Failed to open gallery', error));
      }
    });
  }

  /**
   * Show selection dialog
   */
  static selectImage() {
    return new Promise((resolve, reject) => {
      Alert.alert(
        'Select Image',
        'Choose an option',
        [
          {
            text: 'Camera',
            onPress: () => {
              this.openCamera()
                .then(resolve)
                .catch(reject);
            }
          },
          {
            text: 'Gallery',
            onPress: () => {
              this.openGallery()
                .then(resolve)
                .catch(reject);
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              reject(this._createSafeError('User cancelled', null, 'USER_CANCELLED'));
            }
          }
        ]
      );
    });
  }

  /**
   * Handle response from image picker - bulletproof
   */
  static _handleResponse(response, resolve, reject) {
    try {
      // Handle null/undefined response
      if (!response) {
        reject(this._createSafeError('No response from image picker'));
        return;
      }

      // Handle user cancellation - check all possible properties
      if (response.didCancel || response.cancelled || response.cancel) {
        reject(this._createSafeError('User cancelled', null, 'USER_CANCELLED'));
        return;
      }

      // Handle error message in response
      if (response.errorMessage || response.error) {
        const errorMsg = response.errorMessage || response.error || 'Unknown error';
        reject(this._createSafeError(errorMsg));
        return;
      }

      // Extract image data - handle different formats
      let imageUri = null;
      let imageData = null;

      // Try assets array first (newer format)
      if (response.assets && Array.isArray(response.assets) && response.assets.length > 0) {
        imageData = response.assets[0];
        imageUri = imageData.uri;
      }
      // Try direct uri (older format)
      else if (response.uri) {
        imageUri = response.uri;
        imageData = response;
      }

      // Validate we got an image
      if (!imageUri) {
        reject(this._createSafeError('No image selected'));
        return;
      }

      // Create normalized response
      const normalizedData = {
        uri: imageUri,
        width: imageData.width || 0,
        height: imageData.height || 0,
        fileSize: imageData.fileSize || 0,
        type: imageData.type || 'image/jpeg',
        fileName: imageData.fileName || `image_${Date.now()}.jpg`,
      };

      resolve(normalizedData);

    } catch (error) {
      // Catch any unexpected errors in processing
      reject(this._createSafeError('Failed to process image', error));
    }
  }

  /**
   * Create a safe error object
   */
  static _createSafeError(message, originalError = null, type = 'UNKNOWN_ERROR') {
    return {
      type: type,
      message: message || 'An error occurred',
      originalError: originalError
    };
  }

  /**
   * Handle error with user feedback
   */
  static handleError(error, onRetry = null) {
    // Ensure error is safe
    const safeError = error || this._createSafeError('Unknown error');
    
    // Don't show alert for user cancellation
    if (safeError.type === 'USER_CANCELLED') {
      return;
    }

    // Show error alert with retry option
    const buttons = [{ text: 'OK' }];
    
    if (onRetry) {
      buttons.unshift({
        text: 'Try Again',
        onPress: onRetry
      });
    }

    Alert.alert(
      'Image Selection Error',
      safeError.message,
      buttons
    );
  }
}

export default SimpleImagePicker;