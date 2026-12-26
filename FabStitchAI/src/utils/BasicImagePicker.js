/**
 * BasicImagePicker - Minimal implementation
 */
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Alert } from 'react-native';

const BasicImagePicker = {
  openCamera: () => {
    return new Promise((resolve, reject) => {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
      };

      launchCamera(options, (response) => {
        if (response.didCancel) {
          reject('cancelled');
          return;
        }
        
        if (response.errorMessage) {
          reject(response.errorMessage);
          return;
        }
        
        if (response.assets && response.assets[0]) {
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
      };

      launchImageLibrary(options, (response) => {
        if (response.didCancel) {
          reject('cancelled');
          return;
        }
        
        if (response.errorMessage) {
          reject(response.errorMessage);
          return;
        }
        
        if (response.assets && response.assets[0]) {
          resolve(response.assets[0]);
        } else {
          reject('No image');
        }
      });
    });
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
              BasicImagePicker.openCamera().then(resolve).catch(reject);
            }
          },
          {
            text: 'Gallery',
            onPress: () => {
              BasicImagePicker.openGallery().then(resolve).catch(reject);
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

export default BasicImagePicker;