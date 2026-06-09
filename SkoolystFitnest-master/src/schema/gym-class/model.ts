import BaseModel from '../baseModel';
import {GymClass as GymClassEntity} from '../../database/entity/GymClass';
import Context from '../context';
import {isEmpty, find, filter} from 'lodash';
import {accessRulesByRoleHierarchy, addRawSQLFilters, addQueryBuilderFiltersForBrands, getCurrentInstructorIdForFilter, addRawSQLFilterForBrands, isPTAdmin} from "../../shared/directives/DataRoleUtils";
import {GymClassError, GymClassStatus} from "./enum";
import {GlobalError, PaymentStatus} from "../root/enum";
import camalCaseKeys from 'camelcase-keys';
import moment from 'moment';
import {GymClassMembershipPrices} from "../../database/entity/GymClassMembershipPrices";
import {In} from "typeorm";
import {GymClassAttendStatus} from "../attend-gym-class/enum";

export default class GymClass extends BaseModel {
    repository: any;
    connection: any;

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(GymClassEntity), context);
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder('gc')
            .leftJoinAndSelect('gc.gymClassCategory', 'gcc')
            .orderBy('gc.name','ASC')
        const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query = this.resolveParamsToFilters(query, params);
        return this.paginator(query, paging);
    }

    /**
     * Retrieve a gym class based on admin role.
     * */
    async show(id:string) {
          const gymClass = await this.repository.findOne({
              relations: ['brand', 'gymClassCategory','createdBy','lastUpdatedBy'],
              where: {id}
        })
        if(!gymClass){
            return this.formatErrors([GymClassError.INVALID_ID],'Class not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: gymClass.brandId}))) {
            return this.formatErrors([GymClassError.NOT_ALLOWED],'Permission denied')
        }
        return this.successResponse(gymClass)
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText?: string;
            status?: string;
            brandId?: string;
            gymClassCategoryId?: string;
        }
    ) {
        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(gc.name ILIKE :searchText)');
        }
        if (params.status) {
            query.andWhere('gc.status = :status');
        }
        if (params.brandId) {
            query.andWhere('gc.brand_id = :brandId');
        }
        if (params.gymClassCategoryId) {
            query.andWhere('gc.gym_class_category_id = :gymClassCategoryId');
        }

        query.setParameters(params);
        return query;
    }

    async saveValidate(input: any) {
        const errors: any[] = [];
        let message = '';
        const data = {
            existingEntity: (input.id) ? await this.getById(input.id) : null,
            brand: await this.context.brand.getById(input.brandId),
        };
        if (!data.brand) {
            return {errors: [GymClassError.INVALID_BRAND_ID], data, message: 'Brand not found'};
        }

        if (input.id && !data.existingEntity) {
            return {errors: [GymClassError.INVALID_ID], data, message: 'The class ID is invalid!'};
        }

        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: input.brandId}))) {
            return {errors: [GymClassError.NOT_ALLOWED], data, message: 'Permission denied'};
        }

        if (input.images) {
            const invalidImage = find(input.images, (i: any) => !i);
            if (invalidImage) {
                return {errors: [GymClassError.INVALID_IMAGE_URL], data, message: 'The image URL is invalid!'};
            }
        }

        return {errors, data, message};
    }

    async save(input: any) {
        try {
            const {data, errors, message} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity}: any = data;
            let model: any;
            if (!existingEntity) {
                model = new GymClassEntity();
                model.createdById = input.external ? input.createdBy : this.context.adminId;
            } else {
                model = existingEntity;
            }

            model.name = input.name;
            model.description = input.description;
            model.brandId = input.brandId;
            model.status = input.status;
            model.gymClassCategoryId = input.gymClassCategoryId;
            model.classType = input.classType;
            model.onlineLink = input.onlineLink;
            model.equipment = input.equipment;
            model.equipmentLink = input.equipmentLink;
            model.images = input.images;
            model.externalId = input.externalId;
            model.age = input.age;
            model.lastUpdatedById = input.external ? input.createdBy : this.context.adminId;
            await this.connection.manager.save(model);

            return this.successResponse(model);
        } catch (e: any) {
            console.log(e);
            return {error: GlobalError.EXCEPTION, errorMessage: e.message};
        }
    }

    getByExternalIdAndGym(externalId: string, gymId: string) {
        return this.repository.findOne({where: {externalId, gymId}});
    }

    async gymClassesListing(params: any) {
        try {
            params = params || {};
            let {
                gymClassCategoryId,
                gymId,
                instructorIds,
                toDate,
                fromDate,
            } = params;

            let gymClasses = [];

            let gymClassCategoryIdStr = '';
            if (gymClassCategoryId) {
                gymClassCategoryIdStr = `and gc.gym_class_category_id = '${gymClassCategoryId}'`;
            }

            let gymIdStr = '';
            if (gymId) {
                gymIdStr = `and gcsg.gym_id = '${gymId}' `;
            }

            let instructorIdStr = ''
            if(isPTAdmin(this.context.auth)){
                instructorIdStr = `and '${this.context.instructorId}' = any(gcws.instructor_ids)`
            }

            let dateRangeStr = '';
            if (toDate && fromDate) {
                const endDate = moment(toDate).format('YYYY-MM-DD');
                const startDate = moment(fromDate).format('YYYY-MM-DD');
                dateRangeStr = ` and case when gcsg.start_date is not null and gcsg.end_date is not null then NOT(TO_CHAR(gcsg.start_date, 'YYYY-MM-DD') > TO_CHAR('${endDate}'::timestamp, 'YYYY-MM-DD')) 
                    and NOT(TO_CHAR(gcsg.end_date, 'YYYY-MM-DD') < TO_CHAR('${startDate}'::timestamp, 'YYYY-MM-DD'))
                    when gcsg.start_date is not null and gcsg.end_date is null then NOT(TO_CHAR(gcsg.start_date, 'YYYY-MM-DD') > TO_CHAR('${endDate}'::timestamp, 'YYYY-MM-DD')) else false end`;
            }

            const rolesFilterCondition = ' and ' + (await addRawSQLFilterForBrands(this.context, 'gc', 'brand_id'));
            const query = `
                    select gc.*,
                    b.name as brand_name, gcws.day as week_day, gcws.open_time, gcws.close_time, gcws.duration,
                    gcsg.id as schedule_group_id, gcsg.status as schedule_group_status, TO_CHAR(gcsg.start_date, 'YYYY-MM-DD') as start_date, TO_CHAR(gcsg.end_date, 'YYYY-MM-DD') as end_date, gcsg.code,
                    gcsg.gender, gcmp.membership_plan_ids as membership_ids,
                    gcws.instructor_ids, gcmp.price as price, gcws.id as schedule_id, gcws.gym_studio_id, gcws.difficulty_level,
                    gcsg.estimated_calories_burnt, gcsg.is_private, gcsg.drop_in_client_price, gcsg.gym_member_client_price,
                    string_agg(distinct trim(both from COALESCE(gccc.name, '') || ' '), ', ') as category_name,
                    string_agg(distinct concat(ii.id, ',', ii.first_name, ',', ii.last_name), ';') as instructor_info,
                    c.currency_code, gcws.spots as spots_capacity, gcws.deleted_at
                    from gym_classes gc
                    inner join gym_class_schedule_group gcsg on gc.id = gcsg.gym_class_id
                    inner join gym_class_weekly_schedule gcws on gcsg.id = gcws.schedule_group_id
                    left join (select * from gym_class_categories gcc) gccc on gccc.id = gc.gym_class_category_id 
                    left join gym_class_membership_prices gcmp on gcmp.schedule_group_id = gcsg.id
                    left join (select * from instructors i) ii on ii.id = any(gcws.instructor_ids)
                    inner join brands b on b.id = gc.brand_id
                    inner join countries c on c.id = b.country_id
                    and gcsg.status = '${GymClassStatus.ACTIVE.toString()}'
                    ${gymClassCategoryIdStr}
                    ${gymIdStr}
                    ${dateRangeStr}
                    ${rolesFilterCondition}
                    ${instructorIdStr}
                    Group by gc.id, b.name, gcws.day, gcws.open_time, gcws.close_time, gcws.duration, gcsg.id, gcsg.status, gcsg.start_date, gcws.spots,
                    gcsg.end_date, gcsg.code, gcsg.gender, gcmp.membership_plan_ids, gcmp.price, gcws.gym_studio_id,
                    c.currency_code, gcws.id, gcws.instructor_ids, gcws.difficulty_level, gcsg.is_private, gcsg.drop_in_client_price, gcsg.gym_member_client_price
                    ORDER BY gc.created_at desc;`
            gymClasses = camalCaseKeys(
                await this.connection.manager.query(
                    query
                )
            );

            let classUniqueMap: any = {};
            gymClasses.forEach((gymClass: any) => {
                if (!classUniqueMap[gymClass.scheduleGroupId]) {
                    classUniqueMap[gymClass.scheduleGroupId] = true;
                }
                gymClass.spotsAllotted = 0;
                gymClass.instructors = [];
                let instructorInfo = gymClass.instructorInfo.split(';');
                instructorInfo.forEach((instructor: any) => {
                    const instructorData = instructor.split(',');
                    if (instructorData[0] !== '') {
                        gymClass.instructors.push({
                            id: instructorData[0],
                            firstName: instructorData[1],
                            lastName: instructorData[2],
                        });
                    }
                });
                gymClass.age = {to: gymClass.secAgeTo, from: gymClass.secAgeFrom};
            });

            let finalGymClasses: any[] = [];

            const sd = moment(fromDate);
            let cur = sd;
            const ed = moment(toDate);
            const dayHandled: any = [];

            while (cur.isSameOrBefore(ed)) {
                const startDateWeekday = moment(cur).clone().day() + 1;
                const formatCur = cur.format('YYYY-MM-DD');
                const findClassesAtWeekday = filter(gymClasses, (gc) => gc.weekDay === startDateWeekday);
                if (dayHandled.indexOf(formatCur) === -1) {
                    for (let i = 0; i < findClassesAtWeekday.length; i++) {
                        const gc = findClassesAtWeekday[i];
                        if (formatCur < moment(gc.startDate).format('YYYY-MM-DD') || (gc.endDate && formatCur > moment(gc.endDate).format('YYYY-MM-DD'))) {
                            continue;
                        }
                        if (gc.deletedAt && moment(formatCur).isSameOrAfter(moment(gc.deletedAt), 'day')) {
                            continue;
                        }
                        finalGymClasses.push({
                            ...gc,
                            date: formatCur
                        });
                    }
                }
                dayHandled.push(formatCur);
                cur = cur.add(1, 'day');
            }

            let modifiedClasses = camalCaseKeys(
                await this.connection.manager.query(
                    `select mgc.*, TO_CHAR(gcsg.end_date, 'YYYY-MM-DD') AS end_date,gc.name, TO_CHAR(mgc.modified_for_date, 'YYYY-MM-DD') AS modified_for_date,
                     string_agg(distinct concat(ii.id, ',', ii.first_name, ',', ii.last_name), ';') as instructor_info 
                     from modified_gym_class_schedule mgc
                     inner join gym_class_weekly_schedule gcws on mgc.schedule_id = gcws.id
                     inner join gym_class_schedule_group gcsg on mgc.schedule_group_id = gcsg.id
                     inner join gym_classes gc on gcsg.gym_class_id = gc.id
                     left join (select * from instructors i) ii on ii.id = any(mgc.instructor_ids)
                     where mgc.modified_for_date::DATE >= gcsg.start_date
                     and mgc.modified_for_date::DATE <= gcsg.end_date
                     and mgc.status IN ('${GymClassStatus.ACTIVE.toString()}','${GymClassStatus.DONE.toString()}')
                     group by mgc.id, end_date, gc.name`
                )
            );
            modifiedClasses.forEach((modifiedClass: any) => {
                let index = finalGymClasses.findIndex(
                    (finalGymClass) =>
                        finalGymClass.scheduleId === modifiedClass.scheduleId &&
                        finalGymClass.date === modifiedClass.initialDate &&
                        finalGymClass.openTime === modifiedClass.initialTime
                );
                if (index > -1) {
                    if ([GymClassStatus.ACTIVE,GymClassStatus.DONE].includes(modifiedClass.status)) {
                        finalGymClasses[index].date = modifiedClass.modifiedForDate;
                        finalGymClasses[index].openTime = modifiedClass.modifiedTime;
                        finalGymClasses[index].closeTime = modifiedClass.modifiedCloseTime;
                        finalGymClasses[index].status = modifiedClass.status;
                        finalGymClasses[index].duration = modifiedClass.duration;
                        finalGymClasses[index].spotsCapacity = modifiedClass.spots;
                        finalGymClasses[index].gymStudioId = modifiedClass.gymStudioId;
                        finalGymClasses[index].difficultyLevel = modifiedClass.difficultyLevel;
                        finalGymClasses[index].instructorIds = modifiedClass.instructorIds;
                        let instructorInfo = modifiedClass.instructorInfo.split(';');
                        finalGymClasses[index].instructors = [];
                        instructorInfo.forEach((instructor: any) => {
                            const instructorData = instructor.split(',');
                            if (instructorData[0] !== '') {
                                finalGymClasses[index].instructors.push({
                                    id: instructorData[0],
                                    firstName: instructorData[1],
                                    lastName: instructorData[2],
                                });
                            }
                        });
                    } else {
                        finalGymClasses.splice(index, 1);
                    }
                }else{
                    const obj:any = {
                        id: modifiedClass.id,
                        name: modifiedClass.name,
                        endDate: modifiedClass.endDate,
                        scheduleId: modifiedClass.scheduleId,
                        scheduleGroupId: modifiedClass.scheduleGroupId,
                        date: modifiedClass.modifiedForDate,
                        openTime: modifiedClass.modifiedTime,
                        closeTime: modifiedClass.modifiedCloseTime,
                        status: modifiedClass.status,
                        duration: modifiedClass.duration,
                        spotsCapacity: modifiedClass.spots,
                        gymStudioId: modifiedClass.gymStudioId,
                        difficultyLevel: modifiedClass.difficultyLevel,
                        instructorIds: modifiedClass.instructorIds,
                        instructors: []
                    }
                    let instructorInfo = modifiedClass.instructorInfo.split(';');
                    instructorInfo.forEach((instructor: any) => {
                        const instructorData = instructor.split(',');
                        if (instructorData[0] !== '') {
                            obj.instructors.push({
                                id: instructorData[0],
                                firstName: instructorData[1],
                                lastName: instructorData[2],
                            });
                        }
                    });
                    finalGymClasses.push(obj)
                }
            });

            if(isPTAdmin(this.context.auth)){
                instructorIds = [this.context.instructorId]
            }

            if (instructorIds && Array.isArray(instructorIds) && instructorIds.length > 0) {
                finalGymClasses = finalGymClasses.filter((gymClass) =>
                    gymClass.instructorIds.some((instructorId: string) => instructorIds.includes(instructorId))
                );
            }

            for (const gymClass of finalGymClasses) {
                const count = await this.orderGymClassesAllotmentSql(gymClass);
                gymClass.spotsAllotted = count;
            }

            if (Object.keys(classUniqueMap).length > 0) {
                let gymClassMembershipPricesQuery = await this.connection.manager.createQueryBuilder(GymClassMembershipPrices, 'gymClassMembershipPrice')
                    .where(`schedule_group_id IN('${Object.keys(classUniqueMap).join("','")}')`).getMany();
                finalGymClasses.map((finalClass) => {
                    finalClass.gymClassMembershipPrices = [];
                    if (gymClassMembershipPricesQuery && gymClassMembershipPricesQuery.length) {
                        let filteredArray = gymClassMembershipPricesQuery.filter((rec: any) => rec.scheduleGroupId === finalClass.scheduleGroupId)
                        filteredArray.forEach((memberPrice: any) => {
                            finalClass.gymClassMembershipPrices.push({
                                membershipPlanIds: memberPrice.membershipPlanIds,
                                price: memberPrice.price
                            })
                        })
                    }
                    return {...finalClass}
                })
            }
            return {list: finalGymClasses};
        } catch (error) {
            console.log('Error: ', error);
            return {list: []};
        }
    }

    async orderGymClassesAllotmentSql({ scheduleId, date, openTime }: any) {
        let orderGymClasses = camalCaseKeys(
            await this.connection.manager.query(
                `select ogc.id 
                from order_gym_classes ogc 
                where ogc.schedule_id = '${scheduleId}' 
                and booked_for = '${date}' 
                and booked_time = '${openTime}' 
                and ogc.status = '${GymClassStatus.ACTIVE.toString()}'`)
        );
        return orderGymClasses.length;
    }

    async allBookedPTClassSessionsSQL(
        paging: any,
        { customerId, instructorId, instructorIds, scheduleGroupId, scheduleId, startDate, endDate, location, date, openTime }: any
    ) {
        let customerIdStr = '';
        if (customerId) {
            customerIdStr = `and ogc.customer_id  = '${customerId}'`;
        }

        let instructorIdStr = '';
        if (instructorId) {
            instructorIdStr = `and '${instructorId}' = any(ogc.instructor_ids)  `;
        }

        let gymClassIdStr = '';
        if (scheduleGroupId) {
            gymClassIdStr = `and ogc.schedule_group_id  = '${scheduleGroupId}'`;
        }

        let gymClassScheduleIdStr = '';
        if (scheduleGroupId) {
            gymClassScheduleIdStr = `and ogc.schedule_id  = '${scheduleId}'`;
        }

        let instructorIdsStr = '';
        if (instructorIds) {
            instructorIdsStr = `and (${instructorIds
                .map((i: string) => `'${i.trim()}' = any(ogc.instructor_ids)`)
                .join(' or ')})`;
        }

        let dateRangeStr = '';
        if (startDate && endDate) {
            dateRangeStr = `and ogc.booked_for >= '${startDate}' and ogc.booked_for <= '${endDate}'`;
        }

        let dateStr = '';
        if (date && openTime) {
            dateStr = `and ogc.booked_for = '${date}' and ogc.booked_time = '${openTime}'`;
        }

        // get sql filter experssion :
        const currentInstructorId = getCurrentInstructorIdForFilter(this.context);
        const rolesFilterCondition = currentInstructorId
            ? ' and ' + "'" + currentInstructorId + "'" + ' = any(gcws.instructor_ids)'
            : ' and ' + (await addRawSQLFilterForBrands(this.context, 'gc', 'brand_id'));
        const query = `
            select gc.id, gc.name, gcsg.start_date, gcsg.end_date,
            c.currency_code,
            c.name as country_name,
            gc.description, gc.images, gcsg.drop_in_client_price, gcsg.gym_member_client_price, gcws.difficulty_level, 
            gcsg.estimated_calories_burnt, gc.status, gcsg.status as schedule_group_status, gca.id as gca_id, gcws.id as schedule_id,
            gca.recent_member_photos,
            gcsg.spots as spots_capacity, gcws.spots as sec_spots_capacity, 
            TO_CHAR(ogc.booked_for::timestamp, 'YYYY-MM-DD') as gym_class_date,
            ogc.id, ogc.customer_id, ogc.schedule_group_id, ogc.booked_time as open_time, ogc.group_batch_no, ogc.duration, false as close_all_day, ogc.gym_studio_id, ogc.is_private,
            ogc.qr_code,
            COALESCE(gca.spots_allotted, 0) as spots_alotted,
            
            COALESCE(ogc.id is not null,false) as is_purchased,
            ogc.instructor_ids, string_agg(distinct trim(both from COALESCE(ii.first_name, '') || ' ' || COALESCE(ii.last_name, '')), ', ') as default_instructor_names
            from order_gym_classes ogc
            inner join gym_class_schedule_group gcsg on gcsg.id = ogc.schedule_group_id
            inner join gym_classes gc on gc.id = gcsg.gym_class_id
            inner join brands b on b.id = gc.brand_id
            inner join countries c on c.id = b.country_id
            left join gym_class_weekly_schedule gcws on gcws.id = ogc.schedule_id and gcws.open_time = ogc.booked_time and gcws.day = (extract(dow from ogc.booked_for)+1)
            left join order_gym_class_allotment gca on gca.schedule_id = gcws.id and gca.booked_for = TO_CHAR(ogc.booked_for::timestamp, 'YYYY-MM-DD') and gca.booked_time = ogc.booked_time
            
            left join (select * from instructors i) ii on ii.id = any(ogc.instructor_ids)
            where 
            gc.status = '${GymClassStatus.ACTIVE.toString()}'
            and ogc.status = '${GymClassStatus.ACTIVE.toString()}' and ogc.payment_status = '${PaymentStatus.SUCCESS.toString()}'
            ${rolesFilterCondition}
            ${customerIdStr}
            ${instructorIdStr}
            ${instructorIdsStr}
            ${gymClassScheduleIdStr}
            ${gymClassIdStr}
            ${dateRangeStr}
            ${dateStr}
            group by gc.id, gca.id, ogc.id, b.name, gcws.id,c.currency_code, c.name,
            gcsg.start_date, gcsg.end_date, gcsg.drop_in_client_price, gcsg.gym_member_client_price, gcws.difficulty_level, 
            gcsg.estimated_calories_burnt, gcsg.status, gcsg.spots
            ORDER BY ogc.booked_for, ogc.booked_time asc;
        `;
        return paging.limit ? query+this.rawPaginator(paging) : query
    }

    async allBookedPTClassSessions(paging: any, params: any) {
        try {
            params = params || {};
            const {customerId, instructorId, instructorIds, scheduleGroupId, scheduleId, startDate: sd, endDate: ed, date: date1, openTime, isAttended} = params;
            const startDate = sd ? moment(sd).format('YYYY-MM-DD') : null;
            const endDate = ed ? moment(ed).format('YYYY-MM-DD') : null;
            const date = date1 ? moment(date1).format('YYYY-MM-DD') : null;
            const location = { longitude: 0, latitude: 0 };
            const query = await this.allBookedPTClassSessionsSQL(paging, {
                customerId,
                instructorId,
                instructorIds,
                scheduleGroupId,
                scheduleId,
                startDate,
                endDate,
                location,
                date,
                openTime,
                isAttended
            });

            let attendedGroupBatches:any = {}
            let gymClasses = camalCaseKeys(await this.connection.manager.query(query));
            if (gymClasses.length > 0) {
                let customerIds = gymClasses.map((e:any) => e.customerId);
                const customers = await this.context.customer.repository.findBy({ id: In(customerIds) });
                for (const [index, gymClass] of gymClasses.entries()) {
                    gymClasses[index].customer = customers.find((e:any) => e.id === gymClass.customerId)
                }
                const agc = await this.context.attendGymClass.repository.findBy({
                    scheduleId, scheduleGroupId, bookedFor: moment(date1).toDate(), status: GymClassAttendStatus.ATTENDED
                })
                gymClasses = gymClasses.map((g:any) => {
                    if (g.secSpotsCapacity) {
                        g.spots = g.secSpotsCapacity ? g.secSpotsCapacity : 0;
                    } else {
                        g.spots = g.spotsCapacity ? g.spotsCapacity : 0;
                    }
                    g.date = moment(g.gymClassDate).format('YYYY-MM-DD');
                    g.spotsAllotted = g.spotsAlotted ? g.spotsAlotted : 0;
                    g.soldOut = g.spots <= g.spotsAllotted;
                    g.isCancellable = g.isPurchased
                    g.isAttended = agc.some((e:any) => e.customerId === g.customerId)
                    g.isAttendable = g.isPurchased && g.isAttended === false
                    if(g.groupBatchNo && g.isAttended){
                        attendedGroupBatches[g.groupBatchNo] = true
                    }
                    return g;
                })
            }
            /**
             * If any single class of a `group class purchase` is attended, mark `isCancellable` = false
             * */
            gymClasses = gymClasses.map((g:any) => {
                if(g.groupBatchNo && attendedGroupBatches[g.groupBatchNo] === true) {
                    g.isCancellable = false
                }
                return g
            })
            return { list: gymClasses, paging };
        } catch (error: any) {
            console.log('Error: ', error);
            return { list: [], paging };
        }
    }

}