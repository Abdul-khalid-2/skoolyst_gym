import Context from '../context';

export default {
    Query: {
        gymClass(root: any, {id}: any, context: Context) {
            return context.gymClass.show(id);
        },
        gymClasses(root: any, { paging, params }: any, context: Context) {
            return context.gymClass.getAll(paging, params);
        },
        gymClassesListing(root: any, { params }: any, context: Context) {
            return context.gymClass.gymClassesListing(params);
        },
        allBookedPTClassSessions(root: any, { paging, params }: any, context: Context) {
            return context.gymClass.allBookedPTClassSessions(paging, params);
        },
    },
    Mutation: {
        saveGymClass(root: any, {input}: any, context: Context) {
            return context.gymClass.save(input);
        },
        // deleteAGymClassV2(root: any, {id}: any, context: any) {
        //     return context.gymClassV2.delete(id);
        // },
    },
};
