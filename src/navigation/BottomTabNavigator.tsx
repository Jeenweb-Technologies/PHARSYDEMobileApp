import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, Image, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  House,
  PackageCheck,
  Leaf,
  Flame,
  User,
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
    <View style={[styles.tabPill, focused && styles.tabPillActive]}>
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
          size={focused ? 20 : 22}
          color={focused ? '#FFFFFF' : '#334155'}
          strokeWidth={focused ? 2.4 : 1.9}
        />
      ) : null}
      {focused && (
        <Text style={styles.pillLabelActive} numberOfLines={2}>
          {label}
        </Text>
      )}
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
        tabBarItemStyle: styles.tabBarItem,
        tabBarIconStyle: styles.tabBarIcon,
        tabBarShowLabel: false,
        tabBarButton: ({ ref: _ref, ...props }: any) => (
          <Pressable
            {...props}
            android_ripple={{ color: 'transparent' }}
            style={props.style}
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
              Icon={Flame}
              label="Nicotine Vapes"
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
    overflow: 'hidden',
    paddingHorizontal: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tabPillActive: {
    backgroundColor: ACTIVE_COLOR,
    paddingHorizontal: 14,
    minWidth: 88,
  },
  pillLabelActive: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 0,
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
