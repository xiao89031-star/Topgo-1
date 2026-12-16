import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_BOOKINGS,
  INITIAL_CANCELLATIONS,
  INITIAL_COMMISSION_RULES,
  INITIAL_ORDERS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PAYMENTS,
  INITIAL_REFUNDS,
  INITIAL_SETTLEMENTS,
  INITIAL_TRANSACTION_CUSTOMERS,
} from '../data/platformTransactionPhase4Seed';
import {
  BookingStatus,
  CancellationRequest,
  CancellationStatus,
  CommissionRuleMock,
  CurrencyCode,
  MerchantSettlementRecord,
  OrderStatus,
  PaymentMethodConfig,
  PaymentStatus,
  RefundRequest,
  RefundStatus,
  RefundType,
  SettlementPeriodType,
  SettlementStatus,
  SettlementTransactionLine,
  TransactionBooking,
  TransactionCustomer,
  TransactionEntityType,
  TransactionOrder,
  TransactionPayment,
} from '../types/platformTransactionPhase4';
import { usePhase3Rules } from './PlatformBusinessRulesPhase3Context';

export interface TxActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface CancellationPolicyAssessment {
  allowed: boolean;
  deadlineHours: number;
  policyText: string;
  refundRuleText: string;
  adminApprovalRequired: boolean;
  warningMessage?: string;
}

interface PlatformTransactionPhase4ContextValue {
  customers: TransactionCustomer[];
  orders: TransactionOrder[];
  bookings: TransactionBooking[];
  payments: TransactionPayment[];
  paymentMethods: PaymentMethodConfig[];
  cancellations: CancellationRequest[];
  refunds: RefundRequest[];
  commissionRules: CommissionRuleMock[];
  settlements: MerchantSettlementRecord[];

  // Helpers
  getCustomerById: (id: string) => TransactionCustomer | undefined;
  getOrderWorkflow: (verticalId: string) => OrderStatus[];
  getBookingWorkflow: (verticalId: string) => BookingStatus[];
  getPaymentsForEntity: (type: TransactionEntityType, entityId: string) => TransactionPayment[];
  getRefundsForEntity: (type: TransactionEntityType, entityId: string) => RefundRequest[];
  getRefundsForPayment: (paymentId: string) => RefundRequest[];
  getRemainingRefundableAmount: (paymentId: string) => number;
  getCompletedSettledTransactionIds: () => Set<string>;
  getActiveSettledTransactionIds: () => Set<string>;
  evaluateCancellationPolicy: (req: CancellationRequest) => CancellationPolicyAssessment;

  // Order Actions
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, notes?: string) => TxActionResult;
  cancelOrderByAdmin: (orderId: string, notes: string) => TxActionResult;

  // Booking Actions
  updateBookingStatus: (
    bookingId: string,
    nextStatus: BookingStatus,
    notes?: string
  ) => TxActionResult;
  modifyBookingDetails: (
    bookingId: string,
    updates: {
      reservationDate: string;
      reservationTime: string;
      customerNotes: string;
      participantsOrGuests?: number;
      assignedStaff?: string;
    }
  ) => TxActionResult;

  // Payment Actions
  simulatePaymentStatusChange: (
    paymentId: string,
    nextStatus: PaymentStatus,
    notes?: string
  ) => TxActionResult;
  togglePaymentMethodStatus: (methodId: string) => void;

  // Cancellation Actions
  updateCancellationWorkflow: (params: {
    cancellationId: string;
    nextStatus: CancellationStatus;
    reviewNotes: string;
    moreInfoNote?: string;
  }) => TxActionResult;
  addCancellationInternalNote: (cancellationId: string, note: string) => TxActionResult;

  // Refund Actions
  createRefundRequest: (params: {
    paymentId: string;
    refundType: RefundType;
    requestedRefundAmount: number;
    refundReason: string;
  }) => TxActionResult<RefundRequest>;
  updateRefundWorkflow: (params: {
    refundId: string;
    nextStatus: RefundStatus;
    reviewNotes: string;
  }) => TxActionResult;

  // Settlement Actions
  updateCommissionRule: (
    ruleId: string,
    updates: Pick<CommissionRuleMock, 'model' | 'ratePercent' | 'fixedAmountPerTx' | 'notes'>
  ) => TxActionResult;
  getEligibleTransactionsForSettlement: (params: {
    merchantId: string;
    verticalId: string;
    periodStart: string;
    periodEnd: string;
    currency: CurrencyCode;
  }) => SettlementTransactionLine[];
  generateSettlementRecord: (params: {
    merchantId: string;
    shopId: string;
    verticalId: string;
    periodType: SettlementPeriodType;
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    settlementAccountMasked: string;
    currency: CurrencyCode;
    otherDeductions: number;
    merchantAdjustments: number;
    notes: string;
    selectedTransactionIds: string[];
  }) => TxActionResult<MerchantSettlementRecord>;
  updateSettlementStatus: (
    settlementId: string,
    nextStatus: SettlementStatus,
    notes: string
  ) => TxActionResult;
}

const PlatformTransactionPhase4Context =
  createContext<PlatformTransactionPhase4ContextValue | null>(null);

function nowStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const PlatformTransactionPhase4Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { getVerticalRules } = usePhase3Rules();

  const [customers] = useState<TransactionCustomer[]>(() =>
    structuredClone(INITIAL_TRANSACTION_CUSTOMERS)
  );
  const [orders, setOrders] = useState<TransactionOrder[]>(() =>
    structuredClone(INITIAL_ORDERS)
  );
  const [bookings, setBookings] = useState<TransactionBooking[]>(() =>
    structuredClone(INITIAL_BOOKINGS)
  );
  const [payments, setPayments] = useState<TransactionPayment[]>(() =>
    structuredClone(INITIAL_PAYMENTS)
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(() =>
    structuredClone(INITIAL_PAYMENT_METHODS)
  );
  const [cancellations, setCancellations] = useState<CancellationRequest[]>(() =>
    structuredClone(INITIAL_CANCELLATIONS)
  );
  const [refunds, setRefunds] = useState<RefundRequest[]>(() =>
    structuredClone(INITIAL_REFUNDS)
  );
  const [commissionRules, setCommissionRules] = useState<CommissionRuleMock[]>(() =>
    structuredClone(INITIAL_COMMISSION_RULES)
  );
  const [settlements, setSettlements] = useState<MerchantSettlementRecord[]>(() =>
    structuredClone(INITIAL_SETTLEMENTS)
  );

  const getCustomerById = (id: string) => customers.find((c) => c.id === id);

  const getOrderWorkflow = (verticalId: string): OrderStatus[] => {
    const rules = getVerticalRules(verticalId);
    if (verticalId === 'vert_food' || verticalId === 'vert_drinks') {
      const configured =
        verticalId === 'vert_food' ? rules?.food?.workflow : rules?.drinks?.workflow;
      if (configured?.length) {
        const hasPreparing = configured.some((s) => s.code === 'PREPARING' && s.enabled);
        const list: OrderStatus[] = ['Pending', 'Accepted'];
        if (hasPreparing) list.push('Preparing');
        list.push('Ready', 'Completed', 'Cancelled');
        return list;
      }
      return ['Pending', 'Accepted', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
    }
    if (verticalId === 'vert_mall') {
      return [
        'Pending',
        'Confirmed',
        'Processing',
        'Packed',
        'Shipped / Ready for Pickup',
        'Delivered / Collected',
        'Completed',
        'Cancelled',
        'Returned',
      ];
    }
    return ['Pending', 'Confirmed', 'Packed', 'Shipped / Ready for Pickup', 'Completed', 'Cancelled'];
  };

  const getBookingWorkflow = (verticalId: string): BookingStatus[] => {
    if (verticalId === 'vert_hotel') {
      return ['Pending', 'Confirmed', 'Checked In', 'Completed', 'Cancelled', 'No-show'];
    }
    return ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'No-show'];
  };

  const getPaymentsForEntity = (type: TransactionEntityType, entityId: string) =>
    payments.filter((p) => p.relatedEntityType === type && p.relatedEntityId === entityId);

  const getRefundsForEntity = (type: TransactionEntityType, entityId: string) =>
    refunds.filter((r) => r.relatedEntityType === type && r.relatedEntityId === entityId);

  const getRefundsForPayment = (paymentId: string) =>
    refunds.filter((r) => r.originalPaymentId === paymentId);

  const getRemainingRefundableAmount = (paymentId: string) => {
    const pay = payments.find((p) => p.id === paymentId);
    if (!pay) return 0;
    return round2(Math.max(0, pay.amount - pay.refundedAmount));
  };

  const getCompletedSettledTransactionIds = () => {
    const ids = new Set<string>();
    for (const stl of settlements) {
      if (stl.settlementStatus === 'Completed') {
        for (const tx of stl.includedTransactions) ids.add(tx.transactionId);
      }
    }
    return ids;
  };

  const getActiveSettledTransactionIds = () => {
    const ids = new Set<string>();
    for (const stl of settlements) {
      if (stl.settlementStatus !== 'Failed') {
        for (const tx of stl.includedTransactions) ids.add(tx.transactionId);
      }
    }
    return ids;
  };

  const evaluateCancellationPolicy = (
    req: CancellationRequest
  ): CancellationPolicyAssessment => {
    const rules = getVerticalRules(req.verticalId);
    const common = rules?.common;
    if (!common) {
      return {
        allowed: true,
        deadlineHours: 2,
        policyText: 'Standard platform cancellation review policy.',
        refundRuleText: 'Manual eligibility verification.',
        adminApprovalRequired: true,
      };
    }

    let warningMessage: string | undefined;
    if (!common.allowCancellation) {
      warningMessage = `${common.verticalName} rules currently disable standard customer cancellations.`;
    } else if (req.refundEligibilityLabel === 'Non-Refundable') {
      warningMessage = `Request is past the ${common.cancellationDeadlineHours}-hour deadline for ${common.verticalName}. Approving cancellation does not grant a full refund.`;
    } else if (req.relatedEntityType === 'Order') {
      const ord = orders.find((o) => o.id === req.relatedEntityId);
      if (ord && ['Completed', 'Delivered / Collected'].includes(ord.orderStatus)) {
        warningMessage = `Order ${ord.id} is already ${ord.orderStatus}; standard pre-dispatch cancellation window has closed.`;
      }
    }

    return {
      allowed: common.allowCancellation,
      deadlineHours: common.cancellationDeadlineHours,
      policyText: common.cancellationPolicyText,
      refundRuleText: common.refundEligibilityRule,
      adminApprovalRequired: common.requireAdminApprovalForCancel,
      warningMessage,
    };
  };

  const updateOrderStatus = (
    orderId: string,
    nextStatus: OrderStatus,
    notes = ''
  ): TxActionResult => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return { ok: false, error: 'Order not found.' };
    if (target.orderStatus === nextStatus) {
      return { ok: false, error: `Order is already ${nextStatus}.` };
    }
    const ts = nowStr();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              orderStatus: nextStatus,
              timeline: [
                ...o.timeline,
                {
                  id: `OT-${Date.now().toString(36)}`,
                  status: nextStatus,
                  updatedBy: 'Platform Admin',
                  timestamp: ts,
                  notes: notes.trim() || `Status updated to ${nextStatus}`,
                },
              ],
            }
          : o
      )
    );
    return { ok: true };
  };

  const cancelOrderByAdmin = (orderId: string, notes: string): TxActionResult =>
    updateOrderStatus(orderId, 'Cancelled', notes || 'Cancelled by Platform Admin');

  const updateBookingStatus = (
    bookingId: string,
    nextStatus: BookingStatus,
    notes = ''
  ): TxActionResult => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, error: 'Booking not found.' };
    if (target.bookingStatus === nextStatus) {
      return { ok: false, error: `Booking is already ${nextStatus}.` };
    }
    const ts = nowStr();
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              bookingStatus: nextStatus,
              timeline: [
                ...b.timeline,
                {
                  id: `BT-${Date.now().toString(36)}`,
                  status: nextStatus,
                  updatedBy: 'Platform Admin',
                  timestamp: ts,
                  notes: notes.trim() || `Booking transitioned to ${nextStatus}`,
                },
              ],
            }
          : b
      )
    );
    return { ok: true };
  };

  const modifyBookingDetails = (
    bookingId: string,
    updates: {
      reservationDate: string;
      reservationTime: string;
      customerNotes: string;
      participantsOrGuests?: number;
      assignedStaff?: string;
    }
  ): TxActionResult => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, error: 'Booking not found.' };
    if (!updates.reservationDate || !updates.reservationTime) {
      return { ok: false, error: 'Reservation date and time are required.' };
    }
    const ts = nowStr();
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        const det = b.reservationDetails;
        let nextDet = det;
        if (det.kind === 'hotel') {
          nextDet = {
            ...det,
            checkInDate: updates.reservationDate,
            guests: updates.participantsOrGuests ?? det.guests,
          };
        } else if (det.kind === 'tours') {
          nextDet = {
            ...det,
            departureDate: updates.reservationDate,
            departureTime: updates.reservationTime,
            participants: updates.participantsOrGuests ?? det.participants,
          };
        } else if (det.kind === 'spa') {
          nextDet = {
            ...det,
            appointmentDate: updates.reservationDate,
            startTime: updates.reservationTime,
            assignedStaff: updates.assignedStaff?.trim() || det.assignedStaff,
          };
        } else if (det.kind === 'sports') {
          nextDet = {
            ...det,
            reservationDate: updates.reservationDate,
            startTime: updates.reservationTime,
            participants: updates.participantsOrGuests ?? det.participants,
          };
        }
        return {
          ...b,
          reservationDate: updates.reservationDate,
          reservationTime: updates.reservationTime,
          customerNotes: updates.customerNotes,
          reservationDetails: nextDet,
          timeline: [
            ...b.timeline,
            {
              id: `BT-${Date.now().toString(36)}`,
              status: b.bookingStatus,
              updatedBy: 'Platform Admin',
              timestamp: ts,
              notes: `Modified reservation schedule to ${updates.reservationDate} ${updates.reservationTime}`,
            },
          ],
        };
      })
    );
    return { ok: true };
  };

  const simulatePaymentStatusChange = (
    paymentId: string,
    nextStatus: PaymentStatus,
    notes = ''
  ): TxActionResult => {
    const pay = payments.find((p) => p.id === paymentId);
    if (!pay) return { ok: false, error: 'Payment record not found.' };
    if (pay.paymentStatus === nextStatus) {
      return { ok: false, error: `Payment is already ${nextStatus}.` };
    }
    const ts = nowStr();
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              paymentStatus: nextStatus,
              paidAt: nextStatus === 'Paid' && !p.paidAt ? ts : p.paidAt,
              notes: notes.trim() || p.notes,
              history: [
                ...p.history,
                {
                  id: `PH-${Date.now().toString(36)}`,
                  status: nextStatus,
                  updatedBy: 'Platform Admin (Simulated)',
                  timestamp: ts,
                  notes:
                    notes.trim() ||
                    `Simulated payment status transition to ${nextStatus} (Order/Booking status independent)`,
                },
              ],
            }
          : p
      )
    );
    return { ok: true };
  };

  const togglePaymentMethodStatus = (methodId: string) => {
    setPaymentMethods((prev) =>
      prev.map((m) =>
        m.id === methodId
          ? { ...m, status: m.status === 'Active' ? 'Inactive' : 'Active' }
          : m
      )
    );
  };

  const updateCancellationWorkflow = (params: {
    cancellationId: string;
    nextStatus: CancellationStatus;
    reviewNotes: string;
    moreInfoNote?: string;
  }): TxActionResult => {
    const req = cancellations.find((c) => c.id === params.cancellationId);
    if (!req) return { ok: false, error: 'Cancellation request not found.' };
    const ts = nowStr();

    setCancellations((prev) =>
      prev.map((c) =>
        c.id === params.cancellationId
          ? {
              ...c,
              cancellationStatus: params.nextStatus,
              reviewNotes: params.reviewNotes.trim() || c.reviewNotes,
              moreInfoRequestedNote: params.moreInfoNote ?? c.moreInfoRequestedNote,
              history: [
                ...c.history,
                {
                  id: `CH-${Date.now().toString(36)}`,
                  status: params.nextStatus,
                  updatedBy: 'Platform Admin',
                  timestamp: ts,
                  notes:
                    params.moreInfoNote ||
                    params.reviewNotes.trim() ||
                    `Updated cancellation status to ${params.nextStatus}`,
                },
              ],
            }
          : c
      )
    );

    // If approved or completed, mark related Order/Booking Cancelled (without auto-refunding!)
    if (params.nextStatus === 'Approved' || params.nextStatus === 'Cancelled / Completed') {
      if (req.relatedEntityType === 'Order') {
        const ord = orders.find((o) => o.id === req.relatedEntityId);
        if (ord && ord.orderStatus !== 'Cancelled') {
          updateOrderStatus(
            ord.id,
            'Cancelled',
            `Cancelled via ${req.id}. Refund remains governed separately.`
          );
        }
      } else {
        const bkg = bookings.find((b) => b.id === req.relatedEntityId);
        if (bkg && bkg.bookingStatus !== 'Cancelled') {
          updateBookingStatus(
            bkg.id,
            'Cancelled',
            `Cancelled via ${req.id}. Refund remains governed separately.`
          );
        }
      }
    }

    return { ok: true };
  };

  const addCancellationInternalNote = (
    cancellationId: string,
    note: string
  ): TxActionResult => {
    if (!note.trim()) return { ok: false, error: 'Internal note cannot be empty.' };
    const ts = nowStr();
    setCancellations((prev) =>
      prev.map((c) =>
        c.id === cancellationId
          ? {
              ...c,
              reviewNotes: note.trim(),
              history: [
                ...c.history,
                {
                  id: `CH-${Date.now().toString(36)}`,
                  status: c.cancellationStatus,
                  updatedBy: 'Platform Admin (Note)',
                  timestamp: ts,
                  notes: note.trim(),
                },
              ],
            }
          : c
      )
    );
    return { ok: true };
  };

  const createRefundRequest = (params: {
    paymentId: string;
    refundType: RefundType;
    requestedRefundAmount: number;
    refundReason: string;
  }): TxActionResult<RefundRequest> => {
    const pay = payments.find((p) => p.id === params.paymentId);
    if (!pay) return { ok: false, error: 'Original payment record not found.' };
    if (pay.paymentStatus !== 'Paid' && pay.paymentStatus !== 'Partially Refunded') {
      return {
        ok: false,
        error: `Only Paid or Partially Refunded payments are eligible for refunds (current status: ${pay.paymentStatus}).`,
      };
    }

    const remaining = round2(pay.amount - pay.refundedAmount);
    if (remaining <= 0) {
      return { ok: false, error: 'This payment has already been fully refunded.' };
    }

    if (Number.isNaN(params.requestedRefundAmount) || params.requestedRefundAmount <= 0) {
      return { ok: false, error: 'Refund amount must be greater than zero.' };
    }

    const amount =
      params.refundType === 'Full Refund' ? remaining : round2(params.requestedRefundAmount);

    if (amount > remaining) {
      return {
        ok: false,
        error: `Requested refund (${amount} ${pay.currency}) exceeds remaining refundable balance (${remaining} ${pay.currency}).`,
      };
    }

    const activeFullExists = refunds.some(
      (r) =>
        r.originalPaymentId === pay.id &&
        r.refundType === 'Full Refund' &&
        !['Rejected', 'Failed'].includes(r.refundStatus)
    );
    if (params.refundType === 'Full Refund' && (pay.refundedAmount > 0 || activeFullExists)) {
      return {
        ok: false,
        error:
          pay.refundedAmount > 0
            ? 'Cannot create a Full Refund after a previous partial refund; create a Partial Refund for the remaining balance.'
            : 'An active Full Refund request already exists for this payment.',
      };
    }

    const activeReserved = round2(
      refunds
        .filter(
          (r) =>
            r.originalPaymentId === pay.id &&
            ['Requested', 'Under Review', 'Approved', 'Processing'].includes(r.refundStatus)
        )
        .reduce((acc, r) => acc + r.requestedRefundAmount, 0)
    );

    if (round2(activeReserved + amount) > remaining) {
      return {
        ok: false,
        error: `Combined active refund requests (${round2(activeReserved + amount)} ${pay.currency}) would exceed remaining refundable balance (${remaining} ${pay.currency}).`,
      };
    }

    if (!params.refundReason.trim()) {
      return { ok: false, error: 'Please provide a clear refund reason.' };
    }

    const nextNum = 8001 + refunds.length;
    const ts = nowStr();
    const created: RefundRequest = {
      id: `REF-${nextNum}`,
      originalPaymentId: pay.id,
      relatedEntityType: pay.relatedEntityType,
      relatedEntityId: pay.relatedEntityId,
      customerId: pay.customerId,
      merchantId: pay.merchantId,
      verticalId: pay.verticalId,
      originalPaidAmount: pay.amount,
      previousRefundAmount: pay.refundedAmount,
      requestedRefundAmount: amount,
      currency: pay.currency,
      refundType: params.refundType,
      refundReason: params.refundReason.trim(),
      refundStatus: 'Requested',
      requestedAt: ts,
      reviewNotes: 'Created by Platform Admin',
      history: [
        {
          id: `RH-${Date.now().toString(36)}`,
          status: 'Requested',
          updatedBy: 'Platform Admin',
          timestamp: ts,
          notes: `Requested ${params.refundType} of ${amount} ${pay.currency}`,
        },
      ],
    };

    setRefunds((prev) => [created, ...prev]);
    return { ok: true, data: created };
  };

  const updateRefundWorkflow = (params: {
    refundId: string;
    nextStatus: RefundStatus;
    reviewNotes: string;
  }): TxActionResult => {
    const req = refunds.find((r) => r.id === params.refundId);
    if (!req) return { ok: false, error: 'Refund request not found.' };
    if (req.refundStatus === 'Completed') {
      return { ok: false, error: 'Completed refunds cannot be modified.' };
    }

    const pay = payments.find((p) => p.id === req.originalPaymentId);
    if (!pay) return { ok: false, error: 'Linked original payment not found.' };

    const remaining = round2(pay.amount - pay.refundedAmount);
    if (
      ['Approved', 'Processing', 'Completed'].includes(params.nextStatus) &&
      req.requestedRefundAmount > remaining
    ) {
      return {
        ok: false,
        error: `Validation failed: requested amount (${req.requestedRefundAmount} ${req.currency}) exceeds remaining refundable amount (${remaining} ${req.currency}).`,
      };
    }

    const ts = nowStr();

    setRefunds((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? {
              ...r,
              refundStatus: params.nextStatus,
              completedAt: params.nextStatus === 'Completed' ? ts : r.completedAt,
              previousRefundAmount:
                params.nextStatus === 'Completed' ? pay.refundedAmount : r.previousRefundAmount,
              reviewNotes: params.reviewNotes.trim() || r.reviewNotes,
              history: [
                ...r.history,
                {
                  id: `RH-${Date.now().toString(36)}`,
                  status: params.nextStatus,
                  updatedBy: 'Platform Admin',
                  timestamp: ts,
                  notes:
                    params.reviewNotes.trim() || `Refund status moved to ${params.nextStatus}`,
                },
              ],
            }
          : r
      )
    );

    if (params.nextStatus === 'Completed') {
      const nextRefundedTotal = round2(pay.refundedAmount + req.requestedRefundAmount);
      const nextPayStatus: PaymentStatus =
        nextRefundedTotal >= pay.amount ? 'Refunded' : 'Partially Refunded';
      setPayments((prev) =>
        prev.map((p) =>
          p.id === pay.id
            ? {
                ...p,
                refundedAmount: nextRefundedTotal,
                paymentStatus: nextPayStatus,
                history: [
                  ...p.history,
                  {
                    id: `PH-${Date.now().toString(36)}`,
                    status: nextPayStatus,
                    updatedBy: 'Refund Engine (Mock)',
                    timestamp: ts,
                    notes: `${req.id} completed (${req.requestedRefundAmount} ${pay.currency}). Total refunded: ${nextRefundedTotal} ${pay.currency}.`,
                  },
                ],
              }
            : p
        )
      );
    }

    return { ok: true };
  };

  const updateCommissionRule = (
    ruleId: string,
    updates: Pick<CommissionRuleMock, 'model' | 'ratePercent' | 'fixedAmountPerTx' | 'notes'>
  ): TxActionResult => {
    if (updates.ratePercent < 0 || updates.ratePercent > 100 || updates.fixedAmountPerTx < 0) {
      return { ok: false, error: 'Commission rate and fixed fees must be valid non-negative numbers.' };
    }
    setCommissionRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, ...updates } : r))
    );
    return { ok: true };
  };

  const getEligibleTransactionsForSettlement = (params: {
    merchantId: string;
    verticalId: string;
    periodStart: string;
    periodEnd: string;
    currency: CurrencyCode;
  }): SettlementTransactionLine[] => {
    const blockedIds = getActiveSettledTransactionIds();
    const rule = commissionRules.find(
      (r) => r.merchantId === params.merchantId && r.verticalId === params.verticalId
    );

    const calcCommission = (commissionable: number) => {
      if (!rule) return round2(commissionable * 0.15);
      if (rule.model === 'Fixed Amount per Transaction') {
        return round2(rule.fixedAmountPerTx);
      }
      return round2((commissionable * rule.ratePercent) / 100);
    };

    const lines: SettlementTransactionLine[] = [];

    for (const o of orders) {
      if (
        o.merchantId === params.merchantId &&
        o.verticalId === params.verticalId &&
        o.currency === params.currency &&
        !blockedIds.has(o.id) &&
        o.orderDate >= params.periodStart &&
        o.orderDate <= params.periodEnd &&
        ['Completed', 'Delivered / Collected', 'Ready', 'Shipped / Ready for Pickup'].includes(
          o.orderStatus
        )
      ) {
        const payList = getPaymentsForEntity('Order', o.id);
        const hasPaid = payList.some(
          (p) => p.paymentStatus === 'Paid' || p.paymentStatus === 'Partially Refunded'
        );
        if (!hasPaid) continue;
        const refundAmt = round2(payList.reduce((acc, p) => acc + p.refundedAmount, 0));
        const comm = calcCommission(o.commissionableAmount);
        lines.push({
          transactionId: o.id,
          transactionType: 'Order',
          transactionDate: o.orderDate,
          verticalId: o.verticalId,
          grossAmount: o.finalTotal,
          commissionableAmount: o.commissionableAmount,
          discountContribution: o.discountAmount,
          refundAmount: refundAmt,
          commissionAmount: comm,
          netAmount: round2(o.finalTotal - refundAmt - comm),
          currency: o.currency,
        });
      }
    }

    for (const b of bookings) {
      if (
        b.merchantId === params.merchantId &&
        b.verticalId === params.verticalId &&
        b.currency === params.currency &&
        !blockedIds.has(b.id) &&
        b.bookingDate >= params.periodStart &&
        b.bookingDate <= params.periodEnd &&
        ['Confirmed', 'Checked In', 'In Progress', 'Completed'].includes(b.bookingStatus)
      ) {
        const payList = getPaymentsForEntity('Booking', b.id);
        const hasPaid = payList.some(
          (p) => p.paymentStatus === 'Paid' || p.paymentStatus === 'Partially Refunded'
        );
        if (!hasPaid) continue;
        const refundAmt = round2(payList.reduce((acc, p) => acc + p.refundedAmount, 0));
        const comm = calcCommission(b.commissionableAmount);
        lines.push({
          transactionId: b.id,
          transactionType: 'Booking',
          transactionDate: b.bookingDate,
          verticalId: b.verticalId,
          grossAmount: b.totalAmount,
          commissionableAmount: b.commissionableAmount,
          discountContribution: b.discountAmount,
          refundAmount: refundAmt,
          commissionAmount: comm,
          netAmount: round2(b.totalAmount - refundAmt - comm),
          currency: b.currency,
        });
      }
    }

    return lines;
  };

  const generateSettlementRecord = (params: {
    merchantId: string;
    shopId: string;
    verticalId: string;
    periodType: SettlementPeriodType;
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    settlementAccountMasked: string;
    currency: CurrencyCode;
    otherDeductions: number;
    merchantAdjustments: number;
    notes: string;
    selectedTransactionIds: string[];
  }): TxActionResult<MerchantSettlementRecord> => {
    const completedIds = getCompletedSettledTransactionIds();
    const activeIds = getActiveSettledTransactionIds();
    for (const txId of params.selectedTransactionIds) {
      if (completedIds.has(txId) || activeIds.has(txId)) {
        return {
          ok: false,
          error: `Transaction ${txId} is already assigned to an existing settlement batch and cannot be settled twice.`,
        };
      }
    }

    const candidates = getEligibleTransactionsForSettlement({
      merchantId: params.merchantId,
      verticalId: params.verticalId,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      currency: params.currency,
    });

    const chosen = candidates.filter((c) => params.selectedTransactionIds.includes(c.transactionId));
    if (chosen.length === 0) {
      return { ok: false, error: 'Select at least one eligible unsettled transaction.' };
    }

    const rule = commissionRules.find(
      (r) => r.merchantId === params.merchantId && r.verticalId === params.verticalId
    );
    const model = rule?.model ?? 'Percentage-based';
    const rateLabel =
      model === 'Fixed Amount per Transaction'
        ? `$${(rule?.fixedAmountPerTx ?? 0).toFixed(2)} × ${chosen.length} tx`
        : `${rule?.ratePercent ?? 15}% of Commissionable Amount`;

    const gross = round2(chosen.reduce((acc, c) => acc + c.grossAmount, 0));
    const commissionable = round2(chosen.reduce((acc, c) => acc + c.commissionableAmount, 0));
    const discountContrib = round2(chosen.reduce((acc, c) => acc + c.discountContribution, 0));
    const refundDed = round2(chosen.reduce((acc, c) => acc + c.refundAmount, 0));
    const comm = round2(chosen.reduce((acc, c) => acc + c.commissionAmount, 0));
    const otherDed = round2(Math.max(0, params.otherDeductions));
    const adj = round2(params.merchantAdjustments);
    const net = round2(gross - refundDed - comm - otherDed + adj);

    const ts = nowStr();
    const created: MerchantSettlementRecord = {
      id: `STL-${6001 + settlements.length}`,
      merchantId: params.merchantId,
      shopId: params.shopId,
      verticalId: params.verticalId,
      periodType: params.periodType,
      periodLabel: params.periodLabel.trim() || `${params.periodStart} – ${params.periodEnd}`,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      settlementDate: ts.slice(0, 10),
      settlementAccountMasked: params.settlementAccountMasked,
      commissionModel: model,
      commissionRateOrFixedLabel: rateLabel,
      currency: params.currency,
      grossTransactionAmount: gross,
      eligibleCommissionableAmount: commissionable,
      discountContribution: discountContrib,
      refundDeduction: refundDed,
      platformCommission: comm,
      otherDeductions: otherDed,
      merchantAdjustments: adj,
      netSettlementAmount: net,
      settlementStatus: 'Draft',
      createdAt: ts,
      notes: params.notes.trim() || 'Generated simulated merchant settlement batch.',
      includedTransactions: chosen,
      history: [
        {
          id: `SH-${Date.now().toString(36)}`,
          status: 'Draft',
          updatedBy: 'Platform Admin',
          timestamp: ts,
          notes: `Generated Draft settlement covering ${chosen.length} transactions`,
        },
      ],
    };

    setSettlements((prev) => [created, ...prev]);
    return { ok: true, data: created };
  };

  const updateSettlementStatus = (
    settlementId: string,
    nextStatus: SettlementStatus,
    notes: string
  ): TxActionResult => {
    const stl = settlements.find((s) => s.id === settlementId);
    if (!stl) return { ok: false, error: 'Settlement record not found.' };
    if (stl.settlementStatus === 'Completed' && nextStatus !== 'Completed') {
      return { ok: false, error: 'Completed settlements are locked and cannot be reverted.' };
    }
    const ts = nowStr();
    setSettlements((prev) =>
      prev.map((s) =>
        s.id === settlementId
          ? {
              ...s,
              settlementStatus: nextStatus,
              notes: notes.trim() || s.notes,
              history: [
                ...s.history,
                {
                  id: `SH-${Date.now().toString(36)}`,
                  status: nextStatus,
                  updatedBy: 'Platform Admin',
                  timestamp: ts,
                  notes: notes.trim() || `Settlement status updated to ${nextStatus}`,
                },
              ],
            }
          : s
      )
    );
    return { ok: true };
  };

  const value = useMemo<PlatformTransactionPhase4ContextValue>(
    () => ({
      customers,
      orders,
      bookings,
      payments,
      paymentMethods,
      cancellations,
      refunds,
      commissionRules,
      settlements,
      getCustomerById,
      getOrderWorkflow,
      getBookingWorkflow,
      getPaymentsForEntity,
      getRefundsForEntity,
      getRefundsForPayment,
      getRemainingRefundableAmount,
      getCompletedSettledTransactionIds,
      getActiveSettledTransactionIds,
      evaluateCancellationPolicy,
      updateOrderStatus,
      cancelOrderByAdmin,
      updateBookingStatus,
      modifyBookingDetails,
      simulatePaymentStatusChange,
      togglePaymentMethodStatus,
      updateCancellationWorkflow,
      addCancellationInternalNote,
      createRefundRequest,
      updateRefundWorkflow,
      updateCommissionRule,
      getEligibleTransactionsForSettlement,
      generateSettlementRecord,
      updateSettlementStatus,
    }),
    [
      customers,
      orders,
      bookings,
      payments,
      paymentMethods,
      cancellations,
      refunds,
      commissionRules,
      settlements,
    ]
  );

  return (
    <PlatformTransactionPhase4Context.Provider value={value}>
      {children}
    </PlatformTransactionPhase4Context.Provider>
  );
};

export function usePhase4Transactions() {
  const ctx = useContext(PlatformTransactionPhase4Context);
  if (!ctx) {
    throw new Error(
      'usePhase4Transactions must be used within a PlatformTransactionPhase4Provider'
    );
  }
  return ctx;
}
