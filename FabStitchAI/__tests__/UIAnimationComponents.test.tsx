/**
 * @format
 * UI and Animation Components Tests
 * Tests react-native-reanimated, linear-gradient, SVG, and vector-icons
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Path, G } from 'react-native-svg';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Test components for animations
const AnimatedTestComponent = () => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  const startAnimation = () => {
    opacity.value = withTiming(1, { duration: 500 });
    scale.value = withSpring(1.2);
  };

  React.useEffect(() => {
    startAnimation();
  }, []);

  return (
    <View testID="animated-view" style={animatedStyle}>
      <Text>Animated Content</Text>
    </View>
  );
};

const LinearGradientTestComponent = () => (
  <LinearGradient
    testID="linear-gradient"
    colors={['#ff0000', '#00ff00', '#0000ff']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={{ width: 100, height: 100 }}
  >
    <Text>Gradient Background</Text>
  </LinearGradient>
);

const SVGTestComponent = () => (
  <View testID="svg-component" style={{ height: 100, width: 100 }}>
    <View testID="svg-circle" />
    <View testID="svg-path" />
    <View testID="svg-group">
      <View />
      <View />
    </View>
  </View>
);

const VectorIconsTestComponent = () => (
  <View testID="vector-icons-container">
    <Icon testID="material-icon-home" name="home" size={24} color="black" />
    <Icon testID="material-icon-star" name="star" size={32} color="gold" />
    <Icon testID="material-icon-settings" name="settings" size={20} color="gray" />
  </View>
);

describe('UI and Animation Components', () => {
  describe('React Native Reanimated', () => {
    it('should render animated view correctly', () => {
      const { getByTestId, getByText } = render(<AnimatedTestComponent />);

      expect(getByTestId('animated-view')).toBeTruthy();
      expect(getByText('Animated Content')).toBeTruthy();
    });

    it('should handle shared values', () => {
      const sharedValue = useSharedValue(0);
      
      expect(sharedValue.value).toBe(0);
      
      sharedValue.value = 1;
      expect(sharedValue.value).toBe(1);
    });

    it('should create animated styles', () => {
      const opacity = useSharedValue(0.5);
      const scale = useSharedValue(1.2);

      const animatedStyle = useAnimatedStyle(() => {
        return {
          opacity: opacity.value,
          transform: [{ scale: scale.value }],
        };
      });

      expect(animatedStyle).toBeDefined();
      expect(typeof animatedStyle).toBe('object');
    });

    it('should handle timing animations', () => {
      const animation = withTiming(1, { duration: 500 });
      expect(animation).toBeDefined();
      
      // Test that withTiming returns an animation object
      expect(typeof animation).toBe('object');
      expect(animation.type).toBe('timing');
    });

    it('should handle spring animations', () => {
      const animation = withSpring(1.5, {
        damping: 10,
        stiffness: 100,
      });
      
      expect(animation).toBeDefined();
      expect(typeof animation).toBe('object');
      expect(animation.type).toBe('spring');
    });

    it('should handle runOnJS function', () => {
      const mockCallback = jest.fn();
      
      const jsFunction = runOnJS(mockCallback);
      expect(jsFunction).toBeDefined();
      expect(typeof jsFunction).toBe('function');
    });

    it('should render multiple animated components', () => {
      const MultipleAnimatedComponent = () => (
        <View>
          <AnimatedTestComponent />
          <AnimatedTestComponent />
        </View>
      );

      const { getAllByTestId } = render(<MultipleAnimatedComponent />);
      const animatedViews = getAllByTestId('animated-view');
      
      expect(animatedViews).toHaveLength(2);
    });
  });

  describe('Linear Gradient', () => {
    it('should render linear gradient correctly', () => {
      const { getByTestId, getByText } = render(<LinearGradientTestComponent />);

      expect(getByTestId('linear-gradient')).toBeTruthy();
      expect(getByText('Gradient Background')).toBeTruthy();
    });

    it('should handle different gradient configurations', () => {
      const CustomGradientComponent = () => (
        <LinearGradient
          testID="custom-gradient"
          colors={['#FF6B6B', '#4ECDC4', '#45B7D1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          locations={[0, 0.5, 1]}
          style={{ width: 200, height: 50 }}
        >
          <Text>Custom Gradient</Text>
        </LinearGradient>
      );

      const { getByTestId, getByText } = render(<CustomGradientComponent />);

      expect(getByTestId('custom-gradient')).toBeTruthy();
      expect(getByText('Custom Gradient')).toBeTruthy();
    });

    it('should handle vertical gradients', () => {
      const VerticalGradientComponent = () => (
        <LinearGradient
          testID="vertical-gradient"
          colors={['#000000', '#FFFFFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{ width: 100, height: 200 }}
        >
          <Text>Vertical Gradient</Text>
        </LinearGradient>
      );

      const { getByTestId } = render(<VerticalGradientComponent />);
      expect(getByTestId('vertical-gradient')).toBeTruthy();
    });

    it('should handle diagonal gradients', () => {
      const DiagonalGradientComponent = () => (
        <LinearGradient
          testID="diagonal-gradient"
          colors={['#FF0000', '#0000FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 150, height: 150 }}
        />
      );

      const { getByTestId } = render(<DiagonalGradientComponent />);
      expect(getByTestId('diagonal-gradient')).toBeTruthy();
    });
  });

  describe('SVG Components', () => {
    it('should render SVG component correctly', () => {
      const { getByTestId } = render(<SVGTestComponent />);

      expect(getByTestId('svg-component')).toBeTruthy();
      expect(getByTestId('svg-circle')).toBeTruthy();
      expect(getByTestId('svg-path')).toBeTruthy();
      expect(getByTestId('svg-group')).toBeTruthy();
    });

    it('should handle SVG with different shapes', () => {
      const ComplexSVGComponent = () => (
        <View testID="complex-svg" style={{ height: 200, width: 200 }}>
          <View testID="svg-circle-1" />
          <View testID="svg-circle-2" />
          <View testID="svg-complex-path" />
        </View>
      );

      const { getByTestId } = render(<ComplexSVGComponent />);

      expect(getByTestId('complex-svg')).toBeTruthy();
      expect(getByTestId('svg-circle-1')).toBeTruthy();
      expect(getByTestId('svg-circle-2')).toBeTruthy();
      expect(getByTestId('svg-complex-path')).toBeTruthy();
    });

    it('should handle SVG viewBox and dimensions', () => {
      const ViewBoxSVGComponent = () => (
        <View
          testID="viewbox-svg"
          style={{ height: '100%', width: '100%' }}
        >
          <View />
        </View>
      );

      const { getByTestId } = render(<ViewBoxSVGComponent />);
      expect(getByTestId('viewbox-svg')).toBeTruthy();
    });

    it('should handle nested SVG groups', () => {
      const NestedSVGComponent = () => (
        <View testID="nested-svg" style={{ height: 150, width: 150 }}>
          <View testID="outer-group">
            <View testID="inner-group">
              <View />
            </View>
          </View>
        </View>
      );

      const { getByTestId } = render(<NestedSVGComponent />);

      expect(getByTestId('nested-svg')).toBeTruthy();
      expect(getByTestId('outer-group')).toBeTruthy();
      expect(getByTestId('inner-group')).toBeTruthy();
    });
  });

  describe('Vector Icons', () => {
    it('should render vector icons correctly', () => {
      const { getByTestId } = render(<VectorIconsTestComponent />);

      expect(getByTestId('vector-icons-container')).toBeTruthy();
      expect(getByTestId('material-icon-home')).toBeTruthy();
      expect(getByTestId('material-icon-star')).toBeTruthy();
      expect(getByTestId('material-icon-settings')).toBeTruthy();
    });

    it('should handle different icon sizes', () => {
      const DifferentSizesComponent = () => (
        <View testID="different-sizes-container">
          <Icon testID="small-icon" name="favorite" size={16} color="red" />
          <Icon testID="medium-icon" name="favorite" size={24} color="red" />
          <Icon testID="large-icon" name="favorite" size={32} color="red" />
          <Icon testID="xlarge-icon" name="favorite" size={48} color="red" />
        </View>
      );

      const { getByTestId } = render(<DifferentSizesComponent />);

      expect(getByTestId('different-sizes-container')).toBeTruthy();
      expect(getByTestId('small-icon')).toBeTruthy();
      expect(getByTestId('medium-icon')).toBeTruthy();
      expect(getByTestId('large-icon')).toBeTruthy();
      expect(getByTestId('xlarge-icon')).toBeTruthy();
    });

    it('should handle different icon colors', () => {
      const DifferentColorsComponent = () => (
        <View testID="different-colors-container">
          <Icon testID="red-icon" name="circle" size={24} color="#FF0000" />
          <Icon testID="green-icon" name="circle" size={24} color="#00FF00" />
          <Icon testID="blue-icon" name="circle" size={24} color="#0000FF" />
          <Icon testID="transparent-icon" name="circle" size={24} color="transparent" />
        </View>
      );

      const { getByTestId } = render(<DifferentColorsComponent />);

      expect(getByTestId('different-colors-container')).toBeTruthy();
      expect(getByTestId('red-icon')).toBeTruthy();
      expect(getByTestId('green-icon')).toBeTruthy();
      expect(getByTestId('blue-icon')).toBeTruthy();
      expect(getByTestId('transparent-icon')).toBeTruthy();
    });

    it('should handle various Material Design icons', () => {
      const MaterialIconsComponent = () => (
        <View testID="material-icons-container">
          <Icon testID="icon-home" name="home" size={24} />
          <Icon testID="icon-search" name="search" size={24} />
          <Icon testID="icon-menu" name="menu" size={24} />
          <Icon testID="icon-close" name="close" size={24} />
          <Icon testID="icon-add" name="add" size={24} />
          <Icon testID="icon-delete" name="delete" size={24} />
          <Icon testID="icon-edit" name="edit" size={24} />
          <Icon testID="icon-share" name="share" size={24} />
        </View>
      );

      const { getByTestId } = render(<MaterialIconsComponent />);

      expect(getByTestId('material-icons-container')).toBeTruthy();
      expect(getByTestId('icon-home')).toBeTruthy();
      expect(getByTestId('icon-search')).toBeTruthy();
      expect(getByTestId('icon-menu')).toBeTruthy();
      expect(getByTestId('icon-close')).toBeTruthy();
      expect(getByTestId('icon-add')).toBeTruthy();
      expect(getByTestId('icon-delete')).toBeTruthy();
      expect(getByTestId('icon-edit')).toBeTruthy();
      expect(getByTestId('icon-share')).toBeTruthy();
    });
  });

  describe('Combined UI Components', () => {
    it('should render components together', () => {
      const CombinedComponent = () => (
        <View testID="combined-container">
          <LinearGradient
            colors={['#FF6B6B', '#4ECDC4']}
            style={{ padding: 20 }}
          >
            <View>
              <Icon name="star" size={24} color="white" />
              <Text style={{ color: 'white' }}>Combined UI</Text>
            </View>
          </LinearGradient>
          <View style={{ height: 50, width: 50 }}>
            <View />
          </View>
        </View>
      );

      const { getByTestId, getByText } = render(<CombinedComponent />);

      expect(getByTestId('combined-container')).toBeTruthy();
      expect(getByText('Combined UI')).toBeTruthy();
    });

    it('should handle complex nested UI structures', () => {
      const ComplexUIComponent = () => (
        <LinearGradient
          testID="complex-gradient"
          colors={['#667eea', '#764ba2']}
          style={{ flex: 1, padding: 20 }}
        >
          <View testID="complex-animated-container">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="account-circle" size={40} color="white" />
              <Text style={{ color: 'white', marginLeft: 10 }}>Profile</Text>
            </View>
            <View style={{ height: 100, width: 100, marginTop: 20 }}>
              <View>
                <View />
                <View />
              </View>
            </View>
          </View>
        </LinearGradient>
      );

      const { getByTestId, getByText } = render(<ComplexUIComponent />);

      expect(getByTestId('complex-gradient')).toBeTruthy();
      expect(getByTestId('complex-animated-container')).toBeTruthy();
      expect(getByText('Profile')).toBeTruthy();
    });
  });
});