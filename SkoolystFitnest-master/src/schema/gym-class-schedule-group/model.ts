import BaseModel from '../baseModel';
import {GymClassScheduleGroup as GymClassScheduleGroupEntity} from '../../database/entity/GymClassScheduleGroup';
import {createLoaders} from './loaders';
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from '../../shared/directives/DataRoleUtils';
import {GymClassError, GymClassStatus} from '../gym-class/enum';
import {isEmpty} from 'lodash';
import moment from 'moment';
import {v4 as uuidv4} from 'uuid';
import {GymClassMembershipPrices} from '../../database/entity/GymClassMembershipPrices';
import {ModifiedGymClassSchedule} from '../../database/entity/ModifiedClassSchedule';
import {GymClassWeeklySchedule as GymClassWeeklyScheduleEntity} from '../../database/entity/GymClassWeeklySchedule';
import {OrderGymClass} from '../../database/entity/OrderGymClass';
import {OrderGymClassAllotment} from '../../database/entity/OrderGymClassAllotment';
import {PagingInterface, QueryParamFilter} from "../../interfaces";
import {In, LessThanOrEqual, MoreThanOrEqual} from "typeorm";

export default class GymClassScheduleGroup extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(GymClassScheduleGroupEntity), context);
        this.loaders = createLoaders(this);
    }

    findByClassIdAndDayAndTime(gymClassId: string) {
        return this.repository.findOne({
            where: {gymClassId},
        });
    }

    getByCode(code: string) {
        return this.repository.findOne({where: {code}});
    }

    getMembershipPricesByClassId(id: string) {
        return this.connection.manager
            .createQueryBuilder(GymClassMembershipPrices, 'gymClassMembershipPrices')
            .where('schedule_group_id = :scheduleGroupId', {scheduleGroupId: id})
            .getMany();
    }

    /**
     * List of gyms based on admin role.
     * */
    async index(paging:PagingInterface, params:any){
        let { query } = await this.mainQuery('gcs',params,'gym_id')
        query = this.resolveParamsToFilters(query, params);
        query.orderBy('gcs.createdAt', 'DESC');
        return this.paginator(query, paging)
    }

    async show(id:string){
        let { query, params } = await this.mainQuery('gcs',{},'gym_id')
        const gcs = await query.innerJoinAndSelect('gcs.gym', 'g')
            .innerJoinAndSelect('g.brand', 'b')
            .innerJoinAndSelect('b.country', 'c')
            .leftJoinAndSelect('gcs.createdBy', 'createdBy')
            .leftJoinAndSelect('gcs.lastUpdatedBy', 'lastUpdatedBy')
            .andWhere('gcs.id = :id',{id})
            .addOrderBy('schedule.openTime', 'ASC')
            .setParameters(params)
            .getOne()
        const instructorIds:string[] = []
        gcs?.schedule.map((e:any) => {
            instructorIds.push(...e.instructorIds)
        })
        if(instructorIds.length){
            const instructors = await this.context.instructor.repository.findBy({ id: In(instructorIds) })
            gcs.schedule = gcs.schedule.map((e:any) => {
                e.instructors = instructors.filter((_e:any) => e.instructorIds.includes(_e.id))
                return e
            })
        }

        return this.successResponse(gcs)
    }

    /**
     * This method serves as a scope.
     * */
    async mainQuery(alias:string, params:any = {}, field:string):Promise<QueryParamFilter> {
        const query = this.repository.createQueryBuilder(alias)
            .innerJoinAndSelect(alias+'.gymClass', 'gc')
            .leftJoinAndSelect(alias+'.schedule', 'schedule')
            .loadRelationCountAndMap(alias + '.orderCount', alias + '.orders', 'o')
            .orderBy('schedule.day', 'ASC')
        return addQueryBuilderFilters(this.context, query, params, field);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText?: string;
            instructorId?: string;
            status?: string;
            gymId?: string;
        }
    ): any {
        const filterParams = params || {};

        if (filterParams.gymId) {
            query.andWhere('gcs.gym_id = :gymId');
        }
        if (filterParams.status) {
            query.andWhere('gcs.status = :status');
        }
        if (filterParams.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(gc.name ILIKE :searchText)');
        }

        query.setParameters(filterParams);
        return query;
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = '';
        const data:any = {
            existingEntity: input.id ? await this.repository.createQueryBuilder('gcs')
                .innerJoinAndSelect('gcs.gym', 'g')
                .loadRelationCountAndMap('gcs.orderCount', 'gcs.orders', 'o')
                .where('gcs.id = :id', {id:input.id})
                .getOne() : null,
            gymClass: await this.context.gymClass.repository.findOneBy({id: input.gymClassId}),
        };

        if(input.id){
            if(!data.existingEntity){
                errors.push(GymClassError.INVALID_ID);
                errorMessage = 'The class schedule group ID is invalid!';
                return { errors, data, errorMessage };
            }
            if(data.existingEntity.orderCount){
                errors.push(GymClassError.NOT_ALLOWED);
                errorMessage = 'Schedule groups cannot be modified after receiving bookings.';
                return { errors, data, errorMessage };
            }
        }

        if (!data.gymClass) {
            errors.push(GymClassError.NOT_FOUND);
            errorMessage = 'Class not found for schedule';
            return { errors, data, errorMessage };
        }

        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: input.gymId}))) {
            errors.push(GymClassError.NOT_ALLOWED);
            errorMessage = 'Permission denied';
            return { errors, data, errorMessage };
        }

        if (!isEmpty(input.startDate) && !isEmpty(input.endDate)) {
            if (moment(input.endDate).isBefore(moment(input.startDate))) {
                errors.push(GymClassError.INVALID_DATE_RANGE);
                errorMessage = 'The date range is invalid!';
            }
        }

        if (isEmpty(input.schedule)) {
            errors.push(GymClassError.SCHEDULE_REQUIRED);
            errorMessage = 'The schedule is required!';
        }else{
            const arr = input.schedule.map((e:any) => e.day)
            if(new Set(arr).size !== arr.length){
                errors.push(GymClassError.NOT_ALLOWED);
                errorMessage = 'Only one day per schedule group is allowed.';
            }
        }
        return {errors, data, errorMessage};
    }

    async save(input: any) {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const model:GymClassScheduleGroupEntity = data.existingEntity || new GymClassScheduleGroupEntity()
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                model.status = input.status;
                model.createdById = model.createdById || this.context.adminId
                model.isPrivate = input.isPrivate;
                model.sentNotification = input.sentNotification;
                model.gymId = input.gymId;
                model.gymClassId = input.gymClassId;
                model.dropInClient = input.dropInClient;
                model.gymMemberClient = input.gymMemberClient;
                model.dropInClientPrice = input.dropInClientPrice;
                model.gymMemberClientPrice = input.gymMemberClientPrice;
                model.pricingType = input.pricingType;
                model.startDate = input.startDate;
                model.endDate = input.endDate;
                model.estimatedCaloriesBurnt = input.estimatedCaloriesBurnt;
                model.gender = input.gender;
                model.externalId = input.externalId;
                model.duration = input.duration ? Number(input.duration) : 0;
                model.spots = input.spots ? Number(input.spots) : 0;
                model.lastUpdatedById = input.id ? this.context.adminId : null
                await transactionalEntityManager.save(model);
                await Promise.all([
                    this.saveSchedule(transactionalEntityManager, input.schedule, model.id),
                    transactionalEntityManager
                        .createQueryBuilder(GymClassMembershipPrices, 'gymClassMembershipPrices')
                        .delete()
                        .where('schedule_group_id = :scheduleGroupId', {scheduleGroupId: model.id})
                        .execute()
                ])
            })

            if (input.classMembershipPrices) {
                const gymClassMembershipPrices: GymClassMembershipPrices[] = input.classMembershipPrices.map((prc: { price: Number, membershipPlanIds: string[] }) => ({
                    scheduleGroupId: model.id,
                    price: prc.price,
                    membershipPlanIds: prc.membershipPlanIds
                }));
                await this.connection.manager
                    .createQueryBuilder()
                    .insert()
                    .into(GymClassMembershipPrices)
                    .values(gymClassMembershipPrices)
                    .execute()
            }
            if (transaction && transaction.error && transaction.error.length > 0) {
                return this.errorResponse(transaction.error)
            }
            return this.successResponse(model);
        } catch (error: any) {
            console.log('error', error);
            return {
                errors: [error.message],
                error: error.message,
                errorMessage: `An exception occoured, please check entered details for external Id: ${input.externalId}`,
            };
        }
    }

    async saveSchedule(transactionalEntityManager:any, schedule:any, scheduleGroupId:string) {
        await transactionalEntityManager
            .createQueryBuilder()
            .from(GymClassWeeklyScheduleEntity)
            .delete()
            .where('schedule_group_id = :scheduleGroupId', {scheduleGroupId})
            .execute()
        await Promise.all(schedule.map((e:any) => {
            const sec = new GymClassWeeklyScheduleEntity()
            sec.day = e.day
            sec.spots = e.spots
            sec.openTime = e.openTime
            sec.closeTime = moment(e.openTime, "HH:mm:ss").add(e.duration, "minutes").format("HH:mm:ss")
            sec.duration = e.duration
            sec.gender = e.gender
            sec.instructorIds = e.instructorIds
            sec.scheduleGroupId = scheduleGroupId
            return transactionalEntityManager.save(sec)
        }))
    }

    async saveGymClassScheduleStatusValidate(id: string) {
        const errors = [];
        const data = {
            existingEntity: await this.getById(id),
            gymClass: {gymId: '', brandId: ''}
        };
        if (!data.existingEntity) {
            errors.push(GymClassError.INVALID_ID);
        } else {
            data.gymClass = this.context.gymClass.getById(data.existingEntity.gymClassId)
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.gymClass.gymId,
                    brandId: data.gymClass.brandId,
                }))
            ) {
                errors.push(GymClassError.NOT_ALLOWED);
            }
        }

        return {errors, data};
    }

    async regenerateGymClassQrCode(id: string) {
        let errorMessage = null;
        try {
            const {data, errors} = await this.saveGymClassScheduleStatusValidate(id);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const {existingEntity} = data;
            let model;
            if (existingEntity) {
                // save gym class
                model = existingEntity;
                model.code = uuidv4();
                model.qrCodeUpdatedAt = moment();
                model.lastUpdatedById = this.context.adminId;
                await this.connection.manager.save(model);
            }

            return {gymClassScheduleGroup: model, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }

    async modifyGymClassScheduleValidate(input: any) {
        const errors = [];
        const {modifiedDate, scheduleId, scheduleGroupId, oldTime, oldDate, spots, status} = input
        let message = '';
        const data = {
            existingEntity: await this.context.modifiedGymClassSchedule.repository.findOne({
                where: {
                    scheduleId: scheduleId,
                    modifiedForDate: moment(input.oldDate).format("YYYY-MM-DD"),
                    modifiedTime: oldTime,
                    status: In([GymClassStatus.ACTIVE, GymClassStatus.DONE])
                },
            }),
            scheduleGroup: scheduleGroupId ? await this.getById(scheduleGroupId) : null,
            schedule: await this.context.gymClassWeeklySchedule.getById(scheduleId)
        };
        if(data?.existingEntity && data.existingEntity.status === GymClassStatus.DONE){
            errors.push(GymClassError.INVALID_ID);
            message = 'This class is marked as done.';
            return { errors, message, data }
        }
        if(status === GymClassStatus.DONE && moment(modifiedDate).isAfter(moment(),'day')){
            errors.push(GymClassError.NOT_ALLOWED);
            message = 'Upcoming classes cannot be marked as done.';
            return { errors, message, data }
        }
        if ((scheduleGroupId)) {
            if (!data.scheduleGroup) {
                errors.push(GymClassError.INVALID_ID);
                message = 'The class schedule group ID is invalid!';
            }
        }
        if (scheduleId) {
            if (!data.schedule) {
                errors.push(GymClassError.INVALID_ID);
                message = 'The class schedule item ID is invalid!';
            }
        }

        const orderGymClass = await this.context.orderGymClass.getSuccessfulByGymClassScheduleIdAndDateAndTime(
            scheduleId,
            moment(oldDate).format("YYYY-MM-DD"),
            oldTime
        );
        if (spots < orderGymClass.length) {
            errors.push(GymClassError.SPOTS_ERROR);
            message = 'Spots cannot be less than current bookings';
        }

        /**
        * Verify class to be rescheduled lies within schedule group date range.
        * */
        const liesInRange = await this.repository.count({
            where: {
                id:scheduleGroupId ,
                startDate: LessThanOrEqual(modifiedDate),
                endDate: MoreThanOrEqual(modifiedDate),
            },
        });
        if(liesInRange<=0){
            errors.push(GymClassError.EXCEPTION);
            message = 'Rescheduled date is outside its class schedule date range';
        }

        /**
         * Verify class to be rescheduled does not occur on dates where they are already being conducted.
         * */
        if(modifiedDate.format("YYYY-MM-DD") !== moment(input.oldDate).format("YYYY-MM-DD")){
            const scheduledDates = await this.context.buyAGymClass.getScheduledClassDates({
                scheduleGroupId,
                bookedFor: modifiedDate,
                bookedTill: modifiedDate,
            })
            if(scheduledDates?.dates?.length){
                errors.push(GymClassError.EXCEPTION);
                message = 'This class is already scheduled on '+moment(modifiedDate).format('ll')+' . Pick another free slot.';
            }
        }

        return {errors, data, message};
    }

    async modifyGymClassSchedule(input: any) {
        const {data, errors, message} = await this.modifyGymClassScheduleValidate(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, message);
        }
        const {existingEntity, scheduleGroup} = data;
        try {
            const modifiedSchedule = existingEntity ? existingEntity : new ModifiedGymClassSchedule();
            modifiedSchedule.scheduleGroupId = scheduleGroup.id;
            modifiedSchedule.scheduleId = input.scheduleId;
            modifiedSchedule.initialDate = existingEntity ? existingEntity.initialDate : moment(input.oldDate).format("YYYY-MM-DD");
            modifiedSchedule.initialTime = existingEntity ? existingEntity.initialTime : input.oldTime;
            modifiedSchedule.oldDate = moment(input.oldDate).format("YYYY-MM-DD");
            modifiedSchedule.oldTime = input.oldTime;
            modifiedSchedule.modifiedForDate = moment(input.modifiedDate).toDate();
            modifiedSchedule.modifiedTime = input.modifiedTime;
            modifiedSchedule.duration = input.duration;
            modifiedSchedule.modifiedCloseTime = moment(input.modifiedTime, "HH:mm:ss").add(input.duration, "minutes").format("HH:mm:ss");
            modifiedSchedule.spots = input.spots;
            modifiedSchedule.gymStudioId = input.gymStudioId;
            modifiedSchedule.difficultyLevel = input.difficultyLevel;
            modifiedSchedule.instructorIds = input.instructorIds;
            modifiedSchedule.status = input.status || GymClassStatus.ACTIVE;
            modifiedSchedule.createdById = this.context.adminId;

            await this.connection.manager.save(ModifiedGymClassSchedule, modifiedSchedule, {reload: true});

            //update the order table if the schedule item has bookings
            const bookings = await this.context.orderGymClass.getSuccessfulByGymClassScheduleIdAndDateAndTime(
                input.scheduleId,
                input.oldDate,
                input.oldTime
            );
            if (bookings.length > 0) {
                try {
                    //update booking
                    await this.repository
                        .createQueryBuilder()
                        .update(OrderGymClass)
                        .set({
                            scheduleGroupId: scheduleGroup.id,
                            scheduleId: input.scheduleId,
                            bookedFor: modifiedSchedule.modifiedForDate,
                            bookedTime: modifiedSchedule.modifiedTime,
                            instructorIds: modifiedSchedule.instructorIds,
                            duration: modifiedSchedule.duration,
                            gymStudioId: modifiedSchedule.gymStudioId,
                        })
                        .where({scheduleId: input.scheduleId})
                        .andWhere({bookedFor: modifiedSchedule.oldDate})
                        .andWhere({bookedTime: modifiedSchedule.oldTime})
                        .execute();

                    //update booking allotment
                    await this.repository
                        .createQueryBuilder()
                        .update(OrderGymClassAllotment)
                        .set({
                            scheduleGroupId: scheduleGroup.id,
                            scheduleId: input.scheduleId,
                            bookedFor: modifiedSchedule.modifiedForDate,
                            bookedTime: modifiedSchedule.modifiedTime,
                        })
                        .where({scheduleId: input.scheduleId,})
                        .andWhere({bookedFor: moment(modifiedSchedule.oldDate).format('YYYY-MM-DD')})
                        .andWhere({bookedTime: modifiedSchedule.oldTime})
                        .execute();
                } catch (error: any) {
                    console.log(error);
                }
            }
            return {success: true, errors};
        } catch (error: any) {
            console.log(error);
            return {
                errors: [error.message],
                error: error.message,
                errorMessage: `An exception occoured, please check entered details`,
            };
        }
    }

    async cancelGymClassScheduleValidate(input: any) {
        const errors = [];
        let message = '';
        const data = {
            existingEntity: (input.scheduleGroupId) ? await this.getById(input.scheduleGroupId) : null,
            schedule: await this.context.gymClassWeeklySchedule.getById(input.scheduleId)
        };
        if ((input.scheduleGroupId)) {
            if (!data.existingEntity) {
                errors.push(GymClassError.INVALID_ID);
                message = 'The class schedule group ID is invalid!';
            }
        }
        if (input.scheduleId) {
            if (!data.schedule) {
                errors.push(GymClassError.INVALID_ID);
                message = 'The class schedule item ID is invalid!';
            }
        }
        return {errors, data, message};
    }

    async cancelGymClassSchedule(input: any) {
        const {data, errors, message} = await this.cancelGymClassScheduleValidate(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, message);
        }
        const {existingEntity} = data;
        try {
            if (existingEntity) {
                const modifiedSchedule = new ModifiedGymClassSchedule();
                modifiedSchedule.scheduleGroupId = existingEntity.id;
                modifiedSchedule.scheduleId = input.scheduleId;
                modifiedSchedule.oldDate = moment(input.oldDate).format("YYYY-MM-DD");
                modifiedSchedule.oldTime = input.oldTime;
                modifiedSchedule.initialDate = moment(input.oldDate).format("YYYY-MM-DD");
                modifiedSchedule.initialTime = input.oldTime;
                modifiedSchedule.modifiedForDate = moment(input.modifiedDate).toDate();
                modifiedSchedule.modifiedTime = input.modifiedTime;
                modifiedSchedule.status = GymClassStatus.CANCELED;
                modifiedSchedule.createdById = this.context.adminId;

                await this.connection.manager
                    .createQueryBuilder()
                    .insert()
                    .into(ModifiedGymClassSchedule)
                    .values(modifiedSchedule)
                    .execute();

                const bookings = await this.context.orderGymClass.getSuccessfulByGymClassScheduleIdAndDateAndTime(
                    input.scheduleId,
                    input.oldDate,
                    input.oldTime
                );
                if (bookings.length > 0) {
                    await this.repository
                        .createQueryBuilder()
                        .update(OrderGymClass)
                        .set({
                            status: GymClassStatus.CANCELED,
                        })
                        .where({scheduleId: input.scheduleId})
                        .andWhere({bookedFor: input.oldDate})
                        .andWhere({bookedTime: input.oldTime})
                        .execute();

                    //update booking allotment
                    await this.repository
                        .createQueryBuilder()
                        .update(OrderGymClassAllotment)
                        .set({
                            spotsAllotted: 0
                        })
                        .where({scheduleId: input.scheduleId,})
                        .andWhere({bookedFor: moment(input.oldDate).format('YYYY-MM-DD')})
                        .andWhere({bookedTime: input.oldTime})
                        .execute();
                }
            }
            return {success: true, errors};
        } catch (error: any) {
            console.log(error);
            return {
                errors: [error.message],
                error: error.message,
                errorMessage: `An exception occoured, please check entered details`,
            };
        }
    }
}
