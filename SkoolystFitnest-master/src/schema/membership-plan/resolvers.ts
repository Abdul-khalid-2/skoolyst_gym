import Context from '../context';

export default {
	Query: {
        membershipPlan(root: any, {id}: any, context: Context) {
            return context.membershipPlan.show(id);
        },
        membershipPlans(root: any, { paging, params }: any, context: Context){
            return context.membershipPlan.getAll(paging, params);
        }
    },
	Mutation: {
        saveMembershipPlan(root: any, { input }: any, context: Context) {
			return context.membershipPlan.save(input);
		}
	}
}