import { disableAuthAccess } from '../config';
import { getDirective, MapperKind, mapSchema } from '@graphql-tools/utils';
import { GraphQLSchema } from 'graphql';
import { DirectiveNames } from './loadSchema';
import {ForbiddenError} from 'apollo-server-express';
import {first} from 'lodash';
import {Roles} from "../../database/entity/root/enums";
import {SubscriptionStatus} from "../../schema/subscription/enum";
import {Role} from "../../database/entity/Role";
import {PERMISSIONS} from "../permissions";

export function registerDirective(schema: GraphQLSchema) {
    try{
        return mapSchema(schema, {
            [MapperKind.OBJECT_FIELD]: (field) => {
                const directive = getDirective(schema, field, DirectiveNames.PermissionsDirective)?.[0];
                if (directive) {
                    const { resolve } = field;
                    if (!resolve) {
                        return field;
                    }
                    let { permissions = [] } = directive ? directive : {};
                    field.resolve = async function (source, args, context, info) {
                        if (disableAuthAccess) {
                            return resolve(source, args, context, info);
                        }

                        const role = first(context.auth.roles) as Role
                        permissions = permissions.filter((el: string) => el).map((el: string) => el.toLowerCase().trim());
                        if(role.name !== Roles.SUPER_ADMIN){
                            const brand = await context.brand.repository.findOne({
                                relations: ['subscription','subscription.subscriptionPaymentPlan'],
                                where: { id: first(context.auth.brands) }
                            })
                            if(!brand?.subscription){
                                return false
                            }else if(brand.subscription.status === SubscriptionStatus.EXPIRED) {
                                if(role.name === Roles.BRAND_ADMIN && (permissions.includes(PERMISSIONS.SUBSCRIPTION.PURCHASE.NAME) || permissions.includes(PERMISSIONS.BRAND.VIEW.NAME))){
                                    return resolve(source, args, context, info);
                                }
                                const error = new ForbiddenError('Subscription expired');
                                error.extensions = {
                                    ...error.extensions,
                                    code: 'SUBSCRIPTION_EXPIRED',
                                }
                                throw error;
                            }else {
                                const userPermissions = await context.admin.userPermissions(role,brand)
                                for (const permission of permissions) {
                                    if(!userPermissions.includes(permission)){
                                        throw new ForbiddenError('Unable to perform this action. Please ask support to give you permissions');
                                    }
                                }
                            }
                        }
                        const checkPerm = await context.rolePermission.checkPermissions(role, permissions)
                        if (!checkPerm) {
                            throw new ForbiddenError('Unable to perform this action. Please ask support to give you permissions');
                        }
                        return resolve(source, args, context, info);
                    };
                }
                return field;
            },
        });
    }catch (e) {
        console.log(e)
        throw e;
    }

}