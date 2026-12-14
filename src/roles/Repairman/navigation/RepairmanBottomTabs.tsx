import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '@/components/Icon';
import Squeeze from '@/components/Squeeze';
import DashboardTabScreen from '../features/Dashboard/screens/DashboardTabScreen';
import JobsScreen from '../features/Jobs/screens/JobsScreen';
import EarningsTabScreen from '../features/Earnings/screens/EarningsTabScreen';
import ProfileScreen from '../features/Profile/screens/ProfileScreen';
import { creditCardBold, homeBold, toolExtra, userBold } from '@/assets/icons';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { useTranslation } from 'react-i18next';

const Tab = createBottomTabNavigator();

const TABS = [
  {
    name: 'DashboardTab',
    label: 'tabs.dashboard',
    icon: homeBold,
    component: DashboardTabScreen,
  },
  { name: 'JobsTab', label: 'tabs.jobs', icon: toolExtra, component: JobsScreen },
  {
    name: 'EarningsTab',
    label: 'tabs.earnings',
    icon: creditCardBold,
    component: EarningsTabScreen,
  },
  {
    name: 'ProfileTab',
    label: 'tabs.profile',
    icon: userBold,
    component: ProfileScreen,
  },
];

// Same floating bar as the Customer side — a plain View rather than React
// Navigation's default, which is the only way to get the rounded card with a
// gap on every side.
function FloatingTabBar({ state, navigation }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.background,
          paddingBottom: insets.bottom + 12,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {state.routes.map((route, index) => {
          const tab = TABS.find(item => item.name === route.name);
          const focused = state.index === index;

          return (
            <Squeeze
              key={route.key}
              onPress={() => navigation.navigate(route.name)}
              style={styles.tabWrap}
            >
              {/* Squeeze only centers this View as a block — without its own
                  alignItems:'center' the icon and label center on different
                  widths and drift apart instead of stacking. */}
              <View style={styles.tab}>
                <Icon
                  source={tab.icon}
                  size={22}
                  color={focused ? colors.primary : colors.textMuted}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.label,
                    { color: focused ? colors.primary : colors.textMuted },
                    focused && { fontFamily: fonts.bold },
                  ]}
                >
                  {t(tab.label)}
                </Text>
              </View>
            </Squeeze>
          );
        })}
      </View>
    </View>
  );
}

const renderTabBar = props => <FloatingTabBar {...props} />;

export default function RepairmanBottomTabs() {
  useTranslation();
  return (
    <Tab.Navigator
      id="RepairmanTabs"
      screenOptions={{ headerShown: false }}
      tabBar={renderTabBar}
    >
      {TABS.map(tab => (
        <Tab.Screen key={tab.name} name={tab.name} component={tab.component} />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 10,
  },
  tabWrap: {
    flex: 1,
  },
  tab: {
    width: '100%',
    alignItems: 'center',
    gap: 4,
  },
  label: {
    width: '100%',
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 11,
  },
});
