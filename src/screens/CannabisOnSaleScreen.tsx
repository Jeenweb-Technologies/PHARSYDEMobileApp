/**
 * CannabisOnSaleScreen – Full-Screen Showcase for "CANNABIS ON SALE"
 * Reached when tapping "Show more (N)" from the Home screen Cannabis On Sale section.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  Dimensions,
  ScrollView,
  Animated,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  ShoppingBag,
  Sparkles,
  X,
  Check,
  SlidersHorizontal,
  ImageOff,
} from 'lucide-react-native';
import { API_ENDPOINTS, resolveImageUrl } from '../config/api';
import { Product } from '../store/productStore';
import { useCartStore } from '../store/cartStore';
import { useProductDetailStore } from '../store/productDetailStore';
import { useProfileStore } from '../store/profileStore';
import PriceGate from '../components/PriceGate';
import { classifyProduct, getProductWeightDisplay } from '../utils/cannabisLimit';
import ScreenHeader from '../components/ScreenHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = 14;
const CARD_GAP = 10;
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - CARD_GAP) / 2;

const ALL_CANNABIS_QUERY =
  'CANNABIS PLANT SEEDS,CARTRIDGE 510,Dried Flower,Edibles-Beverages Dried,Edibles-Beverages Liquid,Edibles-Candy/Chocolate/Confec,Extracts Ingested,Extracts Inhaled,FORTIFIED PRE-ROLLED,KIEF,MILLED/BLENDED,NONE,Accessories,PRE-ROLLED,THC POUCHES,Topical Products,Vape';

type SortOption =
  | 'default'
  | 'discount-desc'
  | 'price-asc'
  | 'price-desc';

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'default', label: 'Featured' },
  { id: 'discount-desc', label: 'Biggest Discount (%)' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

const ProductCardSkeleton = ({ pulseAnim }: { pulseAnim: Animated.Value }) => (
  <Animated.View style={[styles.productCard, { opacity: pulseAnim }]}>
    <View style={styles.skeletonImage} />
    <View style={styles.cardBody}>
      <View style={styles.skeletonBrand} />
      <View style={styles.skeletonTitleLine1} />
      <View style={styles.skeletonTitleLine2} />
      <View style={styles.skeletonPrice} />
    </View>
  </Animated.View>
);

export default function CannabisOnSaleScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const route = useRoute<any>();
  const initialProducts: Product[] = Array.isArray(route?.params?.initialProducts)
    ? route.params.initialProducts
    : [];

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isLoading, setIsLoading] = useState<boolean>(initialProducts.length === 0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [addedPopupId, setAddedPopupId] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);

  const cartItemCount = useCartStore(state => state.totalCount);
  const addToCart = useCartStore(state => state.addToCart);
  const openCart = useCartStore(state => state.openCart);
  const openDetail = useProductDetailStore(state => state.openDetail);
  const isLoggedIn = useProfileStore(state => state.isLoggedIn);
  const openProfile = useProfileStore(state => state.openProfile);

  const pulseAnim = React.useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.9, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    if (Array.isArray(route?.params?.initialProducts) && route.params.initialProducts.length > 0) {
      setProducts(route.params.initialProducts);
      setIsLoading(false);
    }
  }, [route?.params?.initialProducts]);

  const fetchAllCannabisSaleProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else if (products.length === 0) {
      setIsLoading(true);
    }

    try {
      const hasValidPrice = (p: any) => {
        if (!p) return false;
        const rawPrice =
          p.retail_price !== undefined ? parseFloat(p.retail_price) : parseFloat(p.price || '0');
        return !isNaN(rawPrice) && rawPrice > 0;
      };

      const isProductInStock = (p: any) => {
        if (!p || !hasValidPrice(p)) return false;
        if (p.inStock === false) return false;
        const stock =
          p.qty_available !== undefined && p.qty_available !== null
            ? parseFloat(String(p.qty_available))
            : null;
        return stock === null || isNaN(stock) || stock > 0;
      };

      const isProductOnSale = (p: any) => {
        const rawPrice = parseFloat(p.retail_price || p.price || '0');
        const rawDiscount = parseFloat(p.discounted_price || p.sale_price || '0');
        return (
          (p.on_sale === 1 || p.on_sale === true || (rawDiscount > 0 && rawDiscount < rawPrice)) &&
          rawDiscount > 0 &&
          rawDiscount < rawPrice
        );
      };

      const cleanList = (arr: any[]) =>
        (Array.isArray(arr) ? arr : []).filter(p => isProductOnSale(p) && isProductInStock(p));

      const [resCannabis, resGeneral] = await Promise.allSettled([
        fetch(
          `${API_ENDPOINTS.saleProducts}?limit=200&inStock=true&category=${encodeURIComponent(
            ALL_CANNABIS_QUERY,
          )}`,
        ).then(r => r.json()),
        fetch(`${API_ENDPOINTS.saleProducts}?limit=200&inStock=true`).then(r => r.json()),
      ]);

      const rawCannabis =
        resCannabis.status === 'fulfilled'
          ? resCannabis.value?.products || resCannabis.value?.data || []
          : [];
      const rawGeneral =
        resGeneral.status === 'fulfilled'
          ? resGeneral.value?.products || resGeneral.value?.data || []
          : [];

      const allMap = new Map<string, Product>();
      [...rawCannabis, ...rawGeneral].forEach((p: Product) => {
        const id = String(p.pk || p.sku || p.product_name || '');
        if (id && !allMap.has(id)) {
          allMap.set(id, p);
        }
      });

      const validItems = cleanList(Array.from(allMap.values())).filter(
        p => classifyProduct(p) !== 'nicotine',
      );

      if (validItems.length === 0) {
        const fallbackRes = await fetch(
          `${API_ENDPOINTS.products}?category=${encodeURIComponent(
            ALL_CANNABIS_QUERY,
          )}&onSale=true&inStock=true&hasImageOrInStock=true&limit=200`,
        ).then(r => r.json());
        const fallbackList = fallbackRes?.products || fallbackRes?.data || [];
        cleanList(fallbackList)
          .filter(p => classifyProduct(p) !== 'nicotine')
          .forEach((p: Product) => {
            const id = String(p.pk || p.sku || p.product_name || '');
            if (id && !allMap.has(id)) {
              validItems.push(p);
            }
          });
      }

      if (validItems.length > 0) {
        setProducts(validItems);
      }
    } catch (err) {
      console.warn('Failed to fetch Cannabis On Sale products:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [products.length]);

  useFocusEffect(
    useCallback(() => {
      fetchAllCannabisSaleProducts();
      return () => {
        setSearchQuery('');
      };
    }, [fetchAllCannabisSaleProducts]),
  );

  const dynamicCategories = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach(item => {
      if (item.category && item.category.trim()) {
        const cat = item.category.trim();
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    });
    const list = Array.from(map.entries())
      .map(([name, count]) => ({ id: name, name, count }))
      .sort((a, b) => b.count - a.count);
    return [{ id: 'all', name: 'All', count: products.length }, ...list];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (selectedCategory !== 'all') {
      result = result.filter(
        item => item.category?.trim().toLowerCase() === selectedCategory.toLowerCase(),
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(item => {
        const name = (item.product_name || '').toLowerCase();
        const brand = (item.brand || '').toLowerCase();
        const sku = (item.sku || '').toLowerCase();
        const cat = (item.category || '').toLowerCase();
        return name.includes(q) || brand.includes(q) || sku.includes(q) || cat.includes(q);
      });
    }

    if (sortBy === 'default') {
      return result;
    }

    result.sort((a, b) => {
      const retailA = parseFloat(a.retail_price || '0');
      const discountA = a.discounted_price ? parseFloat(String(a.discounted_price)) : retailA;
      const percentA = a.discount_percent
        ? parseFloat(String(a.discount_percent))
        : retailA > 0
        ? ((retailA - discountA) / retailA) * 100
        : 0;

      const retailB = parseFloat(b.retail_price || '0');
      const discountB = b.discounted_price ? parseFloat(String(b.discounted_price)) : retailB;
      const percentB = b.discount_percent
        ? parseFloat(String(b.discount_percent))
        : retailB > 0
        ? ((retailB - discountB) / retailB) * 100
        : 0;

      switch (sortBy) {
        case 'discount-desc':
          return percentB - percentA;
        case 'price-asc':
          return discountA - discountB;
        case 'price-desc':
          return discountB - discountA;
        default:
          return 0;
      }
    });

    return result;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleAddToCart = (item: Product) => {
    if (!isLoggedIn) {
      openProfile('login');
      return;
    }
    addToCart(item, 1, false);
    const id = item.pk || item.sku || item.product_name;
    setAddedPopupId(id);
    setTimeout(() => {
      setAddedPopupId(prev => (prev === id ? null : prev));
    }, 1200);
  };

  const renderProductItem = ({ item }: { item: Product }) => {
    const rawStrain = item.strain;
    const isNoneStrain =
      !rawStrain ||
      typeof rawStrain !== 'string' ||
      rawStrain.trim().toLowerCase() === 'none' ||
      rawStrain.trim().toLowerCase() === 'null' ||
      rawStrain.trim().toLowerCase() === 'n/a';
    const strain = isNoneStrain ? null : rawStrain.trim();
    const isNicotine = classifyProduct(item) === 'nicotine';
    const showStrainBadge = !isNicotine && Boolean(strain);

    let strainBadgeStyle = styles.blendBadge;
    let strainTextStyle = styles.blendText;
    let strainDotStyle = styles.blendDot;
    if (strain) {
      const lower = strain.toLowerCase();
      if (lower.includes('sativa')) {
        strainBadgeStyle = styles.sativaBadge;
        strainTextStyle = styles.sativaText;
        strainDotStyle = styles.sativaDot;
      } else if (lower.includes('indica')) {
        strainBadgeStyle = styles.indicaBadge;
        strainTextStyle = styles.indicaText;
        strainDotStyle = styles.indicaDot;
      } else if (lower.includes('hybrid')) {
        strainBadgeStyle = styles.hybridBadge;
        strainTextStyle = styles.hybridText;
        strainDotStyle = styles.hybridDot;
      }
    }

    const retailPrice = parseFloat(item.retail_price || '0');
    const rawDiscount =
      item.discounted_price !== undefined && item.discounted_price !== null
        ? parseFloat(String(item.discounted_price))
        : null;
    const isOnSale =
      rawDiscount !== null && !isNaN(rawDiscount) && rawDiscount > 0 && rawDiscount < retailPrice;
    const effectivePrice = isOnSale ? rawDiscount : retailPrice;

    const discountPercent =
      isOnSale && retailPrice > 0
        ? item.discount_percent
          ? Math.round(Number(item.discount_percent))
          : Math.round(((retailPrice - rawDiscount) / retailPrice) * 100)
        : null;

    const thcLevelNum = !isNicotine ? parseFloat(item.thC_LEVEL || '0') : 0;
    const cbdLevelNum = !isNicotine ? parseFloat(item.cbD_LEVEL || '0') : 0;

    const itemKey = item.pk || item.sku || item.product_name;
    const isAdded = addedPopupId === itemKey;
    const rawQty =
      item.qty_available !== undefined && item.qty_available !== null
        ? parseFloat(String(item.qty_available))
        : 99;
    const isOutOfStock = rawQty <= 0;

    return (
      <View style={styles.productCard}>
        <TouchableOpacity
          style={styles.imageWrap}
          activeOpacity={0.9}
          onPress={() => openDetail(item)}>
          {item.imageUrl ? (
            <Image
              source={{ uri: resolveImageUrl(item.imageUrl) || item.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.noImage}>
              <ImageOff size={24} color='#0166dc' strokeWidth={1.6} style={{ marginBottom: 4 }} />
              <Text style={styles.noImageText}>Image not available</Text>
            </View>
          )}

          {showStrainBadge ? (
            <View style={[styles.strainBadge, strainBadgeStyle]}>
              <View style={[styles.strainDot, strainDotStyle]} />
              <Text style={[styles.strainText, strainTextStyle]}>{strain}</Text>
            </View>
          ) : null}

          {isOnSale && (
            <View style={[styles.saleBadge, { top: showStrainBadge ? 34 : 8 }]}>
              <Sparkles size={9} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.saleBadgeText}>
                SALE {discountPercent ? `-${discountPercent}%` : ''}
              </Text>
            </View>
          )}

          {isOutOfStock ? (
            <View style={[styles.stockBadge, styles.stockBadgeSoldOut]}>
              <Text style={styles.stockBadgeText}>SOLD OUT</Text>
            </View>
          ) : rawQty <= 5 ? (
            <View style={styles.stockBadge}>
              <Text style={styles.stockBadgeText}>{Math.round(rawQty)} LEFT</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <View style={styles.cardBody}>
          <View style={styles.cardTopInfo}>
            <View style={styles.brandRow}>
              <Text style={styles.brandText} numberOfLines={1}>
                {item.brand?.trim() || 'PHARSYDE'}
              </Text>
              {getProductWeightDisplay(item) ? (
                <View style={styles.weightBadge}>
                  <Text style={styles.weightBadgeText}>{getProductWeightDisplay(item)}</Text>
                </View>
              ) : null}
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={() => openDetail(item)}>
              <Text style={styles.productName} numberOfLines={2}>
                {item.product_name}
              </Text>
            </TouchableOpacity>

            <View style={styles.specsRow}>
              {thcLevelNum > 0 || cbdLevelNum > 0 ? (
                <>
                  {thcLevelNum > 0 ? (
                    <View style={styles.thcBadge}>
                      <Text style={styles.thcBadgeLabel}>THC</Text>
                      <Text style={styles.thcBadgeValue}>{thcLevelNum.toFixed(1)}%</Text>
                    </View>
                  ) : null}
                  {cbdLevelNum > 0 ? (
                    <View style={styles.thcBadge}>
                      <Text style={styles.thcBadgeLabel}>CBD</Text>
                      <Text style={styles.thcBadgeValue}>{cbdLevelNum.toFixed(1)}%</Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <View style={styles.categoryBadgePill}>
                  <Text style={styles.categoryTag} numberOfLines={1}>
                    {item.category || 'Cannabis'}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.priceRow}>
            <PriceGate compact>
              <View style={styles.priceWrap}>
                <Text style={styles.priceMicroLabel}>PRICE</Text>
                <View style={styles.effectivePriceRow}>
                  {isOnSale && (
                    <Text
                      style={[
                        styles.originalPriceText,
                        { textDecorationLine: 'line-through', color: '#94A3B8' },
                      ]}>
                      ${retailPrice.toFixed(2)}
                    </Text>
                  )}
                  <Text style={[styles.priceText, isOnSale && styles.salePriceText]}>
                    ${effectivePrice.toFixed(2)}
                  </Text>
                  <Text style={styles.priceCurrency}>CAD</Text>
                </View>
              </View>
            </PriceGate>

            <TouchableOpacity
              style={[
                styles.addBtn,
                isAdded && styles.addBtnAdded,
                isOutOfStock && styles.addBtnDisabled,
              ]}
              activeOpacity={0.85}
              disabled={isOutOfStock}
              onPress={() => !isOutOfStock && handleAddToCart(item)}>
              {isAdded ? (
                <Check size={15} color="#3B82F6" strokeWidth={3} />
              ) : (
                <ShoppingBag
                  size={15}
                  color={isOutOfStock ? '#94A3B8' : '#FFFFFF'}
                  strokeWidth={2.2}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderListHeader = () => (
    <View style={styles.listHeaderWrap}>
      {/* Search Bar with Filter Icon on Right */}
      <View style={styles.searchFilterRow}>
        <View style={styles.searchContainer}>
          <Search size={18} color="#64748B" strokeWidth={2.2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search cannabis on sale..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.filterButton,
            (selectedCategory !== 'all' || sortBy !== 'default') && styles.filterButtonActive,
          ]}
          onPress={() => setIsFilterModalOpen(true)}
          activeOpacity={0.8}>
          <SlidersHorizontal
            size={18}
            color={selectedCategory !== 'all' || sortBy !== 'default' ? '#FFFFFF' : '#1E293B'}
            strokeWidth={2.2}
          />
        </TouchableOpacity>
      </View>

      {/* Count Subtitle */}
      <Text style={styles.resultsCountText}>
        Showing {filteredProducts.length} of {products.length} products on sale
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <ScreenHeader
        title="CANNABIS ON SALE"
        onBackPress={() => navigation.navigate('Home')}
        onRightPress={openCart}
        cartCount={cartItemCount}
      />

      {isLoading && products.length === 0 ? (
        <ScrollView contentContainerStyle={styles.loadingGrid} showsVerticalScrollIndicator={false}>
          {renderListHeader()}
          <View style={styles.skeletonRow}>
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={`skel-${i}`} pulseAnim={pulseAnim} />
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={item => item.pk || item.sku || item.product_name}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={renderListHeader()}
          renderItem={renderProductItem}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchAllCannabisSaleProducts(true)}
              colors={['#0166dc']}
              tintColor="#0166dc"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No Cannabis Sale Products Found</Text>
              <Text style={styles.emptySub}>Try clearing your search or selecting All categories.</Text>
            </View>
          }
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={isFilterModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsFilterModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter & Sort</Text>
              <TouchableOpacity onPress={() => setIsFilterModalOpen(false)}>
                <X size={20} color="#0F172A" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.modalSectionTitle}>Sort By</Text>
              {SORT_OPTIONS.map(opt => {
                const isSelected = sortBy === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.modalOptionRow, isSelected && styles.modalOptionRowActive]}
                    onPress={() => setSortBy(opt.id)}>
                    <Text style={[styles.modalOptionText, isSelected && styles.modalOptionTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <Text style={[styles.modalSectionTitle, { marginTop: 16 }]}>Category</Text>
              {dynamicCategories.map(cat => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.modalOptionRow, isSelected && styles.modalOptionRowActive]}
                    onPress={() => setSelectedCategory(cat.id)}>
                    <Text style={[styles.modalOptionText, isSelected && styles.modalOptionTextActive]}>
                      {cat.name} ({cat.count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 20) + 8 },
              ]}>
              <TouchableOpacity
                style={styles.modalApplyBtn}
                onPress={() => setIsFilterModalOpen(false)}>
                <Text style={styles.modalApplyText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#0166dc',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  listContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 24,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  listHeaderWrap: {
    paddingTop: 12,
    marginBottom: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  sortBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sortBarLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginRight: 8,
  },
  sortPillsScroll: {
    gap: 6,
  },
  sortPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sortPillActive: {
    backgroundColor: '#E11D48',
    borderColor: '#E11D48',
  },
  sortPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  sortPillTextActive: {
    color: '#FFFFFF',
  },
  categoryPillsScroll: {
    gap: 8,
    paddingBottom: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  categoryPillSelected: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  categoryPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  categoryPillTextSelected: {
    color: '#FFFFFF',
  },
  categoryCountBadge: {
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  categoryCountBadgeSelected: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  categoryCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },
  categoryCountTextSelected: {
    color: '#FFFFFF',
  },
  resultsCountText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  productCard: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    padding: 8,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  noImage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  noImageText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  strainBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 10,
  },
  strainDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  strainText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sativaBadge: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },
  sativaText: { color: '#FFFFFF' },
  sativaDot: { backgroundColor: '#FCA5A5' },
  indicaBadge: {
    backgroundColor: '#1D4ED8',
    borderColor: '#3B82F6',
  },
  indicaText: { color: '#FFFFFF' },
  indicaDot: { backgroundColor: '#93C5FD' },
  hybridBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderColor: 'rgba(100, 116, 139, 0.45)',
  },
  hybridText: { color: '#FFFFFF' },
  hybridDot: { backgroundColor: '#94A3B8' },
  blendBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderColor: 'rgba(96, 165, 250, 0.4)',
  },
  blendText: { color: '#DBEAFE' },
  blendDot: { backgroundColor: '#60A5FA' },
  saleBadge: {
    position: 'absolute',
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E11D48',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    zIndex: 10,
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.55)',
  },
  saleBadgeText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  stockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#DC2626',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    zIndex: 10,
  },
  stockBadgeSoldOut: {
    backgroundColor: '#6B7280',
  },
  stockBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  cardBody: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  cardTopInfo: {
    flexShrink: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 4,
  },
  brandText: {
    flex: 1,
    fontSize: 9.5,
    color: '#0166dc',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  weightBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  weightBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#475569',
  },
  productName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 16.5,
    minHeight: 33,
    marginBottom: 6,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  thcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 3,
  },
  thcBadgeLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94A3B8',
  },
  thcBadgeValue: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  categoryBadgePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxWidth: CARD_WIDTH - 30,
  },
  categoryTag: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 6,
  },
  priceWrap: {
    flex: 1,
    minWidth: 0,
  },
  priceMicroLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  effectivePriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  originalPriceText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
    textDecorationColor: '#94A3B8',
    marginRight: 4,
  },
  priceText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#0F172A',
    marginRight: 3,
  },
  salePriceText: {
    color: '#E11D48',
  },
  priceCurrency: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0166dc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnAdded: {
    backgroundColor: '#0F172A',
  },
  addBtnDisabled: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  loadingGrid: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 24,
  },
  skeletonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  skeletonImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#E2E8F0',
  },
  skeletonBrand: {
    width: '45%',
    height: 10,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    marginBottom: 8,
  },
  skeletonTitleLine1: {
    width: '90%',
    height: 12,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    marginBottom: 5,
  },
  skeletonTitleLine2: {
    width: '65%',
    height: 12,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    marginBottom: 10,
  },
  skeletonPrice: {
    width: '50%',
    height: 16,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterButtonActive: {
    backgroundColor: '#0166dc',
    borderColor: '#0166dc',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalScroll: {
    padding: 16,
  },
  modalSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  modalOptionRow: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  modalOptionRowActive: {
    backgroundColor: '#EFF6FF',
  },
  modalOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
  },
  modalOptionTextActive: {
    color: '#0166dc',
    fontWeight: '800',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  modalApplyBtn: {
    backgroundColor: '#0166dc',
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalApplyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
