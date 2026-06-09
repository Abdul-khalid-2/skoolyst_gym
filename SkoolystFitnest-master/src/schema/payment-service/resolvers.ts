import { paymentProviders } from './enum';

export default {
  // PaymentService: {},
  Query: {
    getCheckoutComConfig(root: any, args: any, context: any): any[] {
      return context.paymentService.paymentProviders[paymentProviders.CHECKOUT].getConfig();
    },
  },
  Mutation: {},
};
