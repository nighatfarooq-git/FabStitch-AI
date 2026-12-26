// screens/ChatScreen.jsx
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
import LinearGradient from 'react-native-linear-gradient';

export default function ChatScreen({ route, navigation }) {
  const { partnerName, partnerId } = route.params;

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [userId, setUserId] = useState(null);
  const [partnerImage, setPartnerImage] = useState(null);

  const socketRef = useRef(null);
  const flatListRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem('userId').then(id => setUserId(id));
    AsyncStorage.getItem(`profileImage_${partnerId}`).then(img => {
      if (img) setPartnerImage(img);
    });

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [partnerId]);

  useEffect(() => {
    if (!userId) return;

    const startConversation = async () => {
      try {
        const token = await AsyncStorage.getItem('token');

        const res = await fetch(`${API_URL}/api/conversations/start`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ partnerId }),
        });

        const data = await res.json();
        const convId = data.conversation.conversationId;
        setConversationId(convId);

        const msgRes = await fetch(`${API_URL}/api/messages/${convId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const msgData = await msgRes.json();
        setMessages(msgData.messages || []);
      } catch (err) {
        console.error('❌ Error starting conversation:', err);
      }
    };

    startConversation();
  }, [userId]);

  useEffect(() => {
    if (!userId || !conversationId) return;

    socketRef.current = io(API_URL);

    socketRef.current.on('connect', () => {
      socketRef.current.emit('setup', userId);
      socketRef.current.emit('join_conversation', { conversationId });
    });

    socketRef.current.on('receive_message', msg => {
      if (msg.senderId !== userId) {
        setMessages(prev => [...prev, msg]);
      }
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [userId, conversationId]);

  const sendMessage = async () => {
    if (!text.trim() || !conversationId || !userId) return;

    const messageText = text.trim();
    setText('');

    const tempMessage = {
      _id: Date.now().toString(),
      conversationId,
      senderId: userId,
      text: messageText,
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => [...prev, tempMessage]);

    socketRef.current.emit('send_message', {
      conversationId,
      text: messageText,
      partnerId,
    });

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const formatTime = timestamp => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderMessage = ({ item, index }) => {
    const isMe = item.senderId === userId;
    const showTime =
      index === messages.length - 1 ||
      (messages[index + 1] && messages[index + 1].senderId !== item.senderId);

    return (
      <Animated.View style={{ opacity: fadeAnim }}>
        <View
          style={[
            styles.messageWrapper,
            isMe ? styles.myMessageWrapper : styles.theirMessageWrapper,
          ]}
        >
          {!isMe && (
            <View style={styles.avatarContainer}>
              {partnerImage ? (
                <Image
                  source={{ uri: partnerImage }}
                  style={styles.bubbleAvatar}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarFallbackText}>
                    {partnerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.messageBubbleContainer}>
            {isMe ? (
              <LinearGradient
                colors={['#F7931E', '#FF6B35']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.messageBubble, styles.myMessage]}
              >
                <Text style={styles.myMessageText}>{item.text}</Text>
              </LinearGradient>
            ) : (
              <View style={[styles.messageBubble, styles.theirMessage]}>
                <Text style={styles.theirMessageText}>{item.text}</Text>
              </View>
            )}

            {showTime && (
              <Text style={[styles.timeText, isMe && styles.myTimeText]}>
                {formatTime(item.createdAt)}
              </Text>
            )}
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header with gradient */}
      <LinearGradient colors={['#FFFFFF', '#FFF9F5']} style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerContent}>
          {partnerImage ? (
            <Image source={{ uri: partnerImage }} style={styles.headerAvatar} />
          ) : (
            <LinearGradient
              colors={['#F7931E', '#FF6B35']}
              style={styles.headerAvatarFallback}
            >
              <Text style={styles.headerFallbackText}>
                {partnerName.charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerText}>{partnerName}</Text>
            <Text style={styles.headerSubtext}>Active now</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Messages with gradient background */}
      <LinearGradient
        colors={['#F8F9FA', '#FFFFFF']}
        style={styles.messagesContainer}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item._id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          showsVerticalScrollIndicator={false}
        />
      </LinearGradient>

      {/* Input with modern design */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            multiline
            maxLength={1000}
          />

          <TouchableOpacity
            style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!text.trim()}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={
                text.trim() ? ['#F7931E', '#FF6B35'] : ['#E0E0E0', '#CCCCCC']
              }
              style={styles.sendBtnGradient}
            >
              <Text style={styles.sendBtnText}>➤</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  backIcon: {
    fontSize: 28,
    color: '#1A1A1A',
    fontWeight: 'bold',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#F7931E',
  },
  headerAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerFallbackText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  headerSubtext: {
    fontSize: 12,
    color: '#F7931E',
    marginTop: 2,
    fontWeight: '500',
  },

  // Messages
  messagesContainer: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 4,
    maxWidth: '85%',
  },
  myMessageWrapper: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  theirMessageWrapper: {
    alignSelf: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
    marginBottom: 4,
  },
  bubbleAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F7931E',
  },
  avatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallbackText: {
    color: '#666',
    fontWeight: 'bold',
    fontSize: 14,
  },
  messageBubbleContainer: {
    flex: 1,
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  myMessage: {
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  myMessageText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  theirMessageText: {
    color: '#1A1A1A',
    fontSize: 15,
    lineHeight: 20,
  },
  timeText: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
    marginLeft: 12,
  },
  myTimeText: {
    textAlign: 'right',
    marginLeft: 0,
    marginRight: 12,
  },

  // Input
  inputContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A1A',
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendBtn: {
    marginLeft: 8,
  },
  sendBtnGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sendBtnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 2,
  },
});
