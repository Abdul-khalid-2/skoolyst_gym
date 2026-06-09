import {sortBy} from 'lodash';
import moment from 'moment';
import {localTimeComponents} from '../../shared/lib/schedule';
import Context from "../context";

export default {
    OrderPrivateCoachSession: {
        // instructor({ instructorId }: any, args: any, context: any) {
        //   return context.instructor.getById(instructorId);
        // },
        // customer({ customerId }: any, args: any, context: any) {
        //   return context.customer.getById(customerId);
        // },
        dayName({sessionDate}: any, args: any, context: any) {
            return moment(sessionDate).format('dddd');
        },
        closeTime({openTime, openDuration}: any, args: any, context: any) {
            const components = localTimeComponents(openTime);
            const cursorMoment = moment().clone().hours(0).minutes(0).seconds(0).milliseconds(0);
            const begin = cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0);
            return begin.clone().add(Number(openDuration), 'minutes').format('HH:mm:ss');
        },
        sessionDate({sessionDate}: any, args: any, context: Context) {
            return sessionDate ? moment(sessionDate).format('YYYY-MM-DD') : null
        }
    },
    Query: {
        async instructorBookedSessions(root: any, {instructorId, forDate, timeZoneIdentifier}: any, context: any) {
            return {
                list: sortBy(
                    await context.orderPrivateCoachSession.instructorBookedSessions(instructorId, forDate, timeZoneIdentifier),
                    ['day', 'openTime']
                ),
            };
        },
        async instructorBookedSessionsByAuth(
            root: any,
            {instructorId, serviceId, timeZoneIdentifier}: any,
            context: any
        ) {
            return {
                list: await context.orderPrivateCoachSession.customersBookedSessionsByServiceId(
                    context.customerId,
                    instructorId,
                    serviceId
                ),
            };
        },
        async customerAllBookedSessionsByAuth(root: any, {paging}: any, context: any) {
            return {list: await context.orderPrivateCoachSession.customerAllBookedSessions(context.customerId, paging)};
        },
        async allBookedPTSessions(root: any, {paging, params}: any, context: any) {
            return {list: await context.orderPrivateCoachSession.allBookedPTSessions(paging, params)};
        },
        async singleBookedPTSession(root: any, {bookingId}: any, context: any) {
            return await context.orderPrivateCoachSession.singleBookedPTSession(bookingId);
        },
        async sessionContractBookings(root: any, {paging, params}: any, context: any) {
            return {
                list: await context.orderPrivateCoachSession.sessionContractBookings(context.commonUserId, paging, params),
            };
        },
        async customerSessionsWithInstructor(root: any, {paging, params}: any, context: any) {
            return {
                list: await context.orderPrivateCoachSession.customerSessionsWithInstructor(
                    context.commonUserId,
                    paging,
                    params
                ),
            };
        },
        countAttendedPTSessions(root: any, {params}: any, context: any) {
            return context.orderPrivateCoachSession.countAttendedPTSessions(params);
        },
        bookedPTSessionsCount(root: any, {params}: any, context: any) {
            return context.orderPrivateCoachSession.bookedPTSessionsCount(params);
        },
        ptBookingDetails(root: any, {paging, params}: any, context: any) {
            return context.orderPrivateCoachSession.ptBookingDetails(paging, params);
        },
    },
    Mutation: {
        // DON'T USE X -> Depriecated
        rateInstructorSession(root: any, {input}: any, context: any) {
            return context.orderPrivateCoachSession.rateInstructorSession(context.commonUserId, input);
        },
    },
};
