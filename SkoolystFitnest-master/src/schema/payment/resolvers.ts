export default {
    Query: {
        payments(root: any, {paging, params}: any, context: any) {
            return context.payment.payments(paging, params);
        },
        paymentsByAuth(root: any, {paging, params}: any, context: any) {
            if (!params)
                params = {};
            params.customerId = context.customerId;
            return context.payment.payments(paging, params);
        }
    },
    Mutation: {
        sendEmailsToPurchasedMemberships(root: any, {params}: any, context: any) {
            if (!params) params = {};
            return context.payment.sendEmailsToPurchasedMemberships(params);
        },
    },
};
