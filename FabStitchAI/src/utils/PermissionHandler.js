/**
 * PermissionHandler Utility Class
 * Handles camera and photo library permissions for the FabStitchAI app
 * Provides methods for checking, requesting, and handling permission states
 */

import { Platform, Alert, Linking } from 'react-native';
import { 
  PERMISSIONS, 
  RESULTS, 
  check, 
  request, 
  openSettings 
} from 'react-native-permissions';

class PermissionHandler {
  // Permission constants for different platforms
  static CAMERA_PERMISSION = Platform.select({
    ios: PERMISSIONS.IOS.CAMERA,
    android: PERMISSIONS.ANDROID.CAMERA,
  });

  static PHOTO_LIBRARY_PERMISSION = Platform.select({
    ios: PERMISSIONS.IOS.PHOTO_LIBRARY,
    android: PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,
  });

  /**
   * Check camera permission status
   * @returns {Promise<string>} - Permission status: 'granted', 'denied', 'blocked', 'unavailable'
   */
  static async checkCameraPermission() {
    try {
      if (!this.CAMERA_PERMISSION) {
        return 'unavailable';
      }

      const result = await check(this.CAMERA_PERMISSION);
      return this._mapPermissionResult(result);
    } catch (error) {
      console.error('Error checking camera permission:', error);
      return 'unavailable';
    }
  }

  /**
   * Check photo library permission status
   * @returns {Promise<string>} - Permission status: 'granted', 'denied', 'blocked', 'unavailable'
   */
  static async checkPhotoLibraryPermission() {
    try {
      if (!this.PHOTO_LIBRARY_PERMISSION) {
        return 'unavailable';
      }

      const result = await check(this.PHOTO_LIBRARY_PERMISSION);
      return this._mapPermissionResult(result);
    } catch (error) {
      console.error('Error checking photo library permission:', error);
      return 'unavailable';
    }
  }

  /**
   * Request camera permission with user-friendly messaging
   * @returns {Promise<string>} - Permission status after request
   */
  static async requestCameraPermission() {
    try {
      if (!this.CAMERA_PERMISSION) {
        return 'unavailable';
      }

      const result = await request(this.CAMERA_PERMISSION);
      return this._mapPermissionResult(result);
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      return 'denied';
    }
  }

  /**
   * Request photo library permission with user-friendly messaging
   * @returns {Promise<string>} - Permission status after request
   */
  static async requestPhotoLibraryPermission() {
    try {
      if (!this.PHOTO_LIBRARY_PERMISSION) {
        return 'unavailable';
      }

      const result = await request(this.PHOTO_LIBRARY_PERMISSION);
      return this._mapPermissionResult(result);
    } catch (error) {
      console.error('Error requesting photo library permission:', error);
      return 'denied';
    }
  }

  /**
   * Show permission denied alert with actionable guidance
   * @param {string} permissionType - 'camera' or 'gallery'
   * @param {string} status - Current permission status
   * @param {Function} onRetry - Callback for retry action
   */
  static showPermissionDeniedAlert(permissionType, status, onRetry = null) {
    const isCamera = permissionType === 'camera';
    const title = `${isCamera ? 'Camera' : 'Photo Library'} Access Required`;
    
    let message;
    let buttons = [];

    if (status === 'blocked') {
      message = `FabStitchAI needs access to your ${isCamera ? 'camera' : 'photo library'} to capture and analyze images for body measurements.\n\n🔒 Permission has been permanently denied. To enable it:\n\n`;
      
      if (Platform.OS === 'ios') {
        message += '1. Open Settings app\n2. Scroll down and tap "FabStitchAI"\n3. Tap "Camera" and "Photos"\n4. Select "Allow" for both permissions';
      } else {
        message += '1. Open Settings\n2. Go to "Apps" or "Application Manager"\n3. Find and tap "FabStitchAI"\n4. Tap "Permissions"\n5. Enable "Camera" and "Storage" permissions';
      }
      
      buttons = [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Open Settings',
          onPress: () => {
            openSettings().catch(() => {
              // Fallback to system settings if openSettings fails
              Linking.openSettings();
            });
          },
        },
      ];
    } else {
      message = `📸 To ${isCamera ? 'take photos' : 'select images'} for body measurement analysis, FabStitchAI needs access to your ${isCamera ? 'camera' : 'photo library'}.\n\n✨ This helps ensure accurate measurements for your custom clothing by allowing you to:\n\n`;
      
      if (isCamera) {
        message += '• Take clear, well-lit photos for analysis\n• Capture multiple angles if needed\n• Ensure consistent image quality';
      } else {
        message += '• Choose from your existing photos\n• Select the best images for measurement\n• Use photos taken in good lighting';
      }
      
      message += '\n\n🔒 Your privacy is protected - images are processed locally and never shared without your consent.';
      
      buttons = [
        {
          text: 'Not Now',
          style: 'cancel',
        },
        {
          text: 'Allow Access',
          onPress: async () => {
            try {
              let result;
              if (isCamera) {
                result = await this.requestCameraPermission();
              } else {
                result = await this.requestPhotoLibraryPermission();
              }
              
              // If permission granted and retry callback provided, call it
              if (result === 'granted' && onRetry) {
                setTimeout(() => onRetry(), 500); // Small delay to ensure permission is processed
              }
            } catch (error) {
              console.error('Error requesting permission:', error);
            }
          },
        },
      ];
    }

    Alert.alert(title, message, buttons);
  }

  /**
   * Show enhanced permission request dialog with context
   * @param {string} permissionType - 'camera' or 'gallery'
   * @param {string} context - Context for why permission is needed
   * @param {Function} onGranted - Callback when permission is granted
   * @param {Function} onDenied - Callback when permission is denied
   */
  static async showEnhancedPermissionRequest(permissionType, context = 'measurement', onGranted = null, onDenied = null) {
    const isCamera = permissionType === 'camera';
    const title = `${isCamera ? 'Camera' : 'Photo Library'} Permission`;
    
    const contextMessages = {
      measurement: 'for accurate body measurements',
      profile: 'for your profile photo',
      general: 'for image selection'
    };
    
    const contextMessage = contextMessages[context] || contextMessages.general;
    
    const message = `🎯 FabStitchAI would like to access your ${isCamera ? 'camera' : 'photo library'} ${contextMessage}.\n\n${isCamera ? '📷' : '🖼️'} This allows you to:\n• ${isCamera ? 'Take new photos directly in the app' : 'Select existing photos from your gallery'}\n• Get the best image quality for analysis\n• Have full control over your image selection\n\n🔐 Your privacy matters: All image processing happens on your device.`;

    return new Promise((resolve) => {
      Alert.alert(
        title,
        message,
        [
          {
            text: 'Not Now',
            style: 'cancel',
            onPress: () => {
              if (onDenied) onDenied();
              resolve(false);
            }
          },
          {
            text: 'Allow',
            onPress: async () => {
              try {
                const result = isCamera 
                  ? await this.requestCameraPermission()
                  : await this.requestPhotoLibraryPermission();
                
                const granted = result === 'granted';
                
                if (granted && onGranted) {
                  onGranted();
                } else if (!granted && onDenied) {
                  onDenied();
                }
                
                resolve(granted);
              } catch (error) {
                console.error('Permission request error:', error);
                if (onDenied) onDenied();
                resolve(false);
              }
            }
          }
        ]
      );
    });
  }

  /**
   * Check if both camera and photo library permissions are granted
   * @returns {Promise<object>} - Object with camera and photoLibrary permission status
   */
  static async checkAllPermissions() {
    const [cameraStatus, photoLibraryStatus] = await Promise.all([
      this.checkCameraPermission(),
      this.checkPhotoLibraryPermission(),
    ]);

    return {
      camera: cameraStatus,
      photoLibrary: photoLibraryStatus,
      allGranted: cameraStatus === 'granted' && photoLibraryStatus === 'granted',
    };
  }

  /**
   * Request all necessary permissions
   * @returns {Promise<object>} - Object with permission status after requests
   */
  static async requestAllPermissions() {
    const [cameraStatus, photoLibraryStatus] = await Promise.all([
      this.requestCameraPermission(),
      this.requestPhotoLibraryPermission(),
    ]);

    return {
      camera: cameraStatus,
      photoLibrary: photoLibraryStatus,
      allGranted: cameraStatus === 'granted' && photoLibraryStatus === 'granted',
    };
  }

  /**
   * Check if permission is sufficient for image selection
   * @param {string} source - 'camera' or 'gallery'
   * @returns {Promise<boolean>} - True if permission allows the operation
   */
  static async canAccessImageSource(source) {
    if (source === 'camera') {
      const status = await this.checkCameraPermission();
      return status === 'granted';
    } else if (source === 'gallery') {
      const status = await this.checkPhotoLibraryPermission();
      return status === 'granted';
    }
    return false;
  }

  /**
   * Handle permission request for specific image source
   * @param {string} source - 'camera' or 'gallery'
   * @returns {Promise<boolean>} - True if permission was granted
   */
  static async handlePermissionRequest(source) {
    const isCamera = source === 'camera';
    
    // Check current status
    const currentStatus = isCamera 
      ? await this.checkCameraPermission()
      : await this.checkPhotoLibraryPermission();

    // If already granted, return true
    if (currentStatus === 'granted') {
      return true;
    }

    // If blocked, show settings alert
    if (currentStatus === 'blocked') {
      this.showPermissionDeniedAlert(source, currentStatus);
      return false;
    }

    // If denied or not determined, request permission
    const newStatus = isCamera
      ? await this.requestCameraPermission()
      : await this.requestPhotoLibraryPermission();

    // If still not granted after request, show appropriate alert
    if (newStatus !== 'granted') {
      this.showPermissionDeniedAlert(source, newStatus);
      return false;
    }

    return true;
  }

  /**
   * Map react-native-permissions result to simplified status
   * @private
   * @param {string} result - Result from react-native-permissions
   * @returns {string} - Simplified status
   */
  static _mapPermissionResult(result) {
    switch (result) {
      case RESULTS.GRANTED:
        return 'granted';
      case RESULTS.DENIED:
        return 'denied';
      case RESULTS.BLOCKED:
        return 'blocked';
      case RESULTS.UNAVAILABLE:
      default:
        return 'unavailable';
    }
  }
}

export default PermissionHandler;