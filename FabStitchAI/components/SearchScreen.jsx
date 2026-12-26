import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ tailors: [], products: [] });
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);

  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    try {
      const searches = await AsyncStorage.getItem('recentSearches');
      if (searches) {
        setRecentSearches(JSON.parse(searches));
      }
    } catch (err) {
      console.log('Error loading recent searches:', err);
    }
  };

  const saveRecentSearch = async searchTerm => {
    try {
      const updated = [
        searchTerm,
        ...recentSearches.filter(s => s !== searchTerm),
      ].slice(0, 5);
      setRecentSearches(updated);
      await AsyncStorage.setItem('recentSearches', JSON.stringify(updated));
    } catch (err) {
      console.log('Error saving search:', err);
    }
  };

  const clearRecentSearches = async () => {
    try {
      setRecentSearches([]);
      await AsyncStorage.removeItem('recentSearches');
    } catch (err) {
      console.log('Error clearing searches:', err);
    }
  };

  const fetchSuggestions = async text => {
    if (!text.trim() || text.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const res = await axios.get(`${API_URL}/api/search/suggestions`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { q: text },
      });

      if (res.data.success) {
        setSuggestions(res.data.suggestions);
        setShowSuggestions(true);
      }
    } catch (err) {
      console.log('Suggestions error:', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query) {
        fetchSuggestions(query);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const search = async (searchTerm = query) => {
    if (!searchTerm.trim()) return;

    try {
      setLoading(true);
      setShowSuggestions(false);

      const token = await AsyncStorage.getItem('token');
      const storedRole = await AsyncStorage.getItem('userRole');
      const storedUserId = await AsyncStorage.getItem('userId');

      if (!token) {
        Alert.alert('Error', 'You are not logged in');
        return;
      }

      const res = await axios.get(`${API_URL}/api/search`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { q: searchTerm, userId: storedUserId },
      });

      if (res.data.success) {
        console.log('Search results:', {
          tailors: res.data.tailors.length,
          products: res.data.products.length,
          sampleTailor: res.data.tailors[0],
        });
        setResults({
          tailors: res.data.tailors,
          products: res.data.products,
        });
        saveRecentSearch(searchTerm);
      }
    } catch (err) {
      console.log('Search error:', err.response?.data || err.message);
      Alert.alert('Error', 'Failed to search');
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionPress = suggestion => {
    setQuery(suggestion);
    setShowSuggestions(false);
    search(suggestion);
  };

  const handleProductPress = product => {
    navigation.navigate('ProductDetails', { product });
  };

  const handleTailorPress = tailor => {
    console.log('tailor', tailor);
    navigation.navigate('TailorPortfolio', { tailor });
  };

  const renderSuggestionItem = ({ item }) => (
    <TouchableOpacity
      style={styles.suggestionItem}
      onPress={() => handleSuggestionPress(item)}
    >
      <Text style={styles.suggestionIcon}>🔍</Text>
      <Text style={styles.suggestionText}>{item}</Text>
    </TouchableOpacity>
  );

  const renderRecentSearch = ({ item }) => (
    <TouchableOpacity
      style={styles.recentItem}
      onPress={() => {
        setQuery(item);
        search(item);
      }}
    >
      <Text style={styles.recentIcon}>🕐</Text>
      <Text style={styles.recentText}>{item}</Text>
    </TouchableOpacity>
  );

  const renderProductCard = product => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleProductPress(product)}
    >
      <View style={styles.cardImageContainer}>
        {product.images && product.images.length > 0 ? (
          <Image
            source={{
              uri: product.images[0].startsWith('http')
                ? product.images[0]
                : `${API_URL}/product_uploads/${product.images[0]}`,
            }}
            style={styles.cardImage}
          />
        ) : (
          <View style={styles.placeholderImage}>
            <Text style={styles.placeholderText}>👕</Text>
          </View>
        )}
      </View>
      <View style={styles.cardContent}>
        <View style={styles.cardBadge}>
          <Text style={styles.cardBadgeText}>PRODUCT</Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {product.description}
        </Text>
        <Text style={styles.cardPrice}>
          PKR{' '}
          {product.stitched === 'stitched'
            ? product.stitchedData?.price?.toLocaleString()
            : product.unstitchedData?.pricePerMeter?.toLocaleString()}
        </Text>
        <Text style={styles.cardSubtitle}>{product.color}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderTailorCard = tailor => {
    if (!tailor) {
      console.warn('Tailor data is undefined');
      return null;
    }

    const imageUri = (() => {
      let img = tailor.portfolioImage;
      if (
        !img &&
        Array.isArray(tailor.portfolioImages) &&
        tailor.portfolioImages.length > 0
      ) {
        img = tailor.portfolioImages[0];
      }
      if (!img) return null;

      return img.startsWith('http')
        ? img
        : `${API_URL.replace(/\/$/, '')}/portfolio_uploads/${img}`;
    })();

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleTailorPress(tailor)}
      >
        <View style={styles.cardImageContainer}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.cardImage}
              resizeMode="cover"
              onError={e =>
                console.log(
                  'Image load error for:',
                  imageUri,
                  e.nativeEvent.error,
                )
              }
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderText}>👔</Text>
            </View>
          )}
        </View>

        <View style={styles.cardContent}>
          <View style={[styles.cardBadge, styles.tailorBadge]}>
            <Text style={styles.cardBadgeText}>TAILOR</Text>
          </View>

          <Text style={styles.cardTitle} numberOfLines={2}>
            {tailor.username || 'Unknown Tailor'}
          </Text>

          {tailor.experience != null && (
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingText}>
                📅 {tailor.experience}{' '}
                {tailor.experience === 1 ? 'year' : 'years'} exp
              </Text>
            </View>
          )}

          <Text style={styles.cardSubtitle} numberOfLines={1}>
            📍 {tailor.address || 'No address'}
          </Text>

          {tailor.deliveryDays != null && (
            <Text style={styles.cardSubtitle}>
              🚚 {tailor.deliveryDays} days delivery
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderResultItem = ({ item, index }) => {
    console.log('Rendering item:', {
      index,
      hasUsername: !!item.username,
      hasDescription: !!item.description,
      keys: Object.keys(item),
    });

    if (item.username || item.userId) {
      return renderTailorCard(item);
    } else if (item.description || item.color) {
      return renderProductCard(item);
    } else {
      console.log('Unknown item type:', item);
      return null;
    }
  };

  const allResults = [...results.tailors, ...results.products];

  console.log('Total results to display:', {
    tailors: results.tailors.length,
    products: results.products.length,
    combined: allResults.length,
  });

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search tailors or products..."
            placeholderTextColor="#999"
            style={styles.input}
            onSubmitEditing={() => search()}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setResults({ tailors: [], products: [] });
                setShowSuggestions(false);
              }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={() => search()} style={styles.searchBtn}>
          <Text style={styles.searchBtnText}>Search</Text>
        </TouchableOpacity>
      </View>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <FlatList
            data={suggestions}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderSuggestionItem}
            style={styles.suggestionsList}
          />
        </View>
      )}

      {/* Recent Searches */}
      {!loading &&
        query === '' &&
        allResults.length === 0 &&
        recentSearches.length > 0 && (
          <View style={styles.recentContainer}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentTitle}>Recent Searches</Text>
              <TouchableOpacity onPress={clearRecentSearches}>
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={recentSearches}
              keyExtractor={(item, index) => index.toString()}
              renderItem={renderRecentSearch}
              scrollEnabled={false}
            />
          </View>
        )}

      {/* Loading */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F7931E" />
          <Text style={styles.loadingText}>Searching...</Text>
        </View>
      )}

      {/* Results */}
      {!loading && allResults.length > 0 && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsCount}>
            {allResults.length} result{allResults.length !== 1 ? 's' : ''} found
          </Text>
          <FlatList
            data={allResults}
            keyExtractor={(item, index) => item._id + index}
            renderItem={renderResultItem}
            contentContainerStyle={styles.resultsList}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* Empty State */}
      {!loading &&
        query !== '' &&
        allResults.length === 0 &&
        !showSuggestions && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No results found</Text>
            <Text style={styles.emptySubtitle}>
              Try searching with different keywords
            </Text>
          </View>
        )}
    </View>
  );
};

export default SearchScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1A1A1A',
  },
  clearBtn: {
    padding: 4,
  },
  clearText: {
    fontSize: 18,
    color: '#999',
  },
  searchBtn: {
    backgroundColor: '#F7931E',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
  },
  searchBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  suggestionsContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    maxHeight: 200,
  },
  suggestionsList: {
    padding: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  suggestionIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  suggestionText: {
    fontSize: 14,
    color: '#1A1A1A',
  },
  recentContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  recentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  clearAllText: {
    fontSize: 13,
    color: '#F7931E',
    fontWeight: '600',
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  recentIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  recentText: {
    fontSize: 14,
    color: '#5E5E5E',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#8E8E93',
  },
  resultsContainer: {
    flex: 1,
  },
  resultsCount: {
    padding: 16,
    fontSize: 14,
    color: '#5E5E5E',
    fontWeight: '600',
  },
  resultsList: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardImageContainer: {
    width: '100%',
    height: 180,
    backgroundColor: '#F5F5F5',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  placeholderText: {
    fontSize: 48,
  },
  cardContent: {
    padding: 12,
  },
  cardBadge: {
    backgroundColor: '#F7931E',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  tailorBadge: {
    backgroundColor: '#34C759',
  },
  cardBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F7931E',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
});
