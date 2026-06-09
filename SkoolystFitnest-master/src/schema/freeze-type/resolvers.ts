import Context from '../context'

export default {
    Query: {
        freezeTypes(root: any, {paging, params}: any, context: Context) {
            return context.freezeType.getAll(paging, params);
        },
    },
    Mutation: {
        saveFreezeType(root: any, {input}: any, context:Context) {
            return context.freezeType.save(input);
        },
        deleteFreezeType(root: any, { id }: any, context: Context) {
            return context.freezeType.delete(id);
        },
    },
};
