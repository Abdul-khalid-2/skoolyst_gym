import Context from '../context';

export default {
    Query: {
        ptCommission(root: any, {paging, params}: any, context: Context) {
            return context.commission.ptCommission(paging, params);
        }
    }
};
