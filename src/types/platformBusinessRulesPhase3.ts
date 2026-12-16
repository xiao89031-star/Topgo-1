import { Phase1Status } from './platformConfigPhase1';

export type RuleConfigurationStatus = 'Not Configured' | 'Draft' | 'Active' | 'Inactive';

export type TransactionModelOption =
  | 'Order-based'
  | 'Booking-based'
  | 'Reservation-based'
  | 'Purchase-based'
  | 'Service-based';

export type FulfillmentMethodOption =
  | 'Delivery'
  | 'Pickup'
  | 'Dine-in'
  | 'On-site Service'
  | 'Customer Visit'
  | 'Digital Confirmation'
  | 'Scheduled Service'
  | 'Express Courier';

export type ConfirmationMethodType = 'Instant Confirmation' | 'Merchant Approval Required';

export type CustomerFieldType =
  | 'Text'
  | 'Number'
  | 'Date'
  | 'Phone'
  | 'Email'
  | 'Single Selection'
  | 'Multiple Selection';

export interface DailyScheduleRule {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  open: boolean;
  openTime: string;
  closeTime: string;
}

export interface HolidayScheduleRule {
  id: string;
  date: string;
  name: string;
  closed: boolean;
  specialHours?: string;
}

export interface CustomerRequirementField {
  id: string;
  fieldName: string;
  fieldType: CustomerFieldType;
  required: boolean;
  placeholder: string;
  description: string;
  options?: string[];
  displayOrder: number;
  status: Phase1Status;
}

export interface WorkflowStatusStep {
  id: string;
  code: string;
  displayName: string;
  enabled: boolean;
  order: number;
  customerVisible: boolean;
  locked?: boolean;
}

export interface CommonVerticalBusinessRules {
  verticalId: string;
  verticalCode: string;
  verticalName: string;
  icon: string;
  businessModelLabel: string;
  transactionTypeBadge: string;

  // A. General Settings
  description: string;
  enabled: boolean;
  displayOrder: number;
  defaultCurrency: 'USD' | 'KHR';
  supportedLanguages: ('EN' | 'KH' | 'CN')[];
  configurationStatus: RuleConfigurationStatus;
  lastUpdated: string;

  // B. Business Model
  transactionModels: TransactionModelOption[];
  primaryTransactionModel: TransactionModelOption;

  // C. Fulfillment Settings
  applicableFulfillmentMethods: FulfillmentMethodOption[];
  enabledFulfillmentMethods: FulfillmentMethodOption[];
  fulfillmentNotes: Record<string, string>;

  // D. Operating Hours
  twentyFourHours: boolean;
  weeklySchedule: DailyScheduleRule[];
  temporaryClosure: boolean;
  temporaryClosureReason: string;
  holidays: HolidayScheduleRule[];

  // E. Order / Booking Settings
  ordersOrBookingsEnabled: boolean;
  minAdvanceValue: number;
  minAdvanceUnit: 'Minutes' | 'Hours' | 'Days';
  maxAdvanceDays: number;
  allowSameDay: boolean;
  allowCustomerNotes: boolean;
  requireCustomerPhone: boolean;
  requireCustomerEmail: boolean;
  confirmationMethod: ConfirmationMethodType;
  processingTimeLabel: string;
  capacityLimitPerTransaction: number;

  // F. Cancellation & Modification
  allowCancellation: boolean;
  allowModification: boolean;
  cancellationDeadlineHours: number;
  cancellationPolicyText: string;
  refundEligibilityRule: string;
  requireCancellationReason: boolean;
  requireAdminApprovalForCancel: boolean;

  // G. Customer Requirements
  customerRequirements: CustomerRequirementField[];
}

export interface FoodSpecificRules {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  dineInEnabled: boolean;
  minimumOrderAmount: number;
  estimatedPrepMinutes: number;
  orderAcceptanceMethod: 'Auto-Accept' | 'Manual Restaurant Accept';
  orderCutoffTime: string;
  scheduledOrdersEnabled: boolean;
  allowSpecialInstructions: boolean;

  // B. Food Product Rules
  supportFoodItem: boolean;
  supportMealCombo: boolean;
  supportFoodVariants: boolean;
  supportAddons: boolean;
  supportRequiredOptions: boolean;
  supportOptionalOptions: boolean;

  // C. Workflow
  workflow: WorkflowStatusStep[];

  // D. Food-specific rules
  minPrepMinutes: number;
  maxScheduledOrderDays: number;
  allowOutOfStockProducts: boolean;
  allowOrderNotes: boolean;
  requireOrderConfirmation: boolean;
  allowMultipleItemsPerOrder: boolean;
}

export interface DrinkCustomizationGroupRule {
  id: string;
  name: string;
  options: string[];
  defaultOption: string;
  required: boolean;
  selectionType: 'Single Selection' | 'Multiple Selection';
  additionalPrice: number;
  displayOrder: number;
  enabled: boolean;
}

export interface DrinksSpecificRules {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  dineInEnabled: boolean;
  customizations: DrinkCustomizationGroupRule[];
  workflow: WorkflowStatusStep[];

  // D. Drinks-specific rules
  defaultPrepMinutes: number;
  minimumOrderAmount: number;
  maxCustomizationOptions: number;
  scheduledOrdersEnabled: boolean;
  allowCustomerNotes: boolean;
  outOfStockBehavior: 'Hide Out-of-stock Item' | 'Show Disabled Badge' | 'Allow Alternative Suggestion';
}

export interface HotelRoomConfigRule {
  id: string;
  productId: string;
  roomType: string;
  roomCapacity: number;
  adultCapacity: number;
  childrenCapacity: number;
  bedType: string;
  facilities: string[];
  status: Phase1Status;
}

export interface HotelSpecificRules {
  enableRoomBooking: boolean;
  bookingConfirmationMode: 'Instant Booking' | 'Booking Confirmation Required';
  minStayNights: number;
  maxStayNights: number;
  minAdvanceBookingHours: number;
  maxAdvanceBookingDays: number;
  checkInTime: string;
  checkOutTime: string;
  allowSameDayBooking: boolean;
  rooms: HotelRoomConfigRule[];
  blockedDates: { date: string; reason: string }[];
  // D. Hotel Pricing Rules
  weekendSurchargePercent: number;
  peakSeasonPricingEnabled: boolean;
  extraAdultFeeUsd: number;
  childrenStayFreeMaxAge: number;
  serviceChargePercent: number;
  cityTaxPercent: number;
  workflow: WorkflowStatusStep[];
}

export interface MallSpecificRules {
  courierDeliveryEnabled: boolean;
  expressSameDayEnabled: boolean;
  inStorePickupEnabled: boolean;
  minimumOrderAmount: number;
  freeShippingThresholdUsd: number;
  packagingDispatchHours: number;
  returnWindowDays: number;
  enforceUniqueSku: boolean;
  enforceVariantMatrix: boolean;
  lowStockAlertThreshold: number;
  outOfStockBehavior: 'Show Out of Stock' | 'Hide Out-of-stock Variants';
  allowMultiShopCartSplit: boolean;
  warrantyBadgeRequired: boolean;
  workflow: WorkflowStatusStep[];
}

export interface ToursSpecificRules {
  instantConfirmation: boolean;
  minParticipants: number;
  maxParticipants: number;
  bookingCutoffHours: number;
  maxAdvanceDays: number;
  meetingCheckInMinutes: number;
  allowPrivateCharter: boolean;
  requirePickupLocation: boolean;
  weatherReschedulePolicy: string;
  supportedGuideLanguages: string[];
  childDiscountPercent: number;
  blockedDepartureDates: { date: string; reason: string }[];
  workflow: WorkflowStatusStep[];
}

export interface SportsSpecificRules {
  enabledModes: ('Court / Slot Rental' | 'Coaching / Class Session' | 'Day Pass / Membership')[];
  defaultSlotMinutes: number;
  bufferMinutesBetweenSlots: number;
  maxCourtsPerBooking: number;
  maxBookingsPerUserPerDay: number;
  equipmentRentalAvailable: boolean;
  peakHourSurchargePercent: number;
  peakHourWindow: string;
  rainOutdoorRescheduleEnabled: boolean;
  workflow: WorkflowStatusStep[];
}

export interface SpaSpecificRules {
  instantConfirmation: boolean;
  supportedDurationsMinutes: number[];
  roomTurnoverBufferMinutes: number;
  allowTherapistGenderPreference: boolean;
  allowCoupleSuiteBooking: boolean;
  requireHealthScreeningNote: boolean;
  arrivalLeadMinutes: number;
  addonUpsellLimit: number;
  workflow: WorkflowStatusStep[];
}

export interface VerticalRulesBundle {
  common: CommonVerticalBusinessRules;
  food?: FoodSpecificRules;
  drinks?: DrinksSpecificRules;
  hotel?: HotelSpecificRules;
  mall?: MallSpecificRules;
  tours?: ToursSpecificRules;
  sports?: SportsSpecificRules;
  spa?: SpaSpecificRules;
}

export interface SharedBusinessPolicies {
  platformBaseCurrency: 'USD' | 'KHR';
  khrExchangeRate: number;
  taxRatePercent: number;
  serviceFeeIncludedInDisplayPrice: boolean;
  autoCancelUnpaidMinutes: number;
  merchantConfirmationSlaMinutes: number;
  requirePhoneVerificationAtCheckout: boolean;
  enforcePhase1ActiveCategoriesOnly: boolean;
  enforcePhase2SkuUniqueness: boolean;
  enforceBookingModelForExperiences: boolean;
  globalHolidayNotice: string;
  customerSupportHotline: string;
  lastUpdated: string;
}
