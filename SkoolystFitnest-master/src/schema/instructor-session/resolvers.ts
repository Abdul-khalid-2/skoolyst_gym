import moment from 'moment';
import Context from '../context';

import {localTimeComponents} from '../../shared/lib/schedule';

export default {
    InstructorSession: {
        dayName({day}: any, args: any, context: Context) {
            return moment()
                .startOf('week')
                .add(day - 1, 'days')
                .format('dddd');
        },

        openTimeLabel({openTime}: any, args: any, context: Context) {
            const components = localTimeComponents(openTime);
            const cursorMoment = moment().clone().hours(0).minutes(0).seconds(0).milliseconds(0);
            return cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0).format('HH:mm');
        },
        closeTime({openTime, openDuration}: any, args: any, context: Context) {
            const components = localTimeComponents(openTime);
            const cursorMoment = moment().clone().hours(0).minutes(0).seconds(0).milliseconds(0);
            const begin = cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0);
            return begin.clone().add(Number(openDuration), 'minutes').format('HH:mm:ss');
        },
        closeTimeLabel({openTime, openDuration}: any, args: any, context: Context) {
            const components = localTimeComponents(openTime);
            const cursorMoment = moment().clone().hours(0).minutes(0).seconds(0).milliseconds(0);
            const begin = cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0);
            return begin.clone().add(Number(openDuration), 'minutes').format('HH:mm');
        },
    },
    Query: {
        instructorSessions(root: any, {instructorId}: any, context: Context) {
            return context.instructorSession.loaders.getInstructorSessionsByInstructorId.load(instructorId);
        },
    },
    Mutation: {},
};
