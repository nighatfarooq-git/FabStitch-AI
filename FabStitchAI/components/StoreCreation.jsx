// screens/StoreCreation.jsx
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
  Platform,
} from 'react-native';
import { ThemeContext } from './ThemeContext';
import * as ImagePicker from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import { LinearGradient } from 'react-native-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/MaterialIcons';

const StoreCreation = ({ route, navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const styles = getStyles(darkMode);

  // autofill
  const [userId, setUserId] = useState('');
  const [username, setUsername] = useState('');
  const [loadingUser, setLoadingUser] = useState(true);

  // personal
  const [fathersName, setFathersName] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [cnicImage, setCnicImage] = useState(null);

  // store
  const [storeName, setStoreName] = useState('');
  const [storeAddressType, setStoreAddressType] = useState('shop');
  const [storeAddress, setStoreAddress] = useState('');
  const [businessLicense, setBusinessLicense] = useState(null);
  const [storeIntro, setStoreIntro] = useState('');
  const [storeBanner, setStoreBanner] = useState(null);
  const [storeLogo, setStoreLogo] = useState(null);

  const editingStore = route.params?.store || null;

  // load user data
  useEffect(() => {
    const loadUser = async () => {
      const id = await AsyncStorage.getItem('userId');
      const name = await AsyncStorage.getItem('userUsername');
      setUserId(id || '');
      setUsername(name || '');
      setLoadingUser(false);
    };
    loadUser();
  }, []);

  // keep whatsapp same as phone if checked
  useEffect(() => {
    if (sameAsPhone) setWhatsappNumber(phoneNumber);
  }, [sameAsPhone, phoneNumber]);

  // Prefill if editingStore
  useEffect(() => {
    if (!editingStore?._id) return;

    const fetchStore = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        const uid = await AsyncStorage.getItem('userId');
        const res = await axios.get(
          `${API_URL}/api/stores/${editingStore._id}/${uid}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const data = res.data;

        setUserId(data.userId || '');
        setUsername(data.username || '');
        setFathersName(data.fathersName || '');
        setAddress(data.address || '');

        setPhoneNumber(data.phoneNumber || '');
        setWhatsappNumber(data.whatsappNumber || '');
        setSameAsPhone(data.whatsappNumber === data.phoneNumber);

        setDateOfBirth(data.dateOfBirth || '');
        setStoreName(data.storeName || '');
        setStoreAddressType(data.storeAddressType || 'home');
        setStoreAddress(data.storeAddress || '');
        setStoreIntro(data.storeIntro || '');

        if (data.cnicImage) setCnicImage({ uri: data.cnicImage });
        if (data.storeBanner) setStoreBanner({ uri: data.storeBanner });
        if (data.storeLogo) setStoreLogo({ uri: data.storeLogo });
        if (data.businessLicense)
          setBusinessLicense({ uri: data.businessLicense });
      } catch (err) {
        console.error(
          'Error fetching store details:',
          err.response?.data || err.message,
        );
      }
    };

    fetchStore();
  }, [editingStore]);

  // Handle date picker
  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setDateOfBirth(formattedDate);
    }
  };

  // image picker helper
  const pickSingle = setter => {
    ImagePicker.launchImageLibrary({ mediaType: 'photo' }, res => {
      if (!res.didCancel && !res.errorCode) setter(res.assets[0]);
    });
  };

  // validation
  const validate = () => {
    const errors = [];
    if (!username) errors.push('Username missing');
    if (!fathersName) errors.push("Father's name is required");
    if (!address) errors.push('Home address is required');

    const phoneRegex = /^\+92\d{10}$/;
    if (!phoneNumber || !phoneRegex.test(phoneNumber))
      errors.push('Phone must be +92 followed by 10 digits');
    if (!whatsappNumber || !phoneRegex.test(whatsappNumber))
      errors.push('WhatsApp must be +92 followed by 10 digits');

    const dobRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dobRegex.test(dateOfBirth)) {
      errors.push('Date of birth must be in YYYY-MM-DD format');
    } else {
      const y = Number(dateOfBirth.slice(0, 4));
      if (!y || y >= 2005) errors.push('Year of birth must be before 2005');
    }

    if (!cnicImage) errors.push('CNIC image is required');
    if (!storeName) errors.push('Store name is required');
    if (!storeAddressType) errors.push('Select store type');
    if (!storeAddress) errors.push('Store address is required');
    if (!storeIntro) errors.push('Store introduction is required');
    if (!storeBanner) errors.push('Store banner image is required');
    if (!storeLogo) errors.push('Store logo image is required');
    if (storeAddressType === 'shop' && !businessLicense)
      errors.push('Business license is required for shop type');
    return errors;
  };

  // handle submit (create / update)
  const handleSubmit = async () => {
    if (loadingUser) {
      Alert.alert('Please wait', 'Loading user data...');
      return;
    }
    if (!userId) {
      Alert.alert('Error', 'User ID missing.');
      return;
    }

    const errors = validate();
    if (errors.length) {
      Alert.alert('Missing/Invalid', errors.join('\n'));
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('username', username);
      formData.append('fathersName', fathersName);
      formData.append('address', address);
      formData.append('phoneNumber', phoneNumber);
      formData.append('whatsappNumber', whatsappNumber);
      formData.append('dateOfBirth', dateOfBirth);
      formData.append('storeName', storeName);
      formData.append('storeAddressType', storeAddressType);
      formData.append('storeAddress', storeAddress);
      formData.append('storeIntro', storeIntro);

      if (cnicImage && !cnicImage.uri.startsWith('http'))
        formData.append('cnicImage', {
          uri: cnicImage.uri,
          name: 'cnic.jpg',
          type: cnicImage.type || 'image/jpeg',
        });
      if (storeBanner && !storeBanner.uri.startsWith('http'))
        formData.append('storeBanner', {
          uri: storeBanner.uri,
          name: 'banner.jpg',
          type: storeBanner.type || 'image/jpeg',
        });
      if (storeLogo && !storeLogo.uri.startsWith('http'))
        formData.append('storeLogo', {
          uri: storeLogo.uri,
          name: 'logo.jpg',
          type: storeLogo.type || 'image/jpeg',
        });
      if (
        storeAddressType === 'shop' &&
        businessLicense &&
        !businessLicense.uri.startsWith('http')
      )
        formData.append('businessLicense', {
          uri: businessLicense.uri,
          name: 'business_license.jpg',
          type: businessLicense.type || 'image/jpeg',
        });

      const endpoint = editingStore
        ? `${API_URL}/api/stores/${editingStore._id}`
        : `${API_URL}/api/store`;
      const method = editingStore ? 'put' : 'post';

      await axios[method](endpoint, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert(
        'Success',
        editingStore ? 'Store updated!' : 'Store created!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (err) {
      console.error(err.response?.data || err.message);
      Alert.alert('Error', err.response?.data?.message || 'Submission failed.');
    }
  };

  const renderImagePicker = (label, image, setter, icon) => (
    <View style={styles.imagePickerContainer}>
      <View style={styles.imagePickerHeader}>
        <Icon name={icon} size={20} color="#F7931E" />
        <Text style={styles.imagePickerLabel}>{label}</Text>
      </View>

      <TouchableOpacity
        style={styles.imagePickerButton}
        onPress={() => pickSingle(setter)}
        activeOpacity={0.8}
      >
        {image ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: image.uri }} style={styles.imagePreview} />
            <View style={styles.imageOverlay}>
              <Icon name="edit" size={24} color="#fff" />
              <Text style={styles.imageOverlayText}>Change Image</Text>
            </View>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Icon name="add-photo-alternate" size={40} color="#F7931E" />
            <Text style={styles.imagePlaceholderText}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={styles.page} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient
        colors={['#F7931E', '#FF8C42']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.heading}>
          {editingStore ? '✏️ Edit Your Store' : '🏪 Create Your Store'}
        </Text>
        <Text style={styles.subheading}>
          {editingStore
            ? 'Update your store information'
            : 'Set up your fabric business profile'}
        </Text>
      </LinearGradient>

      {/* Personal Information Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Icon name="person" size={24} color="#F7931E" />
          <Text style={styles.sectionTitle}>Personal Information</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="account-circle" size={16} color="#666" /> Username
            </Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, styles.disabledInput]}
                value={username}
                editable={false}
              />
              <Icon
                name="lock"
                size={20}
                color="#999"
                style={styles.inputIcon}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="family-restroom" size={16} color="#666" /> Father's
              Name *
            </Text>
            <TextInput
              style={styles.input}
              value={fathersName}
              onChangeText={setFathersName}
              placeholder="Enter father's name"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="home" size={16} color="#666" /> Home Address *
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              placeholder="Enter your home address"
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="phone" size={16} color="#666" /> Phone Number *
            </Text>
            <TextInput
              style={styles.input}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="+92XXXXXXXXXX"
              placeholderTextColor="#999"
            />
          </View>

          <TouchableOpacity
            onPress={() => setSameAsPhone(!sameAsPhone)}
            style={styles.checkboxRow}
            activeOpacity={0.7}
          >
            <View
              style={[styles.checkbox, sameAsPhone && styles.checkboxChecked]}
            >
              {sameAsPhone && <Icon name="check" size={16} color="#fff" />}
            </View>
            <Text style={styles.checkboxLabel}>
              WhatsApp same as phone number
            </Text>
          </TouchableOpacity>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="chat" size={16} color="#666" /> WhatsApp Number *
            </Text>
            <TextInput
              style={[styles.input, sameAsPhone && styles.disabledInput]}
              value={whatsappNumber}
              onChangeText={setWhatsappNumber}
              editable={!sameAsPhone}
              keyboardType="phone-pad"
              placeholder="+92XXXXXXXXXX"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="cake" size={16} color="#666" /> Date of Birth *
            </Text>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.datePickerText,
                  !dateOfBirth && { color: '#999' },
                ]}
              >
                {dateOfBirth || 'Select date of birth'}
              </Text>
              <Icon name="calendar-today" size={20} color="#F7931E" />
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={dateOfBirth ? new Date(dateOfBirth) : new Date(2000, 0, 1)}
              mode="date"
              display="default"
              onChange={handleDateChange}
              maximumDate={new Date(2004, 11, 31)}
              minimumDate={new Date(1950, 0, 1)}
            />
          )}

          {renderImagePicker('CNIC Image *', cnicImage, setCnicImage, 'badge')}
        </View>
      </View>

      {/* Store Information Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Icon name="store" size={24} color="#F7931E" />
          <Text style={styles.sectionTitle}>Store Information</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="storefront" size={16} color="#666" /> Store Name *
            </Text>
            <TextInput
              style={styles.input}
              value={storeName}
              onChangeText={setStoreName}
              placeholder="Enter your store name"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="business" size={16} color="#666" /> Store Type *
            </Text>
            <View style={styles.toggleContainer}>
              {['shop', 'home'].map(t => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setStoreAddressType(t)}
                  style={[
                    styles.toggleOption,
                    storeAddressType === t && styles.toggleOptionActive,
                  ]}
                  activeOpacity={0.7}
                >
                  <Icon
                    name={t === 'shop' ? 'store' : 'home'}
                    size={20}
                    color={storeAddressType === t ? '#fff' : '#666'}
                  />
                  <Text
                    style={[
                      styles.toggleOptionText,
                      storeAddressType === t && styles.toggleOptionTextActive,
                    ]}
                  >
                    {t.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="location-on" size={16} color="#666" />{' '}
              {storeAddressType === 'shop'
                ? 'Shop Address *'
                : 'Home Address (Store) *'}
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={storeAddress}
              onChangeText={setStoreAddress}
              placeholder={
                storeAddressType === 'shop'
                  ? 'Enter shop address'
                  : 'Enter home address'
              }
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>

          {storeAddressType === 'shop' &&
            renderImagePicker(
              'Business License *',
              businessLicense,
              setBusinessLicense,
              'description',
            )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="info" size={16} color="#666" /> Store Introduction *
            </Text>
            <TextInput
              style={[styles.input, styles.textAreaLarge]}
              value={storeIntro}
              onChangeText={setStoreIntro}
              placeholder="Tell customers about your store and inspiration..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={5}
            />
          </View>

          {renderImagePicker(
            'Store Banner *',
            storeBanner,
            setStoreBanner,
            'panorama',
          )}
          {renderImagePicker(
            'Store Logo *',
            storeLogo,
            setStoreLogo,
            'local-offer',
          )}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Icon name="close" size={20} color="#fff" />
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#4CD964', '#5DE066']}
            style={styles.submitButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Icon name="check" size={20} color="#fff" />
            <Text style={styles.submitButtonText}>
              {editingStore ? 'Update Store' : 'Create Store'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
};

export default StoreCreation;

const getStyles = darkMode =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: darkMode ? '#1A1A1A' : '#F8F9FA',
    },

    // Header
    header: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'ios' ? 60 : 40,
      paddingBottom: 32,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      marginBottom: 20,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 8,
    },
    heading: {
      fontSize: 28,
      fontWeight: '800',
      color: '#fff',
      marginBottom: 8,
      letterSpacing: 0.5,
    },
    subheading: {
      fontSize: 14,
      color: 'rgba(255, 255, 255, 0.9)',
      fontWeight: '500',
    },

    // Section
    section: {
      marginBottom: 24,
      paddingHorizontal: 16,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: darkMode ? '#fff' : '#1A1A1A',
      marginLeft: 10,
    },

    // Card
    card: {
      backgroundColor: darkMode ? '#2B2B2B' : '#fff',
      borderRadius: 20,
      padding: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: darkMode ? 0.3 : 0.08,
      shadowRadius: 8,
      elevation: 4,
    },

    // Input Group
    inputGroup: {
      marginBottom: 20,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#ddd' : '#666',
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },
    inputContainer: {
      position: 'relative',
    },
    input: {
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      borderRadius: 14,
      padding: 14,
      fontSize: 15,
      color: darkMode ? '#fff' : '#1A1A1A',
      borderWidth: 1,
      borderColor: darkMode ? '#4A4A4A' : '#E8E8E8',
    },
    disabledInput: {
      opacity: 0.6,
      backgroundColor: darkMode ? '#2A2A2A' : '#EFEFEF',
    },
    inputIcon: {
      position: 'absolute',
      right: 14,
      top: 14,
    },
    textArea: {
      height: 80,
      textAlignVertical: 'top',
    },
    textAreaLarge: {
      height: 120,
      textAlignVertical: 'top',
    },

    // Checkbox
    checkboxRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
      paddingVertical: 8,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: darkMode ? '#666' : '#ddd',
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    checkboxChecked: {
      backgroundColor: '#F7931E',
      borderColor: '#F7931E',
    },
    checkboxLabel: {
      fontSize: 14,
      color: darkMode ? '#ddd' : '#666',
      fontWeight: '500',
    },

    // Date Picker
    datePickerButton: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: darkMode ? '#4A4A4A' : '#E8E8E8',
    },
    datePickerText: {
      fontSize: 15,
      color: darkMode ? '#fff' : '#1A1A1A',
      fontWeight: '500',
    },

    // Toggle
    toggleContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    toggleOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: darkMode ? '#3A3A3A' : '#F5F5F5',
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: darkMode ? '#4A4A4A' : '#E8E8E8',
      gap: 8,
    },
    toggleOptionActive: {
      backgroundColor: '#F7931E',
      borderColor: '#F7931E',
    },
    toggleOptionText: {
      fontSize: 14,
      fontWeight: '700',
      color: darkMode ? '#ddd' : '#666',
    },
    toggleOptionTextActive: {
      color: '#fff',
    },

    // Image Picker
    imagePickerContainer: {
      marginBottom: 20,
    },
    imagePickerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    imagePickerLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#ddd' : '#666',
      marginLeft: 8,
    },
    imagePickerButton: {
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: darkMode ? '#4A4A4A' : '#E8E8E8',
    },
    imagePlaceholder: {
      height: 160,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: darkMode ? '#2A2A2A' : '#F8F9FA',
    },
    imagePlaceholderText: {
      fontSize: 13,
      color: darkMode ? '#888' : '#999',
      marginTop: 8,
      fontWeight: '500',
    },
    imagePreviewContainer: {
      position: 'relative',
    },
    imagePreview: {
      width: '100%',
      height: 200,
      resizeMode: 'cover',
    },
    imageOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    imageOverlayText: {
      color: '#fff',
      fontSize: 13,
      fontWeight: '600',
      marginTop: 4,
    },

    // Action Buttons
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      marginTop: 8,
    },
    cancelButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FF3B30',
      paddingVertical: 16,
      borderRadius: 16,
      gap: 8,
      shadowColor: '#FF3B30',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    cancelButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
    },
    submitButton: {
      flex: 1,
      borderRadius: 16,
      overflow: 'hidden',
      shadowColor: '#4CD964',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    submitButtonGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      gap: 8,
    },
    submitButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
    },
    bottomSpacing: {
      height: 32,
    },
  });
