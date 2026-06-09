import { CustomerCardTokenSource } from '../../database/entity/root/enums';
import { CustomerCardTokenStatuses } from '../customer-card-token/enum';

export interface IRefundData {
    amount: number;
    currency: string;
    reference: string;
    payId: string;
}
/**
* Tap Payment Enums
* */
interface TapChargeBodyMetadata {
  gymId: string
  paymentId: string
}

interface TapChargeBodyEntityId {
  id:string
}

interface TapChargeBodyPostUrl {
  url:string
}

export interface TapChargeBody {
  currency: string;
  amount: number;
  metadata: TapChargeBodyMetadata
  threeDSecure:boolean
  customer_initiated:boolean
  customer: TapChargeBodyEntityId
  merchant: TapChargeBodyEntityId
  source: TapChargeBodyEntityId
  post: TapChargeBodyPostUrl
  redirect: TapChargeBodyPostUrl
  payment_agreement?: TapPaymentAgreementObject
}

interface TapPaymentAgreementObject {
  id: string,
  contract: TapChargeBodyEntityId
}

export interface TapCreateSavedCardToken {
  cardId: string
  customerId: string
}

interface TapCustomerPhone {
  number:string
  countryCode:string
}

export interface TapCreateCustomer {
  firstName: string
  middleName?: string
  lastName?: string
  email?: string
  phone?: TapCustomerPhone
  currency?:string
}

export interface TapAuthorize {
  amount: number;
  currency: string;
  metadata: any
  customer: TapChargeBodyEntityId
  source: TapChargeBodyEntityId
  post: TapChargeBodyPostUrl
  redirect: TapChargeBodyPostUrl
}

export enum TapAuthorizeStatus {
  INITIATED = 'INITIATED',
  AUTHORIZED = 'AUTHORIZED',
  DECLINED = 'DECLINED',
}

export enum TapTokenStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
}

export interface TapToken {
  id:string
  type:string
  card: TapTokenCard
  status: TapTokenStatus
}

interface TapTokenCard {
  id:string
  name: string
  brand:string
  category:string
  expMonth: number
  expYear: number
  lastFour:string
  fingerprint?:string
}

export interface CustomerCardTokenSimplified {
  customerId:string
  customerToken: string
  gymId:string
  source:CustomerCardTokenSource,
  message?: string
  providerRaw: string
  status: CustomerCardTokenStatuses
  agreementId?: string
  contractId?: string
}

/**--------End of Tap enums----------- */