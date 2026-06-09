import BaseModel from '../baseModel';
import Context from '../context';
import {SubscriptionPayment as SubscriptionPaymentEntity} from '../../database/entity/SubscriptionPayment';
import {createLoaders} from "../session-contract/loaders";
import {PagingInterface} from "../../interfaces";
import {UpdateSubscriptionPaymentInput} from "./interface";
import {SubscriptionPaymentError} from "./enum";
import {isEmpty} from "lodash";
import {PaymentStatus} from "../root/enum";

export default class SubscriptionPayment extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(SubscriptionPaymentEntity), context);
        this.loaders = createLoaders(this);
    }

    /**
     * List of subscription payments
     * */
    async index(paging:PagingInterface, params:any){
        const query = await this.repository.createQueryBuilder('sp')
        query.innerJoinAndSelect('sp.subscriptionPaymentPlan','spp')
        query.innerJoinAndSelect('sp.brand','b')
        if(params.paymentStatus){
            query.andWhere('sp.paymentStatus = :paymentStatus', {paymentStatus:params.paymentStatus})
        }
        if(params.brandId){
            query.andWhere('sp.brandId = :brandId', {brandId:params.brandId})
        }
        query.orderBy('sp.createdAt', 'DESC');
        return this.paginator(query, paging)
    }

    async validatePaymentStatus(input:UpdateSubscriptionPaymentInput){
        let errors:any = [], errorMessage = '', data:any = {}
        const { id } = input
        data.subscriptionPayment = await this.repository.findOne({
            relations: ['subscriptionPaymentPlan'],
            where: { id }
        })
        if(!data.subscriptionPayment){
            return this.formatErrors([SubscriptionPaymentError.NOT_FOUND],'Payment not found')
        }

        if(data.subscriptionPayment.paymentStatus === PaymentStatus.SUCCESS){
            return this.formatErrors([SubscriptionPaymentError.NOT_ALLOWED],'Already marked as paid')
        }

        return { data, errors, errorMessage }
    }

    /**
     * Approve/Decline subscription payments
     * */
    async updatePaymentStatus(input:UpdateSubscriptionPaymentInput) {
        const { paymentStatus } = input
        const { data, errors, errorMessage } = await this.validatePaymentStatus(input)
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }

        const { subscriptionPayment }:any = data
        subscriptionPayment.paymentStatus = paymentStatus
        const { brandId, subscriptionPaymentPlanId } = subscriptionPayment

        const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
            if(paymentStatus === PaymentStatus.SUCCESS){
                await this.context.subscription.assignSubscriptionPlan({ brandId, subscriptionPaymentPlanId, paymentStatus})
            }
            await transactionalEntityManager.save(subscriptionPayment)
        })
        if (transaction && transaction.error && transaction.error.length > 0) {
            return this.errorResponse(transaction.error)
        }

        return this.successResponse(subscriptionPayment)
    }

}
