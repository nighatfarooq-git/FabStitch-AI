// screens/Store.jsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

const Store = ({ route, navigation }) => {
  const { store } = route.params;
  const [storeData, setStoreData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        const uid = await AsyncStorage.getItem('userId');

        console.log('🔍 Fetching store details for:', store._id);
        console.log('📦 Initial store data:', store);

        const res = await axios.get(
          `${API_URL}/api/stores/${store._id}/${uid}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        console.log('✅ Fetched store data:', res.data);
        setStoreData(res.data);
      } catch (err) {
        console.error(
          '❌ Error fetching store details:',
          err.response?.data || err.message,
        );

        if (store) {
          console.log('⚠️ Using store data from params as fallback');
          setStoreData(store);
        } else {
          Alert.alert('Error', 'Failed to load store details');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStore();
  }, [store]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading store details...</Text>
      </View>
    );
  }

  if (!storeData) {
    return (
      <View style={styles.errorContainer}>
        <LinearGradient
          colors={['#FFE8D6', '#FFF8F0']}
          style={styles.errorIconContainer}
        >
          <Text style={styles.errorIcon}>🏪</Text>
        </LinearGradient>
        <Text style={styles.errorTitle}>Store not found</Text>
        <Text style={styles.errorSubtitle}>
          Unable to load store details. Please try again.
        </Text>
        <TouchableOpacity
          style={styles.errorBackButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#F7931E', '#FF8C42']}
            style={styles.errorBackGradient}
          >
            <Icon name="arrow-back" size={20} color="#fff" />
            <Text style={styles.errorBackText}>Go Back</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  const InfoItem = ({ icon, label, value }) => (
    <View style={styles.infoItem}>
      <View style={styles.infoIconContainer}>
        <Icon name={icon} size={20} color="#F7931E" />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Banner with Gradient Overlay */}
        <View style={styles.bannerContainer}>
          {storeData.storeBanner || storeData.storeImage ? (
            <Image
              source={{ uri: storeData.storeBanner || storeData.storeImage }}
              style={styles.banner}
            />
          ) : (
            <LinearGradient
              colors={['#F7931E', '#FF6B35']}
              style={styles.bannerGradient}
            />
          )}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.7)']}
            style={styles.bannerOverlay}
          />

          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <View style={styles.backButtonInner}>
              <Icon name="arrow-back" size={24} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Store Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.logoContainer}>
            {storeData.storeLogo || storeData.storeImage ? (
              <Image
                source={{ uri: storeData.storeLogo || storeData.storeImage }}
                style={styles.storeLogo}
              />
            ) : (
              <LinearGradient
                colors={['#F7931E', '#FF8C42']}
                style={styles.logoGradient}
              >
                <Icon name="store" size={32} color="#fff" />
              </LinearGradient>
            )}
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.storeName}>{storeData.storeName}</Text>
            {storeData.storeIntro && (
              <Text style={styles.storeIntro} numberOfLines={2}>
                {storeData.storeIntro}
              </Text>
            )}

            {/* Quick Stats */}
            {(storeData.totalProducts !== undefined || storeData.rating) && (
              <View style={styles.quickStats}>
                {storeData.totalProducts !== undefined && (
                  <View style={styles.statBadge}>
                    <Icon name="inventory" size={16} color="#F7931E" />
                    <Text style={styles.statText}>
                      {storeData.totalProducts} Products
                    </Text>
                  </View>
                )}
                {storeData.rating && (
                  <View style={styles.statBadge}>
                    <Icon name="star" size={16} color="#FFD700" />
                    <Text style={styles.statText}>{storeData.rating}</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
        {/* View Products Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.viewProductsButton}
            onPress={() =>
              navigation.navigate('ListingProducts', { store: storeData })
            }
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#F7931E', '#FF8C42']}
              style={styles.viewProductsGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Icon name="inventory" size={24} color="#fff" />
              <Text style={styles.viewProductsText}>
                View Products & Services
              </Text>
              <Icon name="arrow-forward" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
        {/* Owner Information */}
        {(storeData.username ||
          storeData.ownerName ||
          storeData.address ||
          storeData.phoneNumber) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="person" size={24} color="#F7931E" />
              <Text style={styles.sectionTitle}>Owner Information</Text>
            </View>

            <View style={styles.sectionContent}>
              {(storeData.username || storeData.ownerName) && (
                <InfoItem
                  icon="account-circle"
                  label="Owner Name"
                  value={storeData.username || storeData.ownerName}
                />
              )}
              {storeData.fathersName && (
                <InfoItem
                  icon="family-restroom"
                  label="Father's Name"
                  value={storeData.fathersName}
                />
              )}
              {storeData.address && (
                <InfoItem
                  icon="home"
                  label="Address"
                  value={storeData.address}
                />
              )}
              {(storeData.phoneNumber || storeData.phone) && (
                <InfoItem
                  icon="phone"
                  label="Phone"
                  value={storeData.phoneNumber || storeData.phone}
                />
              )}
              {storeData.whatsappNumber && (
                <InfoItem
                  icon="chat"
                  label="WhatsApp"
                  value={storeData.whatsappNumber}
                />
              )}
              {storeData.dateOfBirth && (
                <InfoItem
                  icon="cake"
                  label="Date of Birth"
                  value={storeData.dateOfBirth}
                />
              )}

              {/* CNIC Image */}
              {storeData.cnicImage && (
                <View style={styles.documentSection}>
                  <View style={styles.documentHeader}>
                    <Icon name="badge" size={20} color="#F7931E" />
                    <Text style={styles.documentTitle}>CNIC</Text>
                  </View>
                  <View style={styles.imageCard}>
                    <Image
                      source={{ uri: storeData.cnicImage }}
                      style={styles.documentImage}
                    />
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Store Details */}
        {(storeData.storeAddressType ||
          storeData.storeAddress ||
          storeData.businessLicense) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="store" size={24} color="#F7931E" />
              <Text style={styles.sectionTitle}>Store Details</Text>
            </View>

            <View style={styles.sectionContent}>
              {storeData.storeAddressType && (
                <InfoItem
                  icon="business"
                  label="Store Type"
                  value={storeData.storeAddressType.toUpperCase()}
                />
              )}
              {storeData.storeAddress && (
                <InfoItem
                  icon="location-on"
                  label="Store Address"
                  value={storeData.storeAddress}
                />
              )}

              {/* License Image */}
              {storeData.businessLicense && (
                <View style={styles.documentSection}>
                  <View style={styles.documentHeader}>
                    <Icon name="description" size={20} color="#F7931E" />
                    <Text style={styles.documentTitle}>Business License</Text>
                  </View>
                  <View style={styles.imageCard}>
                    <Image
                      source={{ uri: storeData.businessLicense }}
                      style={styles.documentImage}
                    />
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

export default Store;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },

  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
  },

  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 32,
  },
  errorIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  errorIcon: {
    fontSize: 60,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  errorSubtitle: {
    fontSize: 15,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  errorBackButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  errorBackGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 8,
  },
  errorBackText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Banner
  bannerContainer: {
    position: 'relative',
    height: 280,
  },
  banner: {
    width: '100%',
    height: '100%',
  },
  bannerGradient: {
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
  },
  backButtonInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  // Header Card
  headerCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -60,
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  logoContainer: {
    marginRight: 16,
  },
  storeLogo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  headerInfo: {
    flex: 1,
  },
  storeName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  storeIntro: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  quickStats: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },

  // Section
  section: {
    marginTop: 16,
    marginHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginLeft: 10,
  },
  sectionContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },

  // Info Item
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 15,
    color: '#1A1A1A',
    fontWeight: '500',
    lineHeight: 22,
  },

  // Document Section
  documentSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  documentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  documentTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
    marginLeft: 8,
  },
  imageCard: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  documentImage: {
    width: '100%',
    height: 200,
    resizeMode: 'contain',
  },

  // View Products Button
  buttonContainer: {
    marginHorizontal: 16,
    marginTop: 24,
  },
  viewProductsButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  viewProductsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  viewProductsText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bottomSpacing: {
    height: 32,
  },
});
