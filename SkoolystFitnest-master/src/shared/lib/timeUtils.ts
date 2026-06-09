import moment from "moment";
import {PaymentPlanInterval} from "../../schema/payment-plan/enum";
import {PaymentPlan} from "../../database/entity/PaymentPlan";

export class TimeUtils {

    static calculateEndDate(plan:PaymentPlan, date:moment.Moment):moment.Moment {
        const endDate = date.clone()
        return endDate.add(plan.recursionDuration,plan.recursionPeriod as any)
    }

    static recursionTypeToMs(recursionType:PaymentPlanInterval): number {
        switch (recursionType) {
            case PaymentPlanInterval.DAY:
                return 24 * 60 * 60 * 1000;
            case PaymentPlanInterval.WEEK:
                return 7 * 24 * 60 * 60 * 1000;
            case PaymentPlanInterval.MONTH:
                return 30 * 24 * 60 * 60 * 1000;
            case PaymentPlanInterval.YEAR:
                return 365 * 24 * 60 * 60 * 1000;
        }
    }

    /**
     * Get difference between two days, in the desired period
     * @param date1
     * @param date2
     * @param inPeriod (year, month, week or day)
     * @returns
     */
    static differenceDates(date1: Date, date2: Date, inPeriod: PaymentPlanInterval): number {
        const momDate1 = moment(date1);
        const momDate2 = moment(date2);
        var duration = moment.duration(momDate1.diff(momDate2));
        switch (inPeriod) {
            case PaymentPlanInterval.DAY:
                return Math.abs(Math.ceil(duration.asDays()));
            case PaymentPlanInterval.WEEK:
                return Math.abs(Math.ceil(duration.asWeeks()));
            case PaymentPlanInterval.MONTH:
                return Math.abs(Math.ceil(duration.asMonths()));
            case PaymentPlanInterval.YEAR:
                return Math.abs(Math.ceil(duration.asYears()));
        }
    }

    static getNbDaysFromRecursion(freezeRecursionType: PaymentPlanInterval, freezeRecursionDuration: number) {
        switch (freezeRecursionType) {
            case PaymentPlanInterval.DAY:
                return freezeRecursionDuration;
            case PaymentPlanInterval.WEEK:
                return freezeRecursionDuration * 7;
            case PaymentPlanInterval.MONTH:
                return freezeRecursionDuration * 30;
            case PaymentPlanInterval.YEAR:
                return freezeRecursionDuration * 365;
        }
    }

    /**
     * Add days to a date
     * @param date
     * @param days
     */
    static addDays(date: Date, days: number): Date {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    }

    static addPeriodToDate(period: PaymentPlanInterval, duration: number, startDate: Date): Date {
        const start = moment(startDate);
        switch (period) {
            case PaymentPlanInterval.DAY:
                return start.add(duration, "days").toDate();
            case PaymentPlanInterval.WEEK:
                return start.add(duration, "weeks").toDate();
            case PaymentPlanInterval.MONTH:
                return start.add(duration, "months").toDate();
            case PaymentPlanInterval.YEAR:
                return start.add(duration, "years").toDate();
        }
    }



    /**
     * Return the possible [periodStart,periodEnd] for the given recurring period and duration with the given start date and end date
     * Example:
     * getRecurringDates("month", 3, new Date("2022-01-01"), new Date("2022-12-31"))
     * will return [
     * [new Date("2022-01-01"), new Date("2022-03-31")],
     * [new Date("2022-02-01"), new Date("2022-04-30")],
     * [new Date("2022-03-01"), new Date("2022-05-31")],
     * ...
     * ]
     */
    static getDateRangesForRecurringPeriod(
        startDate: Date,
        endDate: Date,
        recursionPeriod: PaymentPlanInterval,
        recursionDuration: number
    ) {
        const result:any[] = [];
        let currentStart = startDate;
        let currentEnd = TimeUtils.addPeriodToDate(recursionPeriod, recursionDuration, currentStart);
        while (currentEnd <= endDate) {
            result.push({
                startDate: currentStart,
                endDate: currentEnd,
            });
            currentStart = TimeUtils.addPeriodToDate(recursionPeriod, 1, currentStart);
            currentEnd = TimeUtils.addPeriodToDate(recursionPeriod, recursionDuration, currentStart);
        }
        return result;
    }
}
