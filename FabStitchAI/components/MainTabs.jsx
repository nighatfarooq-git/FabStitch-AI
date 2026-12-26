import React, { useEffect, useState, useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';

import SearchScreen from './SearchScreen';
import InboxScreen from './InboxScreen';
import ProfileScreen from './ProfileScreen';

import CustomerHome from './CustomerHome';
import TailorDashboard from './TailorDashboard';
import FabricVendorDashboard from './FabricVendorDashboard';
import TextileDesignerDashboard from './TextileDesignerDashboard';

import { ThemeContext } from './ThemeContext';

const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const { darkMode } = useContext(ThemeContext);

  const theme = {
    light: {
      tabBarBackground: '#ffffff',
      tabBarActiveTint: '#000000',
      tabBarInactiveTint: '#8e8e93',
      tabBarBorder: '#e5e5ea',
    },
    dark: {
      tabBarBackground: '#1c1c1e',
      tabBarActiveTint: '#ffffff',
      tabBarInactiveTint: '#8e8e93',
      tabBarBorder: '#38383a',
    },
  };

  const currentTheme = darkMode ? theme.dark : theme.light;

  useEffect(() => {
    const getRole = async () => {
      try {
        const storedRole = await AsyncStorage.getItem('userRole');
        setRole(storedRole);
      } catch (error) {
        console.log('Error fetching role:', error);
      } finally {
        setLoading(false);
      }
    };

    getRole();
  }, []);

  if (loading) {
    return null;
  }

  const getHomeComponent = () => {
    switch (role) {
      case 'customer':
        return CustomerHome;
      case 'tailor':
        return TailorDashboard;
      case 'fabric_vendor':
        return FabricVendorDashboard;
      case 'textile designer':
        return TextileDesignerDashboard;
      default:
        return CustomerHome;
    }
  };

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: currentTheme.tabBarActiveTint,
        tabBarInactiveTintColor: currentTheme.tabBarInactiveTint,
        tabBarIcon: ({ color, focused }) => {
          let iconName;
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Search') {
            iconName = focused ? 'search' : 'search-outline';
          } else if (route.name === 'Inbox') {
            iconName = focused ? 'chatbubble' : 'chatbubble-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Icon name={iconName} size={24} color={color} />;
        },
        tabBarStyle: {
          height: 60,
          paddingBottom: 5,
          paddingTop: 5,
          backgroundColor: currentTheme.tabBarBackground,
          borderTopColor: currentTheme.tabBarBorder,
          borderTopWidth: 1,
        },
      })}
    >
      <Tab.Screen name="Home" component={getHomeComponent()} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Inbox" component={InboxScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default MainTabs;
