import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  useColorScheme,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

export default function ViewFeedback({ route }) {
  const { tailorId } = route.params;
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const styles = getStyles(isDark);

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/reviews/${tailorId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setReviews(data.reviews);
        setStats(data.stats);
      } else {
        console.error('Failed to fetch reviews:', data.message);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReviews();
  };

  const renderStars = rating => {
    return (
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map(star => (
          <Text key={star} style={styles.starSmall}>
            {star <= rating ? '⭐' : '☆'}
          </Text>
        ))}
      </View>
    );
  };

  const formatDate = dateString => {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#F7931E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#F7931E"
          />
        }
      >
        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statsHeader}>
            <View style={styles.averageSection}>
              <Text style={styles.averageRating}>
                {stats.averageRating.toFixed(1)}
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Text key={star} style={styles.star}>
                    {star <= Math.round(stats.averageRating) ? '⭐' : '☆'}
                  </Text>
                ))}
              </View>
              <Text style={styles.totalReviews}>
                {stats.totalReviews}{' '}
                {stats.totalReviews === 1 ? 'Review' : 'Reviews'}
              </Text>
            </View>

            <View style={styles.breakdownSection}>
              {[5, 4, 3, 2, 1].map(rating => {
                const count = stats.ratingBreakdown[rating] || 0;
                const percentage =
                  stats.totalReviews > 0
                    ? (count / stats.totalReviews) * 100
                    : 0;
                return (
                  <View key={rating} style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>{rating}★</Text>
                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBar,
                          { width: `${percentage}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.breakdownCount}>{count}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Reviews List */}
        <View style={styles.reviewsSection}>
          <Text style={styles.sectionTitle}>Customer Reviews</Text>

          {reviews.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyText}>No reviews yet</Text>
              <Text style={styles.emptySubtext}>
                Reviews from customers will appear here
              </Text>
            </View>
          ) : (
            reviews.map(review => (
              <View key={review._id} style={styles.reviewCard}>
                {/* Customer Info */}
                <View style={styles.reviewHeader}>
                  <View style={styles.customerAvatar}>
                    <Text style={styles.avatarText}>
                      {review.customerName?.charAt(0)?.toUpperCase() || '👤'}
                    </Text>
                  </View>
                  <View style={styles.reviewHeaderInfo}>
                    <Text style={styles.customerName}>
                      {review.customerName || 'Anonymous'}
                    </Text>
                    <Text style={styles.reviewDate}>
                      {formatDate(review.createdAt)}
                    </Text>
                  </View>
                  {renderStars(review.rating)}
                </View>

                {/* Review Text */}
                <Text style={styles.reviewText}>{review.review}</Text>

                {/* Review Images */}
                {review.images && review.images.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.reviewImagesContainer}
                  >
                    {review.images.map((img, idx) => (
                      <Image
                        key={idx}
                        source={{
                          uri: img.startsWith('http')
                            ? img
                            : `${API_URL.replace(
                                /\/$/,
                                '',
                              )}/review_uploads/${img}`,
                        }}
                        style={styles.reviewImage}
                      />
                    ))}
                  </ScrollView>
                )}
              </View>
            ))
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const getStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#F8F9FA',
    },
    centerContent: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    statsCard: {
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      margin: 16,
      borderRadius: 16,
      padding: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 3,
    },
    statsHeader: {
      flexDirection: 'row',
      gap: 20,
    },
    averageSection: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingRight: 20,
      borderRightWidth: 1,
      borderRightColor: isDark ? '#2C2C2E' : '#E5E5EA',
    },
    averageRating: {
      fontSize: 48,
      fontWeight: '800',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 8,
    },
    starsRow: {
      flexDirection: 'row',
      marginBottom: 8,
    },
    star: {
      fontSize: 20,
    },
    starSmall: {
      fontSize: 14,
    },
    totalReviews: {
      fontSize: 14,
      color: isDark ? '#8E8E93' : '#8E8E93',
      fontWeight: '600',
    },
    breakdownSection: {
      flex: 1,
      justifyContent: 'center',
      gap: 8,
    },
    breakdownRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    breakdownLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: isDark ? '#B0B0B0' : '#5E5E5E',
      width: 30,
    },
    progressBarBg: {
      flex: 1,
      height: 8,
      backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA',
      borderRadius: 4,
      overflow: 'hidden',
    },
    progressBar: {
      height: '100%',
      backgroundColor: '#F7931E',
      borderRadius: 4,
    },
    breakdownCount: {
      fontSize: 13,
      fontWeight: '600',
      color: isDark ? '#B0B0B0' : '#5E5E5E',
      width: 30,
      textAlign: 'right',
    },
    reviewsSection: {
      paddingHorizontal: 16,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 16,
    },
    reviewCard: {
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    reviewHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    customerAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: '#F7931E',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    avatarText: {
      color: '#fff',
      fontSize: 18,
      fontWeight: '700',
    },
    reviewHeaderInfo: {
      flex: 1,
    },
    customerName: {
      fontSize: 16,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 2,
    },
    reviewDate: {
      fontSize: 12,
      color: isDark ? '#8E8E93' : '#8E8E93',
    },
    reviewText: {
      fontSize: 15,
      lineHeight: 22,
      color: isDark ? '#B0B0B0' : '#5E5E5E',
      marginBottom: 12,
    },
    reviewImagesContainer: {
      marginTop: 8,
    },
    reviewImage: {
      width: 100,
      height: 100,
      borderRadius: 8,
      marginRight: 8,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 48,
      backgroundColor: isDark ? '#1E1E1E' : '#fff',
      borderRadius: 16,
    },
    emptyIcon: {
      fontSize: 64,
      marginBottom: 16,
      opacity: 0.5,
    },
    emptyText: {
      fontSize: 18,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1A1A1A',
      marginBottom: 8,
    },
    emptySubtext: {
      fontSize: 14,
      color: isDark ? '#8E8E93' : '#8E8E93',
      textAlign: 'center',
    },
  });
