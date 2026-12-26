import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  RefreshControl,
  ActivityIndicator,
  FlatList,
  Dimensions,
} from 'react-native';
import { API_URL } from '../config';

const { width } = Dimensions.get('window');

function FabricVendorDashboard({ navigation }) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'stores'
  const [orders, setOrders] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    totalWorth: 0,
    totalEarnings: 0,
    pending: 0,
    dispatched: 0,
    delivered: 0,
    cancelled: 0,
  });

  const isFocused = useIsFocused();

  useEffect(() => {
    // Load current user ID
    const loadUserId = async () => {
      const userId = await AsyncStorage.getItem('userId');
      setCurrentUserId(userId);
    };
    loadUserId();
  }, []);

  useEffect(() => {
    if (isFocused) {
      if (activeTab === 'orders') {
        fetchVendorOrders();
      } else {
        fetchAllStores();
      }
    }
  }, [activeTab, isFocused]);

  const fetchVendorOrders = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');
      const vendorId = userId;
      console.log('vendor id ', vendorId);
      const response = await fetch(`${API_URL}/api/Vendor/${vendorId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      console.log('vendor data', data);
      if (response.ok) {
        setOrders(data);
        calculateStats(data);
      } else {
        Alert.alert('Error', 'Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Updated FabricVendorDashboard.jsx - fetchAllStores function

  const fetchAllStores = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const userRole = await AsyncStorage.getItem('userRole');

      console.log('🔑 Token:', token ? 'exists' : 'missing');
      console.log('👤 User role:', userRole);

      if (!token) {
        Alert.alert('Error', 'Please login again');
        return;
      }

      const response = await fetch(`${API_URL}/api/allStores`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Response status:', response.status);

      // Handle unauthorized
      if (response.status === 401) {
        console.error('❌ Unauthorized - Token may be expired');
        Alert.alert('Session Expired', 'Please login again', [
          {
            text: 'OK',
            onPress: async () => {
              await AsyncStorage.clear();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            },
          },
        ]);
        return;
      }

      // Handle forbidden
      if (response.status === 403) {
        console.error('❌ Forbidden - User does not have permission');
        Alert.alert(
          'Access Denied',
          'You do not have permission to view stores',
        );
        return;
      }

      const data = await response.json();
      console.log('📦 All stores response:', data);

      if (response.ok) {
        if (Array.isArray(data)) {
          if (data.length > 0) {
            console.log('🔍 Sample store structure:', data[0]);
          }
          setStores(data);
        } else if (data.stores && Array.isArray(data.stores)) {
          // Handle if API returns { stores: [...] }
          console.log('🔍 Sample store structure:', data.stores[0]);
          setStores(data.stores);
        } else {
          console.error('❌ Unexpected data format:', data);
          Alert.alert('Error', 'Unexpected data format from server');
        }
      } else {
        console.error('❌ API Error:', data);
        Alert.alert('Error', data.message || 'Failed to fetch stores');
      }
    } catch (error) {
      console.error('❌ Error fetching stores:', error);
      Alert.alert('Error', 'Network error occurred: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Updated Store.jsx - fetchStore function with better auth handling

  const fetchStore = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const uid = await AsyncStorage.getItem('userId');

      console.log('🔍 Fetching store details for:', store._id);
      console.log('🔑 Token:', token ? 'exists' : 'missing');
      console.log('👤 User ID:', uid);
      console.log('📦 Initial store data:', store);

      if (!token) {
        Alert.alert('Error', 'Please login again');
        setLoading(false);
        return;
      }

      // Try the API call
      try {
        const res = await axios.get(
          `${API_URL}/api/stores/${store._id}/${uid}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        console.log('✅ Fetched store data:', res.data);
        setStoreData(res.data);
      } catch (apiError) {
        console.error(
          '❌ API Error:',
          apiError.response?.status,
          apiError.response?.data,
        );
        if (apiError.response?.status === 401) {
          Alert.alert('Session Expired', 'Please login again');
          setLoading(false);
          return;
        }

        if (
          apiError.response?.status === 404 ||
          apiError.response?.status === 403
        ) {
          console.log('⚠️ API returned 404/403, using store data from params');
          // Use the store data we already have from navigation
          if (store && store._id) {
            setStoreData(store);
          } else {
            Alert.alert('Error', 'Store not found');
          }
        } else {
          if (store && store._id) {
            console.log('⚠️ Using store data from params as fallback');
            setStoreData(store);
          } else {
            Alert.alert('Error', 'Failed to load store details');
          }
        }
      }
    } catch (error) {
      console.error('❌ General error:', error);
      if (store && store._id) {
        console.log('⚠️ Using store data from params (last resort)');
        setStoreData(store);
      } else {
        Alert.alert('Error', 'Failed to load store details');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAllStoresAlternative = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');

      console.log('🔑 Fetching stores with userId:', userId);

      if (!token) {
        Alert.alert('Error', 'Please login again');
        return;
      }

      const response = await fetch(`${API_URL}/api/stores?status=active`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Response status:', response.status);

      if (response.status === 401) {
        Alert.alert('Session Expired', 'Please login again');
        return;
      }

      const data = await response.json();
      console.log('📦 Stores response:', data);

      if (response.ok) {
        const allStores = Array.isArray(data) ? data : data.stores || [];
        setStores(allStores);
      } else {
        console.error('❌ API Error:', data);
        Alert.alert('Error', data.message || 'Failed to fetch stores');
      }
    } catch (error) {
      console.error('❌ Error fetching stores:', error);
      Alert.alert('Error', 'Network error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };
  const calculateStats = ordersList => {
    const totalWorth = ordersList.reduce((sum, order) => {
      const price = Number(order.totalPrice) || 0;
      return sum + price;
    }, 0);
    const totalEarnings = ordersList
      .filter(order => order.status === 'delivered')
      .reduce((sum, order) => {
        const price = Number(order.totalPrice) || 0;
        return sum + price;
      }, 0);

    const stats = {
      total: ordersList.length,
      totalWorth: totalWorth,
      totalEarnings: totalEarnings,
      pending: ordersList.filter(o => o.status === 'pending').length,
      dispatched: ordersList.filter(o => o.status === 'dispatched').length,
      delivered: ordersList.filter(o => o.status === 'delivered').length,
      cancelled: ordersList.filter(o => o.status === 'cancelled').length,
    };

    console.log('📊 Stats calculated:', stats);
    setStats(stats);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'orders') {
      await fetchVendorOrders();
    } else {
      await fetchAllStores();
    }
    setRefreshing(false);
  };

  const getStatusColor = status => {
    switch (status) {
      case 'pending':
        return '#FF9500';
      case 'dispatched':
        return '#007AFF';
      case 'delivered':
        return '#34C759';
      case 'cancelled':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  const getStatusIcon = status => {
    switch (status) {
      case 'pending':
        return '⏳';
      case 'dispatched':
        return '🚚';
      case 'delivered':
        return '✅';
      case 'cancelled':
        return '❌';
      default:
        return '📋';
    }
  };

  const formatDate = dateString => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const filteredOrders = orders.filter(
    order =>
      order.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order._id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredStores = stores.filter(
    store =>
      store.storeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.ownerName?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleStorePress = store => {
    navigation.navigate('ListingProducts', { store });
  };

  const renderStatsCard = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statsCard}>
        {/* Top Row: Total Orders, Orders Worth, Total Earnings */}
        <View style={styles.statsTopRow}>
          {/* Total Orders */}
          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>📊</Text>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>

          {/* Orders Worth (All orders) */}
          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>RS</Text>
            <Text style={styles.statValue}>
              {stats.totalWorth?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.statLabel}>Orders Worth</Text>
          </View>

          {/* Total Earnings (Delivered only) */}
          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={[styles.statValue, styles.earningsValue]}>
              {stats.totalEarnings?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.statLabel}>Total Earnings</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.statsDivider} />

        {/* Bottom Row: Status breakdown */}
        <View style={styles.statsGrid}>
          <View style={styles.statSmall}>
            <View
              style={[
                styles.statDot,
                { backgroundColor: getStatusColor('pending') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.pending}</Text>
            <Text style={styles.statSmallLabel}>Pending</Text>
          </View>

          <View style={styles.statSmall}>
            <View
              style={[
                styles.statDot,
                { backgroundColor: getStatusColor('dispatched') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.dispatched}</Text>
            <Text style={styles.statSmallLabel}>Dispatched</Text>
          </View>

          <View style={styles.statSmall}>
            <View
              style={[
                styles.statDot,
                { backgroundColor: getStatusColor('delivered') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.delivered}</Text>
            <Text style={styles.statSmallLabel}>Delivered</Text>
          </View>

          <View style={styles.statSmall}>
            <View
              style={[
                styles.statDot,
                { backgroundColor: getStatusColor('cancelled') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.cancelled}</Text>
            <Text style={styles.statSmallLabel}>Cancelled</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderOrderCard = ({ item }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() =>
        navigation.navigate('VendorOrderDetails', { orderId: item._id })
      }
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderTitleRow}>
          <Text style={styles.orderIcon}>{getStatusIcon(item.status)}</Text>
          <View style={styles.orderTitleContent}>
            <Text style={styles.orderTitle} numberOfLines={1}>
              Order #{item._id.slice(-8)}
            </Text>
            <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) },
          ]}
        >
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.orderBody}>
        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Customer</Text>
          <Text style={styles.orderDetailValue}>
            {item.customerName || 'N/A'}
          </Text>
        </View>

        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Items</Text>
          <Text style={styles.orderDetailValue}>{item.items?.length || 0}</Text>
        </View>

        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Price</Text>
          <Text style={[styles.orderDetailValue, styles.priceText]}>
            Rs. {item.totalPrice?.toLocaleString() || 'N/A'}
          </Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.viewDetailsText}>View Details →</Text>
      </View>
    </TouchableOpacity>
  );

  const renderStoreCard = ({ item }) => {
    console.log('🏪 Store card data:', item); // Debug log

    return (
      <TouchableOpacity
        style={styles.storeCard}
        onPress={() => {
          console.log('🔗 Navigating to store:', item._id);
          // Pass the complete store object with userId
          navigation.navigate('Store', {
            store: {
              _id: item._id,
              storeName: item.storeName,
              storeIntro: item.storeIntro || item.description,
              storeBanner: item.storeBanner || item.storeImage,
              storeLogo: item.storeLogo || item.storeImage,
              storeImage: item.storeImage,
              ownerName: item.ownerName,
              address: item.address,
              phone: item.phone,
              totalProducts: item.totalProducts,
              rating: item.rating,
              userId: item.userId || item.ownerId, // Important: store owner's ID
              // Include all available fields
              ...item,
            },
          });
        }}
        activeOpacity={0.7}
      >
        <View style={styles.storeImageContainer}>
          {item.storeImage || item.storeBanner || item.storeLogo ? (
            <Image
              source={{
                uri: item.storeImage || item.storeBanner || item.storeLogo,
              }}
              style={styles.storeImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.storePlaceholder}>
              <Text style={styles.storePlaceholderText}>🏪</Text>
            </View>
          )}
        </View>

        <View style={styles.storeInfo}>
          <Text style={styles.storeName} numberOfLines={1}>
            {item.storeName}
          </Text>
          <Text style={styles.storeOwner}>Owner: {item.ownerName}</Text>

          {item.address && (
            <Text style={styles.storeAddress} numberOfLines={2}>
              📍 {item.address}
            </Text>
          )}

          {item.phone && <Text style={styles.storePhone}>📞 {item.phone}</Text>}

          <View style={styles.storeMetrics}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{item.totalProducts || 0}</Text>
              <Text style={styles.metricLabel}>Products</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{item.rating || 'N/A'}</Text>
              <Text style={styles.metricLabel}>Rating</Text>
            </View>
          </View>
        </View>

        {/* Visual indicator that card is clickable */}
        <View style={styles.viewStoreIndicator}>
          <Text style={styles.viewStoreText}>View Store →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>
        {activeTab === 'orders' ? '📋' : '🏪'}
      </Text>
      <Text style={styles.emptyTitle}>
        {activeTab === 'orders' ? 'No Orders Yet' : 'No Stores Found'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'orders'
          ? 'Your orders will appear here once customers place them'
          : 'Check back later for vendor stores'}
      </Text>
    </View>
  );

  const renderOrders = () => (
    <View style={styles.contentContainer}>
      {renderStatsCard()}

      {loading && orders.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      ) : filteredOrders.length === 0 ? (
        renderEmptyState()
      ) : (
        <View style={styles.ordersListContainer}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <FlatList
            data={filteredOrders}
            renderItem={renderOrderCard}
            keyExtractor={item => item._id}
            scrollEnabled={false}
          />
        </View>
      )}
    </View>
  );

  const renderStores = () => (
    <View style={styles.contentContainer}>
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search stores by name or owner..."
            placeholderTextColor="#999"
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>
      </View>

      {loading && stores.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading stores...</Text>
        </View>
      ) : filteredStores.length === 0 ? (
        renderEmptyState()
      ) : (
        <View style={styles.storesListContainer}>
          <Text style={styles.sectionTitle}>
            {filteredStores.length} Store
            {filteredStores.length !== 1 ? 's' : ''} Found
          </Text>
          <View style={styles.storesGrid}>
            <FlatList
              data={filteredStores}
              renderItem={renderStoreCard}
              keyExtractor={item => item._id}
              scrollEnabled={false}
              // 👇 ADD THIS LINE for two columns
              numColumns={2}
              // 👇 ADD THIS LINE for spacing between columns
              columnWrapperStyle={styles.row}
            />
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>Manage your business</Text>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orders' && styles.activeTab]}
          onPress={() => setActiveTab('orders')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'orders' && styles.activeTabText,
            ]}
          >
            📋 My Orders
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'stores' && styles.activeTab]}
          onPress={() => setActiveTab('stores')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'stores' && styles.activeTabText,
            ]}
          >
            🏪 All Stores
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#F7931E"
          />
        }
      >
        {activeTab === 'orders' ? renderOrders() : renderStores()}
      </ScrollView>
    </View>
  );
}

export default FabricVendorDashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#F7931E',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
  },
  activeTabText: {
    color: '#F7931E',
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  statsContainer: {
    marginBottom: 24,
  },
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statsTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statItemTop: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F7931E',
    marginBottom: 4,
  },
  earningsValue: {
    color: '#34C759',
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    textAlign: 'center',
  },
  statsDivider: {
    height: 1,
    backgroundColor: '#E5E5EA',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statSmall: {
    alignItems: 'center',
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 6,
  },
  statSmallValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  statSmallLabel: {
    fontSize: 10,
    color: '#8E8E93',
    fontWeight: '600',
  },
  searchContainer: {
    marginBottom: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1A1A1A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#8E8E93',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
  ordersListContainer: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  orderTitleContent: {
    flex: 1,
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  orderDate: {
    fontSize: 12,
    color: '#8E8E93',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  orderBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E5EA',
  },
  orderDetail: {
    flex: 1,
  },
  orderDetailLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginBottom: 4,
    fontWeight: '600',
  },
  orderDetailValue: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  priceText: {
    color: '#F7931E',
    fontWeight: '700',
    fontSize: 14,
  },
  orderFooter: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
  viewDetailsText: {
    fontSize: 13,
    color: '#F7931E',
    fontWeight: '600',
  },
  storesListContainer: {
    marginTop: 8,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 10, // Add space between rows
  },

  storesGrid: {
    paddingHorizontal: 0,
  },
  storeCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    margin: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  storeImageContainer: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: '#F5F5F5',
    position: 'relative',
  },
  storeImage: {
    width: '100%',
    height: '100%',
  },
  storePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  storePlaceholderText: {
    fontSize: 40,
  },
  ownStoreBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F7931E',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ownStoreBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  storeInfo: {
    flex: 1,
  },
  storeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  storeOwner: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  storeAddress: {
    fontSize: 12,
    color: '#5E5E5E',
    marginBottom: 4,
  },
  storePhone: {
    fontSize: 11,
    color: '#8E8E93',
    marginBottom: 12,
  },
  storeMetrics: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingTop: 12,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F7931E',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
  },
  viewStoreIndicator: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    alignItems: 'center',
  },
  viewStoreText: {
    fontSize: 12,
    color: '#F7931E',
    fontWeight: '600',
  },
});
