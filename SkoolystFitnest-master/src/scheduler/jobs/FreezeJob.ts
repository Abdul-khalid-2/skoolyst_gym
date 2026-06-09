import { Schedule } from "../schedule";
import cron from "node-cron";
import {ScheduledJobType} from "../interface";
import {cronConfig} from "../../shared/config";
import Context from "../../schema/context";

export class FreezeJob extends Schedule<void, void> {
    context
    constructor(context:Context) {
        super(ScheduledJobType.FreezeJob, cronConfig.freezeFrequency);
        this.context = context
    }

    async start(): Promise<void> {
        await this.context.membershipUtils.freeze()
    }

    async load(): Promise<void> {
        this.worker?.start();
        this.worker = cron.schedule(this.delay, () => {
            this.start();
        });
    }

    async stop(): Promise<void> {
        console.info("Freeze Membership Job isn't handled yet");
    }
}
