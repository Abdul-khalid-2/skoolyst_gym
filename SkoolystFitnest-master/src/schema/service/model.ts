// models
import BaseModel from '../baseModel';
// orm entities
import {Service as ServiceEntity} from '../../database/entity/Service';
import {ServiceError} from './enum';
import {createLoaders} from './loaders';
import {isEmpty} from 'lodash';
import {In, Raw} from 'typeorm';
import {cryptoRandomString} from '../../shared/lib/util';
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForBrands} from '../../shared/directives/DataRoleUtils';
import {nbServicePackageFeatures} from '../../shared/config';

export default class Service extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(ServiceEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText: string;
            status: string;
            isBookable: boolean
            commissionable: boolean
            servicePack: boolean;
            brandId: string;
        }
    ) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(s.name ILIKE :searchText OR description ILIKE :searchText)');
        }
        if (params.status) {
            query.andWhere('s.status = :status');
        }
        if (params.brandId) {
            query.andWhere('s.brand_id = :brandId');
        }
        if (params.servicePack !== undefined) {
            query.andWhere('s.service_pack = :servicePack');
        }
        if (params.isBookable !== undefined) {
            query.andWhere('s.is_bookable = :isBookable');
        }
        if (params.commissionable !== undefined) {
            query.andWhere('s.commissionable = :commissionable');
        }

        query.setParameters(params);
        return query;
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder('s')
            .leftJoinAndSelect('s.brand', 'b')
            .leftJoinAndSelect('b.country', 'c')
        const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query = this.resolveParamsToFilters(query, params);
        query = this.sort(query, [{field: 's.createdAt', order: 'DESC'}]);
        return this.paginator(query, paging);
    }

    /**
     * Retrieve a service based on admin role.
     * */
    async show(id:string) {
        const service = await this.repository.findOne({
            relations: ['brand', 'brand.country','createdBy','lastUpdatedBy'],
            where: {id}
        })
        if(!service){
            return this.formatErrors([ServiceError.INVALID_ID],'Service not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: service.brandId}))) {
            return this.formatErrors([ServiceError.NOT_ALLOWED],'Permission denied')
        }
        if(service.serviceCategoryIds.length){
            service.serviceCategory = await this.context.serviceCategory.repository.findBy({
                id: In(service.serviceCategoryIds)
            })
        }
        return this.successResponse(service)
    }


    getByName(name: string) {
        return this.repository.findOne({
            where: {name: Raw((alias) => `LOWER(${alias}) = '${name.toLowerCase()}'`)},
        });
    }

    getByIds(ids: string[]) {
        if (!ids || (ids && ids.length === 0)) {
            return [];
        }
        return this.repository.find({where: {id: In(ids)}});
    }

    servicesByIds(ids: any) {
        if (Array.isArray(ids) && ids.length > 0) {
            return this.repository.find({
                where: {
                    id: In(ids),
                },
                order: {
                    totalCost: 'ASC',
                },
            });
        }
        return [];
    }

    async lowestServiceCostPerServicesIds(ids: any) {
        if (Array.isArray(ids) && ids.length > 0) {
            const { totalCost } = await this.repository.findOne({
                where: {
                    id: In(ids),
                },
                order: {
                    totalCost: 'ASC',
                },
            });
            return totalCost || 0;
        }
        return 0;
    }

    getServiceByName(brandId: string, name: string) {
        return this.repository.findOne({
            where: {
                name: Raw((alias) => `LOWER(${alias}) = '${name.toLowerCase()}'`),
                brandId: brandId,
            },
        });
    }

    async saveValidate(input: any) {
        const errors: string[] = [];
        let message = '';
        const data = {
            existingEntity: await this.getById(input.id),
            brand: await this.context.brand.getById(input.brandId),
        };

        if (!data.brand) {
            errors.push(ServiceError.INVALID_BRAND);
        } else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    brandId: data.brand.id,
                }))
            ) {
                errors.push(ServiceError.NOT_ALLOWED);
                message = 'Permission denied'
                return {errors, data, message};
            }
        }

        if (input.id) {
            if (!data.existingEntity) {
                errors.push(ServiceError.INVALID_ID);
                message = 'The provided Service ID does not exist!';
                return {errors, data, message};
            }
        }

        const checkId = await this.getServiceByName(input.brandId, input.name);

        if (checkId && checkId.id !== input.id) {
            errors.push(ServiceError.DUPLICATE_NAME);
            message = 'Another Service with the same name already exists!';
            return {errors, data, message};
        }

        // const trimedPackageFeatures = input.packageFeatures.filter((h: string) => !isEmpty(h));
        // if (
        //     input.packageFeatures.length != nbServicePackageFeatures ||
        //     trimedPackageFeatures.length != nbServicePackageFeatures
        // ) {
        //     errors.push(ServiceError.INVALID_SERVICE_PACKAGE_FEATURES);
        //     message = `${nbServicePackageFeatures} package features are required for this service!`;
        //     return {errors, data, message};
        // }

        return {errors, data, message};
    }

    async save(input: any) {
        try {
            const {data, errors, message} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity} = data;
            const { name, description, benefits, serviceCategoryIds, extraCost, serviceValidity,
                cancellationTimeDays, cancellationTimeHours, cancellationTimeMin, offAmount,
                status, serviceType, sessionSiteType, onlineLink, gender, sessionDuration, servicePack,
                totalCost, brandId, totalSessions, groupNumber, isBookable, commissionable, packageFeatures,
            } = input;

            const service:ServiceEntity = existingEntity || new ServiceEntity();
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                if (!existingEntity) {
                    service.createdById = this.context.adminId;
                    service.code = await cryptoRandomString(8);
                }
                service.name = name;
                service.description = description;
                service.benefits = benefits ? benefits : [];
                service.packageFeatures = packageFeatures ? packageFeatures : ['', '', '']; // init to three packageFeatures by default
                service.serviceCategoryIds = serviceCategoryIds;
                service.extraCost = extraCost ? extraCost : 0;
                service.totalCost = Number(totalCost);
                service.serviceValidity = serviceValidity;
                service.cancellationTimeDays = cancellationTimeDays;
                service.cancellationTimeHours = cancellationTimeHours;
                service.cancellationTimeMin = cancellationTimeMin;
                service.offAmount = offAmount ? offAmount : 0;
                service.serviceType = serviceType;
                service.sessionSiteType = sessionSiteType;
                service.onlineLink = onlineLink;
                service.gender = gender;
                service.sessionDuration = sessionDuration;
                service.totalSessions = Number(totalSessions);
                service.groupNumber = groupNumber;
                service.status = status;
                service.isBookable = isBookable;
                service.commissionable = commissionable;
                service.brandId = brandId;
                service.pricePerSession = service.totalCost/service.totalSessions
                service.servicePack = servicePack;
                service.lastUpdatedById = input.id ? this.context.adminId : null
                await transactionalEntityManager.save(service);
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: transaction.error};
            }
            return this.successResponse(service);
        } catch (error: any) {
            console.log(error);
            return {errors: [ServiceError.INTERNAL_SERVER_ERROR], message: error.message};
        }
    }
}
