import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const VendorOrderDetails = ({ route, navigation }) => {
  const { orderId } = route.params;
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
  }, []);

  const fetchOrderDetails = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/getOrder/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        setOrder(data);
        setStatus(data.status);
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch order details');
      }
    } catch (err) {
      console.error('Fetch order error:', err);
      Alert.alert('Network Error', 'Could not fetch order details');
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = async newStatus => {
    setIsUpdating(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/updateVendorOrderStatus`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ id: order._id, status: newStatus }),
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        console.error('JSON parse error, raw response:', text);
        Alert.alert(
          'Error',
          'Invalid server response. Check console for details.',
        );
        return;
      }

      if (response.ok && data.success) {
        setStatus(newStatus);
        Alert.alert('Success', data.message || 'Order status updated');
      } else {
        Alert.alert(
          'Error',
          data.error || data.message || 'Failed to update status',
        );
      }
    } catch (err) {
      console.error('Update error:', err);
      Alert.alert('Network Error', err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusColor = status => {
    switch (status) {
      case 'pending':
        return '#FFA500';
      case 'dispatched':
        return '#2196F3';
      case 'delivered':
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
      case 'dispatched':
        return '🚚';
      case 'delivered':
        return '✅';
      case 'cancelled':
        return '❌';
      default:
        return '📦';
    }
  };

  const formatDate = dateString =>
    new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text>Loading order details...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>No order details available.</Text>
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
            <Text style={styles.orderId}>#{order._id.slice(-8)}</Text>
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
        <Text style={styles.customerName}>Customer: {order.customerName}</Text>
        <Text style={styles.createdDate}>
          Ordered: {formatDate(order.createdAt)}
        </Text>
      </View>

      {/* Customer Information */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Customer Information</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Name:</Text>
          <Text style={styles.detailValue}>{order.customerName}</Text>
        </View>
        {order.customerPhone ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone:</Text>
            <Text style={styles.detailValue}>{order.customerPhone}</Text>
          </View>
        ) : null}
        {order.customerEmail ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email:</Text>
            <Text style={styles.detailValue}>{order.customerEmail}</Text>
          </View>
        ) : null}
        {order.billingAddress ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Billing:</Text>
            <Text style={[styles.detailValue, styles.addressText]}>
              {order.billingAddress}
            </Text>
          </View>
        ) : null}
        {order.shippingAddress ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Shipping:</Text>
            <Text style={[styles.detailValue, styles.addressText]}>
              {order.shippingAddress}
            </Text>
          </View>
        ) : null}
        {order.vendor?.storeName ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Vendor:</Text>
            <Text style={styles.detailValue}>{order.vendor.storeName}</Text>
          </View>
        ) : null}
        {order.vendor?.storeAddress ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Store Address:</Text>
            <Text style={[styles.detailValue, styles.addressText]}>
              {order.vendor.storeAddress}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Order Items */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Order Items</Text>
        {order.items && order.items.length > 0 ? (
          order.items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              {item.imageUrl ? (
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.itemImage}
                />
              ) : null}
              <View style={styles.itemHeader}>
                <Text style={styles.itemName}>
                  {item.productName || item.name}
                </Text>
                <Text style={styles.itemPrice}>Rs. {item.unitPrice}</Text>
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemDetailText}>
                  Quantity: {item.quantity}
                </Text>
                {item.color ? (
                  <Text style={styles.itemDetailText}>Color: {item.color}</Text>
                ) : null}
                {item.size ? (
                  <Text style={styles.itemDetailText}>Size: {item.size}</Text>
                ) : null}
              </View>
              <View style={styles.itemFooter}>
                <Text style={styles.itemTotal}>
                  Subtotal: Rs. {item.unitPrice * item.quantity}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.noItemsText}>No items in this order</Text>
        )}
      </View>

      {/* Price Breakdown */}
      <View style={styles.priceCard}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Subtotal:</Text>
          <Text style={styles.priceValue}>
            Rs. {order.subtotal || order.totalPrice}
          </Text>
        </View>
        {order.deliveryCharges ? (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery Charges:</Text>
            <Text style={styles.priceValue}>Rs. {order.deliveryCharges}</Text>
          </View>
        ) : null}
        {order.discount ? (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Discount:</Text>
            <Text style={[styles.priceValue, styles.discountText]}>
              -Rs. {order.discount}
            </Text>
          </View>
        ) : null}
        <View style={styles.priceDivider} />
        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Total Amount:</Text>
          <Text style={styles.totalValue}>Rs. {order.totalPrice}</Text>
        </View>
      </View>

      {/* Status Update Section */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Update Order Status</Text>
        <Text style={styles.statusDescription}>
          Change the order status to keep customers informed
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
                    },
                  ],
                );
              }
            }}
            enabled={!isUpdating}
            style={styles.picker}
          >
            <Picker.Item label="⏳ Pending" value="pending" />
            <Picker.Item label="🚚 Dispatched" value="dispatched" />
            <Picker.Item label="✅ Delivered" value="delivered" />
            <Picker.Item label="❌ Cancelled" value="cancelled" />
          </Picker>
        </View>
        {isUpdating && (
          <View style={styles.updatingContainer}>
            <Text style={styles.updatingText}>Updating status...</Text>
          </View>
        )}
      </View>

      {/* Back Button */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back to Orders</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default VendorOrderDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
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
  orderId: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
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
  createdDate: {
    fontSize: 14,
    color: '#888',
  },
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
    alignItems: 'flex-start',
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
    flex: 2,
    textAlign: 'right',
  },
  addressText: {
    textAlign: 'left',
  },
  itemCard: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  itemDetails: {
    marginBottom: 8,
  },
  itemDetailText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  itemFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 8,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'right',
  },
  noItemsText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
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
  priceLabel: {
    fontSize: 15,
    color: '#666',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  discountText: {
    color: '#4CAF50',
  },
  priceDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  notesText: {
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  pickerContainer: {
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FAFAFA',
  },
  picker: {
    height: 50,
  },
  updatingContainer: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    alignItems: 'center',
  },
  updatingText: {
    color: '#1976D2',
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtons: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  backButton: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A90E2',
  },
  footerInfo: {
    marginHorizontal: 16,
    marginVertical: 20,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  footerText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
});
