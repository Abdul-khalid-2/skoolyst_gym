import Context from '../context';

export default {
    Query: {
        subscriptionPayments(root: any, { paging, params }: any, context: Context) {
            return context.subscriptionPayment.index(paging, params);
        }
    },
    Mutation: {
        updatePaymentStatus(root: any, { input }: any, context: Context) {
            return context.subscriptionPayment.updatePaymentStatus(input);
        },
    },
};
