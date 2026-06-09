import Context from '../context';

export default {
    Query: {
        isEligibleToBookGymClass(root: any, {params}: any, context: Context) {
            return context.orderGymClass.isEligibleToBookGymClass(params);
        },
        gymClassBookingInvoice(root: any, {params}: any, context: Context) {
            return context.orderGymClass.gymClassBookingInvoice(params);
        },
        getBookedClassQRCode(root: any, {params}: any, context: Context) {
            params.customerId = context.customerId;
            return context.orderGymClass.getBookedClassQRCode(params);
        },
    },
    Mutation: {
        buyAGymClass(root: any, {input}: any, context: Context) {
            input.adminPlatform = false;
            input.bookingFromMember = false;
            if (!context.customerId) {
                throw new Error('Exception');
            }
            input.customerId = context.customerId;
            input.expireCheck = true;

            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;

            return context.buyAGymClass.buyFromAdmin(input);
        },
        buyAGymClassFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.adminPlatform = true;
            input.bookingFromMember = false;
            input.expireCheck = false;

            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;

            return context.buyAGymClass.buyFromAdmin(input);
        },
        bookFromMembershipAGymClass(root: any, {input}: any, context: Context) {
            input.adminPlatform = false;
            input.bookingFromMember = true;
            if (!context.customerId) {
                throw new Error('Exception');
            }
            input.customerId = context.customerId;
            input.expireCheck = true;

            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;

            return context.buyAGymClass.buyFromAdmin(input);
        },
        bookFromMembershipAGymClassFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.adminPlatform = true;
            input.bookingFromMember = true;
            input.expireCheck = false;

            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;

            return context.buyAGymClass.buyFromAdmin(input);
        },
        cancelAGymClass(root: any, {input}: any, context: Context) {
            if (!input.customerId) {
                input.customerId = context.customerId;
            }
            return context.buyAGymClass.cancel(input);
        },
        cancelAGymClassFromAdmin(root: any, {input}: any, context: Context) {
            if (!input.customerId) {
                throw new Error('Exception');
            }
            return context.buyAGymClass.cancel(input);
        },
    }
}
