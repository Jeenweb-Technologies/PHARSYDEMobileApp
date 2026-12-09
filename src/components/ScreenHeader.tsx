import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ShoppingCart } from 'lucide-react-native';

export const BRAND_BLUE = '#0166dc';
const CONTENT_BG = '#F8FAFC';

export interface ScreenHeaderProps {
  title: string;
  onBackPress?: () => void;
  showBackButton?: boolean;
  onRightPress?: () => void;
  rightIcon?: React.ReactNode;
  cartCount?: number;
  showCart?: boolean;
  contentBackgroundColor?: string;
}

export default function ScreenHeader({
  title,
  onBackPress,
  showBackButton = true,
  onRightPress,
  rightIcon,
  cartCount = 0,
  showCart = true,
  contentBackgroundColor = CONTENT_BG,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.outerBlueContainer}>
      <StatusBar barStyle="light-content" />

      {/* Top Header Row on Brand Blue Background */}
      <View style={[styles.headerRow, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
        {showBackButton && onBackPress ? (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onBackPress}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <ArrowLeft size={21} color="#FFFFFF" strokeWidth={2.4} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconSpacer} />
        )}

        <View style={styles.titleWrap}>
          <Text style={styles.titleText} numberOfLines={1}>
            {title}
          </Text>
        </View>

        {rightIcon ? (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onRightPress}
            disabled={!onRightPress}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            {rightIcon}
          </TouchableOpacity>
        ) : showCart && onRightPress ? (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onRightPress}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <ShoppingCart size={20} color="#FFFFFF" strokeWidth={2.2} />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.iconSpacer} />
        )}
      </View>

      {/* Curved Top-Left & Top-Right Transition into Content Section */}
      <View style={[styles.bottomCurveCap, { backgroundColor: contentBackgroundColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  outerBlueContainer: {
    backgroundColor: BRAND_BLUE,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconSpacer: {
    width: 40,
    height: 40,
  },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  titleText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  bottomCurveCap: {
    height: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});
