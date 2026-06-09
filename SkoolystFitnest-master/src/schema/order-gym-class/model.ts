import BaseModel from '../baseModel';
import {OrderGymClass as OrderGymClassEntity} from '../../database/entity/OrderGymClass';
import {GenderType} from '../../database/entity/root/enums';
import {createLoaders} from './loaders';
import moment from 'moment-timezone';
import {OrderGymClassError} from "./enum";
import {MoreThanOrEqual} from 'typeorm';
import {PaymentStatus} from "../root/enum";
import {GymClassStatus} from "../gym-class/enum";

export default class OrderGymClass extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderGymClassEntity), context);
        this.loaders = createLoaders(this);
    }

    getByQrCode(qrCode: string) {
        return this.repository.findOne({where: {qrCode}});
    }

    getByGymClassScheduleGroupId(scheduleGroupId: string) {
        return this.repository.find({where: {scheduleGroupId}});
    }

    getByGymClassScheduleId(scheduleId: string) {
        return this.repository.find({where: {scheduleId}});
    }

    getFutureBookingsByGymClassScheduleId(scheduleId: string) {
        return this.repository.find({where: {scheduleId, bookedFor: MoreThanOrEqual(moment().format('YYYY-MM-DD'))}});
    }

    resolveParamsToFilters(query: any, params: { searchText?: string; status?: string; paymentStatus?: string }) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
        }
        if (params.status) {
            query.andWhere('status = :status');
        }
        if (params.paymentStatus) {
            query.andWhere('payment_status = :paymentStatus');
        }

        query.setParameters(params);
        return query;
    }

    getByCode(code: string) {
        return this.repository.findOne({where: {code}});
    }

    getByCustomerIdAndGymClassScheduleGroupId(customerId: string, scheduleGroupId: string) {
        return this.repository.findOne({where: {customerId, scheduleGroupId}});
    }

    getSuccessfulByCustomerIdAndGymClassScheduleGroupId(customerId: string, scheduleGroupId: string, bookedFor: string) {
        return this.repository.findOne({
            where: {
                customerId,
                scheduleGroupId,
                paymentStatus: PaymentStatus.SUCCESS,
                bookedFor,
                status: GymClassStatus.ACTIVE
            },
        });
    }

    getSuccessfulByCustomerIdAndGymClassScheduleIdAndDateAndTime(
        customerId: string,
        scheduleId: string,
        bookedFor: string,
        bookedTime: string
    ) {
        return this.repository.findOne({
            where: {
                customerId,
                scheduleId,
                paymentStatus: PaymentStatus.SUCCESS,
                bookedFor,
                status: GymClassStatus.ACTIVE,
                bookedTime,
            },
        });
    }

    getSuccessfulByGymClassScheduleIdAndDateAndTime(scheduleId: string, bookedFor: string, bookedTime: string) {
        return this.repository.find({
            where: {
                scheduleId,
                paymentStatus: PaymentStatus.SUCCESS,
                bookedFor,
                status: GymClassStatus.ACTIVE,
                bookedTime,
            },
        });
    }

    async getBookedClassQRCode(params: any) {
        try {
            const {scheduleId, customerId, bookedFor, bookedTime} = params;
            const orderGymClass = await this.getSuccessfulByCustomerIdAndGymClassScheduleIdAndDateAndTime(customerId, scheduleId, bookedFor, bookedTime);
            if (orderGymClass) {
                return {qrCode: orderGymClass.qrCode,}
            }
        } catch (error: any) {
            console.log(error);
            return {errors: error, errorMessage: error.message};
        }
    }

    async getAll(paging: object, params: { searchText?: string; status?: string }) {
        let query = this.repository.createQueryBuilder();

        query = this.resolveParamsToFilters(query, params);

        query = this.sort(query, [{field: 'createdAt', order: 'DESC'}]);

        return this.paginator(query, paging);
    }

    async gymClassBookingInvoice(input: any) {
        try {
            const gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(input.scheduleGroupId);
            const schedule = await this.context.gymClassWeeklySchedule.getById(input.scheduleId);
            const gymClass = await this.context.gymClass.repository.findOne({
                relations: ['brand','brand.country'],
                where: { id: gymClassScheduleGroup.gymClassId }
            });
            const {totalAmount, amountByDate, unitPrice} = await this.context.buyAGymClass.getAmountBasedOnMembership({
                scheduleGroupId: gymClassScheduleGroup.id,
                scheduleId: schedule?.id,
                gymId: gymClass.gymId,
                customerId: input.customerId,
                bookedFor: input.forDate,
                bookedTime: input?.bookedTime ? schedule?.openTim : null,
                bookedTill: input?.tillDate || null,
                dropInClientPrice: gymClassScheduleGroup.dropInClientPrice,
                gymMemberClientPrice: gymClassScheduleGroup.gymMemberClientPrice
            })
            const country = gymClass.brand.country;
            const amount = totalAmount
            const noOfClasses = Object.keys(amountByDate).length || 0
            const vatAmount = amount * (country.vat / 100)
            const subTotal = amount - vatAmount

            const {bookable, error, errorMessage} = await this.context.buyAGymClass.isClassBookable({
                scheduleGroupId: input.scheduleGroupId,
                scheduleId: input.scheduleId,
                customerId: input.customerId,
                bookedFor: input.forDate,
                bookedTill: input?.tillDate || null,
                bookedTime: input.bookedTime
            })

            const data = {
                subTotal,
                total: amount,
                unitPrice: unitPrice - unitPrice * (country.vat / 100),
                vat: country.vat,
                vatAmount,
                currencyCode: country.currency.code
            };
            return {success: true, data, bookable, error, errorMessage, noOfClasses};
        } catch (error: any) {
            console.log(error);
            return {success: false, errors: error, errorMessage: error.message};
        }
    }

    async isEligibleToBookGymClass(input: any) {
        try {
            let response = {
                success: true,
                error: '',
                errorMessage: '',
                data: {
                    customerGender: '',
                    customerDob: '',
                    customerYears: 0,
                    classGender: '',
                    classAgeFrom: '',
                    classAgeTo: '',
                }
            };

            const customerId = input.customerId;
            const orderGymClasses = await this.getActiveGymClassesByCustomerId(customerId);
            if (orderGymClasses && orderGymClasses.length >= 30) {
                response.success = false;
                response.error = OrderGymClassError.NOT_ALLOWED;
                response.errorMessage = 'A user can have a maximum of 30 active classes';
                return response;
            }

            const gymClassScheduleGroup = await this.context.gymClassScheduleGroup.getById(input.scheduleGroupId);
            const gymClass = await this.context.gymClass.getById(gymClassScheduleGroup.gymClassId);
            const {bookable, error, errorMessage} = await this.context.buyAGymClass.isClassBookable({
                scheduleGroupId: input.scheduleGroupId,
                scheduleId: input.scheduleId,
                customerId: input.customerId,
                bookedFor: input.forDate,
                bookedTill: input?.tillDate || null,
                bookedTime: input.bookedTime
            });
            if (!bookable) {
                response.success = false;
                response.error = error;
                response.errorMessage = errorMessage;
                return response;
            }

            const userData = await this.context.customer.repository.findOneBy({ id:customerId });
            if (userData) {
                if (userData.gender) {
                    if (gymClassScheduleGroup.gender != GenderType.ANY && userData.gender != gymClassScheduleGroup.gender) {
                        response.success = false;
                        response.error = OrderGymClassError.NOT_ALLOWED;
                        response.errorMessage = 'Your gender does not match the gender criteria of this class';
                        return response;
                    }
                }
                response.data.customerGender = userData.gender;
                response.data.classGender = gymClassScheduleGroup.gender;
                // if (userData.dob) {
                //     let years = moment().diff(userData.dob, 'years', false);
                //     if (years && (years < gymClassScheduleGroup.age.from || years > gymClassScheduleGroup.age.to)) {
                //         response.success = false;
                //         response.error = OrderGymClassError.NOT_ALLOWED;
                //         response.errorMessage = 'Your age does not match the age limit of this class';
                //     }
                //     response.data.customerDob = userData.dob;
                //     response.data.customerYears = years;
                //     response.data.classAgeFrom = gymClassScheduleGroup.age.from;
                //     response.data.classAgeTo = gymClassScheduleGroup.age.to;
                //     return response;
                // }
            }

            return response;
        } catch (error: any) {
            console.log(error);
            return {success: false, errors: error, errorMessage: error.message, data: {}};
        }
    }

    getActiveGymClassesByCustomerId(customerId: string) {
        return this.repository.createQueryBuilder()
            .where(
                "customer_id = :customerId AND payment_status = :paymentStatus AND status = :status AND booked_for >= :bookedFor",
                {
                    customerId: customerId,
                    paymentStatus: PaymentStatus.SUCCESS,
                    status: GymClassStatus.ACTIVE,
                    bookedFor: moment().format('YYYY-MM-DD')
                }
            ).getMany();
    }

}
