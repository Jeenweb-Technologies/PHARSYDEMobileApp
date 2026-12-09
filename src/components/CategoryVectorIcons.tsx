import React from 'react';
import Svg, { Path, Rect, Line, Circle, Ellipse } from 'react-native-svg';

export interface VectorIconProps {
  size?: number;
}

export function EJuiceIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M21 4 C21 2.5, 27 2.5, 27 4 L27 8.5 L21 8.5 Z" fill="#FFFFFF" />
      <Rect x="18" y="8.5" width="12" height="9" rx="1.5" fill="#FFFFFF" />
      <Line x1="20.5" y1="9.5" x2="20.5" y2="16.5" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Line x1="23" y1="9.5" x2="23" y2="16.5" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Line x1="25.5" y1="9.5" x2="25.5" y2="16.5" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Line x1="28" y1="9.5" x2="28" y2="16.5" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Rect x="19" y="17.5" width="10" height="2" fill="#FFFFFF" />
      <Rect x="15.5" y="19.5" width="17" height="22.5" rx="3" fill="#FFFFFF" />
      <Rect x="17.5" y="23" width="13" height="15" rx="1.2" fill="#FFFFFF" stroke="#0166dc" strokeWidth={1.2} />
      <Path d="M17.5 32.5 Q 24.5 32.5, 30.5 26" stroke="#0166dc" strokeWidth={1.2} fill="none" />
    </Svg>
  );
}

export function HardwareIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="18.5" y="5.5" width="11" height="37" rx="5.5" fill="#FFFFFF" />
      <Line x1="18.5" y1="12" x2="29.5" y2="12" stroke="#0166dc" strokeWidth={1.2} />
      <Rect x="22" y="15" width="4" height="15" rx="2" fill="#0166dc" />
      <Rect x="22" y="20.5" width="4" height="9.5" rx="2" fill="#FFFFFF" />
      <Circle cx="24" cy="33.5" r="1" fill="#0166dc" />
      <Circle cx="24" cy="36.5" r="1" fill="#0166dc" />
      <Circle cx="24" cy="39.5" r="1" fill="#0166dc" />
    </Svg>
  );
}

export function DisposableVapeIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M21 5 L27 5 C28.5 5, 29 7.5, 29.5 9.5 L18.5 9.5 C19 7.5, 19.5 5, 21 5 Z" fill="#FFFFFF" />
      <Rect x="15" y="9.5" width="18" height="28.5" rx="5" fill="#FFFFFF" />
      <Rect x="16.5" y="11.5" width="15" height="24.5" rx="4" stroke="#0166dc" strokeWidth={1.2} fill="none" />
      <Path d="M33 16 C33.8 16, 34.5 17, 34.5 18 L34.5 21 C34.5 22, 33.8 23, 33 23" stroke="#FFFFFF" strokeWidth={1.2} fill="none" />
    </Svg>
  );
}

export function ClosedPodIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M18 7 L30 7 L28.5 16 L19.5 16 Z" fill="#FFFFFF" />
      <Rect x="17" y="16" width="14" height="19" rx="2.5" fill="#FFFFFF" />
      <Rect x="19.5" y="19" width="9" height="10" rx="1.5" stroke="#0166dc" strokeWidth={1.2} fill="none" />
      <Rect x="19.5" y="35" width="3" height="4" rx="0.5" fill="#FFFFFF" />
      <Rect x="25.5" y="35" width="3" height="4" rx="0.5" fill="#FFFFFF" />
    </Svg>
  );
}

export function PouchesIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Circle cx="24" cy="24" r="16" fill="#FFFFFF" />
      <Circle cx="24" cy="24" r="13" stroke="#0166dc" strokeWidth={1.5} fill="none" />
      <Rect x="18.5" y="19.5" width="11" height="9" rx="3.5" fill="#0166dc" />
    </Svg>
  );
}

export function AccessoriesIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="17" y="9" width="14" height="25" rx="2.5" fill="#FFFFFF" />
      <Rect x="16" y="14" width="16" height="2.5" rx="1" fill="#0166dc" />
      <Rect x="16" y="28" width="16" height="2.5" rx="1" fill="#0166dc" />
      <Circle cx="24" cy="21" r="2.8" fill="#0166dc" />
      <Rect x="19.5" y="34" width="9" height="5" rx="1" fill="#FFFFFF" />
    </Svg>
  );
}

export function DriedFlowerIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M24 7 C21 11, 16 13, 16 18 C13 18, 10 22, 11 26 C9 29, 11 34, 15 36 C17 39, 21 41, 24 41 C27 41, 31 39, 33 36 C37 34, 39 29, 37 26 C38 22, 35 18, 32 18 C32 13, 27 11, 24 7 Z"
        fill="#FFFFFF"
      />
      <Path d="M24 14 Q22 24, 16 26" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M24 14 Q26 24, 32 26" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M24 22 Q24 32, 24 38" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Circle cx="24" cy="23" r="1.5" fill="#0166dc" />
      <Circle cx="19" cy="30" r="1.3" fill="#0166dc" />
      <Circle cx="29" cy="30" r="1.3" fill="#0166dc" />
    </Svg>
  );
}

export function PreRollIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M22 6 Q24 4, 26 6 L27 9 L21 9 Z" fill="#FFFFFF" />
      <Path d="M21 9 L27 9 L25 34 L23 34 Z" fill="#FFFFFF" />
      <Rect x="22.5" y="34" width="3" height="8" rx="0.8" fill="#FFFFFF" />
      <Line x1="22.5" y1="37" x2="25.5" y2="37" stroke="#0166dc" strokeWidth={1} />
      <Line x1="21.5" y1="16" x2="26.5" y2="16" stroke="#0166dc" strokeWidth={1} />
      <Line x1="22" y1="24" x2="26" y2="24" stroke="#0166dc" strokeWidth={1} />
    </Svg>
  );
}

export function InfusedPreRollIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M22 6 Q24 4, 26 6 L27 9 L21 9 Z" fill="#FFFFFF" />
      <Path d="M21 9 L27 9 L25 34 L23 34 Z" fill="#FFFFFF" />
      <Rect x="22.5" y="34" width="3" height="8" rx="0.8" fill="#FFFFFF" />
      <Line x1="22.5" y1="37" x2="25.5" y2="37" stroke="#0166dc" strokeWidth={1} />
      <Path d="M13 13 L14.5 15.5 L17.5 17 L14.5 18.5 L13 21 L11.5 18.5 L8.5 17 L11.5 15.5 Z" fill="#FFFFFF" />
      <Path d="M34 18 L35 20 L37 21 L35 22 L34 24 L33 22 L31 21 L33 20 Z" fill="#FFFFFF" />
    </Svg>
  );
}

export function Cartridge510Icon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M22 6 L26 6 C27 6, 27 9, 27 12 L21 12 C21 9, 21 6, 22 6 Z" fill="#FFFFFF" />
      <Rect x="20" y="12" width="8" height="2" fill="#FFFFFF" />
      <Rect x="20.5" y="14" width="7" height="19" rx="1" fill="#FFFFFF" />
      <Line x1="24" y1="14" x2="24" y2="33" stroke="#0166dc" strokeWidth={1.5} />
      <Circle cx="22" cy="30" r="0.8" fill="#0166dc" />
      <Circle cx="26" cy="30" r="0.8" fill="#0166dc" />
      <Rect x="22" y="33" width="4" height="6" fill="#FFFFFF" />
      <Line x1="22" y1="35" x2="26" y2="35" stroke="#0166dc" strokeWidth={0.8} />
      <Line x1="22" y1="37" x2="26" y2="37" stroke="#0166dc" strokeWidth={0.8} />
    </Svg>
  );
}

export function ConcentratesIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="13" y="20" width="22" height="18" rx="4" fill="#FFFFFF" />
      <Rect x="11" y="15" width="26" height="5" rx="1.5" fill="#FFFFFF" />
      <Path d="M17 29 Q21 24, 25 28 T31 29 C31 34, 17 34, 17 29 Z" fill="#0166dc" />
    </Svg>
  );
}

export function TinctureOilIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M22 6 C22 4, 26 4, 26 6 L26 10 L22 10 Z" fill="#FFFFFF" />
      <Rect x="20" y="10" width="8" height="4" rx="1" fill="#FFFFFF" />
      <Rect x="16.5" y="15" width="15" height="24" rx="3.5" fill="#FFFFFF" />
      <Path d="M24 23 C24 23, 20.5 28, 20.5 30 C20.5 32, 22 33.5, 24 33.5 C26 33.5, 27.5 32, 27.5 30 C27.5 28, 24 23, 24 23 Z" fill="#0166dc" />
    </Svg>
  );
}

export function EdiblesIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="14" y="13" width="20" height="24" rx="4" fill="#FFFFFF" />
      <Line x1="24" y1="15" x2="24" y2="35" stroke="#0166dc" strokeWidth={1.5} />
      <Line x1="16" y1="25" x2="32" y2="25" stroke="#0166dc" strokeWidth={1.5} />
      <Circle cx="19" cy="20" r="1.5" fill="#0166dc" />
      <Circle cx="29" cy="20" r="1.5" fill="#0166dc" />
      <Circle cx="19" cy="30" r="1.5" fill="#0166dc" />
      <Circle cx="29" cy="30" r="1.5" fill="#0166dc" />
    </Svg>
  );
}

export function BeverageIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="16.5" y="11" width="15" height="28" rx="3.5" fill="#FFFFFF" />
      <Ellipse cx="24" cy="11" rx="7.5" ry="2" fill="#FFFFFF" />
      <Path d="M24 19 C24 19, 21 23.5, 21 25.5 C21 27.2, 22.3 28.5, 24 28.5 C25.7 28.5, 27 27.2, 27 25.5 C27 23.5, 24 19, 24 19 Z" fill="#0166dc" />
      <Line x1="18" y1="36" x2="30" y2="36" stroke="#0166dc" strokeWidth={1.2} />
    </Svg>
  );
}

export function MilledFlowerIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="13.5" y="13" width="21" height="10" rx="2.5" fill="#FFFFFF" />
      <Line x1="18" y1="15" x2="18" y2="21" stroke="#0166dc" strokeWidth={1.2} />
      <Line x1="24" y1="15" x2="24" y2="21" stroke="#0166dc" strokeWidth={1.2} />
      <Line x1="30" y1="15" x2="30" y2="21" stroke="#0166dc" strokeWidth={1.2} />
      <Rect x="13.5" y="25" width="21" height="11" rx="2.5" fill="#FFFFFF" />
      <Circle cx="24" cy="30.5" r="2.8" fill="#0166dc" />
    </Svg>
  );
}

export function TopicalIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M22 6 L26 6 L26 11 L22 11 Z" fill="#FFFFFF" />
      <Path d="M18.5 8.5 L26 8.5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
      <Rect x="15.5" y="14.5" width="17" height="24.5" rx="4" fill="#FFFFFF" />
      <Path d="M24 23 C24 23, 21 27, 21 29 C21 30.7, 22.3 32, 24 32 C25.7 32, 27 30.7, 27 29 C27 27, 24 23, 24 23 Z" fill="#0166dc" />
    </Svg>
  );
}

export function SeedIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path d="M24 11 C17.5 19, 17.5 29, 24 34.5 C30.5 29, 30.5 19, 24 11 Z" fill="#FFFFFF" />
      <Path d="M24 11 Q24 6, 20 5 Q23 8, 24 11" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M21.5 19 Q24 21, 26.5 19" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M20.5 24.5 Q24 26.5, 27.5 24.5" stroke="#0166dc" strokeWidth={1.2} strokeLinecap="round" />
    </Svg>
  );
}

export function AllGridIcon({ size = 32 }: VectorIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x="12" y="12" width="10" height="10" rx="3" fill="#FFFFFF" />
      <Rect x="26" y="12" width="10" height="10" rx="3" fill="#FFFFFF" />
      <Rect x="12" y="26" width="10" height="10" rx="3" fill="#FFFFFF" />
      <Rect x="26" y="26" width="10" height="10" rx="3" fill="#FFFFFF" />
    </Svg>
  );
}

export const CATEGORY_ICON_REGISTRY: Record<string, React.ComponentType<VectorIconProps>> = {
  all: AllGridIcon,
  e_juice: EJuiceIcon,
  hardware: HardwareIcon,
  disposable_vape: DisposableVapeIcon,
  closed_pod: ClosedPodIcon,
  pouches: PouchesIcon,
  accessories: AccessoriesIcon,
  dried_flower: DriedFlowerIcon,
  pre_roll: PreRollIcon,
  infused_pre_roll: InfusedPreRollIcon,
  cartridge_510: Cartridge510Icon,
  concentrates: ConcentratesIcon,
  tincture_oil: TinctureOilIcon,
  edibles: EdiblesIcon,
  beverage: BeverageIcon,
  milled_flower: MilledFlowerIcon,
  topical: TopicalIcon,
  seed: SeedIcon,
};

export function resolveCategoryVectorIcon(
  iconKey?: string | null,
  categoryKey?: string | null,
): React.ComponentType<VectorIconProps> {
  if (iconKey && CATEGORY_ICON_REGISTRY[iconKey]) {
    return CATEGORY_ICON_REGISTRY[iconKey];
  }
  const k = (categoryKey || '').toLowerCase();
  if (k === 'all') return AllGridIcon;
  if (k.includes('disposable')) return DisposableVapeIcon;
  if (k.includes('closed pod')) return ClosedPodIcon;
  if (k.includes('e-juice') || k.includes('ejuice')) return EJuiceIcon;
  if (k.includes('pouch') || k.includes('snus')) return PouchesIcon;
  if (k.includes('accessor')) return AccessoriesIcon;
  if (k.includes('hardware') || k.includes('nicotine vape') || k === 'vape') return HardwareIcon;
  if (k.includes('dried flower')) return DriedFlowerIcon;
  if (k.includes('fortified')) return InfusedPreRollIcon;
  if (k.includes('pre-roll')) return PreRollIcon;
  if (k.includes('cartridge') || k.includes('510')) return Cartridge510Icon;
  if (k.includes('inhaled')) return ConcentratesIcon;
  if (k.includes('ingested')) return TinctureOilIcon;
  if (k.includes('beverage')) return BeverageIcon;
  if (k.includes('edible')) return EdiblesIcon;
  if (k.includes('milled') || k.includes('kief')) return MilledFlowerIcon;
  if (k.includes('topical')) return TopicalIcon;
  if (k.includes('seed')) return SeedIcon;
  return AllGridIcon;
}
