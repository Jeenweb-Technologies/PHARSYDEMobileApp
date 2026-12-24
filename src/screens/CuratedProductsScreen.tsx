/**
 * CuratedProductsScreen – Dedicated Full-Screen Showcase for "BEST SELLERS" & "NEW ARRIVALS"
 * Reached when tapping "See More" from Best Sellers or New Arrivals on HomeScreen.
 */

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  ShoppingBag,
  Sparkles,
  X,
  Check,
  SlidersHorizontal,
  RotateCcw,
  ImageOff,
} from 'lucide-react-native';
import { resolveImageUrl } from '../config/api';
import { Product } from '../store/productStore';
import { useCartStore } from '../store/cartStore';
import { useProductDetailStore } from '../store/productDetailStore';
import { useProfileStore } from '../store/profileStore';
import PriceGate from '../components/PriceGate';
import { useCuratedStore, CuratedType } from '../store/curatedStore';
import { classifyProduct, getProductWeightDisplay } from '../utils/cannabisLimit';
import ScreenHeader from '../components/ScreenHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = 14;
const CARD_GAP = 10;
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - CARD_GAP) / 2;

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name';
type PriceRange = 'all' | 'under-20' | '20-40' | '40-60' | 'above-60';
type FilterTab = 'category' | 'strain' | 'price' | 'brand';

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'default', label: 'Featured' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'name', label: 'Name: A–Z' },
];

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: 'all', label: 'Any Price' },
  { id: 'under-20', label: 'Under $20' },
  { id: '20-40', label: '$20 – $40' },
  { id: '40-60', label: '$40 – $60' },
  { id: 'above-60', label: 'Over $60' },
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

export interface CuratedProductsScreenProps {
  type: CuratedType;
}

export default function CuratedProductsScreen({ type }: CuratedProductsScreenProps) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const isNewArrivals = type === 'new-arrivals';

  const newArrivals = useCuratedStore(state => state.newArrivals);
  const isLoadingNewArrivals = useCuratedStore(state => state.isLoadingNewArrivals);
  const fetchNewArrivals = useCuratedStore(state => state.fetchNewArrivals);

  const bestSellers = useCuratedStore(state => state.bestSellers);
  const isLoadingBestSellers = useCuratedStore(state => state.isLoadingBestSellers);
  const fetchBestSellers = useCuratedStore(state => state.fetchBestSellers);

  const products = isNewArrivals ? newArrivals : bestSellers;
  const isLoading = isNewArrivals ? isLoadingNewArrivals : isLoadingBestSellers;

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [addedPopupId, setAddedPopupId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStrain, setSelectedStrain] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedPriceRange, setSelectedPriceRange] = useState<PriceRange>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTab>('category');
  const [brandSearchQuery, setBrandSearchQuery] = useState<string>('');

  const cartItemCount = useCartStore(state => state.totalCount);
  const addToCart = useCartStore(state => state.addToCart);
  const openCart = useCartStore(state => state.openCart);
  const openDetail = useProductDetailStore(state => state.openDetail);
  const isLoggedIn = useProfileStore(state => state.isLoggedIn);
  const openProfile = useProfileStore(state => state.openProfile);

  const pulseAnim = useRef(new Animated.Value(0.4)).current;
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

  useFocusEffect(
    useCallback(() => {
      if (isNewArrivals) {
        fetchNewArrivals(true);
      } else {
        fetchBestSellers(true);
      }
      return () => {
        setSearchQuery('');
      };
    }, [isNewArrivals, fetchNewArrivals, fetchBestSellers]),
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (isNewArrivals) {
        await fetchNewArrivals(true);
      } else {
        await fetchBestSellers(true);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const validProducts = useMemo(() => {
    return products.filter(
      p => p && p.imageUrl && p.imageUrl.trim() !== '' && p.imageUrl !== '[]',
    );
  }, [products]);

  const dynamicCategories = useMemo(() => {
    const map = new Map<string, number>();
    validProducts.forEach(item => {
      if (item.category && item.category.trim()) {
        const cat = item.category.trim();
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    });
    const list = Array.from(map.entries())
      .map(([name, count]) => ({ id: name, name, count }))
      .sort((a, b) => b.count - a.count);
    return [{ id: 'all', name: 'All', count: validProducts.length }, ...list];
  }, [validProducts]);

  const availableStrains = useMemo(() => {
    const set = new Set<string>();
    validProducts.forEach(item => {
      const s = (item.strain || '').trim();
      const lower = s.toLowerCase();
      if (s && lower !== 'none' && lower !== 'null' && lower !== 'n/a') {
        set.add(s);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [validProducts]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    validProducts.forEach(item => {
      const b = (item.brand || '').trim();
      if (b) set.add(b);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [validProducts]);

  const filteredBrands = useMemo(() => {
    const q = brandSearchQuery.trim().toLowerCase();
    if (!q) return availableBrands;
    return availableBrands.filter(b => b.toLowerCase().includes(q));
  }, [availableBrands, brandSearchQuery]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'all') count++;
    if (selectedStrain !== null) count++;
    if (selectedBrand !== null) count++;
    if (selectedPriceRange !== 'all') count++;
    if (sortBy !== 'default') count++;
    return count;
  }, [selectedCategory, selectedStrain, selectedBrand, selectedPriceRange, sortBy]);

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedStrain(null);
    setSelectedBrand(null);
    setSelectedPriceRange('all');
    setSortBy('default');
    setBrandSearchQuery('');
  };

  const filteredProducts = useMemo(() => {
    let result = [...validProducts];

    if (selectedCategory !== 'all') {
      result = result.filter(
        item => item.category?.trim().toLowerCase() === selectedCategory.toLowerCase(),
      );
    }

    if (selectedStrain) {
      result = result.filter(
        item => (item.strain || '').trim().toLowerCase() === selectedStrain.toLowerCase(),
      );
    }

    if (selectedBrand) {
      result = result.filter(
        item => (item.brand || '').trim().toLowerCase() === selectedBrand.toLowerCase(),
      );
    }

    if (selectedPriceRange !== 'all') {
      result = result.filter(item => {
        const price = parseFloat(String(item.discounted_price || item.retail_price || '0'));
        switch (selectedPriceRange) {
          case 'under-20':
            return price < 20;
          case '20-40':
            return price >= 20 && price <= 40;
          case '40-60':
            return price > 40 && price <= 60;
          case 'above-60':
            return price > 60;
          default:
            return true;
        }
      });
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
      const priceA = parseFloat(String(a.discounted_price || a.retail_price || '0'));
      const priceB = parseFloat(String(b.discounted_price || b.retail_price || '0'));
      switch (sortBy) {
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        case 'name':
          return (a.product_name || '').localeCompare(b.product_name || '');
        default:
          return 0;
      }
    });

    return result;
  }, [
    validProducts,
    selectedCategory,
    selectedStrain,
    selectedBrand,
    selectedPriceRange,
    searchQuery,
    sortBy,
  ]);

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
                    {item.category || 'Product'}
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
            placeholder={`Search ${isNewArrivals ? 'new arrivals' : 'best sellers'}...`}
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
            activeFiltersCount > 0 && styles.filterButtonActive,
          ]}
          onPress={() => setIsFilterModalOpen(true)}
          activeOpacity={0.8}>
          <SlidersHorizontal
            size={18}
            color={activeFiltersCount > 0 ? '#FFFFFF' : '#1E293B'}
            strokeWidth={2.2}
          />
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Count Subtitle & Reset Filters */}
      <View style={styles.resultsHeaderRow}>
        <Text style={styles.resultsCountText}>
          Showing {filteredProducts.length} of {validProducts.length}{' '}
          {isNewArrivals ? 'new arrivals' : 'best sellers'}
        </Text>
        {activeFiltersCount > 0 && (
          <TouchableOpacity
            style={styles.resetInlineBtn}
            onPress={handleResetFilters}
            activeOpacity={0.7}>
            <RotateCcw size={12} color="#EF4444" strokeWidth={2} />
            <Text style={styles.resetInlineText}>Reset Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <ScreenHeader
        title={isNewArrivals ? 'NEW ARRIVALS' : 'BEST SELLERS'}
        onBackPress={() => navigation.navigate('Home')}
        onRightPress={openCart}
        cartCount={cartItemCount}
      />

      {isLoading && validProducts.length === 0 ? (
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
              onRefresh={handleRefresh}
              colors={['#0166dc']}
              tintColor="#0166dc"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No Products Found</Text>
              <Text style={styles.emptySub}>Try clearing your search or resetting filters.</Text>
              {(searchQuery || activeFiltersCount > 0) && (
                <TouchableOpacity
                  style={styles.emptyResetBtn}
                  onPress={() => {
                    setSearchQuery('');
                    handleResetFilters();
                  }}
                  activeOpacity={0.8}>
                  <Text style={styles.emptyResetText}>Clear All Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* ── Filter Modal ────────────────────────────────────────── */}
      <Modal
        visible={isFilterModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsFilterModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Filter Products</Text>
                <Text style={styles.modalSubtitle}>
                  {filteredProducts.length} items found
                </Text>
              </View>

              <View style={styles.modalHeaderActions}>
                {activeFiltersCount > 0 && (
                  <TouchableOpacity
                    style={styles.modalResetBtn}
                    onPress={handleResetFilters}
                    activeOpacity={0.7}>
                    <Text style={styles.modalResetText}>Clear All</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setIsFilterModalOpen(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <X size={20} color="#0F172A" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Modal Body: Left Tabs + Right Options */}
            <View style={styles.modalBody}>
              <View style={styles.filterTabsSidebar}>
                <TouchableOpacity
                  style={[
                    styles.filterTabItem,
                    activeFilterTab === 'category' && styles.filterTabItemActive,
                  ]}
                  onPress={() => setActiveFilterTab('category')}>
                  <Text
                    style={[
                      styles.filterTabLabel,
                      activeFilterTab === 'category' && styles.filterTabLabelActive,
                    ]}>
                    Category
                  </Text>
                  {selectedCategory !== 'all' && <View style={styles.tabActiveDot} />}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.filterTabItem,
                    activeFilterTab === 'strain' && styles.filterTabItemActive,
                  ]}
                  onPress={() => setActiveFilterTab('strain')}>
                  <Text
                    style={[
                      styles.filterTabLabel,
                      activeFilterTab === 'strain' && styles.filterTabLabelActive,
                    ]}>
                    Strain
                  </Text>
                  {selectedStrain !== null && <View style={styles.tabActiveDot} />}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.filterTabItem,
                    activeFilterTab === 'price' && styles.filterTabItemActive,
                  ]}
                  onPress={() => setActiveFilterTab('price')}>
                  <Text
                    style={[
                      styles.filterTabLabel,
                      activeFilterTab === 'price' && styles.filterTabLabelActive,
                    ]}>
                    Price & Sort
                  </Text>
                  {(selectedPriceRange !== 'all' || sortBy !== 'default') && (
                    <View style={styles.tabActiveDot} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.filterTabItem,
                    activeFilterTab === 'brand' && styles.filterTabItemActive,
                  ]}
                  onPress={() => setActiveFilterTab('brand')}>
                  <Text
                    style={[
                      styles.filterTabLabel,
                      activeFilterTab === 'brand' && styles.filterTabLabelActive,
                    ]}>
                    Brand
                  </Text>
                  {selectedBrand !== null && <View style={styles.tabActiveDot} />}
                </TouchableOpacity>
              </View>

              <View style={styles.filterContentPane}>
                {activeFilterTab === 'category' && (
                  <ScrollView contentContainerStyle={styles.filterOptionsScroll}>
                    {dynamicCategories.map(cat => {
                      const isSelected = selectedCategory === cat.id;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                          onPress={() => setSelectedCategory(cat.id)}>
                          <Text
                            style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                            {cat.name} ({cat.count})
                          </Text>
                          <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                            {isSelected && <View style={styles.radioDot} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {activeFilterTab === 'strain' && (
                  <ScrollView contentContainerStyle={styles.filterOptionsScroll}>
                    <TouchableOpacity
                      style={[styles.optionRow, selectedStrain === null && styles.optionRowSelected]}
                      onPress={() => setSelectedStrain(null)}>
                      <Text
                        style={[
                          styles.optionLabel,
                          selectedStrain === null && styles.optionLabelSelected,
                        ]}>
                        All Strains
                      </Text>
                      <View
                        style={[
                          styles.radioCircle,
                          selectedStrain === null && styles.radioCircleSelected,
                        ]}>
                        {selectedStrain === null && <View style={styles.radioDot} />}
                      </View>
                    </TouchableOpacity>
                    {availableStrains.map(strain => {
                      const isSelected = selectedStrain === strain;
                      return (
                        <TouchableOpacity
                          key={strain}
                          style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                          onPress={() => setSelectedStrain(strain)}>
                          <Text
                            style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                            {strain}
                          </Text>
                          <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                            {isSelected && <View style={styles.radioDot} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {activeFilterTab === 'price' && (
                  <ScrollView contentContainerStyle={styles.filterOptionsScroll}>
                    <Text style={styles.sectionHeader}>Sort By</Text>
                    {SORT_OPTIONS.map(opt => {
                      const isSelected = sortBy === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                          onPress={() => setSortBy(opt.id)}>
                          <Text
                            style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                            {opt.label}
                          </Text>
                          <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                            {isSelected && <View style={styles.radioDot} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    <Text style={[styles.sectionHeader, { marginTop: 16 }]}>Price Range</Text>
                    {PRICE_RANGES.map(pr => {
                      const isSelected = selectedPriceRange === pr.id;
                      return (
                        <TouchableOpacity
                          key={pr.id}
                          style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                          onPress={() => setSelectedPriceRange(pr.id)}>
                          <Text
                            style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                            {pr.label}
                          </Text>
                          <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                            {isSelected && <View style={styles.radioDot} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {activeFilterTab === 'brand' && (
                  <View style={styles.brandContentContainer}>
                    <View style={styles.brandSearchRow}>
                      <Search size={14} color="#94A3B8" />
                      <TextInput
                        style={styles.brandSearchInput}
                        placeholder="Find a brand..."
                        placeholderTextColor="#94A3B8"
                        value={brandSearchQuery}
                        onChangeText={setBrandSearchQuery}
                      />
                    </View>
                    <ScrollView contentContainerStyle={styles.filterOptionsScroll}>
                      <TouchableOpacity
                        style={[
                          styles.optionRow,
                          selectedBrand === null && styles.optionRowSelected,
                        ]}
                        onPress={() => setSelectedBrand(null)}>
                        <Text
                          style={[
                            styles.optionLabel,
                            selectedBrand === null && styles.optionLabelSelected,
                          ]}>
                          All Brands
                        </Text>
                        <View
                          style={[
                            styles.radioCircle,
                            selectedBrand === null && styles.radioCircleSelected,
                          ]}>
                          {selectedBrand === null && <View style={styles.radioDot} />}
                        </View>
                      </TouchableOpacity>
                      {filteredBrands.map(brand => {
                        const isSelected = selectedBrand === brand;
                        return (
                          <TouchableOpacity
                            key={brand}
                            style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                            onPress={() => setSelectedBrand(brand)}>
                            <Text
                              style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                              {brand}
                            </Text>
                            <View
                              style={[
                                styles.radioCircle,
                                isSelected && styles.radioCircleSelected,
                              ]}>
                              {isSelected && <View style={styles.radioDot} />}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>

            {/* Modal Footer */}
            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 20) + 8 },
              ]}>
              <TouchableOpacity
                style={styles.applyFilterBtn}
                onPress={() => setIsFilterModalOpen(false)}
                activeOpacity={0.85}>
                <Text style={styles.applyFilterBtnText}>Apply</Text>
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
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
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
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: '#0166dc',
    borderColor: '#0166dc',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#0F172A',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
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
    backgroundColor: '#0166dc',
    borderColor: '#0166dc',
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
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  resetInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetInlineText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  emptyResetBtn: {
    marginTop: 12,
    backgroundColor: '#0166dc',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyResetText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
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
    height: '75%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalResetBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modalResetText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    flex: 1,
    flexDirection: 'row',
  },
  filterTabsSidebar: {
    width: 115,
    backgroundColor: '#F8FAFC',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    paddingTop: 8,
  },
  filterTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterTabItemActive: {
    backgroundColor: '#FFFFFF',
    borderRightWidth: 3,
    borderRightColor: '#0166dc',
  },
  filterTabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTabLabelActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  tabActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0166dc',
  },
  filterContentPane: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  filterOptionsScroll: {
    padding: 14,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 4,
  },
  optionRowSelected: {
    backgroundColor: '#EFF6FF',
  },
  optionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginRight: 8,
  },
  optionLabelSelected: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#1D4ED8',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1D4ED8',
  },
  brandContentContainer: {
    flex: 1,
  },
  brandSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 10,
    paddingHorizontal: 10,
    height: 36,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  brandSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    paddingVertical: 0,
  },
  modalFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  applyFilterBtn: {
    backgroundColor: '#0166dc',
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyFilterBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
