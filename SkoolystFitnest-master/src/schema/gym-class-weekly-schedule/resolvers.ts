export default {
    Query: {
        gymClassSchedule(root: any, {scheduleGroupId}: any, context: any) {
            return context.gymClassWeeklySchedule.loaders.getByGymClassScheduleGroupId.load(scheduleGroupId);
        },
    },
    Mutation: {},
};
