import { Schedule } from "../schedule";
import cron from "node-cron";
import {ScheduledJobType} from "../interface";
import {cronConfig} from "../../shared/config";
import Context from "../../schema/context";

export class UnfreezeJob extends Schedule<void, void> {
    context
    constructor(context:Context) {
        super(ScheduledJobType.UnFreezeJob, cronConfig.freezeFrequency);
        this.context = context
    }

    async start(): Promise<void> {
        await this.context.membershipUtils.unfreeze()
    }

    async load(): Promise<void> {
        this.worker?.start();
        this.worker = cron.schedule(this.delay, () => {
            this.start();
        });
    }

    async stop(): Promise<void> {
        console.info("Unfreeze Membership Job isn't handled yet");
    }
}
