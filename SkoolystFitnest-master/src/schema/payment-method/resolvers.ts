import { CustomerCardTokenSource } from '../../database/entity/root/enums';
import { accessRulesByRoleHierarchy } from '../../shared/directives/DataRoleUtils';

export default {
  PaymentMethod: {},
  Query: {
    getPaymentMethods(root: any, { countryCode }: any, context: any): any[] {
      return context.paymentService.getPaymentMethods(
        countryCode,
        context.commonUserId,
        CustomerCardTokenSource.MOBILE
      );
    },
    async getPaymentMethodsFromAdmin(root: any, { countryCode, customerId, gymId }: any, context: any): Promise<any> {
      if (
        !(await accessRulesByRoleHierarchy(context, {
          gymId: gymId,
        }))
      ) {
        return [];
      }

      return await context.paymentService.getPaymentMethods(
        countryCode,
        customerId,
        CustomerCardTokenSource.ADMIN_PLATFORM,
        gymId
      );
    },
  },
  Mutation: {},
};
