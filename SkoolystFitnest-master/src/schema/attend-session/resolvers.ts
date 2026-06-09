export default {
  AttendSession: {},
  Query: {},
  Mutation: {
    attendSessionByQrCode(root: any, { input }: any, context: any) {
      const customerId = input.customerId ?? context.commonUserId;
      return context.attendSession.attend(customerId, input);
    },
    attendPTSessionFromAdmin(root: any, { bookingId }: any, context: any) {
      return context.attendSession.attendPTSessionFromAdmin(bookingId);
    },
    removePTSessionAttendance(root: any, { bookingId }: any, context: any) {
      return context.attendSession.removePTSessionAttendance(bookingId);
    },
  },
};
