// Models
import BaseModel from '../baseModel';

// Orm entities
import {OrderPrivateCoach as OrderPrivateCoachEntity} from '../../database/entity/OrderPrivateCoach';
import {createLoaders} from './loaders';
import {orderConfig} from '../../shared/config';
import {OrderType, PaymentStatus, PrivateCoachStatus} from "../root/enum";

export default class OrderPrivateCoach extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderPrivateCoachEntity), context);
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: { searchText?: string; status?: string; paymentStatus?: string; countryId?: string }
    ) {
        params = params || {};

        if (params.searchText) {
            params.searchText = `%${params.searchText}%`;
            // query.andWhere('');
        }
        if (params.status) {
            query.andWhere('status = :status');
        }
        if (params.paymentStatus) {
            query.andWhere('payment_status = :paymentStatus');
        }
        if (params.countryId) {
            query.andWhere('country_id = :countryId');
        }

        query.setParameters(params);
        return query;
    }

    async getAll(paging: object, params: { searchText?: string; status?: string }) {
        let query = this.repository.createQueryBuilder();

        query = this.resolveParamsToFilters(query, params);

        query = this.sort(query, [{field: 'createdAt', order: 'DESC'}]);

        return this.paginator(query, paging);
    }

    async saveValidate(input: any) {
        // const errors = [];
        // const data = {};
        // return { errors, data };
    }

    async resolvePaymentCallback(psResponse: any): Promise<any> {
        const {referenceOrderId, paymentStatus, rawResponse} = psResponse;
        const order = await this.getById(referenceOrderId);
        if (!order) {
            console.log(`order private coach ${referenceOrderId} not found`);
            return {
                redirect: orderConfig.errorUrl,
                trackid: '',
            };
        }

        const [currentPaymentStatus] = await this.context.paymentStatus.getAllByOrderPrivateCoachId(order.id);
        const paymentRawResponse = JSON.stringify(rawResponse);

        const transaction = await this.connection.manager.transaction(
            async (transactionalEntityManager: any): Promise<any> => {
                let savePaymentStatus = true;
                const paymentMethod = await this.context.paymentMethod.getByOrderReferenceId(OrderType.PRIVATE_COACH, order.id);
                order.paymentStatus = paymentStatus;

                if (paymentStatus === PaymentStatus.SUCCESS) {
                    order.status = PrivateCoachStatus.ACTIVE;
                    if (paymentStatus === currentPaymentStatus.status) {
                        savePaymentStatus = false;
                        console.log(`${PaymentStatus.SUCCESS} already processed for order private coach ${order.id}`);
                    }
                }

                await transactionalEntityManager.save(order);

                if (savePaymentStatus) {
                    await this.context.buyAPrivateCoach.savePaymentStatus(
                        transactionalEntityManager,
                        order,
                        paymentMethod,
                        paymentRawResponse
                    );
                }
            }
        );

        if (transaction && transaction.error && transaction.error.length > 0) {
            console.log(transaction.error);
            return {
                redirect: orderConfig.errorUrl,
                trackid: order.id,
            };
        }

        return {
            redirect: paymentStatus === PaymentStatus.SUCCESS ? orderConfig.receiptUrl : orderConfig.errorUrl,
            trackid: order.id,
        };
    }
}
