// TailorPortfolioForm.js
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
import CheckBox from '@react-native-community/checkbox';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import Icon from 'react-native-vector-icons/Ionicons';

const DRESS_TYPES = ['Simple Dress', 'Formal Dress', 'Fancy/Wedding Dress'];
const GENDERS = ['Men', 'Women', 'Children'];

const emptySpec = () => ({
  active: false,
  genders: {
    Men: {
      active: false,
      urgent: { days: '', price: '' },
      standard: { days: '', price: '' },
    },
    Women: {
      active: false,
      urgent: { days: '', price: '' },
      standard: { days: '', price: '' },
    },
    Children: {
      active: false,
      urgent: { days: '', price: '' },
      standard: { days: '', price: '' },
    },
  },
});

const TailorPortfolioForm = ({ route, navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const styles = getStyles(darkMode);

  const editingPortfolio = route.params?.portfolio || null;

  // --- State ---
  const [userId, setUserId] = useState('');
  const [username, setUsername] = useState('');
  const [intro, setIntro] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState('');
  const [experience, setExperience] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('');

  const [portfolioImage, setPortfolioImage] = useState(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [cnicImage, setCnicImage] = useState(null);
  const [certifications, setCertifications] = useState([]);

  const [mobileNumber, setMobileNumber] = useState('');
  const [alternativeMobileNumber, setAlternativeMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [fathersName, setFathersName] = useState('');

  // New states for date picker and auto-fill
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [autoFillAlternative, setAutoFillAlternative] = useState(false);
  const [autoFillWhatsapp, setAutoFillWhatsapp] = useState(false);

  const [specializations, setSpecializations] = useState(() => {
    const obj = {};
    DRESS_TYPES.forEach(dt => (obj[dt] = emptySpec()));
    return obj;
  });

  const [bulkOrder, setBulkOrder] = useState(false);
  const [maxDresses, setMaxDresses] = useState('');
  const [loadingUser, setLoadingUser] = useState(true);

  // --- Load User ID and Username from AsyncStorage ---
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

  // --- Prefill form if editingPortfolio exists ---
  useEffect(() => {
    if (!editingPortfolio) return;

    setUserId(editingPortfolio.userId || '');
    setUsername(editingPortfolio.username || '');
    setIntro(editingPortfolio.intro || '');
    setAddress(editingPortfolio.address || '');
    setGender(editingPortfolio.gender || '');
    setExperience(editingPortfolio.experience?.toString() || '');
    setDeliveryDays(editingPortfolio.deliveryDays?.toString() || '');
    setMobileNumber(editingPortfolio.mobileNumber || '');
    setAlternativeMobileNumber(editingPortfolio.alternativeMobileNumber || '');
    setWhatsappNumber(editingPortfolio.whatsappNumber || '');
    setDateOfBirth(editingPortfolio.dateOfBirth || '');
    setFathersName(editingPortfolio.fathersName || '');
    setBulkOrder(Boolean(editingPortfolio.bulkOrder));
    setMaxDresses(editingPortfolio.maxDresses?.toString() || '');
    setSpecializations(editingPortfolio.specializations || specializations);

    if (editingPortfolio.portfolioImage)
      setPortfolioImage({ uri: editingPortfolio.portfolioImage });
    if (editingPortfolio.workImages)
      setSelectedImages(editingPortfolio.workImages.map(url => ({ uri: url })));
    if (editingPortfolio.cnicImage)
      setCnicImage({ uri: editingPortfolio.cnicImage });
    if (editingPortfolio.certifications)
      setCertifications(
        editingPortfolio.certifications.map(url => ({ uri: url })),
      );
  }, [editingPortfolio]);

  // Auto-fill alternative number when checkbox is checked
  useEffect(() => {
    if (autoFillAlternative) {
      setAlternativeMobileNumber(mobileNumber);
    }
  }, [autoFillAlternative, mobileNumber]);

  // Auto-fill WhatsApp number when checkbox is checked
  useEffect(() => {
    if (autoFillWhatsapp) {
      setWhatsappNumber(mobileNumber);
    }
  }, [autoFillWhatsapp, mobileNumber]);

  // Handle date selection
  const onDateChange = (event, selected) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selected) {
      setSelectedDate(selected);
      const formattedDate = selected.toISOString().split('T')[0];
      setDateOfBirth(formattedDate);
    }
  };

  // --- SPECIALIZATIONS helpers
  const toggleDressType = type => {
    setSpecializations(prev => ({
      ...prev,
      [type]: { ...prev[type], active: !prev[type].active },
    }));
  };
  const toggleGender = (dressType, genderKey) => {
    setSpecializations(prev => {
      const copy = { ...prev };
      const genderObj = { ...copy[dressType].genders[genderKey] };
      genderObj.active = !genderObj.active;
      if (!genderObj.active) {
        genderObj.urgent = { days: '', price: '' };
        genderObj.standard = { days: '', price: '' };
      }
      copy[dressType] = {
        ...copy[dressType],
        genders: { ...copy[dressType].genders, [genderKey]: genderObj },
      };
      return copy;
    });
  };
  const setSpecField = (dressType, gender, serviceType, field, value) => {
    setSpecializations(prev => ({
      ...prev,
      [dressType]: {
        ...prev[dressType],
        genders: {
          ...prev[dressType].genders,
          [gender]: {
            ...prev[dressType].genders[gender],
            [serviceType]: {
              ...prev[dressType].genders[gender][serviceType],
              [field]: value === '' ? '' : Number(value),
            },
          },
        },
      },
    }));
  };

  // Image Pickers with replace functionality
  const pickPortfolioImage = () => {
    ImagePicker.launchImageLibrary({ mediaType: 'photo' }, res => {
      if (!res.didCancel && !res.errorCode) setPortfolioImage(res.assets[0]);
    });
  };
  const removePortfolioImage = () => setPortfolioImage(null);

  const pickImages = () => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 0 },
      res => {
        if (!res.didCancel && !res.errorCode)
          setSelectedImages(prev => [...prev, ...res.assets]);
      },
    );
  };
  const removeWorkImage = index => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const pickCnicImage = () => {
    ImagePicker.launchImageLibrary({ mediaType: 'photo' }, res => {
      if (!res.didCancel && !res.errorCode) setCnicImage(res.assets[0]);
    });
  };
  const removeCnicImage = () => setCnicImage(null);

  const pickCertifications = () => {
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 5 },
      res => {
        if (!res.didCancel && !res.errorCode)
          setCertifications(prev => [...prev, ...res.assets]);
      },
    );
  };
  const removeCertification = index => {
    setCertifications(prev => prev.filter((_, i) => i !== index));
  };

  const validateSpecializations = specObj => {
    const errors = [];
    const anyDressSelected = DRESS_TYPES.some(dt => specObj[dt].active);
    if (!anyDressSelected)
      errors.push('Select at least one Dress Specialization.');
    DRESS_TYPES.forEach(dt => {
      if (specObj[dt].active) {
        GENDERS.forEach(g => {
          const gObj = specObj[dt].genders[g];
          if (gObj.active) {
            ['urgent', 'standard'].forEach(tier => {
              const days = gObj[tier].days?.toString().trim();
              const price = gObj[tier].price?.toString().trim();
              if (!days || isNaN(parseInt(days, 10)))
                errors.push(`${dt} - ${g} - ${tier}: 'Days' must be a number.`);
              if (!price || isNaN(parseFloat(price)))
                errors.push(
                  `${dt} - ${g} - ${tier}: 'Price' must be a number.`,
                );
            });
          }
        });
      }
    });
    return errors;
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

    const missing = [];
    if (!username) missing.push('Username');
    if (!intro) missing.push('Introduction');
    if (!address) missing.push('Address');
    if (!mobileNumber) missing.push('Mobile Number');
    if (!deliveryDays) missing.push('Delivery Days');
    if (!experience) missing.push('Experience');
    if (missing.length > 0) {
      Alert.alert('Missing Fields', `Please fill:\n${missing.join('\n')}`);
      return;
    }

    if (
      bulkOrder &&
      (!maxDresses ||
        isNaN(parseInt(maxDresses, 10)) ||
        parseInt(maxDresses, 10) <= 0)
    ) {
      Alert.alert('Bulk Order Error', 'Please enter a valid Maximum Dresses.');
      return;
    }

    const specErrors = validateSpecializations(specializations);
    if (specErrors.length > 0) {
      Alert.alert('Specialization Errors', specErrors.join('\n'));
      return;
    }

    const token = await AsyncStorage.getItem('token');
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('username', username);
    formData.append('intro', intro);
    formData.append('address', address);
    formData.append('gender', gender);
    formData.append('experience', experience);
    formData.append('deliveryDays', deliveryDays);
    formData.append('mobileNumber', mobileNumber);
    formData.append('alternativeMobileNumber', alternativeMobileNumber);
    formData.append('whatsappNumber', whatsappNumber);
    formData.append('dateOfBirth', dateOfBirth);
    formData.append('fathersName', fathersName);
    formData.append('bulkOrder', bulkOrder ? 'true' : 'false');
    if (bulkOrder) formData.append('maxDresses', maxDresses);
    formData.append('specializations', JSON.stringify(specializations));

    if (portfolioImage && !portfolioImage.uri.startsWith('http')) {
      formData.append('portfolioImage', {
        uri: portfolioImage.uri,
        name: 'portfolio.jpg',
        type: portfolioImage.type || 'image/jpeg',
      });
    }
    selectedImages.forEach((image, idx) => {
      if (!image.uri.startsWith('http')) {
        formData.append('portfolioImages', {
          uri: image.uri,
          name: `work${idx}.jpg`,
          type: image.type || 'image/jpeg',
        });
      }
    });
    if (cnicImage && !cnicImage.uri.startsWith('http')) {
      formData.append('cnicImage', {
        uri: cnicImage.uri,
        name: 'cnic.jpg',
        type: cnicImage.type || 'image/jpeg',
      });
    }
    certifications.forEach((cert, idx) => {
      if (!cert.uri.startsWith('http')) {
        formData.append('certifications', {
          uri: cert.uri,
          name: `cert${idx}.jpg`,
          type: cert.type || 'image/jpeg',
        });
      }
    });

    try {
      const endpoint = editingPortfolio
        ? `${API_URL}/api/tailors/${editingPortfolio._id}`
        : `${API_URL}/api/tailor`;
      const method = editingPortfolio ? 'put' : 'post';
      const res = await axios[method](endpoint, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      Alert.alert(
        'Success',
        editingPortfolio ? 'Portfolio updated!' : 'Portfolio created!',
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
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon
            name="arrow-back"
            size={24}
            color={darkMode ? '#fff' : '#333'}
          />
        </TouchableOpacity>
        <Text style={styles.heading}>
          {editingPortfolio ? 'Edit Portfolio' : 'Create Portfolio'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Portfolio Image Section */}
      <View style={styles.profileSection}>
        <TouchableOpacity
          onPress={pickPortfolioImage}
          style={styles.profileImageContainer}
        >
          {portfolioImage ? (
            <>
              <Image
                source={{ uri: portfolioImage.uri }}
                style={styles.profileImage}
              />
              <TouchableOpacity
                style={styles.removeImageBadge}
                onPress={removePortfolioImage}
              >
                <Icon name="close-circle" size={28} color="#FF3B30" />
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.profilePlaceholder}>
              <Icon name="camera" size={40} color="#F7931E" />
              <Text style={styles.profilePlaceholderText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Personal Details Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="person-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Personal Details</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Username</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="person"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              value={username}
              editable={false}
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Mobile Number *</Text>
          <View style={styles.inputWrapper}>
            <Icon name="call" size={20} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.inputWithIcon}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
              placeholder="Enter mobile number"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.labelWithCheckbox}>
            <Text style={styles.label}>Alternative Mobile Number</Text>
            <View style={styles.checkboxContainer}>
              <CheckBox
                value={autoFillAlternative}
                onValueChange={setAutoFillAlternative}
                tintColors={{ true: '#F7931E', false: '#999' }}
              />
              <Text style={styles.checkboxLabel}>Same as mobile</Text>
            </View>
          </View>
          <View style={styles.inputWrapper}>
            <Icon
              name="call-outline"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              value={alternativeMobileNumber}
              onChangeText={setAlternativeMobileNumber}
              keyboardType="phone-pad"
              placeholder="Enter alternative number"
              placeholderTextColor="#999"
              editable={!autoFillAlternative}
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.labelWithCheckbox}>
            <Text style={styles.label}>WhatsApp Number</Text>
            <View style={styles.checkboxContainer}>
              <CheckBox
                value={autoFillWhatsapp}
                onValueChange={setAutoFillWhatsapp}
                tintColors={{ true: '#F7931E', false: '#999' }}
              />
              <Text style={styles.checkboxLabel}>Same as mobile</Text>
            </View>
          </View>
          <View style={styles.inputWrapper}>
            <Icon
              name="logo-whatsapp"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              value={whatsappNumber}
              onChangeText={setWhatsappNumber}
              keyboardType="phone-pad"
              placeholder="Enter WhatsApp number"
              placeholderTextColor="#999"
              editable={!autoFillWhatsapp}
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Date of Birth</Text>
          <TouchableOpacity
            style={styles.inputWrapper}
            onPress={() => setShowDatePicker(true)}
          >
            <Icon
              name="calendar"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <Text style={[styles.inputWithIcon, { paddingTop: 12 }]}>
              {dateOfBirth || 'Select date of birth'}
            </Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onDateChange}
            maximumDate={new Date()}
          />
        )}

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Father's Name</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="person-outline"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              value={fathersName}
              onChangeText={setFathersName}
              placeholder="Enter father's name"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>CNIC Image</Text>
          <TouchableOpacity style={styles.uploadButton} onPress={pickCnicImage}>
            <Icon name="card-outline" size={20} color="#fff" />
            <Text style={styles.uploadButtonText}>
              {cnicImage ? 'Change CNIC Image' : 'Upload CNIC Image'}
            </Text>
          </TouchableOpacity>
          {cnicImage && (
            <View style={styles.imagePreviewContainer}>
              <Image
                source={{ uri: cnicImage.uri }}
                style={styles.previewImage}
              />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={removeCnicImage}
              >
                <Icon name="close-circle" size={24} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Professional Details Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="briefcase-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Professional Details</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Introduction *</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={intro}
              onChangeText={setIntro}
              multiline
              placeholder="Tell us about your expertise..."
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Address *</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="location"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              value={address}
              onChangeText={setAddress}
              placeholder="Enter your address"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Gender *</Text>
          <View style={styles.genderRow}>
            {['Male', 'Female', 'Prefer not to say'].map(g => (
              <TouchableOpacity
                key={g}
                onPress={() => setGender(g)}
                style={[
                  styles.genderOption,
                  gender === g && styles.selectedGenderOption,
                ]}
              >
                <Icon
                  name={
                    g === 'Male'
                      ? 'male'
                      : g === 'Female'
                      ? 'female'
                      : 'person-outline'
                  }
                  size={18}
                  color={gender === g ? '#F7931E' : '#999'}
                />
                <Text
                  style={[
                    styles.genderText,
                    gender === g && styles.selectedGenderText,
                  ]}
                >
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Years of Experience *</Text>
          <View style={styles.inputWrapper}>
            <Icon name="time" size={20} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.inputWithIcon}
              keyboardType="number-pad"
              value={experience}
              onChangeText={setExperience}
              placeholder="Years"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Standard Delivery Days *</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="calendar-outline"
              size={20}
              color="#999"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.inputWithIcon}
              keyboardType="number-pad"
              value={deliveryDays}
              onChangeText={setDeliveryDays}
              placeholder="Days"
              placeholderTextColor="#999"
            />
          </View>
        </View>
      </View>

      {/* Specializations Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="cut-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Specializations *</Text>
        </View>

        {DRESS_TYPES.map(dt => (
          <View key={dt} style={styles.specializationItem}>
            <TouchableOpacity
              style={styles.specializationHeader}
              onPress={() => toggleDressType(dt)}
            >
              <CheckBox
                value={specializations[dt].active}
                onValueChange={() => toggleDressType(dt)}
                tintColors={{ true: '#F7931E', false: '#999' }}
              />
              <Text style={styles.specializationTitle}>{dt}</Text>
              <Icon
                name={
                  specializations[dt].active ? 'chevron-up' : 'chevron-down'
                }
                size={20}
                color="#999"
              />
            </TouchableOpacity>

            {specializations[dt].active && (
              <View style={styles.genderSection}>
                {GENDERS.map(g => (
                  <View key={g} style={styles.genderItem}>
                    <View style={styles.genderHeaderRow}>
                      <CheckBox
                        value={specializations[dt].genders[g].active}
                        onValueChange={() => toggleGender(dt, g)}
                        tintColors={{ true: '#F7931E', false: '#999' }}
                      />
                      <Text style={styles.genderLabel}>{g}</Text>
                    </View>

                    {specializations[dt].genders[g].active && (
                      <View style={styles.pricingContainer}>
                        <View style={styles.pricingCard}>
                          <View style={styles.pricingHeader}>
                            <Icon name="flash" size={16} color="#FF9500" />
                            <Text style={styles.pricingTitle}>Urgent</Text>
                          </View>
                          <View style={styles.pricingInputRow}>
                            <View style={styles.pricingInputGroup}>
                              <Icon
                                name="time-outline"
                                size={16}
                                color="#999"
                              />
                              <TextInput
                                placeholder="Days"
                                style={styles.pricingInput}
                                keyboardType="number-pad"
                                placeholderTextColor="#999"
                                value={String(
                                  specializations[dt].genders[g].urgent.days ??
                                    '',
                                )}
                                onChangeText={val =>
                                  setSpecField(dt, g, 'urgent', 'days', val)
                                }
                              />
                            </View>
                            <View style={styles.pricingInputGroup}>
                              <Icon
                                name="cash-outline"
                                size={16}
                                color="#999"
                              />
                              <TextInput
                                placeholder="Price"
                                style={styles.pricingInput}
                                keyboardType="numeric"
                                placeholderTextColor="#999"
                                value={String(
                                  specializations[dt].genders[g].urgent.price ??
                                    '',
                                )}
                                onChangeText={val =>
                                  setSpecField(dt, g, 'urgent', 'price', val)
                                }
                              />
                            </View>
                          </View>
                        </View>

                        <View style={styles.pricingCard}>
                          <View style={styles.pricingHeader}>
                            <Icon
                              name="checkmark-circle"
                              size={16}
                              color="#34C759"
                            />
                            <Text style={styles.pricingTitle}>Standard</Text>
                          </View>
                          <View style={styles.pricingInputRow}>
                            <View style={styles.pricingInputGroup}>
                              <Icon
                                name="time-outline"
                                size={16}
                                color="#999"
                              />
                              <TextInput
                                placeholder="Days"
                                style={styles.pricingInput}
                                keyboardType="number-pad"
                                placeholderTextColor="#999"
                                value={String(
                                  specializations[dt].genders[g].standard
                                    .days ?? '',
                                )}
                                onChangeText={val =>
                                  setSpecField(dt, g, 'standard', 'days', val)
                                }
                              />
                            </View>
                            <View style={styles.pricingInputGroup}>
                              <Icon
                                name="cash-outline"
                                size={16}
                                color="#999"
                              />
                              <TextInput
                                placeholder="Price"
                                style={styles.pricingInput}
                                keyboardType="numeric"
                                placeholderTextColor="#999"
                                value={String(
                                  specializations[dt].genders[g].standard
                                    .price ?? '',
                                )}
                                onChangeText={val =>
                                  setSpecField(dt, g, 'standard', 'price', val)
                                }
                              />
                            </View>
                          </View>
                        </View>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Bulk Orders Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="layers-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Bulk Orders</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Accept Bulk Orders?</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setBulkOrder(true)}
              style={[
                styles.toggleOption,
                bulkOrder === true && styles.toggleOptionActive,
              ]}
            >
              <Icon
                name="checkmark-circle"
                size={20}
                color={bulkOrder === true ? '#fff' : '#999'}
              />
              <Text
                style={[
                  styles.toggleText,
                  bulkOrder === true && styles.toggleTextActive,
                ]}
              >
                Yes
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setBulkOrder(false);
                setMaxDresses('');
              }}
              style={[
                styles.toggleOption,
                bulkOrder === false && styles.toggleOptionActive,
              ]}
            >
              <Icon
                name="close-circle"
                size={20}
                color={bulkOrder === false ? '#fff' : '#999'}
              />
              <Text
                style={[
                  styles.toggleText,
                  bulkOrder === false && styles.toggleTextActive,
                ]}
              >
                No
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {bulkOrder && (
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Maximum Dresses</Text>
            <View style={styles.inputWrapper}>
              <Icon
                name="shirt-outline"
                size={20}
                color="#999"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.inputWithIcon}
                placeholder="Enter maximum dresses"
                keyboardType="number-pad"
                value={maxDresses}
                onChangeText={setMaxDresses}
                placeholderTextColor="#999"
              />
            </View>
          </View>
        )}
      </View>

      {/* Certifications Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="ribbon-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Certifications</Text>
        </View>

        <TouchableOpacity
          style={styles.uploadButton}
          onPress={pickCertifications}
        >
          <Icon name="add-circle-outline" size={20} color="#fff" />
          <Text style={styles.uploadButtonText}>Upload Certification</Text>
        </TouchableOpacity>

        {certifications.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.imageGallery}
          >
            {certifications.map((cert, idx) => (
              <View key={idx} style={styles.imageCard}>
                <Image source={{ uri: cert.uri }} style={styles.galleryImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeCertification(idx)}
                >
                  <Icon name="close-circle" size={24} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Work Images Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="images-outline" size={22} color="#F7931E" />
          <Text style={styles.cardTitle}>Work Images</Text>
        </View>

        <TouchableOpacity style={styles.uploadButton} onPress={pickImages}>
          <Icon name="add-circle-outline" size={20} color="#fff" />
          <Text style={styles.uploadButtonText}>Add Work Image</Text>
        </TouchableOpacity>

        {selectedImages.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.imageGallery}
          >
            {selectedImages.map((img, idx) => (
              <View key={idx} style={styles.imageCard}>
                <Image source={{ uri: img.uri }} style={styles.galleryImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeWorkImage(idx)}
                >
                  <Icon name="close-circle" size={24} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="close" size={20} color="#fff" />
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Icon name="checkmark" size={20} color="#fff" />
          <Text style={styles.submitButtonText}>
            {editingPortfolio ? 'Update' : 'Submit'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

export default TailorPortfolioForm;

const getStyles = darkMode =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: darkMode ? '#0f0f0f' : '#f8f9fa',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 16,
      backgroundColor: darkMode ? '#1a1a1a' : '#fff',
      borderBottomWidth: 1,
      borderBottomColor: darkMode ? '#2a2a2a' : '#e0e0e0',
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: darkMode ? '#2a2a2a' : '#f0f0f0',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heading: {
      fontSize: 20,
      fontWeight: '700',
      color: darkMode ? '#fff' : '#1a1a1a',
    },
    profileSection: {
      alignItems: 'center',
      paddingVertical: 24,
      backgroundColor: darkMode ? '#1a1a1a' : '#fff',
    },
    profileImageContainer: {
      position: 'relative',
    },
    profileImage: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 4,
      borderColor: '#F7931E',
    },
    profilePlaceholder: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: darkMode ? '#2a2a2a' : '#f0f0f0',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: '#F7931E',
    },
    profilePlaceholderText: {
      fontSize: 12,
      color: '#F7931E',
      fontWeight: '600',
      marginTop: 8,
    },
    removeImageBadge: {
      position: 'absolute',
      top: -5,
      right: -5,
      backgroundColor: '#fff',
      borderRadius: 14,
    },
    card: {
      backgroundColor: darkMode ? '#1a1a1a' : '#fff',
      marginHorizontal: 16,
      marginTop: 16,
      borderRadius: 16,
      padding: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 3,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: darkMode ? '#2a2a2a' : '#f0f0f0',
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: darkMode ? '#fff' : '#1a1a1a',
      marginLeft: 10,
    },
    inputContainer: {
      marginBottom: 16,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#e0e0e0' : '#4a4a4a',
      marginBottom: 8,
    },
    labelWithCheckbox: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    checkboxContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    checkboxLabel: {
      fontSize: 12,
      color: '#F7931E',
      marginLeft: 4,
      fontWeight: '500',
    },
    inputWrapper: {
      backgroundColor: darkMode ? '#2a2a2a' : '#f8f9fa',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: darkMode ? '#3a3a3a' : '#e0e0e0',
      overflow: 'hidden',
    },
    input: {
      padding: 14,
      fontSize: 15,
      color: darkMode ? '#fff' : '#1a1a1a',
    },
    inputWithIcon: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 14,
      paddingLeft: 45,
      fontSize: 15,
      color: darkMode ? '#fff' : '#1a1a1a',
    },
    inputIcon: {
      position: 'absolute',
      left: 14,
      top: 14,
      zIndex: 1,
    },
    textArea: {
      height: 100,
      textAlignVertical: 'top',
    },
    genderRow: {
      flexDirection: 'row',
      gap: 10,
    },
    genderOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: darkMode ? '#2a2a2a' : '#f8f9fa',
      borderWidth: 2,
      borderColor: darkMode ? '#3a3a3a' : '#e0e0e0',
    },
    selectedGenderOption: {
      backgroundColor: darkMode ? '#3a2a1a' : '#FFF5EB',
      borderColor: '#F7931E',
    },
    genderText: {
      fontSize: 13,
      fontWeight: '500',
      color: '#999',
      marginLeft: 6,
    },
    selectedGenderText: {
      color: '#F7931E',
      fontWeight: '600',
    },
    specializationItem: {
      marginBottom: 12,
      borderRadius: 12,
      backgroundColor: darkMode ? '#2a2a2a' : '#f8f9fa',
      overflow: 'hidden',
    },
    specializationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 14,
    },
    specializationTitle: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
      color: darkMode ? '#fff' : '#1a1a1a',
      marginLeft: 10,
    },
    genderSection: {
      paddingHorizontal: 14,
      paddingBottom: 14,
    },
    genderItem: {
      marginTop: 12,
    },
    genderHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    genderLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: darkMode ? '#e0e0e0' : '#4a4a4a',
      marginLeft: 8,
    },
    pricingContainer: {
      flexDirection: 'row',
      gap: 10,
      marginLeft: 30,
    },
    pricingCard: {
      flex: 1,
      backgroundColor: darkMode ? '#1a1a1a' : '#fff',
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: darkMode ? '#3a3a3a' : '#e0e0e0',
    },
    pricingHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    pricingTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: darkMode ? '#fff' : '#1a1a1a',
      marginLeft: 6,
    },
    pricingInputRow: {
      gap: 8,
    },
    pricingInputGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: darkMode ? '#2a2a2a' : '#f8f9fa',
      borderRadius: 8,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: darkMode ? '#3a3a3a' : '#e0e0e0',
    },
    pricingInput: {
      flex: 1,
      paddingVertical: 10,
      paddingLeft: 8,
      fontSize: 14,
      color: darkMode ? '#fff' : '#1a1a1a',
    },
    toggleRow: {
      flexDirection: 'row',
      gap: 12,
    },
    toggleOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: darkMode ? '#2a2a2a' : '#f8f9fa',
      borderWidth: 2,
      borderColor: darkMode ? '#3a3a3a' : '#e0e0e0',
    },
    toggleOptionActive: {
      backgroundColor: '#F7931E',
      borderColor: '#F7931E',
    },
    toggleText: {
      fontSize: 15,
      fontWeight: '600',
      color: '#999',
      marginLeft: 8,
    },
    toggleTextActive: {
      color: '#fff',
    },
    uploadButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#F7931E',
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 12,
      marginBottom: 12,
    },
    uploadButtonText: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '600',
      marginLeft: 8,
    },
    imagePreviewContainer: {
      position: 'relative',
      marginTop: 12,
    },
    previewImage: {
      width: '100%',
      height: 200,
      borderRadius: 12,
    },
    removeImageButton: {
      position: 'absolute',
      top: 8,
      right: 8,
      backgroundColor: '#fff',
      borderRadius: 12,
    },
    imageGallery: {
      marginTop: 12,
    },
    imageCard: {
      position: 'relative',
      marginRight: 12,
    },
    galleryImage: {
      width: 150,
      height: 150,
      borderRadius: 12,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      marginTop: 24,
    },
    cancelButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FF3B30',
      paddingVertical: 16,
      borderRadius: 12,
    },
    cancelButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
      marginLeft: 8,
    },
    submitButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#34C759',
      paddingVertical: 16,
      borderRadius: 12,
    },
    submitButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
      marginLeft: 8,
    },
  });
