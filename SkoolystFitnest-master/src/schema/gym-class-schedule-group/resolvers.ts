import Context from '../context';
import moment from "moment";

export default {
    GymClassScheduleGroup: {
        // schedule({id}: any, args: any, context: any) {
        //     return context.gymClassWeeklySchedule.loaders.getByGymClassScheduleGroupId.load(id);
        // },
        gymClassMembershipPrices({id}: any, args: any, context: Context) {
            return context.gymClassScheduleGroup.getMembershipPricesByClassId(id);
        },
        startDate({ startDate }: any, args: any, context: Context) {
            return startDate ? moment(startDate).format('YYYY-MM-DD') : null
        },
    },
    Query: {
        gymClassGroupSchedule(root: any, {id}: any, context: Context) {
            return context.gymClassScheduleGroup.show(id);
        },
        gymClassGroupSchedules(root: any, {paging, params}: any, context: Context) {
            return context.gymClassScheduleGroup.index(paging, params);
        },
    },
    Mutation: {
        saveGymClassScheduleGroup(root: any, {input}: any, context: Context) {
            return context.gymClassScheduleGroup.save(input);
        },
        regenerateGymClassQrCodeV2(root: any, {id}: any, context: Context) {
            return context.gymClassScheduleGroup.regenerateGymClassQrCode(id);
        },
        modifyGymClassSchedule(root: any, {input}: any, context: Context) {
            return context.gymClassScheduleGroup.modifyGymClassSchedule(input);
        },
        cancelGymClassSchedule(root: any, {input}: any, context: Context) {
            return context.gymClassScheduleGroup.cancelGymClassSchedule(input);
        },
    },
};
