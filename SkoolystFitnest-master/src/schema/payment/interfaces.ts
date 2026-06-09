import {OrderType} from "../root/enum";
import {DateSorting, InvoiceType} from "./enum";

export interface PaymentPayload {
    orderId: string;
    orderType: OrderType;
    orderTypeAction?: any;
    subtotal?: any;
    amount: number;
    joiningFee?: number;
    discountedAmount: number | null;
    discountDetails?: DiscountDetails;
    chargeAmount?: number | null;
    refundAmount?: number | null;
    pendingAmount?: number | null;
    totalTax?: number;
    taxRate?: number;
    currencyCode: any;
    currencySymbol?: any;
    paymentMethod: any;
    customerInitiated: boolean;
    date?: Date | null;
    cocCardId?: any;
    classV2?: any;
    customerId: any;
    isRecurring?: boolean;
    payload: IPaymentRequestExtraPayload;
    isSplitPayment?: boolean,
    isInstallmentPayment?: boolean,
    membershipPaymentId?: any | null;
}

interface DiscountDetails {
    id: string;
    name: string;
    percentage?: number;
    fixedAmount?: number;
    maxLimit?: number;
}


export interface IPaymentRequestPayload {
    orderId: string;
    orderType: any;
    amount: number;
    discount?: number;
    discountDetails?: DiscountDetails;
    adminId?: string;
    currencyCode: string;
    paymentMethod: any;
    cocCardId: string;
    customerId: string;
    isRecurring?: boolean;
    payload?: IPaymentRequestExtraPayload;
    isSplitPayment?: boolean;

}

export interface PaymentFilters {
    invoiceNo?: string
    customerId?: string
    orderType?: OrderType
    orderTypes?: OrderType[]
    gymIds: string[]
    sort?: DateSorting
    startDate?: Date
    endDate?: Date
    discount?: boolean
    invoiceType?: InvoiceType
    leadSource?: string[]
    isLeadOrders?: boolean
}

// extra payload for invoice details per order
export interface IPaymentRequestExtraPayload {
    gymId?: string,
    countryId?: string,
    operationName: string;
    orderTitle: string;
    orderDescription: string | null;
    isShipped: boolean;
    isDelivered: boolean;
    shippingFees?: string;
    deliveryAddress?: string;
    note?: string;
    deliveryEstimatedDateTime?: Date;
    user?: {
        firstName?: string;
        lastName?: string | null;
        email?: string;
    }
}

export interface BillingTotalInterface {
    scheduleId?: string
    scheduleGroupId?: string
    bookedTime?: string
    membershipId?: string
    paymentPlanId?: string
    membershipPlanId?: string
    orderType: OrderType
    customerId: string
    bookedFor?: Date
    bookedTill?: Date
    sessionContractId?: string
    includeJoiningFee?: boolean
    customAmount?: any
}