import {assign} from 'lodash';
import {CustomerCardTokenSource} from '../../database/entity/root/enums';
import {accessRulesByRoleHierarchy} from '../../shared/directives/DataRoleUtils';
import Context from '../context';
import {paymentServiceErrors} from '../payment-service/enum';

export default {
    CustomerCardToken: {},
    Query: {
        getCustomerCardTokens(root: any, {gymId}: any, context: any): Promise<any> {
            return context.customerCardToken.getAllActiveByCustomer({
                customerId: context.commonUserId, gymId, source: CustomerCardTokenSource.MOBILE
            });
        },
        async getCustomerCardTokensFromAdmin(root: any, {customerId, gymId, source}: any, context: any): Promise<any> {
            if (!(await accessRulesByRoleHierarchy(context, {gymId: gymId}))) {
                return [];
            }
            return context.customerCardToken.getAllActiveByCustomer({
                customerId, gymId, source: CustomerCardTokenSource.ADMIN_PLATFORM
            });
        },
        customerCardToken(root: any, {id}: { id: string }, context: any): Promise<any> {
            return context.customerCardToken.getById(id);
        },
    },
    Mutation: {
        async customerCardTokenSave(
            root: any,
            {customerCardTokenInput}: { customerCardTokenInput: any },
            context: any
        ): Promise<any> {
            try {
                let customerId = context.commonUserId;
                if (!customerId) {
                    console.log('customer id not found');
                }

                // userId
                const inputWithCustomerId = assign(customerCardTokenInput, {
                    customerId,
                    source: CustomerCardTokenSource.MOBILE,
                });
                // console.log('inputWithCustomerId', inputWithCustomerId);
                const id = await context.paymentService.saveCardToken(inputWithCustomerId);
                const customerCardToken = await context.customerCardToken.getById(id);
                return {
                    customerCardToken,
                };
            } catch (error) {
                return error;
            }
        },
        async customerCardTokenFromAdminSave(
            root: any,
            {customerCardTokenInput}: { customerCardTokenInput: any },
            context: any
        ): Promise<any> {
            try {
                // userId
                let inputWithCustomerId = customerCardTokenInput;
                inputWithCustomerId = assign(customerCardTokenInput, {
                    source: CustomerCardTokenSource.ADMIN_PLATFORM,
                });

                if (
                    !(await accessRulesByRoleHierarchy(context, {
                        gymId: inputWithCustomerId.gymId,
                    }))
                ) {
                    const errors = [paymentServiceErrors.INVALID_PAYMENT_REFERENCE];
                    throw {errors, error: errors[0]};
                }

                const id = await context.paymentService.saveCardToken(inputWithCustomerId);
                const customerCardToken = await context.customerCardToken.getById(id);

                return {
                    customerCardToken,
                };
            } catch (error) {
                return error;
            }
        },
        async customerCardTokenSetDefault(
            root: any,
            {id, isDefault}: { id: string; isDefault: boolean },
            context: any
        ): Promise<any> {
            await context.customerCardToken.setDefault({
                id,
                customerId: context.commonUserId,
                isDefault,
                source: CustomerCardTokenSource.MOBILE
            });
            return context.customerCardToken.getById(id);
        },
        async customerCardTokenSetDefaultFromAdmin(
            root: any,
            {id, isDefault, customerId}: { id: string; isDefault: boolean; customerId: string },
            context: any
        ): Promise<any> {
            const token = await context.customerCardToken.getById(id);
            if (token) {
                if (
                    !(await accessRulesByRoleHierarchy(context, {
                        gymId: token.gymId,
                    }))
                ) {
                    return null;
                }
                await context.customerCardToken.setDefault({
                    id,
                    customerId,
                    isDefault,
                    source: CustomerCardTokenSource.ADMIN_PLATFORM
                });
                return context.customerCardToken.getById(id);
            }
            return null;
        },

        async customerCardTokenDelete(root: any, {sourceToken}: { sourceToken: string }, context: any): Promise<any> {
            const token = await context.customerCardToken.repository.findOneBy({
                sourceToken,
                customerId: context.commonUserId
            })
            if (token) {
                const {gymId, paymentProvider} = token
                await context.customerCardToken.softDelete(sourceToken, context.commonUserId, CustomerCardTokenSource.MOBILE);
                await context.customerCardToken.setDefaultLastCreatedCardToken({
                    customerId: context.commonUserId, gymId, paymentProvider, source: CustomerCardTokenSource.MOBILE
                });
                return true;
            }
            return false;
        },
        async customerCardTokenDeleteFromAdmin(
            root: any,
            {sourceToken, customerId}: { sourceToken: string; customerId: string },
            context: any
        ): Promise<any> {
            const token = await context.customerCardToken.repository.findOneBy({sourceToken});
            if (token) {
                const {gymId, paymentProvider} = token
                if (
                    !(await accessRulesByRoleHierarchy(context, {
                        gymId: token.gymId,
                    }))
                ) {
                    return false;
                }
                if (token.isDefault) {
                    return false;
                }
                await context.customerCardToken.softDelete(sourceToken, customerId, CustomerCardTokenSource.ADMIN_PLATFORM);
                await context.customerCardToken.setDefaultLastCreatedCardToken({
                    customerId, gymId, paymentProvider, source: CustomerCardTokenSource.ADMIN_PLATFORM
                });
                return true;
            }
            return false;
        },
        tapSaveCustomerCardToken(root: any, {gymId, token}: any, context: any) {
            return context.customerCardToken.tapSaveCustomerCardToken({
                gymId,
                token,
                customerId: context.commonUserId
            }, CustomerCardTokenSource.MOBILE);
        },
        tapSaveCustomerCardTokenFromAdmin(root: any, {customerCardTokenInput}: any, context: any) {
            return context.customerCardToken.tapSaveCustomerCardToken(customerCardTokenInput, CustomerCardTokenSource.ADMIN_PLATFORM);
        }
    },
};
