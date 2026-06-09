import Context from "../schema/context";
import {DoneCallback, Job} from "bull";
import Bull from "bull";
import {In} from "typeorm";
import {GymQrSessionState, GymQrSessionType, SaveGymQrSessionInput} from "../schema/gym-qr-session/interface";

export default class BiometricAttendanceQueue {
    context:Context
    queue
    private static instanceCache: BiometricAttendanceQueue;

    constructor(context: Context) {
        this.context = context;
        this.queue = new Bull('biometric-attendance', {
            redis: { host: process.env.REDIS_HOST, port: parseInt(process.env.REDIS_PORT || '6379'), password: process.env.REDIS_PASSWORD }
        });
        this.process()
    }

    public static instance(context: Context): BiometricAttendanceQueue {
        if (!this.instanceCache) {
            this.instanceCache = new this(context);
        }
        return this.instanceCache;
    }

    public getState(deviceBrand:string,attendee:any){
        switch (deviceBrand) {
            case 'zkteco':
            default:
                if(Number(attendee.state) === 0)
                    return GymQrSessionState.CHECK_IN
                if(Number(attendee.state) === 1)
                    return GymQrSessionState.CHECK_OUT
                if(Number(attendee.state) === 4)
                    return GymQrSessionState.OVERTIME_IN
                if(Number(attendee.state) === 5)
                    return GymQrSessionState.OVERTIME_OUT
                break
        }
    }

    private process(){
        this.queue.process(async (job: Job, done:DoneCallback) => {
            const {gymId, deviceBrand, attendance}:any = job.data
            const userIds = attendance.map((e:any) => e.userId)
            const admins = await this.context.admin._getGymBasedAdmins(gymId)
            const customers = await this.context.customer.repository.findBy({
                gymId,
                biometricUserId: In(userIds)
            })
            const promises = []
            for (const attendee of attendance) {
                const admin:any = admins.find((e:any) => e.biometricUserId === attendee.userId)
                const customer:any = customers.find((e:any) => e.biometricUserId === attendee.userId)
                const input = {
                    gymId,
                    type: GymQrSessionType.FINGERPRINT,
                    state:this.getState(deviceBrand, attendee),
                    bioDate:attendee.bioDate,
                    bioTime:attendee.bioTime,
                } as SaveGymQrSessionInput

                if(customer || admin){
                    input.adminIds = admin?.id ? [admin?.id] : undefined
                    input.customerIds = customer?.id ? [customer?.id] : undefined
                    promises.push(this.context.gymQrSession.store(input))
                }
            }
            await Promise.all(promises)
            done();
        })

        this.queue.on('completed', async (job:Job) => {
            console.log(`Processed gym attendance: ${job.data.gymId}`)
        })

        this.queue.on('failed', async (job:Job) => {
            console.log(`Failed gym attendance:`)
        })

        this.queue.on('stalled', (job: Job) => {
            console.log(`Stalled gym attendance:`)
        });

        this.queue.on('error', (err) => {
            console.error('Queue error:', err);
        });
    }

    public async execute(payload:any) {
        const { gymId, deviceBrand, attendance } = payload
        const chunkSize = 15;
        const delayInMilliSeconds = 5000;
        let batchIndex = 0;
        const promises = []
        for (let i = 0; i < attendance.length; i += chunkSize) {
            const chunk = attendance.slice(i, i + chunkSize);
            const delay = batchIndex * delayInMilliSeconds;
            promises.push(this.queue.add({gymId, deviceBrand, attendance:chunk},{ delay, removeOnComplete: true, removeOnFail: true }))
            batchIndex++;
        }
        await Promise.all(promises)
    }
}