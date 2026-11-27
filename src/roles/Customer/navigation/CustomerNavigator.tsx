import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CustomerTabs from './CustomerTabs';
import SettingsScreen from '../features/Settings/screens/SettingsScreen';
import RepairDetailScreen from '../features/Jobs/screens/RepairDetailScreen';
import RepairCheckoutScreen from '../features/Payment/screens/RepairCheckoutScreen';
import ServiceBrowseScreen from '@/features/ServiceBooking/screens/ServiceBrowseScreen';
import ServiceDetailScreen from '@/features/ServiceBooking/screens/ServiceDetailScreen';
import ServiceRequestsScreen from '@/features/ServiceBooking/screens/ServiceRequestsScreen';
import DisputeDetailScreen from '../features/Jobs/screens/DisputeDetailScreen';
import OrdersScreen from '../features/Orders/screens/OrdersScreen';
import OrderDetailScreen from '../features/Orders/screens/OrderDetailScreen';
import { useOrderStatusLiveListener } from '../features/Orders/utils/orderLive';
import { useJobLiveListener } from '../features/Jobs/utils/jobLive';
import ExpertRepairmenScreen from '../features/Repairmen/screens/ExpertRepairmenScreen';
import BlogsScreen from '../features/Blogs/screens/BlogsScreen';
import BlogDetailScreen from '../features/Blogs/screens/BlogDetailScreen';
import AboutScreen from '../features/About/screens/AboutScreen';
import AcademyScreen from '../features/Academy/screens/AcademyScreen';
import CoursesListScreen from '../features/Academy/screens/CoursesListScreen';
import CourseDetailScreen from '../features/Academy/screens/CourseDetailScreen';
import PrivacyPolicyScreen from '@/features/Legal/screens/PrivacyPolicyScreen';
import TermsScreen from '@/features/Legal/screens/TermsScreen';
import FilterScreen from '../features/Product/screens/FilterScreen';
import ProductDetailScreen from '../features/Product/screens/ProductDetailScreen';
import SellerStoreScreen from '../features/Product/screens/SellerStoreScreen';
import CartScreen from '../features/Product/screens/CartScreen';
import CheckoutScreen from '../features/Product/screens/CheckoutScreen';
import WishlistScreen from '../features/Product/screens/WishlistScreen';
import { WishlistProvider } from '../context/WishlistContext';
import { CartProvider } from '../context/CartContext';
import ProfileScreen from '@/features/Profile/screens/ProfileScreen';
import ChangePasswordScreen from '@/features/Profile/screens/ChangePasswordScreen';

// Refurbished screens
import BuyRefurbishedScreen from '@/features/Refurbished/screens/BuyRefurbishedScreen';
import AllGadgetsScreen from '@/features/Refurbished/screens/AllGadgetsScreen';
import RefurbishedProductDetailScreen from '@/features/Refurbished/screens/RefurbishedProductDetailScreen';
import SellRefurbishedScreen from '@/features/Refurbished/screens/SellRefurbishedScreen';
import SelectModelScreen from '@/features/Refurbished/screens/SelectModelScreen';
import SelectVariantScreen from '@/features/Refurbished/screens/SelectVariantScreen';
import DeviceConditionScreen from '@/features/Refurbished/screens/DeviceConditionScreen';
import UploadDeviceMediaScreen from '@/features/Refurbished/screens/UploadDeviceMediaScreen';
import QuoteApplicationScreen from '@/features/Refurbished/screens/QuoteApplicationScreen';
import ApplicationSubmittedScreen from '@/features/Refurbished/screens/ApplicationSubmittedScreen';
import MySellRequestsScreen from '@/features/Refurbished/screens/MySellRequestsScreen';
import NotificationsScreen from '@/features/Notifications/screens/NotificationsScreen';
import ChatListScreen from '@/features/Chat/screens/ChatListScreen';
import ChatDetailScreen from '@/features/Chat/screens/ChatDetailScreen';

const Stack = createNativeStackNavigator();

// Every Customer screen gets registered here. Seller and Repairman never see them.
export default function CustomerNavigator({ onLogout }) {
  useOrderStatusLiveListener();
  useJobLiveListener();

  return (
    <WishlistProvider>
      <CartProvider>
        <Stack.Navigator
        id="Customer"
        screenOptions={{
          headerShown: false,
          // Android ignores animationDuration on its default transition, so we pick
          // one it can actually time. simple_push still reads as a normal push.
          animation: 'simple_push',
          animationDuration: 380,
        }}>
        {/* The bottom tab bar (Home / Repair / Product / Profile) lives here.
            Everything below is pushed on top of it, which hides the tab bar. */}
        <Stack.Screen name="Home" component={CustomerTabs} />
        <Stack.Screen name="Settings">
          {props => <SettingsScreen {...props} onLogout={onLogout} />}
        </Stack.Screen>
        <Stack.Screen name="ChatList">
          {props => <ChatListScreen {...props} role="customer" />}
        </Stack.Screen>
        <Stack.Screen name="ChatDetail">
          {props => <ChatDetailScreen {...props} role="customer" />}
        </Stack.Screen>
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="RepairDetail" component={RepairDetailScreen} />
        <Stack.Screen name="RepairCheckout" component={RepairCheckoutScreen} />
        <Stack.Screen name="ServiceBrowse" component={ServiceBrowseScreen} />
        <Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} />
        <Stack.Screen name="ServiceRequests">
          {props => <ServiceRequestsScreen {...props} role="customer" />}
        </Stack.Screen>
        <Stack.Screen name="DisputeDetail" component={DisputeDetailScreen} />
        <Stack.Screen name="Orders" component={OrdersScreen} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <Stack.Screen name="ExpertRepairmen" component={ExpertRepairmenScreen} />
        <Stack.Screen name="Blogs" component={BlogsScreen} />
        <Stack.Screen name="BlogDetail" component={BlogDetailScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="Academy" component={AcademyScreen} />
        <Stack.Screen name="Courses" component={CoursesListScreen} />
        <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
        <Stack.Screen name="ProductFilter" component={FilterScreen} />
        <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
        <Stack.Screen name="SellerStore" component={SellerStoreScreen} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="Wishlist" component={WishlistScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />

        {/* Refurbished screens */}
        <Stack.Screen name="BuyRefurbished" component={BuyRefurbishedScreen} />
        <Stack.Screen name="AllGadgets" component={AllGadgetsScreen} />
        <Stack.Screen name="RefurbishedProductDetail" component={RefurbishedProductDetailScreen} />
        <Stack.Screen name="SellRefurbished" component={SellRefurbishedScreen} />
        <Stack.Screen name="SelectModel" component={SelectModelScreen} />
        <Stack.Screen name="SelectVariant" component={SelectVariantScreen} />
        <Stack.Screen name="DeviceCondition" component={DeviceConditionScreen} />
        <Stack.Screen name="UploadDeviceMedia" component={UploadDeviceMediaScreen} />
        <Stack.Screen name="QuoteApplication" component={QuoteApplicationScreen} />
        <Stack.Screen name="ApplicationSubmitted" component={ApplicationSubmittedScreen} />
        <Stack.Screen name="MySellRequests" component={MySellRequestsScreen} />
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
      </CartProvider>
    </WishlistProvider>
  );
}
