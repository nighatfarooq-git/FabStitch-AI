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
  Dimensions,
  RefreshControl,
  Modal,
} from 'react-native';
import { API_URL } from '../config';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

export default function AllProducts({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [token, setToken] = useState(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('default');

  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);

  const filterOptions = [
    { value: 'default', label: 'Default (Old to New)', icon: 'list-outline' },
    { value: 'mixed', label: 'Mixed', icon: 'shuffle-outline' },
    {
      value: 'price_low',
      label: 'Price: Low to High',
      icon: 'arrow-up-outline',
    },
    {
      value: 'price_high',
      label: 'Price: High to Low',
      icon: 'arrow-down-outline',
    },
    { value: 'new', label: 'Newest First', icon: 'time-outline' },
    { value: 'old', label: 'Oldest First', icon: 'hourglass-outline' },
  ];

  useEffect(() => {
    const getToken = async () => {
      const t = await AsyncStorage.getItem('token');
      setToken(t);
    };
    getToken();
  }, []);

  const fetchProducts = async (filterValue = selectedFilter) => {
    try {
      setLoading(true);

      let url;
      if (filterValue === 'default') {
        // Use existing API for default behavior
        url = `${API_URL}/api/products/all`;
      } else {
        // Use filtered API for other options
        url = `${API_URL}/api/products/filtered?sortBy=${filterValue}&limit=100`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  };

  const applyFilter = async filterValue => {
    setSelectedFilter(filterValue);
    setFilterModalVisible(false);
    await fetchProducts(filterValue);
  };

  useEffect(() => {
    if (token) fetchProducts();
  }, [token]);

  const getFilterLabel = () => {
    const filter = filterOptions.find(f => f.value === selectedFilter);
    return filter ? filter.label : 'Default';
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="arrow-back" size={22} color="#F7931E" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>All Products</Text>
          <TouchableOpacity
            style={styles.filterBtn}
            onPress={() => setFilterModalVisible(true)}
            activeOpacity={0.7}
          >
            <Icon name="filter" size={20} color="#F7931E" />
          </TouchableOpacity>
        </View>

        {/* Active Filter Indicator */}
        {selectedFilter !== 'default' && (
          <View style={styles.activeFilterBar}>
            <Text style={styles.activeFilterText}>{getFilterLabel()}</Text>
            <TouchableOpacity
              onPress={() => applyFilter('default')}
              activeOpacity={0.7}
            >
              <Icon name="close-circle" size={18} color="#F7931E" />
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#F7931E']}
            tintColor="#F7931E"
          />
        }
      >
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

        {products.length === 0 && (
          <View style={styles.emptyState}>
            <Icon name="bag-outline" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No products available</Text>
          </View>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setFilterModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort By</Text>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                activeOpacity={0.7}
              >
                <Icon name="close" size={24} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterScrollView}>
              <View style={styles.filterOptions}>
                {filterOptions.map(option => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.filterOption,
                      selectedFilter === option.value &&
                        styles.filterOptionActive,
                    ]}
                    onPress={() => applyFilter(option.value)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.filterOptionLeft}>
                      <View
                        style={[
                          styles.filterIconWrapper,
                          selectedFilter === option.value &&
                            styles.filterIconWrapperActive,
                        ]}
                      >
                        <Icon
                          name={option.icon}
                          size={20}
                          color={
                            selectedFilter === option.value ? '#fff' : '#F7931E'
                          }
                        />
                      </View>
                      <Text
                        style={[
                          styles.filterOptionText,
                          selectedFilter === option.value &&
                            styles.filterOptionTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </View>
                    {selectedFilter === option.value && (
                      <Icon name="checkmark-circle" size={24} color="#F7931E" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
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
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 16,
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
    filterBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: isDark ? '#2A2A2A' : '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 3,
    },
    pageTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.4,
    },
    activeFilterBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 10,
      backgroundColor: isDark ? '#2A2A2A' : '#FFF5E6',
      borderTopWidth: 1,
      borderTopColor: isDark ? '#333' : '#FFE8CC',
    },
    activeFilterText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#F7931E',
    },
    scrollContainer: {
      paddingTop: 20,
      paddingBottom: 24,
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
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 80,
    },
    emptyText: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#666' : '#999',
      marginTop: 16,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 30,
      maxHeight: '70%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#2A2A2A' : '#F0F0F0',
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.4,
    },
    filterScrollView: {
      maxHeight: 400,
    },
    filterOptions: {
      padding: 20,
    },
    filterOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      backgroundColor: isDark ? '#2A2A2A' : '#F8F9FA',
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    filterOptionActive: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFF5E6',
      borderColor: '#F7931E',
    },
    filterOptionLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    filterIconWrapper: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: isDark ? '#1A1A1A' : '#FFE8CC',
      justifyContent: 'center',
      alignItems: 'center',
    },
    filterIconWrapperActive: {
      backgroundColor: '#F7931E',
    },
    filterOptionText: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      letterSpacing: -0.2,
    },
    filterOptionTextActive: {
      color: '#F7931E',
      fontWeight: '700',
    },
  });
