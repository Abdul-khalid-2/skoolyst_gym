import {OrderPaymentScheme} from "../membership/interfaces";
import {PaymentStatus} from "../root/enum";

export interface AssignSubscriptionPlan {
    brandId: string
    subscriptionPaymentPlanId?: string
    paymentStatus: PaymentStatus
}

export interface PurchaseSubscription {
    brandId: string
    transactionId?: string
    paymentMethodId?: string
    paymentScheme: OrderPaymentScheme
    subscriptionPaymentPlanId: string
}