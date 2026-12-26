/**
 * Debug Image Picker - Logs everything to help identify the issue
 */
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';

const DebugImagePicker = {
  openCamera: () => {
    console.log('DebugImagePicker: Starting camera...');
    
    return new Promise((resolve, reject) => {
      const options = { mediaType: 'photo' };
      console.log('DebugImagePicker: Camera options:', options);
      
      launchCamera(options, (response) => {
        console.log('DebugImagePicker: Camera response received:', response);
        console.log('DebugImagePicker: Response type:', typeof response);
        console.log('DebugImagePicker: Response keys:', response ? Object.keys(response) : 'null');
        
        if (!response) {
          console.log('DebugImagePicker: Response is null/undefined');
          reject('No response');
          return;
        }
        
        if (response.didCancel) {
          console.log('DebugImagePicker: User cancelled');
          reject('cancelled');
          return;
        }
        
        if (response.errorMessage) {
          console.log('DebugImagePicker: Error message:', response.errorMessage);
          reject(response.errorMessage);
          return;
        }
        
        console.log('DebugImagePicker: Checking assets...');
        console.log('DebugImagePicker: Assets:', response.assets);
        
        if (response.assets && response.assets.length > 0) {
          console.log('DebugImagePicker: Found asset:', response.assets[0]);
          resolve(response.assets[0]);
        } else {
          console.log('DebugImagePicker: No assets found');
          reject('No image');
        }
      });
    });
  },

  openGallery: () => {
    console.log('DebugImagePicker: Starting gallery...');
    
    return new Promise((resolve, reject) => {
      const options = { mediaType: 'photo' };
      console.log('DebugImagePicker: Gallery options:', options);
      
      launchImageLibrary(options, (response) => {
        console.log('DebugImagePicker: Gallery response received:', response);
        console.log('DebugImagePicker: Response type:', typeof response);
        console.log('DebugImagePicker: Response keys:', response ? Object.keys(response) : 'null');
        
        if (!response) {
          console.log('DebugImagePicker: Response is null/undefined');
          reject('No response');
          return;
        }
        
        if (response.didCancel) {
          console.log('DebugImagePicker: User cancelled');
          reject('cancelled');
          return;
        }
        
        if (response.errorMessage) {
          console.log('DebugImagePicker: Error message:', response.errorMessage);
          reject(response.errorMessage);
          return;
        }
        
        console.log('DebugImagePicker: Checking assets...');
        console.log('DebugImagePicker: Assets:', response.assets);
        
        if (response.assets && response.assets.length > 0) {
          console.log('DebugImagePicker: Found asset:', response.assets[0]);
          resolve(response.assets[0]);
        } else {
          console.log('DebugImagePicker: No assets found');
          reject('No image');
        }
      });
    });
  }
};

export default DebugImagePicker;