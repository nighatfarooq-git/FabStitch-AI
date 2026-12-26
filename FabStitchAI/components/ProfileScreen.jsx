import React, { useContext, useState, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { ThemeContext } from './ThemeContext';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { UserContext } from './UserContext';
import { API_URL } from '../config';

const { width } = Dimensions.get('window');

const ProfileScreen = ({ route, navigation }) => {
  const { darkMode } = useContext(ThemeContext);
  const styles = useMemo(() => getStyles(darkMode), [darkMode]);

  const { user } = useContext(UserContext);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [userId, setUserId] = useState('');
  const [tailorPortfolios, setTailorPortfolios] = useState([]);
  const [fabricStores, setFabricStores] = useState([]);
  const [designerPortfolios, setDesignerPortfolios] = useState([]);

  const defaultImage = require('../assets/default-profile.png');
  const defaultBio =
    'Hi, I am a fashion enthusiast and love to explore new trends.';

  useFocusEffect(
    React.useCallback(() => {
      const fetchProfile = async () => {
        try {
          const storedName = await AsyncStorage.getItem('userName');
          const storedRole = await AsyncStorage.getItem('userRole');
          const storedUsername = await AsyncStorage.getItem('userUsername');
          const storedBio = await AsyncStorage.getItem('userBio');
          const storedImage = await AsyncStorage.getItem('userProfileImage');
          const storedId = await AsyncStorage.getItem('userId');

          if (storedName) setName(storedName);
          if (storedRole) setRole(storedRole);
          if (storedUsername) setUsername(storedUsername);
          if (storedBio !== null) setBio(storedBio || defaultBio);
          if (storedImage && storedImage !== '') {
            setProfileImage({
              uri: `${API_URL}/uploads/${storedImage}?t=${Date.now()}`,
            });
          } else {
            setProfileImage(defaultImage);
          }

          if (storedId) setUserId(storedId);
        } catch (error) {
          Alert.alert('Error', 'Failed to load profile data');
        }
      };

      fetchProfile();
    }, [route.params?.updatedImage]),
  );

  useFocusEffect(
    React.useCallback(() => {
      const fetchTailorPortfolios = async () => {
        try {
          if (!userId || role !== 'tailor') return;

          const token = await AsyncStorage.getItem('token');
          if (!token) {
            Alert.alert('Error', 'Authentication required');
            return;
          }

          const res = await fetch(
            `${API_URL}/api/user/${userId}/tailors?_t=${Date.now()}`,
            {
              headers: {
                'Cache-Control': 'no-cache',
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!res.ok) {
            throw new Error('Failed to fetch portfolios');
          }

          const data = await res.json();
          setTailorPortfolios(data);
        } catch (err) {
          console.error(err);
          Alert.alert('Error', 'Failed to fetch your portfolios');
        }
      };

      fetchTailorPortfolios();
    }, [userId, role]),
  );

  useFocusEffect(
    React.useCallback(() => {
      const fetchStores = async () => {
        try {
          if (!userId || role !== 'fabric_vendor') return;

          const token = await AsyncStorage.getItem('token');
          if (!token) {
            Alert.alert('Error', 'Authentication required');
            return;
          }

          const res = await fetch(
            `${API_URL}/api/user/${userId}/stores?_t=${Date.now()}`,
            {
              headers: {
                'Cache-Control': 'no-cache',
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!res.ok) {
            throw new Error('Failed to fetch stores');
          }

          const data = await res.json();
          setFabricStores(data);
        } catch (err) {
          console.error(err);
          Alert.alert('Error', 'Failed to fetch your stores');
        }
      };

      fetchStores();
    }, [userId, role]),
  );

  useFocusEffect(
    React.useCallback(() => {
      const fetchDesignerPortfolios = async () => {
        try {
          if (!userId || role !== 'textile_designer') return;

          const token = await AsyncStorage.getItem('token');
          if (!token) {
            Alert.alert('Error', 'Authentication required');
            return;
          }

          const res = await fetch(
            `${API_URL}/api/getdesigners/${userId}?_t=${Date.now()}`,
            {
              headers: {
                'Cache-Control': 'no-cache',
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!res.ok) {
            console.log(res.status, await res.text());
            throw new Error('Failed to fetch designer portfolios');
          }

          const data = await res.json();

          const transformed = (data.portfolios || []).map(p => {
            const rawWorkImages = [
              ...(p.previousWorkImages || []),
              ...(p.projects || []).flatMap(proj => proj.images || []),
            ];

            const intro =
              p.projects && p.projects.length > 0
                ? p.projects.map(proj => proj.name).join(', ')
                : 'Check out my designs';

            return {
              _id: p._id,
              username: p.username,
              portfolioImage: p.portfolioImage,
              workImages: rawWorkImages.filter(Boolean),
              intro,
              raw: p,
            };
          });

          setDesignerPortfolios(transformed);
        } catch (err) {
          console.error(err);
          Alert.alert('Error', 'Failed to fetch your designer portfolios');
        }
      };

      fetchDesignerPortfolios();
    }, [userId, role]),
  );

  const handleDeleteDesignerPortfolio = async portfolioId => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete your designer portfolio? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');

              if (!token) {
                Alert.alert('Error', 'User not authenticated.');
                return;
              }

              const res = await fetch(
                `${API_URL}/api/designers/${portfolioId}`, // Correct designer DELETE endpoint
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                },
              );

              const data = await res.json();

              if (res.ok) {
                Alert.alert('Deleted', data.message);
                setDesignerPortfolios(prev =>
                  prev.filter(p => p._id !== portfolioId),
                );
              } else {
                Alert.alert(
                  'Error',
                  data.message || 'Failed to delete designer portfolio',
                );
              }
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Something went wrong');
            }
          },
        },
      ],
    );
  };
  const handleDeletePortfolio = async portfolioId => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete your portfolio? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const userId = await AsyncStorage.getItem('userId');
              const token = await AsyncStorage.getItem('token');

              if (!userId || !token) {
                Alert.alert('Error', 'User not authenticated.');
                return;
              }

              const res = await fetch(
                `${API_URL}/api/tailors/${portfolioId}/${userId}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                },
              );

              const data = await res.json();

              if (res.ok) {
                Alert.alert('Deleted', data.message);
                setTailorPortfolios(prev =>
                  prev.filter(p => p._id !== portfolioId),
                );
              } else {
                Alert.alert(
                  'Error',
                  data.message || 'Failed to delete portfolio',
                );
              }
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Something went wrong');
            }
          },
        },
      ],
    );
  };

  const handleDeleteStore = async storeId => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete your store? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const userId = await AsyncStorage.getItem('userId');
              const token = await AsyncStorage.getItem('token');

              if (!userId || !token) {
                Alert.alert('Error', 'User not authenticated.');
                return;
              }

              const res = await fetch(
                `${API_URL}/api/stores/${storeId}/${userId}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                },
              );

              const data = await res.json();

              if (res.ok) {
                Alert.alert('Deleted', data.message);
                setFabricStores(prev => prev.filter(s => s._id !== storeId));
              } else {
                Alert.alert('Error', data.message || 'Failed to delete store');
              }
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Something went wrong');
            }
          },
        },
      ],
    );
  };

  const getRoleDisplay = roleValue => {
    const roleMap = {
      tailor: 'Tailor',
      textile_designer: 'Textile Designer',
      fabric_vendor: 'Fabric Vendor',
      customer: 'Customer',
    };
    return roleMap[roleValue] || roleValue;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Enhanced Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons name="person-circle-outline" size={28} color="#F7931E" />
            <Text style={styles.headerTitle}>Profile</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Icon
              name="settings"
              size={24}
              color={darkMode ? '#fff' : '#1A1A1A'}
            />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileImageContainer}>
            <Image
              source={profileImage || defaultImage}
              style={styles.profileImage}
            />
            <View style={styles.onlineBadge} />
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.username}>@{username}</Text>
            <View style={styles.roleChip}>
              <Ionicons
                name={
                  role === 'tailor'
                    ? 'cut-outline'
                    : role === 'textile_designer'
                    ? 'color-palette-outline'
                    : role === 'fabric_vendor'
                    ? 'storefront-outline'
                    : 'person-outline'
                }
                size={14}
                color="#F7931E"
              />
              <Text style={styles.roleChipText}>{getRoleDisplay(role)}</Text>
            </View>
          </View>
        </View>

        {/* Bio Section */}
        <View style={styles.bioSection}>
          <Text style={styles.bioText}>{bio}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              navigation.navigate('EditProfile', {
                name,
                username,
                bio,
                profileImage: profileImage?.uri || defaultImage,
                userId,
                role,
              })
            }
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Edit Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('ShareProfile', { username })}
          >
            <Ionicons
              name="share-social-outline"
              size={20}
              color={darkMode ? '#FFFFFF' : '#1A1A1A'}
            />
            <Text style={styles.secondaryButtonText}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* Create Section for Non-Customers */}
        {role !== 'customer' ? (
          <View style={styles.createSection}>
            <View style={styles.illustrationContainer}>
              <Image
                source={
                  role === 'tailor'
                    ? require('../assets/tailor-illustration.png')
                    : role === 'textile_designer'
                    ? require('../assets/designer-illustration.png')
                    : require('../assets/store-illustration.png')
                }
                style={styles.illustration}
              />
            </View>

            <Text style={styles.createTitle}>
              {role === 'tailor'
                ? 'Create your Tailor Portfolio'
                : role === 'textile_designer'
                ? 'Create your Designer Portfolio'
                : 'Create your Fabric Store'}
            </Text>

            <Text style={styles.createDescription}>
              {role === 'tailor'
                ? 'Showcase your tailoring skills and attract more clients'
                : role === 'textile_designer'
                ? 'Display your creative designs to potential buyers'
                : 'Set up your online fabric store and reach customers'}
            </Text>

            <TouchableOpacity
              style={styles.createButton}
              onPress={() => {
                if (role === 'tailor') {
                  navigation.navigate('TailorPortfolioForm');
                } else if (role === 'textile_designer') {
                  navigation.navigate('DesignerPortfolioForm');
                } else if (role === 'fabric_vendor') {
                  navigation.navigate('StoreCreation');
                }
              }}
            >
              <Ionicons name="add-circle-outline" size={22} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Create Now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.createSection}>
            <View style={styles.illustrationContainer}>
              <Image
                source={require('../assets/shop-illustration.png')}
                style={styles.illustration}
              />
            </View>

            <Text style={styles.createTitle}>
              Explore Tailor Portfolios & Fabric Stores
            </Text>

            <Text style={styles.createDescription}>
              Discover talented tailors and quality fabric vendors in your area
            </Text>

            <TouchableOpacity
              style={styles.createButton}
              onPress={() => navigation.navigate('Home')}
            >
              <Ionicons name="compass-outline" size={22} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Explore Now</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Tailor Portfolios Grid */}
        {role === 'tailor' && tailorPortfolios.length > 0 && (
          <View style={styles.contentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Portfolios</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {tailorPortfolios.length}
                </Text>
              </View>
            </View>

            {tailorPortfolios.map(p => (
              <TouchableOpacity
                key={p._id}
                onPress={() =>
                  navigation.navigate('TailorPortfolio', { tailor: p })
                }
                activeOpacity={0.9}
              >
                <View style={styles.portfolioCard}>
                  {p.portfolioImage && (
                    <Image
                      source={{ uri: p.portfolioImage }}
                      style={styles.portfolioImage}
                    />
                  )}

                  <View style={styles.portfolioContent}>
                    <Text style={styles.portfolioTitle}>{p.username}</Text>
                    <Text style={styles.portfolioIntro} numberOfLines={2}>
                      {p.intro}
                    </Text>

                    {/* Work Images Grid */}
                    {p.workImages?.length > 0 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.workImagesScroll}
                      >
                        {p.workImages.slice(0, 4).map((img, idx) => (
                          <Image
                            key={idx}
                            source={{ uri: img }}
                            style={styles.workImage}
                          />
                        ))}
                        {p.workImages.length > 4 && (
                          <View style={styles.moreImagesOverlay}>
                            <Text style={styles.moreImagesText}>
                              +{p.workImages.length - 4}
                            </Text>
                          </View>
                        )}
                      </ScrollView>
                    )}

                    <View style={styles.portfolioActions}>
                      <TouchableOpacity
                        style={styles.editButton}
                        onPress={() =>
                          navigation.navigate('TailorPortfolioForm', {
                            portfolio: p,
                          })
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color="#4CAF50"
                        />
                        <Text style={styles.editButtonText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeletePortfolio(p._id)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#FF5252"
                        />
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {/* 🎨 Textile Designer Portfolios */}
        {role === 'textile_designer' && designerPortfolios.length > 0 && (
          <View style={styles.contentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Designer Portfolios</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {designerPortfolios.length}
                </Text>
              </View>
            </View>

            {designerPortfolios.map(p => (
              <TouchableOpacity
                key={p._id}
                onPress={() =>
                  navigation.navigate('DesignerPortfolio', { designer: p })
                }
                activeOpacity={0.9}
              >
                <View style={styles.portfolioCard}>
                  {p.portfolioImage && (
                    <Image
                      source={{ uri: p.portfolioImage }}
                      style={styles.portfolioImage}
                    />
                  )}

                  <View style={styles.portfolioContent}>
                    <Text style={styles.portfolioTitle}>{p.username}</Text>
                    <Text style={styles.portfolioIntro} numberOfLines={2}>
                      {p.intro}
                    </Text>

                    {/* Work Images Grid */}
                    {p.workImages?.length > 0 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.workImagesScroll}
                      >
                        {p.workImages.slice(0, 4).map((img, idx) => (
                          <Image
                            key={idx}
                            source={{ uri: img }}
                            style={styles.workImage}
                          />
                        ))}
                        {p.workImages.length > 4 && (
                          <View style={styles.moreImagesOverlay}>
                            <Text style={styles.moreImagesText}>
                              +{p.workImages.length - 4}
                            </Text>
                          </View>
                        )}
                      </ScrollView>
                    )}

                    {/* Actions */}
                    <View style={styles.portfolioActions}>
                      <TouchableOpacity
                        style={styles.editButton}
                        onPress={() =>
                          navigation.navigate('DesignerPortfolioForm', {
                            editMode: true,
                            portfolio: p.raw, // FULL portfolio data
                          })
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color="#4CAF50"
                        />
                        <Text style={styles.editButtonText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteDesignerPortfolio(p._id)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#FF5252"
                        />
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Fabric Stores Grid - FIXED ✅ */}
        {role === 'fabric_vendor' && fabricStores.length > 0 && (
          <View style={styles.contentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Stores</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{fabricStores.length}</Text>
              </View>
            </View>

            {fabricStores.map(store => (
              <TouchableOpacity
                key={store._id}
                onPress={() => navigation.navigate('Store', { store })}
                activeOpacity={0.9}
              >
                <View style={styles.portfolioCard}>
                  {/* ✅ Use full URL directly - backend already provides it */}
                  {store.storeBanner && (
                    <Image
                      source={{ uri: store.storeBanner }}
                      style={styles.portfolioImage}
                    />
                  )}

                  <View style={styles.portfolioContent}>
                    <View style={styles.storeHeader}>
                      {/* ✅ Use full URL directly - backend already provides it */}
                      {store.storeLogo && (
                        <Image
                          source={{ uri: store.storeLogo }}
                          style={styles.storeLogo}
                        />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.portfolioTitle}>
                          {store.storeName}
                        </Text>
                        <Text style={styles.portfolioIntro} numberOfLines={2}>
                          {store.storeIntro}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.portfolioActions}>
                      <TouchableOpacity
                        style={styles.editButton}
                        onPress={() =>
                          navigation.navigate('StoreCreation', { store })
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color="#4CAF50"
                        />
                        <Text style={styles.editButtonText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteStore(store._id)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#FF5252"
                        />
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = darkMode =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: darkMode ? '#0F0F0F' : '#F8F9FA',
    },
    scrollContent: {
      paddingBottom: 40,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: darkMode ? '#2A2A2A' : '#E8E8E8',
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
    },
    settingsButton: {
      padding: 8,
    },

    profileCard: {
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      marginHorizontal: 20,
      marginTop: 20,
      padding: 20,
      borderRadius: 16,
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
    },
    profileImageContainer: {
      position: 'relative',
      marginBottom: 16,
    },
    profileImage: {
      width: 100,
      height: 100,
      borderRadius: 50,
      borderWidth: 4,
      borderColor: '#F7931E',
    },
    onlineBadge: {
      position: 'absolute',
      bottom: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: '#4CAF50',
      borderWidth: 3,
      borderColor: darkMode ? '#1A1A1A' : '#FFFFFF',
    },
    profileInfo: {
      alignItems: 'center',
    },
    name: {
      fontSize: 24,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
    },
    username: {
      fontSize: 15,
      color: darkMode ? '#999' : '#666',
      marginBottom: 12,
    },
    roleChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: darkMode ? '#2A2A2A' : '#FFF5E6',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
    },
    roleChipText: {
      fontSize: 13,
      fontWeight: '600',
      color: '#F7931E',
    },

    bioSection: {
      marginHorizontal: 20,
      marginTop: 16,
      padding: 16,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 12,
      borderLeftWidth: 4,
      borderLeftColor: '#F7931E',
    },
    bioText: {
      fontSize: 14,
      lineHeight: 20,
      color: darkMode ? '#CCC' : '#555',
    },

    actionButtons: {
      flexDirection: 'row',
      marginHorizontal: 20,
      marginTop: 16,
      gap: 12,
    },
    primaryButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: '#F7931E',
      paddingVertical: 14,
      borderRadius: 12,
      elevation: 2,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
    },
    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '600',
    },
    secondaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: darkMode ? '#2A2A2A' : '#F5F5F5',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: darkMode ? '#3A3A3A' : '#E8E8E8',
    },
    secondaryButtonText: {
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      fontSize: 15,
      fontWeight: '600',
    },

    statsContainer: {
      flexDirection: 'row',
      marginHorizontal: 20,
      marginTop: 16,
      padding: 20,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
    },
    statItem: {
      flex: 1,
      alignItems: 'center',
    },
    statNumber: {
      fontSize: 22,
      fontWeight: '700',
      color: '#F7931E',
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 13,
      color: darkMode ? '#999' : '#666',
    },
    statDivider: {
      width: 1,
      backgroundColor: darkMode ? '#2A2A2A' : '#E8E8E8',
    },

    createSection: {
      marginHorizontal: 20,
      marginTop: 24,
      padding: 24,
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 16,
      alignItems: 'center',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
    },
    illustrationContainer: {
      marginBottom: 20,
    },
    illustration: {
      width: width * 0.5,
      height: 150,
      resizeMode: 'contain',
    },
    createTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      textAlign: 'center',
      marginBottom: 8,
    },
    createDescription: {
      fontSize: 14,
      color: darkMode ? '#999' : '#666',
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 20,
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: '#F7931E',
      paddingHorizontal: 28,
      paddingVertical: 14,
      borderRadius: 12,
      elevation: 3,
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
    },
    createButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },

    contentSection: {
      marginTop: 24,
      paddingHorizontal: 20,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      gap: 10,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
    },
    countBadge: {
      backgroundColor: '#F7931E',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    countBadgeText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },

    portfolioCard: {
      backgroundColor: darkMode ? '#1A1A1A' : '#FFFFFF',
      borderRadius: 16,
      marginBottom: 16,
      overflow: 'hidden',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
    },
    portfolioImage: {
      width: '100%',
      height: 200,
      resizeMode: 'cover',
    },
    portfolioContent: {
      padding: 16,
    },
    portfolioTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: darkMode ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 6,
    },
    portfolioIntro: {
      fontSize: 14,
      color: darkMode ? '#AAA' : '#666',
      lineHeight: 20,
      marginBottom: 12,
    },
    workImagesScroll: {
      marginVertical: 12,
    },
    workImage: {
      width: 90,
      height: 90,
      borderRadius: 8,
      marginRight: 8,
    },
    moreImagesOverlay: {
      width: 90,
      height: 90,
      borderRadius: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    moreImagesText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '700',
    },
    storeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
      gap: 12,
    },
    storeLogo: {
      width: 60,
      height: 60,
      borderRadius: 30,
      borderWidth: 2,
      borderColor: darkMode ? '#2A2A2A' : '#E8E8E8',
    },
    portfolioActions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 12,
    },
    editButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: darkMode ? '#1E3A2E' : '#E8F5E9',
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: darkMode ? '#2E5A3E' : '#C8E6C9',
    },
    editButtonText: {
      color: '#4CAF50',
      fontSize: 14,
      fontWeight: '600',
    },
    deleteButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: darkMode ? '#3A1E1E' : '#FFEBEE',
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: darkMode ? '#5A2E2E' : '#FFCDD2',
    },
    deleteButtonText: {
      color: '#FF5252',
      fontSize: 14,
      fontWeight: '600',
    },
    bottomSpacing: {
      height: 40,
    },
  });
export default ProfileScreen;
