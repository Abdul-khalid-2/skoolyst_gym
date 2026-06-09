import { Schedule } from "./schedule";
// import { FreezeJob } from "./jobs/FreezeJob";
// import { UnfreezeJob } from "./jobs/UnfreezeJob";
import { GeneralJob } from "./jobs/GeneralJob";
import Context from "../schema/context";

export class JobHandler {
    // FreezeJob
    // UnfreezeJob
    GeneralJob
    constructor(ctx:Context) {
        // this.FreezeJob = new FreezeJob(ctx)
        // this.UnfreezeJob = new UnfreezeJob(ctx)
        this.GeneralJob = new GeneralJob(ctx)
    }

    async startWorkers() {
        await Promise.all(
            Schedule.jobs.map((job: Schedule) => {
                job.load();
                console.info(`${job.type} Job CRON is ready!`);
            })
        );
    }

    async stop() {
        await Promise.all(
            Schedule.jobs.map((job: Schedule) => {
                job.stop();
            })
        );
    }
}
