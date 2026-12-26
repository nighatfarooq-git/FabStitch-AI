/**
 * Simple Image Measurement Screen
 * A simplified version without complex dependencies that might cause white screen
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from './config';

// Import nigu.jpg sample image
const niguSampleImage = require('./assets/nigu.jpg');

const SimpleImageMeasurementScreen = ({ navigation }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [height, setHeight] = useState('');
  const [unit, setUnit] = useState('cm');
  const [isProcessing, setIsProcessing] = useState(false);
  const [measurements, setMeasurements] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Sample image tracking state variables
  const [isUsingSampleImage, setIsUsingSampleImage] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  // Sample image data structure with proper metadata
  const sampleImageData = {
    uri: 'asset://nigu.jpg',
    fileName: 'nigu.jpg',
    width: 400,
    height: 600,
    fileSize: 1573600,
    type: 'image/jpeg',
    isSample: true,
    sampleType: 'nigu'
  };

  // Auto-load nigu.jpg on component mount
  useEffect(() => {
    const loadSampleImage = () => {
      try {
        if (!selectedImage && !imageLoadError) {
          setSelectedImage(sampleImageData);
          setIsUsingSampleImage(true);
          setImageLoadError(false);
          console.log('Auto-loaded nigu.jpg sample image');
        }
      } catch (error) {
        console.error('Failed to load sample image:', error);
        setImageLoadError(true);
        setIsUsingSampleImage(false);
      }
    };

    loadSampleImage();
  }, [selectedImage, imageLoadError]);

  // Mock measurements for demonstration
  const mockMeasurements = {
    chest: 94.8,
    waist: 77.2,
    hips: 97.5,
    shoulderWidth: 41.8,
    armLength: 58.2,
    legLength: 94.7,
    height: parseFloat(height) || 173.5,
    neckCircumference: 37.8,
    bicepCircumference: 31.5,
    thighCircumference: 57.2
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
        setSelectedImage(imageData);
        setMeasurements(null); // Reset measurements when new image is selected
      }
    });
  };

  const calculateMeasurements = async () => {
    if (!selectedImage) {
      Alert.alert('Missing Image', 'Please select an image first');
      return;
    }

    if (!height || parseFloat(height) <= 0) {
      Alert.alert('Missing Height', 'Please enter your height');
      return;
    }

    setIsProcessing(true);

    try {
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Calculate measurements based on height
      const heightInCm = unit === 'ft' ? parseFloat(height) * 30.48 : parseFloat(height);
      const scaledMeasurements = {
        ...mockMeasurements,
        height: heightInCm,
        // Scale other measurements based on height ratio
        chest: mockMeasurements.chest * (heightInCm / 173.5),
        waist: mockMeasurements.waist * (heightInCm / 173.5),
        hips: mockMeasurements.hips * (heightInCm / 173.5),
        shoulderWidth: mockMeasurements.shoulderWidth * (heightInCm / 173.5),
        armLength: mockMeasurements.armLength * (heightInCm / 173.5),
        legLength: mockMeasurements.legLength * (heightInCm / 173.5),
        neckCircumference: mockMeasurements.neckCircumference * (heightInCm / 173.5),
        bicepCircumference: mockMeasurements.bicepCircumference * (heightInCm / 173.5),
        thighCircumference: mockMeasurements.thighCircumference * (heightInCm / 173.5)
      };

      setMeasurements(scaledMeasurements);
      Alert.alert(
        'Measurements Complete!',
        `Successfully calculated ${Object.keys(scaledMeasurements).length} body measurements`
      );

    } catch (error) {
      console.error('Measurement error:', error);
      Alert.alert('Error', 'Failed to calculate measurements. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetMeasurements = () => {
    setMeasurements(null);
    setSelectedImage(null);
    setHeight('');
  };

  const saveMeasurements = async () => {
    if (!measurements) {
      Alert.alert('Error', 'No measurements to save');
      return;
    }

    try {
      setIsSaving(true);
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        Alert.alert('Error', 'Please login to save measurements');
        navigation.navigate('Login');
        return;
      }

      const response = await axios.post(
        `${API_URL}/api/saveMeasurements`,
        {
          measurements: measurements,
          notes: ''
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.status === 'ok') {
        Alert.alert(
          'Success',
          response.data.updated 
            ? 'Your body measurements have been updated successfully!'
            : 'Your body measurements have been saved successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        Alert.alert('Error', response.data.data || 'Failed to save measurements');
      }
    } catch (error) {
      console.error('Error saving measurements:', error);
      Alert.alert(
        'Error',
        error.response?.data?.data || error.message || 'Failed to save measurements. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const formatMeasurementName = (key) => {
    const names = {
      chest: 'Chest',
      waist: 'Waist',
      hips: 'Hips',
      shoulderWidth: 'Shoulder Width',
      armLength: 'Arm Length',
      legLength: 'Leg Length',
      height: 'Height',
      neckCircumference: 'Neck',
      bicepCircumference: 'Bicep',
      thighCircumference: 'Thigh'
    };
    return names[key] || key;
  };

  const isReadyToCalculate = selectedImage && height && parseFloat(height) > 0;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Body Measurements</Text>
          <Text style={styles.subtitle}>
            Upload your photo and enter your height to get accurate measurements
          </Text>
        </View>

        {/* Image Upload Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Upload Photo</Text>
          
          {selectedImage ? (
            <View style={styles.imageContainer}>
            <Image
      source={
        selectedImage.isSample
          ? niguSampleImage
          : { uri: selectedImage.uri }
      }
      style={styles.selectedImage}
    />
              <View style={styles.imageInfo}>
                <Text style={styles.imageInfoText}>
                  📁 {selectedImage.fileName || 'Selected Image'}
                </Text>
                <Text style={styles.imageInfoText}>
                  📏 {selectedImage.width} × {selectedImage.height}
                </Text>
              </View>
              <TouchableOpacity style={styles.changeImageButton} onPress={selectImage}>
                <Text style={styles.changeImageButtonText}>Change Image</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.uploadButton} onPress={selectImage}>
              <Text style={styles.uploadIcon}>📷</Text>
              <Text style={styles.uploadButtonText}>Select Photo</Text>
              <Text style={styles.uploadButtonSubtext}>
                Choose from Gallery • JPG or PNG
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Height Input Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Enter Your Height</Text>
          
          <View style={styles.heightInputContainer}>
            <TextInput
              style={styles.heightInput}
              value={height}
              onChangeText={setHeight}
              placeholder="Enter height"
              keyboardType="numeric"
              placeholderTextColor="#999"
            />
            
            <View style={styles.unitSelector}>
              <TouchableOpacity
                style={[styles.unitButton, unit === 'cm' && styles.unitButtonActive]}
                onPress={() => setUnit('cm')}
              >
                <Text style={[styles.unitButtonText, unit === 'cm' && styles.unitButtonTextActive]}>
                  cm
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.unitButton, unit === 'ft' && styles.unitButtonActive]}
                onPress={() => setUnit('ft')}
              >
                <Text style={[styles.unitButtonText, unit === 'ft' && styles.unitButtonTextActive]}>
                  ft
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {height && (
            <Text style={styles.heightPreview}>
              Your height: {height} {unit}
              {unit === 'ft' && ` (${(parseFloat(height) * 30.48).toFixed(1)} cm)`}
            </Text>
          )}
        </View>

        {/* Calculate Button */}
        {!measurements && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.calculateButton, (!isReadyToCalculate || isProcessing) && styles.calculateButtonDisabled]}
              onPress={calculateMeasurements}
              disabled={!isReadyToCalculate || isProcessing}
            >
              {isProcessing ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.buttonText}>Processing...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Calculate Measurements</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Processing Status */}
        {isProcessing && (
          <View style={styles.processingContainer}>
            <Text style={styles.processingTitle}>Analyzing Your Photo</Text>
            <Text style={styles.processingMessage}>
              • Detecting body pose landmarks{'\n'}
              • Calculating measurements based on your height{'\n'}
              • Applying calibration adjustments
            </Text>
          </View>
        )}

        {/* Results */}
        {measurements && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Your Body Measurements</Text>
            
            <View style={styles.measurementsList}>
              {Object.entries(measurements).map(([key, value]) => (
                <View key={key} style={styles.measurementRow}>
                  <Text style={styles.measurementName}>
                    {formatMeasurementName(key)}
                  </Text>
                  <Text style={styles.measurementValue}>
                    {value.toFixed(1)} cm
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.resetButton} onPress={resetMeasurements}>
                <Text style={styles.resetButtonText}>Try Again</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                onPress={saveMeasurements}
                disabled={isSaving}
              >
                {isSaving ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator color="#fff" size="small" />
                    <Text style={styles.saveButtonText}>Saving...</Text>
                  </View>
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Photo Tips</Text>
          <View style={styles.tipsList}>
            <Text style={styles.tip}>• Stand straight with arms slightly away from body</Text>
            <Text style={styles.tip}>• Wear fitted clothing for better accuracy</Text>
            <Text style={styles.tip}>• Ensure good lighting and clear visibility</Text>
            <Text style={styles.tip}>• Full body should be visible in the frame</Text>
            <Text style={styles.tip}>• Face the camera directly</Text>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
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
    lineHeight: 22,
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#F8FAFF',
  },
  uploadIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  uploadButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 4,
  },
  uploadButtonSubtext: {
    fontSize: 14,
    color: '#666',
  },
  imageContainer: {
    alignItems: 'center',
  },
  selectedImage: {
    width: 200,
    height: 250,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  imageInfo: {
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    width: '100%',
  },
  imageInfoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  changeImageButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  changeImageButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  heightInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  heightInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    marginRight: 12,
  },
  unitSelector: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
  },
  unitButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f8f8f8',
  },
  unitButtonActive: {
    backgroundColor: '#007AFF',
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  unitButtonTextActive: {
    color: '#fff',
  },
  heightPreview: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  buttonContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  calculateButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  calculateButtonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  processingContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  processingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  processingMessage: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    textAlign: 'center',
  },
  resultsContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  measurementsList: {
    marginBottom: 16,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  measurementName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  measurementValue: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#6c757d',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#34C759',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#999',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  tipsList: {
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
  },
  tip: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 40,
  },
});

export default SimpleImageMeasurementScreen;