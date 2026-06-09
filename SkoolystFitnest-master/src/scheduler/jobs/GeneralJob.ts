import { Schedule } from "../schedule";
import cron from "node-cron";
import {ScheduledJobType} from "../interface";
import {cronConfig} from "../../shared/config";
import Context from "../../schema/context";

export class GeneralJob extends Schedule<void, void> {
    context
    constructor(context:Context) {
        super(ScheduledJobType.GeneralJob, cronConfig.generalFrequency);
        this.context = context
    }

    async start(): Promise<void> {
        await Promise.all([
            this.context.membershipUtils.expireMemberships(),
            this.context.membershipUtils.activateUpcomingMemberships(),
            this.context.discount.expireDiscounts(),
            this.context.sessionContract.expireContracts(),
            this.context.subscription.expireSubscriptions(),
            this.context.membership.initiateGsReminder(),
            this.context.customer.manageCustomerStatus()
        ])
    }

    async load(): Promise<void> {
        this.worker?.start();
        this.worker = cron.schedule(this.delay, () => {
            this.start();
        });
    }

    async stop(): Promise<void> {
        console.info("General Job isn't handled yet");
    }
}
