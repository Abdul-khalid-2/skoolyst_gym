export default {
    GymAdmin: {
        gym({gymId}: any, args: any, context: any) {
            return context.gym.getById(gymId);
        },
        admin({adminId}: any, args: any, context: any) {
            return context.admin.getById(adminId);
        },
    },
    Query: {
        gymAdmin(root: any, {id}: any, context: any) {
            return context.gymAdmin.getById(id);
        },
        gymAdmins(root: any, {paging, params}: any, context: any) {
            return context.gymAdmin.getAll(paging, params);
        },
    },
    Mutation: {
        saveGymAdmin(root: any, {input}: any, context: any) {
            return context.gymAdmin.save(input);
        }
    },
};
