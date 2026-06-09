import {PaymentStatus} from "../root/enum";

export interface UpdateSubscriptionPaymentInput {
    id: string
    paymentStatus: PaymentStatus
}