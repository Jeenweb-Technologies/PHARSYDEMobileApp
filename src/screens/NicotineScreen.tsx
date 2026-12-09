import React from 'react';
import {
  Layers,
  Droplets,
  Package,
  Zap,
  Flame,
} from 'lucide-react-native';
import CategoryCatalogScreen, { CatalogCategoryItem } from './CategoryCatalogScreen';

export const NICOTINE_CATEGORIES: CatalogCategoryItem[] = [
  {
    id: 'disposable-vapes',
    name: 'Disposable Vapes',
    backendName: 'Disposable Vapes',
    icon: Zap,
  },
  {
    id: 'nicotine-closed-pods',
    name: 'Nicotine Closed Pods',
    backendName: 'Nicotine Closed Pods',
    icon: Layers,
  },
  {
    id: 'nicotine-e-juice',
    name: 'Nicotine E-juice',
    backendName: 'Nicotine E-Juice',
    icon: Droplets,
  },
  {
    id: 'nicotine-pouches-snus',
    name: 'Nicotine Pouches / Snus',
    backendName: 'NICOTINE POUCHES / SNUS',
    icon: Package,
  },
  {
    id: 'nicotine-vapes',
    name: 'Nicotine Vapes',
    backendName: 'Nicotine Vapes',
    icon: Zap,
  },
  {
    id: 'vapes-and-e-juices',
    name: 'Vapes and e-juices',
    backendName: 'vapes & e-juices',
    icon: Flame,
  },
  {
    id: 'vaping-accessories',
    name: 'Vaping accessories',
    backendName: 'vaping accessories',
    icon: Layers,
  },
  {
    id: 'nicotine-hardware',
    name: 'Nicotine Hardware',
    backendName: 'Nicotine Hardware',
    icon: Zap,
  },
  {
    id: 'closed-pod-systems',
    name: 'Closed Pod Systems',
    backendName: 'Closed Pod Systems',
    icon: Layers,
  },
  {
    id: 'closed-pods',
    name: 'Closed Pods',
    backendName: 'Closed Pods',
    icon: Layers,
  },
  {
    id: 'e-juice',
    name: 'E-Juice',
    backendName: 'E-Juice',
    icon: Droplets,
  },
  {
    id: 'nicotine',
    name: 'Nicotine',
    backendName: 'Nicotine',
    icon: Flame,
  },
  {
    id: 'nicotine-pouches',
    name: 'Nicotine Pouches',
    backendName: 'Nicotine Pouches',
    icon: Package,
  },
  {
    id: 'snus',
    name: 'Snus',
    backendName: 'Snus',
    icon: Package,
  },
];

const ALL_NICOTINE_QUERY =
  'Disposable Vapes,Nicotine Closed Pods,Nicotine E-Juice,NICOTINE POUCHES / SNUS,Nicotine Vapes,vapes & e-juices,vaping accessories,Nicotine Hardware,Closed Pod Systems,Closed Pods,E-Juice,Nicotine,Nicotine Pouches,Snus';

export default function NicotineScreen() {
  return (
    <CategoryCatalogScreen
      title="Nicotine Vapes"
      subtitle="Closed pods, e-juices, pouches & accessories"
      badgeText="Vapes & Nicotine Catalog"
      heroImage={require('../assets/Images/cannabis.png')}
      categories={NICOTINE_CATEGORIES}
      allCategoryBackendQuery={ALL_NICOTINE_QUERY}
      allCategoryLabel="All Nicotine"
      accentColor="#0284C7"
      bannerPlacement="nicotine"
    />
  );
}

