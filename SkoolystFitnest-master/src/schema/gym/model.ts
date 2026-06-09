import BaseModel from '../baseModel';
import { Gym as GymEntity } from '../../database/entity/Gym';
import {Connection, In, Not, SelectQueryBuilder} from 'typeorm';
import Context from '../context';
import { GymError } from './enum';
import { GymAdmin as GymAdminEntity } from '../../database/entity/GymAdmin';
import { isEmpty, map, uniq, filter } from 'lodash';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { isGymAdmin, isSuperAdminOrTeamAdmin, isItMyOwnGym, isBrandAdmin, isItMyOwnBrand, addQueryBuilderFilters, accessRulesByRoleHierarchy } from "../../shared/directives/DataRoleUtils";
import { Amenity as AmenityEntity } from '../../database/entity/Amenity';
import {GlobalStatusType} from "../root/enum";
import {PagingInterface, QueryParamFilter} from "../../interfaces";
import {BrandFilter} from "../brand/interface";
import {_deleteFile, moveTempFileToUploads} from "../../shared/lib/util";
import {UPLOAD_DIR, UPLOAD_DIR_PATH} from "../../shared/config";

export default class Gym extends BaseModel {
    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(GymEntity), context);
    }

    /**
     * List of gyms based on admin role.
     * */
    async index(paging:PagingInterface, params:BrandFilter){
        let { query } = await this.mainQuery('gym',params)
        query = this.resolveParamsToFilters(query, params);
        query.orderBy('gym.name', 'ASC');
        return this.paginator(query, paging)
    }

    /**
     * Retrieve a brand based on admin role.
     * */
    async show(id:string) {
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: id}))) {
            return this.formatErrors([GymError.NOT_ALLOWED],'Permission denied')
        }
        const { query, params } = await this.mainQuery('gym' , {})
        const data = await query.innerJoinAndSelect('gym.city', 'city')
            .leftJoinAndSelect('gym.createdBy', 'createdBy')
            .leftJoinAndSelect('gym.lastUpdatedBy', 'lastUpdatedBy')
            .andWhere('gym.id = :id', { id })
            .setParameters(params)
            .limit(1)
            .getOne()
        return { data }
    }

    /**
     * This method serves as a scope.
     * */
    async mainQuery(alias:string, params:any = {}, primaryKey:string = 'id'):Promise<QueryParamFilter> {
        const query = this.repository.createQueryBuilder(alias);
        query.innerJoinAndSelect(alias+'.brand', 'b');
        query.innerJoinAndSelect('b.country', 'c');
        return addQueryBuilderFilters(this.context, query, params, primaryKey);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText?: string;
            status?: string;
            countryId?: string;
            brandId?: string;
            gymId?: string;
            price?: any;
            openGyms?: boolean;
            appId?: string;
        }
    ): any {
        const filterParams = params || {};

        if (filterParams.gymId) {
            query.andWhere('gym.id = :gymId');
        }
        if (filterParams.status) {
            query.andWhere('gym.status = :status');
        }
        if (filterParams.countryId) {
            query.andWhere('addr.country_id = :countryId');
        }
        if (filterParams.brandId) {
            query.andWhere('gym.brand_id = :brandId');
        }
        if (filterParams.price) {
            query = this.applyPriceFilter(query, filterParams.price);
        }
        if (filterParams.openGyms) {
            query = this.applyOpenGymFilter(query);
        }
        if (filterParams.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(gym.name ILIKE :searchText)');
        }

        if (filterParams.appId) {
            query.andWhere(`b.app_id = (SELECT id FROM app_ids WHERE app_ids.app_id = '${filterParams.appId}')`);
        }

        query.setParameters(filterParams);
        return query;
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = null;
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (!(await this.accessRulesByRoleHierarchy(this.context.auth, { gymId: input.id, brandId: input.brandId }))) {
            errors.push(GymError.NOT_ALLOWED);
            errorMessage = 'Permission denied';
            return { errors, data, errorMessage };
        }

        const prefixCount = await this.context.gym.repository.count({
            where: {prefix:input.prefix, id: input.id ? Not(input.id) : undefined}
        })
        if(prefixCount){
            errors.push(GymError.DUPLICATE_PREFIX);
            errorMessage = `Prefix already taken`;
            return { errors, data, errorMessage };
        }

        if (input.adminIds) {
            let alreadyExistingAdminIds = [];

            let existingBrandAdmin = map(input.adminIds, (a: any) => this.context.brandAdmin.isAdminExist(a));
            existingBrandAdmin = await Promise.all(existingBrandAdmin);
            existingBrandAdmin = filter(existingBrandAdmin, (a: any) => a);

            if (existingBrandAdmin.length > 0) {
                errors.push(GymError.ADMIN_ALREADY_EXISTS);
                alreadyExistingAdminIds = map(existingBrandAdmin, (a: any) => a.adminId);
            }

            let existingGymAdmin = map(input.adminIds, (a: any) => this.context.gymAdmin.isAdminExist(a));
            existingGymAdmin = await Promise.all(existingGymAdmin);
            existingGymAdmin = filter(existingGymAdmin, (a: any) => a);

            if (existingGymAdmin.length > 0) {
                for (let i = 0; i < existingGymAdmin.length; i++) {
                    if (existingGymAdmin[i] && existingGymAdmin[i].gymId !== input.id) {
                        errors.push(GymError.ADMIN_ALREADY_EXISTS);
                        alreadyExistingAdminIds.push(existingGymAdmin[i].adminId);
                    }
                }
            }
            if (alreadyExistingAdminIds.length > 0) {
                let alreadyExistingAdmins = map(
                    await this.context.admin.getByIds(alreadyExistingAdminIds),
                    (a: any) => a.email
                );
                errorMessage = `Already admins (${alreadyExistingAdmins.join(', ')})`;
            }
        }

        const checkId = await this.getOneByField('name', input.name);
        if (input.id) {
            if (!data.existingEntity) {
                errors.push(GymError.INVALID_ID);
                errorMessage = 'Invalid ID';
            }
        }

        if (checkId && checkId.id !== input.id) {
            errors.push(GymError.DUPLICATE_NAME);
            errorMessage = 'Gym with this name already exists';
        }

        if (input.phone) {
            input.phone = `+${input.phone.replace('+', '')}`;
            if (!isValidPhoneNumber(input.phone)) {
                errors.push(GymError.INVALID_PHONE);
                errorMessage = `Invalid phone number`;
            }
        }

        if (input.freeTrial) {
            if (!input.trialForDays) {
                errors.push(GymError.TRIAL_DAYS_INVALID);
                errorMessage = `Free trial number of days are required.`;
            } else if (input.trialForDays < 1 || input.trialForDays > 10) {
                errors.push(GymError.TRIAL_DAYS_INVALID);
                errorMessage = `Free trial number of days must be beween 1 and 10`;
            }

            if (!input.trailSlotDivider || input.trailSlotDivider < 15) {
                errors.push(GymError.TRIAL_DAYS_INVALID);
                errorMessage = `Minimum slot period is 15 minutes`;
            }

            if (!input.trialRangeStartTime || !input.trialRangeEndTime) {
                errors.push(GymError.TRAIL_TIME_RANGE_REQUIRED);
                errorMessage = `Trial time range is required`;
            }
            if (
                !input.trialSalientFeatures ||
                (Array.isArray(input.trialSalientFeatures) && input.trialSalientFeatures.length < 3)
            ) {
                errors.push(GymError.SALIENT_FEATURES_REQUIRED);
                errorMessage = `At least 3 salient features are required for trial`;
            }
        }

        if(input.gsReminder){
            if(!input.gsApiKey || !input.gsSourceNo || !input.gsSourceName || !input.gsTemplate){
                errors.push(GymError.EXCEPTION);
                errorMessage = 'Missing GupShup parameters';
            }
        }

        return { errors, data, errorMessage };
    }

    /**
     * Create or update a gym.
     * */
    async save(input:any) {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const gym:GymEntity = data.existingEntity || new GymEntity()
            const promise:any = []
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                gym.name = input.name;
                gym.prefix = input.prefix;
                gym.description = input.description;
                gym.email = input.email;
                gym.brandId = input.brandId;
                gym.phoneCode = input.phoneCode
                gym.phoneNumber = input.phoneNumber
                gym.createdById = gym.createdById || this.context.adminId
                gym.lastUpdatedById = input.id ? this.context.adminId : null
                gym.taxMode = input.taxMode;

                gym.gsReminder = input.gsReminder;
                gym.gsApiKey = input.gsApiKey;
                gym.gsSourceNo = input.gsSourceNo;
                gym.gsSourceName = input.gsSourceName;
                gym.gsTemplate = input.gsTemplate;
                gym.deviceIp = input.deviceIp;

                gym.isPaymentGatewayEnabled = input.isPaymentGatewayEnabled;
                gym.paymentProvider = input.paymentProvider || gym.paymentProvider;

                gym.shortAddress = input.shortAddress
                gym.floorNo = input.floorNo
                gym.building = input.building
                gym.street = input.street
                gym.cityId = input.cityId
                gym.stateId = input.stateId
                gym.zipCode = input.zipCode
                gym.unitNumber = input.unitNumber
                gym.geoLocation = {
                    type: 'Point',
                    coordinates: [input.longitude, input.latitude],
                }

                if(!gym.logo || input.logo !== gym.logo){
                    promise.push(moveTempFileToUploads(input.logo, UPLOAD_DIR.GYMS+input.logo))
                    if(gym.logo && input.logo !== gym.logo){
                        promise.push(_deleteFile(UPLOAD_DIR_PATH+UPLOAD_DIR.GYMS+gym.logo))
                    }
                }
                gym.logo = input.logo
                await transactionalEntityManager.save(gym);
                promise.push(this.saveGymAdmins(transactionalEntityManager, gym.id, input.adminIds));
                await Promise.all(promise)
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: errors[0]};
            }
            return this.successResponse(gym)
        }catch (e:any) {
            console.log(e)
            return this.errorResponse(e.message)
        }
    }

    async saveOptionsValidate(input:any) {
        const errors = [];
        let errorMessage = null;
        const data = {
            existingEntity: await this.repository.findOneBy({id:input.id}),
        };

        if(input.gsReminder){
            if(!input.gsApiKey || !input.gsSourceNo || !input.gsSourceName || !input.gsTemplate){
                errors.push(GymError.EXCEPTION);
                errorMessage = 'Missing GupShup parameters';
            }
        }
        return { errors, data, errorMessage };
    }

    async saveGymOptions(input:any) {
        const {data, errors, errorMessage} = await this.saveOptionsValidate(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }
        const gym = data.existingEntity
        gym.gsReminder = input.gsReminder;
        gym.gsApiKey = input.gsApiKey;
        gym.gsSourceNo = input.gsSourceNo;
        gym.gsSourceName = input.gsSourceName;
        gym.gsTemplate = input.gsTemplate;
        await gym.save()

        return this.successResponse(gym)
    }

    async saveStatusesValidate(input:any){
        let errorMessage = '', errors:any = [], data:any = {}
        const { brandId, statuses } = input
        if (!(await this.accessRulesByRoleHierarchy(this.context.auth, { brandId }))) {
            return this.formatErrors([GymError.NOT_ALLOWED],'Permission denied')
        }

        data.gyms = await this.repository.findBy({ id: In(statuses.map((e:any) => e.gymId)), brandId })
        if(statuses.length !== data.gyms.length){
            return this.formatErrors([GymError.EXCEPTION],'Invalid gym count')
        }

        const brand:any = await this.context.brand.repository.findOne({
            relations: ['gyms','subscription'],
            where: {id:brandId}
        })
        if(brand.subscription.gymCount<statuses.filter((e:any) => e.status === GlobalStatusType.ACTIVE).length ){
            return this.formatErrors([GymError.EXCEPTION],'Activation limit exceeded. Your subscription offers '+brand.subscription.gymCount+' active gym(s).')
        }

        return { data, errors, errorMessage }
    }

    async saveGymStatuses(input:any) {
        const {data, errors, errorMessage} = await this.saveStatusesValidate(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }

        const {gyms} = data
        const promises = []
        for (const gym of gyms) {
            gym.status = input.statuses.find((e:any) => e.gymId === gym.id).status
            promises.push(gym.save())
        }
        await Promise.all(promises)

        return this.successResponse({})
    }

    async saveGymAdmins(transactionalEntityManager: any, gymId: string, adminIds: any) {
        if (!isEmpty(adminIds)) {
            adminIds = uniq(adminIds);
            const gymsAdmins = map(adminIds, (adminId: string) => {
                return {
                    gymId,
                    adminId,
                    createdById: this.context.adminId,
                    lastUpdatedById: this.context.adminId,
                };
            });
            // first delete all rows
            await transactionalEntityManager
                .createQueryBuilder()
                .delete()
                .from(GymAdminEntity)
                .where('gym_id = :gymId', { gymId })
                .execute();

            // start adding new ones from the table
            if (!isEmpty(gymsAdmins)) {
                await transactionalEntityManager
                    .createQueryBuilder()
                    .insert()
                    .into(GymAdminEntity)
                    .values(gymsAdmins)
                    .execute();
            }
        }
    }

    applyPriceFilter(query: any, priceFilter: any) {
        const { minPrice, maxPrice } = priceFilter;
        if (!minPrice && !maxPrice) {
            throw new Error('At least one of the Price Filter arguments must be satisfied!');
        }

        const today = new Date().getUTCDay() + 1;

        query = query
            .leftJoin('gym.operatingHours', 'o_hours')
            .leftJoin('o_hours.hourlyPrices', 'prices')
            .andWhere('o_hours.day = :today', { today: today })
            .andWhere(
                "prices.end_time::time >= timezone('utc', now())::time and prices.start_time::time <= timezone('utc', now())::time"
            )
            .andWhere('prices.not_available is false');

        if (minPrice) {
            query = query.andWhere('prices.price >= :minPrice', { minPrice: minPrice * 60 });
        }
        if (maxPrice) {
            query = query.andWhere('prices.price <= :maxPrice', { maxPrice: maxPrice * 60 });
        }

        return query;
    }
    applyOpenGymFilter(query: any) {
        const today = new Date().getUTCDay() + 1;

        return query
            .leftJoin('gym.operatingHours', 'goh')
            .innerJoin('countries', 'c', 'c.id = addr.country_id')
            .andWhere(
                `
                  goh.day = $1
                  and goh.close_all_day is not true
                  and
                  (
                    goh.open_all_day is true
                    or
                      (
                        goh.open_time::time <= (now() at time zone c.time_zone_identifier)::time and
                        extract(epoch from (now() at time zone c.time_zone_identifier)::time - goh.open_time::time)::integer/60 <= goh.open_duration::integer
                      )
                  )
                `
            )
            .andWhere('goh.day = :today', { today: today });
    }
    applyAmenitiesFilter(query: SelectQueryBuilder<AmenityEntity>, amenities: string[]) {
        return query
            .leftJoin(
                'amenities',
                'a',
                `a.id in (SELECT id AS amenity_ids FROM ( SELECT amenities FROM "gyms" "gym2" WHERE id = gym.id) amenities, jsonb_to_recordset(amenities) AS (id uuid))`
            )
            .andWhere('a.name = any(:amenities)', { amenities: amenities })
            .andWhere('a.status = :status', { status: GlobalStatusType.ACTIVE });
    }

    async accessRulesByRoleHierarchy(auth: any, { gymId, brandId }: any, resourceName?: string) {
        try {
            if (!auth) {
                throw new Error('No auth found');
            }
            // return true if role is super admin or allup team
            if (isSuperAdminOrTeamAdmin(auth)) {
                return true;
            }
            // check if user is gym admin and accessing its own resource
            if (isGymAdmin(auth)) {
                if (gymId && isItMyOwnGym(auth, { gymId }, resourceName)) {
                    return true;
                }
            }
            // check if logged in admin is brand admin and trying to change something wihin its own brand or gyms
            if (isBrandAdmin(auth)) {
                if (brandId && isItMyOwnBrand(auth, { brandId }, resourceName)) {
                    return true;
                }
                // check if is it my own gym as a brand admin
                const myBrands = auth.brands;
                if (gymId && auth.brands && Array.isArray(auth.brands) && auth.brands.length > 0) {
                    const data = await this.isGymBelongToOneOfTheBrands(gymId, myBrands);
                    if (data && data.belongTo === true) {
                        return true;
                    }
                }
            }
            // TODO: CHECK FOR OTHER ROLES
            if (gymId && isItMyOwnGym(auth, { gymId }, resourceName)) {
                return true;
            }
            if(gymId && auth.brands && Array.isArray(auth.brands) && auth.brands.length > 0){
                const data = await this.isGymBelongToOneOfTheBrands(gymId, auth.brands);
                if (data && data.belongTo === true) {
                    return true;
                }
            }
        } catch (error:any) {
            console.log('accessRulesByRoleHierarchy', error);
        }
        return false;
    }

    isGymBelongToOneOfTheBrands(gymId: string, brandIds: any[]) {
        if (!gymId || !brandIds || (brandIds && Array.isArray(brandIds) && brandIds.length === 0)) {
            return false;
        }
        return this.repository.count({where: {id: gymId, brandId: In(brandIds)}});
    }
}
