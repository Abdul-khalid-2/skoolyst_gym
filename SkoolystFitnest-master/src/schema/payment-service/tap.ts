import {paymentProviders, paymentServiceErrors, TapChargeStatus} from './enum';
import {transformToSnakeCase} from '../../shared/lib/util';
import camalCaseKeys from 'camelcase-keys';
import {CustomerCardToken as CustomerCardTokenEntity} from '../../database/entity/CustomerCardToken';
import {
    CustomerCardTokenSimplified,
    TapAuthorize,
    TapChargeBody,
    TapCreateCustomer,
    TapCreateSavedCardToken,
    TapToken
} from './interfaces';
import axios from 'axios';
import {tapConfig} from '../../shared/config';
import {paymentSchemes} from '../payment-method/enum';
import {CustomerCardTokenStatuses} from '../customer-card-token/enum';
import {GatewayCallbackType, PaymentProvider} from "../root/enum";

function badResWithEnum(param: string, errorMessage?: string) {
    const errors: string[] = [param];
    throw {errors, error: errors[0], errorMessage};
}

export default class TapPayment {
    context: any;

    constructor(context: any) {
        this.context = context;
    }

    async getHeaders(gymId: string) {
        const gym = await this.context.gym.getById(gymId)
        return {headers: {Authorization: `Bearer ${gym.tapSecretKey}`}}
    }

    async pay(data: any) {
        try {
            const result = await this.processPayment(data);
            if (!result.status) {
                throw Error(result.message)
            }
            const charge = result.data
            return {
                id: charge.id,
                approved: charge.status === TapChargeStatus.CAPTURED,
                paymentUrl: charge.transaction.url
            }
        } catch (err: any) {
            console.log(err)
            throw Error(err.message)
        }
    }

    async processPayment(data: any): Promise<{ status: boolean, data?: any, message?: string }> {
        try {
            const {
                token,
                amount,
                currency,
                customerId,
                reference,
                successUrl,
                customerInitiated,
                gymId,
                orderId,
                agreementId,
                contractId
            } = data;
            if (!token) {
                badResWithEnum(paymentServiceErrors.INVALID_TOKEN, 'Token is invalid!');
            }
            if (!amount && amount !== 0) {
                badResWithEnum(paymentServiceErrors.INVALID_AMOUNT, 'Amount is invalid!');
            }
            if (!currency) {
                badResWithEnum(paymentServiceErrors.INVALID_CURRENCY, 'Currency is invalid!');
            }
            if (!customerId) {
                badResWithEnum(paymentServiceErrors.INVALID_CUSTOMER_ID, 'Customer is invalid!');
            }

            let checkoutCustomer = await this.context.checkoutCustomer.repository.findOne({
                where: {
                    customerId,
                    paymentProvider: PaymentProvider.TAP
                }
            });
            if (!checkoutCustomer?.customerToken) {
                badResWithEnum(paymentServiceErrors.INVALID_TOKEN, 'Customer token is missing for tap.');
            }

            const gym = await this.context.gym.getById(gymId)
            if (gym?.paymentProvider !== PaymentProvider.TAP) {
                return {status: false, message: 'Invalid payment gateway selection.'}
            }

            const {scTokenStatus, savedCardToken, message} = await this.createSavedCardToken({
                cardId: token,
                customerId: checkoutCustomer.customerToken
            }, gymId)
            if (!scTokenStatus) {
                return {status: scTokenStatus, message: message}
            }
            const chargeBody: TapChargeBody = {
                currency,
                amount: amount,
                metadata: {paymentId: reference, gymId},
                threeDSecure: true,
                customer_initiated: customerInitiated,
                customer: {id: checkoutCustomer.customerToken},
                merchant: {id: gym.tapMerchantId},
                source: {id: savedCardToken.id},
                post: {url: successUrl},
                redirect: {url: tapConfig.redirectUrl + '?ref_id=' + reference + '&type=' + GatewayCallbackType.PAYMENT},
            }

            /**
             * If customer initiated is false, it is a scheduled payment.
             * */
            if (agreementId && contractId) {
                chargeBody.payment_agreement = {
                    id: agreementId,
                    contract: {id: contractId}
                }
                chargeBody.customer_initiated = false
            }
            const charge = await this.tapCreateCharge(chargeBody, gymId)
            return {status: true, data: charge}
        } catch (e: any) {
            console.log(e);
            return {status: false, message: e.message};
        }
    }

    async createSavedCardToken(input: TapCreateSavedCardToken, gymId: string) {
        try {
            const result = await axios.post(tapConfig.apiUrl + '/tokens', {saved_card: transformToSnakeCase(input)}, await this.getHeaders(gymId))
            return {scTokenStatus: true, savedCardToken: result?.data, message: ''}
        } catch (e: any) {
            return {scTokenStatus: false, savedCardToken: null, message: e?.response?.data.errors?.[0]?.description}
        }
    }

    async tapCreateCharge(input: TapChargeBody, gymId: string) {
        try {
            const result = await axios.post(tapConfig.apiUrl + '/charges', input, await this.getHeaders(gymId))
            return result?.data
        } catch (e) {
            console.log(e)
            throw Error('Failed to create charge for Tap.')
        }
    }

    async tapChargeDetails(chargeId: string, gymId: string) {
        try {
            const result = await axios.get(tapConfig.apiUrl + '/charges/' + chargeId, await this.getHeaders(gymId))
            return result?.data
        } catch (e) {
            console.log(e)
            throw Error('Failed to retrieve charge details for Tap.')
        }
    }

    async tapCreateCustomer(input: TapCreateCustomer, gymId: string) {
        try {
            const result = await axios.post(tapConfig.apiUrl + '/customers', {
                ...transformToSnakeCase(input),
                phone: transformToSnakeCase(input.phone)
            }, await this.getHeaders(gymId))
            return result?.data
        } catch (e) {
            console.log(e)
            throw Error('Failed to create tap customer via tap service.')
        }
    }

    async retrieveTapToken(token: string, gymId: string): Promise<TapToken | boolean> {
        try {
            const result = await axios.get(tapConfig.apiUrl + '/tokens/' + token, await this.getHeaders(gymId))
            if (result?.data) {
                return {...camalCaseKeys(result.data), card: camalCaseKeys(result.data.card)}
            } else {
                return false
            }
        } catch (e) {
            console.log(e)
            throw Error('Failed to retrieve tap token.')
        }
    }

    async retrieveCharge(id: string, gymId: string): Promise<any> {
        try {
            const result = await axios.get(tapConfig.apiUrl + '/charges/' + id, await this.getHeaders(gymId))
            if (result?.data) {
                return result?.data
            } else {
                return false
            }
        } catch (e) {
            console.log(e)
            throw Error('Failed to retrieve tap token.')
        }
    }

    /**
     * A token needs to be authorized with a 3ds consent to be accepted as valid token
     * and used to create another token which can be used to store customer card.
     * */
    async tapAuthorize(authorize: TapAuthorize, gymId: string) {
        try {
            const input = {
                ...authorize,
                customer_initiated: true,
                save_card: true,
                threeDSecure: true,
            }
            const result = await axios.post(tapConfig.apiUrl + '/authorize', input, await this.getHeaders(gymId))
            return result?.data
        } catch (e:any) {
            console.log(e)
            throw Error(e)
        }
    }

    async saveCustomerCardToken(tapToken: TapToken, input: CustomerCardTokenSimplified) {
        const {customerId, customerToken, gymId, providerRaw, message, status, agreementId, contractId} = input
        const isDefault: boolean = status === CustomerCardTokenStatuses.ACTIVE ? await this.context.customerCardToken.shouldMarkDefault({
            gymId,
            customerId,
            source: input.source,
            paymentProvider: PaymentProvider.TAP
        }) : false
        /**
         * Save tap customer card token
         * */
        const customerCardToken = new CustomerCardTokenEntity()
        customerCardToken.type = tapToken.type
        customerCardToken.expiryMonth = tapToken.card.expMonth
        customerCardToken.expiryYear = tapToken.card.expYear
        customerCardToken.name = tapToken.card.name
        customerCardToken.scheme = paymentSchemes.SAVED_CARD
        customerCardToken.last4 = tapToken.card.lastFour
        customerCardToken.cardType = tapToken.card.brand
        customerCardToken.cardCategory = tapToken.card.category
        customerCardToken.customerId = customerId
        customerCardToken.customerToken = customerToken
        customerCardToken.sourceToken = tapToken.card.id
        customerCardToken.paymentProvider = paymentProviders.TAP
        customerCardToken.isDefault = isDefault
        customerCardToken.status = status
        customerCardToken.gymId = gymId
        customerCardToken.fingerprint = tapToken.card.fingerprint
        customerCardToken.source = input.source
        customerCardToken.message = message
        customerCardToken.agreementId = agreementId
        customerCardToken.contractId = contractId
        customerCardToken.providerRaw = providerRaw
        await customerCardToken.save()
        return {customerCardToken}
    }
}