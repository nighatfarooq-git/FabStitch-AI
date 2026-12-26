import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  useColorScheme,
  TouchableOpacity,
  Alert,
  Dimensions,
  StatusBar,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

export default function TailorPortfolio({ route }) {
  const { tailor } = route.params;
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);
  const navigation = useNavigation();
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const storedRole = await AsyncStorage.getItem('userRole');
        const storedUserId = await AsyncStorage.getItem('userId');

        console.log('=== TailorPortfolio Debug ===');
        console.log('Stored Role:', storedRole);
        console.log('Stored UserId:', storedUserId);
        console.log('Tailor ID:', tailor._id);
        console.log('Tailor Username:', tailor.username);

        if (storedRole) setRole(storedRole);
        if (storedUserId) setUserId(storedUserId);
      } catch (error) {
        console.log('Error fetching user data:', error);
      }
    };
    fetchUserData();
  }, [tailor._id]);

  const renderSpecializations = specObj => {
    if (!specObj) return null;

    return Object.entries(specObj)
      .filter(([_, specDetails]) => specDetails?.active)
      .map(([specName, specDetails]) => (
        <View key={specName} style={styles.specCard}>
          <View style={styles.specHeader}>
            <Text style={styles.specIcon}>✂️</Text>
            <Text style={styles.specTitle}>{specName}</Text>
          </View>
          {Object.entries(specDetails.genders)
            .filter(([_, genderDetails]) => genderDetails?.active)
            .map(([genderName, genderDetails]) => (
              <View key={genderName} style={styles.genderBlock}>
                <Text style={styles.genderName}>{genderName}</Text>
                <View style={styles.tiersContainer}>
                  {genderDetails.urgent && (
                    <View style={[styles.tierChip, styles.urgentChip]}>
                      <Text style={styles.tierLabel}>URGENT</Text>
                      <Text style={styles.tierInfo}>
                        {genderDetails.urgent.days ?? 'N/A'} days
                      </Text>
                      <Text style={styles.tierPrice}>
                        PKR {genderDetails.urgent.price ?? 'N/A'}
                      </Text>
                    </View>
                  )}
                  {genderDetails.standard && (
                    <View style={[styles.tierChip, styles.standardChip]}>
                      <Text style={styles.tierLabel}>STANDARD</Text>
                      <Text style={styles.tierInfo}>
                        {genderDetails.standard.days ?? 'N/A'} days
                      </Text>
                      <Text style={styles.tierPrice}>
                        PKR {genderDetails.standard.price ?? 'N/A'}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
        </View>
      ));
  };

  const handlePlaceOrder = () => {
    navigation.navigate('StitchingOrder', { tailor });
  };

  const handleAddToPrivateList = () => {
    Alert.alert(
      'Private List',
      `${tailor.username} added to your private list`,
    );
  };

  const handleProvideFeedback = () => {
    navigation.navigate('CustomerFeedback', { mode: 'tailor', tailor });
  };

  const handleViewFeedback = () => {
    navigation.navigate('ViewFeedback', { tailorId: tailor._id });
  };

  const openImageModal = imageUri => {
    setSelectedImage(imageUri);
    setImageModalVisible(true);
  };

  const closeImageModal = () => {
    setImageModalVisible(false);
    setSelectedImage(null);
  };

  // Check if viewing own profile - convert both to strings and trim
  const isOwnProfile =
    userId && tailor._id && String(userId).trim() === String(tailor._id).trim();

  console.log(
    'Is Own Profile:',
    isOwnProfile,
    '(userId:',
    userId,
    'vs tailor._id:',
    tailor._id,
    ')',
  );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#000' : '#fff'}
      />

      {/* Custom Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Portfolio</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Image Section */}
        <View style={styles.heroSection}>
          {tailor.portfolioImage ? (
            <Image
              source={{
                uri: tailor.portfolioImage.startsWith('http')
                  ? tailor.portfolioImage
                  : `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${
                      tailor.portfolioImage
                    }`,
              }}
              style={styles.heroImage}
            />
          ) : (
            <View style={styles.placeholderHero}>
              <Text style={styles.placeholderIcon}>👔</Text>
            </View>
          )}
          <View style={styles.heroGradient} />
          <View style={styles.heroOverlay}>
            <Text style={styles.experienceBadge}>
              {tailor.experience || 0} Years Experience
            </Text>
          </View>
        </View>

        {/* Main Content */}
        <View style={styles.contentSection}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <Text style={styles.username}>{tailor.username}</Text>
            {tailor.intro && <Text style={styles.intro}>{tailor.intro}</Text>}
          </View>

          {/* Quick Info Grid */}
          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <View style={styles.infoIconContainer}>
                <Text style={styles.infoIcon}>👤</Text>
              </View>
              <Text style={styles.infoLabel}>Gender</Text>
              <Text style={styles.infoValue}>
                {tailor.gender || 'Not specified'}
              </Text>
            </View>

            <View style={styles.infoBox}>
              <View style={styles.infoIconContainer}>
                <Text style={styles.infoIcon}>🚚</Text>
              </View>
              <Text style={styles.infoLabel}>Delivery</Text>
              <Text style={styles.infoValue}>
                {tailor.deliveryDays || 'N/A'} days
              </Text>
            </View>

            <View style={styles.infoBox}>
              <View style={styles.infoIconContainer}>
                <Text style={styles.infoIcon}>📦</Text>
              </View>
              <Text style={styles.infoLabel}>Bulk Orders</Text>
              <Text style={styles.infoValue}>
                {tailor.bulkOrder ? 'Yes' : 'No'}
              </Text>
            </View>
          </View>

          {/* Address Card */}
          {tailor.address && (
            <View style={styles.addressCard}>
              <View style={styles.addressIconContainer}>
                <Text style={styles.addressIcon}>📍</Text>
              </View>
              <View style={styles.addressContent}>
                <Text style={styles.addressLabel}>Location</Text>
                <Text style={styles.addressText}>{tailor.address}</Text>
              </View>
            </View>
          )}

          {/* Specializations Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specializations & Pricing</Text>
            {renderSpecializations(tailor.specializations) || (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>✂️</Text>
                <Text style={styles.emptyText}>
                  No specializations available
                </Text>
              </View>
            )}
          </View>

          {/* Sample Work Section */}
          {tailor.portfolioImages?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Sample Work</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryContainer}
              >
                {tailor.portfolioImages.map((img, idx) => {
                  const imageUri = img.startsWith('http')
                    ? img
                    : `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${img}`;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.galleryItem}
                      onPress={() => openImageModal(imageUri)}
                      activeOpacity={0.8}
                    >
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.galleryImage}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Certifications Section */}
          {tailor.certifications?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Certifications</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryContainer}
              >
                {tailor.certifications.map((img, idx) => {
                  const imgUri = img.startsWith('http')
                    ? img
                    : `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${img}`;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.galleryItem}
                      onPress={() => openImageModal(imgUri)}
                      activeOpacity={0.8}
                    >
                      <Image
                        source={{ uri: imgUri }}
                        style={styles.galleryImage}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Spacer for fixed button */}
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Image Modal */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeImageModal}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={closeImageModal}
          >
            <View style={styles.modalContent}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeImageModal}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
              {selectedImage && (
                <Image
                  source={{ uri: selectedImage }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Fixed Bottom Actions */}
      {role === 'customer' && (
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={handleProvideFeedback}
          >
            <Text style={styles.secondaryButtonText}>Leave Review</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={handlePlaceOrder}
          >
            <Text style={styles.primaryButtonText}>Place Order</Text>
          </TouchableOpacity>
        </View>
      )}

      {role === 'tailor' && (
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={handleViewFeedback}
          >
            <Text style={styles.primaryButtonText}>View Reviews</Text>
          </TouchableOpacity>
        </View>
      )}

      {role === 'fabric_vendor' && (
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={handleAddToPrivateList}
          >
            <Text style={styles.primaryButtonText}>Add to Private List</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const getStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#000' : '#F5F5F5',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: isDark ? '#000' : '#fff',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#1C1C1E' : '#E5E5EA',
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7',
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: {
      fontSize: 24,
      color: isDark ? '#fff' : '#000',
      fontWeight: '600',
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: isDark ? '#fff' : '#000',
    },
    headerRight: {
      width: 40,
    },
    heroSection: {
      position: 'relative',
      height: 240,
      backgroundColor: isDark ? '#1C1C1E' : '#E5E5EA',
    },
    heroImage: {
      width: '100%',
      height: '100%',
    },
    heroGradient: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 100,
      backgroundColor: 'rgba(0,0,0,0.3)',
    },
    placeholderHero: {
      width: '100%',
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7',
    },
    placeholderIcon: {
      fontSize: 60,
      opacity: 0.3,
    },
    heroOverlay: {
      position: 'absolute',
      bottom: 16,
      left: 16,
    },
    experienceBadge: {
      backgroundColor: '#F7931E',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      color: '#fff',
      fontWeight: '600',
      fontSize: 13,
      overflow: 'hidden',
    },
    contentSection: {
      paddingHorizontal: 16,
      paddingTop: 20,
    },
    profileHeader: {
      marginBottom: 16,
    },
    username: {
      fontSize: 24,
      fontWeight: '700',
      color: isDark ? '#fff' : '#000',
      marginBottom: 6,
    },
    intro: {
      fontSize: 15,
      color: isDark ? '#98989D' : '#636366',
      lineHeight: 20,
    },
    messageButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#25D366',
      paddingVertical: 12,
      borderRadius: 10,
      marginBottom: 20,
    },
    messageIcon: {
      fontSize: 18,
      marginRight: 6,
    },
    messageText: {
      color: '#fff',
      fontWeight: '600',
      fontSize: 15,
    },
    infoGrid: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 16,
    },
    infoBox: {
      flex: 1,
      backgroundColor: isDark ? '#1C1C1E' : '#fff',
      borderRadius: 12,
      padding: 14,
      alignItems: 'center',
    },
    infoIconContainer: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    infoIcon: {
      fontSize: 18,
    },
    infoLabel: {
      fontSize: 11,
      color: isDark ? '#98989D' : '#8E8E93',
      fontWeight: '500',
      marginBottom: 2,
    },
    infoValue: {
      fontSize: 13,
      color: isDark ? '#fff' : '#000',
      fontWeight: '600',
      textAlign: 'center',
    },
    addressCard: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#1C1C1E' : '#fff',
      borderRadius: 12,
      padding: 14,
      marginBottom: 20,
      alignItems: 'center',
    },
    addressIconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    addressIcon: {
      fontSize: 20,
    },
    addressContent: {
      flex: 1,
    },
    addressLabel: {
      fontSize: 12,
      color: '#F7931E',
      fontWeight: '600',
      marginBottom: 2,
    },
    addressText: {
      fontSize: 14,
      color: isDark ? '#fff' : '#000',
      fontWeight: '500',
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: isDark ? '#fff' : '#000',
      marginBottom: 12,
    },
    specCard: {
      backgroundColor: isDark ? '#1C1C1E' : '#fff',
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      borderLeftWidth: 3,
      borderLeftColor: '#F7931E',
    },
    specHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    specIcon: {
      fontSize: 20,
      marginRight: 8,
    },
    specTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#fff' : '#000',
    },
    genderBlock: {
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#2C2C2E' : '#E5E5EA',
    },
    genderName: {
      fontSize: 14,
      fontWeight: '500',
      color: isDark ? '#98989D' : '#636366',
      marginBottom: 8,
    },
    tiersContainer: {
      flexDirection: 'row',
      gap: 8,
    },
    tierChip: {
      flex: 1,
      borderRadius: 10,
      padding: 10,
      alignItems: 'center',
    },
    urgentChip: {
      backgroundColor: isDark ? '#2C1F1A' : '#FFF3E0',
    },
    standardChip: {
      backgroundColor: isDark ? '#1A2329' : '#E3F2FD',
    },
    tierLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: '#F7931E',
      marginBottom: 4,
      letterSpacing: 0.3,
    },
    tierInfo: {
      fontSize: 12,
      color: isDark ? '#98989D' : '#636366',
      fontWeight: '500',
      marginBottom: 2,
    },
    tierPrice: {
      fontSize: 15,
      fontWeight: '700',
      color: isDark ? '#fff' : '#000',
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 32,
      backgroundColor: isDark ? '#1C1C1E' : '#fff',
      borderRadius: 12,
    },
    emptyIcon: {
      fontSize: 40,
      marginBottom: 8,
      opacity: 0.3,
    },
    emptyText: {
      fontSize: 14,
      color: isDark ? '#98989D' : '#8E8E93',
      fontWeight: '500',
    },
    galleryContainer: {
      paddingRight: 16,
    },
    galleryItem: {
      marginRight: 10,
      borderRadius: 10,
      overflow: 'hidden',
    },
    galleryImage: {
      width: 140,
      height: 140,
      borderRadius: 10,
    },
    modalContainer: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.95)',
    },
    modalBackground: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      width: width,
      height: height,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalImage: {
      width: width,
      height: height * 0.8,
    },
    closeButton: {
      position: 'absolute',
      top: 50,
      right: 20,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
    },
    closeButtonText: {
      color: '#fff',
      fontSize: 24,
      fontWeight: '600',
    },
    bottomActions: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: isDark ? '#1C1C1E' : '#fff',
      paddingHorizontal: 16,
      paddingVertical: 10,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#2C2C2E' : '#E5E5EA',
      flexDirection: 'row',
      gap: 10,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButton: {
      backgroundColor: '#F7931E',
    },
    secondaryButton: {
      backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
    },
    primaryButtonText: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '600',
    },
    secondaryButtonText: {
      color: '#F7931E',
      fontSize: 15,
      fontWeight: '600',
    },
  });
