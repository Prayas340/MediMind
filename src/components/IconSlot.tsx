import React from 'react';
import { Image, ImageSourcePropType } from 'react-native';

export interface IconSlotProps {
  /** Identifier matching the asset slot inside assets/icons/ */
  name: string;
  /** Visual dimension preset */
  size?: 'sm' | 'md' | 'lg';
  /** Use light mint asset when rendered inside solid #235347 surfaces */
  inverted?: boolean;
  /** Extra Tailwind/NativeWind utility classes */
  className?: string;
}

const SIZE_PX_MAP: Record<NonNullable<IconSlotProps['size']>, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

interface IconAssetPair {
  pine: ImageSourcePropType;
  mint: ImageSourcePropType;
}

const SLOT_ICON_ASSETS: Record<string, IconAssetPair> = {
  alarm_bell: {
    pine: require('../../assets/icons/slot-alarm_bell-pine.png'),
    mint: require('../../assets/icons/slot-alarm_bell-mint.png'),
  },
  clear_storage: {
    pine: require('../../assets/icons/slot-clear_storage-pine.png'),
    mint: require('../../assets/icons/slot-clear_storage-mint.png'),
  },
  commit_timetable: {
    pine: require('../../assets/icons/slot-commit_timetable-pine.png'),
    mint: require('../../assets/icons/slot-commit_timetable-mint.png'),
  },
  dose_checked: {
    pine: require('../../assets/icons/slot-dose_checked-pine.png'),
    mint: require('../../assets/icons/slot-dose_checked-mint.png'),
  },
  email: {
    pine: require('../../assets/icons/slot-email-pine.png'),
    mint: require('../../assets/icons/slot-email-mint.png'),
  },
  external_link: {
    pine: require('../../assets/icons/slot-external_link-pine.png'),
    mint: require('../../assets/icons/slot-external_link-mint.png'),
  },
  google_logo: {
    pine: require('../../assets/icons/slot-google_logo-pine.png'),
    mint: require('../../assets/icons/slot-google_logo-mint.png'),
  },
  locate_nearest_shop: {
    pine: require('../../assets/icons/slot-locate_nearest_shop-pine.png'),
    mint: require('../../assets/icons/slot-locate_nearest_shop-mint.png'),
  },
  lock: {
    pine: require('../../assets/icons/slot-lock-pine.png'),
    mint: require('../../assets/icons/slot-lock-mint.png'),
  },
  modal_close: {
    pine: require('../../assets/icons/slot-modal_close-pine.png'),
    mint: require('../../assets/icons/slot-modal_close-mint.png'),
  },
  record_detail_chevron: {
    pine: require('../../assets/icons/slot-record_detail_chevron-pine.png'),
    mint: require('../../assets/icons/slot-record_detail_chevron-mint.png'),
  },
  safety_warning_alert: {
    pine: require('../../assets/icons/slot-safety_warning_alert-pine.png'),
    mint: require('../../assets/icons/slot-safety_warning_alert-mint.png'),
  },
  scan_processing: {
    pine: require('../../assets/icons/slot-scan_processing-pine.png'),
    mint: require('../../assets/icons/slot-scan_processing-mint.png'),
  },
  search_generics: {
    pine: require('../../assets/icons/slot-search_generics-pine.png'),
    mint: require('../../assets/icons/slot-search_generics-mint.png'),
  },
  storage_status: {
    pine: require('../../assets/icons/slot-storage_status-pine.png'),
    mint: require('../../assets/icons/slot-storage_status-mint.png'),
  },
  verified_salt: {
    pine: require('../../assets/icons/slot-verified_salt-pine.png'),
    mint: require('../../assets/icons/slot-verified_salt-mint.png'),
  },
  voice_language: {
    pine: require('../../assets/icons/slot-voice_language-pine.png'),
    mint: require('../../assets/icons/slot-voice_language-mint.png'),
  },
};

/**
 * Renders the handcrafted MediMind icon matching each slot name in either
 * #235347 (pine) or #DAF1DE (inverted mint) using local PNG assets.
 */
export const IconSlot: React.FC<IconSlotProps> = ({
  name,
  size = 'md',
  inverted = false,
  className = '',
}) => {
  const px = SIZE_PX_MAP[size];
  const pair = SLOT_ICON_ASSETS[name] ?? SLOT_ICON_ASSETS.verified_salt;

  return (
    <Image
      source={inverted ? pair.mint : pair.pine}
      style={{ width: px, height: px }}
      resizeMode="contain"
      accessibilityLabel={name}
      testID={`icon-slot-${name}`}
      className={className}
    />
  );
};
