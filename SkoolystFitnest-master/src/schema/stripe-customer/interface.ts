export interface CreatePaymentIntentInterface {
    amount: number,
    paymentMethodId: string,
    stripeCustomerId: string,
    metadata: any
}