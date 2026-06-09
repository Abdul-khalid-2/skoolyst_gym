import Context from '../context';

export default {
	Query: {
        discount(root: any, { id }: any, context: Context) {
            return context.discount.show(id);
        },
		discounts(root: any, { paging, params }: any, context: Context) {
			return context.discount.getAll(paging, params);
		},
	},
	Mutation: {
		saveDiscount(root: any, { input }: any, context: Context) {
			return context.discount.save(input);
		},
		deleteDiscount(root: any, { discountId }: any, context: Context) {
			return context.discount.delete(discountId);
		},
	}
}