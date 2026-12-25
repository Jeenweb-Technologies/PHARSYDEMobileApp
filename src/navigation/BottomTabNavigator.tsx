import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, Image, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  House,
  PackageCheck,
  Leaf,
  User,
} from 'lucide-react-native';
import Svg, { Rect, Path } from 'react-native-svg';

export function VapeIcon({
  size = 20,
  color = '#334155',
  strokeWidth = 1.7,
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const scaledStroke = strokeWidth * 2;
  const iconSize = size + 3;
  return (
    <Svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
      {/* Same silhouette as DisposableVapeIcon in CategoryVectorIcons (single border) */}
      <Path
        d="M21 5 L27 5 C28.5 5, 29 7.5, 29.5 9.5 L18.5 9.5 C19 7.5, 19.5 5, 21 5 Z"
        stroke={color}
        strokeWidth={scaledStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Rect
        x="15"
        y="9.5"
        width="18"
        height="28.5"
        rx="5"
        stroke={color}
        strokeWidth={scaledStroke}
        fill="none"
      />
      <Path
        d="M33 16 C34.5 16, 35.5 17, 35.5 18.5 L35.5 21.5 C35.5 23, 34.5 24, 33 24"
        stroke={color}
        strokeWidth={scaledStroke}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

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
    <View style={[styles.tabPill, focused && styles.tabPillActive]}>
      {imageSource ? (
        <View style={[styles.tabImageWrapper, focused && styles.tabImageWrapperActive]}>
          <Image
            source={imageSource}
            style={[
              styles.tabImage,
              { tintColor: focused ? ACTIVE_COLOR : '#334155' },
            ]}
            resizeMode="contain"
          />
        </View>
      ) : Icon ? (
        <Icon
          size={focused ? 19 : 20}
          color={focused ? ACTIVE_COLOR : '#334155'}
          strokeWidth={focused ? 2.0 : 1.7}
        />
      ) : null}
      <Text
        style={[
          styles.pillLabel,
          focused ? styles.pillLabelActive : styles.pillLabelInactive,
        ]}
        numberOfLines={1}>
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
        tabBarHideOnKeyboard: false,
        tabBarStyle: [
          styles.tabBar,
          {
            bottom: bottomInset,
          },
        ],
        tabBarItemStyle: styles.tabBarItem,
        tabBarIconStyle: styles.tabBarIcon,
        tabBarShowLabel: false,
        tabBarBackground: () => <View style={styles.tabBarBg} />,
        tabBarButton: ({ ref: _ref, ...props }: any) => (
          <Pressable
            {...props}
            android_ripple={null}
            style={[props.style, { backgroundColor: 'transparent' }]}
          />
        ),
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
        name="Nicotine"
        component={NicotineScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              Icon={VapeIcon}
              label="Nicotine vapes"
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Cannabis"
        component={CannabisScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              Icon={Leaf}
              label="Cannabis"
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
            <TabIcon Icon={User} label="Profile" focused={focused} />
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
    left: 0,
    right: 0,
    // marginHorizontal: 16,
    height: 64,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    elevation: 16,
    paddingHorizontal: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  tabBarBg: {
    flex: 1,
    backgroundColor: CARD_BG,
    borderRadius: 999,
  },
  tabBarItem: {
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 0,
  },
  tabBarIcon: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabPill: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRadius: 999,
    minWidth: 64,
  },
  tabPillActive: {
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
    minWidth: 80,
  },
  pillLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  pillLabelActive: {
    color: ACTIVE_COLOR,
    fontWeight: '800',
  },
  pillLabelInactive: {
    color: MUTED,
  },
  tabImageWrapper: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabImageWrapperActive: {
    backgroundColor: 'transparent',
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
