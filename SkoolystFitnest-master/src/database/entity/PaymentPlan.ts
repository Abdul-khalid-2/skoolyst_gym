import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    OneToMany,
    CreateDateColumn,
    UpdateDateColumn, BaseEntity, JoinColumn,
} from 'typeorm';
import { Membership } from './Membership';
import { ServicePack } from './ServicePack';
import { UserServicePack } from './UserServicePack';
import { Length } from "class-validator";
import { PaymentType, PaymentPlanInterval, InstallmentFrequencyType } from "../../schema/payment-plan/enum";
import {Status} from "./root/enums";
import {Admin} from "./Admin";
import {MembershipPlan} from "./MembershipPlan";

@Entity({name: 'payment_plans'})
export class PaymentPlan extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({length: 50})
    @Length(1, 50)
    name!: string;

    @Column({ type: 'enum', enum: PaymentType })
    type: PaymentType;

    @Column('uuid',{ name:'membership_plan_id', nullable: true })
    membershipPlanId: string;

    @Column({ type: 'float', default: 0 })
    price: number;

    @Column({ name: 'joining_fee', type: 'float', default: 0 })
    joiningFee: number;

    @Column({ name: 'has_end_date', default: true })
    hasEndDate: boolean;

    @Column({ type: 'int', nullable: true })
    recursionDuration?: number;

    @Column({ type: 'enum', enum: PaymentPlanInterval, nullable: true })
    recursionPeriod?: PaymentPlanInterval;

    @Column({ name: 'charge_on_first', default: false })
    chargeOnFirst: boolean;

    @Column({ name: 'gift_period_free', default: false })
    giftPeriodFree: boolean;

    @Column({ type: 'int', name: 'grace_period_days', default: 0 })
    gracePeriodDays: number;

    @Column({ name:'allow_freeze', default: true })
    allowFreeze: boolean;

    @Column('uuid', { name: 'created_by_id' })
    createdById: string;

    @Column({ type: 'float', default: 0, nullable: true })
    surcharge?: number;

    @Column({ name: 'installment_amount', type: 'float', default: 0, nullable: true })
    installmentAmount?: number;

    @Column({ name: 'installment_rounds', type: 'int', default: 0, nullable: true })
    installmentRounds?: number;

    @Column({ name: 'installment_frequency_type', type: 'enum', enum: InstallmentFrequencyType, nullable: true })
    installmentFrequencyType?: InstallmentFrequencyType;

    @Column({ type: 'enum', enum: Status, default: Status.ACTIVE, nullable: true })
    status?: Status;

    @Column({ name: 'all_days', default: true, nullable: true })
    allDays?: boolean;

    @Column({ type: 'simple-json', default: '[]', nullable: true })
    days?: any[];

    @Column({ default: true, nullable: true })
    unlimited?: boolean;

    @Column({ name:'number_of_check_ins', type: 'int', default: 0, nullable: true })
    numberOfCheckIns?: number;

    @Column({ type: 'enum', enum: PaymentPlanInterval, default: PaymentPlanInterval.DAY, nullable: true })
    interval?: PaymentPlanInterval;

    @Column({ name:'number_of_times', type: 'int', default: 0, nullable: true })
    numberOfTimes?: number;

    @Column({ name:'gym_buddy_price', type: 'float', default: 0, nullable: true })
    gymBuddyPrice?: number;

    @Column({ name:'bring_gym_buddy', default: false, nullable: true })
    bringGymBuddy?: boolean;

    @Column({ name:'free_of_charge', default: true, nullable: true })
    freeOfCharge?: boolean;

    @Column({ type: 'enum', enum: PaymentPlanInterval, default: PaymentPlanInterval.DAY, nullable: true })
    gymBuddyInterval?: PaymentPlanInterval;

    @Column('float', { name:'custom_billing', array: true, nullable: true })
    customBilling: number[];

    @Column({ name:'external_id', nullable: true })
    externalId: string;

    @Column({ name:'batch_no', nullable: true })
    batchNo: string;

    @Column('uuid',{ name:'last_updated_by_id', nullable: true })
    lastUpdatedById: string;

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
    @ManyToOne(() => MembershipPlan)
    @JoinColumn({ name: 'membership_plan_id', referencedColumnName: 'id' })
    membershipPlan!: MembershipPlan;

    @OneToMany(() => Membership, membership => membership.paymentPlan)
    memberships: Membership[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    @OneToMany(() => ServicePack, servicePack => servicePack.paymentPlan)
    servicePacks: ServicePack[];

    @OneToMany(() => UserServicePack, userServicePack => userServicePack.paymentPlan)
    userServicePack: UserServicePack[];
}
