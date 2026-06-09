import BaseModel from '../baseModel';
import {PosOrder as PosOrderEntity} from '../../database/entity/PosOrder';
import {createLoaders} from './loaders';
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from '../../shared/directives/DataRoleUtils';
import moment from 'moment';
import {PosOrderItem} from '../../database/entity/PosOrderItem';

export default class PosOrder extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PosOrderEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            searchText?: string;
            status?: string;
            paymentStatus?: string;
            countryId?: string;
            customerId?: string;
            gymId?: string;
            createdById?: string;
            walkingCustomer?: boolean;
            dateRange?: any;
        }
    ) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
        }
        if (params.status) {
            query.andWhere('po.status = :status');
        }
        if (params.paymentStatus) {
            query.andWhere('po.payment_status = :paymentStatus');
        }
        if (params.gymId) {
            query.andWhere('po.gymId = :gymId');
        }
        if (params.customerId) {
            query.andWhere('po.customerId = :customerId');
        }
        if (params.walkingCustomer === true || params.walkingCustomer === false) {
            query.andWhere('po.walkingCustomer = :walkingCustomer');
        }
        if (params.createdById) {
            query.andWhere('po.createdById = :createdById');
        }
        if (params.countryId) {
            query.andWhere('po.countryId = :countryId');
        }

        if (params.dateRange && params.dateRange.startDate && params.dateRange.endDate) {
            query.andWhere(`po.createdAt > '${moment(params.dateRange.startDate).format('YYYY-MM-DD')}'`);
            query.andWhere(`po.createdAt < '${moment(params.dateRange.endDate).format('YYYY-MM-DD')}'`);
        }

        query.setParameters(params);
        return query;
    }

    getByIds(ids: string[]) {
        if (!ids || (ids && ids.length === 0)) {
            return [];
        }
        return this.repository.createQueryBuilder('pos_orders')
            .innerJoinAndSelect('pos_orders.items', 'pos_order_items')
            .innerJoinAndSelect('pos_order_items.posProduct', 'pos_products')
            .whereInIds(ids)
            .getMany();
    }

    getByIdsAndSalesBy(ids: string[], salesBy: string[] = []) {
        if ((!ids && !salesBy) || (ids && ids.length === 0 && salesBy.length == 0)) {
            return [];
        }
        return this.repository.createQueryBuilder('pos_orders')
            .innerJoinAndSelect('pos_orders.items', 'pos_order_items')
            .innerJoinAndSelect('pos_order_items.posProduct', 'pos_products')
            .whereInIds(ids)
            .andWhere('pos_orders.createdById = :salesBy', {salesBy})
            .getMany();
    }

    async getAll(paging: object, params: { searchText?: string; status?: string }) {
        let query = this.repository.createQueryBuilder('po')
            .innerJoinAndSelect('po.gym','g')
            .innerJoinAndSelect('po.createdBy','cb')
            .innerJoinAndSelect('po.customer','c')

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        query = this.resolveParamsToFilters(query, params);
        query.orderBy('po.createdAt', 'DESC');

        return this.paginator(query, paging);
    }

    async getByIdCustom(id: string, params: any) {
        const posOrder = await this.repository.findOne({
            where: {id},
            relations: {
                gym: true,
                customer: true,
                createdBy: true,
                items: {
                    posProduct: true,
                },
            },
        });
        if(!posOrder){
            return null
        }
        if (
            !(await accessRulesByRoleHierarchy(this.context, {
                gymId: posOrder.gymId,
            }))
        ) {
            return null;
        }
        return posOrder;
    }

    async transferFromOneCustomerToOther(fromCustomerId: string, toCustomerId: string) {
        await this.connection
            .createQueryBuilder()
            .update(PosOrderEntity)
            .set({customerId: toCustomerId})
            .where('customer_id = :customerId', {customerId: fromCustomerId})
            .execute();
        await this.connection
            .createQueryBuilder()
            .update(PosOrderItem)
            .set({customerId: toCustomerId})
            .where('customer_id = :customerId', {customerId: fromCustomerId})
            .execute();
    }
}
