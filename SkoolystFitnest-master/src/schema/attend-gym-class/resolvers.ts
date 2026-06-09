import Context from '../context';

export default {
    Query: {},
    Mutation: {
        attendBookedGymClass(root: any, {input}: any, context: Context) {
            return context.attendGymClass.attendBookedGymClass(input);
        },
        attendBookedGymClassByQrCode(root: any, {input}: any, context: Context) {
            return context.attendGymClass.attendBookedGymClassByQrCode(input);
        },
        attendBookedGymClassByQrCodeFromClient(root: any, {input}: any, context: Context) {
            return context.attendGymClass.attendBookedGymClassByQrCodeFromClient(input);
        },
        cancelAttendance(root: any, {input}: any, context: Context) {
            return context.attendGymClass.cancel(input);
        },
    },
};
