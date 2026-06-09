import Context from '../context';

export default {
    Query: {
        expenseCategories(root: any, {countryId}: any, context: Context) {
            return context.expenseCategory.index();
        }
    }
};
