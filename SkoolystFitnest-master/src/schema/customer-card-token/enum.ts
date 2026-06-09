import {PaymentProvider} from "../root/enum";
import {CustomerCardTokenSource} from "../../database/entity/root/enums";

export const customerCardTokenStatuses = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export enum CustomerCardTokenStatuses {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DECLINED = 'DECLINED',
}

export interface CustomerCardTokenFilter {
  customerId: string,
  source: CustomerCardTokenSource,
  gymId: string
}

export interface CustomerCardTokenSetDefault {
  id: string,
  customerId: string,
  isDefault: boolean,
  source: CustomerCardTokenSource
}

export interface SetDefaultLastCreatedCardToken {
  customerId: string,
  source: CustomerCardTokenSource,
  gymId:string,
  paymentProvider:PaymentProvider
}

export interface ShouldMarkDefault {
  customerId: string,
  source: CustomerCardTokenSource,
  gymId:string,
  paymentProvider:PaymentProvider
}