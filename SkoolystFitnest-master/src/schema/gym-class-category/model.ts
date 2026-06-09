import BaseModel from '../baseModel';
import {GymClassCategory as CategoryEntity} from '../../database/entity/GymClassCategory';
import {createLoaders} from './loaders';

export default class GymClassCategory extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(CategoryEntity), context);
        this.loaders = createLoaders(this);
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder();
        query = this.sort(query, [{field: 'name', order: 'ASC'}]);
        return this.paginator(query, paging);
    }
}
