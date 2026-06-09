import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
    BaseEntity,
    CreateDateColumn, UpdateDateColumn, Index, OneToOne
} from 'typeorm';
import { MembershipStatus } from "../../schema/membership/enum";
import { PaymentPlanInterval, PaymentType } from "../../schema/payment-plan/enum";
import { ChampionType } from "../../schema/membership-plan/enum";
import { PaymentMethod } from "./PaymentMethod";
import { Gym } from "./Gym";
import { Admin } from "./Admin";
import { MembershipPlan } from "./MembershipPlan";
import { Customer } from "./Customer";
import { PaymentPlan } from "./PaymentPlan";
import {FrozenMembership} from "./FrozenMembership";
import {UserServicePack} from "./UserServicePack";
import {LeadCustomerDuplicate} from "./LeadCustomerDuplicate";
import {MembershipNotification} from "./MembershipNotification";

@Entity({ name: 'memberships' })
export class Membership  extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'name' })
    name: string;

    @Column({ name: 'status', default: MembershipStatus.ACTIVE })
    status: MembershipStatus;

    @Column({ name: 'membership_code', nullable: true })
    membershipCode?: string;

    @Column({ name: 'start_date', type: 'timestamptz' })
    startDate: Date;

    @Column({ name: 'end_date', type: 'timestamptz', nullable: true })
    endDate?: Date

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @Column({ name: 'payment_plan_id' })
    paymentPlanId?: string;

    @Column('uuid',{ name: 'membership_plan_id' })
    @Index()
    membershipPlanId: string;

    @Column('decimal', {name: 'joining_fee', precision: 10, scale: 2, default: 0.0, nullable: true})
    joiningFee: number;

    @Column('decimal', {name: 'price', precision: 10, scale: 2, default: 0})
    price: number;

    @Column('decimal', {name: 'subtotal', precision: 10, scale: 2})
    subtotal!: number;

    @Column('decimal', {name: 'total', precision: 10, scale: 2})
    total!: number;

    @Column('decimal', {name: 'total_tax', precision: 10, scale: 2, nullable: true})
    totalTax!: number;

    @Column('decimal', {name: 'tax_rate', precision: 10, scale: 2, nullable: true})
    taxRate!: number;

    @Column('decimal', {name: 'discounted_amount', precision: 10, scale: 2, default: 0.0, nullable: true})
    discountedAmount?: number;

    @Column('uuid',{ name: 'gym_id' })
    @Index()
    gymId: string;

    @Column({ name: 'payment_type', default: 'recurring', nullable: true })
    paymentType?: PaymentType;

    @Column({ name: 'recursion_duration', nullable: true })
    recursionDuration?: number;

    @Column({ name: 'recursion_period', nullable: true })
    recursionPeriod?: PaymentPlanInterval;

    @Column({ name: 'grace_period_days', default: 0 })
    gracePeriodDays: number;

    @Column({ name: 'charge_on_first', default: false })
    chargeOnFirst: boolean;

    @Column({ name: 'gift_period_free', default: false })
    giftPeriodFree: boolean;

    @Column({ name: 'allow_freeze', default: false })
    allowFreeze: boolean;

    @Column({ name: 'is_extended_by_admin', default: false })
    isExtendedByAdmin: boolean;

    @Column({ name: 'extension_sales_person_id', nullable: true })
    extensionSalesPersonId?: string;

    @Column({ name: 'extension_reason', nullable: true })
    extensionReason?: string;

    @Column({ name: 'extension_no_period', nullable: true })
    extensionNoPeriod?: number;

    @Column({ name: 'extension_period_type', default: 'day' })
    extensionPeriodType: PaymentPlanInterval;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'previous_membership_id', nullable: true })
    previousMembershipId?: string;

    @Column({ name: 'is_champion', nullable: true })
    isChampion?: boolean;

    @Column({ name: 'champion_type', nullable: true })
    championType?: ChampionType;

    @Column({ name: 'champ_app_id', nullable: true })
    champAppId?: string;

    @Column('uuid', {name: 'custom_gym_ids', array: true, nullable: true})
    customGymIds: string[];

    @Column('decimal', {name: 'pending_amount', precision: 10, scale: 2, default: 0.0})
    pendingAmount!: number;

    @Column({ name: 'installment_surcharge', default: 0.0, nullable: true })
    installmentSurcharge?: number;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @Column({ name: 'current_recurring_price', nullable: true })
    currentRecurringPrice?: number;

    @Column({ name: 'external_champion', default: false })
    externalChampion: boolean;

    @Column('uuid',{ name: 'payment_method_id', nullable: true })
    paymentMethodId: string;

    @Column('uuid', { name: 'created_by_id' })
    createdById: string;

    @Column({ name: 'qr_code', unique: true })
    qrCode: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    /**
     * Relations
     */
    @ManyToOne(() => PaymentMethod)
    @JoinColumn({ name: 'payment_method_id' })
    paymentMethod?: PaymentMethod;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => MembershipPlan)
    @JoinColumn({ name: 'membership_plan_id' })
    membershipPlan: MembershipPlan;

    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;

    @ManyToOne(() => PaymentPlan, paymentPlan => paymentPlan.memberships)
    @JoinColumn({ name: 'payment_plan_id' })
    paymentPlan?: PaymentPlan;

    @ManyToOne(() => Gym)
    @JoinColumn({ name: 'gym_id' })
    gym: Gym;

    @OneToMany(() => FrozenMembership, (frozenMembership:FrozenMembership) => frozenMembership.membership)
    frozenMemberships?: FrozenMembership[];

    @OneToOne(() => MembershipNotification, (notification) => notification.membership)
    notification: MembershipNotification;

    @OneToMany(() => UserServicePack, (userServicePacks:UserServicePack) => userServicePacks.membership)
    userServicePacks: UserServicePack[];

    leadCustomerDuplicate: LeadCustomerDuplicate;
}
