import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Modal,
  ScrollView,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Sparkles,
  Plus,
  X,
  Check,
  SlidersHorizontal,
  RotateCcw,
  Scale,
  ImageOff,
} from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { BASE_URL, API_ENDPOINTS, resolveImageUrl } from '../config/api';
import { Product } from '../store/productStore';
import { useCartStore } from '../store/cartStore';
import { useProductDetailStore } from '../store/productDetailStore';
import { useProfileStore } from '../store/profileStore';
import PriceGate from '../components/PriceGate';
import { getProductWeightDisplay } from '../utils/cannabisLimit';
import DynamicBannerSlider from '../components/DynamicBannerSlider';
import { resolveCategoryVectorIcon } from '../components/CategoryVectorIcons';
import ScreenHeader from '../components/ScreenHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = 12;
const CARD_GAP = 10;
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - CARD_GAP) / 2;

export interface CatalogCategoryItem {
  id: string;
  name: string;
  backendName: string;
  icon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

export interface CategoryCatalogProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  categories: CatalogCategoryItem[];
  allCategoryBackendQuery: string;
  allCategoryLabel: string;
  accentColor?: string;
  showCannabisLimitBar?: boolean;
  bannerPlacement?: 'cannabis' | 'nicotine';
}

type FilterTab = 'category' | 'strain' | 'price' | 'brand' | 'weight';
type PriceRange = 'all' | 'under-25' | '25-50' | '50-100' | 'above-100';
type SortOption = 'default' | 'price-asc' | 'price-desc' | 'thc-asc';

const PRICE_RANGE_OPTIONS: { id: PriceRange; label: string; min?: number; max?: number }[] = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-25', label: 'Under $25', min: 0, max: 25 },
  { id: '25-50', label: '$25 - $50', min: 25, max: 50 },
  { id: '50-100', label: '$50 - $100', min: 50, max: 100 },
  { id: 'above-100', label: '$100+', min: 100 },
];

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'default', label: 'Featured / Default' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'thc-asc', label: 'THC: Low to High' },
];

const ProductCardSkeleton = ({ pulseAnim }: { pulseAnim: Animated.Value }) => (
  <Animated.View style={[styles.productCard, { opacity: pulseAnim }]}>
    <View style={styles.skeletonImage} />
    <View style={styles.cardDetails}>
      <View style={styles.brandRow}>
        <View style={styles.skeletonBrand} />
        <View style={styles.skeletonWeight} />
      </View>
      <View style={styles.skeletonTitleLine1} />
      <View style={styles.skeletonTitleLine2} />
      <View style={styles.skeletonSpecs} />
      <View style={styles.priceRow}>
        <View style={styles.skeletonPrice} />
        <View style={styles.skeletonAddBtn} />
      </View>
    </View>
  </Animated.View>
);

export default function CategoryCatalogScreen({
  title,
  categories,
  allCategoryBackendQuery,
  allCategoryLabel,
  accentColor = '#0166dc',
  showCannabisLimitBar,
  bannerPlacement,
}: CategoryCatalogProps) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  // ── Local State (Primitive hooks first) ──────────────────────
  const [bannerRefreshTrigger, setBannerRefreshTrigger] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<CatalogCategoryItem>({
    id: 'all',
    name: allCategoryLabel,
    backendName: allCategoryBackendQuery,
    icon: Sparkles,
  });
  const [selectedStrain, setSelectedStrain] = useState<string | null>(null);
  const [backendStrains, setBackendStrains] = useState<string[]>([]);
  const [backendBrands, setBackendBrands] = useState<string[]>([]);
  const [availableBackendCategories, setAvailableBackendCategories] = useState<string[] | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedPriceRange, setSelectedPriceRange] = useState<PriceRange>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(false);
  const [availableWeights, setAvailableWeights] = useState<number[]>([]);
  const [selectedWeights, setSelectedWeights] = useState<number[]>([]);
  const [minWeight, setMinWeight] = useState<string>('');
  const [maxWeight, setMaxWeight] = useState<string>('');
  const [weightsLoading, setWeightsLoading] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [addedPopupId, setAddedPopupId] = useState<string | null>(null);
  const [iconFilters, setIconFilters] = useState<
    { key: string; label: string; icon_key?: string; custom_icon_url?: string }[] | null
  >(null);

  // ── Pulse Animation for Skeletons ────────────────────────────
  const pulseAnim = React.useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.9,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Filter Modal State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTab>('category');
  const [brandSearchQuery, setBrandSearchQuery] = useState<string>('');

  // ── Memoized Category List (excludes categories with 0 products) ──
  const allCategoryItem = useMemo<CatalogCategoryItem>(() => ({
    id: 'all',
    name: allCategoryLabel,
    backendName: allCategoryBackendQuery,
    icon: Sparkles,
  }), [allCategoryLabel, allCategoryBackendQuery]);

  const fullCategoryList = useMemo<CatalogCategoryItem[]>(() => {
    // Filter categories: only show if category actually has products
    const filteredCategories = categories.filter(cat => {
      // 1. Check against backend meta categories (hasImage=true)
      if (availableBackendCategories && availableBackendCategories.length > 0) {
        const availableSet = new Set(
          availableBackendCategories.map(c => c.trim().toLowerCase()),
        );
        const backendNames = cat.backendName
          .split(',')
          .map(s => s.trim().toLowerCase());

        const matchesBackend = backendNames.some(name =>
          availableSet.has(name) || availableSet.has(name.replace(/-/g, ' ')),
        );
        if (matchesBackend) return true;
      }

      // 2. Also check if any currently loaded product has this category
      if (products && products.length > 0) {
        const backendNames = cat.backendName
          .split(',')
          .map(s => s.trim().toLowerCase());

        const matchesProduct = products.some(p => {
          if (!p.category) return false;
          const pCat = p.category.trim().toLowerCase();
          return backendNames.includes(pCat);
        });
        if (matchesProduct) return true;
      }

      // If backend categories list has finished loading and no match was found, exclude it
      if (availableBackendCategories !== null) {
        return false;
      }

      // While initial load is in progress, show all
      return true;
    });

    return [allCategoryItem, ...filteredCategories];
  }, [allCategoryItem, categories, availableBackendCategories, products]);

  // ── Zustand Stores ───────────────────────────────────────────
  const cartItemCount = useCartStore(state => state.totalCount);
  const totalCannabisGrams = useCartStore(state => state.totalCannabisGrams);
  const cannabisMaxGrams = useCartStore(state => state.cannabisMaxGrams);
  const isCannabisLimitExceeded = useCartStore(state => state.isCannabisLimitExceeded);
  const addToCart = useCartStore(state => state.addToCart);
  const openCart = useCartStore(state => state.openCart);
  const openDetail = useProductDetailStore(state => state.openDetail);
  const isLoggedIn = useProfileStore(state => state.isLoggedIn);
  const openProfile = useProfileStore(state => state.openProfile);

  // Load latest storefront public settings on focus & clear filters when leaving screen
  useFocusEffect(
    useCallback(() => {
      useCartStore.getState().fetchPublicSettings();
      return () => {
        setSelectedCategory(allCategoryItem);
        setSelectedStrain(null);
        setSelectedBrand(null);
        setSelectedBrands([]);
        setSelectedCategoryIds([]);
        setSelectedPriceRange('all');
        setMinPrice('');
        setMaxPrice('');
        setOnSaleOnly(false);
        setSortBy('default');
        setSearchQuery('');
        setBrandSearchQuery('');
        setIsFilterModalOpen(false);
      };
    }, [allCategoryItem]),
  );

  // Fetch backend-configured category icon filters
  useEffect(() => {
    let isMounted = true;
    const pageType =
      bannerPlacement || (title?.toLowerCase() === 'cannabis' ? 'cannabis' : 'nicotine');
    fetch(`${BASE_URL}/api/products/icon-filters?pageType=${encodeURIComponent(pageType)}`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        if (data && data.success && Array.isArray(data.filters)) {
          setIconFilters(
            data.filters.map((f: any) => ({
              key: f.category_key,
              label: f.label,
              icon_key: f.icon_key,
              custom_icon_url: f.custom_icon_url,
            })),
          );
        } else {
          setIconFilters(null);
        }
      })
      .catch(() => {
        if (isMounted) setIconFilters(null);
      });
    return () => {
      isMounted = false;
    };
  }, [bannerPlacement, title]);

  // Fetch all available brands for this collection (matching web frontend getBrandsApi)
  useEffect(() => {
    let isMounted = true;
    const params = new URLSearchParams({
      category: allCategoryBackendQuery,
      hasImageOrInStock: 'true',
      inStock: 'true',
    });
    fetch(`${BASE_URL}/api/products/meta/brands?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        const list = Array.isArray(data?.brands)
          ? data.brands
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
          ? data
          : [];
        if (list.length > 0) {
          setBackendBrands(
            list
              .map((b: any) => (typeof b === 'string' ? b.trim() : String(b?.brand || b?.name || '').trim()))
              .filter(Boolean),
          );
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [allCategoryBackendQuery]);

  // ── Cannabis Legal Limit Calculation (Dynamic via backend settings) ──
  const isCannabisScreen = Boolean(
    showCannabisLimitBar || title?.toLowerCase() === 'cannabis',
  );
  const remainingCannabis = Math.max(0, cannabisMaxGrams - totalCannabisGrams);
  const excessCannabis = Math.max(0, totalCannabisGrams - cannabisMaxGrams);
  const cannabisProgressPercent = Math.min(
    100,
    (totalCannabisGrams / cannabisMaxGrams) * 100,
  );
  const showFloatingCannabisBar = isCannabisScreen && totalCannabisGrams > 0;

  // Fetch distinct weights dynamically for Cannabis screen (matching web frontend getWeightsApi)
  useEffect(() => {
    if (!isCannabisScreen) return;
    let isMounted = true;
    setWeightsLoading(true);
    const activeCatQuery =
      selectedCategoryIds.length > 0
        ? selectedCategoryIds
            .map(id => categories.find(c => c.id === id)?.backendName)
            .filter(Boolean)
            .join(',')
        : selectedCategory.id !== 'all'
        ? selectedCategory.backendName
        : allCategoryBackendQuery;
    const params = new URLSearchParams({
      category: activeCatQuery || allCategoryBackendQuery,
      hasImageOrInStock: 'true',
      inStock: 'true',
    });
    if (onSaleOnly) {
      params.append('onSale', 'true');
    }
    fetch(`${BASE_URL}/api/products/meta/weights?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        const list = Array.isArray(data?.weights) ? data.weights : [];
        const numeric = list
          .map((w: any) => Number(w))
          .filter((n: number) => Number.isFinite(n) && n >= 0);
        setAvailableWeights(numeric);
        setSelectedWeights(prev => {
          const filtered = prev.filter(w => numeric.includes(w));
          return filtered.length !== prev.length ? filtered : prev;
        });
      })
      .catch(() => {
        if (isMounted) setAvailableWeights([]);
      })
      .finally(() => {
        if (isMounted) setWeightsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isCannabisScreen, selectedCategoryIds, selectedCategory, allCategoryBackendQuery, onSaleOnly]);

  // ── Navigation ───────────────────────────────────────────────
  const handleBack = () => {
    try {
      if (navigation?.navigate) {
        navigation.navigate('Home');
        return;
      }
      if (navigation?.jumpTo) {
        navigation.jumpTo('Home');
        return;
      }
      const parent = navigation?.getParent?.();
      if (parent?.navigate) {
        parent.navigate('Home');
        return;
      }
      if (navigation?.goBack) {
        navigation.goBack();
      }
    } catch (err) {
      console.warn('Catalog back navigation error:', err);
    }
  };

  // ── Reset Filters when navigating away or switching main tab ─
  const flatListRef = React.useRef<FlatList<Product>>(null);
  useFocusEffect(
    useCallback(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      if (bannerPlacement) {
        setBannerRefreshTrigger(prev => prev + 1);
      }
      return () => {
        setSearchQuery('');
        setIsFilterModalOpen(false);
        setSelectedWeights([]);
        setMinWeight('');
        setMaxWeight('');
        setOnSaleOnly(false);
      };
    }, [bannerPlacement])
  );

  // Debounced search query for server-side lookup
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const [isSearchPending, setIsSearchPending] = useState(false);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setDebouncedSearchQuery('');
      setIsSearchPending(false);
      return;
    }
    if (searchQuery.trim() !== debouncedSearchQuery.trim()) {
      setIsSearchPending(true);
    }
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery, debouncedSearchQuery]);

  // ── Fetch products from backend ──────────────────────────────
  const fetchRequestIdRef = React.useRef(0);
  const fetchProducts = useCallback(async (
    backendCategory: string,
    isRefresh = false,
    search?: string,
  ) => {
    const requestId = ++fetchRequestIdRef.current;
    const isSearchQuery = Boolean(search && search.trim());
    if (isSearchQuery) {
      setIsSearchPending(true);
    }
    if (isRefresh) {
      setIsRefreshing(true);
    } else if (!isSearchQuery) {
      setIsLoading(true);
    }

    try {
      const params = new URLSearchParams();
      if (backendCategory) {
        params.append('category', backendCategory);
      }
      if (search && search.trim()) {
        params.append('search', search.trim());
      }
      if (onSaleOnly) {
        params.append('onSale', 'true');
      }
      if (isCannabisScreen && selectedWeights.length > 0) {
        params.append('weight', selectedWeights.join(','));
      }
      if (isCannabisScreen && minWeight.trim() !== '') {
        params.append('minWeight', minWeight.trim());
      }
      if (isCannabisScreen && maxWeight.trim() !== '') {
        params.append('maxWeight', maxWeight.trim());
      }
      params.append('hasImageOrInStock', 'true');
      params.append('inStock', 'true');
      params.append('sortBy', 'created_at');
      params.append('sortOrder', 'DESC');
      params.append('limit', search && search.trim() ? '100' : '150');

      const url = `${API_ENDPOINTS.products}?${params.toString()}`;
      const res = await fetch(url);
      const json = await res.json();
      const list: Product[] = Array.isArray(json)
        ? json
        : Array.isArray(json?.products)
        ? json.products
        : Array.isArray(json?.data)
        ? json.data
        : [];
      if (requestId !== fetchRequestIdRef.current) return;
      console.log('total product count', title, json?.total ?? list.length, `(loaded: ${list.length})`);
      setTotalCount(Number(json?.total ?? list.length));
      setProducts(list);
    } catch (err) {
      if (requestId !== fetchRequestIdRef.current) return;
      console.warn(`Failed to fetch products for ${title}:`, err);
    } finally {
      if (requestId === fetchRequestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsSearchPending(false);
      }
    }
  }, [title, onSaleOnly, isCannabisScreen, selectedWeights, minWeight, maxWeight]);

  const isSearchActive =
    isSearchPending ||
    (searchQuery.trim() !== '' && searchQuery.trim() !== debouncedSearchQuery.trim());

  useEffect(() => {
    fetchProducts(selectedCategory.backendName, false, debouncedSearchQuery);
  }, [selectedCategory, debouncedSearchQuery, fetchProducts]);

  // ── Fetch Strains from backend API meta endpoint ─────────────
  useEffect(() => {
    let isMounted = true;
    fetch(`${API_ENDPOINTS.products}/meta/strains`)
      .then(res => res.json())
      .then(data => {
        if (isMounted && Array.isArray(data?.strains)) {
          setBackendStrains(
            data.strains.filter(
              (s: string) => s && s.toLowerCase() !== 'none' && s.toLowerCase() !== 'null',
            ),
          );
        }
      })
      .catch(err => {
        console.warn('Could not fetch backend strains:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // ── Fetch Available Categories from backend API meta endpoint (hasImageOrInStock=true) ─
  useEffect(() => {
    let isMounted = true;
    fetch(`${API_ENDPOINTS.categories}?hasImageOrInStock=true&inStock=true`)
      .then(res => res.json())
      .then(data => {
        if (isMounted && Array.isArray(data?.categories)) {
          setAvailableBackendCategories(data.categories);
        }
      })
      .catch(err => {
        console.warn('Could not fetch backend categories:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = () => {
    fetchProducts(selectedCategory.backendName, true, debouncedSearchQuery);
    if (bannerPlacement) {
      setBannerRefreshTrigger(prev => prev + 1);
    }
  };

  // ── Extract Available Strains dynamically from backend + products ──
  const availableStrains = useMemo(() => {
    const strainSet = new Set<string>();

    // 1. Add strains from backend API response (e.g. Hybrid, Indica, Sativa, Blend, CBD...)
    backendStrains.forEach(s => {
      if (s && typeof s === 'string') {
        const clean = s.trim();
        if (clean && clean.toLowerCase() !== 'none' && clean.toLowerCase() !== 'others') {
          strainSet.add(clean);
        }
      }
    });

    // 2. Discover any distinct strains directly from loaded products
    products.forEach(p => {
      if (p.strain && typeof p.strain === 'string') {
        const clean = p.strain.trim();
        if (
          clean &&
          clean.toLowerCase() !== 'none' &&
          clean.toLowerCase() !== 'null' &&
          clean.toLowerCase() !== 'others'
        ) {
          strainSet.add(clean);
        }
      }
    });

    // 3. Guarantee canonical strains if list is empty
    if (strainSet.size === 0) {
      strainSet.add('Hybrid');
      strainSet.add('Indica');
      strainSet.add('Sativa');
    }

    const list = Array.from(strainSet);
    const priority = ['Hybrid', 'Indica', 'Sativa'];
    return list.sort((a, b) => {
      const idxA = priority.findIndex(p => p.toLowerCase() === a.toLowerCase());
      const idxB = priority.findIndex(p => p.toLowerCase() === b.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [backendStrains, products]);

  // ── Extract Available Brands dynamically ─────────────────────
  const availableBrands = useMemo(() => {
    const brandsSet = new Set<string>(backendBrands);
    products.forEach(p => {
      if (p.brand && typeof p.brand === 'string') {
        const clean = p.brand.trim();
        if (clean) brandsSet.add(clean);
      }
    });
    return Array.from(brandsSet).sort((a, b) => a.localeCompare(b));
  }, [backendBrands, products]);

  const filteredBrandsList = useMemo(() => {
    if (!brandSearchQuery.trim()) return availableBrands;
    const q = brandSearchQuery.toLowerCase().trim();
    return availableBrands.filter(b => b.toLowerCase().includes(q));
  }, [availableBrands, brandSearchQuery]);

  // ── Client-side Filter & Sort Pipeline ───────────────────────
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // 1. Search Query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(p => {
        const name = p.product_name?.toLowerCase() || '';
        const brand = p.brand?.toLowerCase() || '';
        const sku = p.sku?.toLowerCase() || '';
        const cat = p.category?.toLowerCase() || '';
        const pk = String(p.pk || '').toLowerCase();
        return name.includes(q) || brand.includes(q) || sku.includes(q) || cat.includes(q) || pk.includes(q);
      });
    }

    // 2. Strain filter (Hybrid, Indica, Sativa...)
    if (selectedStrain) {
      result = result.filter(
        p => p.strain && p.strain.trim().toLowerCase() === selectedStrain.trim().toLowerCase(),
      );
    }

    // 3. Brand filter (supports multi-select checkboxes)
    if (selectedBrands.length > 0) {
      result = result.filter(p => p.brand && selectedBrands.includes(p.brand.trim()));
    } else if (selectedBrand) {
      result = result.filter(p => p.brand?.trim() === selectedBrand);
    }

    // 4. Price range filter
    if (selectedPriceRange !== 'all') {
      const range = PRICE_RANGE_OPTIONS.find(r => r.id === selectedPriceRange);
      if (range) {
        result = result.filter(p => {
          const price = parseFloat(p.retail_price || '0');
          if (range.min !== undefined && price < range.min) return false;
          if (range.max !== undefined && price > range.max) return false;
          return true;
        });
      }
    }

    const minVal = parseFloat(minPrice);
    const maxVal = parseFloat(maxPrice);
    if (!isNaN(minVal) && minVal >= 0) {
      result = result.filter(p => parseFloat(p.retail_price || '0') >= minVal);
    }
    if (!isNaN(maxVal) && maxVal > 0) {
      result = result.filter(p => parseFloat(p.retail_price || '0') <= maxVal);
    }

    if (onSaleOnly) {
      result = result.filter(p => {
        const hasDiscount =
          p.discounted_price !== undefined &&
          p.discounted_price !== null &&
          String(p.discounted_price).trim() !== '';
        return (p.on_sale === 1 || p.on_sale === true) && hasDiscount;
      });
    }

    // 5. Sort
    if (sortBy === 'price-asc') {
      result.sort((a, b) => parseFloat(a.retail_price || '0') - parseFloat(b.retail_price || '0'));
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => parseFloat(b.retail_price || '0') - parseFloat(a.retail_price || '0'));
    } else if (sortBy === 'thc-asc') {
      result.sort((a, b) => {
        const valA = parseFloat(a.thC_LEVEL || '0');
        const valB = parseFloat(b.thC_LEVEL || '0');
        return (isNaN(valA) ? 0 : valA) - (isNaN(valB) ? 0 : valB);
      });
    }

    return result;
  }, [products, searchQuery, selectedStrain, selectedBrand, selectedBrands, selectedPriceRange, minPrice, maxPrice, onSaleOnly, sortBy]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategoryIds.length > 0) count += selectedCategoryIds.length;
    else if (selectedCategory.id !== 'all') count++;
    if (selectedStrain) count++;
    if (selectedBrands.length > 0) count += selectedBrands.length;
    else if (selectedBrand) count++;
    if (selectedPriceRange !== 'all' || minPrice.trim() !== '' || maxPrice.trim() !== '') count++;
    if (onSaleOnly) count++;
    if (isCannabisScreen && (selectedWeights.length > 0 || minWeight.trim() !== '' || maxWeight.trim() !== '')) {
      count += selectedWeights.length + (minWeight.trim() !== '' || maxWeight.trim() !== '' ? 1 : 0);
    }
    if (sortBy !== 'default') count++;
    return count;
  }, [selectedCategory, selectedCategoryIds, selectedStrain, selectedBrand, selectedBrands, selectedPriceRange, minPrice, maxPrice, onSaleOnly, isCannabisScreen, selectedWeights, minWeight, maxWeight, sortBy]);

  const handleResetFilters = () => {
    setSelectedCategory(allCategoryItem);
    setSelectedCategoryIds([]);
    setSelectedStrain(null);
    setSelectedBrand(null);
    setSelectedBrands([]);
    setSelectedPriceRange('all');
    setMinPrice('');
    setMaxPrice('');
    setOnSaleOnly(false);
    setSelectedWeights([]);
    setMinWeight('');
    setMaxWeight('');
    setSortBy('default');
    setBrandSearchQuery('');
  };

  const openFilterWithTab = (tab: FilterTab) => {
    setActiveFilterTab(tab);
    setIsFilterModalOpen(true);
  };

  const handleAddToCart = (product: Product) => {
    if (!isLoggedIn) {
      openProfile('login');
      return;
    }
    addToCart(product, 1, false);
    const id = product.pk || product.sku;
    setAddedPopupId(id);
    setTimeout(() => {
      setAddedPopupId(prev => (prev === id ? null : prev));
    }, 1200);
  };

  const getPricePillLabel = () => {
    if (selectedPriceRange !== 'all') {
      const match = PRICE_RANGE_OPTIONS.find(r => r.id === selectedPriceRange);
      return match ? match.label : 'Price';
    }
    if (sortBy === 'price-asc') return 'Low-to-High';
    if (sortBy === 'price-desc') return 'High-to-Low';
    if (sortBy === 'thc-asc') return 'Low THC';
    return 'All Prices';
  };

  // ── Product Item Card ────────────────────────────────────────
  const renderProductItem = ({ item }: { item: Product }) => {
    const isAdded = addedPopupId === (item.pk || item.sku);
    const rawStrain = item.strain;
    const isNoneStrain =
      !rawStrain ||
      typeof rawStrain !== 'string' ||
      rawStrain.trim().toLowerCase() === 'none' ||
      rawStrain.trim().toLowerCase() === 'null' ||
      rawStrain.trim().toLowerCase() === 'n/a';
    const strain = isNoneStrain ? null : rawStrain.trim();
    const isNicotineCatalog = title?.toLowerCase().includes('nicotine');
    const showStrainBadge = !isNicotineCatalog && Boolean(strain);

    // 1) Indica: Blue, Hybrid: Black, Sativa: Red
    let strainBadgeStyle = styles.hybridBadge;
    let strainTextStyle = styles.hybridText;
    let strainDotStyle = styles.hybridDot;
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
      }
    }

    const priceNum = parseFloat(item.retail_price || '0');
    const rawQty =
      item.qty_available !== undefined && item.qty_available !== null
        ? parseFloat(String(item.qty_available))
        : 99;

    return (
      <View style={styles.productCard}>
        <TouchableOpacity
          style={styles.imageContainer}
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

          {/* 2) Highlighted Strain Badge */}
          {showStrainBadge ? (
            <View style={[styles.strainBadge, strainBadgeStyle]}>
              <View style={[styles.strainDot, strainDotStyle]} />
              <Text style={[styles.strainText, strainTextStyle]}>{strain}</Text>
            </View>
          ) : null}

          {/* Sale Badge */}
          {(() => {
            const rawDiscount =
              item.discounted_price !== undefined && item.discounted_price !== null
                ? parseFloat(String(item.discounted_price))
                : NaN;
            const isItemOnSale =
              (item.on_sale === 1 || item.on_sale === true) &&
              item.discounted_price !== undefined &&
              item.discounted_price !== null &&
              String(item.discounted_price).trim() !== '';
            if (!isItemOnSale) return null;
            const discountPct =
              !isNaN(rawDiscount) && priceNum > 0 && rawDiscount < priceNum
                ? Math.round(((priceNum - rawDiscount) / priceNum) * 100)
                : 0;
            return (
              <View
                style={{
                  position: 'absolute',
                  top: showStrainBadge ? 32 : 8,
                  left: 8,
                  backgroundColor: '#E11D48',
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderRadius: 999,
                  zIndex: 5,
                }}>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 9,
                    fontWeight: '800',
                    letterSpacing: 0.3,
                  }}>
                  {discountPct > 0 ? `SALE -${discountPct}%` : 'SALE'}
                </Text>
              </View>
            );
          })()}

          {/* Top-Right: Stock badge if low stock */}
          {rawQty <= 0 ? (
            <View style={[styles.stockBadge, styles.stockBadgeSoldOut]}>
              <Text style={styles.stockBadgeText}>SOLD OUT</Text>
            </View>
          ) : rawQty <= 5 ? (
            <View style={styles.stockBadge}>
              <Text style={styles.stockBadgeText}>{Math.round(rawQty)} LEFT</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {/* 3) Card Details & UI */}
        <View style={styles.cardDetails}>
          {/* Brand & Weight Header */}
          <View style={styles.brandRow}>
            <Text style={styles.brandText} numberOfLines={1}>
              {item.brand?.trim() || 'PHARSYDE'}
            </Text>
            {getProductWeightDisplay(item) ? (
              <View style={styles.weightBadge}>
                <Text style={styles.weightBadgeText}>
                  {getProductWeightDisplay(item)}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Product Title */}
          <TouchableOpacity activeOpacity={0.8} onPress={() => openDetail(item)}>
            <Text style={styles.productName} numberOfLines={2}>
              {item.product_name}
            </Text>
          </TouchableOpacity>

          {/* Key Specs: THC / Category */}
          <View style={styles.specsRow}>
            {parseFloat(item.thC_LEVEL || '0') > 0 ? (
              <View style={styles.thcBadge}>
                <Text style={styles.thcBadgeLabel}>THC</Text>
                <Text style={styles.thcBadgeValue}>{parseFloat(item.thC_LEVEL || '0').toFixed(1)}%</Text>
              </View>
            ) : (
              <View style={styles.categoryBadgePill}>
                <Text style={styles.categoryTag} numberOfLines={1}>
                  {item.category || title}
                </Text>
              </View>
            )}
          </View>

          {/* Pricing & Add to Cart Action Bar */}
          <View style={styles.priceRow}>
            <PriceGate compact>
              <View style={styles.priceWrap}>
                <Text style={styles.priceText}>
                  ${priceNum.toFixed(2)}
                </Text>
                <Text style={styles.priceCurrency}>CAD</Text>
              </View>
            </PriceGate>

            <TouchableOpacity
              style={[styles.addBtn, isAdded && styles.addBtnSuccess]}
              onPress={() => handleAddToCart(item)}
              activeOpacity={0.85}>
              {isAdded ? (
                <Check size={16} color="#FFFFFF" strokeWidth={3} />
              ) : (
                <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const displayCategoryIcons = useMemo(() => {
    if (iconFilters !== null) {
      return iconFilters.map(f => {
        const isAll = f.key === 'All';
        const matched = fullCategoryList.find(
          c =>
            (isAll && c.id === 'all') ||
            c.backendName.toLowerCase() === f.key.toLowerCase() ||
            c.name.toLowerCase() === f.label.toLowerCase(),
        );
        return {
          key: f.key,
          label: f.label,
          custom_icon_url: f.custom_icon_url,
          VectorIcon: resolveCategoryVectorIcon(f.icon_key, f.key),
          catalogItem:
            matched || {
              id: isAll ? 'all' : f.key,
              name: f.label,
              backendName: isAll ? allCategoryBackendQuery : f.key,
              icon: Sparkles,
            },
        };
      });
    }
    return fullCategoryList.map(cat => ({
      key: cat.id === 'all' ? 'All' : cat.backendName,
      label: cat.name,
      custom_icon_url: undefined as string | undefined,
      VectorIcon: resolveCategoryVectorIcon(undefined, cat.id === 'all' ? 'All' : cat.backendName),
      catalogItem: cat,
    }));
  }, [iconFilters, fullCategoryList, allCategoryBackendQuery]);

  const renderScrollHeader = () => (
    <View style={styles.scrollHeaderWrap}>
      {/* ── Banner Slider (right below Search Section, if available) ── */}
      {bannerPlacement ? (
        <DynamicBannerSlider
          placement={bannerPlacement}
          refreshTrigger={bannerRefreshTrigger}
          horizontalPadding={0}
          containerWidth={SCREEN_WIDTH - HORIZONTAL_PADDING * 2}
          bannerHeight={215}
          borderRadius={16}
          marginBottom={14}
        />
      ) : null}

      {/* ── Category Icons Strip (Blue Circular Gradient UI) ── */}
      {displayCategoryIcons.length > 0 && (
        <View style={styles.categoryIconSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryIconScroll}>
            {displayCategoryIcons.map(item => {
              const VectorIcon = item.VectorIcon;
              const isAll = item.catalogItem.id === 'all';
              const isSelected = isAll
                ? selectedCategory.id === 'all'
                : selectedCategory.id === item.catalogItem.id ||
                  selectedCategory.backendName.toLowerCase() ===
                    item.catalogItem.backendName.toLowerCase();
              return (
                <TouchableOpacity
                  key={item.key}
                  style={styles.categoryIconItem}
                  onPress={() => setSelectedCategory(item.catalogItem)}
                  activeOpacity={0.8}>
                  <View
                    style={[
                      styles.categoryIconRing,
                      isSelected && styles.categoryIconRingActive,
                    ]}>
                    <View style={styles.categoryIconCircle}>
                      <Svg
                        width={62}
                        height={62}
                        viewBox="0 0 62 62"
                        style={StyleSheet.absoluteFill}>
                        <Defs>
                          <RadialGradient id="catBlueGrad" cx="35%" cy="25%" r="70%">
                            <Stop offset="0%" stopColor="#38bdf8" />
                            <Stop offset="55%" stopColor="#0166dc" />
                            <Stop offset="100%" stopColor="#004299" />
                          </RadialGradient>
                        </Defs>
                        <Circle cx="31" cy="31" r="31" fill="url(#catBlueGrad)" />
                      </Svg>
                      {item.custom_icon_url && resolveImageUrl(item.custom_icon_url) ? (
                        <Image
                          source={{ uri: resolveImageUrl(item.custom_icon_url) || undefined }}
                          style={styles.categoryCustomIcon}
                          resizeMode="contain"
                        />
                      ) : (
                        <VectorIcon size={34} />
                      )}
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.categoryIconLabel,
                      isSelected && styles.categoryIconLabelActive,
                    ]}
                    numberOfLines={2}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Product Count Bar (Above Product Cards, Right-Aligned) ── */}
      <View style={styles.productCountRow}>
        {activeFiltersCount > 0 ? (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetFilters}
            activeOpacity={0.7}>
            <RotateCcw size={12} color="#EF4444" strokeWidth={2} />
            <Text style={styles.resetButtonText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        <Text style={styles.productCountText}>
          {selectedStrain ||
          selectedBrand ||
          selectedBrands.length > 0 ||
          selectedPriceRange !== 'all' ||
          minPrice.trim() !== '' ||
          maxPrice.trim() !== '' ||
          onSaleOnly ||
          searchQuery.trim()
            ? filteredProducts.length
            : totalCount || filteredProducts.length}{' '}
          products
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <ScreenHeader
        title={title}
        onBackPress={handleBack}
        onRightPress={openCart}
        cartCount={cartItemCount}
      />

      {/* ── 2. Search Bar with Filter Icon on Right ────────────── */}
      <View style={styles.searchFilterRow}>
        <View style={styles.searchContainer}>
          <Search size={18} color="#64748B" strokeWidth={2.2} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${title}...`}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {isSearchActive ? (
            <ActivityIndicator size="small" color="#0166dc" style={{ marginRight: 4 }} />
          ) : searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color="#64748B" />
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

      {/* ── 3 & 4. Scrollable Banner -> Category Icons -> Product Cards ── */}
      {isLoading && products.length === 0 ? (
        <ScrollView
          contentContainerStyle={[
            styles.productsListContent,
            showFloatingCannabisBar && styles.productsListContentWithBar,
          ]}
          showsVerticalScrollIndicator={false}>
          {renderScrollHeader()}
          <View style={styles.productRow}>
            <ProductCardSkeleton pulseAnim={pulseAnim} />
            <ProductCardSkeleton pulseAnim={pulseAnim} />
          </View>
          <View style={styles.productRow}>
            <ProductCardSkeleton pulseAnim={pulseAnim} />
            <ProductCardSkeleton pulseAnim={pulseAnim} />
          </View>
          <View style={styles.productRow}>
            <ProductCardSkeleton pulseAnim={pulseAnim} />
            <ProductCardSkeleton pulseAnim={pulseAnim} />
          </View>
        </ScrollView>
      ) : (
        <FlatList
          ref={flatListRef}
          data={filteredProducts}
          keyExtractor={item => item.pk || item.sku || item.product_name}
          renderItem={renderProductItem}
          numColumns={2}
          columnWrapperStyle={styles.productRow}
          contentContainerStyle={[
            styles.productsListContent,
            showFloatingCannabisBar && styles.productsListContentWithBar,
          ]}
          showsVerticalScrollIndicator={false}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={renderScrollHeader()}
          ListEmptyComponent={
            isSearchActive || isLoading ? (
              <View style={styles.searchSkeletonWrapper}>
                <View style={styles.searchLoadingHeader}>
                  <ActivityIndicator size="small" color="#0166dc" />
                  <Text style={styles.searchLoadingText}>
                    {searchQuery.trim()
                      ? `Searching for "${searchQuery.trim()}"...`
                      : 'Loading products...'}
                  </Text>
                </View>
                <View style={styles.productRow}>
                  <ProductCardSkeleton pulseAnim={pulseAnim} />
                  <ProductCardSkeleton pulseAnim={pulseAnim} />
                </View>
                <View style={styles.productRow}>
                  <ProductCardSkeleton pulseAnim={pulseAnim} />
                  <ProductCardSkeleton pulseAnim={pulseAnim} />
                </View>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyEmoji}>📦</Text>
                <Text style={styles.emptyTitle}>No Products Found</Text>
                <Text style={styles.emptySub}>
                  {searchQuery || activeFiltersCount > 0
                    ? `No items match" or selected filters.`
                    : 'No items currently available in this category.'}
                </Text>
                {(searchQuery || activeFiltersCount > 0) && (
                  <TouchableOpacity
                    style={styles.clearFiltersBtn}
                    onPress={() => {
                      setIsLoading(true);
                      setSearchQuery('');
                      setDebouncedSearchQuery('');
                      setIsSearchPending(false);
                      handleResetFilters();
                    }}>
                    <Text style={styles.clearFiltersText}>Clear All Filters</Text>
                  </TouchableOpacity>
                )}
              </View>
            )
          }
        />
      )}

      {/* ── Floating Cannabis Legal Limit Progress Bar (shown when cannabis items in cart) ── */}
      {showFloatingCannabisBar && (
        <View style={styles.floatingCannabisBar}>
          {/* Header Row: Scale Icon + Limit Status Text */}
          <View style={styles.floatingBarTopRow}>
            <View
              style={[
                styles.floatingBarIconBox,
                isCannabisLimitExceeded
                  ? styles.floatingBarIconBoxExceeded
                  : cannabisProgressPercent >= 80
                  ? styles.floatingBarIconBoxWarning
                  : styles.floatingBarIconBoxNormal,
              ]}>
              <Scale
                size={14}
                color={
                  isCannabisLimitExceeded
                    ? '#DC2626'
                    : cannabisProgressPercent >= 80
                    ? '#EA580C'
                    : '#0166dc'
                }
                strokeWidth={2.4}
              />
            </View>

            <View style={styles.floatingBarTextWrap}>
              {isCannabisLimitExceeded ? (
                <Text style={styles.floatingBarTitleExceeded} numberOfLines={2}>
                  Exceeds {cannabisMaxGrams.toFixed(1)}g Legal Purchase Limit (+{excessCannabis.toFixed(1)}g)
                </Text>
              ) : totalCannabisGrams >= cannabisMaxGrams ? (
                <Text style={styles.floatingBarTitleReached} numberOfLines={2}>
                  Reached {cannabisMaxGrams.toFixed(1)}g Legal Purchase Limit
                </Text>
              ) : (
                <Text style={styles.floatingBarTitle} numberOfLines={2}>
                  Cannabis Legal Limit ({cannabisMaxGrams.toFixed(1).replace(/\.0$/, '')}g per transaction):{' '}
                  <Text style={styles.floatingBarTitleBold}>
                    {remainingCannabis.toFixed(1)}g
                  </Text>{' '}
                  remaining
                </Text>
              )}
            </View>
          </View>

          {/* Action & Stats Row: "14.0 / 30.0g (47%)" + "VIEW BAG" */}
          <View style={styles.floatingBarActionRow}>
            <Text
              style={[
                styles.floatingBarStatsText,
                isCannabisLimitExceeded && styles.floatingBarStatsTextExceeded,
                !isCannabisLimitExceeded &&
                  cannabisProgressPercent >= 80 &&
                  styles.floatingBarStatsTextWarning,
              ]}>
              {totalCannabisGrams.toFixed(1)} / {cannabisMaxGrams.toFixed(1)}g ({Math.round(cannabisProgressPercent)}%)
            </Text>

            <TouchableOpacity
              style={styles.floatingBarBagBtn}
              onPress={openCart}
              activeOpacity={0.85}>
              <Text style={styles.floatingBarBagBtnText}>VIEW BAG</Text>
            </TouchableOpacity>
          </View>

          {/* Full-width Progress Bar */}
          <View
            style={[
              styles.floatingBarTrack,
              isCannabisLimitExceeded && styles.floatingBarTrackExceeded,
            ]}>
            <View
              style={[
                styles.floatingBarFill,
                isCannabisLimitExceeded
                  ? styles.floatingBarFillExceeded
                  : cannabisProgressPercent >= 80
                  ? styles.floatingBarFillWarning
                  : styles.floatingBarFillNormal,
                { width: `${cannabisProgressPercent}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* ── 5. Multi-Tab Filter Modal ──────────────────────────── */}
      <Modal
        visible={isFilterModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFilterModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setIsFilterModalOpen(false)}
          />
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

            {/* On Sale Only Checkbox Row */}
            <TouchableOpacity
              style={[styles.onSaleFilterRow, onSaleOnly && styles.onSaleFilterRowActive]}
              onPress={() => setOnSaleOnly(prev => !prev)}
              activeOpacity={0.75}>
              <View style={[styles.checkboxBox, onSaleOnly && styles.checkboxBoxChecked]}>
                {onSaleOnly && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Text style={[styles.onSaleFilterLabel, onSaleOnly && styles.onSaleFilterLabelActive]}>
                On Sale Only
              </Text>
            </TouchableOpacity>

            {/* Modal Body: Left Tab Sidebar + Right Options Content */}
            <View style={styles.modalBody}>
              {/* Left Side: Filter Tabs */}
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
                  {selectedCategory.id !== 'all' && <View style={styles.tabActiveDot} />}
                </TouchableOpacity>

                {isCannabisScreen && (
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
                )}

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
                    Price Range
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
                  {selectedBrand !== null || selectedBrands.length > 0 ? <View style={styles.tabActiveDot} /> : null}
                </TouchableOpacity>

                {isCannabisScreen && (
                  <TouchableOpacity
                    style={[
                      styles.filterTabItem,
                      activeFilterTab === 'weight' && styles.filterTabItemActive,
                    ]}
                    onPress={() => setActiveFilterTab('weight')}>
                    <Text
                      style={[
                        styles.filterTabLabel,
                        activeFilterTab === 'weight' && styles.filterTabLabelActive,
                      ]}>
                      Weights
                    </Text>
                    {selectedWeights.length > 0 && <View style={styles.tabActiveDot} />}
                  </TouchableOpacity>
                )}
              </View>

              {/* Right Side: Options Pane */}
              <View style={styles.filterContentPane}>
                {/* CATEGORY TAB CONTENT */}
                {activeFilterTab === 'category' && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.filterOptionsScroll}>
                    <Text style={styles.sectionHeader}>Categories</Text>
                    {fullCategoryList.map(cat => {
                      const isAll = cat.id === 'all';
                      const isSelected = isAll
                        ? selectedCategoryIds.length === 0 && selectedCategory.id === 'all'
                        : selectedCategoryIds.includes(cat.id) || selectedCategory.id === cat.id;
                      const toggleCategory = () => {
                        if (isAll) {
                          setSelectedCategoryIds([]);
                          setSelectedCategory(allCategoryItem);
                          fetchProducts(allCategoryBackendQuery, false, searchQuery);
                          return;
                        }
                        const currentIds =
                          selectedCategoryIds.length > 0
                            ? selectedCategoryIds
                            : selectedCategory.id !== 'all'
                            ? [selectedCategory.id]
                            : [];
                        const nextIds = currentIds.includes(cat.id)
                          ? currentIds.filter(id => id !== cat.id)
                          : [...currentIds, cat.id];
                        setSelectedCategoryIds(nextIds);
                        if (nextIds.length === 0) {
                          setSelectedCategory(allCategoryItem);
                          fetchProducts(allCategoryBackendQuery, false, searchQuery);
                        } else {
                          const nextCats = fullCategoryList.filter(c => nextIds.includes(c.id));
                          setSelectedCategory(nextCats[0]);
                          fetchProducts(
                            nextCats.map(c => c.backendName).join(','),
                            false,
                            searchQuery,
                          );
                        }
                      };
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[
                            styles.optionRow,
                            isSelected && styles.optionRowSelected,
                          ]}
                          onPress={toggleCategory}
                          activeOpacity={0.7}>
                          <Text
                            style={[
                              styles.optionLabel,
                              isSelected && styles.optionLabelSelected,
                            ]}
                            numberOfLines={2}>
                            {cat.name}
                          </Text>
                          <View
                            style={[
                              styles.checkboxBox,
                              isSelected && styles.checkboxBoxChecked,
                            ]}>
                            {isSelected && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {/* STRAIN TAB CONTENT */}
                {activeFilterTab === 'strain' && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.filterOptionsScroll}>
                    <Text style={styles.sectionHeader}>Strain Type</Text>

                    {/* All Strains option */}
                    <TouchableOpacity
                      style={[
                        styles.optionRow,
                        selectedStrain === null && styles.optionRowSelected,
                      ]}
                      onPress={() => setSelectedStrain(null)}
                      activeOpacity={0.7}>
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

                    {/* Strains from backend API (Hybrid, Indica, Sativa, Blend, CBD...) */}
                    {availableStrains.map(strainName => {
                      const isSelected = selectedStrain?.toLowerCase() === strainName.toLowerCase();
                      const lower = strainName.toLowerCase();
                      let pillBg = '#d3dda8ff';
                      let pillColor = '#012507ff';
                      if (lower.includes('hybrid')) {
                        pillBg = '#050505ff';
                        pillColor = '#bac0c0ff';
                      } else if (lower.includes('indica')) {
                        pillBg = '#EDE9FE';
                        pillColor = '#395defff';
                      } else if (lower.includes('sativa')) {
                        pillBg = '#eb967fff';
                        pillColor = '#d94506ff';
                      }

                      return (
                        <TouchableOpacity
                          key={strainName}
                          style={[
                            styles.optionRow,
                            isSelected && styles.optionRowSelected,
                          ]}
                          onPress={() => setSelectedStrain(isSelected ? null : strainName)}
                          activeOpacity={0.7}>
                          <View style={styles.strainOptionLeft}>
                            <View style={[styles.strainColorDot, { backgroundColor: pillColor }]} />
                            <Text
                              style={[
                                styles.optionLabel,
                                isSelected && styles.optionLabelSelected,
                              ]}>
                              {strainName}
                            </Text>
                            <View style={[styles.strainMiniBadge, { backgroundColor: pillBg }]}>
                              <Text style={[styles.strainMiniBadgeText, { color: pillColor }]}>
                                {strainName.toUpperCase()}
                              </Text>
                            </View>
                          </View>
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
                )}

                {/* PRICE & SORT TAB CONTENT */}
                {activeFilterTab === 'price' && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.filterOptionsScroll}>
                    <Text style={styles.sectionHeader}>Price Range (CAD)</Text>

                    <View style={styles.priceInputsRow}>
                      <View style={styles.priceInputWrap}>
                        <Text style={styles.priceInputLabel}>Min ($)</Text>
                        <TextInput
                          style={styles.priceInputBox}
                          placeholder="0"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={minPrice}
                          onChangeText={setMinPrice}
                        />
                      </View>
                      <View style={styles.priceInputWrap}>
                        <Text style={styles.priceInputLabel}>Max ($)</Text>
                        <TextInput
                          style={styles.priceInputBox}
                          placeholder="500"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={maxPrice}
                          onChangeText={setMaxPrice}
                        />
                      </View>
                    </View>

                    <Text style={[styles.sectionHeader, { marginTop: 14 }]}>
                      Quick Presets
                    </Text>
                    {PRICE_RANGE_OPTIONS.map(opt => {
                      const isSelected = selectedPriceRange === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.optionRow,
                            isSelected && styles.optionRowSelected,
                          ]}
                          onPress={() => {
                            setSelectedPriceRange(opt.id);
                            setMinPrice(opt.min !== undefined && opt.min > 0 ? String(opt.min) : '');
                            setMaxPrice(opt.max !== undefined ? String(opt.max) : '');
                          }}
                          activeOpacity={0.7}>
                          <Text
                            style={[
                              styles.optionLabel,
                              isSelected && styles.optionLabelSelected,
                            ]}>
                            {opt.label}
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
                )}

                {/* BRAND TAB CONTENT */}
                {activeFilterTab === 'brand' && (
                  <View style={styles.brandContentContainer}>
                    <View style={styles.brandSearchRow}>
                      <Search size={14} color="#64748B" />
                      <TextInput
                        style={styles.brandSearchInput}
                        placeholder="Search brands (e.g. Buzz'd)..."
                        placeholderTextColor="#94A3B8"
                        value={brandSearchQuery}
                        onChangeText={setBrandSearchQuery}
                      />
                      {brandSearchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setBrandSearchQuery('')}>
                          <X size={14} color="#64748B" />
                        </TouchableOpacity>
                      )}
                    </View>

                    <ScrollView
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.filterOptionsScroll}>
                      {/* All Brands option */}
                      <TouchableOpacity
                        style={[
                          styles.optionRow,
                          selectedBrands.length === 0 && styles.optionRowSelected,
                        ]}
                        onPress={() => {
                          setSelectedBrands([]);
                          setSelectedBrand(null);
                        }}
                        activeOpacity={0.7}>
                        <Text
                          style={[
                            styles.optionLabel,
                            selectedBrands.length === 0 && styles.optionLabelSelected,
                          ]}>
                          All Brands
                        </Text>
                        <View
                          style={[
                            styles.checkboxBox,
                            selectedBrands.length === 0 && styles.checkboxBoxChecked,
                          ]}>
                          {selectedBrands.length === 0 && (
                            <Check size={13} color="#FFFFFF" strokeWidth={3} />
                          )}
                        </View>
                      </TouchableOpacity>

                      {filteredBrandsList.length === 0 ? (
                        <View style={styles.noBrandsFound}>
                          <Text style={styles.noBrandsText}>No matching brands</Text>
                        </View>
                      ) : (
                        filteredBrandsList.map(brandName => {
                          const isSelected = selectedBrands.includes(brandName);
                          return (
                            <TouchableOpacity
                              key={brandName}
                              style={[
                                styles.optionRow,
                                isSelected && styles.optionRowSelected,
                              ]}
                              onPress={() => {
                                setSelectedBrand(null);
                                setSelectedBrands(prev =>
                                  prev.includes(brandName)
                                    ? prev.filter(b => b !== brandName)
                                    : [...prev, brandName],
                                );
                              }}
                              activeOpacity={0.7}>
                              <Text
                                style={[
                                  styles.optionLabel,
                                  isSelected && styles.optionLabelSelected,
                                ]}
                                numberOfLines={1}>
                                {brandName}
                              </Text>
                              <View
                                style={[
                                  styles.checkboxBox,
                                  isSelected && styles.checkboxBoxChecked,
                                ]}>
                                {isSelected && (
                                  <Check size={13} color="#FFFFFF" strokeWidth={3} />
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                )}

                {/* WEIGHTS TAB CONTENT (Cannabis only) */}
                {activeFilterTab === 'weight' && isCannabisScreen && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.filterOptionsScroll}>
                    <Text style={styles.sectionHeader}>Weights (g)</Text>
                    <View style={styles.priceInputsRow}>
                      <View style={styles.priceInputWrap}>
                        <Text style={styles.priceInputLabel}>Min (g)</Text>
                        <TextInput
                          style={styles.priceInputBox}
                          value={minWeight}
                          onChangeText={setMinWeight}
                          placeholder="0"
                          placeholderTextColor="#94A3B8"
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.priceInputWrap}>
                        <Text style={styles.priceInputLabel}>Max (g)</Text>
                        <TextInput
                          style={styles.priceInputBox}
                          value={maxWeight}
                          onChangeText={setMaxWeight}
                          placeholder="28"
                          placeholderTextColor="#94A3B8"
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.optionRow,
                        selectedWeights.length === 0 && styles.optionRowSelected,
                      ]}
                      onPress={() => setSelectedWeights([])}
                      activeOpacity={0.7}>
                      <Text
                        style={[
                          styles.optionLabel,
                          selectedWeights.length === 0 && styles.optionLabelSelected,
                        ]}>
                        All Weights
                      </Text>
                      <View
                        style={[
                          styles.checkboxBox,
                          selectedWeights.length === 0 && styles.checkboxBoxChecked,
                        ]}>
                        {selectedWeights.length === 0 && (
                          <Check size={13} color="#FFFFFF" strokeWidth={3} />
                        )}
                      </View>
                    </TouchableOpacity>

                    {weightsLoading ? (
                      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#0166dc" />
                      </View>
                    ) : availableWeights.length === 0 ? (
                      <Text style={{ color: '#64748B', fontSize: 13, paddingVertical: 16, textAlign: 'center' }}>No weights available</Text>
                    ) : (
                      availableWeights.map(weightVal => {
                        const isSelected = selectedWeights.includes(weightVal);
                        return (
                          <TouchableOpacity
                            key={String(weightVal)}
                            style={[
                              styles.optionRow,
                              isSelected && styles.optionRowSelected,
                            ]}
                            onPress={() => {
                              setSelectedWeights(prev =>
                                prev.includes(weightVal)
                                  ? prev.filter(w => w !== weightVal)
                                  : [...prev, weightVal],
                              );
                            }}
                            activeOpacity={0.7}>
                            <Text
                              style={[
                                styles.optionLabel,
                                isSelected && styles.optionLabelSelected,
                              ]}>
                              {weightVal}g
                            </Text>
                            <View
                              style={[
                                styles.checkboxBox,
                                isSelected && styles.checkboxBoxChecked,
                              ]}>
                              {isSelected && (
                                <Check size={13} color="#FFFFFF" strokeWidth={3} />
                              )}
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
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
    backgroundColor: '#FFFFFF',
  },

  // 1. Header
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#3B82F6',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },

  // 2. Search & Filter Bar
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 2,
    paddingBottom: 10,
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchContainer: {
    flex: 1,
    height: 42,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0,
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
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

  // 3. Scroll Header: Banner -> Blue Circular Category Icons
  scrollHeaderWrap: {
    marginBottom: 6,
  },
  categoryIconSection: {
    marginHorizontal: -HORIZONTAL_PADDING,
    marginBottom: 10,
  },
  categoryIconScroll: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: 14,
  },
  categoryIconItem: {
    width: 82,
    alignItems: 'center',
  },
  categoryIconRing: {
    padding: 3,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryIconRingActive: {
    borderColor: '#0166dc',
  },
  categoryIconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0166dc',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryCustomIcon: {
    width: 32,
    height: 32,
  },
  categoryIconLabel: {
    marginTop: 6,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 14,
  },
  categoryIconLabelActive: {
    color: '#0166dc',
    fontWeight: '800',
  },
  productCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: 4,
  },
  productCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  // Filter Status Bar
  filterStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -HORIZONTAL_PADDING,
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingVertical: 6,
    marginBottom: 6,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterStatusText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetButtonText: {
    fontSize: 11.5,
    color: '#EF4444',
    fontWeight: '700',
  },

  // Center / Loading
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },

  // 4. Product Cards Grid (Full Screen Width)
  productsListContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 10,
    paddingBottom: 120,
  },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: CARD_GAP,
  },
  productCard: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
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

  // 1 & 2) Highlighted Strain Badges: Indica = Blue, Hybrid = Black, Sativa = Red
  strainBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
    zIndex: 10,
  },
  stockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#DC2626',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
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
  sativaText: {
    color: '#FFFFFF',
  },
  sativaDot: {
    backgroundColor: '#FCA5A5',
  },
  indicaBadge: {
    backgroundColor: '#1D4ED8',
    borderColor: '#3B82F6',
  },
  indicaText: {
    color: '#FFFFFF',
  },
  indicaDot: {
    backgroundColor: '#93C5FD',
  },
  hybridBadge: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  hybridText: {
    color: '#FFFFFF',
  },
  hybridDot: {
    backgroundColor: '#94A3B8',
  },

  // 3) Card Details & UI Changes
  cardDetails: {
    padding: 10,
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
    fontSize: 10,
    color: '#0166dc',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  weightBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  weightBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#475569',
  },
  productName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 17,
    minHeight: 34,
    marginBottom: 6,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  thcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  thcBadgeLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748B',
  },
  thcBadgeValue: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F172A',
  },
  categoryBadgePill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryTag: {
    fontSize: 9.5,
    color: '#64748B',
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
    marginTop: 2,
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
  },
  priceCurrency: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#0166dc',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0166dc',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 2,
  },
  addBtnSuccess: {
    backgroundColor: '#16A34A',
  },

  // 4) Loading Skeleton Elements
  skeletonImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#E2E8F0',
  },
  skeletonBrand: {
    width: 60,
    height: 10,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  skeletonWeight: {
    width: 45,
    height: 10,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  skeletonTitleLine1: {
    width: '90%',
    height: 12,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    marginTop: 6,
  },
  skeletonTitleLine2: {
    width: '60%',
    height: 12,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    marginTop: 4,
  },
  skeletonSpecs: {
    width: 55,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    marginTop: 8,
    marginBottom: 4,
  },
  skeletonPrice: {
    width: 55,
    height: 16,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  skeletonAddBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },

  // Search Loading States
  searchSkeletonWrapper: {
    paddingTop: 8,
    width: '100%',
  },
  searchLoadingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 4,
  },
  searchLoadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0166dc',
  },

  // Empty state
  emptyContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  clearFiltersBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── 5. Multi-Tab Filter Modal Styles ─────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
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
  onSaleFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  onSaleFilterRowActive: {
    backgroundColor: '#EFF6FF',
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: '#0166dc',
    borderColor: '#0166dc',
  },
  onSaleFilterLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#334155',
  },
  onSaleFilterLabelActive: {
    color: '#0166dc',
    fontWeight: '800',
  },

  modalBody: {
    flex: 1,
    flexDirection: 'row',
  },

  // Left Filter Tabs Sidebar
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
    position: 'relative',
  },
  filterTabItemActive: {
    backgroundColor: '#FFFFFF',
    borderRightWidth: 3,
    borderRightColor: '#3B82F6',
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
    backgroundColor: '#3B82F6',
  },

  // Right Filter Content Pane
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

  // Strain Tab specific
  strainOptionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  strainColorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  strainMiniBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  strainMiniBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // Brand Tab specific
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
  noBrandsFound: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  noBrandsText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  priceInputsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  priceInputWrap: {
    flex: 1,
  },
  priceInputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
  },
  priceInputBox: {
    height: 38,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
    color: '#0F172A',
  },

  // Modal Footer
  modalFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  applyFilterBtn: {
    backgroundColor: '#3B82F6',
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  applyFilterBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Floating Cannabis Legal Limit Progress Bar
  productsListContentWithBar: {
    paddingBottom: 190,
  },
  floatingCannabisBar: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 50,
  },
  floatingBarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  floatingBarIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBarIconBoxNormal: {
    backgroundColor: '#EFF6FF',
  },
  floatingBarIconBoxWarning: {
    backgroundColor: '#FFF7ED',
  },
  floatingBarIconBoxExceeded: {
    backgroundColor: '#FEF2F2',
  },
  floatingBarTextWrap: {
    flex: 1,
  },
  floatingBarTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
    lineHeight: 16,
  },
  floatingBarTitleBold: {
    fontWeight: '800',
    color: '#0F172A',
  },
  floatingBarTitleReached: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0166dc',
    lineHeight: 16,
  },
  floatingBarTitleExceeded: {
    fontSize: 12,
    fontWeight: '800',
    color: '#DC2626',
    lineHeight: 16,
  },
  floatingBarActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  floatingBarStatsText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '700',
    color: '#475569',
  },
  floatingBarStatsTextWarning: {
    color: '#EA580C',
    fontWeight: '700',
  },
  floatingBarStatsTextExceeded: {
    color: '#DC2626',
    fontWeight: '800',
  },
  floatingBarBagBtn: {
    backgroundColor: '#0166dc',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    shadowColor: '#0166dc',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 2,
  },
  floatingBarBagBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  floatingBarTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  floatingBarTrackExceeded: {
    backgroundColor: '#FEE2E2',
  },
  floatingBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  floatingBarFillNormal: {
    backgroundColor: '#0166dc',
  },
  floatingBarFillWarning: {
    backgroundColor: '#EA580C',
  },
  floatingBarFillExceeded: {
    backgroundColor: '#DC2626',
  },
});
