// models
import BaseModel from '../baseModel';
// orm entities
import {GymAdmin as GymAdminEntity} from '../../database/entity/GymAdmin';

import {GymAdminError} from './enum';

import {map, uniqBy, isEmpty} from 'lodash';

import {createLoaders} from './loaders';
import {addQueryBuilderFilters} from '../../shared/directives/DataRoleUtils';

export default class GymAdmin extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(GymAdminEntity), context);
        this.loaders = createLoaders(this);
    }

    getAdminsByGymId(gymId: string) {
        if (!gymId) return null;
        return this.loaders.getAdminsByGymId.load(gymId);
    }

    getGymsByAdminId(adminId: string) {
        if (!adminId) return null;
        return this.loaders.getGymsByAdminId.load(adminId);
    }

    isAdminExist(adminId: string) {
        if (!adminId) return null;
        return this.repository.findOne({
            where: {
                adminId,
            },
        });
    }

    resolveParamsToFilters(query: any, params: { searchText: string; gymId: string; adminId: string }) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            // query.andWhere('(name ILIKE :searchText OR description ILIKE :searchText)');
        }
        if (params.gymId) {
            query.andWhere('gym_id = :gymId');
        }
        if (params.adminId) {
            query.andWhere('admin_id = :adminId');
        }

        console.log('params : ', params);
        query.setParameters(params);
        return query;
    }

    getByGymAndAdminId(gymId: string, adminId: string) {
        if (!gymId || !adminId) return null;
        return this.repository.findOne({
            where: {
                gymId,
                adminId,
            },
        });
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder();

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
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
                errors.push(GymAdminError.INVALID_ID);
            }
        }

        const checkId = await this.getByGymAndAdminId(input.gymId, input.adminId);
        if (checkId && checkId.id !== input.id) {
            errors.push(GymAdminError.DUPLICATE_ADMIN);
        }

        return {errors, data};
    }

    async save(input: any) {
        try {
            const {data, errors} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const gymAdmin:GymAdminEntity = data.existingEntity || new GymAdminEntity()
            gymAdmin.gymId = input.gymId;
            gymAdmin.adminId = input.adminId;
            await this.connection.manager.save(gymAdmin);
            return {gymAdmin, errors};
        } catch (error: any) {
            console.log(error);
            return {errors: [error.message]};
        }
    }

    async saveTableValidate(gymId: string, input: any) {
        const errors = [];
        const data = {
            gym: await this.context.gym.getById(gymId),
        };

        if (isEmpty(data.gym)) {
            errors.push(GymAdminError.INVALID_GYM);
        }

        const uniqueInput = uniqBy(input, (v: any) => [gymId, v.adminId].join());

        if (input.length !== uniqueInput.length) {
            errors.push(GymAdminError.DUPLICATE_ADMIN);
        }

        return {errors, data};
    }

    async saveTable(gymId: string, input: any) {
        try {
            const {data, errors} = await this.saveTableValidate(gymId, input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors);
            }

            const gymsAdmins = map(input, (node) => {
                return {
                    gymId,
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
                    .from(GymAdminEntity)
                    .where('gym_id = :gymId', {gymId})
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
