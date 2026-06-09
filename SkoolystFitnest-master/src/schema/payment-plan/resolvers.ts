import Context from '../context';

export default {
	Query: {
        paymentPlan(root: any, {id}: any, context: Context) {
            return context.paymentPlan.show(id);
        },
        paymentPlans(root: any, { paging, params }: any, context: Context){
            return context.paymentPlan.getAll(paging, params);
        }
    },
	Mutation: {
        savePaymentPlan(root: any, { input }: any, context: Context) {
			return context.paymentPlan.save(input);
		},
        deletePaymentPlan(root: any, { id }: any, context: Context) {
			return context.paymentPlan.delete(id);
		}
	}
}