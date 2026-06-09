import Context from '../context'

export default {
    SessionContract: {},
    Query: {
        sessionContract(root: any, {id}: any, context: any) {
            return context.sessionContract.getOne(id);
        },
        sessionContractCapacityStatus(root: any, {id}: any, context: any) {
            return context.sessionContract.sessionContractCapacityStatus(id);
        },
        sessionContracts(root: any, {paging, params}: any, context: any) {
            return context.sessionContract.getAll(paging, params);
        },
        sessionContractByAuth(root: any, {paging, params}: any, context: any) {
            params = params || {};
            params.customerId = context.commonUserId;
            return context.sessionContract.getAll(paging, params);
        },
        sessionContractCount(root: any, {type}: any, context: any) {
            return context.sessionContract.sessionContractCount(type);
        },
        allSessionContracts(root: any, {params}: any, context: any) {
            return context.sessionContract.allSessionContracts(params);
        }
    },
    Mutation: {
        saveSessionContract(root: any, {input}: any, context: any) {
            return context.sessionContract.save(input);
        },
        cancelSessionContract(root: any, {id, input}: any, context: Context) {
            return context.sessionContract.cancelSessionContract(id, input);
        },
    },
};
