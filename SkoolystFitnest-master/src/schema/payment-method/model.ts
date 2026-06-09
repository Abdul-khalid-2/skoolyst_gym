// Models
import BaseModel from '../baseModel';
// Orm entities
import { PaymentMethod as PaymentMethodEntity } from '../../database/entity/PaymentMethod';

import { createLoaders } from './loaders';

export default class PaymentMethod extends BaseModel {
  repository: any;
  connection: any;
  loaders: any;

  constructor(connection: any, context: any) {
    super(connection, connection.getRepository(PaymentMethodEntity), context);
    this.loaders = createLoaders(this);
  }

  getByOrderReferenceId(orderType: string, orderReferenceId: string): Promise<any> {
    return this.repository.findOne({ where: { orderType, orderReferenceId } });
  }
}
