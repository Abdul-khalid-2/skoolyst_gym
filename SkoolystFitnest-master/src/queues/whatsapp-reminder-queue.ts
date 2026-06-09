import Context from "../schema/context";
import {DoneCallback, Job} from "bull";
import Bull from "bull";
import moment from "moment";
import {Membership} from "../database/entity/Membership";
import {MembershipNotification} from "../database/entity/MembershipNotification";
import {MembershipNotificationType, NotificationDeliveryStatus} from "../schema/membership/enum";

export default class WhatsAppReminderQueue {
    context:Context
    queue
    private static instanceCache: WhatsAppReminderQueue;

    constructor(context: Context) {
        this.context = context;
        this.queue = new Bull('gupshup-whatsapp-messages', {
            redis: { host: process.env.REDIS_HOST, port: parseInt(process.env.REDIS_PORT || '6379'), password: process.env.REDIS_PASSWORD }
        });
        this.process()
    }

    public static instance(context: Context): WhatsAppReminderQueue {
        if (!this.instanceCache) {
            this.instanceCache = new this(context);
        }
        return this.instanceCache;
    }

    private process(){
        this.queue.process(async (job: Job, done:DoneCallback) => {
            const {membership}:any = job.data
            const timezones = membership.gym.brand.country.timezones;

            let offset = 0;
            if (Array.isArray(timezones) && timezones.length > 0) {
                const firstTimezone = timezones[0] as { gmtOffset: number };
                offset = firstTimezone.gmtOffset / 3600;
            }
            this.context.membership.sendMessage({
                gym: membership.gym,
                customer: membership.customer,
                endDate: moment(membership!.endDate).add(offset,'hours').toDate() as Date,
            }).then((res) => {
                done();
            }).catch((e) => {
                throw e
            })
        });

        this.queue.on('completed', async (job:Job) => {
            const query = `UPDATE membership_notifications SET delivery_status = '${NotificationDeliveryStatus.DELIVERED}' WHERE membership_id = '${job.data.membership.id}'`
            console.log(`Processed membership ${job.data.membership.id}`)
            return await this.context.membership.connection.manager.query(query)
        })

        this.queue.on('failed', async (job:Job) => {
            const query = `UPDATE membership_notifications SET delivery_status = '${NotificationDeliveryStatus.FAILED}' WHERE membership_id = '${job.data.membership.id}'`
            console.log('Failed: ',query)
            return await this.context.membership.connection.manager.query(query)
        })

        this.queue.on('stalled', (job: Job) => {
            console.error('Job stalled:', job.data.membership.id);
        });

        this.queue.on('error', (err) => {
            console.error('Queue error:', err);
        });
    }

    public async execute(payload:Membership[]) {
        /**
         * Send 15 messages every second.
         * */
        const chunkSize = 15;
        const delayInMilliSeconds = 1000;
        let batchIndex = 0;
        for (let i = 0; i < payload.length; i += chunkSize) {
            const chunk = payload.slice(i, i + chunkSize);
            const notifications = chunk.map((message) => {
                const membershipNotification = new MembershipNotification()
                membershipNotification.membershipId = message.id
                membershipNotification.gymId = message.gym.id
                membershipNotification.type = MembershipNotificationType.EXPIRY_REMINDER
                membershipNotification.deliveryStatus = NotificationDeliveryStatus.PENDING
                return membershipNotification.save()
            })
            await Promise.all(notifications)

            const delay = batchIndex * delayInMilliSeconds;
            const promises = chunk.map((membership) => {
                return this.queue.add({membership},{ delay, removeOnComplete: true, removeOnFail: true });
            })
            await Promise.all(promises)
            batchIndex++;
        }
    }

}