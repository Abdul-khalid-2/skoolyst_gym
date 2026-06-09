import Context from '../context';

export default {
    PosProduct: {},
    Query: {
        posProduct(root: any, {id}: any, context: Context) {
            const params = {};
            return context.posProduct.getByCustomId(id, params);
        },
        posProducts(root: any, {paging, params}: any, context: Context) {
            return context.posProduct.getAll(paging, params);
        },
    },
    Mutation: {
        savePosProduct(root: any, {input}: any, context: Context) {
            return context.posProduct.save(input);
        },
        deletePosProduct(root: any, {id}: any, context: Context) {
            return context.posProduct.delete({id});
        },
        updateProductInventory(root: any, {input}: any, context: Context) {
            return context.posProduct.updateProductInventory(input);
        },
    },
};
