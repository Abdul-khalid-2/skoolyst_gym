import BaseModel from '../baseModel';
import Context from '../context';
import {ExpenseCategory as ExpenseCategoryEntity} from '../../database/entity/ExpenseCategory';
import {Connection} from "typeorm";

export default class ExpenseCategory extends BaseModel {

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(ExpenseCategoryEntity), context);
    }

    async index() {
        let query = this.repository.createQueryBuilder();
        query = this.sort(query, [{ field: 'name', order: 'ASC' }]);
        return { list: await query.getMany() };
    }

}
