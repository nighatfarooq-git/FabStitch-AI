import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  useColorScheme,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export default function DesignerPortfolio({ route }) {
  const { designer } = route.params;
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);
  const navigation = useNavigation();
  const [role, setRole] = useState(null);

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const storedRole = await AsyncStorage.getItem('userRole');
        if (storedRole) setRole(storedRole);
      } catch (error) {
        console.log('Error fetching role:', error);
      }
    };
    fetchRole();
  }, []);

  const getProfileValue = key => {
    return designer[key] ?? designer.raw?.[key] ?? null;
  };

  const handleOpenChat = async () => {
    try {
      const portfolioImage = getProfileValue('portfolioImage');
      if (portfolioImage) {
        await AsyncStorage.setItem(
          `profileImage_${designer._id}`,
          portfolioImage,
        );
      }

      navigation.navigate('ChatScreen', {
        partnerName: designer.username,
        partnerId: designer._id,
      });
    } catch (error) {
      console.error('Error opening chat:', error);
      Alert.alert('Error', 'Failed to open chat. Please try again.');
    }
  };

  const handleProvideFeedback = () => {
    navigation.navigate('CustomerFeedback', { mode: 'designer', designer });
  };

  const handleViewFeedback = () => {
    navigation.navigate('ViewFeedback', { designerId: designer._id });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          {getProfileValue('portfolioImage') ? (
            <Image
              source={{ uri: getProfileValue('portfolioImage') }}
              style={styles.heroImage}
            />
          ) : (
            <View style={styles.placeholderHero}>
              <Text style={styles.placeholderIcon}>🎨</Text>
            </View>
          )}
          <View style={styles.heroGradient} />
          <View style={styles.heroContent}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Textile Designer</Text>
            </View>
            <Text style={styles.heroName}>{designer.username}</Text>
            <Text style={styles.heroIntro}>
              {getProfileValue('intro') || 'Check out my designs'}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* Info Cards */}
          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <View style={styles.infoIconWrapper}>
                <Text style={styles.infoIcon}>👤</Text>
              </View>
              <Text style={styles.infoLabel}>Gender</Text>
              <Text style={styles.infoValue}>
                {getProfileValue('gender') || 'Not specified'}
              </Text>
            </View>
            <View style={styles.infoCard}>
              <View style={styles.infoIconWrapper}>
                <Text style={styles.infoIcon}>📞</Text>
              </View>
              <Text style={styles.infoLabel}>Mobile</Text>
              <Text style={styles.infoValue}>
                {getProfileValue('mobileNumber') || 'N/A'}
              </Text>
            </View>
            <View style={styles.infoCard}>
              <View style={styles.infoIconWrapper}>
                <Text style={styles.infoIcon}>🎂</Text>
              </View>
              <Text style={styles.infoLabel}>DOB</Text>
              <Text style={styles.infoValue}>
                {getProfileValue('dateOfBirth')
                  ? new Date(
                      getProfileValue('dateOfBirth'),
                    ).toLocaleDateString()
                  : 'N/A'}
              </Text>
            </View>
          </View>

          {/* Location */}
          <View style={styles.locationCard}>
            <View style={styles.locationIconWrapper}>
              <Text style={styles.locationIcon}>📍</Text>
            </View>
            <View style={styles.locationContent}>
              <Text style={styles.locationLabel}>Location</Text>
              <Text style={styles.locationText}>
                {getProfileValue('address') || 'Not specified'}
              </Text>
            </View>
          </View>

          {/* Projects */}
          {designer.raw?.projects?.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Projects</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>
                    {designer.raw.projects.length}
                  </Text>
                </View>
              </View>
              {designer.raw.projects.map((project, idx) => (
                <View key={idx} style={styles.projectCard}>
                  <View style={styles.projectHeader}>
                    <View style={styles.projectIconWrapper}>
                      <Text style={styles.projectIcon}>📁</Text>
                    </View>
                    <View style={styles.projectInfo}>
                      <Text style={styles.projectName}>{project.name}</Text>
                      {project.company && (
                        <Text style={styles.projectCompany}>
                          {project.company}
                        </Text>
                      )}
                    </View>
                  </View>

                  {project.images?.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.imageScroll}
                    >
                      {project.images.map((img, imgIdx) => {
                        const imageUrl = img.startsWith('http')
                          ? img
                          : `${API_URL}/uploads/${img.replace(/\\/g, '/')}`;
                        return (
                          <View key={imgIdx} style={styles.imageWrapper}>
                            <Image
                              source={{ uri: imageUrl }}
                              style={styles.projectImage}
                            />
                          </View>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Previous Work */}
          {designer.raw?.previousWorkImages?.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Previous Work</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>
                    {designer.raw.previousWorkImages.length}
                  </Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.imageScroll}
              >
                {designer.raw.previousWorkImages.map((img, idx) => {
                  const imageUrl = img.startsWith('http')
                    ? img
                    : `${API_URL}/uploads/${img.replace(/\\/g, '/')}`;
                  return (
                    <View key={idx} style={styles.imageWrapper}>
                      <Image
                        source={{ uri: imageUrl }}
                        style={styles.workImage}
                      />
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* CNIC */}
          {designer.raw?.cnicImage && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Verification</Text>
              <View style={styles.cnicCard}>
                <View style={styles.cnicHeader}>
                  <Text style={styles.cnicIcon}>🆔</Text>
                  <Text style={styles.cnicLabel}>CNIC Document</Text>
                </View>
                <Image
                  source={{
                    uri: designer.raw.cnicImage.startsWith('http')
                      ? designer.raw.cnicImage
                      : `${API_URL}/uploads/${designer.raw.cnicImage.replace(
                          /\\/g,
                          '/',
                        )}`,
                  }}
                  style={styles.cnicImage}
                />
              </View>
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      {role === 'customer' && (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={handleProvideFeedback}
          >
            <Text style={styles.outlineBtnText}>⭐ Review</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              Alert.alert('Info', 'Place order feature coming soon!')
            }
          >
            <Text style={styles.primaryBtnText}>Contact</Text>
          </TouchableOpacity>
        </View>
      )}

      {role === 'textile_designer' && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.fullBtn} onPress={handleViewFeedback}>
            <Text style={styles.primaryBtnText}>View Reviews</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const getStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0a0a0a' : '#f8f8f8',
    },
    heroSection: {
      height: 320,
      position: 'relative',
    },
    heroImage: {
      width: '100%',
      height: '100%',
    },
    placeholderHero: {
      width: '100%',
      height: '100%',
      backgroundColor: isDark ? '#1a1a1a' : '#e8e8e8',
      justifyContent: 'center',
      alignItems: 'center',
    },
    placeholderIcon: {
      fontSize: 80,
    },
    heroGradient: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 200,
      backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.4)',
    },
    heroContent: {
      position: 'absolute',
      bottom: 24,
      left: 20,
      right: 20,
    },
    badge: {
      backgroundColor: '#F7931E',
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      alignSelf: 'flex-start',
      marginBottom: 12,
    },
    badgeText: {
      color: '#fff',
      fontSize: 13,
      fontWeight: '700',
    },
    heroName: {
      fontSize: 32,
      fontWeight: '900',
      color: '#fff',
      marginBottom: 6,
    },
    heroIntro: {
      fontSize: 15,
      color: 'rgba(255,255,255,0.9)',
      fontWeight: '500',
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 20,
    },
    infoGrid: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 16,
    },
    infoCard: {
      flex: 1,
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderRadius: 16,
      padding: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? '#2a2a2a' : '#f0f0f0',
    },
    infoIconWrapper: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: isDark ? '#2a2a2a' : '#f8f8f8',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 10,
    },
    infoIcon: {
      fontSize: 20,
    },
    infoLabel: {
      fontSize: 11,
      color: isDark ? '#888' : '#666',
      fontWeight: '600',
      marginBottom: 4,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    infoValue: {
      fontSize: 13,
      color: isDark ? '#fff' : '#000',
      fontWeight: '700',
      textAlign: 'center',
    },
    locationCard: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderRadius: 16,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: isDark ? '#2a2a2a' : '#f0f0f0',
      alignItems: 'center',
    },
    locationIconWrapper: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 14,
    },
    locationIcon: {
      fontSize: 22,
    },
    locationContent: {
      flex: 1,
    },
    locationLabel: {
      fontSize: 12,
      color: '#F7931E',
      fontWeight: '700',
      marginBottom: 4,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    locationText: {
      fontSize: 15,
      color: isDark ? '#fff' : '#000',
      fontWeight: '600',
      lineHeight: 20,
    },
    section: {
      marginBottom: 28,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
      gap: 10,
    },
    sectionTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: isDark ? '#fff' : '#000',
    },
    countBadge: {
      backgroundColor: '#F7931E',
      width: 28,
      height: 28,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
    },
    countText: {
      color: '#fff',
      fontSize: 13,
      fontWeight: '800',
    },
    projectCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderRadius: 16,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: isDark ? '#2a2a2a' : '#f0f0f0',
    },
    projectHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },
    projectIconWrapper: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: '#FFF5E6',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    projectIcon: {
      fontSize: 20,
    },
    projectInfo: {
      flex: 1,
    },
    projectName: {
      fontSize: 17,
      fontWeight: '800',
      color: isDark ? '#fff' : '#000',
      marginBottom: 3,
    },
    projectCompany: {
      fontSize: 14,
      color: isDark ? '#888' : '#666',
      fontWeight: '500',
    },
    imageScroll: {
      marginHorizontal: -16,
      paddingHorizontal: 16,
    },
    imageWrapper: {
      marginRight: 12,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0',
    },
    projectImage: {
      width: 140,
      height: 140,
      borderRadius: 12,
    },
    workImage: {
      width: 160,
      height: 160,
      borderRadius: 12,
    },
    cnicCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? '#2a2a2a' : '#f0f0f0',
    },
    cnicHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },
    cnicIcon: {
      fontSize: 22,
      marginRight: 10,
    },
    cnicLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: isDark ? '#fff' : '#000',
    },
    cnicImage: {
      width: '100%',
      height: 200,
      borderRadius: 12,
      backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0',
    },
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      paddingHorizontal: 16,
      paddingVertical: 14,
      flexDirection: 'row',
      gap: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#2a2a2a' : '#f0f0f0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 8,
    },
    outlineBtn: {
      flex: 1,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#f8f8f8',
      borderWidth: 1.5,
      borderColor: '#F7931E',
    },
    primaryBtn: {
      flex: 1,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      backgroundColor: '#F7931E',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    fullBtn: {
      flex: 1,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      backgroundColor: '#F7931E',
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    outlineBtnText: {
      color: '#F7931E',
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 0.3,
    },
    primaryBtnText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 0.3,
    },
  });
