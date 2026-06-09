import Context from '../context';

export default {
    OrderPrivateCoach: {
        // async paymentMethod({ id }: any, args: any, context: any) {
        //   const method = await context.paymentMethod.getByOrderReferenceId(OrderType.PRIVATE_COACH, id);
        //   if (method) return method ? method.paymentMethod : null;
        // },
    },
    Query: {},
    Mutation: {
        buyAPrivateCoach(root: any, {input}: any, context: any) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            if (!context.customerId) {
                throw new Error('Exception');
            }
            return context.buyAPrivateCoach.buy(input, {customerId: context.customerId, source: 'MOBILE'});
        },
        buyAPrivateCoachFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            return context.buyAPrivateCoach.payForSesssionContractFromAdminPlatform(input);
        },

        payPendingAmountFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            return context.buyAPrivateCoach.payPendingAmountFromAdminPlatform(input);
        },
        bookAPrivateCoach(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            if (!context.customerId) {
                throw new Error('Exception');
            }
            return context.buyAPrivateCoach.book(input, {customerId: context.customerId, source: 'MOBILE'});
        },
        bookAPrivateCoachFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            return context.buyAPrivateCoach.book(input, {source: 'ADMIN'});
        },
        updateABookingFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            return context.buyAPrivateCoach.updateABooking(input, {source: 'ADMIN'});
        },
        cancelPTBookingFromAdmin(root: any, { bookingId }: any, context: Context) {
            return context.buyAPrivateCoach.cancelPTBookingFromAdmin(bookingId);
        },
    },
};
