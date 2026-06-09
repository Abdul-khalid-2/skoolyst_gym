import moment from 'moment-timezone';
import {isEmpty, find} from 'lodash';

// Convenience function.
export const localTimeComponents = (localTime: string) => {
    const components = localTime.split(':').map((s) => parseInt(s, 10));
    return {hours: components[0], minutes: components[1]};
};

export const operatingTime = ({timeZoneIdentifier, weeklySchedule, forDate}: any) => {
    const openingResponse: any = {isOpen: false};

    // Moment uses Sunday(0) to Saturday(6), we want Sunday(1) to Saturday(7).
    let weekDay: any;
    let cursorMoment: any;
    let now: any;
    if (forDate) {
        weekDay = moment(forDate).clone().tz(timeZoneIdentifier).day() + 1;
        cursorMoment = moment(forDate).clone().tz(timeZoneIdentifier).hours(0).minutes(0).seconds(0).milliseconds(0);
        now = moment(forDate).clone().tz(timeZoneIdentifier);
    } else {
        weekDay = moment().clone().tz(timeZoneIdentifier).day() + 1;
        cursorMoment = moment().clone().tz(timeZoneIdentifier).hours(0).minutes(0).seconds(0).milliseconds(0);
        now = moment().clone().tz(timeZoneIdentifier);
    }

    if (isEmpty(weeklySchedule)) {
        return openingResponse;
    }
    const todaySchedule = find(weeklySchedule, (s: any) => s.day === weekDay);
    if (isEmpty(todaySchedule)) {
        return openingResponse;
    }
    if (todaySchedule.closeAllDay) {
        return openingResponse;
    }

    if (todaySchedule.openTime && todaySchedule.openDuration) {
        const components = localTimeComponents(todaySchedule.openTime);
        const begin = cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0);
        const end = begin.clone().add(todaySchedule.openDuration, 'minutes');

        openingResponse.operatingTime = {begin, end};

        if (now.isBetween(begin, end)) {
            openingResponse.isOpen = true;
        }

        openingResponse.startTime = begin.format('HH:mm');
        openingResponse.endTime = end.format('HH:mm');
        openingResponse.operatingTimeStr = openingResponse.startTime + ' - ' + openingResponse.endTime;
        openingResponse.openDuration = todaySchedule.openDuration;
    }

    if (todaySchedule.openAllDay) {
        const begin = cursorMoment.clone().hours(0).minutes(0).seconds(0);
        const end = begin.clone().add(1, 'day');
        openingResponse.operatingTime = {begin, end};
        openingResponse.isOpen = true;
        openingResponse.startTime = begin.format('HH:mm');
        openingResponse.endTime = end.format('HH:mm');
        openingResponse.operatingTimeStr = openingResponse.startTime + ' - ' + openingResponse.endTime;
        openingResponse.openDuration = 1440; // 1 day = 1440 minutes
    }


    return openingResponse;
};


export const openingStatus = ({timeZoneIdentifier, closeAllDay, openAllDay, openTime, openDuration}: any) => {
    const weekDay = moment().clone().tz(timeZoneIdentifier).day() + 1;
    const cursorMoment = moment().clone().tz(timeZoneIdentifier).hours(0).minutes(0).seconds(0).milliseconds(0);
    const now = moment().clone().tz(timeZoneIdentifier);
    const openingResponse: any = {isOpen: false, closeTime: null};
    if (closeAllDay) {
        openingResponse.isOpen = false;
    } else if (openAllDay) {
        const begin = cursorMoment.clone().hours(0).minutes(0).seconds(0);
        const end = begin.clone().add(1, 'day');
        openingResponse.operatingTime = {begin, end};
        openingResponse.isOpen = true;
        openingResponse.startTime = begin.format('HH:mm');
        openingResponse.endTime = end.format('HH:mm');
        openingResponse.operatingTimeStr = openingResponse.startTime + ' - ' + openingResponse.endTime;
        openingResponse.openDuration = 1440; // 1 day = 1440 minutes
    } else if (openTime && openDuration) {

        const components = localTimeComponents(openTime);
        const begin = cursorMoment.clone().hours(components.hours).minutes(components.minutes).seconds(0);
        const end = begin.clone().add(openDuration, 'minutes');

        openingResponse.operatingTime = {begin, end};
        if (now.isBetween(begin, end)) {
            openingResponse.isOpen = true;
        }

        openingResponse.startTime = begin.format('HH:mm');
        openingResponse.endTime = end.format('HH:mm');
        openingResponse.operatingTimeStr = openingResponse.startTime + ' - ' + openingResponse.endTime;
        openingResponse.openDuration = openDuration;
    }
    return openingResponse;
}