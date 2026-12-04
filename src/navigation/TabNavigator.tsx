import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DoseAlarmOverlay } from '../components/DoseAlarmOverlay';
import { MedicineDetailModal } from '../components/MedicineDetailModal';
import { useMediMind } from '../context/MediMindContext';
import { TRANSLATIONS } from '../i18n/translations';
import { GenericsScreen } from '../screens/GenericsScreen';
import { RecordsScreen } from '../screens/RecordsScreen';
import { ScanScreen } from '../screens/ScanScreen';
import { TodayScreen } from '../screens/TodayScreen';
import { TabKey } from '../types/medical';

interface TabIconPair {
  active: ImageSourcePropType;
  inactive: ImageSourcePropType;
}

const TAB_CUSTOM_ICONS: Record<TabKey, TabIconPair> = {
  Today: {
    active: require('../../assets/icons/tab-today-white.png'),
    inactive: require('../../assets/icons/tab-today-green.png'),
  },
  Scan: {
    active: require('../../assets/icons/tab-scan-white.png'),
    inactive: require('../../assets/icons/tab-scan-green.png'),
  },
  Generics: {
    active: require('../../assets/icons/tab-generics-white.png'),
    inactive: require('../../assets/icons/tab-generics-green.png'),
  },
  Records: {
    active: require('../../assets/icons/tab-records-white.png'),
    inactive: require('../../assets/icons/tab-records-green.png'),
  },
};

interface TabConfig {
  key: TabKey;
  label: string;
}

const TABS: readonly TabConfig[] = [
  { key: 'Today', label: 'Today' },
  { key: 'Scan', label: 'Scan' },
  { key: 'Generics', label: 'Generics' },
  { key: 'Records', label: 'Records' },
] as const;

export const TabNavigator: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    voiceLanguage,
    selectedMedicineTarget,
    closeMedicineDetail,
    handleRemoveMedicine,
  } = useMediMind();
  const insets = useSafeAreaInsets();
  const t = TRANSLATIONS[voiceLanguage];

  const getTabLabel = (key: TabKey): string => {
    switch (key) {
      case 'Today':
        return t.tabToday;
      case 'Scan':
        return t.tabScan;
      case 'Generics':
        return t.tabGenerics;
      case 'Records':
        return t.tabRecords;
    }
  };

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'Today':
        return <TodayScreen />;
      case 'Scan':
        return <ScanScreen />;
      case 'Generics':
        return <GenericsScreen />;
      case 'Records':
        return <RecordsScreen />;
    }
  };

  return (
    <View
      className="flex-1 bg-[#DAF1DE]"
      style={{ paddingTop: insets.top }}
    >
      {/* Active Tab Content */}
      <View className="flex-1">{renderActiveScreen()}</View>

      {/* Custom Minimalist Bottom Navigation Bar */}
      <View
        className="bg-[#DAF1DE] border-t border-[#8EB69B] px-3 pt-2.5 flex-row items-center justify-between gap-2"
        style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const iconPair = TAB_CUSTOM_ICONS[tab.key];
          const label = getTabLabel(tab.key);

          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              className={`flex-1 py-2 px-2 rounded-xl items-center justify-center gap-1 ${
                isActive ? 'bg-[#235347]' : 'bg-[#DAF1DE]'
              }`}
            >
              {/* ICON_SLOT: tab_today / tab_scan / tab_generics / tab_records */}
              <Image
                source={isActive ? iconPair.active : iconPair.inactive}
                style={{ width: 24, height: 24 }}
                resizeMode="contain"
                accessibilityLabel={`${label} tab icon`}
              />
              <Text
                className={`font-grotesk-medium text-xs ${
                  isActive ? 'text-[#DAF1DE]' : 'text-[#235347]/80'
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <MedicineDetailModal
        target={selectedMedicineTarget}
        onClose={closeMedicineDetail}
        onRemoveMedicine={handleRemoveMedicine}
      />

      <DoseAlarmOverlay />
    </View>
  );
};
