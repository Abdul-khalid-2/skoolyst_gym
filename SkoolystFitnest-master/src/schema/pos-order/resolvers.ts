import Context from '../context';

export default {
    PosOrder: {},
    Query: {
        async posOrderListFromAdmin(root: any, {paging, params}: any, context: Context) {
            params = params || {};
            return context.posOrder.getAll(paging, params);
        },
        async posOrderDetailFromAdmin(root: any, {id, params}: any, context: Context) {
            params = params || {};
            return context.posOrder.getByIdCustom(id, params);
        },
        async posOrderInvoice(root: any, {input}: any, context: Context) {
            return context.buyAPosOrder.posOrderInvoice(input);
        },
    },
    Mutation: {
        buyAPosStoreFromAdminPlatform(root: any, {input}: any, context: Context) {
            input.xAppSource = context.xAppSource;
            input.xAppVersion = context.xAppVersion;
            input.xAppOs = context.xAppOs;
            return context.buyAPosOrder.buy(input);
        },
        updateAPosStoreOrderFromAdminPlatform(root: any, {input}: any, context: Context) {
            return context.buyAPosOrder.updateOrder(input);
        },
    },
};
