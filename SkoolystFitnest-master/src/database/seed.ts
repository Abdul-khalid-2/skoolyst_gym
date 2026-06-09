import 'reflect-metadata';
import connection from './connection';
import { Admin } from './entity/Admin';
import { AdminRole } from './entity/AdminRole';
import { SubscriptionPlan } from './entity/SubscriptionPlan';
import { Brand } from './entity/Brand';
import { BrandAdmin } from './entity/BrandAdmin';
import { Gym } from './entity/Gym';
import { GymAdmin } from './entity/GymAdmin';
import { GymStudio } from './entity/GymStudio';
import { GymOperatingHour } from './entity/GymOperatingHour';
import { Role } from './entity/Role';
import { Permission } from './entity/Permission';
import { RolePermission } from './entity/RolePermission';
import { Lead } from './entity/Lead';
import { Customer } from './entity/Customer';
import { Instructor } from './entity/Instructor';
import { Service } from './entity/Service';
import { SessionContract } from './entity/SessionContract';
import { MembershipPlanGroup } from './entity/MembershipPlanGroup';
import { MembershipPlan } from "./entity/MembershipPlan";
import { PaymentPlan } from './entity/PaymentPlan';
import { ServicePack } from './entity/ServicePack';
import { Discount } from './entity/Discount';
import {FreezeType} from "./entity/FreezeType";
import {GymClassCategory} from "./entity/GymClassCategory";
import {GymClass} from "./entity/GymClass";
import {GymClassScheduleGroup} from "./entity/GymClassScheduleGroup";
import {GymClassWeeklySchedule} from "./entity/GymClassWeeklySchedule";
import {GymClassMembershipPrices} from "./entity/GymClassMembershipPrices";
import {PosCategory} from "./entity/PosCategory";
import {PosProduct} from "./entity/PosProduct";
import {ServiceCategory} from "./entity/ServiceCategory";
import {SubscriptionPaymentPlan} from "./entity/SubscriptionPaymentPlan";
import {Subscription} from "./entity/Subscription";
import {SubscriptionPlanPermission} from "./entity/SubscriptionPlanPermission";
import {ExpenseCategory} from "./entity/ExpenseCategory";
import {Country} from "./entity/Country";
import {State} from "./entity/State";
import {City} from "./entity/City";

const defaultAdminId = 'ef7fa172-5139-4abd-8012-5245c4cd949e';
const defaultBrandAdminId1 = 'c9e2e85e-a4f4-4bd5-be7b-e4cc10fb7bad';
const defaultBrandAdminId2 = 'c9e2e85e-a4f4-4bd5-be7b-e4cc10fb7bae';
const defaultGymAdminId1 = 'c9e2e85e-a4f4-4bd5-be7b-e4cc10fb7baf';
const defaultGymAdminId2 = 'c9e2e85e-a4f4-4bd5-be7b-e4cc10fb7bba';

const defaultCountryId = 'c2a2c8c1-e4bd-4afd-885a-1da60dff470e';
const defaultStateId = 'd2ff23f4-a67e-45f2-8c71-57b8f3e6cd72';
const defaultCityId = '84276455-afb9-4c18-b19c-baa424f5dccd';

const defaultUSCountryId = "bb21956a-b9e1-4d02-aa00-a22f19c8ff79";

const defaultGymStudioId1 = '73d72a2d-0da3-502f-8ee9-a7a429211d10';

const defaultBrandId1 = 'd148f007-a398-44d2-a7da-5fb44d07a695';
const defaultBrandId2 = 'c93915d8-c37c-49f4-aca0-aa8a728afe69';
const defaultGymId1 = '11ab66c5-ffe1-4825-822b-16c4147b5172';
const defaultGymId2 = '83407c95-0d7a-4ca2-ab90-dc2358fabe13';
const defaultGymId3 = '83407c95-0d7a-4ca2-ab90-dc2358fabe14';
const defaultGymId4 = '83407c95-0d7a-4ca2-ab90-dc2358fabe15';

const defaultLeadId1 = '8d387c1e-9c06-48e7-8c90-98e98ae9eec6';
const defaultLeadId2 = '771f2e56-7e81-4a61-b219-44ca8542d50b';
const defaultLeadId3 = '3a926681-bdb5-49e7-a6ef-eebcfa7252cd';
const defaultCustomerId1 = '1b0464b4-291d-43ba-a245-3cbb7c6863ac';
const defaultCustomerId2 = 'af37667c-2e8a-4301-b19b-58c13ecf5e18';
const defaultCustomerId3 = 'a42e2f50-9453-4434-95b8-c60591eaecf6';

const defaultServiceId1 = 'ab29ddaa-962d-420c-a74b-95cdfce94fa2';
const defaultServiceId2 = 'e898d7da-d0a3-4270-8c7e-3139d7f0bfc5';
const defaultAdminInstructorId1 = '03a79bae-7cbe-4782-8255-82703ba6d02f';
const defaultAdminInstructorId2 = '220556a5-fc37-4081-9f2f-6487fdab379d';
const defaultInstructorId1 = '03a79bae-7cbe-4782-8255-82703ba6d02f';
const defaultInstructorId2 = '220556a5-fc37-4081-9f2f-6487fdab379d';
const defaultSessionContractId1 = '1ff27a34-cd37-4fa0-b8b9-14973d373232';
const defaultSessionContractId2 = '5422f42a-e2ac-426e-8cb5-b60bf903a85a';
const defaultMembershipPlanGroupId1 = '260f8d43-fb15-4091-a7f9-f73537de5cc8';
const defaultMembershipPlanGroupId2 = '260f8d43-fb15-4091-a7f9-f73537de5cc9';
const defaultMembershipPlanId1 = '0db50efe-66b3-48ee-b4b6-9a54014aee1c';
const defaultMembershipPlanId2 = '0db50efe-66b3-48ee-b4b6-9a54014aee1d';
const defaultPaymentPlanId1 = 'f0a56505-a6a6-46ff-8b59-0c1198b6a3ba';
const defaultPaymentPlanId2 = 'f0a56505-a6a6-46ff-8b59-0c1198b6a3bb';
const defaultDiscountId1 = '94bdff6b-ec59-4f15-866a-ce4a52667ce9';
const defaultAppId1 = 'd148f007-a398-44d2-a7da-5fb44d07a695';
const defaultFreezeTypeId1 = '244bcbfd-6deb-4945-8ffd-ce13af1fab26';
const defaultGymClassCategoryId1 = '33abe637-8bcc-5b7c-baeb-ace9013dc21b';
const defaultGymClassCategoryId2 = '33abe637-8bcc-5b7c-baeb-ace9013dc21c';
const defaultGymClassId1 = '534f78db-09c8-4ef6-90f5-fecd2db1f948';
const defaultGymClassScheduleGroupId1 = '534f78db-09c8-4ef6-90f5-fecd2db1f948';
const defaultGymClassWeeklyScheduleId1 = '745f646f-feb1-4dec-90eb-c0e45e4b4306';
const defaultGymClassWeeklyScheduleId2 = '745f646f-feb1-4dec-90eb-c0e45e4b4307';
const defaultGymClassMembershipPriceId1 = 'a53b4468-6a2a-4700-8a75-4d97072aa535';
const defaultServiceCategoryId = '42269aa0-5c96-41e4-97fd-202568778f65';
const defaultPosCategoryId1 = '71e49ad5-69ab-4a95-83c9-725014ad06b8';
const defaultPosProductId1 = '3d140b07-2963-49d3-a64f-4b7dbb6b6969';
const defaultSubscriptionPlanFreeTrial = 'ab29ddaa-962d-420c-a74b-95cdfce94fa3';
const defaultSubscriptionPlanStarter = 'ab29ddaa-962d-420c-a74b-95cdfce94fa4';
const defaultSubscriptionPlanGrowth = 'ab29ddaa-962d-420c-a74b-95cdfce94fa5';
const defaultSubscriptionPlanPro = 'ab29ddaa-962d-420c-a74b-95cdfce94fa6';
const defaultSubscriptionPaymentPlanProMonthlyId = '8d93d0d9-e292-4f63-93c9-ca06be8ad9f1';
const defaultSubscriptionPaymentPlanFreeTrialId = 'bdc78102-1544-4435-8ab3-8ac2726560a1';

const expenseCategoryRentLease = 'ab29ddaa-962d-420c-a74b-95cdfce94fa6'
const expenseCategoryUtilities = 'ab29ddaa-962d-420c-a74b-95cdfce94fa7'
const expenseCategoryEquipment = 'ab29ddaa-962d-420c-a74b-95cdfce94fa8'
const expenseCategoryStaffing = 'ab29ddaa-962d-420c-a74b-95cdfce94fa9'
const expenseCategoryMarketing = 'ab29ddaa-962d-420c-a74b-95cdfce94faa'
const expenseCategoryAdministrative = 'ab29ddaa-962d-420c-a74b-95cdfce94fab'
const expenseCategoryFoods = 'ab29ddaa-962d-420c-a74b-95cdfce94fac'

import { admins } from './objects/admins';
import { adminRoles } from './objects/admin_roles';
import { brands } from './objects/brands';
import { brandsAdmins } from './objects/brand_admins';
import { gyms } from './objects/gyms';
import { gymsAdmins } from './objects/gym_admins';
import { gymStudios } from './objects/gym_studios';
import { gymOperatingHours } from './objects/gym_operating_hour';
import { roles } from './objects/roles';
import { permissions } from './objects/permissions';
import { rolePermissions } from './objects/role_permissions';
import { leads } from './objects/leads';
import { customers } from './objects/customers';
import { instructors } from './objects/instructors';
import { services } from './objects/services';
import { sessionContracts } from "./objects/session_contracts";
import { membershipPlanGroups } from "./objects/membership_plan_groups";
import { membershipPlans } from "./objects/membership_plans";
import { paymentPlans } from "./objects/payment_plan";
import { servicePacks } from "./objects/service_packs";
import { discounts } from "./objects/discounts";
import { freezeTypes } from "./objects/freeze_types";
import { gymClassCategories } from "./objects/gym_class_categories";
import { gymClass } from "./objects/gym_class";
import { gymClassScheduleGroup } from "./objects/gym_class_schedule_group";
import { gymClassWeeklySchedule } from "./objects/gym_class_weekly_schedule";
import { gymClassMembershipPrice } from "./objects/gym_class_membership_price";
import { posCategories } from "./objects/pos_categories";
import { posProducts } from "./objects/pos_products";
import { serviceCategories } from "./objects/service_categories";
import { subscriptionPlans } from "./objects/subscription_plan";
import { subscriptionPaymentPlans } from "./objects/subscription_payment_plan";
import { subscriptions } from "./objects/subscription";
import { subscriptionPlanPermission } from "./objects/subscription_plan_permission";
import { expenseCategories } from "./objects/expense_categories";
import { countries } from "./objects/countries";
import { states } from "./objects/states";
import { cities } from "./objects/cities";
import {hash} from "bcrypt";

export const startSeeding = async () => {
    try {
        await connection.initialize();
        const passwordHash = await hash('qwerty', 10);

        console.log('Adding Roles');
        const _roles = roles();
        await connection.createQueryBuilder().insert().into(Role).values(Object.values(_roles)).execute();

        console.log('Adding Permissions');
        await connection.manager.createQueryBuilder().insert().into(Permission).values(permissions).execute();

        console.log('Adding Admins');
        const _admins = await admins({passwordHash,defaultAdminId,defaultAdminInstructorId1,defaultAdminInstructorId2,defaultBrandAdminId1,defaultBrandAdminId2,defaultGymAdminId1,defaultGymAdminId2,defaultInstructorId1,defaultInstructorId2});
        await connection.createQueryBuilder().insert().into(Admin).values(_admins).execute();

        console.log('Adding Roles Permissions');
        const _rolesPermissions = rolePermissions();
        await connection.createQueryBuilder().insert().into(RolePermission).values(_rolesPermissions).execute();

        console.log('Adding Admin Roles');
        const _adminRoles = adminRoles({defaultAdminId, roles:_roles, defaultBrandAdminId1,defaultBrandAdminId2,defaultGymAdminId1,defaultGymAdminId2,defaultAdminInstructorId1, defaultAdminInstructorId2});
        await connection.createQueryBuilder().insert().into(AdminRole).values(_adminRoles).execute();

        console.log('Adding Subscription Plans');
        const _subscriptionPlans = subscriptionPlans({defaultSubscriptionPlanFreeTrial, defaultSubscriptionPlanStarter, defaultSubscriptionPlanGrowth, defaultSubscriptionPlanPro});
        await connection.createQueryBuilder().insert().into(SubscriptionPlan).values(_subscriptionPlans).execute();

        console.log('Adding Countries');
        const _countries = (countries(defaultCountryId, defaultUSCountryId) as any[]).map((c: any) => ({
            ...c,
            timezones: c.timezones ? JSON.stringify(c.timezones) : null,
            translations: c.translations ? JSON.stringify(c.translations) : null,
            supported: true,
        }));
        await connection.createQueryBuilder().insert().into(Country).values(_countries).execute();

        console.log('Adding States');
        const _states = (states({defaultCountryId, defaultStateId, defaultUSCountryId}) as any[]).map((s: any) => ({
            ...s,
            type: s.type || 'state',
            flag: s.flag ?? 1,
        }));
        await connection.createQueryBuilder().insert().into(State).values(_states).execute();

        console.log('Adding Cities');
        const validStateIds = new Set(_states.map((s: any) => s.id));
        const _cities = (cities({defaultCountryId, defaultStateId, defaultCityId, defaultUSCountryId}) as any[])
            .filter((c: any) => validStateIds.has(c.stateId));
        await connection.createQueryBuilder().insert().into(City).values(_cities).execute();

        console.log('Adding Subscription Payment Plans');
        const _subscriptionPaymentPlans = subscriptionPaymentPlans({defaultSubscriptionPlanFreeTrial, defaultSubscriptionPlanStarter, defaultSubscriptionPlanGrowth, defaultSubscriptionPlanPro, defaultSubscriptionPaymentPlanProMonthlyId,defaultCountryId, defaultUSCountryId,defaultSubscriptionPaymentPlanFreeTrialId});
        await connection.createQueryBuilder().insert().into(SubscriptionPaymentPlan).values(_subscriptionPaymentPlans).execute();

        console.log('Adding Subscription Plan Permissions');
        const _subscriptionPlanPermission = subscriptionPlanPermission({defaultSubscriptionPlanFreeTrial, defaultSubscriptionPlanStarter, defaultSubscriptionPlanGrowth, defaultSubscriptionPlanPro});
        await connection.createQueryBuilder().insert().into(SubscriptionPlanPermission).values(_subscriptionPlanPermission).execute();

        console.log('Adding brands');
        const _brands = brands({defaultBrandId1, defaultBrandId2, defaultAdminId, defaultCountryId, defaultAppId1});
        await connection.createQueryBuilder().insert().into(Brand).values(_brands).execute();

        console.log('Adding Subscriptions');
        const _subscriptions = subscriptions({defaultBrandId1, defaultBrandId2, defaultSubscriptionPaymentPlanProMonthlyId});
        await connection.createQueryBuilder().insert().into(Subscription).values(_subscriptions).execute();

        console.log('Adding Brands Admins');
        const _brandsAdmins = brandsAdmins({defaultBrandId1, defaultBrandId2, defaultBrandAdminId1, defaultBrandAdminId2});
        await connection.createQueryBuilder().insert().into(BrandAdmin).values(_brandsAdmins).execute();

        console.log('Adding Gyms');
        const _gyms = gyms({defaultAdminId,defaultCountryId,defaultCityId,defaultBrandId1,defaultBrandId2,defaultGymId1,defaultGymId2,defaultGymId3,defaultGymId4});
        await connection.createQueryBuilder().insert().into(Gym).values(_gyms).execute();

        console.log('Adding Gyms Admins');
        const _gymsAdmins = gymsAdmins({defaultGymId1, defaultGymId2, defaultGymAdminId1, defaultGymAdminId2, defaultAdminInstructorId1, defaultAdminInstructorId2});
        await connection.createQueryBuilder().insert().into(GymAdmin).values(_gymsAdmins).execute();

        console.log('Adding Gym Studios');
        const _gymStudios = gymStudios(defaultAdminId, _gyms, defaultGymStudioId1);
        await connection.createQueryBuilder().insert().into(GymStudio).values(_gymStudios).execute();

        console.log('Adding Branch Weekly Schedules');
        const _gymOperatingHours = gymOperatingHours(defaultAdminId, _gyms);
        await connection.createQueryBuilder().insert().into(GymOperatingHour).values(_gymOperatingHours).execute();

        console.log('Adding Leads');
        const _leads = leads({defaultAdminId, defaultGymId1, defaultLeadId1, defaultLeadId2, defaultLeadId3,defaultCustomerId1,defaultCustomerId2,defaultCustomerId3, defaultCountryId, defaultStateId, defaultCityId});
        await connection.createQueryBuilder().insert().into(Lead).values(_leads).execute();

        console.log('Adding Customers');
        const _customers = customers({defaultAdminId, defaultGymId1, defaultLeadId1, defaultLeadId2, defaultLeadId3, defaultCountryId, defaultStateId, defaultCityId, defaultCustomerId1, defaultCustomerId2, defaultCustomerId3});
        await connection.createQueryBuilder().insert().into(Customer).values(_customers).execute();

        console.log('Adding Service Categories');
        const _serviceCategories = serviceCategories({defaultServiceCategoryId});
        await connection.createQueryBuilder().insert().into(ServiceCategory).values(_serviceCategories).execute();

        console.log('Adding Services');
        const _services = services({defaultAdminId, defaultBrandId1, defaultServiceId1, defaultServiceId2, defaultServiceCategoryId});
        await connection.createQueryBuilder().insert().into(Service).values(_services).execute();

        console.log('Adding Instructors');
        const _instructors = instructors({defaultAdminId, defaultBrandId1, defaultGymId1, defaultCountryId, defaultInstructorId1, defaultInstructorId2, defaultAdminInstructorId1, defaultAdminInstructorId2});
        await connection.createQueryBuilder().insert().into(Instructor).values(_instructors).execute();

        console.log('Adding Session Contracts');
        const _sessionContracts = sessionContracts({defaultGymId1, defaultAdminId, defaultServiceId1, defaultServiceId2, defaultSessionContractId1, defaultSessionContractId2, defaultCustomerId1, defaultCustomerId2, defaultInstructorId1});
        await connection.createQueryBuilder().insert().into(SessionContract).values(_sessionContracts).execute();

        console.log('Adding Membership Plan Groups');
        const _membershipPlanGroups = membershipPlanGroups({defaultAdminId, defaultMembershipPlanGroupId1, defaultMembershipPlanGroupId2, defaultBrandId1 });
        await connection.createQueryBuilder().insert().into(MembershipPlanGroup).values(_membershipPlanGroups).execute();

        console.log('Adding Membership Plans');
        const _membershipPlans = membershipPlans({defaultAdminId, defaultPaymentPlanId1, defaultPaymentPlanId2, defaultMembershipPlanGroupId1, defaultMembershipPlanId1, defaultMembershipPlanId2, defaultAppId1 });
        await connection.createQueryBuilder().insert().into(MembershipPlan).values(_membershipPlans).execute();

        console.log('Adding Payment Plans');
        const _paymentPlans = paymentPlans({defaultAdminId, defaultPaymentPlanId1, defaultPaymentPlanId2, defaultMembershipPlanId1, defaultMembershipPlanId2, defaultBrandId1 });
        await connection.createQueryBuilder().insert().into(PaymentPlan).values(_paymentPlans).execute();

        console.log('Adding Service Packs');
        const _servicePacks = servicePacks({ defaultPaymentPlanId1, defaultServiceId1 });
        await connection.createQueryBuilder().insert().into(ServicePack).values(_servicePacks).execute();

        console.log('Adding Discounts');
        const _discounts = discounts({ defaultDiscountId1, defaultBrandId1, defaultAdminId });
        await connection.createQueryBuilder().insert().into(Discount).values(_discounts).execute();

        console.log('Adding Freeze Types');
        const _freezeTypes = freezeTypes({ defaultBrandId1, defaultAdminId, defaultFreezeTypeId1 });
        await connection.createQueryBuilder().insert().into(FreezeType).values(_freezeTypes).execute();

        console.log('Adding Gym Class Categories');
        const _gymClassCategories = gymClassCategories({ defaultGymClassCategoryId1, defaultGymClassCategoryId2 });
        await connection.createQueryBuilder().insert().into(GymClassCategory).values(_gymClassCategories).execute();

        console.log('Adding Gym Class');
        const _gymClass = gymClass({ defaultAdminId, defaultGymClassId1, defaultGymClassCategoryId1, defaultGymId1, defaultBrandId1 });
        await connection.createQueryBuilder().insert().into(GymClass).values(_gymClass).execute();

        console.log('Adding Gym Class Schedule Group');
        const _gymClassScheduleGroup = gymClassScheduleGroup({ defaultAdminId, defaultGymId1, defaultGymClassId1, defaultGymClassScheduleGroupId1 });
        await connection.createQueryBuilder().insert().into(GymClassScheduleGroup).values(_gymClassScheduleGroup).execute();

        console.log('Adding Gym Class Weekly Schedule');
        const _gymClassWeeklySchedule = gymClassWeeklySchedule({ defaultAdminId, defaultGymClassScheduleGroupId1, defaultGymClassWeeklyScheduleId1, defaultGymClassWeeklyScheduleId2, defaultGymStudioId1, defaultInstructorId1, defaultInstructorId2 });
        await connection.createQueryBuilder().insert().into(GymClassWeeklySchedule).values(_gymClassWeeklySchedule).execute();

        console.log('Adding Gym Class Membership Price');
        const _gymClassMembershipPrice = gymClassMembershipPrice({ defaultGymClassMembershipPriceId1, defaultGymClassScheduleGroupId1 });
        await connection.createQueryBuilder().insert().into(GymClassMembershipPrices).values(_gymClassMembershipPrice).execute();

        console.log('Adding POS Categories');
        const _posCategories = posCategories({ defaultAdminId, defaultBrandId1, defaultPosCategoryId1 });
        await connection.createQueryBuilder().insert().into(PosCategory).values(_posCategories).execute();

        console.log('Adding POS Products');
        const _posProducts = posProducts({ defaultAdminId, defaultGymId1, defaultPosCategoryId1, defaultPosProductId1 });
        await connection.createQueryBuilder().insert().into(PosProduct).values(_posProducts).execute();

        console.log('Adding Expense Categories');
        const _expenseCategories = expenseCategories({ expenseCategoryRentLease, expenseCategoryUtilities, expenseCategoryEquipment, expenseCategoryStaffing, expenseCategoryMarketing, expenseCategoryAdministrative, expenseCategoryFoods });
        await connection.createQueryBuilder().insert().into(ExpenseCategory).values(_expenseCategories).execute();

        console.log('DB seed completed.');
        await connection.close();
    } catch (error: any) {
        console.log('StartSeeding: CreateConnection:Error: ', error);
    }
};

startSeeding();