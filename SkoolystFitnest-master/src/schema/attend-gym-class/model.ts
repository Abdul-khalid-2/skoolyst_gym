import BaseModel from '../baseModel';
import {AttendGymClass as AttendGymClassEntity} from '../../database/entity/AttendGymClass';
import {AttendGymClassError, GymClassAttendStatus} from './enum';
import {createLoaders} from './loaders';
import {isEmpty} from 'lodash';
import moment from 'moment-timezone';
//import {IStandardNotificationInput} from '../../interfaces/notifications';
import {accessRulesByRoleHierarchy} from '../../shared/directives/DataRoleUtils';
import {GymClassStatus} from "../gym-class/enum";
import {PaymentStatus} from "../root/enum";
import {AttendBookedGymClassParams} from "./interface";
import {In} from "typeorm";

export default class AttendGymClass extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(AttendGymClassEntity), context);
        this.loaders = createLoaders(this);
    }

    ifAlreadyAttended(customerId: string, scheduleId: string, bookedFor: string, bookedTime: string) {
        return this.repository.findOne({
            where: {
                customerId,
                scheduleId,
                bookedFor,
                bookedTime,
                status: GymClassAttendStatus.ATTENDED.toString(),
            },
        });
    }

    ifAlreadyExists(customerId: string, orderGymClassId: string) {
        return this.repository.findOne({
            where: {
                customerId,
                orderGymClassId,
            },
        });
    }

    async attendBookedGymClassByQrCodeValidate(input: any) {
        const errors = [];
        let errorMessage = '';
        const auth = this.context.auth;
        const data: any = {
            orderGymClass: await this.context.orderGymClass.getByQrCode(input.qrCode),
        };

        // if (!input.customerId) {
        //   errors.push(AttendGymClassError.INVALID_CUSTOMER);
        // }

        if (!data.orderGymClass) {
            errors.push(AttendGymClassError.INVALID_CODE);
            errorMessage = 'Invalid code';
        } else if (data.orderGymClass.paymentStatus !== PaymentStatus.SUCCESS) {
            errors.push(AttendGymClassError.NOT_PAID);
            errorMessage = 'Not paid yet';
        } else if (data.orderGymClass.status !== GymClassStatus.ACTIVE) {
            errors.push(AttendGymClassError.NOT_ACTIVE);
            errorMessage = 'Class is not active anymore';
        }
            // else if (data.orderGymClass.customerId != input.customerId) {
            //   errors.push(AttendGymClassError.NOT_ALLOWED);
        // }
        else {
            data.existingEntity = await this.ifAlreadyExists(data.orderGymClass.customerId, data.orderGymClass.id),
                data.gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(data.orderGymClass.scheduleGroupId);
            data.gymClass = await this.context.gymClass.repository.findOne({
                relations: ['brand','brand.country'],
                where: { id: data.gymClassScheduleGroup.gymClassId }
            });
            if (data.gymClass) {
                // role and permission check
                const allowed = await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.gymClass.gymId,
                    brandId: data.gymClass.brandId,
                });
                // end role and permission check
                if (allowed) {
                    const country = data.gymClass.brand.country
                    if (country) {
                        const existingGymClass = data.orderGymClass;

                        const curDateTime = moment().tz(country.timeZoneIdentifier).format('YYYY-MM-DD HH:mm:ss');
                        const reqClassStartDateTime = moment(existingGymClass.bookedFor + ' ' + existingGymClass.bookedTime).format(
                            'YYYY-MM-DD HH:mm:ss'
                        );
                        const reqClassEndDateTime = moment(existingGymClass.bookedFor + ' ' + existingGymClass.bookedTime)
                            .add(existingGymClass.duration, 'minutes')
                            .format('YYYY-MM-DD HH:mm:ss');

                        if (0/*reqClassEndDateTime <= curDateTime*/) {
                            errors.push(AttendGymClassError.EXPIRED);
                            errorMessage = 'Class is expired';
                        }
                            // restrict for future classes happening after today
                            // else if (
                            //   reqClassStartDateTime >
                            //   moment().tz(country.timeZoneIdentifier).format('YYYY-MM-DD') + ' 23:59:59'
                            // ) {
                            //   errors.push(AttendGymClassError.INVALID_CLASS_DATETIME);
                        // }
                        else {
                            const checkId = await this.ifAlreadyAttended(
                                existingGymClass.customerId,
                                data.orderGymClass.scheduleId,
                                existingGymClass.bookedFor,
                                existingGymClass.bookedTime
                            );

                            if (checkId) {
                                errors.push(AttendGymClassError.ALREADY_ATTENDED);
                                errorMessage = 'Class is already attended';
                            }
                        }
                    } else {
                        errors.push(AttendGymClassError.UNKNOWN);
                        errorMessage = 'Unknown error';
                    }
                } else {
                    errors.push(AttendGymClassError.NOT_ALLOWED);
                    errorMessage = 'Not allowed';
                }
            } else {
                errors.push(AttendGymClassError.UNKNOWN);
                errorMessage = 'Unknown error';
            }
        }

        return {errors, data, errorMessage};
    }

    async attendBookedGymClassValidate(input:AttendBookedGymClassParams){
        const {customerIds, bookedFor, bookedTime, scheduleId, scheduleGroupId} = input
        const data: any = {
            orderGymClasses: await this.context.orderGymClass.repository.findBy({
                bookedFor, bookedTime, scheduleId,
                customerId: In(customerIds)
            }),
        }
        if (!data.orderGymClasses) {
            return this.formatErrors([AttendGymClassError.INVALID_CODE],'Booking not found')
        }

        if(moment(bookedFor).isAfter(moment(),'day')){
            return this.formatErrors([AttendGymClassError.NOT_ALLOWED],"Attendance for upcoming classes can't be marked.")
        }

        const attendanceCount = await this.repository.count({
            where: data.orderGymClasses.map((e: any) => ({
                customerId: e.customerId,
                scheduleId: e.scheduleId,
                bookedFor: e.bookedFor,
                bookedTime: e.bookedTime,
                status: GymClassAttendStatus.ATTENDED.toString(),
            }))
        });
        if(attendanceCount){
            return this.formatErrors([AttendGymClassError.ALREADY_ATTENDED],'Class already attended by '+attendanceCount+' members.')
        }

        data.gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(scheduleGroupId);
        if (!data.gymClassScheduleGroup) {
            return this.formatErrors([AttendGymClassError.INVALID_CODE],'Schedule group not found')
        }

        data.gymClass = await this.context.gymClass.repository.findOneBy({id: data.gymClassScheduleGroup.gymClassId})
        if(!await accessRulesByRoleHierarchy(this.context, {brandId: data.gymClass.brandId})){
            return this.formatErrors([AttendGymClassError.NOT_ALLOWED],'Permission denied')
        }
        return { data, errors: [], errorMessage: '' }
    }

    async attendBookedGymClass(input:AttendBookedGymClassParams){
        const {data, errors, errorMessage} = await this.attendBookedGymClassValidate(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }
        await this.repository
            .createQueryBuilder()
            .insert()
            .values(
                data.orderGymClasses.map((e: any) => ({
                    customerId: e.customerId,
                    scheduleId: e.scheduleId,
                    scheduleGroupId: e.scheduleGroupId,
                    bookedFor: e.bookedFor,
                    bookedTime: e.bookedTime,
                    orderGymClassId: e.id
                }))
            ).execute()
        return {success: true};
    }

    async attendBookedGymClassByQrCode(input: any) {
        try {
            const {data, errors, errorMessage} = await this.attendBookedGymClassByQrCodeValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {gymClass, orderGymClass, existingEntity} = data;

            if (existingEntity) {
                existingEntity.status = GymClassAttendStatus.ATTENDED;
                await this.connection.manager.save(existingEntity);
            } else {
                await this.repository
                    .createQueryBuilder()
                    .insert()
                    .values({
                        customerId: orderGymClass.customerId,
                        scheduleGroupId: orderGymClass.scheduleGroupId,
                        scheduleId: orderGymClass.scheduleId,
                        bookedFor: orderGymClass.bookedFor,
                        bookedTime: orderGymClass.bookedTime,
                        orderGymClassId: orderGymClass.id,
                    })
                    .execute();
            }

            // const lead = await getLeadByCustomerIdAndGymId(gymClass.gymId, orderGymClass.customerId);
            // if (lead) {
            //     const standardNotification: IStandardNotificationInput = {
            //         title: 'Great news!',
            //         description: `Your attendance for the class ${gymClass.name} has been marked. Enjoy your class!`,
            //         receiverId: lead.id,
            //         receiverName: '',
            //         userApplication: 'WHITE_LABEL',
            //         sourceEntity: 'classBookingSuccess',
            //         sourceId: orderGymClass.id,
            //     };
            //     // send push notification
            //     this.sendPushNotification(standardNotification);
            // }

            //const schedule = await this.context.gymClassWeeklySchedule.getById(orderGymClass.scheduleId);
            // this.context.kafkaProducer.publish(PublishToTopics.AttendedGymClass, {
            //     ownerId: orderGymClass?.customerId,
            //     gymId: gymClass?.gymId,
            //     adminId: this.context.adminId,
            //     gymClass: {
            //         id: gymClass?.id,
            //         name: gymClass?.name,
            //         instructorIds: schedule?.instructorIds, //gymClassScheduleGroup.instructorIds,
            //         bookedFor: orderGymClass.bookedFor,
            //         bookedTime: orderGymClass!.bookedTime,
            //         salesBy: orderGymClass!.salesBy,
            //     },
            // });

            return {success: true};
        } catch (error: any) {
            console.log('error', error);
            return {success: false};
        }
    }

    async attendBookedGymClassByQrCodeFromClient(input: any) {
        try {
            const {data, errors, errorMessage} = await this.attendBookedGymClassByQrCodeValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {gymClass, orderGymClass} = data;

            await this.repository
                .createQueryBuilder()
                .insert()
                .values({
                    customerId: orderGymClass.customerId,
                    scheduleGroupId: orderGymClass.scheduleGroupId,
                    scheduleId: orderGymClass.scheduleId,
                    bookedFor: orderGymClass.bookedFor,
                    bookedTime: orderGymClass.bookedTime,
                    orderGymClassId: orderGymClass.id,
                })
                .execute();
            // const lead = await getLeadByCustomerIdAndGymId(gymClass.gymId, orderGymClass.customerId);
            // const standardNotification: IStandardNotificationInput = {
            //     title: 'Great news!',
            //     description: `Your attendance for the class ${gymClass.name} has been marked. Enjoy your class!`,
            //     receiverId: lead.id,
            //     receiverName: '',
            //     userApplication: 'WHITE_LABEL',
            //     sourceEntity: 'classBookingSuccess',
            //     sourceId: orderGymClass.id,
            // };
            // // send push notification
            // this.sendPushNotification(standardNotification);

            return {success: true};
        } catch (error: any) {
            console.log('error', error);
            return {success: false};
        }
    }

    async cancelValidate(input: any) {
        const errors = [];
        let errorMessage = '';
        const auth = this.context.auth;
        const {customerId, scheduleId, bookedFor, bookedTime} = input;
        const data: any = {
            existingEntity: await this.ifAlreadyAttended(customerId, scheduleId, bookedFor, bookedTime),
        };
        if (!data.existingEntity) {
            errors.push(AttendGymClassError.NOT_FOUND);
            errorMessage = 'Record not found';
            return {errors, data, errorMessage};
        }
        data.schedule = await this.context.gymClassWeeklySchedule.getById(scheduleId);
        data.gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(data.schedule.scheduleGroupId);
        data.gymClass = await this.context.gymClass.getById(data.gymClassScheduleGroup.gymClassId);
        if (data.gymClass) {
            // role and permission check
            const allowed = await accessRulesByRoleHierarchy(auth, {
                gymId: data.gymClass.gymId,
                brandId: data.gymClass.brandId,
            });
            if (!allowed) {
                errors.push(AttendGymClassError.NOT_ALLOWED);
                errorMessage = 'Not allowed';
            }
        } else {
            errors.push(AttendGymClassError.INVALID_CLASS_ID);
            errorMessage = 'Class not found for this record';
        }
        return {errors, data, errorMessage};
    }

    async cancel(input: any) {
        try {
            const {data, errors, errorMessage} = await this.cancelValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {existingEntity} = data;
            existingEntity.status = GymClassAttendStatus.CANCELED;
            await this.connection.manager.save(existingEntity);
            return {success: true};
        } catch (error) {
            console.log('error', error);
            return {success: false};
        }
    }

    /**
     * Sending email through the notifications service
     */
    // async sendPushNotification(standardNotification: IStandardNotificationInput): Promise<void> {
    //     const context = this.context;
    //     context.kafkaProducer.publish(PublishToTopics.SendStandardNotification, {
    //         data: standardNotification,
    //     });
    // }
}
