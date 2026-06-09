import Context from '../context'

export default {
    Query: {},
    Mutation: {
        freezeMembership(root: any, {input}: any, context:Context) {
            return context.frozenMembership.freeze(input);
        },
        unfreezeMembership(root: any, {membershipId}: any, context:Context) {
            return context.frozenMembership.unfreeze(membershipId);
        },
    },
};
