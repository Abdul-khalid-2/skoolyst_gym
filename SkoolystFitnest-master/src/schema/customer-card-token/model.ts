import BaseModel from '../baseModel';
import { CustomerCardToken as CustomerCardTokenEntity } from '../../database/entity/CustomerCardToken';
import { customerCardTokenStatuses } from './enum';
import { createLoaders } from './loaders';
import {CustomerCardTokenSource, Status} from '../../database/entity/root/enums';
import { paymentProviders } from '../payment-service/enum';
import {
  TapAuthorize,
  TapAuthorizeStatus,
  TapCreateCustomer,
  TapToken,
  TapTokenStatus
} from '../payment-service/interfaces';
import { CheckoutCustomer } from '../../database/entity/CheckoutCustomer';
import { tapConfig } from '../../shared/config';
import { v4 as uuidv4 } from 'uuid';
import { CustomerCardTokenFilter, CustomerCardTokenSetDefault, SetDefaultLastCreatedCardToken, ShouldMarkDefault } from './enum';
import { GatewayCallbackType, PaymentProvider } from "../root/enum";

export default class CustomerCardToken extends BaseModel {
  repository: any;
  connection: any;
  loaders: any;
  constructor(connection: any, context: any) {
    super(connection, connection.getRepository(CustomerCardTokenEntity), context);
    this.loaders = createLoaders(this);
  }

  async getAllActiveByCustomer(input:CustomerCardTokenFilter):Promise<CustomerCardTokenEntity[]> {
    const { gymId, source, customerId } = input
    const gym = await this.context.gym.getById(gymId)
    if (!gym?.paymentProvider) {
      throw Error('Payment gateway for this gym is not configured');
    }
    return this.repository.find({
      where: {
        //source, // temporarily remove ADMIN_PLATFORM/MOBILE filter
        customerId, gymId,
        status: customerCardTokenStatuses.ACTIVE,
        paymentProvider: gym.paymentProvider
      }
    });
  }

  getAllByCustomerAndProvider(
    customerId: string,
    paymentProvider: string,
    source: CustomerCardTokenSource,
    gymId?: string | null
  ): Promise<CustomerCardTokenEntity[]> | null {
    if (!customerId || !paymentProvider) {
      return null;
    }
    if (gymId) {
      const where: {
        customerId: string;
        paymentProvider: string;
        status: string;
        source: CustomerCardTokenSource;
        gymId: string;
      } = {
        customerId,
        paymentProvider,
        status: customerCardTokenStatuses.ACTIVE,
        source,
        gymId,
      };
      return this.repository.find({ where });
    }
    const where: {
      customerId: string;
      paymentProvider: string;
      status: string;
      source: CustomerCardTokenSource;
    } = {
      customerId,
      paymentProvider,
      status: customerCardTokenStatuses.ACTIVE,
      source,
    };
    return this.repository.find({ where });
  }

  async setDefault(input:CustomerCardTokenSetDefault): Promise<any> {
    const { id, source, isDefault, customerId } = input
    const customerCardToken = await this.context.customerCardToken.repository.findOne({
      relations: ['gym'],
      where: { id }
    })
    const { gym } = customerCardToken

    /**
     * Set all default to false to mark the one defined token to true.
     * */
    if (isDefault) {
      await this.connection
        .createQueryBuilder()
        .update(CustomerCardTokenEntity)
        .set({ isDefault: false })
        .where('customer_id = :customerId AND source = :source AND payment_provider = :paymentProvider AND gym_id = :gymId', { customerId, source, paymentProvider: gym.paymentProvider, gymId: gym.id })
        .execute();
    }

    return this.connection
      .createQueryBuilder()
      .update(CustomerCardTokenEntity)
      .set({ isDefault })
      .where('id = :id', { id })
      .execute();
  }

  async softDelete(sourceToken: string, customerId: string, source: CustomerCardTokenSource): Promise<any> {
    if (customerId) {
      return this.connection
        .createQueryBuilder()
        .update(CustomerCardTokenEntity)
        .where('source_token = :sourceToken and customer_id = :customerId and source = :source', { sourceToken, customerId, source })
        .set({ status: customerCardTokenStatuses.INACTIVE })
        .execute();
    }
  }

  async shouldMarkDefault (input:ShouldMarkDefault):Promise<boolean>{
    const { gymId, customerId, paymentProvider } = input
    const count = await this.context.customerCardToken.repository.count({
      where: { gymId, customerId, paymentProvider, status: Status.ACTIVE }
    })
    return count === 0
  }

  async setDefaultLastCreatedCardToken(input:SetDefaultLastCreatedCardToken): Promise<boolean> {
    const { customerId, source, gymId, paymentProvider } = input

    if (customerId) {
      const existingCardIsDefaultTrueTokenCount = await this.context.customerCardToken.repository.count({
        where: { customerId, isDefault: true, status: customerCardTokenStatuses.ACTIVE, source },
      });

      if (existingCardIsDefaultTrueTokenCount === 0) {
        const existingCardToken = await this.context.customerCardToken.repository.findOne({
          where: { customerId, source, gymId, paymentProvider, status: customerCardTokenStatuses.ACTIVE },
          order: { createdAt: 'DESC' },
        });

        if (existingCardToken) {
          await this.setDefault({ id:existingCardToken.id, customerId, isDefault: true, source });
        }
      }

      return true;
    }
    return false;
  }

  async tapSaveCustomerCardToken(customerCardTokenInput:any,source: CustomerCardTokenSource){
    let { token, customerId, gymId }:any = customerCardTokenInput, customerToken:string
    try {

      /**
       * Retrieve token details.
       * */
      const tapToken:TapToken = await this.context.paymentService.paymentProviders[paymentProviders.TAP].retrieveTapToken(token,gymId)
      if(!tapToken){
        return this.formatErrors(['PROCESSING_ERROR'],'Failed to retrieve tap token.')
      } else if(tapToken.status === TapTokenStatus.EXPIRED) {
        return this.formatErrors(['PROCESSING_ERROR'],'Tap token expired.')
      } else {
        const customerCardToken = await this.repository.findOneBy({ fingerprint: tapToken.card.fingerprint, customerId })
        if(customerCardToken){
          if(customerCardToken.gymId === gymId){
            if(customerCardToken.status === Status.ACTIVE){
              return this.formatErrors(['PROCESSING_ERROR'],'Card already exists.')
            } else {
              /**
               * If card exists for customer in provided gym, reactive card instead of re-creating.
               * */
              customerCardToken.status = Status.ACTIVE
              customerCardToken.isDefault = await this.shouldMarkDefault({ gymId, customerId, source, paymentProvider:PaymentProvider.TAP })
              await customerCardToken.save()
              return { customerCardToken }
            }
          } else {
            /**
             * If card does'nt exists for customer in provided gym, replicate record for provided gym.
             * */
            const ccToken = new CustomerCardTokenEntity()
            ccToken.name = customerCardToken.name
            ccToken.customerToken = customerCardToken.customerToken
            ccToken.sourceToken = customerCardToken.sourceToken
            ccToken.expiryMonth = customerCardToken.expiryMonth
            ccToken.expiryYear = customerCardToken.expiryYear
            ccToken.last4 = customerCardToken.last4
            ccToken.paymentProvider =customerCardToken.paymentProvider
            ccToken.scheme =customerCardToken.scheme
            ccToken.fingerprint =customerCardToken.fingerprint
            ccToken.isDefault = await this.shouldMarkDefault({ gymId, customerId, source, paymentProvider:PaymentProvider.TAP })
            ccToken.cardType =customerCardToken.cardType
            ccToken.cardCategory = customerCardToken.cardCategory
            ccToken.type = customerCardToken.type
            ccToken.source = source
            ccToken.gymId = gymId
            ccToken.customerId = customerId
            await ccToken.save()
            return { customerCardToken:ccToken }
          }
        }
      }

      /**
       * Check if customer token already exists, if it exists, use that token.
       * */
      const checkoutCustomer = await this.context.checkoutCustomer.repository.findOne({ where: { customerId, paymentProvider: PaymentProvider.TAP } })
      customerToken = checkoutCustomer?.customerToken

      /**
       * If customer token does not exist, fetch lead details and generate tap customer.
       * */
      if(!customerToken){
        /**
         * Format data for tap customer creation
         * */
        const customer = await this.context.customer.getById(customerId)
        const input:TapCreateCustomer = {
          firstName: customer.firstName,
          middleName: customer.middleName,
          lastName: customer.lastName,
          email: customer.email,
          phone: { countryCode: customer.phoneCode, number: customer.phoneNumber }
        }
        /**
         * Create and save tap customer.
         * */
        const tapCustomer = await this.context.paymentService.paymentProviders[paymentProviders.TAP].tapCreateCustomer(input,gymId)
        if(tapCustomer){
          customerToken = tapCustomer.id
          const checkoutCustomer:CheckoutCustomer = new CheckoutCustomer()
          checkoutCustomer.customerId = customerId
          checkoutCustomer.customerToken = customerToken
          checkoutCustomer.paymentProvider = PaymentProvider.TAP
          await checkoutCustomer.save()
        }else{
          return this.formatErrors(['PROCESSING_ERROR'],'Failed to create tap customer.')
        }
      }

      /**
       * Authorize the token
       * */
      const gym = await this.context.gym.repository.findOneBy({ id:gymId })
      const currencyCode = gym.address[0].country.currency.code
      const input:TapAuthorize = {
        amount: 1,
        currency: currencyCode,
        metadata: { gymId, customerId, source },
        customer: { id: customerToken  },
        source: { id: token },
        post: { url: tapConfig.callbackBaseUrl+'/authorize-callback' },
        redirect: { url: tapConfig.redirectUrl+'?ref_id='+tapToken.card.id+'&type='+GatewayCallbackType.SAVED_CARD },
      }
      const authorize = await this.context.paymentService.paymentProviders[paymentProviders.TAP].tapAuthorize(input,gymId)
      if(authorize){
        if(authorize.status === TapAuthorizeStatus.INITIATED){
          return { paymentUrl: authorize.transaction.url }
        }
        /**
        * As soon as the card is authorized on tap server, it POST data to callbacks url.
        * Therefore, we'll just return the expected customer card token details below.
        * */
        else if(authorize.status === TapAuthorizeStatus.AUTHORIZED){
          const customerCardToken = {
            id: uuidv4(),
            sourceToken: tapToken.card.id,
            expiryMonth: tapToken.card.expMonth,
            expiryYear: tapToken.card.expYear,
            last4: tapToken.card.lastFour,
            paymentProvider:paymentProviders.TAP,
            isDefault: await this.shouldMarkDefault({ gymId, customerId, source, paymentProvider:PaymentProvider.TAP }),
            status: Status.ACTIVE,
            cardType:tapToken.card.brand,
            cardCategory: tapToken.card.category,
            type: tapToken.type,
            source, gymId
          }
          return { customerCardToken }
        }
      }else{
        return this.formatErrors(['PROCESSING_ERROR'],'Failed to authorize token.')
      }
    }catch (e:any) {
      return this.formatErrors(['PROCESSING_ERROR'],e.message)
    }
  }
}
