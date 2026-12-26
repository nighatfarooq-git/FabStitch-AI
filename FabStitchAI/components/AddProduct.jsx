import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { ThemeContext } from './ThemeContext';
import * as ImagePicker from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const AddProduct = ({ route, navigation }) => {
  const { storeId } = route.params;
  const { darkMode } = useContext(ThemeContext);
  const styles = getStyles(darkMode);

  const editingProduct = route.params?.product || null;

  const [userId, setUserId] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [stitched, setStitched] = useState('stitched');
  const [price, setPrice] = useState('');
  const [pricePerMeter, setPricePerMeter] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [extraInfo, setExtraInfo] = useState('');
  const [images, setImages] = useState([]);
  const [sizes, setSizes] = useState(() =>
    SIZES.reduce((acc, s) => ({ ...acc, [s]: false }), {}),
  );
  const [quantities, setQuantities] = useState({});
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const id = await AsyncStorage.getItem('userId');
      setUserId(id || '');
      setLoadingUser(false);
    };
    loadUser();
  }, []);

  useEffect(() => {
    if (!editingProduct) return;

    setUserId(editingProduct.userId || '');
    setDescription(editingProduct.description || '');
    setColor(editingProduct.color || '');
    setStitched(editingProduct.stitched || 'stitched');
    setDeliveryTime(editingProduct.deliveryTime?.toString() || '');
    setExtraInfo(editingProduct.extraInfo || '');

    if (editingProduct.stitched === 'stitched') {
      setPrice(editingProduct.stitchedData?.price?.toString() || '');
      const sz = {};
      (editingProduct.stitchedData?.sizes || []).forEach(s => (sz[s] = true));
      setSizes(prev => ({ ...prev, ...sz }));
      setQuantities(editingProduct.stitchedData?.quantities || {});
    } else {
      setPricePerMeter(
        editingProduct.unstitchedData?.pricePerMeter?.toString() || '',
      );
    }

    if (editingProduct.images) {
      const fullImages = editingProduct.images.map(img => ({
        uri: img.startsWith('http') ? img : `${API_URL}/product_uploads/${img}`,
      }));
      setImages(fullImages);
    }
  }, [editingProduct]);

  const pickImages = () => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 0 },
      res => {
        if (!res.didCancel && !res.errorCode) {
          setImages(prev => [...prev, ...res.assets]);
        }
      },
    );
  };

  const removeImage = idx => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (loadingUser) {
      Alert.alert('Please wait', 'Loading user data...');
      return;
    }
    if (!userId) {
      Alert.alert('Error', 'User ID missing.');
      return;
    }

    // Validation
    const missing = [];
    if (!description) missing.push('Description');
    if (!color) missing.push('Color');
    if (!deliveryTime) missing.push('Delivery Time');
    if (stitched === 'stitched' && !price) missing.push('Price');
    if (stitched === 'unstitched' && !pricePerMeter)
      missing.push('Price per Meter');

    if (missing.length > 0) {
      Alert.alert('Missing Fields', `Please fill:\n${missing.join('\n')}`);
      return;
    }

    // Validate price doesn't contain comma
    if (stitched === 'stitched' && price.includes(',')) {
      Alert.alert(
        'Invalid Price',
        'Price should not contain commas. Please use numbers only (e.g., 1000 not 1,000)',
      );
      return;
    }

    if (stitched === 'unstitched' && pricePerMeter.includes(',')) {
      Alert.alert(
        'Invalid Price',
        'Price per meter should not contain commas. Please use numbers only (e.g., 1000 not 1,000)',
      );
      return;
    }

    const deliveryDays = Number(deliveryTime);
    if (
      isNaN(deliveryDays) ||
      deliveryDays < 3 ||
      deliveryDays > 30 ||
      !Number.isInteger(deliveryDays)
    ) {
      Alert.alert(
        'Invalid Delivery Time',
        'Delivery time must be a whole number between 3 and 10 days.',
      );
      return;
    }

    const token = await AsyncStorage.getItem('token');
    const formData = new FormData();

    formData.append('storeId', storeId);
    formData.append('description', description);
    formData.append('color', color);
    formData.append('stitched', stitched);
    formData.append('deliveryTime', deliveryTime);
    formData.append('extraInfo', extraInfo);

    if (stitched === 'stitched') {
      const selectedSizes = Object.keys(sizes).filter(s => sizes[s]);
      formData.append('sizes', JSON.stringify(selectedSizes));
      formData.append('quantities', JSON.stringify(quantities));
      formData.append('price', price);
    } else {
      formData.append('pricePerMeter', pricePerMeter);
    }

    images.forEach((img, idx) => {
      if (!img.uri.startsWith('http')) {
        formData.append('images', {
          uri: img.uri,
          name: `product${idx}.jpg`,
          type: img.type || 'image/jpeg',
        });
      }
    });

    try {
      const endpoint = editingProduct
        ? `${API_URL}/api/products/${editingProduct._id}`
        : `${API_URL}/api/products`;
      const method = editingProduct ? 'put' : 'post';

      const res = await axios[method](endpoint, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert(
        'Success',
        editingProduct ? 'Product updated!' : 'Product created!',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      console.error(err.response?.data || err.message);
      Alert.alert('Error', err.response?.data?.error || 'Submission failed.');
    }
  };

  return (
    <ScrollView style={styles.page} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.heading}>
          {editingProduct ? 'Edit Product' : 'Add New Product'}
        </Text>
        <Text style={styles.subtitle}>
          Fill in the details below to {editingProduct ? 'update' : 'create'}{' '}
          your product
        </Text>
      </View>

      <View style={styles.card}>
        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Description <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your product..."
            placeholderTextColor={darkMode ? '#888' : '#aaa'}
            multiline
          />
        </View>

        {/* Color */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Color <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            value={color}
            onChangeText={setColor}
            placeholder="e.g., Red, Blue, Green"
            placeholderTextColor={darkMode ? '#888' : '#aaa'}
          />
        </View>

        {/* Product Type */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Product Type <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.toggleContainer}>
            {['stitched', 'unstitched'].map(t => (
              <TouchableOpacity
                key={t}
                onPress={() => setStitched(t)}
                style={[
                  styles.toggleBtn,
                  stitched === t && styles.toggleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    stitched === t && styles.toggleTextActive,
                  ]}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {stitched === 'stitched' ? (
          <>
            {/* Price for Stitched */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Price (PKR) <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
                placeholder="e.g., 2500"
                placeholderTextColor={darkMode ? '#888' : '#aaa'}
              />
              <Text style={styles.hint}>Enter price without commas</Text>
            </View>

            {/* Sizes */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Available Sizes <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.sizeGrid}>
                {SIZES.map(s => (
                  <TouchableOpacity
                    key={s}
                    onPress={() =>
                      setSizes(prev => ({ ...prev, [s]: !prev[s] }))
                    }
                    style={[styles.sizeChip, sizes[s] && styles.sizeChipActive]}
                  >
                    <Text
                      style={[
                        styles.sizeText,
                        sizes[s] && styles.sizeTextActive,
                      ]}
                    >
                      {s}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Quantities */}
            {Object.keys(sizes)
              .filter(s => sizes[s])
              .map(s => (
                <View key={s} style={styles.inputGroup}>
                  <Text style={styles.label}>Quantity for Size {s}</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={quantities[s]?.toString() || ''}
                    onChangeText={val =>
                      setQuantities(prev => ({
                        ...prev,
                        [s]: Number(val),
                      }))
                    }
                    placeholder="Enter quantity"
                    placeholderTextColor={darkMode ? '#888' : '#aaa'}
                  />
                </View>
              ))}
          </>
        ) : (
          <>
            {/* Price per Meter for Unstitched */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Price per Meter (PKR) <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={pricePerMeter}
                onChangeText={setPricePerMeter}
                placeholder="e.g., 500"
                placeholderTextColor={darkMode ? '#888' : '#aaa'}
              />
              <Text style={styles.hint}>Enter price without commas</Text>
            </View>
          </>
        )}

        {/* Delivery Time */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Delivery Time (days) <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={deliveryTime}
            onChangeText={setDeliveryTime}
            placeholder="e.g., 7"
            placeholderTextColor={darkMode ? '#888' : '#aaa'}
          />
          <Text style={styles.hint}>Enter number of days (3-10)</Text>
        </View>

        {/* Extra Info */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Additional Information</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={extraInfo}
            onChangeText={setExtraInfo}
            placeholder="Any extra details about the product..."
            placeholderTextColor={darkMode ? '#888' : '#aaa'}
            multiline
          />
        </View>

        {/* Product Images */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Product Images <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImages}>
            <Text style={styles.uploadBtnText}>📷 Add Images</Text>
          </TouchableOpacity>

          {images.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imageScroll}
            >
              {images.map((img, idx) => (
                <View key={idx} style={styles.imageWrapper}>
                  <Image
                    source={{ uri: img.uri }}
                    style={styles.productImage}
                  />
                  <TouchableOpacity
                    style={styles.removeImageBtn}
                    onPress={() => removeImage(idx)}
                  >
                    <Text style={styles.removeImageText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <Text style={styles.submitText}>
              {editingProduct ? '✓ Update Product' : '✓ Create Product'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

export default AddProduct;

const getStyles = darkMode =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: darkMode ? '#0f0f0f' : '#f5f5f5',
    },
    header: {
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 15,
    },
    heading: {
      fontSize: 28,
      fontWeight: '700',
      color: '#F7931E',
      marginBottom: 5,
    },
    subtitle: {
      fontSize: 14,
      color: darkMode ? '#aaa' : '#666',
    },
    card: {
      backgroundColor: darkMode ? '#1a1a1a' : '#ffffff',
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
      padding: 20,
      marginTop: 10,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
      elevation: 5,
    },
    inputGroup: {
      marginBottom: 20,
    },
    label: {
      fontSize: 15,
      fontWeight: '600',
      color: darkMode ? '#e0e0e0' : '#333',
      marginBottom: 8,
    },
    required: {
      color: '#FF3B30',
    },
    input: {
      backgroundColor: darkMode ? '#252525' : '#f9f9f9',
      borderRadius: 12,
      padding: 14,
      fontSize: 15,
      color: darkMode ? '#fff' : '#333',
      borderWidth: 1.5,
      borderColor: darkMode ? '#333' : '#e0e0e0',
    },
    textArea: {
      height: 100,
      textAlignVertical: 'top',
    },
    hint: {
      fontSize: 12,
      color: darkMode ? '#888' : '#999',
      marginTop: 5,
    },
    toggleContainer: {
      flexDirection: 'row',
      backgroundColor: darkMode ? '#252525' : '#f0f0f0',
      borderRadius: 12,
      padding: 4,
    },
    toggleBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: 'center',
    },
    toggleBtnActive: {
      backgroundColor: '#F7931E',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
    },
    toggleText: {
      fontSize: 15,
      fontWeight: '600',
      color: darkMode ? '#888' : '#666',
    },
    toggleTextActive: {
      color: '#fff',
    },
    sizeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    sizeChip: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 20,
      backgroundColor: darkMode ? '#252525' : '#f0f0f0',
      borderWidth: 1.5,
      borderColor: darkMode ? '#333' : '#e0e0e0',
    },
    sizeChipActive: {
      backgroundColor: '#FDE7D2',
      borderColor: '#F7931E',
    },
    sizeText: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#888' : '#666',
    },
    sizeTextActive: {
      color: '#F7931E',
    },
    uploadBtn: {
      backgroundColor: '#F7931E',
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    uploadBtnText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    imageScroll: {
      marginTop: 15,
    },
    imageWrapper: {
      position: 'relative',
      marginRight: 12,
    },
    productImage: {
      width: 120,
      height: 120,
      borderRadius: 12,
    },
    removeImageBtn: {
      position: 'absolute',
      top: -8,
      right: -8,
      backgroundColor: '#FF3B30',
      width: 28,
      height: 28,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 3,
    },
    removeImageText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 10,
    },
    cancelBtn: {
      flex: 1,
      backgroundColor: darkMode ? '#252525' : '#f0f0f0',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: darkMode ? '#333' : '#e0e0e0',
    },
    cancelText: {
      color: darkMode ? '#fff' : '#333',
      fontSize: 16,
      fontWeight: '600',
    },
    submitBtn: {
      flex: 1,
      backgroundColor: '#4CD964',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      shadowColor: '#4CD964',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    submitText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
  });
