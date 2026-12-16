export type CurrencyCode = 'USD' | 'KHR';

export type TransactionEntityType = 'Order' | 'Booking';

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Confirmed'
  | 'Processing'
  | 'Preparing'
  | 'Packed'
  | 'Ready'
  | 'Shipped / Ready for Pickup'
  | 'Delivered / Collected'
  | 'Completed'
  | 'Cancelled'
  | 'Returned';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'In Progress'
  | 'Checked In'
  | 'Completed'
  | 'Cancelled'
  | 'No-show';

export type PaymentStatus =
  | 'Pending'
  | 'Processing'
  | 'Paid'
  | 'Failed'
  | 'Expired'
  | 'Partially Refunded'
  | 'Refunded';

export type PaymentMethodCode =
  | 'Cash'
  | 'KHQR'
  | 'Credit / Debit Card'
  | 'ABA'
  | 'ACLEDA'
  | 'Wing'
  | 'Other';

export type CancellationStatus =
  | 'Requested'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled / Completed';

export type RefundType = 'Full Refund' | 'Partial Refund';

export type RefundStatus =
  | 'Requested'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Processing'
  | 'Completed'
  | 'Failed';

export type SettlementStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Approved'
  | 'Processing'
  | 'Completed'
  | 'Failed'
  | 'On Hold';

export type SettlementPeriodType =
  | 'Daily'
  | 'Weekly'
  | 'Biweekly'
  | 'Monthly'
  | 'Custom Date Range';

export type CommissionModelType = 'Percentage-based' | 'Fixed Amount per Transaction';

export interface TransactionCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  deliveryAddress?: string;
}

export interface TimelineEventRecord {
  id: string;
  status: string;
  updatedBy: string;
  timestamp: string;
  notes: string;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  sku?: string;
  productImage: string;
  productName: string;
  variantLabel?: string;
  selectedOptions: string[];
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface TransactionOrder {
  id: string;
  orderType: 'Product Order' | 'Food & Beverage Order' | 'Sports Retail Order';
  orderDate: string;
  createdAt: string;
  customerId: string;
  merchantId: string;
  shopId: string;
  branchId?: string;
  verticalId: string;
  fulfillmentMethod: string;
  sourceChannel: 'Mobile App (iOS)' | 'Mobile App (Android)' | 'Mobile Web';
  customerNotes: string;
  deliveryAddress?: string;
  items: OrderItemRecord[];
  itemSubtotal: number;
  optionsAddonsTotal: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  finalTotal: number;
  commissionableAmount: number;
  currency: CurrencyCode;
  orderStatus: OrderStatus;
  timeline: TimelineEventRecord[];
}

export interface HotelReservationDetails {
  kind: 'hotel';
  roomType: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guests: number;
  roomQuantity: number;
}

export interface ToursReservationDetails {
  kind: 'tours';
  tourPackage: string;
  departureDate: string;
  departureTime: string;
  participants: number;
  meetingPoint: string;
}

export interface SpaReservationDetails {
  kind: 'spa';
  treatment: string;
  durationMinutes: number;
  appointmentDate: string;
  startTime: string;
  assignedStaff: string;
}

export interface SportsReservationDetails {
  kind: 'sports';
  sportsCategory: 'Activity Booking' | 'Facility Reservation' | 'Classes / Sessions';
  facilityOrCourt: string;
  activityOrClass: string;
  reservationDate: string;
  startTime: string;
  endTime: string;
  participants: number;
}

export type VerticalReservationDetails =
  | HotelReservationDetails
  | ToursReservationDetails
  | SpaReservationDetails
  | SportsReservationDetails;

export interface TransactionBooking {
  id: string;
  bookingType: 'Room Stay' | 'Tour Departure' | 'Spa Appointment' | 'Sports Reservation';
  bookingDate: string;
  createdAt: string;
  customerId: string;
  merchantId: string;
  shopId: string;
  branchId?: string;
  verticalId: string;
  productId: string;
  serviceName: string;
  confirmationMethod: 'Instant Confirmation' | 'Merchant Approval Required';
  customerNotes: string;
  reservationDate: string;
  reservationTime: string;
  reservationDetails: VerticalReservationDetails;
  basePrice: number;
  variantOrPackagePrice: number;
  additionalServicesTotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  commissionableAmount: number;
  currency: CurrencyCode;
  bookingStatus: BookingStatus;
  timeline: TimelineEventRecord[];
}

export interface PaymentMethodConfig {
  id: string;
  code: PaymentMethodCode;
  name: string;
  description: string;
  iconKey: string;
  supportedCurrencies: CurrencyCode[];
  status: 'Active' | 'Inactive';
  settlementLagLabel: string;
}

export interface TransactionPayment {
  id: string;
  relatedEntityType: TransactionEntityType;
  relatedEntityId: string;
  customerId: string;
  merchantId: string;
  shopId: string;
  verticalId: string;
  paymentMethod: PaymentMethodCode;
  paymentReference: string;
  amount: number;
  refundedAmount: number;
  currency: CurrencyCode;
  paymentStatus: PaymentStatus;
  createdAt: string;
  paidAt?: string;
  notes: string;
  history: TimelineEventRecord[];
}

export interface CancellationRequest {
  id: string;
  relatedEntityType: TransactionEntityType;
  relatedEntityId: string;
  customerId: string;
  merchantId: string;
  verticalId: string;
  reasonCategory:
    | 'Schedule Conflict'
    | 'Ordered Wrong Item'
    | 'Merchant Delay / SLA'
    | 'Weather / Travel Change'
    | 'Customer Changed Mind'
    | 'Defective / Wrong SKU';
  customerDescription: string;
  requestedBy: 'Customer' | 'Merchant' | 'Platform Admin';
  requestedAt: string;
  refundEligibilityLabel: 'Eligible (Full)' | 'Eligible (Partial)' | 'Non-Refundable' | 'Pending Assessment';
  cancellationStatus: CancellationStatus;
  reviewNotes: string;
  moreInfoRequestedNote?: string;
  history: TimelineEventRecord[];
}

export interface RefundRequest {
  id: string;
  originalPaymentId: string;
  relatedEntityType: TransactionEntityType;
  relatedEntityId: string;
  customerId: string;
  merchantId: string;
  verticalId: string;
  originalPaidAmount: number;
  previousRefundAmount: number;
  requestedRefundAmount: number;
  currency: CurrencyCode;
  refundType: RefundType;
  refundReason: string;
  refundStatus: RefundStatus;
  requestedAt: string;
  completedAt?: string;
  reviewNotes: string;
  history: TimelineEventRecord[];
}

export interface CommissionRuleMock {
  id: string;
  merchantId: string;
  verticalId: string;
  model: CommissionModelType;
  ratePercent: number;
  fixedAmountPerTx: number;
  currency: CurrencyCode;
  notes: string;
}

export interface SettlementTransactionLine {
  transactionId: string;
  transactionType: TransactionEntityType;
  transactionDate: string;
  verticalId: string;
  grossAmount: number;
  commissionableAmount: number;
  discountContribution: number;
  refundAmount: number;
  commissionAmount: number;
  netAmount: number;
  currency: CurrencyCode;
}

export interface MerchantSettlementRecord {
  id: string;
  merchantId: string;
  shopId: string;
  verticalId: string;
  periodType: SettlementPeriodType;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  settlementDate: string;
  settlementAccountMasked: string;
  commissionModel: CommissionModelType;
  commissionRateOrFixedLabel: string;
  currency: CurrencyCode;
  grossTransactionAmount: number;
  eligibleCommissionableAmount: number;
  discountContribution: number;
  refundDeduction: number;
  platformCommission: number;
  otherDeductions: number;
  merchantAdjustments: number;
  netSettlementAmount: number;
  settlementStatus: SettlementStatus;
  createdAt: string;
  notes: string;
  includedTransactions: SettlementTransactionLine[];
  history: TimelineEventRecord[];
}
