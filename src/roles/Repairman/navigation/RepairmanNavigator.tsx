import { createNativeStackNavigator } from '@react-navigation/native-stack';

import RepairmanBottomTabs from './RepairmanBottomTabs';
import JobBoardDetailScreen from '../features/Jobs/screens/JobBoardDetailScreen';
import SendProposalScreen from '../features/Jobs/screens/SendProposalScreen';
import MyJobDetailScreen from '../features/Jobs/screens/MyJobDetailScreen';
import MyOfferDetailScreen from '../features/Jobs/screens/MyOfferDetailScreen';
import PartsOrderDetailScreen from '../features/PartsOrder/screens/PartsOrderDetailScreen';
import { useRepairmanOfferLiveListener } from '../utils/offerEvents';
import BankingInformationScreen from '../features/Earnings/screens/BankingInformationScreen';
import ChatListScreen from '@/features/Chat/screens/ChatListScreen';
import ChatDetailScreen from '@/features/Chat/screens/ChatDetailScreen';
import NotificationsScreen from '@/features/Notifications/screens/NotificationsScreen';
import SettingsScreen from '../features/Settings/screens/SettingsScreen';

// Screens shared with the Customer side — orders, blogs, academy and so on are
// identical for a repairman, so they're reused rather than copied. The shop is
// not here: only a customer can buy.
// One fix there fixes both roles.
import OrdersScreen from '@/roles/Customer/features/Orders/screens/OrdersScreen';
import OrderDetailScreen from '@/roles/Customer/features/Orders/screens/OrderDetailScreen';
import ExpertRepairmenScreen from '@/roles/Customer/features/Repairmen/screens/ExpertRepairmenScreen';
import AboutScreen from '@/roles/Customer/features/About/screens/AboutScreen';
import PrivacyPolicyScreen from '@/features/Legal/screens/PrivacyPolicyScreen';
import TermsScreen from '@/features/Legal/screens/TermsScreen';
import ProfileScreen from '../features/Profile/screens/ProfileScreen';
import ServiceCatalogScreen from '../features/ServiceCatalog/screens/ServiceCatalogScreen';
import DisputesScreen from '../features/Disputes/screens/DisputesScreen';
import ServiceRequestsScreen from '@/features/ServiceBooking/screens/ServiceRequestsScreen';
import DisputeDetailScreen from '../features/Disputes/screens/DisputeDetailScreen';
import ChangePasswordScreen from '@/features/Profile/screens/ChangePasswordScreen';

// Selling a used device
import SellRefurbishedScreen from '@/features/Refurbished/screens/SellRefurbishedScreen';
import SelectModelScreen from '@/features/Refurbished/screens/SelectModelScreen';
import SelectVariantScreen from '@/features/Refurbished/screens/SelectVariantScreen';
import DeviceConditionScreen from '@/features/Refurbished/screens/DeviceConditionScreen';
import UploadDeviceMediaScreen from '@/features/Refurbished/screens/UploadDeviceMediaScreen';
import QuoteApplicationScreen from '@/features/Refurbished/screens/QuoteApplicationScreen';
import ApplicationSubmittedScreen from '@/features/Refurbished/screens/ApplicationSubmittedScreen';
import MySellRequestsScreen from '@/features/Refurbished/screens/MySellRequestsScreen';
import { useTranslation } from 'react-i18next';

const Stack = createNativeStackNavigator();

export default function RepairmanNavigator({ onLogout }) {
  useTranslation();
  useRepairmanOfferLiveListener();

  return (
    <Stack.Navigator
      id="Repairman"
      screenOptions={{
        headerShown: false,
        animation: 'simple_push',
        animationDuration: 380,
      }}
    >
      {/* The bottom tab bar (Dashboard / Jobs / Earnings / Profile) lives here.
        Everything below is pushed on top of it, which hides the tab bar.
        The jobs board, offers, my jobs, reviews and parts orders are local
        tabs inside the Jobs tab, not routes. */}
      <Stack.Screen name="Home" component={RepairmanBottomTabs} />
      <Stack.Screen name="Settings">
        {props => <SettingsScreen {...props} onLogout={onLogout} />}
      </Stack.Screen>

      <Stack.Screen
        name="JobBoardDetail"
        component={JobBoardDetailScreen}
      />
      <Stack.Screen name="SendProposal" component={SendProposalScreen} />
      <Stack.Screen name="MyJobDetail" component={MyJobDetailScreen} />
      <Stack.Screen name="MyOfferDetail" component={MyOfferDetailScreen} />
      <Stack.Screen
        name="PartsOrderDetail"
        component={PartsOrderDetailScreen}
      />
      <Stack.Screen
        name="BankingInformation"
        component={BankingInformationScreen}
      />
      <Stack.Screen name="ChatList">
        {props => <ChatListScreen {...props} role="repairman" />}
      </Stack.Screen>
      <Stack.Screen name="ChatDetail">
        {props => <ChatDetailScreen {...props} role="repairman" />}
      </Stack.Screen>
      <Stack.Screen name="Notifications" component={NotificationsScreen} />

      <Stack.Screen name="Orders" component={OrdersScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen
        name="ExpertRepairmen"
        component={ExpertRepairmenScreen}
      />
      <Stack.Screen name="About" component={AboutScreen} />

      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ServiceRequests">
        {props => <ServiceRequestsScreen {...props} role="repairman" />}
      </Stack.Screen>
      <Stack.Screen
        name="ServiceCatalog"
        component={ServiceCatalogScreen}
      />
      <Stack.Screen name="Disputes" component={DisputesScreen} />
      <Stack.Screen name="DisputeDetail" component={DisputeDetailScreen} />
      <Stack.Screen
        name="ChangePassword"
        component={ChangePasswordScreen}
      />

      {/* Selling a used device */}
      <Stack.Screen
        name="SellRefurbished"
        component={SellRefurbishedScreen}
      />
      <Stack.Screen name="SelectModel" component={SelectModelScreen} />
      <Stack.Screen name="SelectVariant" component={SelectVariantScreen} />
      <Stack.Screen
        name="DeviceCondition"
        component={DeviceConditionScreen}
      />
      <Stack.Screen
        name="UploadDeviceMedia"
        component={UploadDeviceMediaScreen}
      />
      <Stack.Screen
        name="QuoteApplication"
        component={QuoteApplicationScreen}
      />
      <Stack.Screen
        name="ApplicationSubmitted"
        component={ApplicationSubmittedScreen}
      />
      <Stack.Screen
        name="MySellRequests"
        component={MySellRequestsScreen}
      />

      {/* Legal documents slide up from the bottom instead of in from the side. */}
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
        options={{ animation: 'fade_from_bottom', animationDuration: 600 }}
      />
      <Stack.Screen
        name="Terms"
        component={TermsScreen}
        options={{ animation: 'fade_from_bottom', animationDuration: 600 }}
      />
    </Stack.Navigator>
  );
}
