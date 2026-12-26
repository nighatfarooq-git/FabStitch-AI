import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { API_URL } from '../config';

const Cart = ({ navigation }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [userData, setUserData] = useState(null);
  const [userId, setUserId] = useState(null);

  useFocusEffect(
    React.useCallback(() => {
      const loadUserAndCart = async () => {
        try {
          setLoading(true);

          const storedUserId = await AsyncStorage.getItem('userId');
          const storedUsername = await AsyncStorage.getItem('userUsername');
          const storedImage = await AsyncStorage.getItem('userProfileImage');
          const token = await AsyncStorage.getItem('token');

          setUserId(storedUserId);

          setUserData({
            username: storedUsername || 'Guest',
            profileImage:
              storedImage && storedImage !== ''
                ? `${API_URL}/uploads/${storedImage}?t=${Date.now()}`
                : './assets/default-profile.png',
          });

          if (storedUserId) {
            const res = await axios.get(`${API_URL}/api/cart/${storedUserId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });

            if (res.data.success) {
              const allItems =
                res.data.stores?.flatMap(store =>
                  (store.items || []).map(item => ({
                    ...item,
                    storeId: store.storeId,
                  })),
                ) || [];
              console.log('allitems', allItems);
              setCartItems(allItems);
            } else {
              setCartItems([]);
            }
          }
        } catch (err) {
          console.log('Error loading cart:', err);
          Alert.alert('Error', 'Failed to load user data or cart');
        } finally {
          setLoading(false);
        }
      };

      loadUserAndCart();
    }, []),
  );

  const updateQuantity = async (productId, size, storeId, change) => {
    try {
      setUpdating(true);

      const currentItem = cartItems.find(item => {
        const itemId =
          typeof item.productId === 'object'
            ? item.productId._id
            : item.productId;
        const itemSize = item.size ? item.size.toString() : '';
        return (
          itemId.toString() === productId.toString() &&
          itemSize === (size ? size.toString() : '')
        );
      });

      if (!currentItem) {
        Alert.alert('Error', 'Item not found in cart');
        return;
      }

      const newQuantity = Math.max(1, currentItem.quantity + change);
      const token = await AsyncStorage.getItem('token');
      if (!token) throw new Error('User not logged in');

      const res = await axios.put(
        `${API_URL}/api/cart/update`,
        {
          userId,
          productId: typeof productId === 'object' ? productId._id : productId,
          size: size || '',
          quantity: newQuantity,
          storeId: storeId,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (res.data.success) {
        setCartItems(prev =>
          prev.map(item => {
            const itemId =
              typeof item.productId === 'object'
                ? item.productId._id
                : item.productId;
            const itemSize = item.size ? item.size.toString() : '';
            if (
              itemId.toString() === productId.toString() &&
              itemSize === (size ? size.toString() : '')
            ) {
              return { ...item, quantity: res.data.item.quantity };
            }
            return item;
          }),
        );
      } else {
        Alert.alert('Error', res.data.message || 'Failed to update quantity');
      }
    } catch (err) {
      console.log(
        'Error updating quantity:',
        err.response?.data || err.message,
      );
      Alert.alert('Error', 'Failed to update quantity');
    } finally {
      setUpdating(false);
    }
  };

  const removeItem = async (productId, size = '', storeId) => {
    try {
      setUpdating(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'User not logged in');
        return;
      }

      const sizeParam = size ? encodeURIComponent(size.toString()) : '';

      const res = await axios.delete(
        `${API_URL}/api/cart/remove/${productId}?size=${sizeParam}&storeId=${storeId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (res.data.success) {
        setCartItems(prev =>
          prev.filter(item => {
            const itemProductId =
              typeof item.productId === 'object'
                ? item.productId._id
                : item.productId;
            const itemSize = item.size ? item.size.toString() : '';
            return !(
              itemProductId.toString() === productId.toString() &&
              itemSize === sizeParam
            );
          }),
        );
        Alert.alert('Success', 'Item removed from cart');
      } else {
        Alert.alert('Error', res.data.message || 'Failed to remove item');
      }
    } catch (err) {
      console.log('Error removing item:', err.response?.data || err.message);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to remove item from cart',
      );
    } finally {
      setUpdating(false);
    }
  };

  const clearCart = async () => {
    if (!userId) {
      Alert.alert('Error', 'User not logged in');
      return;
    }

    Alert.alert(
      'Clear Cart',
      'Are you sure you want to clear all items from cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              setUpdating(true);
              const token = await AsyncStorage.getItem('token');

              const res = await axios.delete(
                `${API_URL}/api/cart/clear/${userId}`,
                {
                  headers: { Authorization: `Bearer ${token}` },
                },
              );

              if (res.data.success) {
                setCartItems([]);
                Alert.alert('Success', 'Cart cleared successfully');
              } else {
                Alert.alert(
                  'Error',
                  res.data.message || 'Failed to clear cart',
                );
              }
            } catch (err) {
              console.log(
                'Error clearing cart:',
                err.response?.data || err.message,
              );
              Alert.alert(
                'Error',
                err.response?.data?.message || 'Failed to clear cart',
              );
            } finally {
              setUpdating(false);
            }
          },
        },
      ],
    );
  };

  const proceedToCheckout = () => {
    if (!cartItems.length) {
      Alert.alert('Cart is empty', 'Please add items before checkout');
      return;
    }

    const checkoutItems = cartItems.map(item => ({
      productId:
        typeof item.productId === 'object'
          ? item.productId._id
          : item.productId,
      productName: item.productName,
      productPrice: item.productPrice,
      quantity: item.quantity,
      size: item.size || '',
    }));

    navigation.navigate('Checkout', { cartItems: checkoutItems });
  };

  const totalPrice = cartItems?.reduce(
    (acc, item) => acc + (item.productPrice || 0) * (item.quantity || 0),
    0,
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#F7931E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {userData && (
        <View style={styles.userHeader}>
          <Image
            source={{ uri: userData.profileImage }}
            style={styles.avatar}
          />
          <Text style={styles.username}>{userData.username}</Text>
        </View>
      )}

      {cartItems.length === 0 ? (
        <Text style={styles.emptyCart}>Your cart is empty</Text>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={item => {
              const productId =
                typeof item.productId === 'object'
                  ? item.productId._id
                  : item.productId;
              return `${productId}_${item.size || 'nosize'}`;
            }}
            renderItem={({ item }) => {
              const productId =
                typeof item.productId === 'object'
                  ? item.productId._id
                  : item.productId;

              return (
                <View style={styles.item}>
                  <Image
                    source={{ uri: item.productImage }}
                    style={styles.itemImage}
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.itemName}>{item.productName}</Text>
                    {item.size && (
                      <Text style={styles.itemSize}>Size: {item.size}</Text>
                    )}
                    <Text style={styles.itemPrice}>Rs {item.productPrice}</Text>

                    <View style={styles.quantityContainer}>
                      <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() =>
                          updateQuantity(productId, item.size, item.storeId, -1)
                        }
                        disabled={updating}
                      >
                        <Text style={styles.qtyText}>-</Text>
                      </TouchableOpacity>

                      <Text style={styles.qtyNumber}>{item.quantity}</Text>

                      <TouchableOpacity
                        style={styles.qtyButton}
                        onPress={() =>
                          updateQuantity(productId, item.size, item.storeId, 1)
                        }
                        disabled={updating}
                      >
                        <Text style={styles.qtyText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() =>
                      removeItem(productId, item.size || '', item.storeId)
                    }
                    disabled={updating}
                  >
                    <Text style={{ color: 'white' }}>Remove</Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />

          <View style={styles.totalContainer}>
            <Text style={styles.totalText}>Total: Rs {totalPrice}</Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={clearCart}
              disabled={updating}
            >
              <Text style={{ color: 'white' }}>Clear Cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={proceedToCheckout}
              disabled={updating}
            >
              <Text style={{ color: 'white' }}>Checkout</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {updating && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#F7931E" />
        </View>
      )}
    </View>
  );
};

// Add your styles here
const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  userHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  username: { marginLeft: 10, fontSize: 18, fontWeight: 'bold' },
  emptyCart: { textAlign: 'center', marginTop: 50, fontSize: 18 },
  item: {
    flexDirection: 'row',
    marginBottom: 15,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    elevation: 2,
  },
  itemImage: { width: 80, height: 80, borderRadius: 8 },
  itemName: { fontSize: 16, fontWeight: 'bold' },
  itemSize: { fontSize: 14, color: '#555' },
  itemPrice: { fontSize: 14, marginVertical: 5 },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  qtyButton: {
    backgroundColor: '#F7931E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  qtyText: { color: '#fff', fontSize: 18 },
  qtyNumber: { marginHorizontal: 10, fontSize: 16 },
  removeButton: {
    backgroundColor: '#FF3B30',
    padding: 10,
    borderRadius: 5,
    justifyContent: 'center',
  },
  totalContainer: { marginVertical: 10, alignItems: 'flex-end' },
  totalText: { fontSize: 18, fontWeight: 'bold' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  clearBtn: {
    flex: 1,
    backgroundColor: '#FF3B30',
    padding: 12,
    borderRadius: 5,
    marginRight: 5,
    alignItems: 'center',
  },
  checkoutBtn: {
    flex: 1,
    backgroundColor: '#4CD964',
    padding: 12,
    borderRadius: 5,
    marginLeft: 5,
    alignItems: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default Cart;
