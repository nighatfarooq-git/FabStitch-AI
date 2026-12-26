import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'react-native-linear-gradient';

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const ListingProducts = ({ route, navigation }) => {
  const { store } = route.params;
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isOwnStore, setIsOwnStore] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [selectedSizes, setSelectedSizes] = useState({});

  useEffect(() => {
    const loadUserData = async () => {
      const r = await AsyncStorage.getItem('userRole');
      const userId = await AsyncStorage.getItem('userId');
      setRole(r);
      setCurrentUserId(userId);

      const storeOwnerId = store.userId || store.ownerId || store.user_id;
      const isOwner = userId === storeOwnerId;
      setIsOwnStore(isOwner);

      console.log('🔍 User ID:', userId);
      console.log('🏪 Store Owner ID:', storeOwnerId);
      console.log('📦 Full store object:', store);
      console.log('✅ Is Own Store:', isOwner);

      if (!storeOwnerId) {
        console.warn(
          '⚠️ Store owner ID not found, defaulting to view-only mode',
        );
        setIsOwnStore(false);
      }
    };
    loadUserData();
  }, [store.userId, store.ownerId]);

  useFocusEffect(
    React.useCallback(() => {
      const fetchProducts = async () => {
        try {
          setLoading(true);
          const token = await AsyncStorage.getItem('token');
          if (!token) {
            Alert.alert('Error', 'You are not logged in.');
            return;
          }

          const res = await fetch(
            `${API_URL}/api/products/store/${store._id}?_t=${Date.now()}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Cache-Control': 'no-cache',
              },
            },
          );

          const data = await res.json();
          if (data.success) {
            setProducts(data.products);
            const initialQuantities = {};
            const initialSizes = {};
            data.products.forEach(p => {
              initialQuantities[p._id] = 1;
              initialSizes[p._id] = null;
            });
            setQuantities(initialQuantities);
            setSelectedSizes(initialSizes);
          } else {
            Alert.alert('Error', data.message || 'Failed to fetch products');
          }
        } catch (err) {
          console.error('❌ Error fetching products:', err);
          Alert.alert('Error', 'Failed to fetch products');
        } finally {
          setLoading(false);
        }
      };

      fetchProducts();
    }, [store._id]),
  );

  const updateQuantity = (productId, delta) => {
    setQuantities(prev => {
      const current = prev[productId] || 1;
      const newQty = current + delta;
      return { ...prev, [productId]: newQty > 0 ? newQty : 1 };
    });
  };

  const handleAddToCart = async product => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'You must be logged in to add to cart.');
        return;
      }

      if (product.stitched === 'stitched' && !selectedSizes[product._id]) {
        Alert.alert('Select Size', 'Please select a size first.');
        return;
      }

      const quantity = quantities[product._id] || 1;
      console.log('adding data to cart', {
        productId: product._id,
        storeId: store._id,
        quantity,
        size:
          product.stitched === 'stitched' ? selectedSizes[product._id] : null,
      });
      const res = await fetch(`${API_URL}/api/cart/add`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: product._id,
          storeId: store._id,
          quantity,
          size:
            product.stitched === 'stitched' ? selectedSizes[product._id] : null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        Alert.alert('✅ Success', 'Product added to cart.');
      } else {
        Alert.alert('❌ Error', data.message || 'Failed to add to cart');
      }
    } catch (err) {
      console.error('❌ Add to cart error:', err);
      Alert.alert('Error', 'Failed to add to cart.');
    }
  };

  const handleDelete = async productId => {
    Alert.alert('Delete Product', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('token');
            if (!token) {
              Alert.alert('Error', 'You are not logged in.');
              return;
            }

            const res = await fetch(`${API_URL}/api/products/${productId}`, {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });

            const data = await res.json();

            if (data.success) {
              setProducts(products.filter(p => p._id !== productId));
              Alert.alert('Success', 'Product deleted successfully');
            } else {
              Alert.alert('Error', data.message || 'Failed to delete product');
            }
          } catch (err) {
            console.error('❌ Delete error:', err);
            Alert.alert('Error', 'Failed to delete product');
          }
        },
      },
    ]);
  };

  const handleEdit = product => {
    navigation.navigate('AddProduct', { storeId: store._id, product });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Enhanced Banner with Overlay */}
      <View style={styles.bannerContainer}>
        {store.storeBanner ? (
          <Image source={{ uri: store.storeBanner }} style={styles.banner} />
        ) : (
          <LinearGradient
            colors={['#F7931E', '#FF6B35']}
            style={styles.bannerGradient}
          />
        )}
        <View style={styles.bannerOverlay} />
      </View>

      {/* Enhanced Store Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.logoContainer}>
          {store.storeLogo ? (
            <Image source={{ uri: store.storeLogo }} style={styles.storeLogo} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Icon name="store" size={32} color="#F7931E" />
            </View>
          )}
        </View>

        <View style={styles.storeInfo}>
          <Text style={styles.title}>{store.storeName}</Text>
          {store.storeIntro && (
            <Text style={styles.subtitle} numberOfLines={2}>
              {store.storeIntro}
            </Text>
          )}

          {/* Store Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Icon name="inventory" size={16} color="#666" />
              <Text style={styles.statText}>{products.length} Products</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Add Product Button - Enhanced */}
      {role === 'fabric_vendor' && isOwnStore && (
        <TouchableOpacity
          style={styles.addCard}
          onPress={() =>
            navigation.navigate('AddProduct', { storeId: store._id })
          }
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#FFF8F0', '#FFE8D6']}
            style={styles.addCardGradient}
          >
            <View style={styles.addIconCircle}>
              <Icon name="add" size={28} color="#F7931E" />
            </View>
            <Text style={styles.addText}>Add New Product</Text>
            <Text style={styles.addSubtext}>Expand your collection</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Viewing Banner - Enhanced */}
      {role === 'fabric_vendor' && !isOwnStore && (
        <View style={styles.viewingBanner}>
          <Icon name="visibility" size={20} color="#1976D2" />
          <Text style={styles.viewingText}>
            Viewing {store.storeName}'s Store
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <>
          {/* Store Status - Enhanced */}
          {role === 'fabric_vendor' && isOwnStore && (
            <View style={styles.statusContainer}>
              {products.length === 0 ? (
                <View style={styles.statusCard}>
                  <Icon name="error-outline" size={24} color="#F44336" />
                  <Text style={styles.notLiveText}>
                    Your store is not live yet
                  </Text>
                  <Text style={styles.statusSubtext}>
                    Add your first product to go live
                  </Text>
                </View>
              ) : (
                <View style={[styles.statusCard, styles.liveCard]}>
                  <Icon name="check-circle" size={24} color="#4CAF50" />
                  <Text style={styles.liveText}>Your store is live!</Text>
                  <Text style={styles.statusSubtext}>
                    {products.length} product{products.length > 1 ? 's' : ''}{' '}
                    available
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Products Grid */}
          <View style={styles.productsSection}>
            {products.length > 0 && (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Products</Text>
                <Text style={styles.sectionSubtitle}>
                  {products.length} item{products.length > 1 ? 's' : ''}
                </Text>
              </View>
            )}

            <View style={styles.productList}>
              {products.length > 0 ? (
                products.map(product => (
                  <View key={product._id} style={styles.productCard}>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate('ProductDetails', { product })
                      }
                      activeOpacity={0.9}
                    >
                      {/* Product Image with Badge */}
                      <View style={styles.imageContainer}>
                        {product.images && product.images[0] ? (
                          <Image
                            source={{
                              uri: product.images[0].startsWith('http')
                                ? product.images[0]
                                : `${API_URL}/product_uploads/${product.images[0]}`,
                            }}
                            style={styles.productImage}
                          />
                        ) : (
                          <View style={styles.imagePlaceholder}>
                            <Icon name="image" size={40} color="#ccc" />
                          </View>
                        )}

                        {/* Product Type Badge */}
                        <View style={styles.typeBadge}>
                          <Text style={styles.typeBadgeText}>
                            {product.stitched === 'stitched'
                              ? '✂️ Stitched'
                              : '📏 Unstitched'}
                          </Text>
                        </View>
                      </View>

                      {/* Product Info */}
                      <View style={styles.productInfo}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {product.description}
                        </Text>

                        <View style={styles.priceRow}>
                          <Text style={styles.priceLabel}>Price</Text>
                          {product.stitched === 'stitched' ? (
                            <Text style={styles.productPrice}>
                              PKR {product.stitchedData?.price}
                            </Text>
                          ) : (
                            <Text style={styles.productPrice}>
                              PKR {product.unstitchedData?.pricePerMeter}/m
                            </Text>
                          )}
                        </View>

                        {/* Sizes Display */}
                        {product.stitched === 'stitched' &&
                          product.stitchedData?.sizes && (
                            <View style={styles.sizeRowDisplay}>
                              <Icon name="straighten" size={14} color="#666" />
                              <Text style={styles.sizeListText}>
                                {product.stitchedData.sizes.join(' • ')}
                              </Text>
                            </View>
                          )}
                      </View>
                    </TouchableOpacity>

                    {/* Action Buttons Area */}
                    <View style={styles.actionsContainer}>
                      {/* Edit/Delete - Own Store */}
                      {role === 'fabric_vendor' && isOwnStore && (
                        <View style={styles.iconRow}>
                          <TouchableOpacity
                            onPress={() => handleEdit(product)}
                            style={styles.iconButton}
                          >
                            <Icon name="edit" size={20} color="#4CAF50" />
                            <Text style={styles.iconButtonText}>Edit</Text>
                          </TouchableOpacity>

                          <View style={styles.iconDivider} />

                          <TouchableOpacity
                            onPress={() => handleDelete(product._id)}
                            style={styles.iconButton}
                          >
                            <Icon name="delete" size={20} color="#F44336" />
                            <Text style={styles.iconButtonText}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {/* View Only - Other Vendor's Store */}
                      {role === 'fabric_vendor' && !isOwnStore && (
                        <View style={styles.viewOnlyContainer}>
                          <Icon name="visibility" size={16} color="#757575" />
                          <Text style={styles.viewOnlyText}>View Only</Text>
                        </View>
                      )}

                      {/* Add to Cart - Customers */}
                      {role === 'customer' && (
                        <View style={styles.customerActions}>
                          {/* Size Selection */}
                          {product.stitched === 'stitched' &&
                            product.stitchedData?.sizes && (
                              <View style={styles.sizeSelection}>
                                <Text style={styles.sizeSelectionLabel}>
                                  Select Size:
                                </Text>
                                <View style={styles.sizeRow}>
                                  {SIZES.filter(s =>
                                    product.stitchedData.sizes.includes(s),
                                  ).map(s => (
                                    <TouchableOpacity
                                      key={s}
                                      style={[
                                        styles.sizeButton,
                                        selectedSizes[product._id] === s &&
                                          styles.sizeSelected,
                                      ]}
                                      onPress={() =>
                                        setSelectedSizes(prev => ({
                                          ...prev,
                                          [product._id]: s,
                                        }))
                                      }
                                    >
                                      <Text
                                        style={[
                                          styles.sizeText,
                                          selectedSizes[product._id] === s && {
                                            color: '#fff',
                                          },
                                        ]}
                                      >
                                        {s}
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                </View>
                              </View>
                            )}

                          {/* Quantity Selector */}
                          <View style={styles.qtyContainer}>
                            <Text style={styles.qtyLabel}>Quantity:</Text>
                            <View style={styles.qtyRow}>
                              <TouchableOpacity
                                onPress={() => updateQuantity(product._id, -1)}
                                style={styles.qtyBtn}
                              >
                                <Icon name="remove" size={16} color="#333" />
                              </TouchableOpacity>
                              <Text style={styles.qtyValue}>
                                {quantities[product._id] || 1}
                              </Text>
                              <TouchableOpacity
                                onPress={() => updateQuantity(product._id, 1)}
                                style={styles.qtyBtn}
                              >
                                <Icon name="add" size={16} color="#333" />
                              </TouchableOpacity>
                            </View>
                          </View>

                          {/* Add to Cart Button */}
                          <TouchableOpacity
                            style={styles.cartButton}
                            onPress={() => handleAddToCart(product)}
                            activeOpacity={0.8}
                          >
                            <LinearGradient
                              colors={['#F7931E', '#FF8C42']}
                              style={styles.cartButtonGradient}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                            >
                              <Icon
                                name="shopping-cart"
                                size={18}
                                color="#fff"
                              />
                              <Text style={styles.cartButtonText}>
                                Add to Cart
                              </Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Icon name="inventory-2" size={64} color="#ddd" />
                  <Text style={styles.emptyTitle}>No Products Yet</Text>
                  <Text style={styles.emptyText}>
                    {role === 'fabric_vendor' && isOwnStore
                      ? 'Start by adding your first product'
                      : 'This store has no products available'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
};

export default ListingProducts;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },

  // Banner Styles
  bannerContainer: {
    position: 'relative',
    height: 200,
    backgroundColor: '#F7931E',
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
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },

  // Header Card Styles
  headerCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -40,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  logoContainer: {
    marginRight: 16,
  },
  storeLogo: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#fff',
  },
  logoPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#FFF8F0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F7931E',
  },
  storeInfo: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  statText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    fontWeight: '600',
  },

  // Add Product Card
  addCard: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  addCardGradient: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F7931E',
    borderStyle: 'dashed',
    borderRadius: 16,
  },
  addIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F7931E',
    marginBottom: 4,
  },
  addSubtext: {
    fontSize: 13,
    color: '#999',
  },

  // Viewing Banner
  viewingBanner: {
    margin: 16,
    marginTop: 0,
    padding: 14,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  viewingText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '600',
    marginLeft: 8,
  },

  // Loading State
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },

  // Status Card
  statusContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  statusCard: {
    backgroundColor: '#FFF3E0',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  liveCard: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  notLiveText: {
    color: '#F44336',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 8,
  },
  liveText: {
    color: '#4CAF50',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 8,
  },
  statusSubtext: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },

  // Products Section
  productsSection: {
    paddingTop: 16,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },

  // Product Grid
  productList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },

  // Product Image
  imageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#F5F5F5',
  },
  imagePlaceholder: {
    width: '100%',
    height: 160,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },

  // Product Info
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
    minHeight: 36,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 11,
    color: '#999',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  productPrice: {
    fontSize: 16,
    color: '#F7931E',
    fontWeight: 'bold',
  },
  sizeRowDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  sizeListText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    marginLeft: 6,
  },

  // Actions Container
  actionsContainer: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },

  // Icon Row (Vendor)
  iconRow: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  iconButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  iconButtonText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    color: '#666',
  },
  iconDivider: {
    width: 1,
    backgroundColor: '#F0F0F0',
  },

  // View Only
  viewOnlyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#F8F9FA',
  },
  viewOnlyText: {
    fontSize: 11,
    color: '#757575',
    fontWeight: '600',
    marginLeft: 4,
  },

  // Customer Actions
  customerActions: {
    padding: 12,
  },
  sizeSelection: {
    marginBottom: 12,
  },
  sizeSelectionLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 8,
  },
  sizeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sizeButton: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },
  sizeSelected: {
    backgroundColor: '#F7931E',
    borderColor: '#F7931E',
  },
  sizeText: {
    color: '#333',
    fontWeight: '600',
    fontSize: 12,
  },

  // Quantity
  qtyContainer: {
    marginBottom: 12,
  },
  qtyLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 4,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  qtyValue: {
    fontSize: 16,
    marginHorizontal: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    minWidth: 24,
    textAlign: 'center',
  },

  // Cart Button
  cartButton: {
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  cartButtonGradient: {
    flexDirection: 'row',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cartButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // Empty State
  emptyState: {
    width: '100%',
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#999',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
});
