import Context from '../context';

export default {
    Query: {
        gymQrSessions(root: any, { paging, params }: any, context: Context) {
            return context.gymQrSession.index(paging, params);
        },
    },
    Mutation: {
        saveGymQrSession(root: any, {input}: any, context: Context) {
            return context.gymQrSession.save(input);
        },
    },
};
