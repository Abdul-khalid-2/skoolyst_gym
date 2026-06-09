// Models
import BaseModel from '../baseModel';

// Orm entities
import {Instructor as InstructorEntity} from '../../database/entity/Instructor';
import {InstructorSession as InstructorSessionEntity} from '../../database/entity/InstructorSession';
import {AssignedInstructorSpeciality as AssignedInstructorSpecialityEntity} from '../../database/entity/AssignedInstructorSpeciality';
import {OrderPrivateCoachSession as OrderPrivateCoachSessionEntity} from '../../database/entity/OrderPrivateCoachSession';
import {InstructorError} from './enum';
import {createLoaders} from './loaders';
import {cryptoRandomString, createPasswordFromString, moveTempFileToUploads, _deleteFile} from '../../shared/lib/util';
import {isEmpty, first, find, isBoolean, map, uniqBy, sumBy} from 'lodash';
import {InvoiceComponentType} from '../order-private-coach-session/enum';
import Money from './../../shared/lib/currency';
import camalCaseKeys from 'camelcase-keys';
import {isValidPhoneNumber} from 'libphonenumber-js';
import moment from 'moment-timezone';
import {v4 as uuidv4} from 'uuid';
import {accessRulesByRoleHierarchy, addQueryBuilderFilters, isPTAdmin} from '../../shared/directives/DataRoleUtils';
import Context from '../context';
import {Roles, Status} from "../../database/entity/root/enums";
import {PaymentStatus} from "../root/enum";
import {InstructorFilter} from "./interfaces";
import {PagingInterface, QueryParamFilter} from "../../interfaces";
import {GymError} from "../gym/enum";
import {Role} from "../../database/entity/Role";
import {UPLOAD_DIR, UPLOAD_DIR_PATH} from "../../shared/config";
import {Not} from "typeorm";

export default class Instructor extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(InstructorEntity), context);
        this.loaders = createLoaders(this);
    }

    /**
     * List of instructors.
     * */
    async index(paging: PagingInterface, params: InstructorFilter) {
        const obj = await this.mainQuery('i',params)
        obj.query = this.resolveParamsToFilters(obj.query, obj.params);
        obj.query.orderBy('i.firstName', 'ASC').orderBy('i.lastName', 'ASC');
        return this.paginator(obj.query, paging);
    }

    /**
     * This method serves as a scope.
     * */
    async mainQuery(alias:string, params:any = {}):Promise<QueryParamFilter> {
        const query = this.repository.createQueryBuilder(alias);
        query.innerJoinAndSelect(alias+'.gym','g')
        query.leftJoinAndSelect(alias+'.createdBy', 'createdBy');
        query.leftJoinAndSelect(alias+'.lastUpdatedBy', 'lastUpdatedBy');
        if (isPTAdmin(this.context.auth)) {
            query.andWhere(`(${alias}.id = '${this.context.instructorId}' or ${alias}.admin_id = '${this.context.adminId}')`);
        }
        return addQueryBuilderFilters(this.context, query, params, 'gym_id')
    }

    async getByIds(ids: any[]) {
        ids = ids || [];
        let query = this.repository.createQueryBuilder('instructor');
        query.innerJoinAndSelect('instructor.country', 'country');
        query.innerJoinAndSelect('instructor.gym', 'gym');
        query.where('instructor.id IN (:...ids)', {ids: ids});
        return query.getMany();
    }

    getByAuthId(id: any) {
        return this.repository.findOne({
            where: {authId: id},
        });
    }

    async getByAdminIdAndGymId(adminId: string, gymId: String) {
        return await this.repository.findOne({
            where: {
                adminId,
                gymId
            }
        })
    }

    resolveParamsToFilters(
        query: any,
        params: {
            id?: string;
            searchText?: string;
            status?: string;
            gender?: string;
            brandId?: string;
            gymId?: string;
            privateCoach?: boolean;
            isFreelancer?: boolean;
            countryId?: string;
            speciality?: string;
            location?: object;
        }
    ) {
        params = params || {};

        if (params.id) {
            query.andWhere('i.id = :id');
        }
        if (params.searchText) {
            params.searchText = `%${params.searchText.replace(/\+/g, '')}%`;
            query.andWhere(
                "(concat(i.first_name, ' ', i.last_name) ILIKE :searchText OR i.email ILIKE :searchText OR concat(i.phone_code, i.phone_number) ILIKE :searchText)"
            );
        }
        if (params.status) {
            query.andWhere('i.status = :status');
        }
        if (params.gender) {
            query.andWhere('i.gender = :gender');
        }
        if (params.brandId) {
            query.andWhere('i.brand_id = :brandId');
        }
        if (params.gymId) {
            query.andWhere('i.gym_id = :gymId');
        }
        if (params.countryId) {
            query.andWhere('i.country_id = :countryId');
        }
        if (params.speciality) {
            query.andWhere(
                '(select count(ais.id) from assigned_instructor_specialities ais where ais.instructor_id = i.id and ais.instructor_speciality_id = :speciality) > 0'
            );
        }
        if (isBoolean(params.privateCoach)) {
            query.andWhere('i.private_coach = :privateCoach');
        }
        if (isBoolean(params.isFreelancer)) {
            query.andWhere('i.is_freelancer = :isFreelancer');
        }
        query.setParameters(params);
        return query;
    }

    async privateCoaches(
        countryId: string,
        paging: object,
        params: {
            searchText?: string;
            status?: string;
            gender?: string;
            brandId?: string;
            gymId?: string;
            speciality?: string;
            privateCoach?: boolean;
            sortBy?: { field: string; order: string; alias?: string };
        }
    ) {
        params = params || {};
        let query = this.repository.createQueryBuilder('i');

        params.privateCoach = true;
        params.status = Status.ACTIVE;

        query = this.resolveParamsToFilters(query, {...params, ...{countryId, speciality: params.speciality}});
        if (params.sortBy) {
            params.sortBy = {alias: 'i', field: params.sortBy.field, order: params.sortBy.order};
        } else {
            params.sortBy = {alias: 'i', field: 'createdAt', order: 'DESC'};
        }

        query = this.sort(query, [params.sortBy]);

        return {
            ...(await this.paginator(query, paging)),
            ...{sortBy: params.sortBy},
        };
    }

     /**
     * Retrieve an instructor based on admin role.
     * */
    async show(id:string) {
         const { query, params } = await this.mainQuery('i')
         const data = query.innerJoinAndSelect('i.country','c')
             .andWhere('i.id = :id', { id })
             .setParameters(params)
             .limit(1)
             .getOne()
         return { data }
    }

    async getbyCustomId(id: any, customerId?: string) {
        let isFavStr = 'false as is_favourite,';
        let isFavJoinStr = '';
        if (customerId) {
            isFavStr = `COALESCE(ifs.is_favourite, false) as is_favourite,`;
            isFavJoinStr = `LEFT JOIN instructor_favourites ifs on ifs.instructor_id = i.id and ifs.customer_id = '${customerId}'`;
        }

        const instructor = camalCaseKeys(
            await this.connection.manager.query(
                `
      SELECT 
        i.*, 
         ${isFavStr}
        g.name as gym_name, c.currency_code
      FROM instructors i
      INNER JOIN countries c on c.id = i.country_id
      ${isFavJoinStr}
      LEFT JOIN gyms g on g.id = i.gym_id 
      WHERE i.id = $1

      `,
                [id]
            )
        );

        return instructor ? instructor[0] : null;
    }

    async nearByPersonalTrainers(
        paging: any,
        params: {
            searchText?: string;
            location: any;
            ptPref: any;
            showForOnlyGymId?: string;
            countryId?: string;
        }
    ) {
        try {
            const {location, ptPref, searchText, showForOnlyGymId, countryId} = params;
            const {distance = 0, price = 0, specialities = [], forDate} = ptPref;

            const customerId = this.context.commonUserId;
            const instructorId = this.context.instructorId;
            const notToIncludeIds = [];
            if (customerId) {
                notToIncludeIds.push(customerId);
            }
            if (instructorId) {
                notToIncludeIds.push(instructorId);
            }
            let instructors = [];
            let cnt: any[];

            if (location) {
                let showForOnlyGymIdString = '';
                let maxDistanceString = '';
                let priceString = '';
                let searchTextString = '';
                let specialitiesString = '';
                let favouriteSelectString = '';
                let favouriteString = '';
                let forDateString = '';
                let forDateAvailableInstructorsString = '';
                let forDateAvailableInstructorsWhereString = '';
                let countryIdStr = '';
                let groupByStr = `group by i.id, fi.id, g.name, co.currency_name, co.currency_code, co.currency_symbol`;

                if (forDate) {
                    const weekDay = moment(forDate).day() + 1;
                    const forDateFormatted = moment(forDate).format('YYYY-MM-DD');

                    forDateString = `inner join instructor_sessions iss on iss.instructor_id = i.id and day = ${weekDay}`;
                    forDateAvailableInstructorsString = `
          left join (select count(ib.*) as bookings, ib.instructor_id, ib.session_date from order_private_coach_sessions ib inner join order_private_coaches opc on opc.id = ib.order_private_coach_id where ib.session_date = '${forDateFormatted}' and ib.status = '${Status.ACTIVE.toString()}' and opc.status = '${Status.ACTIVE.toString()}' and opc.payment_status = '${PaymentStatus.SUCCESS.toString()}' group by ib.instructor_id, ib.session_date) booked on booked.instructor_id = i.id
          left join (select count(issi.*) as available_slots, issi.instructor_id, issi.day from instructor_sessions issi where issi.day = ${weekDay} group by issi.instructor_id, issi.day) available on available.instructor_id = i.id
          `;
                    forDateAvailableInstructorsWhereString = `and COALESCE(booked.bookings, 0) < COALESCE(available.available_slots, 0)`;
                }

                let isOnlineString = 'and i.is_online = true';
                let notToIncludeIdsStr = '';
                if (notToIncludeIds && notToIncludeIds.length > 0) {
                    notToIncludeIdsStr = `and i.id not in  (${notToIncludeIds
                        .join(',')
                        .split(',')
                        .map((word: string) => `'${word.trim()}'`)
                        .join(',')})`;
                }

                if (searchText) {
                    searchTextString = `and (i.first_name ILIKE  '%${searchText}%' or i.last_name ILIKE  '%${searchText}%' or concat(i.first_name, ' ', i.last_name) ILIKE  '%${searchText}%')`;
                }

                if (showForOnlyGymId) {
                    showForOnlyGymIdString = `and i.gym_id = '${showForOnlyGymId}'`;
                    isOnlineString = '';
                } else {
                    if (distance && parseFloat(distance) > 0) {
                        maxDistanceString = `and ROUND(ST_Distance(ST_Point(ST_X(i.geo_location), ST_Y(i.geo_location))::geography, ST_Point($1, $2)::geography)::numeric, 2) < ${
                            distance * 1000
                        }`;
                    }

                    if (price && parseFloat(price) > 0) {
                        // priceString = `and i.per_session_amount <= ${price}`;
                        priceString = `having min(s.price_per_session) <= ${price}`;
                    }

                    if (specialities && Array.isArray(specialities) && specialities.length > 0) {
                        specialitiesString = `and  ais.instructor_speciality_id in (${specialities
                            .join(',')
                            .split(',')
                            .map((word: string) => `'${word.trim()}'`)
                            .join(',')})`;
                    }
                }
                if (countryId) {
                    countryIdStr = `and i.country_id = '${countryId}'`;
                }

                if (customerId) {
                    favouriteSelectString = `COALESCE(fi.id is not null and fi.is_favourite ,false) as is_favourite, `;
                    favouriteString = `left join instructor_favourites fi on fi.instructor_id = i.id and fi.customer_id = '${customerId}'`;
                } else {
                    groupByStr = groupByStr.replace(', fi.id', '');
                }

                cnt = await this.connection.manager.query(
                    `
          SELECT 
            count(distinct i.id) as cnt
          FROM instructors i
          inner join countries co on co.id = i.country_id
          left join services s on s.id = any(i.services)
          ${forDateString}
          ${forDateAvailableInstructorsString}
          left join assigned_instructor_specialities ais on ais.instructor_id = i.id
          left JOIN gyms g ON g.id = i.gym_id
          ${favouriteString}
          where i.geo_location is not null
          and i.private_coach = true
          and i.status = '${Status.ACTIVE}'
          and ROUND(ST_Distance(ST_Point(ST_X(i.geo_location), ST_Y(i.geo_location))::geography, ST_Point($1, $2)::geography)::numeric, 2) < i.service_range
          ${notToIncludeIdsStr}
          ${forDateAvailableInstructorsWhereString}
          ${isOnlineString}
          ${showForOnlyGymIdString}
          ${maxDistanceString}
          ${specialitiesString}
          ${searchTextString}
          ${countryIdStr}
          ${priceString}
          `,
                    [location.longitude, location.latitude]
                );
                paging.totalPages = Math.ceil(
                    (cnt && Array.isArray(cnt) && cnt.length > 0 ? await first(cnt).cnt : 0) / paging.limit
                );
                let pagingStr: string = '';
                if (paging) {
                    pagingStr = this.rawPaginator(paging);
                }
                instructors = camalCaseKeys(
                    await this.connection.manager.query(
                        `
          SELECT 
            distinct i.*,
            ${favouriteSelectString}
            g.name as gym_name,
            ROUND(ST_Distance(ST_Point(ST_X(i.geo_location), ST_Y(i.geo_location))::geography, ST_Point($1, $2)::geography)::numeric, 2) AS distance,
            ST_X(i.geo_location) as longitude, ST_Y(i.geo_location) as latitude,
            co.currency_name, co.currency_code, co.currency_symbol,
            min(s.price_per_session) as service_price_per_session
          FROM instructors i
          inner join countries co on co.id = i.country_id
          left join services s on s.id = any(i.services)
          ${forDateString}
          ${forDateAvailableInstructorsString}
          left join assigned_instructor_specialities ais on ais.instructor_id = i.id
          left JOIN gyms g ON g.id = i.gym_id
          ${favouriteString}
          where i.geo_location is not null
          and i.private_coach = true
          and i.status = '${Status.ACTIVE}'
          and ROUND(ST_Distance(ST_Point(ST_X(i.geo_location), ST_Y(i.geo_location))::geography, ST_Point($1, $2)::geography)::numeric, 2) < i.service_range
          ${notToIncludeIdsStr}
          ${forDateAvailableInstructorsWhereString}
          ${isOnlineString}
          ${showForOnlyGymIdString}
          ${maxDistanceString}
          ${specialitiesString}
          ${searchTextString}
          ${countryIdStr}
          ${groupByStr}
          ${priceString}
          ORDER BY distance ASC ${pagingStr};
    
          `,
                        [location.longitude, location.latitude]
                    )
                );

                instructors = map(instructors, (i) => {
                    i.distanceInKm = i.distance ? (i.distance / 1000).toFixed(2) : 0;
                    if (!i.isFavourite) {
                        i.isFavourite = false;
                    }
                    i.perSessionAmount = i.servicePricePerSession ? i.servicePricePerSession : 0;
                    return i;
                });
            }

            return {list: instructors, paging};
        } catch (error) {
            console.log('Error: ', error);
            throw error;
        }
    }

    async authorizedInstructors(
        paging: object,
        params: {
            searchText?: string;
            status?: string;
            gender?: string;
            brandId?: string;
            gymId?: string;
        }
    ) {
        const {roles = [], brands = [], gyms = []} = this.context.auth;
        let query = this.repository.createQueryBuilder('i');

        // if (roles.indexOf(superAdmin) === -1) {
        //   if (roles.indexOf(brandAdmin) !== -1) {
        //     if (Array.isArray(brands) && brands.length > 0) {
        //       query.andWhere(
        //         'i.brand_id IN (' +
        //           brands
        //             .join(',')
        //             .split(',')
        //             .map(function (word: string) {
        //               return "'" + word.trim() + "'";
        //             })
        //             .join(',') +
        //           ')'
        //       );
        //     } else {
        //       query.andWhere('false');
        //     }
        //   }

        //   if (roles.indexOf(gymAdmin) !== -1) {
        //     if (Array.isArray(gyms) && gyms.length > 0) {
        //       query.andWhere(
        //         'i.gym_id IN (' +
        //           gyms
        //             .join(',')
        //             .split(',')
        //             .map(function (word: string) {
        //               return "'" + word.trim() + "'";
        //             })
        //             .join(',') +
        //           ')'
        //       );
        //     } else {
        //       query.andWhere('false');
        //     }
        //   }
        // }

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query = this.resolveParamsToFilters(query, params);

        query = this.sort(query, [{alias: 'i', field: 'createdAt', order: 'DESC'}]);
        return this.paginator(query, paging);
    }

    getByStatusCount(status: Status) {
        return this.repository
            .createQueryBuilder()
            .select('DISTINCT(`id`)')
            .andWhere('status = :status')
            .setParameters({status})
            .getCount();
    }

    async getInstructorsBySessionContract(params: any) {
        let gymIdStr = '';
        if (params.gymId) {
            gymIdStr = `and g.id = '${params.gymId}'`;
        }
        let sessionContracts = camalCaseKeys(
            await this.connection.manager.query(
                `select sc.id as sc_id, s.id as s_id, i.id as i_id, g.id as g_id
        from session_contracts sc
        inner join services s on s.id = sc.service_id
        inner join instructors i on i.id = sc.instructor_id
        inner join gyms g on g.id = i.gym_id
        where sc.service_id = '${params.serviceId}'
        ${gymIdStr}
        and sc.customer_id = '${params.customerId}'`
            )
        );
        const instructorIds = map(sessionContracts, 'iId');
        const instructorList = await this.getByIds(instructorIds);
        return {list: instructorList};
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = '';
        const data = {
            existingEntity: await this.getById(input.id),
            gym: await this.context.gym.repository.findOne({
                relations: ['brand'],
                where: {id: input.gymId}
            }),
        };

        let emailExist
        if (input.id) {
            if(!data.existingEntity){
                errors.push(InstructorError.INVALID_ID);
            }else{
                emailExist = await this.context.admin.repository.findOneBy({ email: input.email, instructorId: Not(input.id) })
            }
        }else{
            emailExist = await this.context.admin.repository.findOneBy({ email: input.email })
        }

        if(emailExist){
            return this.formatErrors([InstructorError.DUPLICATE_EMAIL], 'Email already registered.')
        }

        if (!data.gym) {
            return {errors: [InstructorError.GYM_NOT_FOUND], data, errorMessage: 'Gym not found'};
        }

        if (!(await accessRulesByRoleHierarchy(this.context, {
                gymId: input.gymId,
                brandId: data.gym.brand.id,
            }))
        ) {
            errors.push(InstructorError.NOT_ALLOWED);
        }

        const checkEmailId = await this.loaders.getByEmail.load(input.email);
        if (checkEmailId && checkEmailId.id !== input.id) {
            errors.push(InstructorError.DUPLICATE_EMAIL);
            errorMessage = 'Email already exists in the system.';
        }

        if (input.phone) {
            input.phone = `+${input.phone.replace('+', '')}`;
            if (!isValidPhoneNumber(input.phone)) {
                errors.push(GymError.INVALID_PHONE);
                errorMessage = `Invalid phone number`;
            }
        }
        return {errors, errorMessage, data};
    }

    async saveValidateInstructorStatusUpdate(input: any) {
        const errors = [];
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (!data.existingEntity) {
            errors.push(InstructorError.INVALID_ID);
        } else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.existingEntity.gymId,
                    brandId: data.existingEntity.brandId,
                }))
            ) {
                errors.push(InstructorError.NOT_ALLOWED);
            }
        }

        return {errors, data};
    }

    async generatePassword(string:string|null = null) {
        string = string || cryptoRandomString(8);
        const hash = await createPasswordFromString(string);
        return {string, hash};
    }

    /**
     * Create or update an instructor.
     * */
    async save(input: any) {
        try {
            const {data, errorMessage, errors} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const { existingEntity, gym }:any = data
            const instructor:InstructorEntity = existingEntity || new InstructorEntity()
            const promise:any = []
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                instructor.firstName = input.firstName;
                instructor.lastName = input.lastName;
                instructor.email = input.email;
                instructor.phoneCode = input.phoneCode
                instructor.phoneNumber = input.phoneNumber
                instructor.description = input.description;
                instructor.perSessionAmount = input.perSessionAmount;
                instructor.status = input.status;
                instructor.gender = input.gender;
                instructor.dob = input.dob || null;
                instructor.brandId = gym.brand.id;
                instructor.gymId = input.gymId;
                instructor.services = input.services;
                instructor.countryId = input.countryId;
                instructor.createdById = instructor.createdById || this.context.adminId
                instructor.lastUpdatedById = input.id ? this.context.adminId : null
                instructor.password = instructor.password || (await (this.generatePassword())).hash
                await transactionalEntityManager.save(instructor);
                await this.saveSessions(transactionalEntityManager, input, instructor.id)

                /**
                * Register instructor as PT admins.
                * */
                const role:Role = await this.context.role.getByName(Roles.PT_ADMIN);
                const admin = await this.context.admin.saveInstructor(transactionalEntityManager,{
                    id: instructor.id,
                    firstName: instructor.firstName,
                    lastName: instructor.lastName,
                    email: instructor.email,
                    password: instructor.password,
                    phoneCode: instructor.phoneCode,
                    phoneNumber: instructor.phoneNumber,
                    gender: instructor.gender,
                    countryId: instructor.countryId,
                    brandId: instructor.brandId,
                    gymId: instructor.gymId,
                    status: instructor.status,
                    roles: [role],
                    createdById: instructor.createdById,
                    lastUpdatedById: instructor.lastUpdatedById,
                })
                instructor.adminId = admin.id

                if(!instructor.photo || input.photo !== instructor.photo){
                    promise.push(moveTempFileToUploads(input.photo, UPLOAD_DIR.INSTRUCTORS+input.photo))
                    if(instructor.photo && input.photo !== gym.photo){
                        promise.push(_deleteFile(UPLOAD_DIR_PATH+UPLOAD_DIR.INSTRUCTORS+instructor.photo))
                    }
                }
                instructor.photo = input.photo
                promise.push(transactionalEntityManager.save(instructor));
                await Promise.all(promise)
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                return this.errorResponse(errors[0])
            }
            return this.successResponse(instructor)
        } catch (e: any) {
            console.log(e)
            return this.errorResponse(e.message)
        }
    }

    async saveInstructorCoverPhotoUpdate(input: any) {
        try {
            const {data, errors} = await this.saveValidateInstructorStatusUpdate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const {existingEntity} = data;

            existingEntity.coverPhoto = input.coverPhoto;

            await this.connection.manager.save(existingEntity);

            return {instructor: existingEntity, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }

    async validateChangeInstructorOnlineStatus(input: any) {
        const errors = [];
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (!data.existingEntity) {
            errors.push(InstructorError.INVALID_ID);
        }

        return {errors, data};
    }

    async changeInstructorOnlineStatus(id: any, isOnline: boolean) {
        try {
            const {data, errors} = await this.validateChangeInstructorOnlineStatus({id, isOnline});
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const {existingEntity} = data;
            // Save gym
            const instructor = existingEntity;
            instructor.isOnline = isOnline;
            await this.connection.manager.save(instructor);

            return {success: true, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }

    async saveSessions(transactionalEntityManager: any, input: any, instructorId: string) {
        const {sessions} = input;
        if (!isEmpty(sessions)) {
            const newSessions = map(sessions, (n: any) => {
                return {
                    day: n.day,
                    openTime: n.openTime,
                    openDuration: n.duration,
                    instructorId,
                };
            });

            // first delete all rows
            await transactionalEntityManager
                .createQueryBuilder()
                .delete()
                .from(InstructorSessionEntity)
                .where('instructor_id = :instructorId', {instructorId})
                .execute();

            // start adding new ones from the table
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(InstructorSessionEntity)
                .values(newSessions)
                .execute();
        }
    }

    async saveSpecialities(transactionalEntityManager: any, input: any, instructorId: string) {
        const {specialities} = input;
        if (!isEmpty(specialities)) {
            const newSpecialities = map(specialities, (instructorSpecialityId: any) => {
                return {
                    instructorSpecialityId,
                    instructorId,
                };
            });

            // first delete all rows
            await transactionalEntityManager
                .createQueryBuilder()
                .delete()
                .from(AssignedInstructorSpecialityEntity)
                .where('instructor_id = :instructorId', {instructorId})
                .execute();
            // start adding new ones from the table
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(AssignedInstructorSpecialityEntity)
                .values(newSpecialities)
                .execute();
        }
    }

    async validateCreateTempInstructorInstructor(input: any) {
        const errors = [];
        const data = {
            gym: await this.context.gym.getById(input.gymId),
        };

        if (!data.gym) {
            errors.push(InstructorError.INVALID_FIELD_DATA);
        } else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.gym.id,
                    brandId: data.gym.brandId,
                }))
            ) {
                errors.push(InstructorError.NOT_ALLOWED);
            }
        }

        return {errors, data};
    }

    async createTempInstructor(input: any) {
        let message = null;

        try {
            const {errors, data} = await this.validateCreateTempInstructorInstructor(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }
            const {gym} = data;
            const brand = await this.context.brand.getById(gym.brandId);

            let instructor: any;
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                // creating new one
                instructor = new InstructorEntity();
                instructor.createdById = this.context.adminId ? this.context.adminId : null;

                instructor.firstName = input.firstName;
                instructor.lastName = input.lastName;
                instructor.email = `${uuidv4()}@skoolystfitnest.app`;
                instructor.status = Status.ACTIVE;
                instructor.gymId = input.gymId;
                instructor.brandId = brand.id;
                instructor.countryId = brand.countryId;
                instructor.isOnline = true;
                instructor.privateCoach = true;
                instructor.isFreelancer = true;
                instructor.serviceRange = 500000;

                instructor.lastUpdatedById = this.context.adminId ? this.context.adminId : null;

                await transactionalEntityManager.save(instructor);

                if (!isEmpty(errors)) {
                    throw {message: errors[0]};
                }
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                throw {message: errors[0]};
            }
            return {instructor, errors, password: null};
        } catch (error: any) {
            return {errors: [error.message], errorMessage: message};
        }
    }

    async createInstructorFromAdminWithLoop(input: any) {
        const gyms = input.gyms;
        const results = [];

        for (const gym of gyms) {
            const result = await this.createInstructorFromAdmin({
                ...input,
                gymId: gym
            });
            results.push(result);
        }
        return results;
    }

    async createInstructorFromAdmin(input: any) {
        let message = null;

        const gym = await this.context.gym.getById(input.gymId);
        //const existingEntity = await this.loaders.getByEmail.load(input.email);
        const existingEntity = await this.loaders.getByEmailAndGym.load(input);

        try {
            if (existingEntity) {
                existingEntity.adminId = input.id;
                await this.connection.manager.save(existingEntity);
                return {instructor: existingEntity};
            }

            const brand = await this.context.brand.getById(gym.brandId);
            let instructor: any;
            // creating new one
            instructor = new InstructorEntity();
            //instructor.id = input.id;
            instructor.createdById = input.createdById;

            instructor.firstName = input.firstName;
            instructor.lastName = input.lastName;
            instructor.email = input.email;
            instructor.status = Status.ACTIVE;
            instructor.gymId = input.gymId;
            instructor.brandId = brand.id;
            instructor.auth_idd = input.authId;
            instructor.adminId = input.id;
            instructor.countryId = brand.countryId;
            instructor.isOnline = true;
            instructor.privateCoach = true;
            instructor.isFreelancer = false;
            instructor.serviceRange = 500000;
            instructor.createdFromAdmin = input.createdFromAdmin;

            instructor.lastUpdatedById = input.createdById;
            await this.connection.manager.save(instructor);
            return {instructor};
        } catch (error: any) {
            return {errors: [error.message], errorMessage: message};
        }
    }

    // async syncInstructorsWithFirebase() {
    //   const instructors = await this.repository.find();
    //
    //   let firebasePromises: any = [];
    //
    //   if (instructors) {
    //     for (let instructor of instructors) {
    //       const i = instructor;
    //       delete i.password;
    //       await firebase.upsertUserWithCustomProps({
    //         ...i,
    //         claims: {
    //           instructor: true,
    //           admin: true,
    //           adminId: i.id,
    //           instructorId: i.id,
    //           roles: ['pt admin'],
    //           gyms: [i.gymId],
    //         },
    //       });
    //     }
    //   }

    // start
    // const uid = 'i4m5z7RkcmfhEqJhq8MEbGlGTv63';
    // // const user = await firebase.getUserById(uid);
    // const user = await firebase.getUserByEmail('new_user32123@test.com');
    // console.log('useruseruseruser =>>>', user);
    // const input = {
    //   claims: {
    //     admin: true,
    //     adminId: 'ab2aefd9-59c8-4ddd-a9b7-d8e030104f67',
    //     roles: ['super admin'],
    //   },
    // };
    // await firebase.setCustomUserClaims(user, input);
    // end;
    //return;
    // let instructors = await this.repository.find();
    // let firebasePromises: any = [];

    // if (instructors) {
    //   instructors.forEach((element: any) => {
    //     // console.log('element.email', element.email);
    //     firebasePromises.push(
    //       firebase.upsertUserWithCustomProps({
    //         ...element,
    //         claims: {
    //           instructor: true,
    //           instructorId: element.id,
    //           roles: ['instructor'],
    //         },
    //       })
    //     );
    //   });
    // }

    // firebasePromises = await Promise.all(firebasePromises);
    // let typeormPromises: any = [];
    // if (firebasePromises) {
    //   firebasePromises.forEach((element: any) => {
    //     if (element.authUser)
    //       typeormPromises.push(
    //         this.connection
    //           .createQueryBuilder()
    //           .update(InstructorEntity)
    //           .set({ authId: element.authUser.uid })
    //           .where('email = :email', { email: element.authUser.email })
    //           .execute()
    //       );
    //   });
    // }
    // typeormPromises = await Promise.all(typeormPromises);
    // // console.log('firebasePromises', firebasePromises);

    //return true;
    //}

    async invoiceValidate(input: any) {
        const errors = [];
        let errorMessage = null;

        const isValidData = uniqBy(input, (n: any) => [n.instructorId, n.forDate].join());

        if (input.length !== isValidData.length) {
            errors.push(InstructorError.INVALID_FIELD_DATA);
        }

        let instructors = await Promise.all(
            map(input, (n: any) => {
                return this.getById(n.instructorId);
            })
        );

        if (find(instructors, (i: any) => !i)) {
            errors.push(InstructorError.INVALID_INSTRUCTOR_ID);
        } else {
            const notActive = find(instructors, (i: any) => i.status !== Status.ACTIVE);
            const notAPrivateCoach = find(instructors, (i: any) => i.privateCoach !== true);

            if (notActive) {
                errors.push(InstructorError.INSTRUCTOR_NOT_ACTIVE);
                errorMessage = 'Instructor is not active!';
            }

            if (notAPrivateCoach) {
                errors.push(InstructorError.NOT_A_PRIVATE_COACH);
                errorMessage = 'Instructor is not providing private coaching!';
            }

            instructors = map(instructors, (i: any, index: number) => {
                return {...i, ...{noOfSessions: input[index].sessions.length}};
            });
        }

        const data = {
            instructors,
        };

        const countriesInvolved = uniqBy(instructors, 'countryId');

        if (Array.isArray(countriesInvolved) && countriesInvolved.length > 1) {
            errors.push(InstructorError.DIFFERENT_COUNTRY);
        }

        let instructorSessions = [];
        for (let i = 0; i < input.length; i++) {
            const node = input[i];
            const uniqSessios = uniqBy(node.sessions, 'openTime');
            if (uniqSessios.length !== node.sessions.length) {
                errors.push(InstructorError.INVALID_SESSION);
            }
            instructorSessions.push(
                this.context.instructorSession.availableSessions(node.instructorId, node.forDate, instructors[0].countryId)
            );
        }

        instructorSessions = await Promise.all(instructorSessions);

        for (let i = 0; i < input.length; i++) {
            const node = input[i];
            const availableSessions = instructorSessions && instructorSessions[i];
            if (!availableSessions) {
                errors.push(InstructorError.SESSION_NOT_AVAILABLE);
            }

            for (let j = 0; j < node.sessions.length; j++) {
                const available = find(availableSessions, (as: any) => as.openTime === node.sessions[j].openTime);
                if (available) {
                    continue;
                } else {
                    errors.push(InstructorError.SESSION_NOT_AVAILABLE);
                }
            }
        }

        return {errors, data, errorMessage};
    }

    async invoiceComponents(instructors: any, currency: any) {
        const allInstructorSubtotal = sumBy(instructors, (i: any) => {
            return Number(i.perSessionAmount) * Number(i.noOfSessions);
        });

        const subtotalMoney = new Money(
            allInstructorSubtotal,
            currency.decimalPlace,
            currency.lowestDenomination,
            currency.code
        );
        const subtotal = {
            type: InvoiceComponentType.SUBTOTAL,
            label: subtotalMoney.toCurrencyLabel(),
            value: subtotalMoney.toCurrencyValue(),
        };

        // For now, amount due is same as subtotal
        const amountDue: any = {...subtotal, ...{type: InvoiceComponentType.AMOUNT_DUE}};

        return [subtotal, amountDue];
    }

    async invoice(input: any) {
        try {
            const {data, errors, errorMessage} = await this.invoiceValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {instructors} = data;
            const country = await this.context.country.getById(instructors[0].countryId);
            const currency = country.currency;

            return {components: await this.invoiceComponents(instructors, currency), currency};
        } catch (error: any) {
            return {errorMessage: error.message};
        }
    }

    async instructorFavouriteInstructors(instructorId: any) {
        const model = await this.repository.findOne({where: {id: instructorId}});
        if (model) {
            let favs = model.favouriteInstructors;
            if (favs && Array.isArray(favs) && favs.length > 0) {
                const instructors = await this.context.instructor.getByIds(favs);
                return {list: instructors};
            }
        }

        return {list: []};
    }

    async markInstructorFavouriteByInstructor(instructorId: any, favouriteInstructorId: any, isFavourite: boolean) {
        try {
            // save
            const model = await this.repository.findOne({where: {id: instructorId}});
            if (model) {
                let favs = model.favouriteInstructors;
                if (!favs) {
                    favs = [];
                }
                if (isFavourite) {
                    if (favs.indexOf(favouriteInstructorId) === -1) {
                        favs.push(favouriteInstructorId);
                    }
                } else {
                    const index = favs.indexOf(favouriteInstructorId);
                    if (index !== -1) {
                        favs.splice(index, 1);
                    }
                }
                model.favouriteInstructors = favs;
                await this.connection.manager.save(model);
            }
            return {success: true};
        } catch (error: any) {
            return {errors: [error.message], success: false};
        }
    }

    async instructorListOfClients(paging: any, instructorId: string) {
        let list = [];
        let cnt: any[];

        cnt = await this.connection.manager.query(
            `
      select COUNT(distinct c.id) as cnt
      from order_private_coach_sessions cpcs 
      inner join customers c on cpcs.customer_id = c.id 
      where cpcs.instructor_id = $1;
      `,
            [instructorId]
        );
        paging.totalPages = Math.ceil((await first(cnt).cnt) / paging.limit);
        let pagingStr: string = '';
        if (paging) {
            pagingStr = this.rawPaginator(paging);
        }
        list = camalCaseKeys(
            await this.connection.manager.query(
                `
        select distinct c.id, c.first_name, c.last_name, c.photo 
        from order_private_coach_sessions cpcs 
        inner join customers c on cpcs.customer_id = c.id 
        where cpcs.instructor_id = $1
       ${pagingStr};

      `,
                [instructorId]
            )
        );
        return {list, paging};
    }

    async unBookedSlots(instructorId: any, customerId: any) {
        if (customerId) {
            const res = await this.context.sessionContract.sesssionContractPlain(customerId, instructorId, {});
            return {
                usedBooking: res.totals.used,
                leftBooking: res.totals.remaining,
                firstBookingDate: res.totals.firstBookingDate,
                totalBooking: res.totals.total,
            };
        }
        return {
            usedBooking: 0,
            leftBooking: 0,
            firstBookingDate: null,
            totalBooking: 0,
        };
    }

    // kafka
    async instructorCommentUpdateRating(instructorId: any) {
        const totalRating = await this.context.instructorComment.calculateTotalRating(instructorId);
        const noOfReviews = await this.context.instructorComment.calculateNumberOfReviews(instructorId);
        const existingEntity = await this.getById(instructorId);
        existingEntity.ratingScore = totalRating;
        existingEntity.noOfReviews = noOfReviews;
        await this.connection.manager.save(existingEntity);
    }

    async calculateAndUpdatePtBooking(transactionalEntityManager: any, instructorId: string) {
        let bookings = await transactionalEntityManager.count(OrderPrivateCoachSessionEntity, {
            where: {instructorId, status: Status.ACTIVE.toString()},
        });
        if (!bookings) {
            bookings = 0;
        }

        let [people] = await transactionalEntityManager
            .createQueryBuilder(OrderPrivateCoachSessionEntity, 'o')
            .select('count(DISTINCT o.customer_id)', 'cnt')
            .where('o.instructorId = :instructorId and o.status = :status', {
                instructorId,
                status: Status.ACTIVE.toString(),
            })
            .getRawMany();

        await transactionalEntityManager.query(
            `update instructors set total_bookings =  ${bookings}, no_of_people_booked = ${people.cnt} where id = '${instructorId}';`
        );
    }

    async triggerAllInstructorEvents() {
        const data = await this.repository.find();

        if (data && Array.isArray(data) && data.length > 0) {
            for (const e of data) {
                const sessions = map(
                    camalCaseKeys(
                        await this.connection.manager
                            .createQueryBuilder()
                            .from(InstructorSessionEntity)
                            .where('instructor_id = :instructorId', {instructorId: e.id})
                            .execute()
                    ),
                    (s: any) => {
                        return {
                            day: s.day,
                            openTime: s.openTime,
                            duration: s.openDuration,
                        };
                    }
                );
                let services: { id: any; totalCost: any }[] = [];
                services = map(await this.context.service.servicesByIds(e.services), ({id, name, totalCost, totalSessions}) => {
                    return {
                        id,
                        name,
                        totalCost,
                        totalSessions,
                    };
                });
            }
        }
    }

    /**
     * Get the entity with same email and gymId
     * @param name
     * @param gymId
     * @returns
     */
    getByEmailAndGymId(email: string, gymId: string) {
        return this.repository.findOne({
            where: {
                email,
                gymId,
            },
        });
    }

    /**
     * Return the code of the day as per the provided name
     * @param day
     * @returns
     */
    getDayNumberByName(day: string): number {
        if (isEmpty(day)) {
            return 0;
        }
        switch (day.toLowerCase()) {
            case 'sunday':
                return 1;
            case 'monday':
                return 2;
            case 'tuesday':
                return 3;
            case 'wednesday':
                return 4;
            case 'thursday':
                return 5;
            case 'friday':
                return 6;
            case 'saturday':
                return 7;
            default:
                return 0;
        }
    }
}
