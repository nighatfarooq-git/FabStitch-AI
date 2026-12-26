import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Modal,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import * as ImagePicker from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import Icon from 'react-native-vector-icons/Ionicons';

const COD_FEE = 250;

export default function StitchingOrder({ route, navigation }) {
  const { tailor } = route.params;
  const [step, setStep] = useState(1);

  const [fabricImage, setFabricImage] = useState(null); // filename only
  const [fabricLength, setFabricLength] = useState('');
  const [styleImages, setStyleImages] = useState([]); // array of filenames
  const [selectedSampleWork, setSelectedSampleWork] = useState([]);
  const [notes, setNotes] = useState('');

  // Step 2 (measurements)
  const [selectedSize, setSelectedSize] = useState('');
  const [measurements, setMeasurements] = useState(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [isUploading, setUploading] = useState(false);
  const [scanImage, setScanImage] = useState(null);
  const [isEditingMeasurements, setIsEditingMeasurements] = useState(false);

  // Step 3
  const [selectedOption, setSelectedOption] = useState(null);
  const [savedMeasurements, setSavedMeasurements] = useState(null);
  const [loadingMeasurements, setLoadingMeasurements] = useState(false);

  // Step 3 - Checkout details
  const [username, setUsername] = useState('Guest');
  const [profileImage, setProfileImage] = useState(null);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [shipping, setShipping] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
  });
  const [billing, setBilling] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
  });
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  useEffect(() => {
    if (route.params?.measurements) {
      setMeasurements(route.params.measurements);
      setScanImage(route.params.scanImage);
      Alert.alert(
        'Measurements Extracted! ✓',
        'AI has analyzed your pose. Review and edit if needed.',
      );
    }
  }, [route.params?.measurements]);

  useEffect(() => {
    if (step === 3 && !measurements) {
      loadSavedMeasurements();
    }
  }, [step]);

  useEffect(() => {
    if (step === 3) {
      loadUserData();
    }
  }, [step]);

  const loadUserData = async () => {
    try {
      const storedUsername = await AsyncStorage.getItem('userUsername');
      const storedImage = await AsyncStorage.getItem('userProfileImage');

      if (storedUsername) setUsername(storedUsername);

      setProfileImage(
        storedImage && storedImage !== ''
          ? `${API_URL}/uploads/${storedImage}?t=${Date.now()}`
          : 'https://cdn-icons-png.flaticon.com/512/847/847969.png',
      );
    } catch (err) {
      console.log('Error loading user data:', err);
    }
  };

  const buildImageUrl = filename => {
    if (!filename) return null;
    if (filename.startsWith('http://') || filename.startsWith('https://')) {
      return filename;
    }

    return `${API_URL}/order_uploads/${filename}`;
  };
  const uploadImageToServer = async uri => {
    try {
      if (!uri) {
        console.error('❌ No URI provided');
        return null;
      }

      if (!uri.startsWith('file://') && !uri.startsWith('content://')) {
        console.log('⏭️ Already a filename:', uri);
        return uri;
      }

      console.log('📤 Uploading:', uri);

      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.error('❌ No token found');
        Alert.alert('Authentication Error', 'Please log in again.');
        return null;
      }

      const filename = uri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      const formData = new FormData();
      formData.append('image', {
        uri: uri,
        type: type,
        name: filename || `upload-${Date.now()}.jpg`,
      });

      const response = await axios.post(
        `${API_URL}/api/upload-order-image`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          timeout: 30000,
        },
      );

      if (response.data?.success && response.data?.filename) {
        console.log('✅ Upload success! Filename:', response.data.filename);
        return response.data.filename;
      }

      console.error('❌ Upload failed:', response.data);
      return null;
    } catch (err) {
      console.error('❌ Upload error:', err.message);
      if (err.response) {
        console.error('   Response:', err.response.data);

        if (err.response.status === 401 || err.response.status === 403) {
          Alert.alert(
            'Session Expired',
            'Your session has expired. Please log in again.',
            [
              {
                text: 'OK',
                onPress: async () => {
                  await AsyncStorage.removeItem('token');
                  navigation.navigate('Login');
                },
              },
            ],
          );
        }
      }
      return null;
    }
  };

  const pickImage = async (type = 'fabric') => {
    try {
      const result = await ImagePicker.launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
      });

      if (!result.assets || result.assets.length === 0) {
        console.log('❌ No image selected');
        return;
      }

      const uri = result.assets[0].uri;
      console.log(`📸 Image selected (${type}):`, uri);

      const filename = await uploadImageToServer(uri);

      if (!filename) {
        Alert.alert(
          'Upload Failed',
          'Failed to upload image. Please try again.',
        );
        return;
      }

      console.log(`✅ Uploaded ${type} image, filename:`, filename);

      if (type === 'fabric') {
        setFabricImage(filename);
        Alert.alert('Success', 'Fabric image uploaded!');
      } else {
        setStyleImages(prev => [...prev, filename]);
        Alert.alert('Success', 'Style image uploaded!');
      }
    } catch (err) {
      console.error('❌ pickImage error:', err);
      Alert.alert('Error', 'Failed to process image. Please try again.');
    }
  };
  const placeOrder = async () => {
    try {
      console.log('\n' + '='.repeat(60));
      console.log('🚀 STARTING ORDER PLACEMENT');
      console.log('='.repeat(60));

      // Validate
      if (!selectedOption) {
        Alert.alert(
          'Missing Package',
          'Please select a stitching package in Step 1.',
        );
        return;
      }

      if (!measurements) {
        Alert.alert(
          'Missing Measurements',
          'Please provide measurements in Step 2.',
        );
        return;
      }

      if (!emailValid(email)) {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
        return;
      }

      if (!phoneValid(phone)) {
        Alert.alert(
          'Invalid Phone',
          'Phone must be +92 followed by 10 digits.\nExample: +923001234567',
        );
        return;
      }

      if (
        !shipping.fullName ||
        !shipping.addressLine1 ||
        !shipping.city ||
        !shipping.postalCode
      ) {
        Alert.alert(
          'Incomplete Shipping Address',
          'Please fill in all required shipping address fields.',
        );
        return;
      }

      setIsPlacingOrder(true);

      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert(
          'Not Logged In',
          'You must be logged in to place an order.',
        );
        setIsPlacingOrder(false);
        return;
      }

      console.log('✅ Validation passed');

      console.log('\n📦 PREPARING ORDER DATA');
      console.log('   fabricImage (filename):', fabricImage);
      console.log('   styleImages (filenames):', styleImages);
      console.log('   selectedSampleWork (URLs):', selectedSampleWork);

      const orderData = {
        tailorId: tailor._id,

        fabricImage: fabricImage, // filename or null
        fabricLength: fabricLength ? parseFloat(fabricLength) : 0,
        styleImages: styleImages, // array of filenames
        selectedSampleWork: selectedSampleWork || [],
        notes: notes || '',

        // Category
        category: selectedOption
          ? {
              specName: selectedOption.spec,
              gender: selectedOption.gender,
              tier: selectedOption.tier,
              price: selectedOption.price,
              days: selectedOption.days,
            }
          : null,

        // Measurements
        selectedSize: selectedSize || '',
        measurements: measurements || null,
        scanImage: scanImage || null,

        // Checkout
        fabricChoice: fabricImage,
        totalPrice: (selectedOption?.price || 0) + COD_FEE,
        status: 'pending',

        // Contact
        contact: {
          email: email.trim(),
          phone: phone.trim(),
          username: username || 'Guest',
        },

        // Addresses
        shipping: {
          fullName: shipping.fullName.trim(),
          addressLine1: shipping.addressLine1.trim(),
          addressLine2: shipping.addressLine2?.trim() || '',
          city: shipping.city.trim(),
          postalCode: shipping.postalCode.trim(),
        },

        billing: billingSameAsShipping
          ? {
              fullName: shipping.fullName.trim(),
              addressLine1: shipping.addressLine1.trim(),
              addressLine2: shipping.addressLine2?.trim() || '',
              city: shipping.city.trim(),
              postalCode: shipping.postalCode.trim(),
            }
          : {
              fullName: billing.fullName.trim(),
              addressLine1: billing.addressLine1.trim(),
              addressLine2: billing.addressLine2?.trim() || '',
              city: billing.city.trim(),
              postalCode: billing.postalCode.trim(),
            },

        paymentMethod: 'COD',
        codFee: COD_FEE,
      };

      console.log('   Order data prepared - sending filenames to backend');

      console.log('\n📡 SENDING TO BACKEND');
      console.log('   Endpoint:', `${API_URL}/api/placeorder`);

      const res = await axios.post(`${API_URL}/api/placeorder`, orderData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      });

      console.log('   ✅ Response received:', res.status);

      if (res.status === 201 && res.data.success) {
        console.log('='.repeat(60));
        console.log('🎉 ORDER PLACED SUCCESSFULLY');
        console.log('='.repeat(60) + '\n');

        Alert.alert(
          '🎉 Order Placed Successfully!',
          `Your stitching order has been placed.\n\nOrder ID: ${res.data.order._id}\nTotal: ₨${orderData.totalPrice}\n\nThe tailor will review your order soon.`,
          [
            {
              text: 'Go to Home',
              onPress: () =>
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'MainTabs', params: { screen: 'Home' } }],
                }),
            },
          ],
        );
      } else {
        throw new Error('Unexpected response from server');
      }
    } catch (err) {
      console.error('\n' + '='.repeat(60));
      console.error('❌ ORDER PLACEMENT FAILED');
      console.error('='.repeat(60));
      console.error('Error:', err.message);
      console.error('='.repeat(60) + '\n');

      let errorTitle = 'Order Failed';
      let errorMessage = '';

      if (err.message === 'Network Error') {
        errorTitle = '🌐 Network Error';
        errorMessage = `Cannot connect to server.\n\nServer: ${API_URL}\n\nPlease check:\n• Backend server is running\n• You're on the same network\n• Firewall settings`;
      } else if (
        err.code === 'ECONNABORTED' ||
        err.message.includes('timeout')
      ) {
        errorTitle = '⏱️ Timeout Error';
        errorMessage =
          'Request took too long. Please check your internet connection and try again.';
      } else if (err.response?.status === 401) {
        errorTitle = '🔐 Authentication Error';
        errorMessage = 'Your session has expired. Please log in again.';
        await AsyncStorage.removeItem('token');
        Alert.alert(errorTitle, errorMessage, [
          { text: 'OK', onPress: () => navigation.navigate('Login') },
        ]);
        return;
      } else if (err.response?.status === 400) {
        errorTitle = '⚠️ Invalid Data';
        errorMessage =
          err.response.data?.error ||
          'Please check all required fields are filled correctly.';
      } else if (err.response?.status === 500) {
        errorTitle = '🔧 Server Error';
        errorMessage =
          err.response.data?.error ||
          'Something went wrong on the server. Please try again.';
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message !== 'User cancelled due to upload failure') {
        errorMessage =
          err.message || 'An unexpected error occurred. Please try again.';
      }

      if (errorMessage) {
        Alert.alert(errorTitle, errorMessage);
      }
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const emailValid = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const phoneValid = phone => /^\+92\d{10}$/.test(phone.trim());

  const loadSavedMeasurements = async () => {
    try {
      setLoadingMeasurements(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const { data } = await axios.get(`${API_URL}/api/getMeasurements`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      if (
        data.status === 'ok' &&
        Array.isArray(data.data) &&
        data.data.length > 0
      ) {
        const latestMeasurement = data.data[0];
        setSavedMeasurements(latestMeasurement.measurements);
        setMeasurements(prev => prev || latestMeasurement.measurements);
      }
    } catch (err) {
      console.error('Failed to load saved measurements:', err);
    } finally {
      setLoadingMeasurements(false);
    }
  };

  // Format measurement name for display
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
    };
    return names[key] || key;
  };

  // Specialization rendering
  const renderSpecializations = specObj => {
    if (!specObj) return null;
    return Object.entries(specObj)
      .filter(([_, specDetails]) => specDetails?.active)
      .map(([specName, specDetails]) => (
        <View key={specName} style={styles.specBlock}>
          <Text style={styles.specTitle}>{specName}</Text>
          {specDetails.genders &&
            Object.entries(specDetails.genders)
              .filter(([_, genderDetails]) => genderDetails?.active)
              .map(([genderName, genderDetails]) => (
                <View key={genderName} style={styles.genderRow}>
                  <Text style={styles.genderName}>{genderName}</Text>
                  <View style={styles.tiers}>
                    {genderDetails.urgent && (
                      <TouchableOpacity
                        style={[
                          styles.tierBtn,
                          selectedOption?.spec === specName &&
                            selectedOption?.gender === genderName &&
                            selectedOption?.tier === 'urgent' &&
                            styles.tierSelected,
                        ]}
                        onPress={() =>
                          setSelectedOption({
                            spec: specName,
                            gender: genderName,
                            tier: 'urgent',
                            days: genderDetails.urgent.days,
                            price: genderDetails.urgent.price,
                          })
                        }
                      >
                        <Text style={styles.tierText}>
                          ⚡ Urgent: {genderDetails.urgent.days ?? 'N/A'} days,{' '}
                          {genderDetails.urgent.price ?? 'N/A'} PKR
                        </Text>
                      </TouchableOpacity>
                    )}
                    {genderDetails.standard && (
                      <TouchableOpacity
                        style={[
                          styles.tierBtn,
                          selectedOption?.spec === specName &&
                            selectedOption?.gender === genderName &&
                            selectedOption?.tier === 'standard' &&
                            styles.tierSelected,
                        ]}
                        onPress={() =>
                          setSelectedOption({
                            spec: specName,
                            gender: genderName,
                            tier: 'standard',
                            days: genderDetails.standard.days,
                            price: genderDetails.standard.price,
                          })
                        }
                      >
                        <Text style={styles.tierText}>
                          ⏳ Standard: {genderDetails.standard.days ?? 'N/A'}{' '}
                          days, {genderDetails.standard.price ?? 'N/A'} PKR
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
        </View>
      ));
  };

  // AI: Upload image to backend for analysis
  const uploadToAI = async (uri, heightCm) => {
    try {
      setUploading(true);
      setScanImage(uri);

      const form = new FormData();
      form.append('image', {
        uri,
        type: 'image/jpeg',
        name: 'body-scan.jpg',
      });
      if (heightCm) form.append('heightCm', String(heightCm));

      const res = await fetch(`${API_URL}/api/measurements/analyze`, {
        method: 'POST',
        body: form,
        headers: { Accept: 'application/json' },
      });

      const json = await res.json();
      setUploading(false);

      if (!res.ok || !json.success) {
        Alert.alert('AI Error', json.error || 'Failed to analyze image');
        return;
      }

      if (json.measurements) {
        setMeasurements(json.measurements);
        Alert.alert(
          'Measurements Extracted! ✓',
          'AI has analyzed your image. Review and edit if needed.',
        );
      } else {
        Alert.alert('No Detection', 'Try again with a clear full-body photo.');
      }
    } catch (err) {
      setUploading(false);
      console.error(err);
      Alert.alert('Upload Error', err.message || 'Failed to call AI service');
    }
  };

  // Modal actions
  const openGalleryForScan = async () => {
    setModalVisible(false);
    const result = await ImagePicker.launchImageLibrary({
      mediaType: 'photo',
      quality: 1,
    });

    if (result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      Alert.prompt(
        'Optional: Your Height (cm)',
        'Enter your height to improve accuracy (or skip)',
        [
          { text: 'Skip', onPress: () => uploadToAI(uri) },
          {
            text: 'Submit',
            onPress: height => uploadToAI(uri, parseFloat(height)),
          },
        ],
        'plain-text',
      );
    }
  };

  const openCameraForScan = () => {
    setModalVisible(false);
    navigation.navigate('PoseScanner');
  };

  // Update individual measurement
  const updateMeasurement = (key, value) => {
    setMeasurements(prev => ({
      ...prev,
      [key]: parseFloat(value) || 0,
    }));
  };

  // Example size charts
  const sizeCharts = {
    XS: {
      'Chest / Bust': 32,
      Waist: 26,
      Hips: 34,
      'Shoulder width': 14,
      'Sleeve length': 22,
      'Shirt / Dress length': 36,
      'Trouser length': 38,
      'Bottom width': 12,
    },
    S: {
      'Chest / Bust': 34,
      Waist: 28,
      Hips: 36,
      'Shoulder width': 15,
      'Sleeve length': 23,
      'Shirt / Dress length': 38,
      'Trouser length': 40,
      'Bottom width': 13,
    },
    M: {
      'Chest / Bust': 36,
      Waist: 30,
      Hips: 38,
      'Shoulder width': 16,
      'Sleeve length': 24,
      'Shirt / Dress length': 40,
      'Trouser length': 42,
      'Bottom width': 14,
    },
    L: {
      'Chest / Bust': 38,
      Waist: 32,
      Hips: 40,
      'Shoulder width': 17,
      'Sleeve length': 25,
      'Shirt / Dress length': 42,
      'Trouser length': 44,
      'Bottom width': 15,
    },
  };

  // Rendering step UI
  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <ScrollView style={styles.form}>
            <Text style={styles.heading}>Step 1: Styling</Text>

            <Text style={styles.label}>Upload Fabric Image & Enter Length</Text>
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => pickImage('fabric')}
            >
              <Text style={styles.uploadText}>
                {fabricImage
                  ? '✓ Change Fabric Image'
                  : '📷 Upload Fabric Image'}
              </Text>
            </TouchableOpacity>
            {fabricImage && (
              <Image
                source={{ uri: buildImageUrl(fabricImage) }}
                style={styles.previewImg}
              />
            )}

            <TextInput
              style={styles.input}
              value={fabricLength}
              onChangeText={setFabricLength}
              placeholder="Fabric length in meters (e.g., 2.5)"
              keyboardType="numeric"
            />

            <Text style={styles.label}>Add Your Styling Images</Text>
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => pickImage('style')}
            >
              <Text style={styles.uploadText}>+ Add Styling Image</Text>
            </TouchableOpacity>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {styleImages.map((filename, idx) => (
                <Image
                  key={idx}
                  source={{ uri: buildImageUrl(filename) }}
                  style={styles.previewImg}
                />
              ))}
            </ScrollView>

            {tailor?.workImages?.length > 0 && (
              <>
                <Text style={styles.subheading}>Tailor's Sample Work</Text>
                <Text style={styles.helperText}>
                  Tap to select styles you like
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {tailor.workImages.map((img, idx) => {
                    const selected = selectedSampleWork.includes(img);
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() =>
                          setSelectedSampleWork(prev =>
                            selected
                              ? prev.filter(i => i !== img)
                              : [...prev, img],
                          )
                        }
                      >
                        <Image
                          source={{ uri: img }}
                          style={[
                            styles.previewImg,
                            selected && styles.selectedImage,
                          ]}
                        />
                        {selected && (
                          <View style={styles.selectedBadge}>
                            <Text style={styles.selectedBadgeText}>✓</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            <Text style={styles.label}>Select Specialization</Text>
            {renderSpecializations(tailor?.specializations)}

            <Text style={styles.label}>Additional Notes</Text>
            <TextInput
              style={styles.textArea}
              multiline
              value={notes}
              onChangeText={setNotes}
              placeholder="Describe your style preferences, special requests, etc."
            />
          </ScrollView>
        );

      case 2:
        return (
          <ScrollView style={styles.form}>
            <Text style={styles.heading}>Step 2: Measurements</Text>

            {/* AI Scanner Button */}
            {!measurements && (
              <View style={styles.aiScannerPromo}>
                <Text style={styles.aiPromoTitle}>✨ Try AI Body Scanner</Text>
                <Text style={styles.aiPromoText}>
                  Get accurate measurements instantly using AI pose detection
                </Text>
                <TouchableOpacity
                  style={styles.aiScannerBtnLarge}
                  onPress={() =>
                    navigation.navigate('ImageMeasurement', {
                      onMeasurementsComplete: newMeasurements => {
                        setMeasurements(newMeasurements);
                        Alert.alert(
                          'Measurements Ready! ✓',
                          'Your body measurements have been calculated and saved.',
                        );
                      },
                    })
                  }
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.aiScannerBtnText}>
                      📸 New AI Scanner
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={styles.historyBtn}
              onPress={() =>
                navigation.navigate('MeasurementHistory', {
                  onMeasurementSelected: selectedMeasurements => {
                    setMeasurements(selectedMeasurements);
                    Alert.alert(
                      'Measurements Loaded! ✓',
                      'Previous measurements have been loaded.',
                    );
                  },
                })
              }
            >
              <Text style={styles.historyBtnText}>📋 Load from History</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Or Select Standard Size</Text>
            <View style={styles.sizeRow}>
              {['XS', 'S', 'M', 'L'].map(size => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.sizeBtn,
                    selectedSize === size && styles.sizeSelected,
                  ]}
                  onPress={() => {
                    setSelectedSize(size);
                    setMeasurements(sizeCharts[size]);
                  }}
                >
                  <Text
                    style={[
                      styles.sizeBtnText,
                      selectedSize === size && styles.sizeBtnTextSelected,
                    ]}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Measurements Display */}
            {measurements ? (
              <View style={styles.measurementsCard}>
                <View style={styles.measurementsHeader}>
                  <Text style={styles.measurementsTitle}>
                    {scanImage ? '🤖 AI Detected' : '📏 Standard'} Measurements
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setIsEditingMeasurements(!isEditingMeasurements)
                    }
                  >
                    <Text style={styles.editBtn}>
                      {isEditingMeasurements ? '✓ Done' : '✎ Edit'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {Object.entries(measurements).map(([key, value]) => (
                  <View key={key} style={styles.measureRow}>
                    <Text style={styles.measureLabel}>{key}</Text>
                    {isEditingMeasurements ? (
                      <TextInput
                        style={styles.measureInput}
                        value={String(value)}
                        onChangeText={val => updateMeasurement(key, val)}
                        keyboardType="numeric"
                      />
                    ) : (
                      <Text style={styles.measureValue}>{value} cm</Text>
                    )}
                  </View>
                ))}

                {scanImage && (
                  <View style={styles.scanImagePreview}>
                    <Text style={styles.scanImageLabel}>Scanned Image:</Text>
                    <Image
                      source={{ uri: scanImage }}
                      style={styles.scanPreview}
                    />
                  </View>
                )}

                <View style={styles.rescanButtons}>
                  <TouchableOpacity
                    style={styles.rescanBtn}
                    onPress={() =>
                      navigation.navigate('ImageMeasurement', {
                        onMeasurementsComplete: newMeasurements => {
                          setMeasurements(newMeasurements);
                          Alert.alert(
                            'Measurements Updated! ✓',
                            'Your body measurements have been recalculated.',
                          );
                        },
                      })
                    }
                  >
                    <Text style={styles.rescanBtnText}>
                      🔄 Re-scan with New AI
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.noMeasurementsBox}>
                <Text style={styles.noMeasurementsText}>
                  No measurements selected yet
                </Text>
                <Text style={styles.noMeasurementsSubtext}>
                  Choose a standard size or use AI scanner above
                </Text>
              </View>
            )}

            {/* AI Scanner Modal */}
            <Modal visible={isModalVisible} animationType="slide" transparent>
              <View style={modalStyles.modalOverlay}>
                <View style={modalStyles.sheet}>
                  <Text style={modalStyles.modalTitle}>
                    AI Body Measurement Scanner
                  </Text>
                  <Text style={modalStyles.modalSubtitle}>
                    For best results, take a full-body photo with good lighting
                  </Text>

                  <TouchableOpacity
                    style={modalStyles.modalBtn}
                    onPress={openCameraForScan}
                  >
                    <Text style={modalStyles.modalBtnText}>
                      📷 Use Camera (Recommended)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={modalStyles.modalBtn}
                    onPress={openGalleryForScan}
                  >
                    <Text style={modalStyles.modalBtnText}>
                      🖼 Choose from Gallery
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={modalStyles.modalBtnCancel}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={modalStyles.modalBtnCancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          </ScrollView>
        );

      case 3:
        const stitchingPrice = selectedOption?.price || 0;
        const grandTotal = stitchingPrice + COD_FEE;

        return (
          <View style={{ flex: 1 }}>
            {/* Header with user info */}
            <SafeAreaView style={styles.checkoutHeader}>
              <Text style={styles.headerUsername}>{username}</Text>
              <View style={styles.rightSection}>
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    style={styles.profileImage}
                  />
                ) : (
                  <Icon name="person-circle-outline" size={40} color="#333" />
                )}
              </View>
            </SafeAreaView>

            <ScrollView
              style={styles.form}
              contentContainerStyle={{ paddingBottom: 100 }}
            >
              <Text style={styles.heading}>Step 3: Review & Checkout</Text>

              {/* Order Summary */}
              <Text style={styles.sectionTitle}>Order Summary</Text>

              {/* Tailor Information */}
              <View style={styles.summaryCard}>
                <Text style={styles.reviewSectionTitle}>Tailor</Text>
                <Text style={styles.tailorName}>
                  {tailor.username || 'Selected Tailor'}
                </Text>
                {tailor.address && (
                  <Text style={styles.tailorAddress}>{tailor.address}</Text>
                )}
              </View>

              {/* Selected Package */}
              <View style={styles.summaryCard}>
                <Text style={styles.reviewSectionTitle}>Selected Package</Text>
                {selectedOption ? (
                  <View style={styles.packageDetails}>
                    <Text style={styles.packageText}>
                      📦 {selectedOption.spec} · {selectedOption.gender}
                    </Text>
                    <Text style={styles.packageText}>
                      {selectedOption.tier === 'urgent' ? '⚡' : '⏳'}{' '}
                      {selectedOption.tier.charAt(0).toUpperCase() +
                        selectedOption.tier.slice(1)}
                    </Text>
                    <Text style={styles.packagePrice}>
                      ₨{selectedOption.price}
                    </Text>
                    <Text style={styles.packageDays}>
                      Delivery: {selectedOption.days} days
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.missingInfo}>⚠️ No package selected</Text>
                )}
              </View>

              {/* Reference Images - Build URLs for display */}
              {(fabricImage ||
                (styleImages && styleImages.length > 0) ||
                (selectedSampleWork && selectedSampleWork.length > 0)) && (
                <View style={styles.summaryCard}>
                  <Text style={styles.reviewSectionTitle}>
                    Reference Images
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {/* Fabric image */}
                    {fabricImage && (
                      <View style={{ marginRight: 8 }}>
                        <Image
                          source={{ uri: buildImageUrl(fabricImage) }}
                          style={styles.styleThumb}
                        />
                        <Text
                          style={{ fontSize: 11, color: '#666', marginTop: 4 }}
                        >
                          Fabric
                        </Text>
                      </View>
                    )}

                    {/* Style images */}
                    {(styleImages || []).map((filename, idx) => (
                      <View key={`style-${idx}`} style={{ marginRight: 8 }}>
                        <Image
                          source={{ uri: buildImageUrl(filename) }}
                          style={styles.styleThumb}
                        />
                        <Text
                          style={{ fontSize: 11, color: '#666', marginTop: 4 }}
                        >
                          Style {idx + 1}
                        </Text>
                      </View>
                    ))}

                    {/* Sample work (already full URLs) */}
                    {(selectedSampleWork || []).map((url, idx) => (
                      <View key={`sample-${idx}`} style={{ marginRight: 8 }}>
                        <Image
                          source={{ uri: url }}
                          style={styles.styleThumb}
                        />
                        <Text
                          style={{ fontSize: 11, color: '#666', marginTop: 4 }}
                        >
                          Sample {idx + 1}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>

                  {/* Fabric length */}
                  {fabricLength && parseFloat(fabricLength) > 0 && (
                    <Text style={styles.detailText}>
                      📏 Fabric Length: {fabricLength}m
                    </Text>
                  )}
                </View>
              )}

              {/* Measurements */}
              <View style={styles.summaryCard}>
                <Text style={styles.reviewSectionTitle}>Measurements</Text>
                {loadingMeasurements ? (
                  <ActivityIndicator
                    size="small"
                    color="#F7931E"
                    style={{ marginVertical: 10 }}
                  />
                ) : measurements ? (
                  <View>
                    <Text style={styles.reviewText}>
                      ✓{' '}
                      {scanImage
                        ? 'AI-scanned'
                        : savedMeasurements
                        ? 'Saved'
                        : 'Standard'}{' '}
                      measurements
                    </Text>
                    <View style={styles.measurementsDisplay}>
                      {Object.entries(measurements).map(([key, value]) => (
                        <View key={key} style={styles.measurementRow}>
                          <Text style={styles.measurementLabel}>
                            {formatMeasurementName(key)}
                          </Text>
                          <Text style={styles.measurementValue}>
                            {typeof value === 'number'
                              ? value.toFixed(1)
                              : value}{' '}
                            cm
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <View>
                    <Text style={styles.missingInfo}>
                      ⚠️ No measurements provided
                    </Text>
                    <TouchableOpacity
                      style={styles.loadMeasurementsButton}
                      onPress={loadSavedMeasurements}
                    >
                      <Text style={styles.loadMeasurementsButtonText}>
                        📏 Load Saved Measurements
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Additional Notes */}
              {notes && (
                <View style={styles.summaryCard}>
                  <Text style={styles.reviewSectionTitle}>
                    Special Instructions
                  </Text>
                  <Text style={styles.notesText}>{notes}</Text>
                </View>
              )}

              {/* Price Breakdown */}
              <View style={styles.totalsBox}>
                <Row label="Stitching Service" value={`₨${stitchingPrice}`} />
                <Row
                  label="Payment Method (COD)"
                  value={`₨${COD_FEE}`}
                  hint="Cash on Delivery"
                />
                <View style={styles.totalRow}>
                  <Text style={styles.totalText}>Grand Total</Text>
                  <Text style={styles.totalText}>₨{grandTotal}</Text>
                </View>
              </View>

              {/* Contact Information */}
              <Text style={styles.sectionTitle}>Contact Information</Text>
              <View style={styles.card}>
                <LabeledInput
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="example@gmail.com"
                  keyboardType="email-address"
                />
                <LabeledInput
                  label="Username"
                  value={username}
                  editable={false}
                />
                <LabeledInput
                  label="Phone (+92XXXXXXXXXX)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="+923001234567"
                />
              </View>

              {/* Payment Method */}
              <Text style={styles.sectionTitle}>Payment Method</Text>
              <View style={styles.cardRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Icon name="checkbox-outline" size={20} color="#F7931E" />
                  <Text style={{ marginLeft: 8, fontWeight: '600' }}>
                    Cash on Delivery (₨{COD_FEE})
                  </Text>
                </View>
              </View>

              {/* Shipping Address */}
              <Text style={styles.sectionTitle}>Shipping Address</Text>
              <View style={styles.card}>
                <LabeledInput
                  label="Full Name"
                  value={shipping.fullName}
                  onChangeText={text =>
                    setShipping({ ...shipping, fullName: text })
                  }
                  placeholder="John Doe"
                />
                <LabeledInput
                  label="Address Line 1"
                  value={shipping.addressLine1}
                  onChangeText={text =>
                    setShipping({ ...shipping, addressLine1: text })
                  }
                  placeholder="Street address"
                />
                <LabeledInput
                  label="Address Line 2 (Optional)"
                  value={shipping.addressLine2}
                  onChangeText={text =>
                    setShipping({ ...shipping, addressLine2: text })
                  }
                  placeholder="Apartment, suite, etc."
                />
                <LabeledInput
                  label="City"
                  value={shipping.city}
                  onChangeText={text =>
                    setShipping({ ...shipping, city: text })
                  }
                  placeholder="Lahore"
                />
                <LabeledInput
                  label="Postal Code"
                  value={shipping.postalCode}
                  onChangeText={text =>
                    setShipping({ ...shipping, postalCode: text })
                  }
                  placeholder="54000"
                  keyboardType="numeric"
                />
              </View>

              {/* Billing Address */}
              <Text style={styles.sectionTitle}>Billing Address</Text>
              <TouchableOpacity
                onPress={() => setBillingSameAsShipping(b => !b)}
                style={styles.checkboxRow}
              >
                <Icon
                  name={
                    billingSameAsShipping
                      ? 'checkbox-outline'
                      : 'square-outline'
                  }
                  size={22}
                  color="#F7931E"
                />
                <Text style={{ marginLeft: 8 }}>Same as shipping address</Text>
              </TouchableOpacity>
              {!billingSameAsShipping && (
                <View style={styles.card}>
                  <LabeledInput
                    label="Full Name"
                    value={billing.fullName}
                    onChangeText={text =>
                      setBilling({ ...billing, fullName: text })
                    }
                    placeholder="John Doe"
                  />
                  <LabeledInput
                    label="Address Line 1"
                    value={billing.addressLine1}
                    onChangeText={text =>
                      setBilling({ ...billing, addressLine1: text })
                    }
                    placeholder="Street address"
                  />
                  <LabeledInput
                    label="Address Line 2 (Optional)"
                    value={billing.addressLine2}
                    onChangeText={text =>
                      setBilling({ ...billing, addressLine2: text })
                    }
                    placeholder="Apartment, suite, etc."
                  />
                  <LabeledInput
                    label="City"
                    value={billing.city}
                    onChangeText={text =>
                      setBilling({ ...billing, city: text })
                    }
                    placeholder="Lahore"
                  />
                  <LabeledInput
                    label="Postal Code"
                    value={billing.postalCode}
                    onChangeText={text =>
                      setBilling({ ...billing, postalCode: text })
                    }
                    placeholder="54000"
                    keyboardType="numeric"
                  />
                </View>
              )}

              {/* Place Order Button */}
              <TouchableOpacity
                style={[
                  styles.placeOrderBtn,
                  (!selectedOption || !measurements || isPlacingOrder) &&
                    styles.placeOrderBtnDisabled,
                ]}
                onPress={() => {
                  if (!selectedOption || !measurements) {
                    Alert.alert(
                      'Incomplete Order',
                      'Please complete all required steps',
                    );
                    return;
                  }
                  placeOrder();
                }}
                disabled={!selectedOption || !measurements || isPlacingOrder}
              >
                {isPlacingOrder ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.placeOrderBtnText}>
                    Place Order (₨{grandTotal})
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Progress indicator */}
      <View style={styles.progressBar}>
        {[1, 2, 3].map(s => (
          <View
            key={s}
            style={[
              styles.progressStep,
              step >= s && styles.progressStepActive,
            ]}
          />
        ))}
      </View>

      {renderStep()}

      {/* Navigation buttons - hide on step 3 */}
      {step !== 3 && (
        <View style={styles.stepNav}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={() => setStep(step - 1)}
            >
              <Text style={styles.navText}>← Back</Text>
            </TouchableOpacity>
          )}
          {step < 3 && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={() => setStep(step + 1)}
            >
              <Text style={styles.navText}>Next →</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

// Helper Components
function LabeledInput({ label, ...props }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
        {label}
      </Text>
      <TextInput
        {...props}
        style={[
          {
            borderWidth: 1,
            borderColor: '#ddd',
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            backgroundColor: props.editable === false ? '#f3f3f3' : '#fff',
          },
          props.style,
        ]}
      />
    </View>
  );
}

function Row({ label, value, hint }) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const modalStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#fff',
    padding: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    color: '#222',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  modalBtn: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F7931E',
    alignItems: 'center',
    marginVertical: 6,
  },
  modalBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  modalBtnCancel: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    marginTop: 6,
  },
  modalBtnCancelText: {
    color: '#666',
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  progressBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  progressStep: {
    flex: 1,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
  },
  progressStepActive: {
    backgroundColor: '#F7931E',
  },
  form: { flex: 1, padding: 16 },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#F7931E',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
    color: '#111',
  },
  subheading: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 4,
    color: '#444',
  },
  helperText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  label: { fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#444' },
  uploadBtn: {
    backgroundColor: '#F7931E',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 8,
  },
  uploadText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  previewImg: { width: 100, height: 100, borderRadius: 10, margin: 6 },
  selectedImage: {
    borderWidth: 3,
    borderColor: '#F7931E',
  },
  selectedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#F7931E',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
    fontSize: 15,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    height: 100,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  specBlock: { marginVertical: 10 },
  specTitle: { fontWeight: '700', fontSize: 16, marginBottom: 6 },
  genderRow: { marginVertical: 8 },
  genderName: { fontWeight: '600', fontSize: 15 },
  tiers: { marginTop: 6 },
  tierBtn: {
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginVertical: 4,
  },
  tierSelected: { backgroundColor: '#F7931E' },
  tierText: { color: '#333', fontSize: 14 },
  aiScannerPromo: {
    backgroundColor: '#FFF7F0',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#F7931E',
    borderStyle: 'dashed',
  },
  aiPromoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F7931E',
    marginBottom: 8,
  },
  aiPromoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  aiScannerBtnLarge: {
    backgroundColor: '#F7931E',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  aiScannerBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  sizeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
    gap: 10,
  },
  sizeBtn: {
    borderWidth: 2,
    borderColor: '#ddd',
    padding: 14,
    borderRadius: 10,
    minWidth: 70,
    alignItems: 'center',
  },
  sizeSelected: {
    backgroundColor: '#F7931E',
    borderColor: '#F7931E',
  },
  sizeBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#444',
  },
  sizeBtnTextSelected: {
    color: '#fff',
  },
  measurementsCard: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  measurementsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  measurementsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222',
  },
  editBtn: {
    color: '#F7931E',
    fontWeight: '600',
    fontSize: 15,
  },
  measureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  measureLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#444',
    flex: 1,
  },
  measureValue: {
    fontSize: 15,
    color: '#666',
  },
  measureInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 8,
    borderRadius: 6,
    width: 80,
    textAlign: 'center',
  },
  scanImagePreview: {
    marginTop: 16,
    alignItems: 'center',
  },
  scanImageLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#666',
  },
  scanPreview: {
    width: 120,
    height: 160,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  rescanButtons: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  rescanBtn: {
    flex: 1,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F7931E',
  },
  rescanBtnText: {
    color: '#F7931E',
    fontWeight: '600',
    fontSize: 12,
  },
  historyBtn: {
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 16,
  },
  historyBtnText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 14,
  },
  noMeasurementsBox: {
    padding: 24,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    alignItems: 'center',
  },
  noMeasurementsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  noMeasurementsSubtext: {
    fontSize: 14,
    color: '#999',
  },
  checkoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fafafa',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  headerUsername: { fontSize: 16, fontWeight: '600', color: '#333' },
  rightSection: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profileImage: { width: 40, height: 40, borderRadius: 20 },
  summaryCard: {
    backgroundColor: '#fafafa',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  reviewSectionTitle: {
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  tailorName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F7931E',
  },
  tailorAddress: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  packageDetails: {
    marginTop: 4,
  },
  packageText: {
    fontSize: 15,
    fontWeight: '600',
    marginVertical: 2,
  },
  packageDays: {
    color: '#444',
    marginTop: 4,
  },
  packagePrice: {
    fontSize: 18,
    fontWeight: '700',
    marginVertical: 4,
    color: '#F7931E',
  },
  detailText: {
    fontSize: 14,
    color: '#444',
    marginTop: 8,
    fontWeight: '500',
  },
  styleThumb: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
    marginTop: 8,
  },
  missingInfo: {
    color: '#FF3B30',
    fontWeight: '600',
    fontSize: 14,
  },
  reviewText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#34C759',
    marginBottom: 12,
  },
  measurementsDisplay: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  measurementLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  measurementValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F7931E',
  },
  loadMeasurementsButton: {
    backgroundColor: '#F7931E',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  loadMeasurementsButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  notesText: {
    fontSize: 14,
    color: '#444',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  totalsBox: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
    alignItems: 'center',
  },
  rowLabel: { fontSize: 14, color: '#333', fontWeight: '500' },
  rowHint: { fontSize: 12, color: '#999' },
  rowValue: { fontSize: 14, fontWeight: '600' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 8,
  },
  totalText: { fontSize: 16, fontWeight: '800' },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
  },
  cardRow: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  placeOrderBtn: {
    backgroundColor: '#F7931E',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 30,
  },
  placeOrderBtnDisabled: {
    backgroundColor: '#FFD4A3',
  },
  placeOrderBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  stepNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#eee',
  },
  navBtn: {
    padding: 10,
  },
  navText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F7931E',
  },
});
