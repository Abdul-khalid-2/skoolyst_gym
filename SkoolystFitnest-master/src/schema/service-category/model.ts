import BaseModel from '../baseModel';
import {ServiceCategory as ServiceCategoryEntity} from '../../database/entity/ServiceCategory';
import {createLoaders} from './loaders';
import {Status} from "../../database/entity/root/enums";

export default class ServiceCategory extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(ServiceCategoryEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: { searchText: string, status: string}
    ) {
        params = params || {};
        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(name ILIKE :searchText OR description ILIKE :searchText)');
        }
        if (params.status) {
            query.andWhere('status = :status');
        }else {
            query.andWhere('status = :status', {status: Status.ACTIVE});
        }

        query.setParameters(params);
        return query;
    }

    async getAll(params: any) {
        let query = this.repository.createQueryBuilder();
        query = this.resolveParamsToFilters(query, params);
        query = this.sort(query, [{field: 'name', order: 'ASC'}]);
        return { list: await query.getMany() }
    }
}
