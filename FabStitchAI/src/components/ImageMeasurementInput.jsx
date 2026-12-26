/**
 * Fixed Image Measurement Component for Real Device
 * Handles proper file upload and height conversion
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  TextInput,
  Platform,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { API_URL } from '../../config';
import { POSE_API_URL } from '../../config';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ImageMeasurementInput = ({ onDataChange, route }) => {
  const navigation = useNavigation();

  const [imageUri, setImageUri] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [height, setHeight] = useState('');
  const [unit, setUnit] = useState('cm');
  const [isProcessing, setIsProcessing] = useState(false);
  const [measurements, setMeasurements] = useState(null);
  const [keypoints, setKeypoints] = useState([]);
  const [qualityScore, setQualityScore] = useState(null);
  const [uploadProgress, setUploadProgress] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const showToast = (type, title, message) => {
    Toast.show({
      type,
      text1: title,
      text2: message,
      position: 'top',
      visibilityTime: 4000,
      autoHide: true,
    });
  };

  const selectImage = async (source = 'gallery') => {
    try {
      const options = {
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1280,
        maxHeight: 1280,
        includeBase64: false,
      };

      let result;
      if (source === 'camera') {
        result = await launchCamera(options);
      } else {
        result = await launchImageLibrary(options);
      }

      if (result.didCancel) return;

      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage || 'Failed to select image');
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        console.log('Selected image:', {
          uri: asset.uri,
          type: asset.type,
          fileName: asset.fileName,
          fileSize: asset.fileSize,
        });

        setImageUri(asset.uri);
        setImageData(asset);
        setMeasurements(null);
        setKeypoints([]);
        setQualityScore(null);

        showToast('success', 'Image Selected', 'Ready for measurement');
      }
    } catch (error) {
      console.error('Image selection error:', error);
      Alert.alert('Error', 'Failed to select image: ' + error.message);
    }
  };

  const handleHeightChange = value => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    setHeight(cleaned);
  };

  const getHeightInCm = () => {
    const heightValue = parseFloat(height) || 0;

    return unit === 'ft' ? heightValue * 30.48 : heightValue;
  };

  const isHeightValid = () => {
    const heightInCm = getHeightInCm();

    return heightInCm >= 100 && heightInCm <= 230;
  };

  const calculateMeasurements = async () => {
    if (!imageUri || !imageData) {
      return Alert.alert('Missing Image', 'Please select an image first');
    }

    if (!height || !isHeightValid()) {
      const heightInCm = getHeightInCm();
      return Alert.alert(
        'Invalid Height',
        `Height must be between 100-230 cm.\nYour input: ${heightInCm.toFixed(
          1,
        )} cm\n\nPlease enter a valid height.`,
      );
    }

    const heightInCm = getHeightInCm();
    Alert.alert(
      'Confirm Height',
      `Your height: ${height} ${unit} (${heightInCm.toFixed(
        1,
      )} cm)\n\nIs this correct?`,
      [
        { text: 'No, Change', style: 'cancel' },
        { text: 'Yes, Continue', onPress: () => startProcessing() },
      ],
    );
  };

  const startProcessing = async () => {
    setIsProcessing(true);
    setUploadProgress('Preparing image...');
    setRetryCount(0);

    await attemptMeasurementCalculation();
  };

  const attemptMeasurementCalculation = async (attempt = 1) => {
    const MAX_RETRIES = 3;

    try {
      console.log(`\n=== Attempt ${attempt}/${MAX_RETRIES} ===`);
      setUploadProgress(`Uploading (${attempt}/${MAX_RETRIES})...`);

      const heightInCm = getHeightInCm();
      console.log('Height in cm:', heightInCm);

      if (heightInCm < 100 || heightInCm > 230) {
        throw new Error(
          `Height ${heightInCm.toFixed(
            1,
          )} cm is outside valid range (100-230 cm)`,
        );
      }

      const formData = new FormData();

      const fileName = imageData.fileName || 'photo.jpg';
      const fileExtension = fileName.split('.').pop().toLowerCase();

      let mimeType = 'image/jpeg';
      if (fileExtension === 'png') {
        mimeType = 'image/png';
      } else if (fileExtension === 'jpg' || fileExtension === 'jpeg') {
        mimeType = 'image/jpeg';
      } else if (fileExtension === 'heic' || fileExtension === 'heif') {
        mimeType = 'image/heic';
      }

      const fileObject = {
        uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
        type: mimeType,
        name: fileName,
      };

      console.log('File object:', fileObject);

      formData.append('file', fileObject);

      formData.append('height_cm', heightInCm.toFixed(1));

      console.log('FormData prepared');
      console.log('API URL:', `${POSE_API_URL}/detect_pose/`);

      setUploadProgress('Uploading to server...');

      const response = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.timeout = 45000;

        xhr.upload.addEventListener('progress', event => {
          if (event.lengthComputable) {
            const percentComplete = Math.round(
              (event.loaded / event.total) * 100,
            );
            setUploadProgress(`Uploading... ${percentComplete}%`);
            console.log(`Upload progress: ${percentComplete}%`);
          }
        });

        xhr.addEventListener('load', () => {
          console.log('Response status:', xhr.status);
          console.log('Response text:', xhr.responseText);

          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve({ status: xhr.status, data });
            } catch (e) {
              reject(new Error('Failed to parse response: ' + e.message));
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText);
              reject({
                status: xhr.status,
                data: errorData,
                message: errorData.detail || 'Server error',
              });
            } catch (e) {
              reject({
                status: xhr.status,
                message: `Server error ${xhr.status}: ${xhr.responseText}`,
              });
            }
          }
        });

        xhr.addEventListener('error', () => {
          console.error('Network error');
          reject(new Error('Network error - cannot reach server'));
        });

        xhr.addEventListener('timeout', () => {
          console.error('Request timeout');
          reject(new Error('Request timeout - server took too long'));
        });

        xhr.open('POST', `${POSE_API_URL}/detect_pose/`);

        xhr.send(formData);

        console.log('Request sent');
      });

      console.log('Response received:', response);

      if (response.data.success) {
        setMeasurements(response.data.measurements);
        setKeypoints(response.data.keypoints);
        setQualityScore(response.data.quality_score);
        setUploadProgress('');
        setIsProcessing(false);
        setRetryCount(0);

        const measurementCount = Object.keys(response.data.measurements).length;
        const quality = response.data.quality_score?.toFixed(1) || 'N/A';

        Alert.alert(
          '✓ Success!',
          `Quality: ${quality}%\n${measurementCount} measurements calculated`,
          [{ text: 'OK' }],
        );

        if (onDataChange) {
          onDataChange({
            measurements: response.data.measurements,
            keypoints: response.data.keypoints,
            image: imageUri,
            height: heightInCm,
          });
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Measurement error:', error);

      if (
        error.message?.includes('Network error') ||
        error.message?.includes('timeout') ||
        error.message?.includes('ECONNREFUSED')
      ) {
        if (attempt < MAX_RETRIES) {
          setRetryCount(attempt);
          setUploadProgress(`Retrying... (${attempt}/${MAX_RETRIES})`);

          console.log(`Retrying in 2 seconds...`);
          await new Promise(resolve => setTimeout(resolve, 2000));

          return attemptMeasurementCalculation(attempt + 1);
        } else {
          setIsProcessing(false);
          setUploadProgress('');

          Alert.alert(
            'Connection Failed',
            `Cannot reach server after ${MAX_RETRIES} attempts.\n\n` +
              `Server: ${POSE_API_URL}\n\n` +
              `Troubleshooting:\n` +
              `• Check if FastAPI server is running\n` +
              `• Verify laptop IP: ${
                POSE_API_URL.split('//')[1].split(':')[0]
              }\n` +
              `• Phone and laptop on same WiFi?\n` +
              `• Try opening ${POSE_API_URL} in phone browser\n` +
              `• Check laptop firewall settings`,
            [{ text: 'OK' }],
          );
          return;
        }
      }

      if (error.status === 400) {
        setIsProcessing(false);
        setUploadProgress('');

        const errorMsg =
          error.data?.detail || error.message || 'Invalid image or pose';

        Alert.alert('Pose Detection Failed', errorMsg, [
          { text: 'Tips', onPress: () => showPhotoTips() },
          { text: 'Try Again', onPress: () => setImageUri(null) },
        ]);
        return;
      }

      if (error.status === 422) {
        setIsProcessing(false);
        setUploadProgress('');

        console.log('422 Error details:', error.data);

        const heightInCm = getHeightInCm();
        Alert.alert(
          'Validation Error',
          `The server rejected your request.\n\n` +
            `Height sent: ${heightInCm.toFixed(1)} cm\n` +
            `Valid range: 100-230 cm\n\n` +
            `This usually means:\n` +
            `• Height is outside valid range\n` +
            `• Image format is incorrect\n` +
            `• Missing required parameters`,
          [{ text: 'OK' }],
        );
        return;
      }

      if (error.status === 500) {
        setIsProcessing(false);
        setUploadProgress('');

        Alert.alert(
          'Server Error',
          'The pose detection server encountered an error processing your image.\n\n' +
            'Try a different photo with better quality.',
          [{ text: 'OK' }],
        );
        return;
      }

      setIsProcessing(false);
      setUploadProgress('');

      Alert.alert(
        'Error',
        error.message ||
          error.data?.detail ||
          'Failed to calculate measurements',
        [{ text: 'OK' }],
      );
    }
  };

  const showPhotoTips = () => {
    Alert.alert(
      '📸 Photo Tips',
      '✓ Stand straight facing camera\n' +
        '✓ Full body visible (head to toe)\n' +
        '✓ Arms slightly away from body\n' +
        '✓ Good lighting\n' +
        '✓ Plain background\n' +
        '✓ Camera at chest height\n' +
        '✓ 6-8 feet from camera\n' +
        '✓ Fitted clothing',
      [{ text: 'Got it' }],
    );
  };

  const testConnection = async () => {
    Alert.alert(
      'Testing Connection',
      `Attempting to connect to:\n${POSE_API_URL}`,
      [{ text: 'OK' }],
    );

    try {
      const response = await fetch(`${POSE_API_URL}/`, {
        method: 'GET',
        timeout: 5000,
      });

      const data = await response.json();

      Alert.alert(
        'Connection Successful ✓',
        `Server responded:\n${data.message || JSON.stringify(data)}\n\n` +
          `You can now try uploading an image.`,
        [{ text: 'OK' }],
      );
    } catch (error) {
      Alert.alert(
        'Connection Failed ✗',
        `Cannot reach server at:\n${POSE_API_URL}\n\n` +
          `Error: ${error.message}\n\n` +
          `Steps to fix:\n` +
          `1. Ensure FastAPI is running\n` +
          `2. Check laptop IP is correct\n` +
          `3. Phone & laptop on same WiFi\n` +
          `4. Try opening URL in phone browser`,
        [{ text: 'OK' }],
      );
    }
  };

  const saveMeasurements = async () => {
    if (!measurements) {
      return showToast('error', 'Error', 'No measurements to save');
    }

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        showToast('error', 'Login Required', 'Please login first');
        navigation.navigate('Login');
        return;
      }

      const response = await fetch(`${API_URL}/api/saveMeasurements`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          measurements,
          notes: `AI-calculated (Quality: ${qualityScore?.toFixed(1)}%)`,
        }),
      });

      const data = await response.json();

      if (data.status === 'ok') {
        showToast('success', 'Saved!', 'Measurements saved successfully');

        if (route.params?.onComplete) {
          route.params.onComplete(measurements);
        }

        setTimeout(() => {
          navigation.canGoBack() && navigation.goBack();
        }, 1500);
      } else {
        throw new Error(data.message || 'Save failed');
      }
    } catch (error) {
      console.error('Save error:', error);
      showToast('error', 'Error', 'Failed to save: ' + error.message);
    }
  };

  const resetAll = () => {
    setImageUri(null);
    setImageData(null);
    setMeasurements(null);
    setKeypoints([]);
    setQualityScore(null);
    setHeight('');
    setRetryCount(0);
  };

  const formatMeasurementName = key => {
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
      thighCircumference: 'Thigh',
      inseam: 'Inseam',
      torsoLength: 'Torso Length',
    };
    return names[key] || key;
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <Text style={styles.title}>AI Body Measurement</Text>
      <Text style={styles.subtitle}>
        Take/upload photo and enter height for measurements
      </Text>

      {/* Connection Test Button */}
      <TouchableOpacity style={styles.testBtn} onPress={testConnection}>
        <Text style={styles.testBtnText}>🔌 Test Server Connection</Text>
      </TouchableOpacity>

      {/* Image Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Select Photo</Text>

        {imageUri ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <View style={styles.imageActions}>
              <TouchableOpacity
                style={styles.changeImageBtn}
                onPress={() => selectImage('gallery')}
              >
                <Text style={styles.changeImageText}>📷 Change</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.removeImageBtn}
                onPress={() => setImageUri(null)}
              >
                <Text style={styles.removeImageText}>✕ Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.uploadOptions}>
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => selectImage('camera')}
            >
              <Text style={styles.uploadIcon}>📷</Text>
              <Text style={styles.uploadText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => selectImage('gallery')}
            >
              <Text style={styles.uploadIcon}>🖼</Text>
              <Text style={styles.uploadText}>Choose from Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Height Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Enter Your Height *</Text>

        <View style={styles.heightContainer}>
          <TextInput
            style={styles.heightInput}
            value={height}
            onChangeText={handleHeightChange}
            placeholder={`Enter height (${unit})`}
            keyboardType="decimal-pad"
            placeholderTextColor="#999"
          />

          <View style={styles.unitSelector}>
            <TouchableOpacity
              style={[styles.unitBtn, unit === 'cm' && styles.unitBtnActive]}
              onPress={() => setUnit('cm')}
            >
              <Text
                style={[
                  styles.unitText,
                  unit === 'cm' && styles.unitTextActive,
                ]}
              >
                cm
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.unitBtn, unit === 'ft' && styles.unitBtnActive]}
              onPress={() => setUnit('ft')}
            >
              <Text
                style={[
                  styles.unitText,
                  unit === 'ft' && styles.unitTextActive,
                ]}
              >
                ft
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {height && (
          <View style={styles.heightInfo}>
            <Text style={styles.heightPreview}>
              {isHeightValid() ? '✓' : '⚠️'} {height} {unit} ={' '}
              {getHeightInCm().toFixed(1)} cm
            </Text>
            {!isHeightValid() && (
              <Text style={styles.heightWarning}>
                ⚠️ Height must be 100-230 cm (3.3-7.5 ft)
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Status */}
      <View style={styles.section}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Photo:</Text>
          <Text style={[styles.statusValue, imageUri && styles.statusReady]}>
            {imageUri ? '✓ Ready' : '○ Required'}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Height:</Text>
          <Text
            style={[styles.statusValue, isHeightValid() && styles.statusReady]}
          >
            {isHeightValid()
              ? `✓ ${getHeightInCm().toFixed(1)} cm`
              : '○ Required'}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Server:</Text>
          <Text style={styles.statusValue}>{POSE_API_URL}</Text>
        </View>
      </View>

      {/* Calculate Button */}
      {!measurements && imageUri && height && (
        <TouchableOpacity
          style={[
            styles.calculateBtn,
            (!isHeightValid() || isProcessing) && styles.btnDisabled,
          ]}
          onPress={calculateMeasurements}
          disabled={!isHeightValid() || isProcessing}
        >
          {isProcessing ? (
            <View style={styles.processingContainer}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.calculateText}>
                {uploadProgress || 'Processing...'}
              </Text>
            </View>
          ) : (
            <Text style={styles.calculateText}>🤖 Calculate Measurements</Text>
          )}
        </TouchableOpacity>
      )}

      {/* Processing Info */}
      {isProcessing && (
        <View style={styles.processingInfo}>
          <Text style={styles.processingTitle}>Analyzing...</Text>
          <Text style={styles.processingDetail}>
            {uploadProgress}
            {retryCount > 0 && `\n\nRetry: ${retryCount}/3`}
          </Text>
        </View>
      )}

      {/* Results */}
      {measurements && (
        <View style={styles.section}>
          <Text style={styles.resultsTitle}>📏 Your Measurements</Text>

          {qualityScore && (
            <View style={styles.qualityContainer}>
              <Text style={styles.qualityLabel}>
                Quality: {qualityScore.toFixed(1)}%
              </Text>
              <View style={styles.qualityBar}>
                <View
                  style={[
                    styles.qualityFill,
                    {
                      width: `${qualityScore}%`,
                      backgroundColor:
                        qualityScore > 85
                          ? '#34C759'
                          : qualityScore > 70
                          ? '#FF9500'
                          : '#FF3B30',
                    },
                  ]}
                />
              </View>
            </View>
          )}

          <View style={styles.measurementsList}>
            {Object.entries(measurements).map(([key, value]) => (
              <View key={key} style={styles.measurementRow}>
                <Text style={styles.measurementLabel}>
                  {formatMeasurementName(key)}
                </Text>
                <Text style={styles.measurementValue}>
                  {typeof value === 'number' ? value.toFixed(1) : value} cm
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
              <Text style={styles.resetText}>🔄 New</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveBtn} onPress={saveMeasurements}>
              <Text style={styles.saveText}>💾 Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Tips */}
      <TouchableOpacity onPress={showPhotoTips} style={styles.tipsButton}>
        <Text style={styles.tipsText}>💡 Photo Tips</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  contentContainer: { padding: 16, paddingBottom: 40 },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6C757D',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  testBtn: {
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    alignItems: 'center',
  },
  testBtnText: { color: '#2E7D32', fontSize: 15, fontWeight: '600' },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  uploadOptions: { gap: 12 },
  uploadBtn: {
    backgroundColor: '#F0F7FF',
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  uploadIcon: { fontSize: 40, marginBottom: 8 },
  uploadText: { fontSize: 16, fontWeight: '600', color: '#007AFF' },
  imageContainer: { alignItems: 'center' },
  imagePreview: {
    width: SCREEN_WIDTH - 72,
    height: (SCREEN_WIDTH - 72) * 1.3,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#F5F5F5',
  },
  imageActions: { flexDirection: 'row', gap: 12, width: '100%' },
  changeImageBtn: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  changeImageText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  removeImageBtn: {
    flex: 1,
    backgroundColor: '#FF3B30',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  removeImageText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  heightContainer: { flexDirection: 'row', gap: 12 },
  heightInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  unitSelector: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  unitBtn: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FAFAFA',
  },
  unitBtnActive: { backgroundColor: '#007AFF' },
  unitText: { fontSize: 15, fontWeight: '600', color: '#6C757D' },
  unitTextActive: { color: '#fff' },
  heightInfo: { marginTop: 12 },
  heightPreview: { fontSize: 15, color: '#007AFF', fontWeight: '600' },
  heightWarning: {
    fontSize: 14,
    color: '#FF3B30',
    marginTop: 6,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  statusLabel: { fontSize: 16, fontWeight: '600', color: '#1A1A1A' },
  statusValue: { fontSize: 14, color: '#6C757D' },
  statusReady: { color: '#34C759', fontWeight: '600' },
  calculateBtn: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDisabled: { backgroundColor: '#B0BEC5', shadowOpacity: 0 },
  calculateText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  processingContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  processingInfo: {
    backgroundColor: '#F0F7FF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  processingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 12,
  },
  processingDetail: { fontSize: 14, color: '#6C757D', lineHeight: 22 },
  resultsTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 20,
  },
  qualityContainer: { marginBottom: 20 },
  qualityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6C757D',
    marginBottom: 8,
  },
  qualityBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  qualityFill: { height: '100%', borderRadius: 4 },
  measurementsList: { marginBottom: 20 },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  measurementLabel: { fontSize: 15, fontWeight: '600', color: '#1A1A1A' },
  measurementValue: { fontSize: 16, fontWeight: '700', color: '#007AFF' },
  actionRow: { flexDirection: 'row', gap: 12 },
  resetBtn: {
    flex: 1,
    backgroundColor: '#6C757D',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resetText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  saveBtn: {
    flex: 1,
    backgroundColor: '#34C759',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  tipsButton: {
    backgroundColor: '#FFF7F0',
    borderWidth: 2,
    borderColor: '#FF9500',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  tipsText: { color: '#FF9500', fontSize: 15, fontWeight: '600' },
});

export default ImageMeasurementInput;
