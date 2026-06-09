// Models
import BaseModel from '../../baseModel';

// Orm entities
import {OrderGymClass as OrderGymClassEntity} from '../../../database/entity/OrderGymClass';
import {OrderGymClassAllotment as OrderGymClassAllotmentEntity} from '../../../database/entity/OrderGymClassAllotment';
import {
    AmountBasedOnMembership,
    IsClassBookable, SlotAvailabilityParams,
    OrderGymClassError,
    ScheduledClassDateRange,
    SlotAllotmentOnDateAndTime,
    SlotAllotmentOnDates,
    SlotAllotmentOnDatesAndTimes,
} from '../enum';
import {v4 as uuidv4} from 'uuid';

import {createLoaders} from '../loaders';
import {cryptoKnownString, cryptoRandomString} from '../../../shared/lib/util';
import {isEmpty, map} from 'lodash';
import moment from 'moment';
import {accessRulesByRoleHierarchy} from '../../../shared/directives/DataRoleUtils';
import {Between, In} from 'typeorm';
import camalCaseKeys from 'camelcase-keys';
import {PaymentPayload} from "../../payment/interfaces";
import {GymClassStatus} from "../../gym-class/enum";
import {GlobalError, OrderType, PaymentStatus} from "../../root/enum";
import {GymClassAttendStatus} from "../../attend-gym-class/enum";
import {GymClassMembershipPrices} from "../../../database/entity/GymClassMembershipPrices";
import {createPayment} from "../../../shared/lib/paymentUtils";
import camelcaseKeys from "camelcase-keys";

export default class BuyAGymClass extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderGymClassEntity), context);
        this.loaders = createLoaders(this);
    }

    async generateShortCode() {
        const code = cryptoRandomString(8);
        const foundCode = await this.loaders.getByShortCode.load(code);
        if (isEmpty(foundCode)) {
            return code;
        }
        await this.generateShortCode();
        return code;
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = null, data: any = {}, fullDates: string[] = [];
        try{
            const customerId = input.customerId;
            const bookedFor = moment(input.bookedFor).format('YYYY-MM-DD');
            const bookedTill = input.bookedTill ? moment(input.bookedTill).format('YYYY-MM-DD') : null;
            const scheduleItem = await this.context.gymClassWeeklySchedule.getById(input.scheduleId)
            if (!scheduleItem) {
                errors.push(OrderGymClassError.SCHEDULE_NOT_FOUND);
                errorMessage = 'Invalid schedule ID';
                return {errors, errorMessage};
            }
            const gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(scheduleItem.scheduleGroupId)
            const gc = await this.context.gymClass.repository.findOne({
                relations: ['brand','brand.country'],
                where: { id: gymClassScheduleGroup.gymClassId }
            });

            if (!gymClassScheduleGroup) {
                errors.push(OrderGymClassError.INVALID_GYM_CLASS_ID);
                errorMessage = 'Invalid class ID';
                return {errors, errorMessage};
            }
            if (input.adminPlatform === true &&
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: gc.gymId,
                    brandId: gc.brandId,
                }))
            ) {
                errors.push(OrderGymClassError.NOT_ALLOWED);
                errorMessage = 'You are not allowed to book a class';
                return {errors, errorMessage};
            }
            if (!customerId) {
                errors.push(OrderGymClassError.NOT_AUTHORIZED);
                errorMessage = 'Not allowed';
                return {errors, errorMessage};
            }
            data.customer = await this.context.customer.getById(customerId)
            if (input.bookingFromMember === true) {
                if (Number(gymClassScheduleGroup.gymMemberClientPrice) > 0) {
                    if (!input.paymentMethod) {
                        errors.push(OrderGymClassError.INVALID_PAYMENT_METHOD);
                        errorMessage = 'Invalid payment method';
                    }
                }
            } else {
                if (Number(gymClassScheduleGroup.dropInClientPrice) > 0) {
                    if (!input.paymentMethod) {
                        errors.push(OrderGymClassError.INVALID_PAYMENT_METHOD);
                        errorMessage = 'Invalid payment method';
                    }
                }
            }

            if (gymClassScheduleGroup.status !== 'ACTIVE') {
                errors.push(OrderGymClassError.GYM_CLASS_NOT_ACTIVE);
                errorMessage = 'Class is not active';
            }

            /**
             * Validate multiple class booking must be within membership tenure.
             * */
            //data.membership = await this.context.membership.repository.findOneBy({ gymId:gc.gymId, customerId:input.customerId });
            data.gc = gc;
            data = {
                ...data,
                //gymStudio: await this.context.gymStudio.getById(input.gymStudioId),
                bookedFor: [bookedFor],
                bookedTime: input.bookedTime
            }
            if (bookedFor && !bookedTill) {
                data = {
                    ...data, gymClassScheduleGroup,
                    schedule: scheduleItem
                }
                const {available,fullyBooked} = await this.isSlotAvailable({dates: [bookedFor], scheduleIds: [scheduleItem.id]})
                if(!available){
                    errors.push(OrderGymClassError.SLOT_NOT_AVAILABLE);
                    errorMessage = `Slot not available on ${moment(`${fullyBooked.bookedFor} ${fullyBooked.bookedTime}`).format('MMM DD, YYYY hh:mm A')}`;
                }
            } else if (bookedFor && bookedTill) {
                const {gymClassScheduleGroup, dates, timeDateWise} = await this.getScheduledClassDates({
                    bookedFor,
                    bookedTill,
                    scheduleGroupId: input.scheduleGroupId
                })

                /**
                 * Verify booking of multiple dates for a customer
                 * */
                if (timeDateWise.length) {
                    const timeDateArr:any = timeDateWise.map(({ bookedFor, bookedTime, scheduleId }:any) => ({
                        customerId,
                        bookedFor,
                        bookedTime,
                        scheduleId
                    }))
                    const bookings = await this.context.orderGymClass.repository.find({
                        where: timeDateArr
                    });

                    if (bookings.length) {
                        const { bookedFor, bookedTime } = bookings[0];
                        errors.push(OrderGymClassError.ALREADY_BOOKED);
                        errorMessage = `Customer is already booked on ${moment(`${bookedFor} ${bookedTime}`).format('MMM DD, YYYY hh:mm A')}`;
                    }

                    /**
                     * Verify slot availability on multiple dates for a customer
                     * */
                    if(isEmpty(errors)){
                        const {available,fullyBooked} = await this.isSlotAvailable({
                            dates:timeDateArr.map((e:any) => e.bookedFor),
                            scheduleIds:timeDateArr.map((e:any) => e.scheduleId),
                        })
                        if(!available){
                            errors.push(OrderGymClassError.SLOT_NOT_AVAILABLE);
                            errorMessage = `Slot not available on ${moment(`${fullyBooked.bookedFor} ${fullyBooked.bookedTime}`).format('MMM DD, YYYY hh:mm A')}`;
                        }
                    }
                }
                data = {...data, gymClassScheduleGroup, bookedTill, schedule: scheduleItem}
                data.bookedFor = dates
                data.timeDateWise = timeDateWise
            }

            /**
             * Validate recurring class slots
             * */
            if (isEmpty(errors) && isEmpty(data.schedule)) {
                errors.push(OrderGymClassError.SLOT_NOT_AVAILABLE);
                errorMessage = 'Slots are not available.';
            }

            /**
             * Validate non-recurring class slots
             * */
            if (isEmpty(errors) && !(gymClassScheduleGroup.startDate <= bookedFor && gymClassScheduleGroup.endDate >= bookedFor)) {
                errors.push(OrderGymClassError.SLOT_NOT_AVAILABLE);
                errorMessage = 'Slot is not available.';
            }

            /**
             * Validate if spots are available on dates
             * */
            for (const bookingDate of data.bookedFor) {

                const modifiedClassInstance = await this.context.modifiedGymClassSchedule.repository.findOne({
                    where: {
                        scheduleId: scheduleItem.id,
                        modifiedForDate: bookingDate,
                        modifiedTime: input.bookedTime,
                        status: 'ACTIVE'
                    },
                });
                const spots = modifiedClassInstance ? parseInt(modifiedClassInstance.spots) : parseInt(data.schedule.spots);
                const slotAllotment = await this.slotAllotmentOnDateAndTime({
                    bookingDate,
                    bookingTime: input.bookedTime,
                    scheduleId: scheduleItem.id
                });
                if (parseInt(slotAllotment ? slotAllotment.totalSpotsAllotted : 0) >= spots) {
                    fullDates.push(bookingDate)
                }

            }
            // const slotAllotmentOnDates = await this.slotAllotmentOnDatesAndTimes({scheduleGroupId:gymClassScheduleGroup.id,bookingDates:data.bookedFor,
            //   bookingTimes: [input.bookedTime], scheduleId: scheduleItem.id });
            // for (const slotAllotmentOnDate of slotAllotmentOnDates) {
            //   if(parseInt(slotAllotmentOnDate.totalSpotsAllotted) >= data.schedule.spots){
            //     fullDates.push(slotAllotmentOnDate.bookedFor)
            //   }
            // }
            if (!isEmpty(fullDates)) {
                errors.push(OrderGymClassError.SLOT_NOT_AVAILABLE);
                errorMessage = 'Slots are fully booked on date(s):' + fullDates.map((e) => moment(e).format('ll'));
            }

            /**
             * Validate if booking already exists
             * */
            const existingGymClass = await this.context.orderGymClass.repository.find({
                where: {
                    customerId,
                    // scheduleGroupId:gymClassScheduleGroup.id,
                    scheduleId: scheduleItem.id,
                    paymentStatus: PaymentStatus.SUCCESS,
                    bookedFor: In(data.bookedFor),
                    status: GymClassStatus.ACTIVE,
                    bookedTime: input.bookedTime,
                },
            });
            if (!isEmpty(existingGymClass)) {
                errors.push(OrderGymClassError.ALREADY_BOOKED);
                errorMessage = 'Customer is already booked for date(s): ' + existingGymClass.map((e: any) => moment(e.bookedFor).format('ll')).join(', ');
            }

            if (isEmpty(errors)) {
                for (const bookingDate of data.bookedFor) {
                    data.country = gc.brand.country;
                    if (!data.country) {
                        errors.push(OrderGymClassError.EXCEPTION);
                    } else if (input.expireCheck === true) {
                        const curDateTime = moment().tz(data.country.timeZoneIdentifier).format('YYYY-MM-DD HH:mm:ss');
                        const bFor = moment(bookingDate).format('YYYY-MM-DD');
                        const duration = data.schedule.duration;

                        const reqClassEndDateTime = moment(bFor + ' ' + input.bookedTime)
                            .add(duration, 'minutes')
                            .format('YYYY-MM-DD HH:mm:ss');
                        if (reqClassEndDateTime <= curDateTime) {
                            errors.push(OrderGymClassError.EXPIRED);
                            errorMessage = 'Class expired ' + moment(input.bookedTime).format('ll');
                        }
                    }
                }
            }
            return {errors, data, errorMessage};
        }catch (e:any) {
            console.log(e)
            return {errors:[GlobalError.EXCEPTION], data: null, errorMessage:e.message};
        }
    }

    async isSlotAvailable(params:SlotAvailabilityParams){
        const {dates, scheduleIds} = params
        const _dates = dates.map((e) => "'" + e + "'").join(',')
        const _scheduleIds = scheduleIds.filter(Boolean).map((e) => "'" + e + "'").join(',')
        const query = `select COUNT(ogc.id)::INTEGER,TO_CHAR(ogc.booked_for, 'YYYY-MM-DD') AS booked_for,ogc.booked_time,ogc.schedule_id,gcws.spots::INTEGER 
                FROM order_gym_classes ogc
                INNER JOIN gym_class_weekly_schedule gcws ON ogc.schedule_id = gcws.id
                WHERE ogc.booked_for IN (${_dates})
                AND ogc.status = '${GymClassStatus.ACTIVE}' AND ogc.schedule_id IN (${_scheduleIds})
                GROUP BY ogc.booked_for,ogc.booked_time,ogc.schedule_id,gcws.spots`
        const rows = camelcaseKeys(await this.connection.manager.query(query))
        const fullyBooked = rows.find((e:any) => e.count >= e.spots)
        return {available: isEmpty(fullyBooked), fullyBooked}
    }

    async buyFromAdmin(input: any) {
        let errorMessage2: any = null, errors2: any = [], error2 = null, status = false;
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            input.forDate = input.bookedFor;
            const validation = await this.context.orderGymClass.isEligibleToBookGymClass(input);
            if (!validation.success) {
                return this.formatErrors([validation.error], validation.errorMessage);
            }
            const {customer, gymClassScheduleGroup, bookedFor, bookedTill, bookedTime, schedule, membership, gc} = data;
            const country = gc.brand.country;
            const customerId = input.customerId;
            const {timeDateWise} = await this.getAmountBasedOnMembership({
                scheduleGroupId: gymClassScheduleGroup.id,
                scheduleId: schedule.id,
                customerId: input.customerId,
                bookedFor: input.bookedFor,
                bookedTill: input?.bookedTill || null,
                bookedTime: input.bookedTime,
                dropInClientPrice: gymClassScheduleGroup.dropInClientPrice,
                gymMemberClientPrice: gymClassScheduleGroup.gymMemberClientPrice,
                membership
            })
            const {scheduleGroupId, paymentMethod, cocCardId} = input;
            let paymentUrl = null, orderGymClass: any, orderGymClassE = [], orderGymClassIds = []
            let paymentStatus = PaymentStatus.PENDING;
            let orderStatus = GymClassStatus.INACTIVE;
            const groupBatchNo: any = bookedFor.length > 1 ? await this.generateShortCode() : null
            const singleDateBilling = await this.context.payment.billingTotal({orderType:OrderType.GYM_CLASS, customerId, bookedFor:input.bookedFor, scheduleGroupId: gymClassScheduleGroup.id, scheduleId:schedule.id, bookedTime })
            for (const booking of timeDateWise) {
                const shortCode = await this.generateShortCode();
                orderGymClass = new OrderGymClassEntity();
                orderGymClass.id = uuidv4();
                orderGymClass.name = gc.name;
                orderGymClass.shortCode = shortCode;
                orderGymClass.customerId = customerId;
                orderGymClass.scheduleGroupId = scheduleGroupId;
                orderGymClass.scheduleId = booking.scheduleId;
                orderGymClass.status = orderStatus;
                orderGymClass.amount = singleDateBilling.data.total;
                orderGymClass.justBooking = input.bookingFromMember === true;
                orderGymClass.paymentStatus = paymentStatus;
                orderGymClass.bookedFor = moment(booking.bookedFor).toDate();
                orderGymClass.bookedTime = booking.bookedTime;
                orderGymClass.groupBatchNo = groupBatchNo;
                orderGymClass.notes = input.notes;
                orderGymClass.notes = input.externalId;
                orderGymClass.salesBy = input.salesBy || this.context.adminId;
                orderGymClass.message = errorMessage2;
                orderGymClass.instructorIds = schedule.instructorIds;
                orderGymClass.duration = schedule.duration;
                orderGymClass.isPrivate = gymClassScheduleGroup.isPrivate
                orderGymClass.qrCode = await cryptoKnownString(
                    `${shortCode},${scheduleGroupId},${customerId},${moment(booking.bookingDate).format('YYYY-MM-DD')}, ${bookedTime}`
                );
                orderGymClassIds.push(orderGymClass.id)
                orderGymClassE.push(this.connection.manager.save(orderGymClass))
            }
            await Promise.all(orderGymClassE)
            if (Number(singleDateBilling.data.total) === 0) {
                const updatedOrder = await this.markGymClassPaid(orderGymClassIds[0], PaymentStatus.SUCCESS);
                orderGymClass.paymentStatus = updatedOrder.paymentStatus;
            } else {
                let billing
                if(bookedTill){
                    billing = await this.context.payment.billingTotal({orderType:OrderType.GYM_CLASS, customerId, bookedFor:input.bookedFor, bookedTill, scheduleGroupId: gymClassScheduleGroup.id, scheduleId:schedule.id, bookedTime })
                }else {
                    billing = singleDateBilling
                }
                let {subtotal, total, tax, discount} = billing.data
                /**
                 * Make payment
                 * */
                const payload:PaymentPayload = {
                    orderId:orderGymClassIds[0],
                    orderType: OrderType.GYM_CLASS,
                    discountedAmount: discount?.discountAmount || 0,
                    totalTax: tax.amount,
                    taxRate: tax.rate,
                    currencyCode: country.currency.code,
                    currencySymbol: country.currency.symbol,
                    subtotal,
                    amount: total,
                    paymentMethod,
                    cocCardId,
                    customerId,
                    payload: {
                        gymId: customer.gymId,
                        countryId: country.id,
                        operationName: "Purchase class",
                        orderTitle: "Private class",
                        orderDescription: null,
                        isShipped: false,
                        isDelivered: false,
                    },
                    customerInitiated: true,
                }

                const psResponse:any = await createPayment(this.context,payload)
                if (psResponse.errors && Array.isArray(psResponse.errors) && psResponse.errors.length > 0) {
                    paymentStatus = PaymentStatus.FAILURE;
                    errorMessage2 = psResponse.errorMessage;
                    errors2 = psResponse.errors;
                    error2 = psResponse.errors[0];
                } else if (psResponse.approved) {
                    paymentStatus = PaymentStatus.SUCCESS;
                    orderStatus = GymClassStatus.ACTIVE;
                    status = true
                } else if (psResponse.paymentUrl) {
                    paymentUrl = psResponse.paymentUrl;
                }
                await this.repository.update(
                    { id: In(orderGymClassIds) },
                    {
                        paymentId: psResponse && psResponse.payment ? psResponse.payment.id : null,
                        status: orderStatus,
                        paymentStatus,
                        message: errorMessage2
                    }
                );
            }

            /**
             * Publish kafka event
             * */
            /*
            try {
              if ((paymentStatus === PaymentStatus.SUCCESS || Number(amount) === 0) && !error2) {
                this.context.kafkaProducer.publish(PublishToTopics.PurchaseGymClass, {
                  ownerId: customerId,
                  gymId: gc.gymId,
                  salesBy: orderGymClass!.salesBy,
                  gymClass: {
                    id: gc.id,
                    name: gc.name,
                    instructorIds: schedule.instructorIds, //gymClassScheduleGroup.instructorIds,
                    bookedFor,
                    bookedTime: orderGymClass!.bookedTime,
                    amount: bookedFor.length > 1 ? orderGymClass!.amount * bookedFor.length : orderGymClass!.amount,
                    currencyCode: country.currency.code,
                  },
                });
              }
            } catch (error: any) {
              console.log('Something wrong with membership service', error.message);
            }*/

            return {orderGymClass, status, paymentUrl, errorMessage: errorMessage2, errors: errors2, error: error2};
        } catch (error: any) {
            console.log(error);
            return {errors: [OrderGymClassError.EXCEPTION], errorMessage: error.message};
        }
    }

    async cancelValidate(input: any) {
        const errors = [];
        let errorMessage = null;
        const customerId = input.customerId;
        const data: any = {
            schedule: await this.context.gymClassWeeklySchedule.getById(input.scheduleId),
            gymClassScheduleGroup: await this.context.gymClassScheduleGroup.getById(input.scheduleGroupId),
            bookedFor: moment(input.bookedFor).format('YYYY-MM-DD'),
            bookedTime: input.bookedTime,
            isBulkPurchase: false
        };

        if (!customerId) {
            errors.push(OrderGymClassError.NOT_AUTHORIZED);
        }
        if (!data.gymClassScheduleGroup) {
            errors.push(OrderGymClassError.INVALID_GYM_CLASS_ID);
        } else {
            data.orderGymClass = await this.context.orderGymClass.getSuccessfulByCustomerIdAndGymClassScheduleIdAndDateAndTime(
                customerId,
                data.schedule.id,
                data.bookedFor,
                data.bookedTime
            );
            // if(data.bookedTime !== data.schedule.openTime){
            //   errors.push(OrderGymClassError.INVALID_TIME_SLOT);
            //   errorMessage = 'Given time slot does not exist';
            // }
            if (!data.orderGymClass) {
                errors.push(OrderGymClassError.NOT_EXISTS);
            }
            if (isEmpty(errors) && data.orderGymClass.groupBatchNo) {
                data.isBulkPurchase = true
                data.orderGymClasses = await this.context.orderGymClass.repository.find({where: {groupBatchNo: data.orderGymClass.groupBatchNo}})
                const bookedFor: string[] = data.orderGymClasses.map((e: { bookedFor: Date }) => moment(e.bookedFor).format('YYYY-MM-DD'))
                const bookedTime: string[] = data.orderGymClasses.map((e: { bookedTime: string }) => e.bookedTime)
                const attendGymClasses = await this.context.attendGymClass.repository.find({
                    where: {
                        status: GymClassAttendStatus.ATTENDED,
                        bookedFor: In(bookedFor),
                        bookedTime: In(bookedTime),
                        customerId
                    }
                })
                if (!isEmpty(attendGymClasses)) {
                    errors.push(OrderGymClassError.NOT_ALLOWED);
                    errorMessage = 'Class once attended in a bulk purchase cannot be cancelled.'
                }
            }
        }

        return {errors, data, errorMessage};
    }

    async cancel(input: any) {
        const {data, errors, errorMessage} = await this.cancelValidate(input);
        try {
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {orderGymClass, schedule} = data;
            let datesToCancel = [orderGymClass.bookedFor]
            if (data.isBulkPurchase) {
                const orderGymClassIds = data.orderGymClasses.map((e: { id: string }) => e.id)
                await this.repository.createQueryBuilder().update(OrderGymClassEntity).set({
                    status: GymClassStatus.CANCELED,
                }).where({id: In(orderGymClassIds)}).execute();
                datesToCancel = data.orderGymClasses.map((e: { bookedFor: Date }) => e.bookedFor)
            } else {
                orderGymClass.status = GymClassStatus.CANCELED;
                await this.connection.manager.save(orderGymClass);
            }

            // remove an allotment in class and cancel attendance
            let promises = []
            let attendancePromises = []
            for (const dateToCancel of datesToCancel) {
                promises.push(this.decrementGymClassAllotment(
                    this.connection.manager,
                    schedule.id,
                    dateToCancel,
                    orderGymClass.bookedTime
                ));
                attendancePromises.push(this.context.attendGymClass.cancel(
                    {
                        customerId: input.customerId,
                        scheduleId: schedule.id,
                        bookedFor: dateToCancel,
                        bookedTime: orderGymClass.bookedTime
                    }
                ))
            }
            await Promise.all(promises);
            await Promise.all(attendancePromises);

            /*
            const gymClass = await this.context.gymClass.getById(data.gymClassScheduleGroup.gymClassId);
            this.context.kafkaProducer.publish(PublishToTopics.CancelledGymClass, {
                ownerId: input.customerId,
                gymId: gymClass?.gymId,
                adminId: this.context.adminId,
                gymClass: {
                    id: gymClass?.id,
                    name: gymClass?.name,
                    instructorIds: schedule.instructorIds, //gymClassScheduleGroup.instructorIds,
                    bookedFor: orderGymClass.bookedFor,
                    bookedTime: orderGymClass!.bookedTime,
                    salesBy: orderGymClass!.salesBy,
                },
            });*/

            return {success: true};
        } catch (error: any) {
            console.log(error);
            return {errors: [OrderGymClassError.EXCEPTION], errorMessage};
        }
    }

    // marking paid as from the callback if 3ds was ON
    async markGymClassPaid(orderId: string, paymentStatus: string, message?: string) {
        const order = await this.context.orderGymClass.getById(orderId);
        let orderIds: string[] = [order.id]
        let bookingDates = [order.bookedFor], timeDateWise: any = {}
        if (order) {
            if (order.groupBatchNo) {
                const orders = await this.context.orderGymClass.repository.find({where: {groupBatchNo: order.groupBatchNo}})
                orderIds = orders.map((e: { id: any }) => e.id)
                for (const order of orders) {
                    bookingDates.push(order.bookedFor)
                    timeDateWise[`${order.bookedFor}_${order.bookedTime}`] = {
                        bookedTime: order.bookedTime,
                        bookedFor: order.bookedFor
                    }
                }
            } else {
                timeDateWise[`${order.bookedFor}_${order.bookedTime}`] = {
                    bookedTime: order.bookedTime,
                    bookedFor: order.bookedFor
                }
            }

            const msg = paymentStatus === PaymentStatus.SUCCESS ? '' : message

            const ret = await this.repository.createQueryBuilder().update(OrderGymClassEntity).set({
                message: msg || null,
                status: paymentStatus === PaymentStatus.SUCCESS ? GymClassStatus.ACTIVE : GymClassStatus.FAILED,
                paymentStatus: paymentStatus
            }).where({id: In(orderIds)}).execute();
            order.paymentStatus = paymentStatus;
            order.message = message;
            order.status = paymentStatus === PaymentStatus.SUCCESS ? GymClassStatus.ACTIVE : GymClassStatus.FAILED;
            await this.connection.manager.save(order);

            if (paymentStatus === PaymentStatus.SUCCESS) {
                const promises = [];
                for (const booking of Object.keys(timeDateWise)) {
                    const bookingDate = booking.split('_')[0];
                    const bookingTime = booking.split('_')[1];
                    promises.push(this.incrementGymClassAllotment(order.scheduleId, order.scheduleGroupId, bookingDate, bookingTime))
                }
                await Promise.all(promises);
                return order;
            }
        } else {
            console.log('order gym class id  not found');
        }
    }

    async incrementGymClassAllotment(scheduleId: any, scheduleGroupId: any, bookedFor: any, bookedTime: string) {
        if (scheduleGroupId && bookedFor) {
            bookedFor = moment(bookedFor).format('YYYY-MM-DD');
            const gymClassAllotment = await this.connection.manager.findOne(OrderGymClassAllotmentEntity, {
                where: {scheduleId, bookedFor, bookedTime},
            });

            if (gymClassAllotment) {
                gymClassAllotment.spotsAllotted += 1;
                await this.connection.manager.save(gymClassAllotment);
            } else {
                this.connection.manager
                    .createQueryBuilder()
                    .insert()
                    .into(OrderGymClassAllotmentEntity)
                    .values({scheduleId, scheduleGroupId, bookedFor, bookedTime, spotsAllotted: 1})
                    .execute();
            }
        }
    }

    async decrementGymClassAllotment(
        transactionalEntityManager: any,
        scheduleId: any,
        bookedFor: any,
        bookedTime: string
    ) {
        if (scheduleId && bookedFor) {
            bookedFor = moment(bookedFor).format('YYYY-MM-DD');
            const gymClassAllotment = await transactionalEntityManager.findOne(OrderGymClassAllotmentEntity, {
                where: {scheduleId, bookedFor, bookedTime},
            });
            if (gymClassAllotment) {
                gymClassAllotment.spotsAllotted -= 1;
                if (gymClassAllotment.spotsAllotted < 0) {
                    gymClassAllotment.spotsAllotted = 0;
                }
                await transactionalEntityManager.save(gymClassAllotment);
            } else {
                transactionalEntityManager
                    .createQueryBuilder()
                    .insert()
                    .into(OrderGymClassAllotmentEntity)
                    .values({scheduleId, bookedFor, bookedTime, spotsAllotted: 0})
                    .execute();
            }
        }
    }

    async getScheduledClassDates(input: ScheduledClassDateRange) {
        const {scheduleGroupId, bookedFor, bookedTill} = input
        const condition1 = `c.start_date >= :bookedFor AND (c.start_date <= :bookedTill AND c.end_date >= :bookedTill)`
        const condition2 = `c.start_date <= :bookedFor AND (c.start_date <= :bookedTill AND c.end_date >= :bookedTill)`
        const condition3 = `c.start_date <= :bookedFor AND (c.end_date <= :bookedTill)`
        const gymClassScheduleGroup = await this.context.gymClassScheduleGroup.repository.createQueryBuilder('c')
            .innerJoinAndSelect('c.schedule', 's')
            .where(`c.id = :scheduleGroupId AND ( (${condition1}) OR (${condition2}) OR (${condition3}) )`, {
                scheduleGroupId,
                bookedFor,
                bookedTill
            }).getOne()
        let dates = [], timeDateWise:any = []
        if (gymClassScheduleGroup.schedule.length) {
            const startDate = gymClassScheduleGroup.startDate > bookedFor ? gymClassScheduleGroup.startDate : bookedFor
            const endDate = gymClassScheduleGroup.endDate ? (input.bookedTill >= gymClassScheduleGroup.endDate ? gymClassScheduleGroup.endDate : input.bookedTill) : bookedTill
            const dateS = moment(startDate, 'YYYY-MM-DD');
            const dateE = moment(endDate, 'YYYY-MM-DD');
            const diff = dateE.diff(dateS, 'days');
            const weekDays:[number] = gymClassScheduleGroup.schedule.map((x:any) => x.day);
            let start = dateS
            const rescheduledClasses = await this.context.modifiedGymClassSchedule.repository.findBy({
                scheduleGroupId,
                modifiedForDate: Between(dateS.format('YYYY-MM-DD'),dateE.format('YYYY-MM-DD')),
                status: GymClassStatus.ACTIVE
            });
            const initialScheduledDates = camalCaseKeys(await this.connection.manager.query(`
                SELECT initial_date FROM modified_gym_class_schedule WHERE schedule_group_id = '${scheduleGroupId}' 
                AND status IN ('${GymClassStatus.ACTIVE}' , '${GymClassStatus.DONE}' )
                AND initial_date BETWEEN '${dateS.format('YYYY-MM-DD')}' AND '${dateE.format('YYYY-MM-DD')}'
                AND initial_date::DATE != modified_for_date::DATE 
            `)).map((e:any) => e.initialDate)
            let i = 0;
            do {
                const day: number = start.day() + 1;
                const date = moment(start).format('YYYY-MM-DD');
                const rescheduledClass = rescheduledClasses.find((e: any) => e.modifiedForDate === date);
                if (weekDays.includes(day) && !rescheduledClass && !rescheduledClasses.some((e:any) => e.initialDate === date)) {
                    if(initialScheduledDates.includes(date)){
                        i++;
                        continue
                    }
                    const _schedule = gymClassScheduleGroup?.schedule?.find((e: { day: number }) => e.day === day);
                    timeDateWise.push({
                        bookedTime: _schedule.openTime,
                        bookedFor: date,
                        scheduleId: _schedule.id
                    });
                    dates.push(date);
                } else if (rescheduledClass) {
                    timeDateWise.push({
                        bookedTime: rescheduledClass.modifiedTime,
                        bookedFor: rescheduledClass.modifiedForDate,
                        scheduleId: rescheduledClass.scheduleId
                    });
                    dates.push(rescheduledClass.modifiedForDate);
                }
                start = moment(start).add(1, 'days');
                i++;
            } while (i <= diff);
        }
        return {gymClassScheduleGroup, dates, timeDateWise}
    }

    async getAmountBasedOnMembership(input: AmountBasedOnMembership) {
        const bookedFor = moment(input.bookedFor).format('YYYY-MM-DD');
        const bookedTill = input.bookedTill ? moment(input.bookedTill).format('YYYY-MM-DD') : null;
        const {scheduleGroupId, customerId, dropInClientPrice, scheduleId, bookedTime}: any = input
        const customer = await this.context.customer.getById(customerId)
        let totalAmount = 0, gymMemberClientPrice: any, amountByDate: any = {}, unitPrice = 0,
            membership = input.membership
        if (!membership) {
            membership = await this.context.membership.repository.findOneBy({ gymId:customer.id, customerId })
        }

        if (membership?.id) {
            /**
             * If user's membership plan lie on a GymClassMembershipPrice, use its totalAmount.
             * */
            const query = this.connection.manager
                .createQueryBuilder(GymClassMembershipPrices, 'gymClassMembershipPrices')
                .where('schedule_group_id = :scheduleGroupId', {scheduleGroupId: input.scheduleGroupId})

            gymMemberClientPrice = await query.getOne()
            if (gymMemberClientPrice?.membershipPlanIds?.length) {
                gymMemberClientPrice = await query
                    .andWhere(':membershipPlanId = ANY(membership_plan_ids)', {membershipPlanId: membership.membershipPlanId})
                    .getOne()
            }
        }
        //gymMemberClientPrice = gymMemberClientPrice?.price || parseFloat(dropInClientPrice)
        // TODO: temporarily just accept gymMemberClientPrice, later we manage it based on m.plan in gymClassMembershipPrices
        gymMemberClientPrice = gymMemberClientPrice?.price || input.gymMemberClientPrice || parseFloat(dropInClientPrice)
        let qty = 1, _timeDateWise:any = [{bookedFor, bookedTime, scheduleId}]

        if (bookedTill) {
            const {timeDateWise} = await this.getScheduledClassDates({
                scheduleGroupId,
                bookedFor,
                bookedTill
            });
            _timeDateWise = timeDateWise
            const dates = timeDateWise;
            qty = dates.length
            for (const date of dates) {
                const mainDate = new Date(date.bookedFor);
                if (membership && mainDate >= membership.startDate && (!membership.endDate || membership.endDate >= mainDate)) {
                    totalAmount += parseFloat(gymMemberClientPrice)
                    amountByDate[date] = parseFloat(gymMemberClientPrice)
                } else {
                    totalAmount += parseFloat(dropInClientPrice)
                    amountByDate[date] = parseFloat(dropInClientPrice)
                }
                if (!unitPrice) {
                    unitPrice = amountByDate[date]
                }
            }
        } else {
            if (membership && new Date(bookedFor) >= membership.startDate && (!membership.endDate || membership.endDate >= new Date(bookedFor))) {
                totalAmount = parseFloat(gymMemberClientPrice)
                amountByDate[`${bookedFor}_${input.bookedTime}`] = parseFloat(gymMemberClientPrice)
            } else {
                totalAmount = parseFloat(dropInClientPrice)
                amountByDate[`${bookedFor}_${input.bookedTime}`] = parseFloat(dropInClientPrice)
            }
            unitPrice = amountByDate[`${bookedFor}_${input.bookedTime}`]
        }
        return {totalAmount, amountByDate, timeDateWise:_timeDateWise, unitPrice, qty}
    }

    async isClassBookable(input: IsClassBookable) {
        let error, errorMessage, fullDates: string[] = [], bookingDates: string[] = [], bookingTimes: string[] = [];
        const {customerId, bookedTime, scheduleGroupId, scheduleId} = input
        const bookedFor = moment(input.bookedFor).format('YYYY-MM-DD')
        const bookedTill = input.bookedTill ? moment(input.bookedTill).format('YYYY-MM-DD') : null
        const gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(scheduleGroupId);
        const schedule = await this.context.gymClassWeeklySchedule.getById(scheduleId);
        if (bookedTill) {
            const {dates, timeDateWise} = await this.context.buyAGymClass.getScheduledClassDates({
                bookedFor,
                bookedTill,
                scheduleGroupId: input.scheduleGroupId
            })
            if (isEmpty(dates)) {
                error = OrderGymClassError.SLOT_NOT_AVAILABLE
                errorMessage = 'Slot is not available on defined range.';
            }
            bookingDates = dates
            bookingTimes = map(timeDateWise, 'bookedTime');
        } else {
            if (gymClassScheduleGroup.startDate <= bookedFor && (!gymClassScheduleGroup.endDate || gymClassScheduleGroup.endDate >= bookedFor)) {
                bookingDates = [bookedFor]
                bookingTimes = [bookedTime]
            } else {
                error = OrderGymClassError.SLOT_NOT_AVAILABLE
                errorMessage = 'Slot is not available on ' + moment(bookedFor).format('ll');
            }
        }
        // if(gymClassScheduleGroup.isRecursive){

        // }else if(gymClass.startDate<=bookedFor && gymClass.endDate>=bookedFor){
        //   bookingDates = [bookedFor]
        // }
        if (!isEmpty(bookingDates)) {
            /**
             * Validate if booking already exists
             * */
            const existingGymClass = await this.context.orderGymClass.repository.find({
                where: {
                    customerId,
                    // scheduleGroupId:gymClassScheduleGroup.id,
                    scheduleId: scheduleId,
                    paymentStatus: PaymentStatus.SUCCESS,
                    bookedFor: In(bookingDates),
                    status: GymClassStatus.ACTIVE,
                    bookedTime,
                },
            });
            if (!isEmpty(existingGymClass)) {
                error = OrderGymClassError.ALREADY_BOOKED
                errorMessage = 'Already booked for date(s): ' + existingGymClass.map((e: any) => moment(e.bookedFor).format('ll')).join(', ');
            }

            /**
             * Validate if spots are available on dates
             * */

            for (const bookingDate of bookingDates) {
                for (const bookingTime of bookingTimes) {
                    const modifiedClassInstance = await this.context.modifiedGymClassSchedule.repository.findOne({
                        where: {
                            scheduleId: schedule.id,
                            modifiedForDate: bookingDate,
                            modifiedTime: bookingTime,
                            status: 'ACTIVE'
                        },
                    });
                    const spots = modifiedClassInstance ? parseInt(modifiedClassInstance.spots) : parseInt(schedule.spots);
                    const slotAllotment = await this.slotAllotmentOnDateAndTime({bookingDate, bookingTime, scheduleId});
                    if (parseInt(slotAllotment ? slotAllotment.totalSpotsAllotted : 0) >= spots) {
                        fullDates.push(bookingDate)
                    }
                }
            }

            // const slotAllotmentOnDates = await this.slotAllotmentOnDatesAndTimes({scheduleGroupId,bookingDates, bookingTimes, scheduleId});
            // const spots = parseInt(schedule.spots)
            // for (const slotAllotmentOnDate of slotAllotmentOnDates) {
            //   if(parseInt(slotAllotmentOnDate.totalSpotsAllotted) >= spots){
            //     fullDates.push(slotAllotmentOnDate.bookedFor)
            //   }
            // }
            if (!isEmpty(fullDates)) {
                error = OrderGymClassError.SLOT_NOT_AVAILABLE
                errorMessage = 'Slots are fully booked on date(s):' + fullDates.map((e) => moment(e).format('ll'));
            }
        }

        if (!isEmpty(bookedFor)) {
            if (moment(bookedFor).isSameOrAfter(moment().add(2, 'weeks'))) {
                error = OrderGymClassError.NOT_ALLOWED;
                errorMessage = 'You can make the advanced booking for a maximum of 2 weeks only!';
            }
        }

        return {bookable: isEmpty(error), error, errorMessage}
    }

    async slotAllotmentOnDates(input: SlotAllotmentOnDates) {
        const {scheduleGroupId, bookingDates} = input
        return camalCaseKeys(await this.context.orderGymClassAllotment.repository.createQueryBuilder('oga')
            .innerJoin('oga.scheduleGroup', 'gc')
            .select('oga.booked_for', 'booked_for')
            .addSelect('SUM(oga.spots_allotted)', 'total_spots_allotted')
            .where(`oga.schedule_group_id = :scheduleGroupId AND oga.booked_for IN (${bookingDates.map((e) => "'" + e + "'").join(',')})`, {scheduleGroupId})
            .groupBy('oga.booked_for')
            .getRawMany())
    }

    async slotAllotmentOnDatesAndTimes(input: SlotAllotmentOnDatesAndTimes) {
        const {scheduleGroupId, bookingDates, bookingTimes, scheduleId} = input
        return camalCaseKeys(await this.context.orderGymClassAllotment.repository.createQueryBuilder('oga')
            .innerJoin('oga.schedule', 'gc')
            .select('oga.booked_for', 'booked_for')
            .addSelect('oga.booked_time', 'booked_time')
            .addSelect('SUM(oga.spots_allotted)', 'total_spots_allotted')
            .where(`oga.schedule_id = :scheduleId AND oga.booked_for IN (${bookingDates.map((e) => "'" + e + "'").join(',')})
        AND oga.booked_time IN (${bookingTimes.map((e) => "'" + e + "'").join(',')})
      `, {scheduleId})
            .groupBy(`oga.booked_for, oga.booked_time`)
            .getRawMany())
    }

    async slotAllotmentOnDateAndTime(input: SlotAllotmentOnDateAndTime) {
        const {bookingDate, bookingTime, scheduleId} = input
        return camalCaseKeys(await this.context.orderGymClassAllotment.repository.createQueryBuilder('oga')
            .innerJoin('oga.schedule', 'gc')
            .select('oga.booked_for', 'booked_for')
            .addSelect('oga.booked_time', 'booked_time')
            .addSelect('SUM(oga.spots_allotted)', 'total_spots_allotted')
            .where(`oga.schedule_id = :scheduleId AND oga.booked_for = :bookingDate
        AND oga.booked_time = :bookingTime
      `, {scheduleId, bookingDate, bookingTime})
            .groupBy(`oga.schedule_id, oga.booked_for, oga.booked_time`)
            .getRawOne());
    }


}
