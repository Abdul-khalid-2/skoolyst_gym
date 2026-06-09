// utils

import BrandModel from './brand/model';
import AdminModel from './admin/model';
// import AdminRoleModel from './admin-role/model';
// import AmenityModel from './amenity/model';
import WorkoutMachineModel from './workoutMachine/model';
import LeadModel from './lead/model';
import LeadTimelineModel from './lead-timeline/model';
import BrandAdminModel from './brand-admin/model';
import DiscountModel from './discount/model';
import GymModel from './gym/model';
import GymStudioModel from './gym-studio/model';
import InstructorModel from './instructor/model';
import InstructorSessionModel from './instructor-session/model';
import InstructorSpecialityModel from './instructor-speciality/model';
import AssignedInstructorSpecialityModel from './assigned-instructor-speciality/model';
import PaymentModel from './payment/model';
import SessionContractModel from './session-contract/model';
import CheckoutCustomerModel from './checkout-customer/model';
import OrderPrivateCoachModel from './order-private-coach/model';
import BuyAPrivateCoachModel from './order-private-coach/utils/buy';
import OrderPrivateCoachSessionModel from './order-private-coach-session/model';
import AttendSessionModel from './attend-session/model';
import MembershipModel from './membership/model';
import OrderPaymentModel from './order-payment/model';
import MembershipPlanGroupModel from './membership-plan-group/model';
import MembershipPlanModel from './membership-plan/model';
import PaymentPlanModel from './payment-plan/model';
import ServicePackModel from './service-pack/model';
import PaymentMethodModel from './payment-method/model';
import UserServicePackModel from './user-service-pack/model';
import FrozenMembershipModel from './frozen-membership/model';
import LeadCustomerDuplicateModel from './lead-customer-duplicate/model';
import FreezeTypeModel from './freeze-type/model';
import GymClassModel from './gym-class/model';
import GymClassCategoryModel from './gym-class-category/model';
import GymClassWeeklyScheduleModel from './gym-class-weekly-schedule/model';
import GymClassScheduleGroupModel from './gym-class-schedule-group/model';
import OrderGymClassModel from './order-gym-class/model';
import BuyAGymClassModel from './order-gym-class/utils/buy';
import OrderGymClassAllotmentModel from './_order-gym-class-allotment/model';
import AttendGymClassModel from './attend-gym-class/model';
import ModifiedGymClassScheduleModel from './_modified_gym_class_schedule/model';
import PosCategoryModel from './pos-category/model';
import PosProductModel from './pos-product/model';
import PosOrderModel from './pos-order/model';
import BuyAPosOrderModel from './pos-order/utils/buy';
import StripeCustomerModel from './stripe-customer/model';
import SubscriptionPaymentModel from './subscription-payment/model';
import SubscriptionPlanPermissionModel from './subscription-plan-permission/model';
import MembershipNotificationModel from './membership-notification/model';
import ExpenseCategoryModel from './expense-category/model';
import ExpenseModel from './expense/model';
import InstructorCommissionModel from './instructor-commission/model';
import CommissionModel from './commission/model';
//import PaymentServiceModel from './payment-service/model';
import Stripe from 'stripe';
// import GymDeviceModel from './gym-device/model';
// import GymStudioModel from './gym-studio/model';
import GymAdminModel from './gym-admin/model';
import ServiceCategoryModel from './service-category/model';
import GymQrSessionModel from './gym-qr-session/model';
import OtpModel from './otp/model';
import { Transporter, createTransport } from 'nodemailer';
// import GymOperatingHoursModel from './gym-operating-hours/model';
// import { Report } from './report/model';

import CountryModel from './country/model';
import CityModel from './city/model';
import RoleModel from './role/model';
import PermissionModel from './permission/model';
import ServiceModel from './service/model';
import RolePermissionModel from './role-permission/model';
// import { GymStudio } from '../database/entity/GymStudio';
import RedisClient from '../database/redis';
import CustomerModel from './customer/model';
import SubscriptionModel from './subscription/model';
import SubscriptionPlanModel from './subscription-plan/model';
import SubscriptionPaymentPlanModel from './subscription-payment-plan/model';
import MembershipUtils from "../shared/lib/membershipUtils";
import InstructorCommission from "./instructor-commission/model";
//import AppIdModel from './app-ids/model';

export default class Context {
    static instance:Context;

    brand: BrandModel;
    admin: AdminModel;
    brandAdmin: BrandAdminModel;
    xAppSource?: string;
    xAppVersion?: string;
    xAppOs?: string;
    gym: GymModel;
    gymStudio: GymStudioModel;
    lead: LeadModel;
    discount: DiscountModel;
    customer: CustomerModel;
    subscription: SubscriptionModel;
    subscriptionPlan: SubscriptionPlanModel;
    subscriptionPaymentPlan: SubscriptionPaymentPlanModel;
    service: ServiceModel;
    leadTimeline: LeadTimelineModel;
    instructor: InstructorModel;
    instructorSession: InstructorSessionModel;
    instructorSpeciality: InstructorSpecialityModel;
    assignedInstructorSpeciality: AssignedInstructorSpecialityModel;
    payment: PaymentModel
    sessionContract: SessionContractModel
    checkoutCustomer: CheckoutCustomerModel
    orderPrivateCoach: OrderPrivateCoachModel
    buyAPrivateCoach: BuyAPrivateCoachModel;
    orderPrivateCoachSession: OrderPrivateCoachSessionModel;
    attendSession: AttendSessionModel;
    membership: MembershipModel;
    orderPayment: OrderPaymentModel;
    membershipPlanGroup: MembershipPlanGroupModel;
    paymentPlan: PaymentPlanModel;
    membershipPlan: MembershipPlanModel;
    servicePack: ServicePackModel;
    paymentMethod: PaymentMethodModel;
    userServicePack: UserServicePackModel;
    leadCustomerDuplicate: LeadCustomerDuplicateModel;
    membershipUtils:MembershipUtils
    frozenMembership:FrozenMembershipModel
    freezeType:FreezeTypeModel
    gymClass:GymClassModel
    gymClassCategory:GymClassCategoryModel
    gymClassWeeklySchedule:GymClassWeeklyScheduleModel
    gymClassScheduleGroup:GymClassScheduleGroupModel
    orderGymClass:OrderGymClassModel
    buyAGymClass:BuyAGymClassModel
    orderGymClassAllotment:OrderGymClassAllotmentModel
    attendGymClass:AttendGymClassModel
    modifiedGymClassSchedule:ModifiedGymClassScheduleModel
    posCategory:PosCategoryModel
    posProduct:PosProductModel
    posOrder:PosOrderModel
    buyAPosOrder: BuyAPosOrderModel;
    stripeCustomer: StripeCustomerModel;
    subscriptionPayment: SubscriptionPaymentModel;
    subscriptionPlanPermission: SubscriptionPlanPermissionModel;
    membershipNotification: MembershipNotificationModel;
    expenseCategory: ExpenseCategoryModel;
    expense: ExpenseModel;
    instructorCommission: InstructorCommissionModel;
    commission: CommissionModel;
    //paymentService: PaymentServiceModel;
    gymAdmin: GymAdminModel;
    serviceCategory: ServiceCategoryModel;
    gymQrSession: GymQrSessionModel;
    otp: OtpModel;
    country: CountryModel;
    city: CityModel;
    role: RoleModel;
    permission: PermissionModel;
    rolePermission: RolePermissionModel;
    workoutMachine: WorkoutMachineModel;
    stripe: Stripe;
    req?: object;
    auth?: any;
    redis?: any;
    adminId?: string;
    instructorId?: string;
    customerId?: string;
    schema: any;
    transporter:Transporter;
    constructor(connection: any, schema: any, req?: any, auth?: any) {
        this.auth = auth;
        this.brand = new BrandModel(connection, this);
        this.xAppSource =
            req && req.headers && req.headers['x-app-source'] && req.headers['x-app-source'] != 'null'
                ? req.headers['x-app-source'].toUpperCase()
                : null;
        this.xAppVersion =
            req && req.headers && req.headers['x-app-version'] && req.headers['x-app-version'] != 'null'
                ? req.headers['x-app-version']
                : null;
        this.xAppOs =
            req && req.headers && req.headers['x-app-os'] && req.headers['x-app-os'] != 'null'
                ? req.headers['x-app-os']
                : null;
        this.schema = schema;
        this.customerId = auth ? auth.customerId : null;
        this.adminId = auth ? auth.id : null;
        this.instructorId = auth ? auth.instructorId : null;
        this.admin = new AdminModel(connection, this);
        this.brandAdmin = new BrandAdminModel(connection, this);
        this.gym = new GymModel(connection, this);
        this.gymStudio = new GymStudioModel(connection, this);
        this.lead = new LeadModel(connection, this);
        this.discount = new DiscountModel(connection, this);
        this.customer = new CustomerModel(connection, this);
        this.subscription = new SubscriptionModel(connection, this);
        this.subscriptionPlan = new SubscriptionPlanModel(connection, this);
        this.subscriptionPaymentPlan = new SubscriptionPaymentPlanModel(connection, this);
        this.subscriptionPlanPermission = new SubscriptionPlanPermissionModel(connection, this);
        this.membershipNotification = new MembershipNotificationModel(connection, this);
        this.expenseCategory = new ExpenseCategoryModel(connection, this);
        this.expense = new ExpenseModel(connection, this);
        this.instructorCommission = new InstructorCommissionModel(connection, this);
        this.commission = new CommissionModel(connection, this);
        this.service = new ServiceModel(connection, this);
        this.leadTimeline = new LeadTimelineModel(connection, this);
        this.instructor = new InstructorModel(connection, this);
        this.instructorSession = new InstructorSessionModel(connection, this);
        this.instructorSpeciality = new InstructorSpecialityModel(connection, this);
        this.assignedInstructorSpeciality = new AssignedInstructorSpecialityModel(connection, this);
        this.payment = new PaymentModel(connection,this)
        this.sessionContract = new SessionContractModel(connection,this)
        this.checkoutCustomer = new CheckoutCustomerModel(connection,this)
        this.orderPrivateCoach = new OrderPrivateCoachModel(connection, this);
        this.buyAPrivateCoach = new BuyAPrivateCoachModel(connection, this);
        this.orderPrivateCoachSession = new OrderPrivateCoachSessionModel(connection, this);
        this.attendSession = new AttendSessionModel(connection, this);
        this.membership = new MembershipModel(connection, this);
        this.orderPayment = new OrderPaymentModel(connection, this);
        this.membershipPlanGroup = new MembershipPlanGroupModel(connection, this);
        this.paymentPlan = new PaymentPlanModel(connection, this);
        this.membershipPlan = new MembershipPlanModel(connection, this);
        this.servicePack = new ServicePackModel(connection, this);
        this.paymentMethod = new PaymentMethodModel(connection, this);
        this.userServicePack = new UserServicePackModel(connection, this);
        this.leadCustomerDuplicate = new LeadCustomerDuplicateModel(connection, this);
        this.membershipUtils = new MembershipUtils(connection, this)
        this.frozenMembership = new FrozenMembershipModel(connection, this)
        this.freezeType = new FreezeTypeModel(connection, this)
        this.gymClass = new GymClassModel(connection, this)
        this.gymClassCategory = new GymClassCategoryModel(connection, this)
        this.gymClassWeeklySchedule = new GymClassWeeklyScheduleModel(connection, this)
        this.gymClassScheduleGroup = new GymClassScheduleGroupModel(connection, this)
        this.orderGymClass = new OrderGymClassModel(connection, this)
        this.buyAGymClass = new BuyAGymClassModel(connection, this)
        this.orderGymClassAllotment = new OrderGymClassAllotmentModel(connection, this)
        this.attendGymClass = new AttendGymClassModel(connection, this)
        this.modifiedGymClassSchedule = new ModifiedGymClassScheduleModel(connection, this)
        this.posCategory = new PosCategoryModel(connection, this)
        this.posProduct = new PosProductModel(connection, this)
        this.posOrder = new PosOrderModel(connection, this)
        this.buyAPosOrder = new BuyAPosOrderModel(connection, this)
        this.gymAdmin = new GymAdminModel(connection, this);
        this.serviceCategory = new ServiceCategoryModel(connection, this);
        this.gymQrSession = new GymQrSessionModel(connection, this);
        this.otp = new OtpModel(connection, this);
        this.country = new CountryModel(connection, this);
        this.city = new CityModel(connection, this);
        this.role = new RoleModel(connection, this);
        this.permission = new PermissionModel(connection, this);
        this.rolePermission = new RolePermissionModel(connection, this);
        this.workoutMachine = new WorkoutMachineModel(connection, this);
        this.stripeCustomer = new StripeCustomerModel(connection, this);
        this.subscriptionPayment = new SubscriptionPaymentModel(connection, this);
        //this.paymentService = new PaymentServiceModel(connection, this);
        this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string)
        this.transporter = createTransport({
            host: process.env.SMTP_HOST,
            port: 465,
            secure: true,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            }
        })
    }

    static getInstance(connection: any, schema: any, req?: any, auth?: any) {
        if (!this.instance) {
            this.instance = new Context(connection, schema, req, auth);
        }
        return this.instance;
    }

    setReq(req:any){
        this.req = req
    }

    setAuth(auth:any){
        this.auth = auth
        this.adminId = auth.id
        this.instructorId = auth.instructorId
    }
}