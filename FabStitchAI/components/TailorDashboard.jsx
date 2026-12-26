// TailorDashboard.jsx - FIXED VERSION WITH PORTFOLIO IMAGES
import React, { useEffect, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';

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
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';

const { width } = Dimensions.get('window');

function TailorDashboard({ navigation }) {
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [tailors, setTailors] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [authUserId, setAuthUserId] = useState(null);
  const [allTailors, setAllTailors] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    totalWorth: 0,
    totalEarnings: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
  });
  const isFocused = useIsFocused();

  useEffect(() => {
    fetchAllTailors();
    loadUserData();
  }, []);

  useEffect(() => {
    if (isFocused) {
      if (activeTab === 'orders' && authUserId) {
        fetchOrders(authUserId);
      } else if (activeTab === 'tailors') {
        fetchAllTailors();
      }
    }
  }, [activeTab, authUserId, isFocused]);

  const loadUserData = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      setAuthUserId(userId);
    } catch (err) {
      console.error('Error loading user data:', err);
    }
  };

  const fetchOrders = async id => {
    if (!id) return;

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');

      const res = await axios.get(`${API_URL}/api/tailor/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('orders data', res.data);
      setOrders(res.data.data || []);
      calculateStats(res.data.data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
      Alert.alert('Error', 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllTailors = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/alltailorPortfolios`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('tailors portfolios', res.data);
      if (res.data) {
        // ✅ Filter out deleted portfolios
        const activeTailors = res.data.filter(
          t => t.isDeleted !== true && t.deleted !== true,
        );

        // Then apply search filter
        const filtered = activeTailors.filter(
          t =>
            t.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.intro.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.address.toLowerCase().includes(searchQuery.toLowerCase()),
        );
        setAllTailors(activeTailors);
        setTailors(filtered);
      }
    } catch (error) {
      console.error('Error fetching tailors:', error);
      Alert.alert('Error', 'Failed to load tailors');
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
      .filter(order => order.status === 'completed')
      .reduce((sum, order) => {
        const price = Number(order.totalPrice) || 0;
        return sum + price;
      }, 0);

    const stats = {
      total: ordersList.length,
      totalWorth: totalWorth,
      totalEarnings: totalEarnings,
      pending: ordersList.filter(o => o.status === 'pending').length,
      inProgress: ordersList.filter(o => o.status === 'in-progress').length,
      cancelled: ordersList.filter(o => o.status === 'cancelled').length,
      completed: ordersList.filter(o => o.status === 'completed').length,
    };

    console.log('📊 Stats calculated:', stats);
    setStats(stats);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'orders') {
      await fetchOrders(authUserId);
    } else {
      await fetchAllTailors();
    }
    setRefreshing(false);
  };

  const handleOrderPress = order => {
    console.log('order details', order);
    navigation.navigate('OrderDetails', { order });
  };

  const handleTailorPress = tailor => {
    navigation.navigate('TailorPortfolio', { tailorId: tailor._id, tailor });
  };

  const getStatusColor = status => {
    switch (status) {
      case 'pending':
        return '#FF9500';
      case 'in-progress':
        return '#007AFF';
      case 'completed':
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
      case 'in-progress':
        return '🧵';
      case 'completed':
        return '✅';
      case 'cancelled':
        return '❌';
      default:
        return '📋';
    }
  };

  // ✅ NEW: Helper function to get proper image URI
  const getTailorImageUri = tailor => {
    if (!tailor.portfolioImage) return null;

    // If it's already a full URL, return as-is
    if (tailor.portfolioImage.startsWith('http')) {
      return tailor.portfolioImage;
    }

    // Otherwise, construct the full URL
    return `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${
      tailor.portfolioImage
    }`;
  };

  const renderStatsCard = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statsCard}>
        <View style={styles.statsTopRow}>
          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>📊</Text>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>

          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>RS</Text>
            <Text style={styles.statValue}>
              {stats.totalWorth?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.statLabel}>Orders Worth</Text>
          </View>

          <View style={styles.statItemTop}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={[styles.statValue, styles.earningsValue]}>
              {stats.totalEarnings?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.statLabel}>Total Earnings</Text>
          </View>
        </View>

        <View style={styles.statsDivider} />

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
                { backgroundColor: getStatusColor('in-progress') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.inProgress}</Text>
            <Text style={styles.statSmallLabel}>In Progress</Text>
          </View>

          <View style={styles.statSmall}>
            <View
              style={[
                styles.statDot,
                { backgroundColor: getStatusColor('completed') },
              ]}
            />
            <Text style={styles.statSmallValue}>{stats.completed}</Text>
            <Text style={styles.statSmallLabel}>Completed</Text>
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

  const renderOrderCard = order => (
    <TouchableOpacity
      key={order._id}
      style={styles.orderCard}
      onPress={() => handleOrderPress(order)}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderTitleRow}>
          <Text style={styles.orderIcon}>{getStatusIcon(order.status)}</Text>
          <View style={styles.orderTitleContent}>
            <Text style={styles.orderTitle} numberOfLines={1}>
              {order.category?.specName || 'Custom Order'}
            </Text>
            <Text style={styles.orderDate}>
              {new Date(order.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(order.status) },
          ]}
        >
          <Text style={styles.statusText}>
            {order.status?.toUpperCase() || 'N/A'}
          </Text>
        </View>
      </View>

      <View style={styles.orderBody}>
        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Customer</Text>
          <Text style={styles.orderDetailValue}>
            {order.customerName || 'N/A'}
          </Text>
        </View>

        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Delivery Days</Text>
          <Text style={styles.orderDetailValue}>
            {order.category?.days || 'TBD'}
          </Text>
        </View>

        <View style={styles.orderDetail}>
          <Text style={styles.orderDetailLabel}>Price</Text>
          <Text style={[styles.orderDetailValue, styles.priceText]}>
            PKR {order.totalPrice?.toLocaleString() || 'N/A'}
          </Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.viewDetailsText}>View Details →</Text>
      </View>
    </TouchableOpacity>
  );

  // ✅ FIXED: Updated renderTailorCard with proper image handling
  const renderTailorCard = tailor => {
    const imageUri = getTailorImageUri(tailor);

    return (
      <TouchableOpacity
        key={tailor._id}
        style={styles.tailorCard}
        onPress={() => handleTailorPress(tailor)}
      >
        <View style={styles.tailorImageContainer}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.tailorImage}
              resizeMode="cover"
              onError={error => {
                console.log(
                  'Image load error for',
                  tailor.username,
                  ':',
                  error.nativeEvent.error,
                );
              }}
            />
          ) : (
            <View style={styles.tailorPlaceholder}>
              <Text style={styles.tailorPlaceholderText}>👔</Text>
            </View>
          )}
        </View>

        <View style={styles.tailorInfo}>
          <Text style={styles.tailorName} numberOfLines={1}>
            {tailor.username}
          </Text>

          {tailor.experience && (
            <View style={styles.tailorMeta}>
              <Text style={styles.tailorMetaText}>
                📅 {tailor.experience} years exp
              </Text>
            </View>
          )}

          <Text style={styles.tailorAddress} numberOfLines={1}>
            📍 {tailor.address || 'No address'}
          </Text>

          {tailor.deliveryDays && (
            <Text style={styles.tailorDelivery}>
              🚚 {tailor.deliveryDays} days
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderOrders = () => (
    <View style={styles.contentContainer}>
      {renderStatsCard()}

      {loading && orders.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No Orders Yet</Text>
          <Text style={styles.emptySubtitle}>
            Your orders will appear here once customers place them
          </Text>
        </View>
      ) : (
        <View style={styles.ordersListContainer}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          {orders.map(order => renderOrderCard(order))}
        </View>
      )}
    </View>
  );

  const renderTailors = () => (
    <View style={styles.contentContainer}>
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={searchQuery}
            onChangeText={text => {
              setSearchQuery(text);
              if (!text) {
                setTailors(allTailors);
              } else {
                const filtered = allTailors.filter(
                  t =>
                    t.username.toLowerCase().includes(text.toLowerCase()) ||
                    t.intro.toLowerCase().includes(text.toLowerCase()) ||
                    t.address.toLowerCase().includes(text.toLowerCase()),
                );
                setTailors(filtered);
              }
            }}
            placeholder="Search tailors by name or location..."
            placeholderTextColor="#999"
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>
      </View>

      {loading && tailors.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Searching tailors...</Text>
        </View>
      ) : tailors.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>👔</Text>
          <Text style={styles.emptyTitle}>No Tailors Found</Text>
          <Text style={styles.emptySubtitle}>
            Try searching with different keywords
          </Text>
        </View>
      ) : (
        <View style={styles.tailorsListContainer}>
          <Text style={styles.sectionTitle}>
            {tailors.length} Tailor{tailors.length !== 1 ? 's' : ''} Found
          </Text>
          <View style={styles.tailorsGrid}>
            {tailors.map(tailor => renderTailorCard(tailor))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>Manage your business</Text>
        </View>
      </View>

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
          style={[styles.tab, activeTab === 'tailors' && styles.activeTab]}
          onPress={() => setActiveTab('tailors')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'tailors' && styles.activeTabText,
            ]}
          >
            👔 Other Tailors
          </Text>
        </TouchableOpacity>
      </View>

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
        {activeTab === 'orders' ? renderOrders() : renderTailors()}
      </ScrollView>
    </View>
  );
}

export default TailorDashboard;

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
  searchContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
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
  tailorsListContainer: {
    marginTop: 8,
  },
  tailorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  tailorCard: {
    width: (width - 44) / 2,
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
  tailorImageContainer: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: '#F5F5F5',
  },
  tailorImage: {
    width: '100%',
    height: '100%',
  },
  tailorPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  tailorPlaceholderText: {
    fontSize: 40,
  },
  tailorInfo: {
    flex: 1,
  },
  tailorName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  tailorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tailorMetaText: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '600',
  },
  tailorAddress: {
    fontSize: 12,
    color: '#5E5E5E',
    marginBottom: 4,
  },
  tailorDelivery: {
    fontSize: 11,
    color: '#F7931E',
    fontWeight: '600',
  },
});
