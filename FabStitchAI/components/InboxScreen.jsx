// screens/InboxScreen.jsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import io from 'socket.io-client';

export default function InboxScreen() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userRole, setUserRole] = useState(null); // State for Role
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const uid = await AsyncStorage.getItem('userId');
        const role = await AsyncStorage.getItem('userRole');

        if (uid) {
          setCurrentUserId(String(uid));
          setUserRole(role);

          const newSocket = io(API_URL);

          newSocket.on('connect', () => {
            console.log('Socket connected');
            newSocket.emit('setup', String(uid));
          });

          newSocket.on('conversation_updated', () => {
            console.log('Conversation updated event received');
            fetchConversations();
          });

          setSocket(newSocket);

          return () => {
            newSocket.disconnect();
          };
        }
      } catch (error) {
        console.log('Error initializing inbox:', error);
      }
    };

    init();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (currentUserId) {
        console.log('Fetching conversations for user:', currentUserId);
        fetchConversations();
      }
    }, [currentUserId]),
  );

  const fetchConversations = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      console.log('Conversations response:', JSON.stringify(data, null, 2));

      if (data.status === 'ok') {
        setConversations(data.conversations);
      }
      setLoading(false);
    } catch (err) {
      console.log('Error fetching conversations:', err);
      setLoading(false);
    }
  };

  const formatTime = timestamp => {
    if (!timestamp) return '';
    const msgDate = new Date(timestamp);
    const now = new Date();
    const diff = now - msgDate;
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return 'Now';
    if (mins < 60) return mins + 'm';
    if (hrs < 24) return hrs + 'h';
    if (days < 7) return days + 'd';

    return msgDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderItem = ({ item }) => {
    const unreadCount = item.unreadCount || 0;
    const myUnreadKey = `u_${currentUserId}`;
    const unreadFromObj = item.unread?.[myUnreadKey] || 0;

    const finalUnreadCount = unreadCount || unreadFromObj;
    const hasUnread = finalUnreadCount > 0;

    return (
      <TouchableOpacity
        onPress={() =>
          navigation.navigate('ChatScreen', {
            conversationId: item.conversationId,
            partnerId: item.partner.userId,
            partnerName: item.partner.username,
          })
        }
        activeOpacity={0.7}
        style={styles.convoWrapper}
      >
        <View style={[styles.convoItem, hasUnread && styles.convoItemUnread]}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#F7931E', '#FF6B35']}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>
                {item.partner.username?.charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>

            {hasUnread && <View style={styles.onlineIndicator} />}
          </View>

          <View style={styles.textContainer}>
            <Text style={[styles.username, hasUnread && styles.usernameUnread]}>
              {item.partner.username}
            </Text>

            <Text
              numberOfLines={1}
              style={[
                styles.lastMessage,
                hasUnread && styles.lastMessageUnread,
              ]}
            >
              {item.lastMessage || 'Start a conversation'}
            </Text>
          </View>

          <View style={styles.rightContainer}>
            <Text style={[styles.time, hasUnread && styles.timeUnread]}>
              {formatTime(item.lastMessageTime)}
            </Text>

            {hasUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {finalUnreadCount > 99 ? '99+' : finalUnreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading || !currentUserId) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#F7931E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#FFFFFF', '#FFF9F5']}
        style={styles.headerContainer}
      >
        <Text style={styles.header}>Messages</Text>
        <Text style={styles.subHeader}>
          {conversations.length}{' '}
          {conversations.length === 1 ? 'conversation' : 'conversations'}
        </Text>
      </LinearGradient>

      {/* If NO conversations */}
      {conversations.length === 0 ? (
        userRole !== 'customer' ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Customer will reach you here, no chats yet
            </Text>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>You have no conversations yet</Text>
          </View>
        )
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.conversationId}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Start Conversation Button - Only shows if user is a customer */}
      {userRole === 'customer' && (
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Home')}
        >
          <LinearGradient
            colors={['#F7931E', '#FF6B35']}
            style={styles.fabGradient}
          >
            <Text style={styles.fabText}>+ Start Conversation</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  header: { fontSize: 28, fontWeight: 'bold', color: '#1A1A1A' },
  subHeader: { fontSize: 14, color: '#666', fontWeight: '500' },

  // Added paddingBottom so the list content doesn't get hidden behind the FAB
  listContent: { paddingVertical: 12, paddingBottom: 100 },

  convoWrapper: { paddingHorizontal: 16, marginBottom: 8 },

  convoItem: {
    flexDirection: 'row',
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 2,
  },
  convoItemUnread: {
    backgroundColor: '#FFF6EB',
    borderLeftColor: '#F7931E',
    borderLeftWidth: 3,
  },

  avatarContainer: { marginRight: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#25D366',
    borderColor: '#fff',
    borderWidth: 2,
  },

  textContainer: { flex: 1 },
  username: { fontSize: 16, fontWeight: '600', color: '#2C3E50' },
  usernameUnread: { color: '#1A1A1A', fontWeight: '700' },

  lastMessage: { fontSize: 14, color: '#7F8C8D', marginTop: 4 },
  lastMessageUnread: { color: '#34495E', fontWeight: '600' },

  rightContainer: { alignItems: 'flex-end', justifyContent: 'space-between' },
  time: { fontSize: 12, color: '#95A5A6', marginBottom: 6 },
  timeUnread: { color: '#F7931E', fontWeight: '600' },

  unreadBadge: {
    backgroundColor: '#F7931E',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: '#fff', fontWeight: '700', fontSize: 11 },

  // Floating Action Button Styles
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    borderRadius: 30,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabGradient: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyText: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    fontWeight: '500',
  },
});
