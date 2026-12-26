import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  SafeAreaView,
  useColorScheme,
  Alert,
  Dimensions,
} from 'react-native';
import { API_URL } from '../config';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import FabricVendorDashboard from './FabricVendorDashboard';
import { useFocusEffect } from '@react-navigation/native';
import { interpolate } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

export default function CustomerHome({ navigation }) {
  const [portfolios, setPortfolios] = useState([]);
  const [view, setView] = useState('home');
  const [loading, setLoading] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [token, setToken] = useState(null);
  const [myUserId, setMyUserId] = useState(null);
  const [myUsername, setMyUsername] = useState(null);
  const [role, setRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [products, setProducts] = useState([]);
  const [loadingTailors, setLoadingTailors] = useState(true);
  const [tailors, setTailors] = useState([]);
  const [savedMeasurements, setSavedMeasurements] = useState(null);

  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);

  const isTextileDesigner = role === 'textile_designer';
  const isCustomer = role === 'customer';

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoadingProducts(true);
        const res = await fetch(`${API_URL}/api/products/mix`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoadingProducts(false);
      }
    };
    if (token) fetchProducts();
  }, [token]);

  useEffect(() => {
    const fetchTailors = async () => {
      try {
        setLoadingTailors(true);
        const res = await fetch(`${API_URL}/api/tailors`);
        const data = await res.json();
        setTailors(data || []);
      } catch (err) {
        console.error('Error fetching tailors:', err);
      } finally {
        setLoadingTailors(false);
      }
    };
    fetchTailors();
  }, []);

  useEffect(() => {
    const fetchSavedMeasurements = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('token');
        if (!storedToken) return;

        const res = await fetch(`${API_URL}/api/getMeasurements`, {
          headers: {
            Authorization: `Bearer ${storedToken}`,
            'Content-Type': 'application/json',
          },
        });
        const data = await res.json();

        if (
          data.status === 'ok' &&
          Array.isArray(data.data) &&
          data.data.length > 0
        ) {
          setSavedMeasurements(data.data[0].measurements);
        }
      } catch (err) {
        console.error('Error fetching saved measurements:', err);
      }
    };

    if (token && isCustomer) fetchSavedMeasurements();
  }, [token, isCustomer]);

  useFocusEffect(
    React.useCallback(() => {
      const refreshUser = async () => {
        try {
          const storedUsername = await AsyncStorage.getItem('userUsername');
          const storedImage = await AsyncStorage.getItem('userProfileImage');

          setMyUsername(storedUsername || 'Guest');

          if (storedImage && storedImage !== '') {
            setProfileImage(
              `${API_URL}/uploads/${storedImage}?t=${Date.now()}`,
            );
          } else {
            setProfileImage(null);
          }
        } catch (err) {
          console.log('Error refreshing user:', err);
        }
      };

      refreshUser();
    }, []),
  );

  useEffect(() => {
    const loadData = async () => {
      try {
        const t = await AsyncStorage.getItem('token');
        const id = await AsyncStorage.getItem('userId');
        const storedUsername = await AsyncStorage.getItem('userUsername');
        const storedImage = await AsyncStorage.getItem('userProfileImage');
        const storedRole = await AsyncStorage.getItem('userRole');

        setToken(t);
        setMyUserId(id);
        setMyUsername(storedUsername || 'Guest');

        if (storedImage && storedImage !== '') {
          setProfileImage(`${API_URL}/uploads/${storedImage}?t=${Date.now()}`);
        } else {
          setProfileImage(null);
        }

        setRole(storedRole);
        setRoleLoading(false);
      } catch (error) {
        Alert.alert('Error', 'Failed to load user data');
      }
    };

    loadData();
  }, []);

  const fetchTailors = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/tailors?_t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      const data = await res.json();
      console.log('tailors data', data);

      const cleanedData = data.map(t => ({
        ...t,
        specializations:
          typeof t.specializations === 'object' ? t.specializations : {},
        workImages: Array.isArray(t.workImages) ? t.workImages : [],
      }));

      setPortfolios(cleanedData);
    } catch (err) {
      console.error('Error fetching tailors:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveStores = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/stores/live?_t=${Date.now()}`, {
        headers: {
          'Cache-Control': 'no-cache',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();

      if (data.success) {
        setPortfolios(data.stores);
      } else {
        console.error('Failed to fetch live stores', data.message);
      }
    } catch (err) {
      console.error('Error fetching live stores:', err);
    } finally {
      setLoading(false);
    }
  };

  const startChat = async (partnerId, partnerName) => {
    try {
      if (!token || !myUserId) return;

      const res = await fetch(`${API_URL}/api/conversations/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ partnerId }),
      });

      const data = await res.json();
      if (!data.conversation) return;

      navigation.navigate('ChatScreen', {
        room: data.conversation.conversationId,
        username: myUsername,
        userId: myUserId,
        partnerName,
        partnerId,
      });
    } catch (err) {
      console.error('Error starting chat:', err);
    }
  };

  useEffect(() => {
    if (
      view === 'tailors' &&
      (role === 'customer' || role === 'textile_designer')
    )
      fetchTailors();
  }, [view, role]);

  if (roleLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading your experience...</Text>
      </View>
    );
  }

  const Header = () => (
    <SafeAreaView style={styles.headerContainer}>
      <LinearGradient
        colors={isDark ? ['#1A1A1A', '#1A1A1A'] : ['#FFFFFF', '#FAFAFA']}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.leftSection}>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.headerUsername}>{myUsername}</Text>
          </View>

          <View style={styles.rightSection}>
            {/* Only show Track Order and Cart for customers */}
            {isCustomer && (
              <>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => navigation.navigate('TrackOrder')}
                  activeOpacity={0.7}
                >
                  <Icon
                    name="location-outline"
                    size={22}
                    color={isDark ? '#fff' : '#333'}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => navigation.navigate('Cart')}
                  activeOpacity={0.7}
                >
                  <Icon
                    name="cart-outline"
                    size={22}
                    color={isDark ? '#fff' : '#333'}
                  />
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity style={styles.profileButton} activeOpacity={0.8}>
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.profilePlaceholder}>
                  <Icon name="person" size={20} color="#F7931E" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );

  // HOME VIEW
  if (view === 'home') {
    return (
      <View style={styles.container}>
        <Header />

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section with Action Cards */}
          <View style={styles.heroSection}>
            <TouchableOpacity
              style={styles.primaryCard}
              onPress={() => setView('tailors')}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#FF6B35', '#F7931E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradientCard}
              >
                <View style={styles.cardIconWrapper}>
                  <Icon name="cut-outline" size={28} color="#fff" />
                </View>
                <Text style={styles.cardTitle}>Book a Tailor</Text>
                <Text style={styles.cardSubtitle}>
                  Custom stitching experts
                </Text>
                <View style={styles.cardArrow}>
                  <Icon
                    name="arrow-forward"
                    size={18}
                    color="rgba(255,255,255,0.8)"
                  />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryCard}
              onPress={() => {
                fetchLiveStores();
                setView('liveStores');
              }}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#34495E', '#2C3E50']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradientCard}
              >
                <View style={styles.cardIconWrapper}>
                  <Icon name="storefront-outline" size={28} color="#fff" />
                </View>
                <Text style={styles.cardTitle}>Order Fabric</Text>
                <Text style={styles.cardSubtitle}>Premium materials</Text>
                <View style={styles.cardArrow}>
                  <Icon
                    name="arrow-forward"
                    size={18}
                    color="rgba(255,255,255,0.8)"
                  />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Body Measurement Section - Only for customers */}
          {isCustomer && (
            <View style={styles.featureSection}>
              <TouchableOpacity
                style={styles.featureCard}
                onPress={() => navigation.navigate('ImageMeasurement')}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#0051D5', '#007AFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.featureGradient}
                >
                  <View style={styles.featureContent}>
                    <View style={styles.featureIconWrapper}>
                      <Icon name="body-outline" size={26} color="#fff" />
                    </View>
                    <View style={styles.featureText}>
                      <Text style={styles.featureTitle}>Body Measurements</Text>
                      <Text style={styles.featureSubtitle}>
                        Upload photo & get precise measurements
                      </Text>
                    </View>
                    <Icon
                      name="chevron-forward"
                      size={22}
                      color="rgba(255,255,255,0.9)"
                    />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {/* Saved Measurements Card - Only for customers */}
          {isCustomer && savedMeasurements && (
            <View style={styles.measurementCard}>
              <TouchableOpacity
                onPress={() => navigation.navigate('MeasurementHistory')}
                activeOpacity={0.7}
                style={styles.measurementHeader}
              >
                <LinearGradient
                  colors={['#34C759', '#30D158']}
                  style={styles.measurementIconWrapper}
                >
                  <Icon name="checkmark-circle" size={24} color="#fff" />
                </LinearGradient>
                <View style={styles.measurementInfo}>
                  <Text style={styles.measurementTitle}>
                    Saved Measurements
                  </Text>
                  <Text style={styles.measurementSubtitle}>
                    {Object.keys(savedMeasurements).length} measurements saved
                  </Text>
                </View>
                <View style={styles.measurementArrow}>
                  <Icon name="chevron-forward" size={20} color="#F7931E" />
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* All Products Grid */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Featured Products</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('AllProducts')}
                activeOpacity={0.7}
              >
                <Text style={styles.seeAll}>View All</Text>
              </TouchableOpacity>
            </View>

            {loadingProducts ? (
              <View style={styles.productsLoader}>
                <ActivityIndicator size="small" color="#F7931E" />
              </View>
            ) : (
              <View style={styles.productsGrid}>
                {products.map((product, idx) => (
                  <TouchableOpacity
                    key={product._id || idx}
                    style={styles.productCard}
                    onPress={() =>
                      navigation.navigate('ProductDetails', {
                        product,
                      })
                    }
                    activeOpacity={0.95}
                  >
                    <View style={styles.productImageWrapper}>
                      {product.images?.[0] && (
                        <Image
                          source={{
                            uri: product.images[0].startsWith('http')
                              ? product.images[0]
                              : `${API_URL}/product_uploads/${product.images[0]}`,
                          }}
                          style={styles.productImage}
                        />
                      )}
                      <LinearGradient
                        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.3)']}
                        style={styles.productImageOverlay}
                      />
                    </View>

                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={2}>
                        {product.description || product.name || 'No name'}
                      </Text>

                      <View style={styles.priceRow}>
                        <Text style={styles.productPrice}>
                          PKR{' '}
                          {product.stitched === 'stitched'
                            ? product.stitchedData?.price || 'N/A'
                            : product.unstitchedData?.pricePerMeter || 'N/A'}
                        </Text>
                        {product.stitched === 'unstitched' && (
                          <Text style={styles.perMeter}>/m</Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Tailors Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Expert Tailors</Text>
              <TouchableOpacity
                onPress={() => setView('tailors')}
                activeOpacity={0.7}
              >
                <Text style={styles.seeAll}>View All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tailorsScroll}
            >
              {tailors.map((tailor, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.tailorCard}
                  onPress={() =>
                    navigation.navigate('TailorPortfolio', { tailor })
                  }
                  activeOpacity={0.9}
                >
                  <View style={styles.tailorAvatarWrapper}>
                    <Image
                      source={{ uri: tailor.portfolioImage }}
                      style={styles.tailorAvatar}
                    />
                    <LinearGradient
                      colors={['transparent', 'rgba(247, 147, 30, 0.3)']}
                      style={styles.tailorAvatarOverlay}
                    />
                  </View>
                  <Text style={styles.tailorName} numberOfLines={1}>
                    {tailor.username}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.bottomSpacing} />
        </ScrollView>
      </View>
    );
  }

  // TAILORS VIEW
  if (view === 'tailors') {
    if (loading) {
      return (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading tailors...</Text>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <Header />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setView('home')}
            activeOpacity={0.7}
          >
            <Icon name="arrow-back" size={22} color="#F7931E" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Our Tailors</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.listContainer}>
          {portfolios.map((tailor, index) => (
            <View key={index} style={styles.tailorDetailCard}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('TailorPortfolio', { tailor })
                }
                activeOpacity={0.95}
              >
                <View style={styles.tailorBannerWrapper}>
                  <Image
                    source={{ uri: tailor.portfolioImage }}
                    style={styles.tailorBanner}
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                    style={styles.tailorBannerOverlay}
                  />
                </View>
                <View style={styles.tailorContent}>
                  <Text style={styles.tailorDetailName}>{tailor.username}</Text>
                  <Text style={styles.tailorIntro} numberOfLines={3}>
                    {tailor.intro}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Only show Start Chat button for customers */}
              {isCustomer && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => startChat(tailor.userId, tailor.username)}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#F7931E', '#FF8C42']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.actionButtonGradient}
                  >
                    <Icon name="chatbubble-outline" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Start Chat</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (view === 'liveStores') {
    if (loading) {
      return (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading stores...</Text>
        </View>
      );
    }

    if (portfolios.length === 0) {
      return (
        <View style={styles.container}>
          <Header />
          <View style={styles.emptyState}>
            <Icon name="storefront-outline" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No live stores available</Text>
            <TouchableOpacity
              style={styles.backToHomeBtn}
              onPress={() => setView('home')}
              activeOpacity={0.85}
            >
              <Text style={styles.backToHomeText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <Header />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setView('home')}
            activeOpacity={0.7}
          >
            <Icon name="arrow-back" size={22} color="#F7931E" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Fabric Stores</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.listContainer}>
          {portfolios.map((store, index) => (
            <View key={index} style={styles.storeCard}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ListingProducts', { store })
                }
                activeOpacity={0.95}
              >
                {store.storeBanner && (
                  <View style={styles.storeBannerWrapper}>
                    <Image
                      source={{ uri: store.storeBanner }}
                      style={styles.storeBanner}
                    />
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.6)']}
                      style={styles.storeBannerOverlay}
                    />
                  </View>
                )}
                <View style={styles.storeInfo}>
                  {store.storeLogo && (
                    <Image
                      source={{ uri: store.storeLogo }}
                      style={styles.storeLogo}
                    />
                  )}
                  <View style={styles.storeDetails}>
                    <Text style={styles.storeName}>{store.storeName}</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => startChat(store.userId, store.storeName)}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#F7931E', '#FF8C42']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionButtonGradient}
                >
                  <Icon name="chatbubble-outline" size={18} color="#fff" />
                  <Text style={styles.actionButtonText}>Contact Store</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return null;
}

const getStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#F8F9FA',
    },
    headerContainer: {
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.05,
      shadowRadius: 8,
      elevation: 4,
    },
    headerGradient: {
      paddingBottom: 4,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    leftSection: {
      flex: 1,
    },
    greeting: {
      fontSize: 13,
      color: isDark ? '#999' : '#666',
      marginBottom: 4,
      fontWeight: '500',
    },
    headerUsername: {
      fontSize: 24,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.5,
    },
    rightSection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
    },
    profileButton: {
      marginLeft: 4,
    },
    profileImage: {
      width: 42,
      height: 42,
      borderRadius: 21,
      borderWidth: 2.5,
      borderColor: '#F7931E',
    },
    profilePlaceholder: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: isDark ? '#2A2A2A' : '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2.5,
      borderColor: '#F7931E',
    },
    scrollContainer: {
      paddingBottom: 24,
    },
    heroSection: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 20,
      gap: 12,
    },
    primaryCard: {
      flex: 1,
      height: 170,
      borderRadius: 24,
      overflow: 'hidden',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 12,
      elevation: 10,
    },
    secondaryCard: {
      flex: 1,
      height: 170,
      borderRadius: 24,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 10,
    },
    gradientCard: {
      flex: 1,
      padding: 20,
      justifyContent: 'space-between',
    },
    cardIconWrapper: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 8,
    },
    cardTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: 4,
      letterSpacing: -0.3,
    },
    cardSubtitle: {
      fontSize: 13,
      color: 'rgba(255, 255, 255, 0.95)',
      fontWeight: '500',
    },
    cardArrow: {
      position: 'absolute',
      bottom: 20,
      right: 20,
    },
    featureSection: {
      paddingHorizontal: 20,
      paddingTop: 16,
    },
    featureCard: {
      borderRadius: 20,
      overflow: 'hidden',
      shadowColor: '#007AFF',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    featureGradient: {
      padding: 18,
    },
    featureContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    featureIconWrapper: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    featureText: {
      flex: 1,
    },
    featureTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: 4,
      letterSpacing: -0.2,
    },
    featureSubtitle: {
      fontSize: 13,
      color: 'rgba(255, 255, 255, 0.9)',
      fontWeight: '500',
    },
    section: {
      marginTop: 32,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.5,
    },
    seeAll: {
      fontSize: 15,
      fontWeight: '700',
      color: '#F7931E',
    },
    productsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 20,
      gap: 12,
    },
    productCard: {
      width: (width - 52) / 2,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 20,
      marginBottom: 0,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDark ? 0.4 : 0.1,
      shadowRadius: 10,
      elevation: 5,
    },
    productImageWrapper: {
      position: 'relative',
      height: 160,
      backgroundColor: isDark ? '#2A2A2A' : '#F0F0F0',
    },
    productImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    productImageOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 40,
    },
    badge: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: '#FF6B6B',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      shadowColor: '#FF6B6B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 4,
      elevation: 4,
    },
    badgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    productInfo: {
      padding: 14,
      position: 'relative',
    },
    productName: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
      minHeight: 36,
      lineHeight: 18,
      letterSpacing: -0.2,
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
    },
    productPrice: {
      fontSize: 16,
      fontWeight: '800',
      color: '#F7931E',
      letterSpacing: -0.3,
    },
    perMeter: {
      fontSize: 11,
      color: isDark ? '#999' : '#666',
      marginLeft: 3,
      fontWeight: '600',
    },
    addToCartBtn: {
      position: 'absolute',
      bottom: 14,
      right: 14,
      backgroundColor: '#F7931E',
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.5,
      shadowRadius: 5,
      elevation: 6,
    },
    tailorsScroll: {
      paddingLeft: 20,
      paddingRight: 8,
    },
    tailorCard: {
      alignItems: 'center',
      marginRight: 18,
      width: 100,
    },
    tailorAvatarWrapper: {
      width: 85,
      height: 85,
      borderRadius: 42.5,
      borderWidth: 3.5,
      borderColor: '#F7931E',
      marginBottom: 10,
      overflow: 'hidden',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 6,
      elevation: 6,
      position: 'relative',
    },
    tailorAvatar: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    tailorAvatarOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 30,
    },

    tailorName: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 5,
      textAlign: 'center',
      letterSpacing: -0.2,
    },
    ratingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: isDark
        ? 'rgba(255, 215, 0, 0.15)'
        : 'rgba(255, 215, 0, 0.2)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 10,
    },
    rating: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#FFD700' : '#B8860B',
    },
    subHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#2A2A2A' : '#F0F0F0',
    },
    backBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    pageTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.4,
    },
    listContainer: {
      padding: 20,
    },
    tailorDetailCard: {
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 24,
      marginBottom: 18,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.4 : 0.12,
      shadowRadius: 12,
      elevation: 6,
    },
    tailorBannerWrapper: {
      position: 'relative',
      height: 200,
    },
    tailorBanner: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    tailorBannerOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 120,
    },
    tailorContent: {
      padding: 20,
    },
    tailorDetailName: {
      fontSize: 22,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
      letterSpacing: -0.5,
    },
    tailorIntro: {
      fontSize: 14,
      color: isDark ? '#AAA' : '#666',
      lineHeight: 21,
      marginBottom: 16,
      fontWeight: '500',
    },
    statsRow: {
      flexDirection: 'row',
      gap: 24,
    },
    stat: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    statText: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#CCC' : '#555',
    },
    actionButton: {
      marginHorizontal: 20,
      marginBottom: 20,
      borderRadius: 14,
      overflow: 'hidden',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 8,
    },
    actionButtonGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingVertical: 16,
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    storeCard: {
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 24,
      marginBottom: 18,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.4 : 0.12,
      shadowRadius: 12,
      elevation: 6,
    },
    storeBannerWrapper: {
      position: 'relative',
      height: 180,
    },
    storeBanner: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    storeBannerOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 100,
    },
    storeInfo: {
      flexDirection: 'row',
      padding: 20,
      alignItems: 'center',
    },
    storeLogo: {
      width: 64,
      height: 64,
      borderRadius: 32,
      borderWidth: 3,
      borderColor: isDark ? '#2A2A2A' : '#F0F0F0',
      marginRight: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    storeDetails: {
      flex: 1,
    },
    storeName: {
      fontSize: 19,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 6,
      letterSpacing: -0.3,
    },
    storeMetrics: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    metricText: {
      fontSize: 13,
      color: isDark ? '#999' : '#666',
      marginLeft: 4,
      fontWeight: '600',
    },
    metricDivider: {
      fontSize: 13,
      color: isDark ? '#555' : '#CCC',
      marginHorizontal: 8,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
    },
    emptyText: {
      fontSize: 19,
      fontWeight: '700',
      color: isDark ? '#666' : '#999',
      marginTop: 20,
      marginBottom: 30,
      letterSpacing: -0.3,
    },
    backToHomeBtn: {
      backgroundColor: '#F7931E',
      paddingHorizontal: 36,
      paddingVertical: 16,
      borderRadius: 14,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 8,
    },
    backToHomeText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#000000' : '#F8F9FA',
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#888' : '#666',
    },
    bottomSpacing: {
      height: 30,
    },
    measurementCard: {
      marginHorizontal: 20,
      marginTop: 20,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 20,
      padding: 18,
      shadowColor: '#34C759',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    },
    measurementHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    measurementIconWrapper: {
      width: 52,
      height: 52,
      borderRadius: 26,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 14,
    },
    measurementInfo: {
      flex: 1,
    },
    measurementTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
      letterSpacing: -0.3,
    },
    measurementSubtitle: {
      fontSize: 14,
      color: isDark ? '#999' : '#666',
      fontWeight: '600',
    },
    measurementArrow: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDark ? '#2A2A2A' : '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
    },
    productsLoader: {
      paddingVertical: 40,
      alignItems: 'center',
    },
  });
