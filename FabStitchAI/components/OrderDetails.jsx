// OrderDetails.js - FIXED VERSION
// Replace your existing OrderDetails.js with this complete file

import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';

const { width } = Dimensions.get('window');

const OrderDetails = ({ route }) => {
  const { order } = route.params;

  const [fullOrderDetails, setFullOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(order.status);
  const [isUpdating, setIsUpdating] = useState(false);

  const data = fullOrderDetails || order;

  const getStatusColor = currentStatus => {
    switch (currentStatus) {
      case 'pending':
        return '#FFA500';
      case 'accepted':
        return '#9C27B0'; // Purple for accepted
      case 'in-progress':
        return '#2196F3';
      case 'completed':
        return '#4CAF50';
      case 'cancelled':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const getStatusIcon = status => {
    switch (status) {
      case 'pending':
        return '⏳';
      case 'accepted':
        return '👍';
      case 'in-progress':
        return '🧵';
      case 'completed':
        return '✅';
      case 'cancelled':
        return '❌';
      default:
        return '📦';
    }
  };

  const getCustomerName = () => {
    if (data.contact?.username) return data.contact.username;
    if (data.userId?.username) return data.userId.username;
    if (data.customerName) return data.customerName;
    return 'N/A';
  };

  const getCustomerEmail = () => {
    if (data.contact?.email) return data.contact.email;
    if (data.userId?.email) return data.userId.email;
    return 'N/A';
  };

  const getCustomerPhone = () => {
    if (data.contact?.phone) return data.contact.phone;
    if (data.userId?.phone) return data.userId.phone;
    return 'N/A';
  };

  const getShippingAddress = () => {
    const addr = data.shippingAddress;
    if (!addr) return 'N/A';

    const parts = [
      addr.fullName,
      addr.addressLine1,
      addr.addressLine2,
      addr.city,
      addr.postalCode,
    ].filter(Boolean);

    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  const getBillingAddress = () => {
    const addr = data.billingAddress;
    if (!addr) return 'N/A';

    const parts = [
      addr.fullName,
      addr.addressLine1,
      addr.addressLine2,
      addr.city,
      addr.postalCode,
    ].filter(Boolean);

    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  const formatDate = dateString => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const fetchFullOrderDetails = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const url = `${API_URL}/api/stitchingorders/${order._id}`;

      console.log('📡 Fetching order details from:', url);

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log('✅ Order details received:', res.data);

      if (res.data && res.data.success && res.data.data) {
        setFullOrderDetails(res.data.data);
        setStatus(res.data.data.status);

        console.log('📋 Fabric Length:', res.data.data.fabricLength);
        console.log('📋 Contact:', res.data.data.contact);
        console.log('📋 Shipping:', res.data.data.shippingAddress);
      } else {
        Alert.alert(
          'Error',
          res.data.message || 'Failed to fetch full order details.',
        );
      }
    } catch (error) {
      console.error('❌ Fetch order details error:', error);
      Alert.alert(
        'Network Error',
        'Could not connect to server or fetch order details.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFullOrderDetails();
  }, [order._id]);

  const updateOrderStatus = async newStatus => {
    setIsUpdating(true);

    try {
      const token = await AsyncStorage.getItem('token');
      const url = `${API_URL}/api/${data._id}`;

      console.log('🔄 Updating status to:', newStatus);

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const responseData = await response.json();

      if (response.ok) {
        setStatus(newStatus);
        setFullOrderDetails(prev => ({ ...prev, status: newStatus }));
        Alert.alert('Success', responseData.message || 'Order status updated');
      } else {
        Alert.alert('Error', responseData.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('❌ Update error:', error);
      Alert.alert('Network Error', error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const renderMeasurementGrid = () => {
    if (!data.measurements) {
      return (
        <Text style={styles.noItemsText}>No custom measurements provided.</Text>
      );
    }

    const measurementsToDisplay = Object.keys(data.measurements);

    return (
      <View style={styles.measurementsGrid}>
        {measurementsToDisplay.map(key => {
          const value = data.measurements[key];
          const label = key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase());
          const displayValue =
            typeof value === 'number' ? value.toFixed(1) : '0.0';

          return (
            <View style={styles.measurementItem} key={key}>
              <Text style={styles.measurementLabel}>{label}</Text>
              <Text style={styles.measurementValue}>{displayValue}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderImages = () => {
    const allImages = [
      { label: 'Fabric Image', url: data.fabricImage },
      { label: 'Scan Image', url: data.scanImage },
      ...(data.styleImages || []).map((url, i) => ({
        label: `Style Image ${i + 1}`,
        url,
      })),
      ...(data.selectedSampleWork || []).map((url, i) => ({
        label: `Sample Ref ${i + 1}`,
        url,
      })),
    ].filter(item => item.url);

    if (allImages.length === 0) {
      return (
        <Text style={styles.noItemsText}>
          No design or fabric images provided.
        </Text>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.imageScroll}
      >
        {allImages.map((img, index) => (
          <View key={index} style={styles.imageWrapper}>
            <Image
              source={{ uri: img.url }}
              style={styles.detailImage}
              resizeMode="cover"
            />
            <Text style={styles.imageLabel}>{img.label}</Text>
          </View>
        ))}
      </ScrollView>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={styles.loadingText}>Fetching order details...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Could not load order details.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.orderIdLabel}>Order ID</Text>
            <Text style={styles.orderId}>#{data._id}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(status) },
            ]}
          >
            <Text style={styles.statusText}>
              {getStatusIcon(status)} {status.toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={styles.headerDivider} />
        <Text style={styles.customerName}>Customer: {getCustomerName()}</Text>
        <Text style={styles.createdDate}>
          Ordered: {formatDate(data.createdAt)}
        </Text>
      </View>

      {/* Customer Contact Details - FIXED */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📞 Customer Contact</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Name:</Text>
          <Text style={styles.detailValue}>{getCustomerName()}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Email:</Text>
          <Text style={styles.detailValue}>{getCustomerEmail()}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Phone:</Text>
          <Text style={styles.detailValue}>{getCustomerPhone()}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Shipping Address:</Text>
          <Text style={[styles.detailValue, { flex: 2 }]}>
            {getShippingAddress()}
          </Text>
        </View>

        <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.detailLabel}>Billing Address:</Text>
          <Text style={[styles.detailValue, { flex: 2 }]}>
            {getBillingAddress()}
          </Text>
        </View>
      </View>

      {/* Stitching Details */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>✂️ Stitching Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Item Category:</Text>
          <Text style={styles.detailValue}>
            {data.category?.specName || 'N/A'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Gender:</Text>
          <Text style={styles.detailValue}>
            {data.category?.gender || 'N/A'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Priority Tier:</Text>
          <Text style={[styles.detailValue, styles.tierText]}>
            {data.category?.tier || 'N/A'}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Required Days:</Text>
          <Text style={styles.detailValue}>
            {data.category?.days ? `${data.category.days} days` : 'N/A'}
          </Text>
        </View>
        <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.detailLabel}>Selected Size:</Text>
          <Text style={styles.detailValue}>{data.selectedSize || 'N/A'}</Text>
        </View>
      </View>

      {/* Design & Fabric - FABRIC LENGTH FIXED */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🎨 Design & Fabric</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Fabric Length:</Text>
          <Text style={styles.detailValue}>
            {data.fabricLength ? `${data.fabricLength} meters` : 'N/A'}
          </Text>
        </View>
        <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.detailLabel}>Notes:</Text>
          <Text style={[styles.detailValue, { flex: 2 }]}>
            {data.notes || 'No special notes.'}
          </Text>
        </View>

        <View style={styles.imagesContainer}>
          <Text style={styles.imageSectionTitle}>Reference Images:</Text>
          {renderImages()}
        </View>
      </View>

      {/* Measurements */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📏 Measurements (cm)</Text>
        {renderMeasurementGrid()}
      </View>

      {/* Price Breakdown */}
      <View style={styles.priceCard}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Stitching Price:</Text>
          <Text style={styles.priceValue}>
            Rs. {data.totalPrice - (data.codFee || 0)}
          </Text>
        </View>
        {data.codFee > 0 ? (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>COD Fee:</Text>
            <Text style={styles.priceValue}>+Rs. {data.codFee}</Text>
          </View>
        ) : null}

        <View style={styles.priceDivider} />
        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Total Amount:</Text>
          <Text style={styles.totalValue}>Rs. {data.totalPrice}</Text>
        </View>
        <View style={[styles.priceRow, { marginBottom: 0 }]}>
          <Text style={styles.priceLabel}>Payment Method:</Text>
          <Text style={styles.priceValue}>{data.paymentMethod || 'N/A'}</Text>
        </View>
      </View>

      {/* Status Update - FIXED STATUS VALUES */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔄 Update Order Status</Text>
        <Text style={styles.statusDescription}>
          Change the order status to manage the stitching workflow.
        </Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={status}
            onValueChange={itemValue => {
              if (itemValue !== status && !isUpdating) {
                Alert.alert(
                  'Update Status',
                  `Change order status to "${itemValue}"?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Update',
                      onPress: () => updateOrderStatus(itemValue),
                      style: 'default',
                    },
                  ],
                );
              }
            }}
            enabled={!isUpdating}
            style={styles.picker}
          >
            <Picker.Item label="⏳ Pending" value="pending" />
            <Picker.Item label="👍 Accepted" value="accepted" />
            <Picker.Item label="🧵 In Progress" value="in-progress" />
            <Picker.Item label="✅ Completed" value="completed" />
            <Picker.Item label="❌ Cancelled" value="cancelled" />
          </Picker>
        </View>
        {isUpdating && (
          <View style={styles.updatingContainer}>
            <Text style={styles.updatingText}>Updating status...</Text>
          </View>
        )}
      </View>

      {/* Footer Info */}
      <View style={styles.footerInfo}>
        <Text style={styles.footerText}>
          Last Updated: {formatDate(data.updatedAt)}
        </Text>
      </View>
    </ScrollView>
  );
};

export default OrderDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: { marginTop: 10, fontSize: 16, color: '#4A90E2' },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  errorText: { fontSize: 18, color: '#F44336', fontWeight: '600' },
  headerCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  orderIdLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  orderId: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  headerDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginBottom: 12,
  },
  customerName: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 4,
  },
  createdDate: { fontSize: 14, color: '#888' },
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
    flex: 1.5,
    textAlign: 'right',
  },
  tierText: { textTransform: 'capitalize', color: '#FF6B6B' },
  priceCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  priceLabel: { fontSize: 15, color: '#666' },
  priceValue: { fontSize: 15, fontWeight: '600', color: '#333' },
  priceDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 20, fontWeight: 'bold', color: '#4A90E2' },
  measurementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  measurementItem: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  measurementLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
    textAlign: 'center',
  },
  measurementValue: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  pickerContainer: {
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FAFAFA',
  },
  picker: { height: 50 },
  updatingContainer: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    alignItems: 'center',
  },
  updatingText: { color: '#1976D2', fontSize: 14, fontWeight: '600' },
  statusDescription: { fontSize: 14, color: '#666', marginBottom: 12 },
  footerInfo: {
    marginHorizontal: 16,
    marginVertical: 20,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  footerText: { fontSize: 13, color: '#666', marginBottom: 4 },
  noItemsText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 10,
  },
  imagesContainer: {
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  imageSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginBottom: 10,
  },
  imageScroll: { marginHorizontal: -16, paddingHorizontal: 16 },
  imageWrapper: {
    width: width * 0.4,
    marginRight: 10,
    marginBottom: 10,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#EFEFEF',
    borderWidth: 1,
    borderColor: '#DDD',
  },
  detailImage: { width: '100%', height: 120 },
  imageLabel: {
    padding: 5,
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
    backgroundColor: '#fff',
  },
});
