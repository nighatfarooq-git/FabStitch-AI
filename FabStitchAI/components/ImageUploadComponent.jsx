import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import nigu from '../assets/nigu.jpg';
import { launchImageLibrary } from 'react-native-image-picker';

const ImageUploadComponent = ({ onImageSelected, selectedImage }) => {
  React.useEffect(() => {
    if (!selectedImage) {
      console.log('Auto-loading nigu.jpg...');
      onImageSelected('asset://nigu.jpg');
    }
  }, [selectedImage, onImageSelected]);

  const validateImage = imageData => {
    const { fileSize, type, width, height } = imageData;

    const validFormats = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validFormats.includes(type)) {
      Alert.alert('Invalid Format', 'Please select a JPG or PNG image.');
      return false;
    }

    const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
    if (fileSize > maxSizeInBytes) {
      Alert.alert(
        'File Too Large',
        'Please select an image smaller than 10MB.',
      );
      return false;
    }
    const minWidth = 300;
    const minHeight = 400;
    if (width < minWidth || height < minHeight) {
      Alert.alert(
        'Image Too Small',
        `Please select an image at least ${minWidth}x${minHeight} pixels for better pose detection.`,
      );
      return false;
    }

    return true;
  };

  const selectImage = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      includeBase64: false,
      maxWidth: 1024,
      maxHeight: 1024,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        return;
      }

      if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        return;
      }

      if (response.assets && response.assets.length > 0) {
        const imageData = response.assets[0];

        if (validateImage(imageData)) {
          onImageSelected(imageData.uri);
        }
      }
    });
  };

  const useTestImage = () => {
    Alert.alert(
      'Test Image Options',
      'Choose a test image for body measurements:',
      [
        {
          text: 'Use Nigu Sample',
          onPress: () => onImageSelected('asset://nigu.jpg'),
        },
        {
          text: 'Upload from Gallery',
          onPress: selectImage,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
    );
  };

  const removeImage = () => {
    onImageSelected(null);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Body Measurement Photo</Text>
      <Text style={styles.subtitle}>
        Using sample image for demonstration • You can change it below
      </Text>

      {selectedImage ? (
        <View style={styles.imageContainer}>
          <Image
            source={
              selectedImage.startsWith('asset://')
                ? nigu
                : { uri: selectedImage }
            }
            style={styles.selectedImage}
          />
          <TouchableOpacity style={styles.removeButton} onPress={removeImage}>
            <Text style={styles.removeButtonText}>✕</Text>
          </TouchableOpacity>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.changeButton}
              onPress={useTestImage}
            >
              <Text style={styles.changeButtonText}>📷 Change Image</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.measureButton}
              onPress={() =>
                Alert.alert(
                  'Ready!',
                  'This image is ready for measurement analysis',
                )
              }
            >
              <Text style={styles.measureButtonText}>📏 Analyze</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading sample image...</Text>
        </View>
      )}

      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>📋 About This Sample Image:</Text>
        <Text style={styles.tipText}>
          • Using nigu.jpg from assets for demonstration
        </Text>
        <Text style={styles.tipText}>
          • Good pose quality with clear body visibility
        </Text>
        <Text style={styles.tipText}>
          • Ready for measurement analysis and calibration
        </Text>
        <Text style={styles.tipText}>
          • You can select a different image if needed
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  selectedImage: {
    width: 200,
    height: 300,
    borderRadius: 12,
    resizeMode: 'cover',
    marginBottom: 16,
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
  },
  changeButton: {
    backgroundColor: '#6c757d',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flex: 0.45,
  },
  changeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  measureButton: {
    backgroundColor: '#F7931E',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flex: 0.45,
  },
  measureButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  uploadButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#F7931E',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    marginBottom: 24,
    minHeight: 200,
    justifyContent: 'center',
  },
  uploadIcon: {
    marginBottom: 16,
  },
  uploadIconText: {
    fontSize: 48,
  },
  uploadButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F7931E',
    marginBottom: 8,
  },
  uploadHint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  tipsContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F7931E',
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  orContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  orText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  assetButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#4ECDC4',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  assetPreview: {
    width: 80,
    height: 120,
    borderRadius: 8,
    marginBottom: 12,
    resizeMode: 'cover',
  },
  assetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 4,
  },
  assetHint: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    minHeight: 200,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});

export default ImageUploadComponent;
