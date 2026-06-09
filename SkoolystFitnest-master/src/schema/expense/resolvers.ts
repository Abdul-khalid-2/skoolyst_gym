import Context from '../context';

export default {
    Query: {
        expenses(root: any, {paging, params}: any, context: Context) {
            return context.expense.index(paging, params);
        },
    },
    Mutation: {
        createExpense(root: any, {input}: any, context: Context) {
            return context.expense.create(input)
        },
        updateExpense(root: any, {input}: any, context: Context) {
            return context.expense.update(input)
        }
    }
};
