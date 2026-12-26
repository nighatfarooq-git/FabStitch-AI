/**
 * Ultra Simple Image Picker - No dependencies, no complex error handling
 */
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Alert, Platform, Linking } from 'react-native';

const UltraSimpleImagePicker = {
  openCamera: () => {
    return new Promise((resolve, reject) => {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: false,
        maxHeight: 2000,
        maxWidth: 2000,
      };

      launchCamera(options, (response) => {
        if (response.didCancel) {
          reject('cancelled');
        } else if (response.errorMessage) {
          // Handle permission errors
          if (response.errorMessage.toLowerCase().includes('permission')) {
            UltraSimpleImagePicker.handlePermissionError('camera');
            reject('permission_denied');
          } else {
            reject(response.errorMessage);
          }
        } else if (response.assets && response.assets[0]) {
          resolve(response.assets[0]);
        } else {
          reject('No image');
        }
      });
    });
  },

  openGallery: () => {
    return new Promise((resolve, reject) => {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: false,
        maxHeight: 2000,
        maxWidth: 2000,
      };

      launchImageLibrary(options, (response) => {
        if (response.didCancel) {
          reject('cancelled');
        } else if (response.errorMessage) {
          // Handle permission errors
          if (response.errorMessage.toLowerCase().includes('permission')) {
            UltraSimpleImagePicker.handlePermissionError('gallery');
            reject('permission_denied');
          } else {
            reject(response.errorMessage);
          }
        } else if (response.assets && response.assets[0]) {
          resolve(response.assets[0]);
        } else {
          reject('No image');
        }
      });
    });
  },

  handlePermissionError: (type) => {
    const isCamera = type === 'camera';
    const title = `${isCamera ? 'Camera' : 'Photo Library'} Permission Required`;
    const message = `To ${isCamera ? 'take photos' : 'select images'}, FabStitchAI needs access to your ${isCamera ? 'camera' : 'photo library'}.\n\nPlease grant permission in your device settings.`;

    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () => {
            if (Platform.OS === 'ios') {
              Linking.openURL('app-settings:');
            } else {
              Linking.openSettings();
            }
          }
        }
      ]
    );
  },

  showPicker: () => {
    return new Promise((resolve, reject) => {
      Alert.alert(
        'Select Image',
        'Choose source',
        [
          {
            text: 'Camera',
            onPress: () => {
              UltraSimpleImagePicker.openCamera().then(resolve).catch(reject);
            }
          },
          {
            text: 'Gallery',
            onPress: () => {
              UltraSimpleImagePicker.openGallery().then(resolve).catch(reject);
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject('cancelled')
          }
        ]
      );
    });
  }
};

export default UltraSimpleImagePicker;