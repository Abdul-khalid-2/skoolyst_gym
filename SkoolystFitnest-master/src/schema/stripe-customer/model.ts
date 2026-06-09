import BaseModel from '../baseModel';
import { StripeCustomer as StripeCustomerEntity } from '../../database/entity/StripeCustomer';
import {Brand} from "../../database/entity/Brand";
import {CreatePaymentIntentInterface} from "./interface";
import {basePath} from "../../shared/config";

export default class StripeCustomer extends BaseModel {

    repository: any;
    connection: any;
    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(StripeCustomerEntity), context);
    }

    /**
     * Create customer or create if not exist
     * */
    async createCustomer(brand:Brand){
        let stripeCustomer = await this.context.stripeCustomer.repository.findOneBy({brandId:brand.id})
        let customerId = stripeCustomer?.customerId
        if(!customerId){
            stripeCustomer = await this.context.stripe.customers.create({
                name: brand.name,
                email: brand.email,
                phone: brand.phoneCode+brand.phoneNumber
            })
            customerId = stripeCustomer.id
            if(stripeCustomer){
                const _sc = new StripeCustomerEntity()
                _sc.name = brand.name
                _sc.brandId = brand.id
                _sc.customerId = customerId
                await _sc.save()
            }
        }
        return customerId
    }

    async createPaymentIntent(input:CreatePaymentIntentInterface){
        const { amount, paymentMethodId, stripeCustomerId, metadata } = input
        return this.context.stripe.paymentIntents.create({
            amount: amount*100,
            currency: 'usd',
            confirm: false,
            payment_method: paymentMethodId,
            customer: stripeCustomerId,
            automatic_payment_methods: { 'enabled': true },
            metadata
        })
    }

    async confirmPaymentIntent(paymentIntentId:string) {
        return this.context.stripe.paymentIntents.confirm( paymentIntentId, {
            return_url: basePath+'/api/webhook/subscription-callback'
            //return_url: 'https://6bcd-2400-adc1-1d5-ac00-708d-6a8-5afb-8ac3.ngrok-free.app'+'/api/webhook/callback'
        })
    }
}
