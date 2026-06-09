import BaseModel from '../baseModel';
import { GymStudio as GymStudioEntity } from '../../database/entity/GymStudio';
import Context from '../context';

export default class GymStudio extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(GymStudioEntity), context);
    }
}