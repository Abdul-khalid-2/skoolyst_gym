import BaseModel from '../baseModel';
import {PosCategory as PosCategoryEntity} from '../../database/entity/PosCategory';
import {PosCategoryError, PosStatus} from './enum';
import {createLoaders} from './loaders';
import {isEmpty} from 'lodash';
import {Raw} from 'typeorm';
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from '../../shared/directives/DataRoleUtils';

export default class PosCategory extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PosCategoryEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText: string;
            status: string;
            brandId: string;
        }
    ) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('pb.name ILIKE :searchText');
        }
        if (params.status) {
            query.andWhere('pb.status = :status');
        }
        if (params.brandId) {
            query.andWhere('pb.brandId = :brandId');
        }

        query.setParameters(params);
        return query;
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder('pb');

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'brand_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query = this.resolveParamsToFilters(query, params);

        query.andWhere(`pb.status in ('${PosStatus.ACTIVE.toString()}', '${PosStatus.INACTIVE.toString()}')`);

        query.orderBy('pb.createdAt', 'DESC');

        return this.paginator(query, paging);
    }

    getByNameAndBrandId(name: string, brandId: string) {
        return this.repository.findOne({
            where: {
                name: Raw((alias) => `LOWER(${alias}) = '${name.toLowerCase()}'`),
                status: Raw((alias) => `${alias} != '${PosStatus.DELETED.toString()}'`),
            },

            brandId,
        });
    }

    async saveValidate(input: any) {
        const errors = [];
        let message = '';
        const data = {
            existingEntity: await this.getById(input.id),
        };

        if (
            !(await accessRulesByRoleHierarchy(this.context, {
                brandId: input.brandId,
            }))
        ) {
            errors.push(PosCategoryError.NOT_ALLOWED);
            message = 'Can not create/update';
        }

        if (input.id) {
            if (!data.existingEntity) {
                errors.push(PosCategoryError.INVALID_ID);
            }
        }

        const checkId = await this.getByNameAndBrandId(input.name, input.brandId);

        if (checkId && checkId.id !== input.id) {
            errors.push(PosCategoryError.DUPLICATE_NAME);
            message = 'Category name with this name already exists';
        }

        // todo: check if all products of this category are deleleted: if status is DELETED

        return {errors, data, message};
    }

    async save(input: any) {
        let errorMessage = null;
        try {
            const {data, errors, message} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            const {existingEntity} = data;
            const {name, description, brandId, image, status} = input;
            let model;
            // save brand class

            if (!existingEntity) {
                // creating new one
                model = new PosCategoryEntity();
                model.createdById = this.context.adminId;
            } else {
                // updating
                model = existingEntity;
            }

            model.name = name;
            model.description = description;
            model.status = status;
            model.image = image;
            model.brandId = brandId;

            model.lastUpdatedById = this.context.adminId;
            await this.connection.manager.save(model);

            return {posCategory: model, errors};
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
                brandId: data.existingEntity.brandId,
            }))
        ) {
            errors.push(PosCategoryError.NOT_ALLOWED);
            message = 'Can not create/update';
        }
        if (!data.existingEntity) {
            errors.push(PosCategoryError.INVALID_ID);
        } else {
            if (data.existingEntity.status === PosStatus.DELETED) {
                errors.push(PosCategoryError.ALREADY_DELETED);
                message = 'Category is already deleted.';
            }
        }

        // todo: check if all products of this category are deleleted

        return {errors, data, message};
    }

    async delete({id}: any) {
        let errorMessage = '';
        try {
            const {data, errors, message} = await this.deleteValidate({id});
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, message);
            }
            let products = await this.context.posProduct.getByCategoryId(id);
            if (products.length > 0) {
                errors.push(PosCategoryError.NOT_ALLOWED);
                errorMessage = 'Category is associated with products, it cannot be deleted.';
                return this.formatErrors(errors, errorMessage);
            }
            const {existingEntity} = data;
            let model = existingEntity;

            model.status = PosStatus.DELETED;

            model.lastUpdatedById = this.context.adminId;
            model.updated_at = Date.now();
            await this.connection.manager.save(model);

            return {posCategory: model, errors};
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }
}
