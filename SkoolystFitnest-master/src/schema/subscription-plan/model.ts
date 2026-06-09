import {Connection} from 'typeorm';
import BaseModel from '../baseModel';
import Context from '../context';
import {SubscriptionPlan as SubscriptionPlanEntity} from '../../database/entity/SubscriptionPlan';
import {createLoaders} from "../session-contract/loaders";
import {accessRulesByRoleHierarchy} from "../../shared/directives/DataRoleUtils";
import {SubscriptionError} from "../subscription/enum";
import {Brand} from "../../database/entity/Brand";

export default class SubscriptionPlan extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(SubscriptionPlanEntity), context);
        this.loaders = createLoaders(this);
    }

    async index(input:any){
        const { brandId } = input
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId}))) {
            return this.formatErrors([SubscriptionError.NOT_ALLOWED],'Permission denied')
        }
        const brand:Brand = await this.context.brand.repository.findOne({
            relations: ['country'],
            where: { id:brandId }
        })

        const countryId = 'c2a2c8c1-e4bd-4afd-885a-1da60dff470e'
        const operator = brand.country.id === countryId ? '=' : '!='
        const list = await this.repository.createQueryBuilder('s')
            .leftJoinAndSelect('s.subscriptionPaymentPlans', 'pp')
            .innerJoinAndSelect('pp.country', 'c')
            .where(`pp.countryId ${operator} :countryId OR pp.countryId IS NULL`, {
                countryId
            })
            .getMany();
        return { list };
    }

}
