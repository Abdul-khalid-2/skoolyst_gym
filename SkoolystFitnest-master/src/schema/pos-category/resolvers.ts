import Context from '../context';

export default {
    PosCategory: {},
    Query: {
        posCategory(root: any, {id}: any, context: Context) {
            return context.posCategory.getById(id);
        },
        posCategories(root: any, {paging, params}: any, context: Context) {
            return context.posCategory.getAll(paging, params);
        },
    },
    Mutation: {
        savePosCategory(root: any, {input}: any, context: Context) {
            return context.posCategory.save(input);
        },
        deletePosCategory(root: any, {id}: any, context: Context) {
            return context.posCategory.delete({id});
        },
    },
};
