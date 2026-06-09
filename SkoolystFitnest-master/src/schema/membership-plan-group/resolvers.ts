import Context from '../context';

export default {
	Query: {
        membershipPlanGroup(root: any, {id}: any, context: Context) {
            return context.membershipPlanGroup.show(id);
        },
        membershipPlanGroups(root: any, { paging, params }: any, context: Context){
            return context.membershipPlanGroup.getAll(paging, params);
        }
    },
	Mutation: {
        saveMembershipPlanGroup(root: any, { input }: any, context: Context) {
			return context.membershipPlanGroup.save(input);
		},
        deleteMembershipPlanGroup(root: any, { id }: any, context: Context) {
			return context.membershipPlanGroup.delete(id);
		}
	}
}