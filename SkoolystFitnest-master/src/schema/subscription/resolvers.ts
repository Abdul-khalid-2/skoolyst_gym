import Context from '../context'

export default {
    Query: {
        subscriptionPaymentSchemes(root: any, {brandId}: any, context: any) {
            return context.subscription.subscriptionPaymentSchemes(brandId);
        }
    },
    Mutation: {
        purchaseSubscription(root: any, {input}: any, context: any) {
            return context.subscription.purchaseSubscription(input);
        }
    },
};
