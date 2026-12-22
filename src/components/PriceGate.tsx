import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { useProfileStore } from '../store/profileStore';

interface PriceGateProps {
  children: React.ReactNode;
  compact?: boolean;
  onBeforeOpenLogin?: () => void;
}

export default function PriceGate({
  children,
  compact = false,
  onBeforeOpenLogin,
}: PriceGateProps) {
  const isLoggedIn = useProfileStore(state => state.isLoggedIn);
  const openProfile = useProfileStore(state => state.openProfile);

  if (isLoggedIn) {
    return <>{children}</>;
  }

  return (
    <TouchableOpacity
      style={[styles.pill, compact && styles.pillCompact]}
      onPress={() => {
        onBeforeOpenLogin?.();
        openProfile('login');
      }}
      activeOpacity={0.75}>
      <Lock size={compact ? 11 : 13} color="#0166dc" strokeWidth={2.4} />
      <Text style={[styles.text, compact && styles.textCompact]} numberOfLines={1}>
        Login for price
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  pillCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    gap: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0166dc',
  },
  textCompact: {
    fontSize: 10.5,
  },
});
