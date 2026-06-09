import {Connection} from 'typeorm';
import BaseModel from '../baseModel';
import Context from '../context';
import {Subscription as SubscriptionEntity} from '../../database/entity/Subscription';
import {createLoaders} from "../session-contract/loaders";
import {AssignSubscriptionPlan, PurchaseSubscription} from "./interface";
import {TimeUtils} from "../../shared/lib/timeUtils";
import {SubscriptionError, SubscriptionStatus} from "./enum";
import {PaymentPlanInterval} from "../payment-plan/enum";
import {SubscriptionPlans} from "../subscription-plan/enum";
import {SubscriptionPaymentPlan} from "../../database/entity/SubscriptionPaymentPlan";
import {accessRulesByRoleHierarchy} from "../../shared/directives/DataRoleUtils";
import {paymentSchemes} from "../payment-method/enum";
import {OrderPaymentScheme} from "../membership/interfaces";
import {SubscriptionPayment} from "../../database/entity/SubscriptionPayment";
import {PaymentStatus} from "../root/enum";
import {isEmpty,capitalize} from "lodash";
import {sendEmail} from "../../shared/lib/util";
import {APP_LOGO, platformAdminConfig, WEBHOOK_TYPE} from "../../shared/config";
import moment from 'moment'

export default class Subscription extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(SubscriptionEntity), context);
        this.loaders = createLoaders(this);
    }

    async assignSubscriptionPlan(input:AssignSubscriptionPlan) {
        const { brandId, paymentStatus } = input
        let subscriptionPaymentPlanId = input.subscriptionPaymentPlanId
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId}))) {
            return this.formatErrors([SubscriptionError.NOT_ALLOWED],'Permission denied')
        }
        if(!subscriptionPaymentPlanId){
            const subscriptionPaymentPlan:SubscriptionPaymentPlan = await this.context.subscriptionPaymentPlan.repository.findOneBy({countryId: null})
            subscriptionPaymentPlanId = subscriptionPaymentPlan.id
        }
        const brandSubscription:SubscriptionEntity = await this.repository.findOne({
            relations: ['subscriptionPaymentPlan'],
            where: { brandId }
        })

        const subscriptionPaymentPlan:SubscriptionPaymentPlan = await this.context.subscriptionPaymentPlan.repository.findOne({
            relations: ['subscriptionPlan'],
            where: {
                id: subscriptionPaymentPlanId
            }
        })
        if(!subscriptionPaymentPlan){
            return this.formatErrors([SubscriptionError.INVALID_PLAN],'Payment or subscription plan not found.')
        }
        if(input.subscriptionPaymentPlanId && subscriptionPaymentPlan.subscriptionPlan.type === SubscriptionPlans.FREE_TRIAL){
            return this.formatErrors([SubscriptionError.INVALID_PLAN],'Your Free-Trial is over.')
        }
        const { subscriptionPlan } = subscriptionPaymentPlan

        const brand:any = await this.context.brand.repository.findOne({
            relations: ['country'],
            where: {id:brandId}
        })

        const subscription = brandSubscription ? await this.getById(brandSubscription.id) : new SubscriptionEntity()
        subscription.name = subscriptionPlan.name
        subscription.type = subscriptionPlan.type
        subscription.brandId = brandId
        subscription.subscriptionPaymentPlanId = subscriptionPaymentPlanId
        subscription.price = subscriptionPaymentPlan.price
        subscription.currencySymbol = brand.country.currency.symbol
        subscription.expiryDate = new Date(( brandSubscription?.status === SubscriptionStatus.ACTIVE ? brandSubscription.expiryDate : new Date()).getTime() + (TimeUtils.recursionTypeToMs(subscriptionPaymentPlan.billingCycle) * subscriptionPaymentPlan.duration))
        subscription.graceExpiryDate = new Date((subscription.expiryDate).getTime() + (TimeUtils.recursionTypeToMs(PaymentPlanInterval.DAY) * subscriptionPaymentPlan.gracePeriodDays))
        subscription.duration = subscriptionPaymentPlan.duration
        subscription.billingCycle = subscriptionPaymentPlan.billingCycle
        subscription.gymCount = subscriptionPaymentPlan.gymCount
        subscription.membershipCount = subscriptionPaymentPlan.membershipCount
        subscription.status = SubscriptionStatus.ACTIVE
        subscription.paymentStatus = paymentStatus
        const result = await subscription.save()
        return this.successResponse(result)
    }

    async subscriptionPaymentSchemes(brandId:any){
        const brand = await this.context.brand.repository.findOne({
            relations: ['country'],
            where: {id:brandId}
        })
        if(!brand){
            return { schemes: null }
        }
        if(brand.country.name.toLowerCase() === 'pakistan'){
            return { schemes: [paymentSchemes.ONLINE_TRANSFER] }
        } else {
            return { schemes: [paymentSchemes.CARD] }
        }
    }

    async purchaseValidate(input:PurchaseSubscription) {
        const data:any = {}, errors:any = [], errorMessage = ''
        const { brandId, paymentScheme, transactionId, subscriptionPaymentPlanId, paymentMethodId } = input
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId}))) {
            return this.formatErrors([SubscriptionError.NOT_ALLOWED],'Permission denied')
        }
        if(paymentScheme === OrderPaymentScheme.ONLINE_TRANSFER && !transactionId){
            return this.formatErrors([SubscriptionError.MISSING_PARAMS],'Transaction id is required')
        } else if (paymentScheme === OrderPaymentScheme.CARD && !paymentMethodId){
            return this.formatErrors([SubscriptionError.MISSING_PARAMS],'Payment method is required')
        }
        data.subscriptionPaymentPlan = await this.context.subscriptionPaymentPlan.repository.findOne({
            relations: ['subscriptionPlan'],
            where: {
                id: subscriptionPaymentPlanId
            }
        })
        if(!data.subscriptionPaymentPlan){
            return this.formatErrors([SubscriptionError.INVALID_PLAN],'Subscription payment plan not found.')
        }
        data.subscription = await this.context.subscription.repository.findOne({
            relations: ['brand','brand.country'],
            where: { brandId }
        })
        if(!data.subscription){
            return this.formatErrors([SubscriptionError.SUBSCRIPTION_NOT_FOUND],'Subscription not found.')
        }

        return {errors, data, errorMessage};
    }

    async purchaseSubscription(input:PurchaseSubscription) {
        const { brandId, paymentScheme, transactionId, subscriptionPaymentPlanId, paymentMethodId } = input
        let status = false
        try {
            const {data, errors, errorMessage} = await this.purchaseValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const { subscription, subscriptionPaymentPlan } = data

            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {

                const subscriptionPayment = new SubscriptionPayment()
                subscriptionPayment.brandId = brandId
                subscriptionPayment.paymentScheme = paymentScheme
                subscriptionPayment.subscriptionPaymentPlanId = subscriptionPaymentPlanId
                subscriptionPayment.amount = subscriptionPaymentPlan.price
                subscriptionPayment.currencySymbol = subscription.brand.country.currency.code
                subscriptionPayment.transactionId = transactionId
                subscriptionPayment.paymentStatus = PaymentStatus.PENDING
                subscription.paymentStatus = PaymentStatus.PENDING
                await Promise.all([
                    transactionalEntityManager.save(subscriptionPayment),
                    transactionalEntityManager.save(subscription)
                ])

                if(paymentScheme === OrderPaymentScheme.ONLINE_TRANSFER) {
                    await sendEmail({
                        to: platformAdminConfig.email,
                        subject: 'Payment received from '+subscription.brand.name,
                        template: 'subscription.payment',
                        logo: APP_LOGO,
                        data:{
                            brandName: subscription.brand.name,
                            amount: subscription.brand.country.currency.symbol+subscriptionPayment.amount,
                            subscriptionStatus: capitalize(subscription.status),
                            transactionId,
                            subscriptionPlan: subscriptionPaymentPlan.subscriptionPlan.name,
                            paymentPlan: subscriptionPaymentPlan.name,
                            expiryDate: moment(subscription.expiryDate).format('MMM DD, YYYY'),
                            graceExpiryDate: moment(subscription.graceExpiryDate).format('MMM DD, YYYY'),
                        }
                    })
                    status = true
                } else if(paymentScheme === OrderPaymentScheme.CARD) {
                    /**
                     * Step 1: Get stripe customer or create if not exist
                     * */
                    const stripeCustomer = await this.context.stripeCustomer.createCustomer(subscription.brand);

                    /**
                     * Step 2: Collect payment information, card is not charged yet.
                     * */
                    const paymentIntent = await this.context.stripeCustomer.createPaymentIntent({
                        amount: Number(subscriptionPayment.amount),
                        stripeCustomerId: stripeCustomer.id,
                        paymentMethodId: paymentMethodId as string,
                        metadata: { subscriptionPaymentId: subscriptionPayment.id , type:WEBHOOK_TYPE.SUBSCRIPTION  }
                    })
                    if(!paymentIntent || paymentIntent.status !== 'requires_confirmation'){
                        throw Error('Unable to create payment intent')
                    }

                    /**
                     * Step 3: Confirm payment intent
                     * */
                    const confirmation = await this.context.stripeCustomer.confirmPaymentIntent(paymentIntent.id)
                    if(!confirmation || confirmation.status !== 'succeeded'){
                        throw Error('Failed to charge payment')
                    }
                    status = true
                }
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                return this.formatErrors([SubscriptionError.PROCESSING_ERROR], errors[0]);
            }
        } catch (e:any) {
            return this.formatErrors([SubscriptionError.PROCESSING_ERROR], e.message);
        }
        return { status }
    }

    /**
     * A Cron method.
     * */
    async expireSubscriptions(){
        const query1 = `UPDATE subscriptions SET status = '${SubscriptionStatus.GRACE}', payment_status = '${PaymentStatus.PENDING_PAYMENT}' WHERE expiry_date <= NOW() AND status = '${SubscriptionStatus.ACTIVE}'`
        const query2 = `UPDATE subscriptions SET status = '${SubscriptionStatus.EXPIRED}' WHERE grace_expiry_date <= NOW() AND status = '${SubscriptionStatus.GRACE}'`
        return Promise.all([
            this.connection.manager.query(query1),
            this.connection.manager.query(query2),
        ])
    }

}
