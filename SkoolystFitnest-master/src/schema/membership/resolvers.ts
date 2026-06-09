import Context from '../context';

export default {
	Query: {
        memberships(root: any, { paging, params }: any, context: Context){
            return context.membership.index(paging, params);
        },
        customerMemberships(root: any, { paging, params }: any, context: Context){
            return context.membership.customerMemberships(paging, params);
        }
    },
	Mutation: {
		purchaseMembershipByAdmin(root: any, { input }: any, context: Context) {
			return context.membership.purchaseMembership(input);
		},
		payMembershipPendingAmount(root: any, { input }: any, context: Context) {
			return context.membership.payMembershipPendingAmount(input);
		},
		cancelMembershipByAdmin(root: any, { input }: any, context: Context) {
			return context.membership.cancelMembership(input);
		},
		renewMembershipByAdmin(root: any, { input }: any, context: Context) {
			return context.membership.renewMembership(input);
		},
	}
}