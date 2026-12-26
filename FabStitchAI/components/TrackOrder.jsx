import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const TrackOrder = () => {
  const [fabricOrders, setFabricOrders] = useState([]);
  const [stitchingOrders, setStitchingOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('Fabric');

  useEffect(() => {
    fetchOrders();
  }, []);

  const getImageUrl = imageUri => {
    if (!imageUri) return 'https://via.placeholder.com/80';

    if (imageUri.startsWith('http://') || imageUri.startsWith('https://')) {
      return imageUri;
    }

    if (imageUri.startsWith('/')) {
      return `${API_URL}${imageUri}`;
    }

    return `${API_URL}/${imageUri}`;
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        console.error('No token found');
        return;
      }

      const fabricRes = await axios.get(`${API_URL}/api/user-fabric-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const stitchingRes = await axios.get(
        `${API_URL}/api/user-stitching-orders`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      console.log('📦 Fabric orders:', fabricRes.data);
      console.log('✂️ Stitching orders:', stitchingRes.data);

      setFabricOrders(
        (fabricRes.data.data || []).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        ),
      );

      setStitchingOrders(
        (stitchingRes.data.data || []).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        ),
      );
    } catch (err) {
      console.error('Error fetching orders:', err);
      console.error('Error response:', err.response?.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const renderStatusBadge = status => {
    let backgroundColor;
    let displayText = status?.toUpperCase() || 'PENDING';

    switch (status?.toLowerCase()) {
      case 'pending':
        backgroundColor = '#F7C331';
        break;
      case 'accepted':
      case 'processing':
        backgroundColor = '#3498DB';
        break;
      case 'in-progress':
        backgroundColor = '#9B59B6';
        displayText = 'IN PROGRESS';
        break;
      case 'completed':
        backgroundColor = '#2ECC71';
        break;
      case 'cancelled':
        backgroundColor = '#E74C3C';
        break;
      default:
        backgroundColor = '#95A5A6';
    }

    return (
      <View style={[styles.statusBadge, { backgroundColor }]}>
        <Text style={styles.statusText}>{displayText}</Text>
      </View>
    );
  };

  const renderFabricOrder = ({ item }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.orderId}>Order #{item._id.slice(-8)}</Text>
          <Text style={styles.orderType}>Fabric Order</Text>
        </View>
        {renderStatusBadge(item.status)}
      </View>

      <Text style={styles.orderDate}>
        {new Date(item.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </Text>

      {/* Store Information */}
      {item.storeName && (
        <View style={styles.tailorSection}>
          <View style={styles.tailorInfo}>
            {item.storeLogo ? (
              <Image
                source={{ uri: item.storeLogo }}
                style={styles.tailorImage}
              />
            ) : (
              <View style={[styles.tailorImage, styles.tailorImagePlaceholder]}>
                <Text style={styles.tailorInitial}>
                  {item.storeName?.charAt(0).toUpperCase() || 'S'}
                </Text>
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.tailorName}>{item.storeName}</Text>
              {item.storeAddress && (
                <Text style={styles.tailorAddress} numberOfLines={1}>
                  📍 {item.storeAddress}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Products */}
      {(item.products || []).map((product, idx) => (
        <View key={idx} style={styles.productItem}>
          <Image
            source={{
              uri: product.productImage || 'https://via.placeholder.com/60',
            }}
            style={styles.productImage}
          />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.productName}>
              {product.productName || 'Product'}
            </Text>
            {product.size && (
              <Text style={styles.productSize}>Size: {product.size}</Text>
            )}
            {product.color && (
              <Text style={styles.productSize}>Color: {product.color}</Text>
            )}
            <Text style={styles.productSize}>Qty: {product.quantity}</Text>
            <Text style={styles.productPrice}>Rs {product.unitPrice}</Text>
          </View>
        </View>
      ))}

      {/* Order Summary */}
      <View style={styles.orderSummary}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Products Total:</Text>
          <Text style={styles.summaryValue}>Rs {item.productsTotal || 0}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>COD Fee:</Text>
          <Text style={styles.summaryValue}>Rs {item.codFee || 0}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Grand Total:</Text>
          <Text style={styles.totalPrice}>Rs {item.grandTotal || 0}</Text>
        </View>
      </View>

      {/* Contact & Shipping */}
      {item.contact && (
        <View style={styles.contactSection}>
          <Text style={styles.contactText}>📧 {item.contact.email}</Text>
          <Text style={styles.contactText}>📱 {item.contact.phone}</Text>
        </View>
      )}

      {item.shipping && (
        <View style={styles.addressSection}>
          <Text style={styles.addressLabel}>Shipping Address:</Text>
          <Text style={styles.addressText}>
            {item.shipping.fullName}, {item.shipping.addressLine1}
            {item.shipping.addressLine2 && `, ${item.shipping.addressLine2}`}
            {'\n'}
            {item.shipping.city}, {item.shipping.postalCode}
          </Text>
        </View>
      )}
    </View>
  );

  const renderStitchingOrder = ({ item }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.orderId}>Order #{item._id.slice(-8)}</Text>
          <Text style={styles.orderType}>Stitching Order</Text>
        </View>
        {renderStatusBadge(item.status)}
      </View>

      <Text style={styles.orderDate}>
        {new Date(item.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </Text>

      {/* Tailor Information */}
      {item.tailorId && (
        <View style={styles.tailorSection}>
          <View style={styles.tailorInfo}>
            {item.tailorId.profileImage ? (
              <Image
                source={{
                  uri: getImageUrl(item.tailorId.profileImage),
                }}
                style={styles.tailorImage}
                onError={e =>
                  console.log('Tailor image error:', e.nativeEvent.error)
                }
              />
            ) : (
              <View style={[styles.tailorImage, styles.tailorImagePlaceholder]}>
                <Text style={styles.tailorInitial}>
                  {item.tailorId.name?.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.tailorName}>
                {item.tailorId.name || 'Unknown Tailor'}
              </Text>
              {item.tailorId.businessAddress && (
                <Text style={styles.tailorAddress} numberOfLines={1}>
                  📍 {item.tailorId.businessAddress}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Order Details */}
      <View style={styles.detailsSection}>
        {item.category && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Package:</Text>
            <Text style={styles.detailValue}>
              {item.category.specName} - {item.category.gender}
            </Text>
          </View>
        )}

        {item.category?.tier && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Type:</Text>
            <Text style={styles.detailValue}>
              {item.category.tier === 'urgent' ? '⚡ Urgent' : '⏳ Standard'}
              {item.category.days && ` (${item.category.days} days)`}
            </Text>
          </View>
        )}

        {item.measurements && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Measurements:</Text>
            <Text style={styles.detailValue}>
              ✓ {Object.keys(item.measurements).length} measurements provided
            </Text>
          </View>
        )}

        {item.fabricLength > 0 && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Fabric:</Text>
            <Text style={styles.detailValue}>{item.fabricLength}m</Text>
          </View>
        )}
      </View>

      {/* Fabric & Style Images - Show ALL images */}
      {(item.fabricImage ||
        (item.styleImages && item.styleImages.length > 0) ||
        (item.selectedSampleWork && item.selectedSampleWork.length > 0)) && (
        <View style={styles.imagesSection}>
          <Text style={styles.imagesSectionTitle}>Reference Images</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {/* Show fabric image */}
            {item.fabricImage && (
              <Image
                source={{ uri: getImageUrl(item.fabricImage) }}
                style={styles.referenceImage}
                onError={e =>
                  console.log('Fabric image error:', e.nativeEvent.error)
                }
              />
            )}

            {/* Show all style images */}
            {(item.styleImages || []).map((img, idx) => (
              <Image
                key={`style-${idx}`}
                source={{ uri: getImageUrl(img) }}
                style={styles.referenceImage}
                onError={e =>
                  console.log('Style image error:', e.nativeEvent.error)
                }
              />
            ))}

            {/* Show selected sample work */}
            {(item.selectedSampleWork || []).map((img, idx) => (
              <Image
                key={`sample-${idx}`}
                source={{ uri: getImageUrl(img) }}
                style={styles.referenceImage}
                onError={e =>
                  console.log('Sample work error:', e.nativeEvent.error)
                }
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Notes */}
      {item.notes && (
        <View style={styles.notesSection}>
          <Text style={styles.notesLabel}>Special Instructions:</Text>
          <Text style={styles.notesText}>{item.notes}</Text>
        </View>
      )}

      {/* Total Price */}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Amount:</Text>
        <Text style={styles.totalPrice}>Rs {item.totalPrice || 0}</Text>
      </View>

      {/* Contact Information */}
      {item.contact && (
        <View style={styles.contactSection}>
          <Text style={styles.contactText}>📧 {item.contact.email}</Text>
          <Text style={styles.contactText}>📱 {item.contact.phone}</Text>
        </View>
      )}
    </View>
  );

  const displayedOrders =
    activeTab === 'Fabric' ? fabricOrders : stitchingOrders;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, activeTab === 'Fabric' && styles.activeTab]}
          onPress={() => setActiveTab('Fabric')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'Fabric' && styles.activeTabText,
            ]}
          >
            Fabric Orders ({fabricOrders.length})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tab, activeTab === 'Stitching' && styles.activeTab]}
          onPress={() => setActiveTab('Stitching')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'Stitching' && styles.activeTabText,
            ]}
          >
            Stitching Orders ({stitchingOrders.length})
          </Text>
        </Pressable>
      </View>

      {displayedOrders.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyText}>
            No {activeTab.toLowerCase()} orders yet
          </Text>
          <Text style={styles.emptySubtext}>
            Your orders will appear here once you place them
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayedOrders}
          keyExtractor={item => item._id}
          renderItem={
            activeTab === 'Fabric' ? renderFabricOrder : renderStitchingOrder
          }
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#F7931E']}
            />
          }
        />
      )}
    </View>
  );
};

export default TrackOrder;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#f9f9f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 14, color: '#7f8c8d' },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 18, color: '#2c3e50', fontWeight: '600' },
  emptySubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 8,
    textAlign: 'center',
  },

  tabs: {
    flexDirection: 'row',
    marginBottom: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#ecf0f1',
  },
  activeTab: { backgroundColor: '#F7931E' },
  tabText: { color: '#7f8c8d', fontWeight: 'bold', fontSize: 13 },
  activeTabText: { color: '#fff' },

  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  orderId: { fontWeight: 'bold', fontSize: 15, color: '#2c3e50' },
  orderType: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  statusBadge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginLeft: 10,
  },
  statusText: { color: '#fff', fontWeight: 'bold', fontSize: 11 },
  orderDate: { fontSize: 13, color: '#7f8c8d', marginBottom: 12 },

  // Tailor Section
  tailorSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  tailorInfo: { flexDirection: 'row', alignItems: 'center' },
  tailorImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ecf0f1',
  },
  tailorImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7931E',
  },
  tailorInitial: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
  },
  tailorName: { fontWeight: '600', fontSize: 15, color: '#2c3e50' },
  tailorAddress: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },

  // Details Section
  detailsSection: {
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
    paddingTop: 12,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: { fontSize: 13, color: '#7f8c8d', fontWeight: '500' },
  detailValue: { fontSize: 13, color: '#2c3e50', fontWeight: '600' },

  // Images Section
  imagesSection: {
    marginBottom: 12,
  },
  imagesSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  referenceImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#ecf0f1',
  },

  // Notes Section
  notesSection: {
    backgroundColor: '#fff9e6',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#856404',
    fontStyle: 'italic',
  },

  // Product Item (for fabric orders)
  productItem: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#ecf0f1',
  },
  productName: { fontWeight: 'bold', fontSize: 14, color: '#2c3e50' },
  productSize: { fontSize: 12, color: '#7f8c8d' },
  productPrice: {
    fontSize: 14,
    color: '#F7931E',
    marginTop: 2,
    fontWeight: '600',
  },

  // Total Row
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
    marginTop: 8,
  },
  totalLabel: { fontSize: 15, fontWeight: '600', color: '#2c3e50' },
  totalPrice: { fontSize: 18, fontWeight: '700', color: '#F7931E' },

  // Contact Section
  contactSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  contactText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  orderSummary: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 13,
    color: '#2c3e50',
    fontWeight: '600',
  },
  addressSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  addressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    color: '#2c3e50',
    lineHeight: 18,
  },
});
