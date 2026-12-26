/**
 * Example usage of ImagePickerService
 * This file demonstrates how to use the ImagePickerService in your components
 */

import ImagePickerService, { IMAGE_PICKER_ERRORS } from './ImagePickerService';

// Example 1: Basic image selection with action sheet
export const basicImageSelection = async () => {
  try {
    const imageData = await ImagePickerService.selectImage();
    console.log('Selected image:', imageData);
    
    // imageData will contain:
    // {
    //   uri: 'file://path/to/image.jpg',
    //   width: 1200,
    //   height: 1600,
    //   fileSize: 800000,
    //   type: 'image/jpeg',
    //   fileName: 'image.jpg',
    //   timestamp: 1699123456789,
    //   source: 'camera' | 'gallery'
    // }
    
    return imageData;
  } catch (error) {
    if (error.type === IMAGE_PICKER_ERRORS.USER_CANCELLED) {
      console.log('User cancelled image selection');
    } else if (error.type === IMAGE_PICKER_ERRORS.PERMISSION_DENIED) {
      console.log('Permission denied:', error.message);
    } else {
      console.error('Image selection failed:', error);
    }
  }
};

// Example 2: Direct camera usage
export const takePhotoWithCamera = async () => {
  try {
    const imageData = await ImagePickerService.openCamera();
    console.log('Photo taken:', imageData);
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Example 3: Direct gallery usage
export const selectFromGallery = async () => {
  try {
    const imageData = await ImagePickerService.openGallery();
    console.log('Image selected from gallery:', imageData);
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Example 4: Using optimized options for better performance
export const selectImageOptimized = async () => {
  try {
    const optimizedOptions = ImagePickerService.getOptimizedOptions({
      quality: 0.6, // Lower quality for faster processing
      maxHeight: 1000,
      maxWidth: 1000
    });
    
    const imageData = await ImagePickerService.selectImage(optimizedOptions);
    console.log('Optimized image selected:', imageData);
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Example 5: Using high quality options for best results
export const selectHighQualityImage = async () => {
  try {
    const highQualityOptions = ImagePickerService.getHighQualityOptions();
    
    const imageData = await ImagePickerService.selectImage(highQualityOptions);
    console.log('High quality image selected:', imageData);
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Example 6: Check permissions before image selection
export const selectImageWithPermissionCheck = async () => {
  try {
    // Check current permissions
    const permissions = await ImagePickerService.checkPermissions();
    console.log('Current permissions:', permissions);
    
    if (!permissions.camera || !permissions.photoLibrary) {
      // Request permissions if not granted
      const requestResult = await ImagePickerService.requestPermissions();
      console.log('Permission request result:', requestResult);
      
      if (!requestResult.allGranted) {
        throw new Error('Required permissions not granted');
      }
    }
    
    // Proceed with image selection
    const imageData = await ImagePickerService.selectImage();
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Example 7: Custom options for specific use case
export const selectImageForMeasurement = async () => {
  try {
    const measurementOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxHeight: 2000,
      maxWidth: 2000,
      allowsEditing: false, // Don't allow editing for measurement accuracy
      includeBase64: false, // Don't include base64 for performance
      storageOptions: {
        skipBackup: true,
        path: 'measurements'
      }
    };
    
    const imageData = await ImagePickerService.selectImage(measurementOptions);
    console.log('Measurement image selected:', imageData);
    return imageData;
  } catch (error) {
    handleImagePickerError(error);
  }
};

// Helper function to handle different types of errors
const handleImagePickerError = (error) => {
  switch (error.type) {
    case IMAGE_PICKER_ERRORS.USER_CANCELLED:
      console.log('User cancelled the operation');
      break;
      
    case IMAGE_PICKER_ERRORS.PERMISSION_DENIED:
      console.log('Permission denied. Please enable camera/gallery access in settings.');
      // You might want to show an alert to guide user to settings
      break;
      
    case IMAGE_PICKER_ERRORS.CAMERA_UNAVAILABLE:
      console.log('Camera is not available on this device');
      break;
      
    case IMAGE_PICKER_ERRORS.GALLERY_UNAVAILABLE:
      console.log('Gallery is not available on this device');
      break;
      
    case IMAGE_PICKER_ERRORS.INVALID_RESPONSE:
      console.log('Invalid response from image picker');
      break;
      
    case IMAGE_PICKER_ERRORS.UNKNOWN_ERROR:
    default:
      console.error('Unknown error occurred:', error.message);
      break;
  }
};

// Example React Native component usage
export const ExampleComponent = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const handleImageSelection = async () => {
    setLoading(true);
    try {
      const imageData = await ImagePickerService.selectImage();
      setSelectedImage(imageData);
    } catch (error) {
      handleImagePickerError(error);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <View>
      <TouchableOpacity onPress={handleImageSelection} disabled={loading}>
        <Text>{loading ? 'Selecting...' : 'Select Image'}</Text>
      </TouchableOpacity>
      
      {selectedImage && (
        <View>
          <Image source={{ uri: selectedImage.uri }} style={{ width: 200, height: 200 }} />
          <Text>Source: {selectedImage.source}</Text>
          <Text>Size: {selectedImage.fileSize} bytes</Text>
          <Text>Dimensions: {selectedImage.width}x{selectedImage.height}</Text>
        </View>
      )}
    </View>
  );
};