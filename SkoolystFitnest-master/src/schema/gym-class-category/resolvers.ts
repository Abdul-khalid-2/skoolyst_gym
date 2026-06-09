export default {
    GymClassCategory: {},
    Query: {
        async gymClassCategory(root: any, {id, gymId, gymIds}: any, context: any) {
            return await context.gymClassCategory.show(id);
        },
        async gymClassCategories(root: any, {paging, params}: any, context: any) {
            return await context.gymClassCategory.getAll(paging, params);
        },
    },
    Mutation: {
        // saveGymClassCategory(root: any, {input}: any, context: any) {
        //     return context.gymClassCategory.save(input);
        // },
    },
};
