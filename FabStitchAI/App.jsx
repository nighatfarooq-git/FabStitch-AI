import React, { useEffect, useState, useContext } from 'react';
import SplashScreen from 'react-native-splash-screen';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeTensorFlow } from './src/utils/tensorflowSetup';
import {
  DarkTheme as darkTheme,
  DefaultTheme as lightTheme,
} from '@react-navigation/native';

// Screens
import SignUp from './components/SignUp';
import OrderDetails from './components/OrderDetails';
import Login from './components/Login';
import { ThemeProvider } from './components/ThemeContext';
import { UserProvider, UserContext } from './components/UserContext';
import EditProfile from './components/EditProfile';
import Settings from './components/Settings';
import ShareProfile from './components/ShareProfile';
import ForgotPassword from './components/ForgotPassword';
import MainTabs from './components/MainTabs';
import TailorPortfolioForm from './components/TailorPortfolioForm';
import TailorPortfolio from './components/TailorPortfolio';
import ChatScreen from './components/ChatScreen';
import StoreCreation from './components/StoreCreation';
import Store from './components/Store';
import ListingProducts from './components/ListingProducts';
import AddProduct from './components/AddProduct';
import ProductDetails from './components/ProductDetails';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import StitchingOrder from './components/StitchingOrder';
import PoseScanner from './components/PoseScanner';
import MeasurementHistoryScreen from './src/components/MeasurementHistoryScreen';
import MeasurementDetailsScreen from './src/components/MeasurementDetailsScreen';
import MeasurementCalibrationScreen from './src/components/MeasurementCalibrationScreen';
import NetworkDebugScreen from './src/components/NetworkDebugScreen';
import SimpleImageMeasurementScreen from './SimpleImageMeasurementScreen';
import ImageMeasurementInput from './src/components/ImageMeasurementInput';
import Toast from 'react-native-toast-message';
import VendorOrderDetails from './components/VendorOrderDetails';
import TrackOrder from './components/TrackOrder';
import CustomerFeedback from './components/CustomerFeedback';
import ViewFeedback from './components/ViewFeedback';
import DesignerPortfolioForm from './components/DesignerPortfolioForm';
import DesignerPortfolio from './components/DesignerPortfolio';
import AllProducts from './components/AllProducts';
const Stack = createNativeStackNavigator();

function AppContent() {
  const { updateUser } = useContext(UserContext);
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('Initializing TensorFlow.js...');
        await initializeTensorFlow();

        const token = await AsyncStorage.getItem('token');
        const userId = await AsyncStorage.getItem('userId');
        const name = await AsyncStorage.getItem('userName');
        const role = await AsyncStorage.getItem('userRole');
        const username = await AsyncStorage.getItem('userUsername');
        const bio = await AsyncStorage.getItem('userBio');
        const profileImage = await AsyncStorage.getItem('userProfileImage');

        if (token && userId) {
          updateUser({ name, role, username, userId, bio, profileImage });
          setInitialRoute('MainTabs');
        } else {
          setInitialRoute('SignUp');
        }
      } catch (e) {
        console.error('Error during app initialization:', e);
        setInitialRoute('Login');
      } finally {
        SplashScreen.hide();
      }
    };

    initializeApp();
  }, []);

  if (!initialRoute) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F7931E" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="SignUp" component={SignUp} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="VendorOrderDetails" component={VendorOrderDetails} />
      <Stack.Screen name="TrackOrder" component={TrackOrder} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      <Stack.Screen name="EditProfile" component={EditProfile} />
      <Stack.Screen name="Settings" component={Settings} />
      <Stack.Screen name="ShareProfile" component={ShareProfile} />
      <Stack.Screen name="TailorPortfolio" component={TailorPortfolio} />
      <Stack.Screen name="ChatScreen" component={ChatScreen} />
      <Stack.Screen name="StoreCreation" component={StoreCreation} />
      <Stack.Screen name="OrderDetails" component={OrderDetails} />
      <Stack.Screen name="Store" component={Store} />
      <Stack.Screen name="ListingProducts" component={ListingProducts} />
      <Stack.Screen name="ProductDetails" component={ProductDetails} />
      <Stack.Screen name="AddProduct" component={AddProduct} />
      <Stack.Screen name="Cart" component={Cart} />
      <Stack.Screen name="Checkout" component={Checkout} />
      <Stack.Screen name="StitchingOrder" component={StitchingOrder} />
      <Stack.Screen name="PoseScanner" component={PoseScanner} />
      <Stack.Screen name="CustomerFeedback" component={CustomerFeedback} />
      <Stack.Screen name="ViewFeedback" component={ViewFeedback} />
      <Stack.Screen name="DesignerPortfolio" component={DesignerPortfolio} />
      <Stack.Screen name="AllProducts" component={AllProducts} />
      <Stack.Screen
        name="DesignerPortfolioForm"
        component={DesignerPortfolioForm}
      />
      <Stack.Screen
        name="ImageMeasurement"
        component={ImageMeasurementInput}
        options={{
          title: 'Body Measurements',
          headerShown: true,
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen
        name="MeasurementHistory"
        component={MeasurementHistoryScreen}
        options={{
          title: 'Measurement History',
          headerShown: true,
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen
        name="MeasurementDetails"
        component={MeasurementDetailsScreen}
        options={{
          title: 'Measurement Details',
          headerShown: true,
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen
        name="MeasurementCalibration"
        component={MeasurementCalibrationScreen}
        options={{
          title: 'Calibrate Measurements',
          headerShown: true,
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen
        name="NetworkDebug"
        component={NetworkDebugScreen}
        options={{
          title: 'Network Debug',
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="TailorPortfolioForm"
        component={TailorPortfolioForm}
      />
      <Stack.Screen name="MainTabs" component={MainTabs} />
    </Stack.Navigator>
  );
}

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  const linking = {
    prefixes: ['fabstitchai://'],
    config: {
      screens: {
        Login: 'login',
        SignUp: 'signup',
        ProfileScreen: 'profile/:username',
      },
    },
  };

  return (
    <View style={styles.container}>
      <NavigationContainer
        linking={linking}
        theme={isDarkMode ? darkTheme : lightTheme}
      >
        <ThemeProvider>
          <UserProvider>
            <AppContent />
          </UserProvider>
        </ThemeProvider>
      </NavigationContainer>
      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default App;
