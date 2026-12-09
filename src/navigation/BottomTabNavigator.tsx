import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  House,
  PackageCheck,
  LayoutGridCircles,
  Cigarette,
  Cannabis,
  Sparkles,
} from 'lucide-react-native';

import HomeScreen from '../screens/HomeScreen';
import CannabisScreen from '../screens/CannabisScreen';
import NicotineScreen from '../screens/NicotineScreen';
import DealsScreen from '../screens/DealsScreen';
import OrderScreen from '../screens/OrderScreen';
import MenuScreen from '../screens/MenuScreen';

const Tab = createBottomTabNavigator();

const ACTIVE_COLOR = '#0166dc';
const CARD_BG = '#FFFFFF';
const MUTED = '#64748B';

/** Renders a tab icon with lucide-react icon or custom image + label */
function TabIcon({
  Icon,
  imageSource,
  label,
  focused,
}: {
  Icon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  imageSource?: any;
  label: string;
  focused: boolean;
}) {
  return (
    <View style={styles.tabItemContainer}>
      <View style={[styles.activeTopIndicator, focused && styles.activeTopIndicatorVisible]} />
      <View style={[styles.iconPill, focused && styles.iconPillActive]}>
        {imageSource ? (
          <View style={[styles.tabImageWrapper, focused && styles.tabImageWrapperActive]}>
            <Image
              source={imageSource}
              style={styles.tabImage}
              resizeMode="cover"
            />
          </View>
        ) : Icon ? (
          <Icon
            size={24}
            color={focused ? ACTIVE_COLOR : MUTED}
            strokeWidth={focused ? 2.4 : 1.9}
          />
        ) : null}
      </View>
      <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const BottomTabNavigator = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Platform.OS === 'ios' ? 24 : Math.max(insets.bottom, 12);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: [
          styles.tabBar,
          {
            bottom: bottomInset,
          },
        ],
        tabBarShowLabel: false,
      }}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={House} label="Home" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Cannabis"
        component={CannabisScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
            Icon={Cannabis}
              // imageSource={require('../assets/Images/Nicotine.png')}
              label="Cannabis"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Nicotine"
        component={NicotineScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
            Icon={Cigarette}
              // imageSource={require('../assets/Images/cannabis.png')}
              label="Nicotine Vapes"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Deals"
        component={DealsScreen}
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="Order"
        component={OrderScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={PackageCheck} label="Order" focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={LayoutGridCircles} label="Menu" focused={focused} />
          ),
        }}
      />

      {/* Legacy Categories route fallback (hidden from tab bar) */}
      <Tab.Screen
        name="Categories"
        component={CannabisScreen}
        options={{
          tabBarItemStyle: { display: 'none' },
          tabBarButton: () => null,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 68,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 26,
    elevation: 16,
    overflow: 'hidden',
    paddingTop: 4,
    paddingBottom: 6,
    paddingHorizontal: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
  },
  tabItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 66,
  },
  activeTopIndicator: {
    width: 20,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  activeTopIndicatorVisible: {
    backgroundColor: ACTIVE_COLOR,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: 'transparent',
  },
  tabImageWrapper: {
    width: 25,
    height: 25,
    borderRadius: 12.5,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    borderWidth: 1.4,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabImageWrapperActive: {
    borderColor: ACTIVE_COLOR,
    backgroundColor: '#DBEAFE',
  },
  tabImage: {
    width: '100%',
    height: '100%',
  },
  label: {
    fontSize: 9.5,
    color: MUTED,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  labelActive: {
    color: ACTIVE_COLOR,
    fontWeight: '800',
  },
});

export default BottomTabNavigator;
