// models
import BaseModel from '../baseModel';
// orm entities
import {BrandAdmin as BrandAdminEntity} from '../../database/entity/BrandAdmin';

import {BrandAdminError} from './enum';

import {map, uniqBy, isEmpty} from 'lodash';

import {createLoaders} from './loaders';
import {addQueryBuilderFilters, addQueryBuilderFiltersForBrands} from '../../shared/directives/DataRoleUtils';

export default class BrandAdmin extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(BrandAdminEntity), context);
        this.loaders = createLoaders(this);
    }

    getAdminsByBrandId(brandId: string) {
        if (!brandId) return null;
        return this.loaders.getAdminsByBrandId.load(brandId);
    }

    getBrandsByAdminId(adminId: string) {
        if (!adminId) return null;
        return this.loaders.getBrandsByAdminId.load(adminId);
    }

    resolveParamsToFilters(query: any, params: { searchText: string; brandId: string; adminId: string }) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            // query.andWhere('(name ILIKE :searchText OR description ILIKE :searchText)');
        }
        if (params.brandId) {
            query.andWhere('brand_id = :brandId');
        }
        if (params.adminId) {
            query.andWhere('admin_id = :adminId');
        }
        query.setParameters(params);
        return query;
    }

    getByBrandAndAdminId(brandId: string, adminId: string) {
        if (!brandId || !adminId) return null;
        return this.repository.findOne({
            where: {
                brandId,
                adminId,
            },
        });
    }

    isAdminExist(adminId: string) {
        if (!adminId) return null;
        return this.repository.findOne({
            where: {
                adminId,
            },
        });
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder();

        const filteredQuery = await addQueryBuilderFiltersForBrands(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;
        query = this.resolveParamsToFilters(query, params);

        query = this.sort(query, [{field: 'createdAt', order: 'DESC'}]);

        return this.paginator(query, paging);
    }

    async saveValidate(input: any) {
        const errors = [];
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (input.id) {
            if (!data.existingEntity) {
                errors.push(BrandAdminError.INVALID_ID);
            }
        }

        const checkId = await this.getByBrandAndAdminId(input.brandId, input.adminId);
        if (checkId && checkId.id !== input.id) {
            errors.push(BrandAdminError.DUPLICATE_ADMIN);
        }

        return {errors, data};
    }

    async save(input: any) {
        try {
            const {data, errors} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const brandAdmin: BrandAdminEntity = data.existingEntity || new BrandAdminEntity()
            brandAdmin.brandId = input.brandId;
            brandAdmin.adminId = input.adminId;
            await this.connection.manager.save(brandAdmin);
            return {brandAdmin, errors};
        } catch (error: any) {
            console.log(error);
            return {errors: [error.message]};
        }
    }

    async saveTableValidate(brandId: string, input: any) {
        const errors = [];
        const data = {
            brand: await this.context.brand.getById(brandId),
        };

        if (isEmpty(data.brand)) {
            errors.push(BrandAdminError.INVALID_BRAND);
        }

        const uniqueInput = uniqBy(input, (v: any) => [brandId, v.adminId].join());

        if (input.length !== uniqueInput.length) {
            errors.push(BrandAdminError.DUPLICATE_ADMIN);
        }

        return {errors, data};
    }

    async saveTable(brandId: string, input: any) {
        try {
            const {data, errors} = await this.saveTableValidate(brandId, input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const brandsAdmins = map(input, (node) => {
                return {
                    brandId,
                    adminId: node.adminId,
                    createdById: this.context.adminId,
                    lastUpdatedById: this.context.adminId,
                };
            });

            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                // first delete all rows
                await transactionalEntityManager
                    .createQueryBuilder()
                    .delete()
                    .from(BrandAdminEntity)
                    .where('brand_id = :brandId', {brandId})
                    .execute();

                // start adding new ones from the table
                if (!isEmpty(brandsAdmins)) {
                    await transactionalEntityManager
                        .createQueryBuilder()
                        .insert()
                        .into(BrandAdminEntity)
                        .values(brandsAdmins)
                        .execute();
                }
            });
            // console.log('transaction', transaction);
            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: errors[0]};
            }

            return {updated: true, errors};
        } catch (error: any) {
            console.log(error);
            return {errors: [error.message]};
        }
    }
}
