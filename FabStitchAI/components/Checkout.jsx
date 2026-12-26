import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  Alert,
} from 'react-native';
import CustomerHome from './CustomerHome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import { API_URL } from '../config';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';

const COD_FEE = 250;

export default function Checkout({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [cartItems, setCartItems] = useState([]);
  const [grouped, setGrouped] = useState([]);

  const [userId, setUserId] = useState(null);
  const [username, setUsername] = useState('Guest');
  const [profileImage, setProfileImage] = useState(null);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [shipping, setShipping] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
  });
  const [billing, setBilling] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
  });
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);

  const [measurements, setMeasurements] = useState(null);
  const [loadingMeasurements, setLoadingMeasurements] = useState(false);

  const formatMeasurementName = key => {
    const names = {
      chest: 'Chest',
      waist: 'Waist',
      hips: 'Hips',
      shoulderWidth: 'Shoulder Width',
      armLength: 'Arm Length',
      legLength: 'Leg Length',
      height: 'Height',
      neckCircumference: 'Neck',
      bicepCircumference: 'Bicep',
      thighCircumference: 'Thigh',
    };
    return names[key] || key;
  };

  const loadMeasurements = React.useCallback(async () => {
    try {
      setLoadingMeasurements(true);
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        return;
      }

      const response = await axios.get(`${API_URL}/api/getMeasurements`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      if (
        response.data.status === 'ok' &&
        response.data.data &&
        response.data.data.length > 0
      ) {
        const latestMeasurement = response.data.data[0];
        setMeasurements(latestMeasurement.measurements);
      }
    } catch (error) {
      console.error('Failed to load saved measurements:', error);
    } finally {
      setLoadingMeasurements(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const loadUserAndCart = async () => {
        try {
          setLoading(true);

          const storedUserId = await AsyncStorage.getItem('userId');
          const storedUsername = await AsyncStorage.getItem('userUsername');
          const storedImage = await AsyncStorage.getItem('userProfileImage');
          const token = await AsyncStorage.getItem('token');

          if (storedUserId) setUserId(storedUserId);
          if (storedUsername) setUsername(storedUsername);

          setProfileImage(
            storedImage && storedImage !== ''
              ? `${API_URL}/uploads/${storedImage}?t=${Date.now()}`
              : 'https://cdn-icons-png.flaticon.com/512/847/847969.png',
          );

          if (storedUserId && token) {
            const res = await axios.get(`${API_URL}/api/cart/${storedUserId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) {
              console.log('cart stores', res.data.stores);
              setCartItems(res.data.stores || []); // stores array, not items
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

  useEffect(() => {
    if (!cartItems || !Array.isArray(cartItems)) {
      setGrouped([]);
      return;
    }

    const groupedStores = cartItems
      .filter(
        store =>
          store &&
          store.items &&
          Array.isArray(store.items) &&
          store.items.length > 0,
      )
      .map(store => ({
        storeId: store.storeId,
        storeName: store.storeName || 'Store',
        items: store.items.map(item => ({
          productId: item.productId,
          productName: item.productName || 'Product',
          image: item.productImage || null,
          size: item.size || null,
          quantity: item.quantity || 1,
          unitPrice: item.productPrice || 0,
        })),
        subTotal: store.items.reduce(
          (sum, item) => sum + (item.quantity || 1) * (item.productPrice || 0),
          0,
        ),
      }));

    setGrouped(groupedStores);
  }, [cartItems]);

  const emailValid = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const phoneValid = phone => /^\+92\d{10}$/.test(phone.trim());
  const productsSubTotal = useMemo(
    () => grouped.reduce((sum, store) => sum + store.subTotal, 0),
    [grouped],
  );

  const grandTotal = useMemo(
    () => productsSubTotal + COD_FEE,
    [productsSubTotal],
  );

  const onSubmit = async () => {
    try {
      if (!emailValid(email)) {
        Alert.alert('Invalid Email', 'Please enter a valid email.');
        return;
      }
      if (!phoneValid(phone)) {
        Alert.alert(
          'Invalid Phone',
          'Phone must be +92 followed by 10 digits.',
        );
        return;
      }
      if (
        !shipping.fullName ||
        !shipping.addressLine1 ||
        !shipping.city ||
        !shipping.postalCode
      ) {
        Alert.alert(
          'Shipping Address',
          'Please complete the shipping address.',
        );
        return;
      }

      const token = await AsyncStorage.getItem('token');
      setSaving(true);

      const storesPayload = grouped.map(store => ({
        VendorId: store.storeId,
        products: store.items.map(i => ({
          product: i.productId,
          quantity: i.quantity,
          size: i.size,
          unitPrice: i.unitPrice,
        })),
      }));

      const payload = {
        userId,
        orders: storesPayload,
        contact: { email: email.trim(), phone: phone.trim(), username },
        shipping,
        billing: billingSameAsShipping ? shipping : billing,
        paymentMethod: 'COD',
        codFee: COD_FEE,
        productsTotal: productsSubTotal,
        grandTotal,
      };

      console.log('sending payload', payload);

      const res = await fetch(`${API_URL}/api/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      console.log('Backend response:', data);

      if (data.success) {
        Alert.alert('Order Placed', 'Order confirmed!', [
          {
            text: 'OK',
            onPress: () =>
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainTabs', params: { screen: 'Home' } }],
              }),
          },
        ]);
      } else {
        console.error('Checkout error:', data);
        Alert.alert('Error', data.message || 'Checkout failed');
      }
    } catch (e) {
      console.error('Checkout exception:', e);
      Alert.alert('Error', `Checkout failed: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#F7931E" />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Header (username + avatar) */}
      <SafeAreaView style={styles.header}>
        <Text style={styles.headerUsername}>{username}</Text>
        <View style={styles.rightSection}>
          {profileImage ? (
            <Image source={{ uri: profileImage }} style={styles.profileImage} />
          ) : (
            <Icon name="person-circle-outline" size={40} color="#333" />
          )}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 50 }}>
        {/* 1) Order Summary */}
        <Text style={styles.sectionTitle}>Order Summary</Text>

        {!grouped || grouped.length === 0 ? (
          <Text style={{ color: '#666', fontStyle: 'italic' }}>
            Your cart is empty.
          </Text>
        ) : (
          grouped.map(store => (
            <View key={store.storeId} style={styles.storeCard}>
              <Text style={styles.storeName}>
                Store: {store.storeName || store.storeId}
              </Text>

              {store.items &&
                store.items.map((item, i) => (
                  <View
                    key={`${item.productId}_${i}`}
                    style={styles.summaryCard}
                  >
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      {item.image && (
                        <Image
                          source={{
                            uri: item.image.startsWith('http')
                              ? item.image
                              : `${API_URL}/product_uploads/${item.image}`,
                          }}
                          style={{ width: 60, height: 60, borderRadius: 8 }}
                        />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.productName}>
                          {item.productName}
                        </Text>
                        <Text style={styles.variantLine}>
                          {item.size ? `Size ${item.size} - ` : ''}Qty{' '}
                          {item.quantity} × ₨{item.unitPrice}
                        </Text>
                        <Text style={styles.subTotal}>
                          Subtotal: ₨{item.quantity * item.unitPrice}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}

              {/* Store subtotal */}
              <View style={styles.storeSubtotalRow}>
                <Text style={styles.storeSubtotalText}>Store Subtotal</Text>
                <Text style={styles.storeSubtotalText}>₨{store.subTotal}</Text>
              </View>
            </View>
          ))
        )}

        {/* Totals */}
        <View style={styles.totalsBox}>
          <Row label="Products Total" value={`₨${productsSubTotal}`} />
          <Row
            label="Payment (COD)"
            value={`₨${COD_FEE}`}
            hint="Cash on Delivery"
          />
          <View style={styles.totalRow}>
            <Text style={styles.totalText}>Grand Total</Text>
            <Text style={styles.totalText}>₨{grandTotal}</Text>
          </View>
        </View>

        {/* Measurements Section */}
        {measurements && (
          <>
            <Text style={styles.sectionTitle}>Body Measurements</Text>
            <View style={styles.card}>
              {loadingMeasurements ? (
                <ActivityIndicator
                  size="small"
                  color="#F7931E"
                  style={{ marginVertical: 10 }}
                />
              ) : (
                <View style={styles.measurementsDisplay}>
                  {Object.entries(measurements).map(([key, value]) => (
                    <View key={key} style={styles.measurementRow}>
                      <Text style={styles.measurementLabel}>
                        {formatMeasurementName(key)}
                      </Text>
                      <Text style={styles.measurementValue}>
                        {typeof value === 'number' ? value.toFixed(1) : value}{' '}
                        cm
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {/* Contact Info */}
        <Text style={styles.sectionTitle}>Contact Information</Text>
        <View style={styles.card}>
          <LabeledInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="example@gmail.com"
            keyboardType="email-address"
          />
          <LabeledInput label="Username" value={username} editable={false} />
          <LabeledInput
            label="Phone (+92XXXXXXXXXX)"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        {/* Payment */}
        <Text style={styles.sectionTitle}>Payment</Text>
        <View style={styles.cardRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="checkbox-outline" size={20} color="#F7931E" />
            <Text style={{ marginLeft: 8, fontWeight: '600' }}>
              Cash on Delivery (₨{COD_FEE})
            </Text>
          </View>
        </View>

        {/* Shipping Address */}
        <Text style={styles.sectionTitle}>Shipping Address</Text>
        <View style={styles.card}>
          <LabeledInput
            label="Full Name"
            value={shipping.fullName}
            onChangeText={text => setShipping({ ...shipping, fullName: text })}
            placeholder="John Doe"
          />
          <LabeledInput
            label="Address Line 1"
            value={shipping.addressLine1}
            onChangeText={text =>
              setShipping({ ...shipping, addressLine1: text })
            }
            placeholder="Street address"
          />
          <LabeledInput
            label="Address Line 2 (Optional)"
            value={shipping.addressLine2}
            onChangeText={text =>
              setShipping({ ...shipping, addressLine2: text })
            }
            placeholder="Apartment, suite, etc."
          />
          <LabeledInput
            label="City"
            value={shipping.city}
            onChangeText={text => setShipping({ ...shipping, city: text })}
            placeholder="Lahore"
          />
          <LabeledInput
            label="Postal Code"
            value={shipping.postalCode}
            onChangeText={text =>
              setShipping({ ...shipping, postalCode: text })
            }
            placeholder="54000"
            keyboardType="numeric"
          />
        </View>

        {/* Billing Address */}
        <Text style={styles.sectionTitle}>Billing Address</Text>
        <TouchableOpacity
          onPress={() => setBillingSameAsShipping(b => !b)}
          style={styles.checkboxRow}
        >
          <Icon
            name={billingSameAsShipping ? 'checkbox-outline' : 'square-outline'}
            size={22}
            color="#F7931E"
          />
          <Text style={{ marginLeft: 8 }}>Same as shipping address</Text>
        </TouchableOpacity>
        {!billingSameAsShipping && (
          <View style={styles.card}>
            <LabeledInput
              label="Full Name"
              value={billing.fullName}
              onChangeText={text => setBilling({ ...billing, fullName: text })}
              placeholder="John Doe"
            />
            <LabeledInput
              label="Address Line 1"
              value={billing.addressLine1}
              onChangeText={text =>
                setBilling({ ...billing, addressLine1: text })
              }
              placeholder="Street address"
            />
            <LabeledInput
              label="Address Line 2 (Optional)"
              value={billing.addressLine2}
              onChangeText={text =>
                setBilling({ ...billing, addressLine2: text })
              }
              placeholder="Apartment, suite, etc."
            />
            <LabeledInput
              label="City"
              value={billing.city}
              onChangeText={text => setBilling({ ...billing, city: text })}
              placeholder="Lahore"
            />
            <LabeledInput
              label="Postal Code"
              value={billing.postalCode}
              onChangeText={text =>
                setBilling({ ...billing, postalCode: text })
              }
              placeholder="54000"
              keyboardType="numeric"
            />
          </View>
        )}

        {/* Place Order Button */}
        <TouchableOpacity
          style={[
            styles.placeOrderBtn,
            { opacity: saving || grouped.length === 0 ? 0.6 : 1 },
          ]}
          disabled={saving || grouped.length === 0}
          onPress={onSubmit}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.placeOrderText}>
              Place Order (₨{grandTotal})
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function LabeledInput({ label, ...props }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
        {label}
      </Text>
      <TextInput
        {...props}
        style={[
          {
            borderWidth: 1,
            borderColor: '#ddd',
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            backgroundColor: props.editable === false ? '#f3f3f3' : '#fff',
          },
          props.style,
        ]}
      />
    </View>
  );
}

function Row({ label, value, hint }) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  loadingText: { marginTop: 10, color: '#666' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fafafa',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  headerUsername: { fontSize: 16, fontWeight: '600', color: '#333' },
  rightSection: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profileImage: { width: 40, height: 40, borderRadius: 20, marginRight: 8 },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
    color: '#111',
  },
  storeCard: {
    marginVertical: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  storeName: {
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 6,
    color: '#333',
  },
  storeSubtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  storeSubtotalText: { fontWeight: '600', color: '#555' },

  summaryCard: {
    backgroundColor: '#fafafa',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    elevation: 1,
  },
  productName: { fontWeight: '700', fontSize: 14, marginBottom: 4 },
  variantLine: { color: '#444', fontSize: 13 },
  subTotal: { marginTop: 4, fontWeight: '600' },

  totalsBox: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
    alignItems: 'center',
  },
  rowLabel: { fontSize: 14, color: '#333', fontWeight: '500' },
  rowHint: { fontSize: 12, color: '#999' },
  rowValue: { fontSize: 14, fontWeight: '600' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 8,
  },
  totalText: { fontSize: 16, fontWeight: '800' },

  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
  },
  cardRow: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },

  placeOrderBtn: {
    backgroundColor: '#F7931E',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 30,
  },
  placeOrderText: { color: '#fff', fontWeight: '700' },
  measurementsHeaderText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#34C759',
    marginBottom: 12,
  },
  measurementsDisplay: {
    marginTop: 8,
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  measurementLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  measurementValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#007bff',
  },
  noMeasurementsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9500',
    marginBottom: 4,
  },
  noMeasurementsSubtext: {
    fontSize: 12,
    color: '#999',
  },
});
