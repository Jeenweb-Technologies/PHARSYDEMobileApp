import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SwiperFlatList } from 'react-native-swiper-flatlist';
import { API_ENDPOINTS, resolveImageUrl } from '../config/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface BannerItem {
  id: number | string;
  title?: string;
  window_image_url?: string;
  mobile_image_url?: string;
  link?: string;
  placement?: 'all' | 'home' | 'cannabis' | 'nicotine' | string;
  display_order?: number;
  active?: boolean;
  localSource?: any;
}

export interface DynamicBannerSliderProps {
  placement: 'home' | 'cannabis' | 'nicotine';
  fallbackImages?: { id: string; source: any }[];
  refreshTrigger?: number;
  horizontalPadding?: number;
  containerWidth?: number;
  bannerHeight?: number;
  borderRadius?: number;
  marginBottom?: number;
}

const DynamicBannerSlider: React.FC<DynamicBannerSliderProps> = ({
  placement,
  fallbackImages = [],
  refreshTrigger = 0,
  horizontalPadding = 14,
  containerWidth = SCREEN_WIDTH,
  bannerHeight = 190,
  borderRadius = 18,
  marginBottom = 0,
}) => {
  const navigation = useNavigation<any>();
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const pulseAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const fetchBanners = useCallback(async () => {
    try {
      const url = `${API_ENDPOINTS.banners}?placement=${encodeURIComponent(placement)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.success && Array.isArray(data.banners)) {
        setBanners(data.banners);
        setFailedUrls({});
      } else {
        setBanners([]);
      }
    } catch (err) {
      console.warn(`[DynamicBannerSlider] Failed to load banners for "${placement}":`, err);
    } finally {
      setIsLoading(false);
    }
  }, [placement]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners, refreshTrigger]);

  const handleBannerPress = (banner: BannerItem) => {
    const rawLink = banner?.link?.trim();
    if (!rawLink) return;

    let pathPart = rawLink;
    let isExternalUrl = false;
    let isPharsydeHost = false;

    if (/^https?:\/\//i.test(rawLink)) {
      isExternalUrl = true;
      const match = rawLink.match(/^https?:\/\/([^/?#]+)([^?#]*)?(\?[^#]*)?/i);
      const host = (match?.[1] || '').toLowerCase();
      isPharsydeHost =
        host.includes('pharsyde') ||
        host.includes('localhost') ||
        host.includes('127.0.0.1');
      pathPart = `${match?.[2] || ''}${match?.[3] || ''}`;
    }

    const [cleanPathRaw, queryRaw = ''] = pathPart.split('?');
    const normalized = cleanPathRaw.toLowerCase().replace(/^\/+|\/+$/g, '');
    const queryLower = queryRaw.toLowerCase();

    if (
      normalized.startsWith('deals') ||
      normalized.startsWith('sale') ||
      normalized.startsWith('specials') ||
      queryLower.includes('onsale=true')
    ) {
      navigation.navigate('Deals');
      return;
    }
    if (
      normalized.startsWith('cannabis') ||
      normalized.startsWith('catalog') ||
      normalized.startsWith('products')
    ) {
      navigation.navigate('Cannabis');
      return;
    }
    if (normalized.startsWith('nicotine')) {
      navigation.navigate('Nicotine');
      return;
    }
    if (
      normalized.startsWith('order') ||
      normalized.startsWith('account')
    ) {
      navigation.navigate('Order');
      return;
    }
    if (
      normalized.startsWith('menu') ||
      normalized.startsWith('profile') ||
      normalized.startsWith('about') ||
      normalized.startsWith('contact') ||
      normalized.startsWith('polic') ||
      normalized.startsWith('term')
    ) {
      navigation.navigate('Menu');
      return;
    }
    if (normalized === '' || normalized.startsWith('home')) {
      if (!isExternalUrl || isPharsydeHost) {
        navigation.navigate('Home');
        return;
      }
    }

    if (isExternalUrl && !isPharsydeHost) {
      Linking.openURL(rawLink).catch(err =>
        console.warn('[DynamicBannerSlider] Failed to open external URL:', err),
      );
    }
  };

  const handleImageError = (rawUrl: string) => {
    setFailedUrls(prev => {
      if (prev[rawUrl]) return prev;
      return { ...prev, [rawUrl]: true };
    });
  };

  const slideWidth = containerWidth;
  const cardWidth = containerWidth - horizontalPadding * 2;

  if (isLoading && banners.length === 0) {
    return (
      <View style={[styles.wrapper, { width: slideWidth, marginBottom }]}>
        <Animated.View
          style={[
            styles.skeletonBanner,
            {
              width: cardWidth,
              height: bannerHeight,
              borderRadius,
              opacity: pulseAnim,
            },
          ]}
        />
      </View>
    );
  }

  const displayItems: BannerItem[] = banners;

  if (displayItems.length === 0) {
    return null;
  }

  const renderSlide = ({ item }: { item: BannerItem }) => {
    let source: any = item.localSource;

    if (!source) {
      const preferredUrl = item.mobile_image_url?.trim() || item.window_image_url?.trim() || '';
      let resolved = resolveImageUrl(preferredUrl) || '';

      if (failedUrls[preferredUrl] && resolved.includes('/uploads/') && !resolved.includes('/api/upload/file/')) {
        resolved = resolved.replace('/uploads/', '/api/upload/file/');
      }

      if (resolved) {
        source = { uri: resolved };
      }
    }

    if (!source) return null;

    const hasLink = Boolean(item.link && item.link.trim());
    const preferredUrl = item.mobile_image_url?.trim() || item.window_image_url?.trim() || '';

    return (
      <View style={[styles.slideItemContainer, { width: slideWidth }]}>
        <TouchableOpacity
          activeOpacity={hasLink ? 0.9 : 1}
          disabled={!hasLink}
          onPress={() => handleBannerPress(item)}
          style={[
            styles.bannerCard,
            {
              width: cardWidth,
              height: bannerHeight,
              borderRadius,
            },
          ]}>
          <Image
            source={source}
            style={styles.bannerImage}
            resizeMode="cover"
            onError={() => {
              if (preferredUrl) {
                handleImageError(preferredUrl);
              }
            }}
          />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.wrapper, { width: slideWidth, marginBottom }]}>
      <SwiperFlatList
        key={`${placement}-${displayItems.map(d => d.id).join('-')}`}
        autoplay={displayItems.length > 1}
        autoplayDelay={5.5}
        autoplayLoop={displayItems.length > 1}
        autoplayLoopKeepAnimation={displayItems.length > 1}
        data={displayItems}
        index={0}
        onChangeIndex={({ index }: { index: number }) => setCurrentIndex(index)}
        showPagination={false}
        renderItem={renderSlide}
      />

      {displayItems.length > 1 && (
        <View style={styles.dotsContainer} pointerEvents="none">
          {displayItems.map((b, idx) => (
            <View
              key={b.id || idx}
              style={[
                styles.dot,
                currentIndex === idx ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonBanner: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  slideItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCard: {
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
    backgroundColor: '#0166dc',
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
});

export default React.memo(DynamicBannerSlider);
