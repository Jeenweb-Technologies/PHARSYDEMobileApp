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
    name: 'Closed Pod System',
    backendName: 'Nicotine Closed Pods,Closed Pod Systems,Closed Pods',
    icon: Layers,
  },
  {
    id: 'nicotine-e-juice',
    name: 'E-Juice / Salt Nic',
    backendName: 'Nicotine E-Juice,E-Juice,vapes & e-juices',
    icon: Droplets,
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

