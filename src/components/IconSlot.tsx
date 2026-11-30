import React from 'react';
import { View } from 'react-native';

export interface IconSlotProps {
  /** Identifier matching the corresponding ICON_SLOT comment for manual asset insertion */
  name: string;
  /** Visual dimension preset */
  size?: 'sm' | 'md' | 'lg';
  /** Use light canvas border when rendered inside solid #235347 surfaces */
  inverted?: boolean;
  /** Extra Tailwind/NativeWind utility classes */
  className?: string;
}

const SIZE_CLASS_MAP: Record<NonNullable<IconSlotProps['size']>, string> = {
  sm: 'w-4 h-4 rounded',
  md: 'w-6 h-6 rounded-md',
  lg: 'w-8 h-8 rounded-lg',
};

/**
 * Reusable manual icon slot placeholder.
 * Intentionally renders zero auto-generated icons, SVGs, or emojis so custom
 * handcrafted icon assets can be dropped into each labeled slot later.
 */
export const IconSlot: React.FC<IconSlotProps> = ({
  name,
  size = 'md',
  inverted = false,
  className = '',
}) => {
  const sizeClass = SIZE_CLASS_MAP[size];
  const borderClass = inverted
    ? 'border border-dashed border-[#DAF1DE]/60'
    : 'border border-dashed border-[#235347]/40';

  return (
    <View
      accessibilityLabel={name}
      testID={`icon-slot-${name}`}
      className={`${sizeClass} ${borderClass} items-center justify-center ${className}`.trim()}
    />
  );
};
