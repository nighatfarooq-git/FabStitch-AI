import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import Toast from 'react-native-simple-toast';

const { width } = Dimensions.get('window');
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const ProductDetails = ({ route }) => {
  const [fullProduct, setFullProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(0));

  const initialProduct = route.params.product;

  useEffect(() => {
    const fetchProductDetails = async () => {
      try {
        setLoading(true);
        const token = await AsyncStorage.getItem('token');
        const res = await fetch(
          `${API_URL}/api/products/${initialProduct._id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
        const data = await res.json();

        if (data.success && data.product) {
          console.log('✅ Fetched product from backend:', data.product);
          setFullProduct(data.product);
        } else {
          console.error('❌ Product fetch failed:', data.message);
          Toast.show('Failed to load product details', Toast.SHORT);
        }
      } catch (err) {
        console.error('❌ Product fetch error:', err);
        Toast.show('Error loading product', Toast.SHORT);
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
  }, [initialProduct._id]);

  useEffect(() => {
    const loadRole = async () => {
      const r = await AsyncStorage.getItem('userRole');
      setRole(r);
    };
    loadRole();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);
  const navigation = useNavigation();

  const handleAddToCart = async () => {
    if (!fullProduct) {
      Toast.show('⏳ Loading product details...', Toast.SHORT);
      return;
    }

    if (!fullProduct.storeId) {
      console.error('❌ No storeId found in product:', fullProduct);
      Toast.show('❌ Product store information missing', Toast.SHORT);
      return;
    }

    if (fullProduct.stitched === 'stitched' && !selectedSize) {
      Toast.show('⚠️ Please select a size', Toast.SHORT);
      return;
    }

    const payload = {
      productId: fullProduct._id,
      quantity,
      storeId: fullProduct.storeId,
      productName: fullProduct.description || fullProduct.name || 'Product',
      color: fullProduct.color,
      deliveryTime: fullProduct.deliveryTime,
    };

    if (fullProduct.stitched === 'stitched' && selectedSize) {
      payload.size = selectedSize;
      payload.price = fullProduct.stitchedData?.price || 0;
    }

    if (fullProduct.stitched === 'unstitched') {
      payload.pricePerMeter = fullProduct.unstitchedData?.pricePerMeter || 0;
    }

    if (fullProduct.images && fullProduct.images.length > 0) {
      payload.image = fullProduct.images[0];
    }

    console.log('📦 Sending cart payload:', payload);

    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/cart/add`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        Toast.show('✅ Product added to cart', Toast.SHORT);
      } else {
        console.error('❌ Add to cart failed:', data);
        Toast.show(
          `❌ ${data.message || 'Failed to add to cart'}`,
          Toast.SHORT,
        );
      }
    } catch (err) {
      console.error('❌ Add to cart error:', err);
      Toast.show('❌ Network error', Toast.SHORT);
    }
  };

  const renderImageGallery = () => {
    const product = fullProduct || initialProduct;

    const goPrev = () => {
      if (activeImageIndex > 0) {
        setActiveImageIndex(prev => prev - 1);
      }
    };

    const goNext = () => {
      if (activeImageIndex < product.images.length - 1) {
        setActiveImageIndex(prev => prev + 1);
      }
    };

    return (
      <View style={styles.imageGalleryContainer}>
        {/* BACK BUTTON */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>

        {/* LEFT ARROW */}
        {activeImageIndex > 0 && (
          <TouchableOpacity onPress={goPrev} style={styles.leftArrow}>
            <Text style={styles.arrowIcon}>‹</Text>
          </TouchableOpacity>
        )}

        {/* RIGHT ARROW */}
        {activeImageIndex < product.images.length - 1 && (
          <TouchableOpacity onPress={goNext} style={styles.rightArrow}>
            <Text style={styles.arrowIcon}>›</Text>
          </TouchableOpacity>
        )}

        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={e => {
            const index = Math.round(e.nativeEvent.contentOffset.x / width);
            setActiveImageIndex(index);
          }}
          scrollEventThrottle={16}
        >
          {product.images?.map((img, idx) => (
            <View key={idx} style={styles.imageWrapper}>
              <Image
                source={{
                  uri: img.startsWith('http')
                    ? img
                    : `${API_URL}/product_uploads/${img}`,
                }}
                style={styles.mainImage}
                resizeMode="cover"
              />
            </View>
          ))}
        </ScrollView>

        {/* INDICATORS */}
        <View style={styles.indicatorContainer}>
          {product.images?.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.indicator,
                activeImageIndex === idx && styles.activeIndicator,
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  const renderInfoCard = (icon, label, value) => (
    <View style={styles.infoCard}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading product details...</Text>
      </View>
    );
  }

  const product = fullProduct || initialProduct;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.page} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Image Gallery */}
          {renderImageGallery()}

          {/* Product Info Card */}
          <View style={styles.contentCard}>
            <View style={styles.headerRow}>
              <Text style={styles.heading} numberOfLines={2}>
                {product.description}
              </Text>
              {product.stitched === 'stitched' && product.stitchedData && (
                <Text style={styles.headerPrice}>
                  PKR {product.stitchedData.price.toLocaleString()}
                </Text>
              )}
              {product.stitched === 'unstitched' && product.unstitchedData && (
                <Text style={styles.headerPrice}>
                  PKR {product.unstitchedData.pricePerMeter.toLocaleString()}/m
                </Text>
              )}
            </View>

            {/* Quick Info Grid */}
            <View style={styles.quickInfoGrid}>
              {renderInfoCard('🎨', 'Color', product.color)}
              {renderInfoCard('👕', 'Type', product.stitched)}
              {renderInfoCard('🚚', 'Delivery', `${product.deliveryTime} days`)}
            </View>

            {/* Stitched Product Details */}
            {product.stitched === 'stitched' && product.stitchedData && (
              <View style={styles.section}>
                {role === 'customer' ? (
                  <>
                    <Text style={styles.sectionTitle}>Select Size</Text>
                    <View style={styles.sizeGrid}>
                      {SIZES.filter(s =>
                        product.stitchedData.sizes?.includes(s),
                      ).map(s => {
                        const isOutOfStock =
                          product.stitchedData.quantities[s] === 0;
                        const isSelected = selectedSize === s;

                        return (
                          <TouchableOpacity
                            key={s}
                            disabled={isOutOfStock}
                            style={[
                              styles.sizeChip,
                              isOutOfStock && styles.sizeOutOfStock,
                              isSelected && styles.sizeSelected,
                            ]}
                            onPress={() => setSelectedSize(s)}
                          >
                            <Text
                              style={[
                                styles.sizeText,
                                (isSelected || isOutOfStock) &&
                                  styles.sizeTextSelected,
                              ]}
                            >
                              {s}
                            </Text>
                            {isOutOfStock && (
                              <Text style={styles.outOfStockLabel}>Out</Text>
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {selectedSize && (
                      <View style={styles.stockBadge}>
                        <Text style={styles.stockText}>
                          ✓{' '}
                          {product.stitchedData.quantities?.[selectedSize] || 0}{' '}
                          in stock
                        </Text>
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    <Text style={styles.sectionTitle}>Inventory</Text>
                    <View style={styles.inventoryGrid}>
                      {SIZES.filter(s =>
                        product.stitchedData.sizes?.includes(s),
                      ).map(s => (
                        <View key={s} style={styles.inventoryItem}>
                          <Text style={styles.inventorySize}>{s}</Text>
                          <Text style={styles.inventoryQty}>
                            {product.stitchedData.quantities?.[s] || 0}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Extra Info */}
            {product.extraInfo && (
              <View style={styles.extraInfoCard}>
                <Text style={styles.extraInfoTitle}>📝 Details</Text>
                <Text style={styles.extraInfoText} numberOfLines={2}>
                  {product.extraInfo}
                </Text>
              </View>
            )}

            {/* Customer Actions */}
            {role === 'customer' && (
              <View style={styles.actionsContainer}>
                <View style={styles.quantityContainer}>
                  <Text style={styles.quantityLabel}>Quantity</Text>
                  <View style={styles.quantityControl}>
                    <TouchableOpacity
                      onPress={() =>
                        setQuantity(prev => (prev > 1 ? prev - 1 : 1))
                      }
                      style={styles.quantityButton}
                    >
                      <Text style={styles.quantityButtonText}>−</Text>
                    </TouchableOpacity>
                    <View style={styles.quantityDisplay}>
                      <Text style={styles.quantityValue}>{quantity}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setQuantity(prev => prev + 1)}
                      style={styles.quantityButton}
                    >
                      <Text style={styles.quantityButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.addToCartButton}
                  onPress={handleAddToCart}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addToCartIcon}>🛒</Text>
                  <Text style={styles.addToCartText}>Add to Cart</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  page: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  imageGalleryContainer: {
    paddingTop: 8,
    height: 400,
    backgroundColor: '#fff',
  },
  imageWrapper: {
    width: width,
    height: 400,
    backgroundColor: '#F5F5F5',
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  indicatorContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 3,
  },
  activeIndicator: {
    backgroundColor: '#fff',
    width: 20,
  },
  contentCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  heading: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    lineHeight: 24,
    marginRight: 8,
  },
  headerPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F7931E',
  },
  quickInfoGrid: {
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: '#8E8E93',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  infoValue: {
    fontSize: 12,
    color: '#1A1A1A',
    fontWeight: '600',
    marginTop: 1,
  },
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  sizeChip: {
    minWidth: 50,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F8F9FA',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    alignItems: 'center',
  },
  sizeSelected: {
    backgroundColor: '#F7931E',
    borderColor: '#F7931E',
  },
  sizeOutOfStock: {
    backgroundColor: '#E5E5EA',
    borderColor: '#D1D1D6',
    opacity: 0.6,
  },
  sizeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  sizeTextSelected: {
    color: '#fff',
  },
  outOfStockLabel: {
    fontSize: 9,
    color: '#fff',
    marginTop: 1,
    fontWeight: '600',
  },
  stockBadge: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  stockText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '600',
  },
  inventoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inventoryItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 12,
    minWidth: 65,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  inventorySize: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  inventoryQty: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
  },
  extraInfoCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  extraInfoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  extraInfoText: {
    fontSize: 12,
    color: '#5E5E5E',
    lineHeight: 16,
  },
  actionsContainer: {
    marginTop: 16,
  },
  quantityContainer: {
    marginBottom: 12,
  },
  quantityLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 3,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quantityButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  quantityDisplay: {
    paddingHorizontal: 20,
  },
  quantityValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  addToCartButton: {
    backgroundColor: '#F7931E',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#F7931E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  addToCartIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  addToCartText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  backIcon: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },

  leftArrow: {
    position: 'absolute',
    left: 10,
    top: '45%',
    zIndex: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    padding: 10,
    borderRadius: 50,
  },
  rightArrow: {
    position: 'absolute',
    right: 10,
    top: '45%',
    zIndex: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    padding: 10,
    borderRadius: 50,
  },
  arrowIcon: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
  },
});

export default ProductDetails;
