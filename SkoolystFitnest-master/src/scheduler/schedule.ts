import { ScheduledJobType } from "./interface";
import cron from "node-cron";

interface IScheduledJob<DataType, _ResultType> {
    type: ScheduledJobType;

    load(): Promise<void>; // run the cron job function
    start(): Promise<void>; // run the cron job function
    schedule(input: DataType, delay: number): any; // schedule the job running times
    reschedule(input: DataType, delay: number): any; // reschedule the job running times
    restart(): Promise<void>; // stop the cron job function
    stop(): Promise<void>; // stop the cron job function
    get(input: DataType): any; // get details of scheduled job
}

export class Schedule<DataType = any, ResultType = any> implements IScheduledJob<DataType, ResultType> {
    type: ScheduledJobType;
    delay: string;
    worker?: cron.ScheduledTask;

    static jobs: Schedule[] = [];

    constructor(type: ScheduledJobType, delay: string) {
        this.type = type;
        this.delay = delay;
        Schedule.jobs.push(this);
    }

    load(): Promise<void> {
        throw new Error("Method not implemented.");
    }

    start(): Promise<void> {
        throw new Error("Method not implemented.");
    }

    schedule(_input: DataType, _delay: number) {
        throw new Error("Method not implemented.");
    }

    reschedule(_input: DataType, _delay: number) {
        throw new Error("Method not implemented.");
    }

    stop(): any {
        throw new Error("Method not implemented.");
    }

    restart(): any {
        throw new Error("Method not implemented.");
    }

    get(_input: DataType): any {
        throw new Error("Method not implemented.");
    }
}
