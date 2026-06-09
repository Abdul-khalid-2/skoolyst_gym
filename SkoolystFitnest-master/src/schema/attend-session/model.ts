// models
import BaseModel from '../baseModel';
// orm entities
import {AttendSession as AttendSessionEntity} from '../../database/entity/AttendSession';
import {AttendSessionError,PTSessionAttendStatus} from './enum';
import {createLoaders} from './loaders';
import {isEmpty} from 'lodash';
import moment from 'moment-timezone';
import {accessRulesByRoleHierarchy} from '../../shared/directives/DataRoleUtils';

export default class AttendSession extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(AttendSessionEntity), context);
        this.loaders = createLoaders(this);
    }

    ifAlreadyAttended(customerId: string, orderPrivateCoachSessionId: string) {
        return this.repository.findOne({
            where: {
                customerId,
                orderPrivateCoachSessionId,
                status: PTSessionAttendStatus.ATTENDED.toString(),
            },
        });
    }

    async validate(customerId: string, input: any) {
        const errors = [];
        const data: any = {
            orderPrivateCoachSession: await this.context.orderPrivateCoachSession.getByQrCode(input.code),
        };

        if (!customerId) {
            errors.push(AttendSessionError.INVALID_CUSTOMER);
        } else if (!data.orderPrivateCoachSession) {
            errors.push(AttendSessionError.INVALID_SESSION_ID);
        } else if (customerId !== data.orderPrivateCoachSession.customerId) {
            errors.push(AttendSessionError.INVALID_CUSTOMER);
        } else {
            data.orderPrivateCoach = await this.context.orderPrivateCoach.getById(
                data.orderPrivateCoachSession.orderPrivateCoachId
            );

            const checkId = await this.ifAlreadyAttended(customerId, data.orderPrivateCoachSession.id);

            if (checkId) {
                errors.push(AttendSessionError.ALREADY_ATTENDED);
            }
        }

        return {errors, data};
    }

    async attend(customerId: string, input: any) {
        try {
            const {data, errors} = await this.validate(customerId, input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errors[0]);
            }
            const {orderPrivateCoachSession} = data;

            // check for prev session
            const prevSession = await this.repository.findOne({
                where: [
                    {
                        customerId: customerId,
                        orderPrivateCoachSessionId: orderPrivateCoachSession.id,
                        status: PTSessionAttendStatus.MISSED.toString(),
                    },
                    {
                        customerId: customerId,
                        orderPrivateCoachSessionId: orderPrivateCoachSession.id,
                        status: PTSessionAttendStatus.BOOKED.toString(),
                    },
                ]
            });

            if (prevSession) {
                await this.repository
                    .save({
                        id: prevSession.id,
                        status: PTSessionAttendStatus.ATTENDED.toString()
                    });
            } else {
                await this.repository
                    .createQueryBuilder()
                    .insert()
                    .values({customerId, orderPrivateCoachSessionId: orderPrivateCoachSession.id})
                    .execute();
            }

            return {success: true};
        } catch (error) {
            console.log('error', error);
            return {success: false};
        }
    }

    async validatePTSessionForAdmin(bookingId: string) {
        const errors = [];
        let errorMessage = '';
        const data: any = {
            orderPrivateCoachSession: await this.context.orderPrivateCoachSession.repository.findOne({
                relations: ['customer'],
                where: {id:bookingId}
            }),
        };
        data.orderPrivateCoach = await this.context.orderPrivateCoach.getById(
            data.orderPrivateCoachSession.orderPrivateCoachId
        );
        if (
            !(await accessRulesByRoleHierarchy(this.context, {
                gymId: data.orderPrivateCoachSession.customer.gymId,
            }))
        ) {
            errors.push(AttendSessionError.NOT_ALLOWED);
            errorMessage = 'User is not allowed to perform this operation';
        }

        if (!data.orderPrivateCoachSession) {
            errors.push(AttendSessionError.INVALID_SESSION_ID);
            errorMessage = 'Session id is not valid';
        } else {
            const checkId = await this.ifAlreadyAttended(data.orderPrivateCoachSession.customer_id, data.orderPrivateCoachSession.id);
            if (checkId) {
                errors.push(AttendSessionError.ALREADY_ATTENDED);
                errorMessage = 'This session is already attended';
            }
        }

        return {errors, errorMessage, data};
    }

    async attendPTSessionFromAdmin(bookingId: string) {
        try {
            const {data, errors, errorMessage} = await this.validatePTSessionForAdmin(bookingId);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {orderPrivateCoachSession} = data;
            const session = await this.repository.findOne({
                where: {
                    customerId: orderPrivateCoachSession.customerId,
                    orderPrivateCoachSessionId: orderPrivateCoachSession.id,
                },
            });
            if (!session) {
                await this.repository
                    .createQueryBuilder()
                    .insert()
                    .values({
                        customerId: orderPrivateCoachSession.customerId,
                        orderPrivateCoachSessionId: orderPrivateCoachSession.id
                    })
                    .execute();
            } else if (session.status === PTSessionAttendStatus.MISSED) {
                session.status = PTSessionAttendStatus.ATTENDED
                await session.save()
            }
            return {status: true};
        } catch (error: any) {
            console.log('error', error);
            return {success: false, errorMessage: error.message};
        }
    }

    async validateAccess(bookingId: string) {
        let errors = [], errorMessage = '';
        const data: any = {
            session: await this.context.orderPrivateCoachSession.repository.findOne({
                where: {
                    id: bookingId,
                },
            }),
            attendSession: await this.repository.findOne({
                where: {orderPrivateCoachSessionId: bookingId}
            })
        }
        if (!data.session) {
            errors.push(AttendSessionError.BOOKING_NOT_FOUND);
            errorMessage = 'Booking not found.';
        }
        if (isEmpty(errors)) {
            data.orderPrivateCoach = await this.context.orderPrivateCoach.getById(data.session.orderPrivateCoachId)
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.orderPrivateCoach.gymId,
                    brandId: data.orderPrivateCoach.brandId,
                }))
            ) {
                errors.push(AttendSessionError.NOT_ALLOWED);
                errorMessage = 'User is not allowed to perform this operation';
            }
        }
        return {errors, errorMessage, data};
    }

    async removePTSessionAttendance(bookingId: string) {
        try {
            const {data, errors, errorMessage} = await this.validateAccess(bookingId)
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {session, attendSession} = data
            const currentDate = moment().format('YYYY-MM-DD')

            /**
             * For past dates, we mark attend-session as missed.
             * */
            if (session.sessionDate < currentDate) {
                if (attendSession) {
                    attendSession.status = PTSessionAttendStatus.MISSED
                    await attendSession.save()
                } else {
                    await this.repository
                        .createQueryBuilder()
                        .insert()
                        .values({
                            customerId: session.customerId,
                            orderPrivateCoachSessionId: bookingId,
                            status: PTSessionAttendStatus.MISSED
                        })
                        .execute();
                }
            }
            /**
             * For future dates, we delete attend-session
             * */
            else if (session >= currentDate) {
                await this.repository.delete({orderPrivateCoachSessionId: bookingId})
            }
            return {status: true}
        } catch (error: any) {
            console.log('error', error);
            return {success: false, errorMessage: error.message};
        }
    }
}
