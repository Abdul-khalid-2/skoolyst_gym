// models
import BaseModel from '../baseModel';
// orm entities
import {PosProduct as PosProductEntity} from '../../database/entity/PosProduct';
import {PosProductError} from './enum';
import {createLoaders} from './loaders';
import {isEmpty} from 'lodash';
import {In, Raw} from 'typeorm';
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from '../../shared/directives/DataRoleUtils';
import {PosStatus} from "../pos-category/enum";

export default class PosProduct extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PosProductEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            id?: string;
            searchText?: string;
            status?: string;
            gymId?: string;
            posCategoryId?: string;
        }
    ) {
        params = params || {};
        if (params.id) {
            query.andWhere('pb.id = :id');
        }
        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('pb.name ILIKE :searchText');
        }
        if (params.status) {
            query.andWhere('pb.status = :status');
        }
        if (params.gymId) {
            query.andWhere('pb.gymId = :gymId');
        }
        if (params.posCategoryId) {
            query.andWhere('pb.posCategoryId = :posCategoryId');
        }

        query.setParameters(params);
        return query;
    }

    getByIds(ids: any[]) {
        ids = ids || [];
        return this.repository.find({
            where: {id: In(ids)},
        });
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder('pb');

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query.innerJoinAndSelect('pb.posCategory', 'posCategory');

        query = this.resolveParamsToFilters(query, params);

        query.andWhere(`pb.status in ('${PosStatus.ACTIVE.toString()}', '${PosStatus.INACTIVE.toString()}')`);

        const sortBy:any = params && params.sortBy ? params.sortBy : {orderBy: 'createdAt', ascOrDesc: 'DESC'};
        query.orderBy(`pb.${sortBy.orderBy}`, sortBy.ascOrDesc);

        return this.paginator(query, paging);
    }

    async getByCustomId(id: any, params: any) {
        let query = this.repository.createQueryBuilder('pb');

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query.innerJoinAndSelect('pb.posCategory', 'posCategory');
        params.id = id;
        query = this.resolveParamsToFilters(query, params);
        const res = await query.getMany();
        if (res && res.length > 0) {
            return res[0];
        }
        return null;
    }

    async getByCategoryId(id: any) {
        return await this.repository.find({
            where: {
                posCategoryId: id
            }
        });
    }

    getByNameAndGymId(name: string, gymId: string) {
        return this.repository.findOne({
            where: {
                name: Raw((alias) => `LOWER(${alias}) = '${name.toLowerCase()}'`),
                status: Raw((alias) => `${alias} != '${PosStatus.DELETED.toString()}'`),
            },
            gymId,
        });
    }

    getBySkuAndGymId(sku: string, gymId: string) {
        return this.repository.findOne({
            where: {sku: Raw((alias) => `LOWER(${alias}) = '${sku.toLowerCase()}'`)},
            gymId,
        });
    }

    async saveValidate(input: any) {
        const errors = [];
        let message = '';
        const data: any = {
            existingEntity: await this.getById(input.id),
            posCategory: await this.context.posCategory.getById(input.posCategoryId),
        };

        if (input.id) {
            if (!data.existingEntity) {
                errors.push(PosProductError.INVALID_ID);
            }
        }

        if (!data.posCategory) {
            errors.push(PosProductError.INVALID_CATEGORY);
        }else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.posCategory.gymId,
                }))
            ) {
                errors.push(PosProductError.NOT_ALLOWED);
                message = "You're not allowed to perform this action";
            } else {
                input.gymId = data.posCategory.gymId;
                const checkId = await this.getByNameAndGymId(input.name, input.gymId);

                if (checkId && checkId.id !== input.id) {
                    errors.push(PosProductError.DUPLICATE_NAME);
                    message = 'Product name with this name already exists';
                }

                const checkIdSku = await this.getBySkuAndGymId(input.sku, input.gymId);

                if (checkIdSku && checkIdSku.id !== input.id) {
                    errors.push(PosProductError.DUPLICATE_SKU);
                    message = 'Product sku code already exists';
                }

                try {
                    data.gym = await this.context.gym.repository.findOne({
                        relations: ['brand'],
                        where: { id: input.gymId }
                    })
                } catch (error) {
                    errors.push(PosProductError.INTERNAL_ERROR);
                    message = 'Vendor Service is down. Please contact support!';
                }
            }
        }

        // todo: check if all products of this category are deleleted: if status is DELETED

        return {errors, data, message};
    }

    async save(input: any) {
        try {
            const {data, errors, message} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity, gym} = data;
            const {name, description, images, status, posCategoryId, vatAdjusted, price, sku} = input;
            let model;
            if (!existingEntity) {
                model = new PosProductEntity();
                model.createdById = this.context.adminId;
            } else {
                model = existingEntity;
            }

            model.name = name;
            model.description = description;
            model.status = status;
            model.images = images;
            model.gymId = gym.id;
            model.posCategoryId = posCategoryId;
            model.vatAdjusted = vatAdjusted;
            model.price = price;
            model.sku = sku;
            model.lastUpdatedById = this.context.adminId;
            await this.connection.manager.save(model);

            return {posProduct: model, errors};
        } catch (error: any) {
            console.log(error);
            return {errors: [error.message]};
        }
    }

    async deleteValidate(input: any) {
        const errors = [];
        let message = '';
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (
            !(await accessRulesByRoleHierarchy(this.context, {
                gymId: data.existingEntity.gymId,
            }))
        ) {
            errors.push(PosProductError.NOT_ALLOWED);
            message = "You're not allowed to perform this action";
        }
        if (!data.existingEntity) {
            errors.push(PosProductError.INVALID_ID);
        } else {
            if (data.existingEntity.status === PosStatus.DELETED) {
                errors.push(PosProductError.ALREADY_DELETED);
                message = 'Product is already deleted.';
            }
        }

        // todo: check if all products of this category are deleleted

        return {errors, data, message};
    }

    async delete({id}: any) {
        let errorMessage = null;
        try {
            const {data, errors, message} = await this.deleteValidate({id});
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity} = data;
            let model = existingEntity;

            model.status = PosStatus.DELETED;

            model.lastUpdatedById = this.context.adminId;
            await this.connection.manager.save(model);

            return {posProduct: model, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }

    async updateProductInventoryValidate(input: any) {
        const errors = [];
        let message = '';
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (!data.existingEntity) {
            errors.push(PosProductError.INVALID_ID);
        } else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: data.existingEntity.gymId,
                }))
            ) {
                errors.push(PosProductError.NOT_ALLOWED);
                message = "You're not allowed to perform this action";
            }
            if (data.existingEntity.status !== PosStatus.ACTIVE) {
                errors.push(PosProductError.NOT_ACTIVE);
                message = 'Product is not active anymore.';
            }
            if (input.quantity < 0) {
                errors.push(PosProductError.INVALID_QUANTITY);
                message = 'Quantity is too small.';
            }
            if (input.quantity > 100000) {
                errors.push(PosProductError.INVALID_QUANTITY);
                message = 'Quantity is too big.';
            }
        }
        return {errors, data, message};
    }

    async updateProductInventory(input: any) {
        let errorMessage = null;
        try {
            const {data, errors, message} = await this.updateProductInventoryValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity} = data;
            let model = existingEntity;

            model.quantity = input.quantity;

            model.lastUpdatedById = this.context.adminId;
            await this.connection.manager.save(model);

            return {posProduct: model, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }
}
