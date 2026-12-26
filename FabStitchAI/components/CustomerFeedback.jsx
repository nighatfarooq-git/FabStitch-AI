import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  useColorScheme,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import { API_URL } from '../config';

export default function CustomerFeedback({ route, navigation }) {
  const { tailor, fabricVendor, mode } = route.params;
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);

  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customerId, setCustomerId] = useState(null);

  useEffect(() => {
    fetchCustomerId();
  }, []);

  const fetchCustomerId = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      setCustomerId(userId);
    } catch (error) {
      console.log('Error fetching customer ID:', error);
    }
  };

  const pickImage = () => {
    if (images.length >= 2) {
      Alert.alert('Limit Reached', 'You can only upload up to 2 images');
      return;
    }

    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.errorCode) {
        console.log('ImagePicker Error: ', response.errorMessage);
        Alert.alert('Error', 'Failed to pick image. Please try again.');
      } else if (response.assets && response.assets[0]) {
        const newImage = response.assets[0];
        console.log('Image picked:', newImage.uri);
        setImages([...images, newImage]);
      }
    });
  };

  const removeImage = index => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert(
        'Rating Required',
        'Please select a rating before submitting',
      );
      return;
    }

    if (!review.trim()) {
      Alert.alert('Review Required', 'Please write a review before submitting');
      return;
    }

    setLoading(true);

    try {
      // Get token from AsyncStorage
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        Alert.alert(
          'Error',
          'Authentication token not found. Please login again.',
        );
        setLoading(false);
        return;
      }

      const formData = new FormData();
      if (mode === 'fabric') {
        formData.append('fabricVendorId', fabricVendor._id);
      } else {
        formData.append('tailorId', tailor._id);
      }

      formData.append('customerId', customerId);
      formData.append('rating', rating.toString());
      formData.append('review', review.trim());

      images.forEach((image, index) => {
        let uri = image.uri;

        if (Platform.OS === 'android' && !uri.startsWith('file://')) {
          uri = `file://${uri}`;
        } else if (Platform.OS === 'ios' && uri.startsWith('file://')) {
          uri = uri;
        }

        const filename =
          image.fileName ||
          uri.split('/').pop() ||
          `review_${Date.now()}_${index}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = image.type || (match ? `image/${match[1]}` : 'image/jpeg');

        formData.append('images', {
          uri: uri,
          name: filename,
          type: type,
        });
      });

      console.log('Submitting review with', images.length, 'images');

      const endpoint =
        mode === 'fabric'
          ? `${API_URL}/api/fabric-reviews`
          : `${API_URL}/api/reviews`;

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'Your review has been submitted successfully!', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
      } else {
        Alert.alert('Error', data.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Tailor Info Card */}
        <View style={styles.tailorCard}>
          {tailor.portfolioImage ? (
            <Image
              source={{
                uri: tailor.portfolioImage.startsWith('http')
                  ? tailor.portfolioImage
                  : `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${
                      tailor.portfolioImage
                    }`,
              }}
              style={styles.tailorImage}
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderIcon}>👔</Text>
            </View>
          )}
          <View style={styles.tailorInfo}>
            <Text style={styles.tailorName}>{tailor.username}</Text>
            <Text style={styles.tailorLabel}>Leave your review</Text>
          </View>
        </View>

        {/* Rating Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rating *</Text>
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                style={styles.starButton}
              >
                <Text style={styles.star}>{star <= rating ? '⭐' : '☆'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {rating > 0 && (
            <Text style={styles.ratingText}>
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Very Good'}
              {rating === 5 && 'Excellent'}
            </Text>
          )}
        </View>

        {/* Review Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Review *</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Share your experience with this tailor..."
            placeholderTextColor={isDark ? '#8E8E93' : '#999'}
            multiline
            numberOfLines={6}
            value={review}
            onChangeText={setReview}
            maxLength={500}
          />
          <Text style={styles.charCount}>{review.length}/500</Text>
        </View>

        {/* Images Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Add Photos (Optional - Max 2)</Text>
          <View style={styles.imagesContainer}>
            {images.map((image, index) => (
              <View key={index} style={styles.imagePreview}>
                <Image
                  source={{ uri: image.uri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeImage(index)}
                >
                  <Text style={styles.removeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            {images.length < 2 && (
              <TouchableOpacity
                style={styles.addImageButton}
                onPress={pickImage}
              >
                <Text style={styles.addImageIcon}>📷</Text>
                <Text style={styles.addImageText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
          {images.length > 0 && (
            <Text style={styles.imageCountText}>
              {images.length} of 2 images selected
            </Text>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Review</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const getStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#F8F9FA',
    },
    tailorCard: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      padding: 16,
      marginBottom: 16,
      alignItems: 'center',
    },
    tailorImage: {
      width: 60,
      height: 60,
      borderRadius: 30,
      marginRight: 12,
    },
    placeholderImage: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    placeholderIcon: {
      fontSize: 28,
    },
    tailorInfo: {
      flex: 1,
    },
    tailorName: {
      fontSize: 18,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 4,
    },
    tailorLabel: {
      fontSize: 14,
      color: isDark ? '#8E8E93' : '#8E8E93',
    },
    section: {
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      padding: 16,
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 16,
    },
    starsContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 12,
    },
    starButton: {
      padding: 4,
    },
    star: {
      fontSize: 40,
    },
    ratingText: {
      textAlign: 'center',
      marginTop: 12,
      fontSize: 16,
      fontWeight: '600',
      color: '#F7931E',
    },
    textArea: {
      backgroundColor: isDark ? '#2C2C2E' : '#F5F5F5',
      borderRadius: 12,
      padding: 16,
      fontSize: 15,
      color: isDark ? '#fff' : '#1A1A1A',
      minHeight: 150,
      textAlignVertical: 'top',
    },
    charCount: {
      fontSize: 12,
      color: isDark ? '#8E8E93' : '#8E8E93',
      marginTop: 8,
      textAlign: 'right',
    },
    imagesContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    imagePreview: {
      position: 'relative',
      width: 100,
      height: 100,
    },
    previewImage: {
      width: 100,
      height: 100,
      borderRadius: 12,
      backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA',
    },
    removeButton: {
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
      shadowOpacity: 0.25,
      shadowRadius: 3,
      elevation: 5,
    },
    removeButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
      lineHeight: 16,
    },
    addImageButton: {
      width: 100,
      height: 100,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: isDark ? '#2C2C2E' : '#E5E5EA',
      borderStyle: 'dashed',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#1E1E1E' : '#F5F5F5',
    },
    addImageIcon: {
      fontSize: 28,
      marginBottom: 4,
    },
    addImageText: {
      fontSize: 12,
      color: isDark ? '#8E8E93' : '#8E8E93',
      fontWeight: '600',
    },
    imageCountText: {
      fontSize: 12,
      color: '#F7931E',
      fontWeight: '600',
      marginTop: 8,
    },
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#2C2C2E' : '#E5E5EA',
    },
    submitButton: {
      backgroundColor: '#F7931E',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    submitButtonDisabled: {
      opacity: 0.6,
    },
    submitButtonText: {
      color: '#fff',
      fontSize: 17,
      fontWeight: '800',
    },
  });
